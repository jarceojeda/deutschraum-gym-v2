/* dg-engine.js — fachada del motor: sesiones, evaluación, repaso espaciado, cola de errores y progreso.
 * Sin interfaz. La UI (etapa 3) sólo llama a: createEngine → startSession → session.view/answer/finish. */
import Items from './items.js';
import Ev from './evaluator.js';
import SRS from './srs.js';
import R from './ramp.js';
import P from './progress.js';
import Sch from './scheduler.js';
import Rng from './rng.js';

var CFG = { maxRetries: 2, retryGap: 3, retryMinBehind: 2, almostAllowance: 1, ewmaAlpha: 0.1,
  rescueMinMs: 16 * 3600000,     // un error sólo se rescata si han pasado ≥16 h desde el último fallo
  // Latencia (T3): «rápido» = acierto a la primera en ≤ fastMs; un tiempo se recorta a latCapMs; «dominado» = acierto rápido en ≥ masteryDays días distintos.
  // R07: «rápido» depende de cómo se responde: elegir ≤ fastMs; construir (letras, fichas, texto) ≤ fastMsBuild (calibración de T5c: 4 s / 8 s).
  // Un acierto con ayuda visible que revela la respuesta (tabla completa, regla abierta, pista con la respuesta) se califica 1 y no cuenta para «dominado».
  fastMs: 4000, fastMsBuild: 8000, latCapMs: 30000, latAlpha: 0.3, masteryDays: 3, fastDaysKept: 5 };
var BUILD = { letters: true, tiles: true, text: true };

// Día local (AAAA-MM-DD): el tren a las 23:50 y a las 00:10 son días distintos para quien practica.
function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

function createEngine(opts) {
  opts = opts || {};
  var cfg = Object.assign({}, CFG, opts.config || {});
  var clock = opts.clock || { now: function () { return Date.now(); } };
  var rng = opts.rng || Rng.create();
  var rawAll = (opts.data || []).slice();
  var store = Items.createStore(rawAll);
  var progress = P.create({ storage: opts.storage || null, key: opts.key, clock: clock });
  progress.load();
  var reconciled = progress.reconcile(store, opts.keepIds);

  var engine = { store: store, progress: progress, rng: rng, clock: clock, cfg: cfg, reconciled: reconciled };
  function state() { return progress.state; }
  engine.state = state;

  /* Contenido del usuario en caliente («Mis palabras»). addItems valida los nuevos por separado (sin exigir el tamaño mínimo de pool, que sólo
     tiene sentido para los datos oficiales) y no añade NADA si alguno falla o repite un id. removeItems quita ítems y su progreso. */
  function rebuild() { store = Items.createStore(rawAll); engine.store = store; }
  engine.addItems = function (list) {
    list = list || []; var errors = [], seen = Object.create(null);
    list.forEach(function (raw) { if (!raw || !raw.id) { errors.push({ code: 'missing-field', id: null, msg: 'ítem sin id' }); return; } if (store.byId[raw.id] || seen[raw.id]) errors.push({ code: 'dup-id', id: raw.id, msg: 'id ya existente' }); seen[raw.id] = true; });
    if (list.length) {
      var rep = Items.validate(Items.createStore(list), { concepts: opts.concepts });
      rep.errors.forEach(function (e) { if (e.code !== 'pool-too-small') errors.push(e); });
    }
    if (errors.length || !list.length) return { added: 0, errors: errors };
    list.forEach(function (raw) { rawAll.push(raw); }); rebuild();
    return { added: list.length, errors: [] };
  };
  engine.removeItems = function (ids) {
    var del = Object.create(null); (ids || []).forEach(function (id) { del[id] = true; });
    var before = rawAll.length; rawAll = rawAll.filter(function (raw) { return !del[raw.id]; }); rebuild();
    var st = state(); Object.keys(del).forEach(function (id) { delete st.items[id]; delete st.errors[id]; delete st.units[id]; });
    st.history.forEach(function (h) { h.ids = h.ids.filter(function (id) { return !del[id]; }); });
    var sv = progress.save() || {};
    return Object.assign({ removed: before - rawAll.length }, sv);
  };

  engine.validate = function () { return Items.validate(store, { concepts: opts.concepts }); };

  // «Practicar desde este nivel»: fija el nivel ACTUAL de la rampa (por módulo o de todos). setLevelCap sólo pone un techo; sin esto
  // el B1 sólo se alcanzaría dominando A1 y A2. Respeta el tope y los niveles con ≥12 unidades; la permanencia mínima protege el cambio.
  engine.setLevel = function (level, module) {
    if (Items.LEVELS.indexOf(level) < 0) throw new Error('nivel inválido: ' + level);
    var st = state(), mods = module ? [module] : store.modules(), levels = {};
    mods.forEach(function (m) { var r = R.moduleRamp(st, m); r.lv = level; r.since = st.sessionCounter; levels[m] = R.currentLevel(st, store, m); });
    var sv = progress.save() || {};
    return Object.assign({ levels: levels }, sv);
  };

  engine.setLevelCap = function (level, module) {
    if (Items.LEVELS.indexOf(level) < 0) throw new Error('nivel inválido: ' + level);
    if (module) state().settings.capByModule[module] = level; else state().settings.levelCap = level;
    return progress.save();
  };

  /* ---------- sesiones ---------- */
  engine.startSession = function (req) {
    req = req || {};
    var st = state();
    var plan = Sch.buildSession({ store: store, state: st, rng: rng, now: clock.now(), cfg: opts.schedulerConfig }, req);
    // Abrir NO escribe nada: contador, restos de rampa e historial se confirman en la 1.ª respuesta (o giveUp).
    // Así una sesión abierta y cerrada sin responder no deja rastro ni degrada la memoria de sesiones.
    return makeSession(plan, req);
  };

  function makeSession(plan, req) {
    var st = state();
    var mode = req.mode || st.settings.mode || 'touch';
    var queue = plan.items.map(function (e) { return Object.assign({ retry: 0, almostUsed: 0 }, e); });
    var index = 0, finished = false, committed = false, sessionNo = plan.sessionNo, saveError = null, viewCache = null;
    var shownAt = null, timingOff = false, noRetry = req.retries === false;   // latencia: instante en que se mostró el ítem actual
    var log = [];            // un registro por PRIMER intento
    var rescued = [], newUnits = {}, modulesTouched = {};
    var S = { id: sessionNo, kind: plan.kind, plan: plan, warnings: plan.warnings, notes: plan.notes, composition: plan.composition };

    S.length = function () { return queue.length; };
    S.position = function () { return index; };
    S.done = function () { return index >= queue.length; };
    S.currentEntry = function () { return index < queue.length ? queue[index] : null; };
    S.currentItem = function () { var e = S.currentEntry(); return e ? store.byId[e.id] : null; };
    // La vista se cachea por posición de cola (y modo): llamar dos veces no vuelve a barajar fichas/opciones.
    S.view = function (m) {
      var it = S.currentItem(); if (!it) return null;
      var md = m || mode;
      if (viewCache && viewCache.index === index && viewCache.mode === md) return viewCache.v;
      var v = Items.view(it, md, rng);
      if (shownAt == null && !timingOff) shownAt = clock.now();   // el cronómetro arranca cuando se MUESTRA el ítem
      var e = S.currentEntry(); v.retry = e.retry; v.bucket = e.bucket; v.cls = e.cls;
      viewCache = { index: index, mode: md, v: v };
      return v;
    };
    // Tiempo de respuesta del ítem actual (ms) o null si nunca se mostró / se descartó. Se recorta a latCapMs.
    function elapsed() { return shownAt == null ? null : Math.min(cfg.latCapMs, Math.max(0, clock.now() - shownAt)); }
    function nextItem() { index++; shownAt = null; timingOff = false; }
    // Descarta el tiempo del ítem actual (p. ej. la pantalla se ocultó): la respuesta cuenta, pero sin tiempo fiable no hay «rápido».
    S.skipTiming = function () { timingOff = true; shownAt = null; };
    function save() { var r = progress.save(); if (!r || !r.ok) saveError = (r && r.error) || 'save'; else saveError = null; return saveError; }
    // Reintento en sesión sólo si queda margen: con <retryMinBehind ítems por detrás se vería enseguida (no es repaso).
    function canRetry(e, it) { return !noRetry && e.retry < cfg.maxRetries && R.allowed(st.settings, it.module, it.level) && queue.length - index - 1 >= cfg.retryMinBehind; }

    // Confirmación diferida: contador, restos de rampa y entrada de historial (los ids se añaden al contestar).
    // Si otra sesión abierta después ya confirmó (contador ≥ nuestro número), se toma el siguiente libre.
    function commit() {
      if (committed) return;
      committed = true;
      sessionNo = Math.max(plan.sessionNo, st.sessionCounter + 1); S.id = sessionNo;
      st.sessionCounter = sessionNo;
      Object.keys(plan.carry).forEach(function (m) { R.moduleRamp(st, m).carry = plan.carry[m]; });
      st.history.push({ n: sessionNo, ts: clock.now(), kind: plan.kind, modules: Array.from(new Set(plan.items.map(function (e) { return e.module; }))), ids: [] });
      if (st.history.length > P.HISTORY_MAX) st.history.splice(0, st.history.length - P.HISTORY_MAX);
    }

    function recordFirst(it, e, correct, usedAlmost, ms, ao) {
      ao = ao || {}; var ayuda = !!ao.ayuda, md = ao.mode || mode, build = ao.kind ? !!BUILD[ao.kind] || (ao.kind === 'pair' && md === 'write') : md === 'write';   // el par tecleado (Escribir) también es construir
      var now = clock.now();
      // historial (memoria del randomizador)
      var h = st.history[st.history.length - 1];
      if (h && h.n === sessionNo) h.ids.push(it.id);
      // ítem
      var is = st.items[it.id] || (st.items[it.id] = { a: 0, f: 0, ls: 0, lr: 1 });
      is.a++; if (!correct) is.f++; is.ls = sessionNo; is.lr = correct ? 1 : 0;
      if (ayuda) is.ay = (is.ay || 0) + 1;      // intentos con ayuda visible (práctica asistida)
      // latencia (sólo primer intento): media móvil del tiempo y días distintos con acierto rápido
      if (ms != null) {
        var lt = is.lt || (is.lt = { n: 0, avg: 0 }), la = Math.max(cfg.latAlpha, 1 / (lt.n + 1));
        lt.avg = Math.round(lt.n === 0 ? ms : lt.avg + la * (ms - lt.avg)); lt.n++;
        if (correct && !ayuda && ms <= (build ? cfg.fastMsBuild : cfg.fastMs)) {
          var dk = dayKey(now), fd = is.fd || (is.fd = []);
          if (fd.indexOf(dk) < 0) { fd.push(dk); if (fd.length > cfg.fastDaysKept) fd.splice(0, fd.length - cfg.fastDaysKept); }
        }
      }
      // unidad SRS (calificación SOLO del primer intento)
      var before = st.units[it.unit];
      st.units[it.unit] = SRS.update(before, SRS.gradeFor(correct ? 'correct' : 'wrong', usedAlmost || ayuda, false), now, rng);
      if (correct && (!before || before.s === 'l')) { newUnits[it.unit] = true; st.stats.learned++; }
      // verbos con cambio de vocal / irregulares: marca por unidad de que ya se acertó una persona difícil (du / er_sie_es)
      var ui = store.unitInfo[it.unit];
      if (correct && ui && ui.hard && (it.person === 'du' || it.person === 'er_sie_es')) st.units[it.unit].hp = true;
      // habilidad (EWMA; media simple mientras hay pocos datos)
      var sk = st.skills[it.skillId] || (st.skills[it.skillId] = { n: 0, acc: 0, ls: 0 });
      var x = correct ? 1 : 0, a = Math.max(cfg.ewmaAlpha, 1 / (sk.n + 1));
      sk.acc = sk.n === 0 ? x : sk.acc + a * (x - sk.acc); sk.n++; sk.ls = sessionNo;
      // mapa de errores por etiqueta
      if (it.errorTag) {
        var tg = st.tags[it.errorTag] || (st.tags[it.errorTag] = { n: 0, f: 0, ls: 0 });
        tg.n++; if (!correct) tg.f++; tg.ls = sessionNo;
      }
      // cola de errores: todo fallo entra; sale al acertar cuando han pasado ≥ rescueMinMs (16 h) desde el último fallo.
      // Un acierto anterior cuenta para el SRS pero el error sigue en la cola (se actualiza ls, no f ni ts).
      var res = { rescued: false };
      if (!correct) {
        var prev = st.errors[it.id];
        st.errors[it.id] = { s: prev ? prev.s : sessionNo, ls: sessionNo, f: (prev ? prev.f : 0) + 1, ts: now };
      } else if (st.errors[it.id]) {
        var er = st.errors[it.id];
        if (now - (er.ts || 0) >= cfg.rescueMinMs) {
          res.rescued = true; res.fails = er.f;
          delete st.errors[it.id]; st.stats.rescued++; rescued.push(it.id);
        } else er.ls = sessionNo;
      }
      // rampa: registro por módulo y nivel
      R.record(st, it.module, it.level, correct, !!before && before.n > 0);
      st.recent.push(correct ? 1 : 0); if (st.recent.length > 60) st.recent.splice(0, st.recent.length - 60);
      modulesTouched[it.module] = true;
      st.stats.answered++; if (correct) st.stats.correct++;
      log.push({ id: it.id, unit: it.unit, module: it.module, skillId: it.skillId, errorTag: it.errorTag, level: it.level, correct: correct, rescued: res.rescued, bucket: e.bucket, ms: ms == null ? null : ms });
      return res;
    }

    /* answer(response, {mode}) → {evaluation, almost, advance, retryScheduled, rescued, finished} */
    S.answer = function (response, aopts) {
      if (finished) throw new Error('sesión terminada');
      var e = S.currentEntry(); if (!e) throw new Error('sin ítem actual');
      var it = store.byId[e.id];
      var ev = Ev.evaluate(it, response, Object.assign({ mode: mode }, aopts || {}));
      var out = { evaluation: ev, almost: false, advance: true, retryScheduled: false, rescued: false, finished: false };
      out.ms = elapsed();   // tiempo de esta respuesta (ms) o null si no hay tiempo fiable
      if (ev.verdict === 'almost') {
        if (e.almostUsed < cfg.almostAllowance) { e.almostUsed++; out.almost = true; out.advance = false; return out; }
        ev.verdict = 'wrong'; ev.correct = false; ev.notes = (ev.notes || []).concat('almost-exhausted');
      }
      var correct = ev.verdict === 'correct', ms = elapsed();
      commit();
      if (e.retry === 0) {
        var r = recordFirst(it, e, correct, e.almostUsed > 0, ms, aopts);
        out.rescued = r.rescued; out.fails = r.fails;
      }
      if (!correct && canRetry(e, it)) {
        // reintento del MISMO error dentro de la sesión, unos ítems más adelante
        var pos = Math.min(queue.length, index + 1 + cfg.retryGap);
        queue.splice(pos, 0, Object.assign({}, e, { retry: e.retry + 1, almostUsed: 0, bucket: 'retry', cls: 'retry' }));
        out.retryScheduled = true;
      }
      nextItem();
      if (save()) out.saveError = saveError;
      if (S.done()) { out.finished = true; }
      return out;
    };

    // Rendirse/ver respuesta: cuenta como fallo del primer intento.
    S.giveUp = function () {
      var e = S.currentEntry(); if (!e) throw new Error('sin ítem actual');
      var it = store.byId[e.id];
      commit();
      if (e.retry === 0) recordFirst(it, e, false, false, null);
      if (canRetry(e, it)) {
        queue.splice(Math.min(queue.length, index + 1 + cfg.retryGap), 0, Object.assign({}, e, { retry: e.retry + 1, almostUsed: 0, bucket: 'retry', cls: 'retry' }));
      }
      nextItem();
      var out = { finished: S.done() };
      if (save()) out.saveError = saveError;
      return out;
    };

    /* finish(): evalúa la rampa por módulo y cierra la sesión (idempotente). */
    S.finish = function () {
      if (finished) return S.summary();
      finished = true;
      if (!committed) { S._levelChanges = []; return S.summary(); }    // abierta y cerrada sin responder: no deja rastro
      var changes = [];
      Object.keys(modulesTouched).forEach(function (m) {
        var r = R.evaluate(st, store, m, sessionNo);
        if (r.change) changes.push({ module: m, change: r.change, from: r.from, to: r.to, acc: r.acc });
      });
      st.stats.sessions++;
      S._levelChanges = changes;
      save();
      return S.summary();
    };

    S.summary = function () {
      var n = log.length, ok = log.filter(function (l) { return l.correct; }).length, byTag = {};
      log.forEach(function (l) { if (!l.correct && l.errorTag) byTag[l.errorTag] = (byTag[l.errorTag] || 0) + 1; });
      var sm = {
        sessionNo: sessionNo, answered: n, correct: ok, accuracy: n ? ok / n : null,
        newUnits: Object.keys(newUnits).length,         // «hoy aprendiste X que ayer no sabías»
        rescued: rescued.slice(),                       // «rescataste una palabra que fallabas»
        failed: log.filter(function (l) { return !l.correct; }).map(function (l) { return l.id; }),
        errorsByTag: byTag, levelChanges: S._levelChanges || [], log: log.slice()
      };
      if (saveError) sm.saveError = saveError;
      return sm;
    };
    return S;
  }

  /* ---------- consultas ---------- */
  engine.errorQueue = function () {
    var st = state();
    return Object.keys(st.errors).filter(function (id) { var it = store.byId[id]; return it && R.allowed(st.settings, it.module, it.level); })
      .map(function (id) { return Object.assign({ id: id }, st.errors[id]); });
  };
  engine.errorMap = function () {
    var st = state();
    return Object.keys(st.tags).map(function (t) { return { tag: t, n: st.tags[t].n, f: st.tags[t].f, rate: st.tags[t].n ? st.tags[t].f / st.tags[t].n : 0 }; })
      .filter(function (x) { return x.f > 0; }).sort(function (a, b) { return b.f - a.f; });
  };
  /* «Dominado» (DISEÑO P1/P11) — la ÚNICA definición que ve Jorge: acierto a la primera, SIN ayuda que revele la respuesta y rápido
     (≤ 4 s eligiendo, ≤ 8 s construyendo) en ≥ masteryDays días distintos, y el último intento fue correcto. Sin esa evidencia no se afirma nunca. */
  engine.dominado = function (id) {
    var is = state().items[id];
    return !!is && is.lr === 1 && (is.fd || []).length >= cfg.masteryDays;
  };
  /* Unidad dominada: alguno de sus ítems está dominado y ninguno sigue en «Mis errores». */
  engine.unidadDominada = function (unit) {
    var ui = store.unitInfo[unit]; if (!ui) return false; var st = state();
    if (ui.items.some(function (it) { return !!st.errors[it.id]; })) return false;
    return ui.items.some(function (it) { return engine.dominado(it.id); });
  };
  /* Resumen de latencia de un grupo de ítems: media (ponderada por nº de respuestas), ítems con datos, rápidos (media ≤ fastMs) y dominados. */
  engine.latencia = function (ids) {
    var items = state().items, r = { total: 0, conDatos: 0, dominados: 0, mediaMs: null, rapidos: 0 }, suma = 0, n = 0;
    (ids || []).forEach(function (id) {
      r.total++;
      if (engine.dominado(id)) r.dominados++;
      var lt = items[id] && items[id].lt; if (!lt || !lt.n) return;
      r.conDatos++; suma += lt.avg * lt.n; n += lt.n; if (lt.avg <= cfg.fastMs) r.rapidos++;
    });
    if (n) r.mediaMs = Math.round(suma / n);
    return r;
  };
  engine.levelOf = function (module) { return R.currentLevel(state(), store, module); };
  engine.exportJSON = function () { return progress.exportJSON(); };
  engine.importJSON = function (t) { return progress.importJSON(t); };
  return engine;
}

const api = { CFG: CFG, createEngine: createEngine };

export default api;
