/* dgui-app.js — pantallas y flujo: inicio, sesión, resumen, ajustes y panel «ver regla».
 * mount(root, {win, engine, concepts, storageOk, prefs, rnd}) → controlador (go, state) para pruebas. */
(function (g) {
  'use strict';
  var D = g.DGUI, U = D.util, h = U.h, I = D.inputs, F = D.fmt;
  var MODULES = [
    { id: 'verben', icon: 'V', name: 'Verben', desc: 'Conjugar con toques: Präsens, Präteritum, Partizip II, haben/sein' },
    { id: 'artikel', icon: 'A', name: 'Artikel', desc: 'Género con color y forma, plural, artículo indefinido' },
    { id: 'deklination', icon: 'D', name: 'Deklination', desc: 'Caso, artículo y terminaciones: Akk, Dat, Gen, N-Deklination' },
    { id: 'praepositionen', icon: 'P', name: 'Präpositionen', desc: 'Wo? / Wohin?, contracciones, verbos con preposición' },
    { id: 'konnektoren', icon: 'K', name: 'Konnektoren', desc: 'weil, dass, wenn… ordenar frases y partículas modales' },
    { id: 'wortschatz', icon: 'W', name: 'Wortschatz', desc: 'Vocabulario por situaciones: ES ↔ DE, en contexto y escribir la palabra' },
    { id: 'satzbau', icon: 'S', name: 'Satzbau', desc: 'Ordenar frases con toques: afirmaciones, preguntas y transformaciones' }
  ];
  var SIZES = [{ n: 10, label: '10' }, { n: 20, label: '20' }, { n: 30, label: '30' }];
  var SOON = [];   // todos los módulos del SPEC ya son jugables

  var LEVELS = [['auto', 'Auto'], ['A1', 'A1'], ['A2', 'A2'], ['B1', 'B1']];   // Auto = rampa por dominio hasta B1; A1/A2/B1 = practicar ese nivel (con repaso de los anteriores)
  var WARN = {
    NO_ERRORS: 'No hay errores pendientes que repasar.', ERRORS_NOT_READY: 'Tus errores aún no están listos para repasar (hace falta esperar unas horas).',
    NO_MODULES: 'No hay módulo elegido.', POOL_UNDER_MIN: 'Hay pocos ejercicios disponibles en este módulo con tu tope de nivel.',
    MODULE_EMPTY_UNDER_CAP: 'Este módulo no tiene ejercicios con tu tope de nivel actual (cámbialo en Ajustes).',
    LEVEL_THIN: 'Hay pocos ejercicios en algún nivel; la sesión puede repetir más.', SHORTFALL: 'La sesión es más corta de lo pedido: no hay ejercicios suficientes.'
  };

  function mount(root, ctx) {
    var win = ctx.win, doc = win.document, eng = ctx.engine, prefs = ctx.prefs, rules = D.rules.create(eng.store, ctx.concepts, ctx.reglas);
    U.doc = doc;
    // Léxico de géneros (sustantivo → der/die/das) desde los ejercicios de Género: el color de género sale de aquí (R04).
    (function () { var lex = {}; eng.store.all.forEach(function (it) { if (it.skill === 'genero' && it.lemma && F.GENDER[it.answer]) lex[it.lemma] = it.answer; }); F.setLexicon(lex); })();
    var S = { screen: 'home', module: prefs.get('module') || 'verben', size: prefs.get('size') || 10, session: null, cur: null, saveError: null, warnings: [] };
    var ret = D.retention.create(prefs, function () { return win.Date.now(); });
    var voice = D.voice.create(win, prefs);
    var HAP = { tap: 8, ok: 12, warn: [15, 40, 15], bad: [30, 40, 30], milestone: [18, 45, 28] };
    var api = { state: S, ret: ret, voice: voice };

    function reducedMotion() { try { return win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    function buzz(ms) { U.buzz(win, prefs, ms); }
    function saveBanner() {
      return S.saveError ? h('div.notice.warn', { role: 'status' }, 'No se pudo guardar tu progreso (almacenamiento lleno o bloqueado). Puedes seguir practicando, pero esta sesión podría perderse si cierras la pestaña.') : null;
    }
    function storageBanner() { return ctx.storageOk ? null : h('div.notice.warn', { role: 'status' }, 'Este navegador no deja guardar datos: tu progreso no se conservará al cerrar.'); }
    function shell(title, left, right, mainChildren, dockChildren, cls, module) {
      U.clear(root);
      root.className = 'app ' + (cls || '');
      var bar = h('header.appbar' + (module ? '.sess' : ''), module ? { 'data-module': module } : null, left, right);
      var main = h('main.main', { id: 'main', tabindex: '-1' }, mainChildren);
      root.appendChild(bar); root.appendChild(main);
      var dock = null;
      if (dockChildren && dockChildren.length) { dock = h('footer.dock', dockChildren); root.appendChild(dock); }
      return { main: main, dock: dock, bar: bar };
    }
    function brand(title, sub) { return h('div.brand', h('span.brand-mark', { 'aria-hidden': 'true' }, 'D'), h('div.brand-t', h('strong', title), sub ? h('small', sub) : null)); }
    function iconBtn(label, glyph, fn) { return h('button.btn.ghost.icon', { type: 'button', 'aria-label': label, onclick: fn }, glyph); }

    /* ---------- inicio ---------- */
    function chipRow(label, opts, cur, fn, attr) {
      return h('div.chips', { role: 'radiogroup', 'aria-label': label }, opts.map(function (o) {
        var a = { type: 'button', role: 'radio', 'aria-checked': String(cur) === String(o[0]) ? 'true' : 'false', onclick: function () { fn(o[0]); } };
        a['data-' + attr] = o[0];
        return h('button.chip' + (String(cur) === String(o[0]) ? '.on' : ''), a, o[1]);
      }));
    }
    // Nivel de trabajo. Auto = la rampa del motor (sube por dominio, tope B1). A1/A2/B1 = practicar ESE nivel: tope en ese nivel y nivel actual
    // en ese nivel (engine.setLevel), con 20 % de repaso de los anteriores. Al salir de Auto se recuerda el nivel ganado y Auto lo restaura.
    function levelMode() {
      var m = prefs.get('level') || 'auto', cap = eng.state().settings.levelCap;
      return m === 'auto' ? (cap === 'B1' ? 'auto' : cap) : m;
    }
    function chooseLevel(v) {
      if (v === 'auto') {
        var saved = prefs.get('autoRamp');
        eng.setLevelCap('B1');
        if (saved) Object.keys(saved).forEach(function (m) { try { eng.setLevel(saved[m], m); } catch (e) { /* módulo ya no existe */ } });
        prefs.set('autoRamp', null); prefs.set('level', 'auto');
      } else {
        if (!prefs.get('autoRamp') && levelMode() === 'auto') { var keep = {}; eng.store.modules().forEach(function (m) { keep[m] = eng.levelOf(m); }); prefs.set('autoRamp', keep); }
        eng.setLevelCap(v); eng.setLevel(v); prefs.set('level', v);
      }
      eng.progress.save();
    }
    function home() {
      S.screen = 'home'; S.session = null; S.cur = null;
      var list = h('div.cards'), lvMode = levelMode();
      MODULES.forEach(function (m) {
        list.appendChild(h('button.card', { type: 'button', 'data-module': m.id, onclick: function () { S.module = m.id; prefs.set('module', m.id); start({ kind: 'module' }); } },
          h('span.mi', { 'aria-hidden': 'true' }, m.icon), h('span.mt', h('strong', m.name), h('span', m.desc)), h('span.badge', 'Nivel ' + eng.levelOf(m.id)), h('span.go', { 'aria-hidden': 'true' }, '›')));
      });
      var soonList = h('div.cards');
      var nerr = eng.errorQueue().length;
      var errCard = h('button.card.errs', { type: 'button', id: 'errors', disabled: !nerr, 'data-errors': nerr, onclick: function () { start({ kind: 'errors' }); } },
        h('span.mi', { 'aria-hidden': 'true' }, '↺'), h('span.mt', h('strong', 'Mis errores'), h('span', nerr ? 'Rehacer lo que fallaste: ' + nerr + ' pendientes' : 'Aún no hay errores que rehacer')), nerr ? h('span.badge', String(nerr)) : null);
      var rc = ret.current(), chip = rc.streak > 0 ? h('span.streak-chip' + (rc.today ? '.done' : ''), { id: 'streak', title: rc.today ? 'Hoy ya practicaste' : 'Practica hoy para mantenerla' }, h('span', { 'aria-hidden': 'true' }, '◆ '), rc.streak + (rc.streak === 1 ? ' día' : ' días')) : null;
      var go = function () { return h('span.go', { 'aria-hidden': 'true' }, '›'); };
      var refCard = h('button.card.errs.ref', { type: 'button', id: 'consulta', onclick: function () { consulta('lec'); } }, h('span.mi', { 'aria-hidden': 'true' }, '≡'), h('span.mt', h('strong', 'Consulta'), h('span', 'Lecciones de 30 s, reglas y tablas, sin ejercicios')), go());
      var mapCard = h('button.card.errs', { type: 'button', id: 'emap', onclick: errmap }, h('span.mi', { 'aria-hidden': 'true' }, '▦'), h('span.mt', h('strong', 'Mapa de errores'), h('span', 'Qué tipos fallas más: Dativ plural, Präteritum…')), go());
      var progCard = h('button.card.errs.ref', { type: 'button', id: 'progreso', onclick: progreso }, h('span.mi', { 'aria-hidden': 'true' }, '▲'), h('span.mt', h('strong', 'Mi progreso'), h('span', 'Palabras, verbos, aciertos y tu semana')), go());
      var nw = (ctx.words || []).length, nf = (ctx.frases || []).length;
      var wordsCard = h('button.card.errs', { type: 'button', id: 'palabras', onclick: palabras }, h('span.mi', { 'aria-hidden': 'true' }, '＋'), h('span.mt', h('strong', 'Mis palabras'), h('span', nw ? nw + ' propias en tu repaso' : 'Añade una palabra tuya en unos segundos')), nw ? h('span.badge', String(nw)) : go());
      var frasesCard = h('button.card.errs', { type: 'button', id: 'frases', onclick: frases }, h('span.mi', { 'aria-hidden': 'true' }, '❝'), h('span.mt', h('strong', 'Mis frases'), h('span', nf ? nf + ' propias para ordenar' : 'Ordena frases que tú escribes')), nf ? h('span.badge', String(nf)) : go());
      // R1 · puerta al B1: tarjeta fija + aviso único cuando ya hay práctica y Verben sigue por debajo de B1
      var b1Card = h('button.card.b1', { type: 'button', id: 'b1', onclick: startB1 }, h('span.mi', { 'aria-hidden': 'true' }, 'B1'), h('span.mt', h('strong', 'Gramática B1'), h('span', 'Plusquamperfekt, Konjunktiv II, Passiv, Relativsatz… (fija B1 en Verben, Deklination y Satzbau)')), go());
      var sessions = (eng.state().stats || {}).sessions || 0, nudge = sessions >= 8 && eng.levelOf('verben') !== 'B1' && !prefs.get('b1nudge')
        ? h('div.notice.nudge', { id: 'b1-nudge', role: 'status' }, h('p', h('strong', '¿Probamos Gramática B1? '), 'Ya llevas ' + sessions + ' sesiones. Plusquamperfekt, Konjunktiv II y Passiv están esperando.'),
            h('div.row', h('button.btn.primary', { type: 'button', id: 'b1-yes', onclick: startB1 }, 'Probar B1'), h('button.btn.ghost', { type: 'button', id: 'b1-no', onclick: function () { prefs.set('b1nudge', true); home(); } }, 'Ahora no'))) : null;
      var last = prefs.get('last'), cont = last && (last.kind === 'mix' || (last.kind === 'module' && last.module && MODULES.some(function (m) { return m.id === last.module; })))
        ? h('button.btn.big.cta2', { type: 'button', id: 'continue', onclick: function () { if (last.kind === 'module') S.module = last.module; start(last.b1 ? { kind: 'mix', modules: B1_MODS, b1: true } : { kind: last.kind }); } },
            'Seguir: ' + (last.b1 ? 'Gramática B1' : last.kind === 'mix' ? 'Viaje combinado' : modName(last.module)) + ' ›') : null;
      shell('Deutschraum Gym', brand('Deutschraum Gym', 'Modo Tren'), [chip, iconBtn('Ajustes', '⚙', settings)],
        [storageBanner(), nudge,
          h('section.hero', h('p.eyebrow', 'Modo Tren'), h('h1', 'Practica unos minutos'), h('p', 'Toques, una mano. Elige un módulo o mezcla todo.'),
            h('div.group', h('p.glabel', 'Ejercicios por sesión'), chipRow('Tamaño de sesión', SIZES.map(function (z) { return [z.n, z.label]; }), S.size, function (v) { S.size = v; prefs.set('size', v); home(); }, 'size')),
            h('div.group', h('p.glabel', 'Nivel · Auto sube solo de A1 a B1'), chipRow('Nivel', LEVELS, lvMode, function (v) { chooseLevel(v); home(); }, 'level')),
            h('div.group', h('p.glabel', 'Cómo respondes'), chipRow('Entrada', [['touch', 'Toques'], ['write', 'Escribir']], prefs.get('entry'), function (v) { prefs.set('entry', v); home(); }, 'entry')),
            cont, h('button.btn.big.cta', { type: 'button', id: 'mix', onclick: function () { start({ kind: 'mix' }); } }, 'Viaje combinado ›')),
          h('h2.sec-h', 'Un módulo'), list, b1Card, h('h2.sec-h', 'Repaso'), errCard, mapCard, progCard, h('h2.sec-h', 'Mi material'), refCard, wordsCard, frasesCard, SOON.length ? h('h2.sec-h', 'Próximamente') : null, SOON.length ? soonList : null], null);
    }
    var B1_MODS = ['verben', 'deklination', 'satzbau'];
    function startB1() {
      B1_MODS.forEach(function (m) { try { eng.setLevel('B1', m); } catch (e) { /* módulo sin B1 */ } });
      prefs.set('b1nudge', true); eng.progress.save();
      S.mixModules = B1_MODS; start({ kind: 'mix', modules: B1_MODS, b1: true });
      toast('Nivel B1 fijado en Verben, Deklination y Satzbau. Puedes cambiarlo en Ajustes › Práctica.', 'info');
    }

    /* ---------- sesión ---------- */
    function start(o) {
      o = o || {}; var kind = o.kind || S.kind || 'module';
      var s, req = { kind: kind, size: S.size, mode: prefs.get('entry') === 'write' ? 'write' : 'touch' };
      S.mode = req.mode; S.lastSpec = null;
      if (kind === 'module') req.modules = [S.module];
      if (kind === 'mix') req.modules = S.mixModules = o.modules || (o.kind === 'mix' ? null : S.mixModules) || MODULES.map(function (m) { return m.id; });
      if (kind === 'mix' && o.kind === 'mix' && !o.modules) S.mixModules = null;
      if (kind === 'ids') req.ids = S.ids = o.ids || S.ids || [];   // «Practicar mis palabras»
      try { s = eng.startSession(req); } catch (e) { S.warnings = [{ code: 'ERROR', msg: String(e && e.message || e) }]; }
      if (!s || !s.length()) { toast('No hay ejercicios para esta sesión. ' + (s && s.warnings && s.warnings.length ? WARN[s.warnings[0].code] || '' : 'Revisa el nivel en Ajustes.')); return; }
      S.kind = kind; S.session = s; S.saveError = null; S.answeredAny = false;
      if (kind === 'module' || kind === 'mix') prefs.set('last', { kind: kind, module: kind === 'module' ? S.module : null, b1: !!o.b1 || (kind === 'mix' && S.mixModules === B1_MODS), ts: win.Date.now() });
      S.warnings = (s.warnings || []).map(function (w) { return { code: w.code, msg: WARN[w.code] || w.code }; });
      question();
    }
    // Modo Casa (laptop): atajos de teclado en la sesión. 1–6 eligen la opción, Enter pasa a la siguiente / comprueba. No actúan con un panel abierto,
    // escribiendo en un campo ni con un botón enfocado (Enter ya lo pulsa).
    doc.addEventListener('keydown', function (e) {
      if (S.screen !== 'session' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      var t = e.target, tag = t && t.tagName ? t.tagName : '';
      if (/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(tag) || root.querySelector('[role="dialog"]')) return;
      var btn = null;
      if (/^[1-6]$/.test(e.key)) btn = root.querySelector('.options .opt[data-k="' + e.key + '"]:not([disabled])');
      else if (e.key === 'Enter') btn = root.querySelector('#next') || root.querySelector('.dock .btn.primary:not([disabled])');
      if (btn) { e.preventDefault(); btn.click(); }
    });
    function modName(id) { return MODULES.filter(function (m) { return m.id === id; })[0].name; }
    // Toast único: kind = info | ok | warn (la vibración acompaña a ok/warn, no a info).
    function toast(msg, kind) {
      var old = root.querySelector('.toast'); if (old && old.parentNode) old.parentNode.removeChild(old);
      var t = h('div.toast.' + (kind || 'info'), { role: 'status' }, msg); root.appendChild(t);
      if (kind === 'warn') buzz(HAP.warn); else if (kind === 'ok') buzz(HAP.milestone);
      win.setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4000);
    }
    function sentNodes(text) {
      return String(text).split(/_{2,}/).reduce(function (acc, sg, i) { if (i) acc.push(h('span.blank', '___')); acc.push(F.rich(sg)); return acc; }, []);
    }
    function promptNode(v, item, tras) {   // tras = ya se respondió (feedback): la pista se muestra siempre
      var box = h('div.qbody'), pl = F.langOf(item, 'prompt'); if (pl) box.setAttribute('lang', pl);   // lector de pantalla: voz alemana o española según el texto
      var parts = String(v.prompt).split(' · ');
      if (v.module === 'verben' && parts.length === 3) {
        box.appendChild(h('div.p-big', parts[0]));
        box.appendChild(h('div.p-sub', D.rules.skillLabel(parts[1]) + ' · ' + parts[2].replace('er_sie_es', 'er/sie/es').replace('sie_Sie', 'sie/Sie')));
      } else if (v.module === 'artikel' && v.skill === 'genero') {
        var gp = String(v.prompt).replace(/^_{2,}\s*/, '');   // R12: el prompt ya trae «___»: un solo hueco
        box.appendChild(h('div.p-big', h('span.blank', '___'), ' ', gp));
      } else if (v.module === 'artikel') {
        var m = /^(der|die|das)\s+(.*)$/i.exec(v.prompt);
        box.appendChild(h('div.p-big', m ? [F.fits(m[1], m[2].split(/\s/)[0]) ? F.genderBadge(m[1]) : m[1], ' ', m[2]] : v.prompt));
      } else if (v.type === 'minimal-pair') {
        String(v.prompt).split('↔').forEach(function (line) { box.appendChild(h('div.p-big.p-sent.p-pair', sentNodes(line.trim()))); });
      } else {
        var long = v.type === 'order' || v.type === 'transform';
        box.appendChild(h('div.p-big.p-sent' + (long ? '.p-long' : ''), sentNodes(String(v.prompt))));
      }
      if (v.module === 'verben' && ctx.verbos && ctx.verbos[parts[0]]) box.appendChild(h('div.p-es', { 'data-verb-es': parts[0] }, '= ' + ctx.verbos[parts[0]]));   // significado del verbo (todas las habilidades)
      if (v.type === 'order' && item.translation) box.appendChild(h('div.p-tr', '“' + item.translation + '”'));
      if (v.showTranslation && v.translation && v.type !== 'order') box.appendChild(h('div.p-tr', '“' + v.translation + '”'));
      var temaOculto = item.module === 'wortschatz' && item.skill === 'de-es';   // paso 6: la pista de tema («comida y bebidas…») no ayuda a traducir: no se muestra (los datos quedan)
      var p1 = !tras && D.rules.pregunta(item);   // con pista en dos niveles, la pista vieja (que repetía la traducción o daba la respuesta) ya no se muestra antes de responder
      if (p1 || temaOculto) { /* nivel 1 más abajo, o pista de tema oculta */ } else if (v.hint && !tras && pistaRevela(item, v.hint)) {
        // R08: la pista contiene la respuesta → sólo a pedido; abrirla cuenta como ayuda (S.cur.pistaVista)
        var vp = h('button.btn.ghost.ver-pista', { type: 'button', id: 'ver-pista', onclick: function () { if (S.cur) S.cur.pistaVista = true; vp.parentNode.replaceChild(h('div.p-hint', v.hint), vp); } }, 'Ver pista');
        box.appendChild(vp);
      } else if (v.hint && !(v.showTranslation && v.translation && v.hint.indexOf('«' + v.translation + '»') >= 0)) box.appendChild(h('div.p-hint', v.hint));   // R12: no repetir la traducción
      // Pista en dos niveles (PLAN-PISTAS): el nivel 1 (la pregunta que decide) se ve siempre y NO es ayuda; «Ver regla» abre el nivel 2 y SÍ lo es.
      if (p1) {
        var p2 = D.rules.reglaAplicada(item);
        box.appendChild(h('div.p-hint.p-pista', { id: 'pista-n1' }, p1));
        if (p2) {
          if (S.cur && S.cur.reglaVista) box.appendChild(h('div.p-hint.p-regla', { id: 'pista-n2' }, p2));
          else { var vr = h('button.btn.ghost.ver-regla', { type: 'button', id: 'ver-regla', onclick: function () { if (S.cur) S.cur.reglaVista = true; vr.parentNode.replaceChild(h('div.p-hint.p-regla', { id: 'pista-n2' }, p2), vr); } }, 'Ver regla'); box.appendChild(vr); }
        }
      }
      // Vocabulario: sin pista. Sólo al escribir hay «Ver primera letra», y cuenta como ayuda (S.cur.letraVista).
      var ltr = !tras && S.cur && S.cur.spec && S.cur.spec.kind === 'text' ? D.rules.primeraLetra(item) : null;
      if (ltr) {
        if (S.cur.letraVista) box.appendChild(h('div.p-hint.p-letra', { id: 'letra-pista' }, 'Empieza con «' + ltr + '»'));
        else { var vl = h('button.btn.ghost.ver-letra', { type: 'button', id: 'ver-letra', onclick: function () { S.cur.letraVista = true; vl.parentNode.replaceChild(h('div.p-hint.p-letra', { id: 'letra-pista', lang: 'de' }, 'Empieza con «' + ltr + '»'), vl); } }, 'Ver primera letra'); box.appendChild(vl); }
      }
      return box;
    }
    /* ---------- tablas de referencia que se retiran (Deklination) ---------- */
    var TB = D.tablas;
    function tableInfo(item) {
      if (prefs.get('tables') === false || !ctx.tablas) return null;
      var id = TB.tableId(item, ctx.tablas); if (!id) return null;
      var table = ctx.tablas[id], loc = TB.locate(item, table, id);
      return { id: id, table: table, loc: loc, level: TB.level((eng.state().tags || {})[item.errorTag]) };
    }
    var COLSHAPE = { M: F.GENDER.der, F: F.GENDER.die, N: F.GENDER.das, PL: F.PLURAL };
    function tableNode(info, o) {
      o = o || {}; var t = info.table, masked = o.masked || [], hit = o.hit;
      return h('div.tbl-wrap', { 'data-table': info.id },
        h('div.tbl-cap', t.titulo),
        h('table.tbl', h('thead', h('tr', h('th'), t.cols.map(function (c) { var g = COLSHAPE[c]; return h('th.' + (g ? g.cls : ''), g ? h('span.shape', { 'aria-hidden': 'true' }, g.shape) : null, ' ' + c); }))),
          h('tbody', t.rows.map(function (r, ri) {
            var hideRow = masked.indexOf(ri) >= 0;
            return h('tr' + (hit && hit.r === ri ? '.hitrow' : '') + (hideRow ? '.masked' : ''), h('th.rowh', r.caso),
              r.celdas.map(function (c, ci) { return hideRow ? h('td.mask', { 'aria-label': 'oculto' }, '·') : h('td' + (hit && hit.r === ri && hit.cols.indexOf(ci) >= 0 ? '.hit' : ''), c); }));
          }))),
        t.nota ? h('p.hint', t.nota) : null);
    }
    function chainNode(item, info) {
      var steps = TB.chain(item, info.table, info.loc); if (!steps.length) return null;
      return h('ol.chain', { 'aria-label': 'Cadena de decisión' }, steps.map(function (st, i) {
        return h('li', h('b.n', String(i + 1)), h('span.k', st.k + ': '), st.caseKey ? F.caseBadge(st.caseKey) : h('strong', st.v));
      }));
    }

    /* ---------- cápsula de regla («memory-strip» / «formula» de las cheat sheets) ---------- */
    function capsuleNode(c, o) {
      if (!c) return null; o = o || {};
      return h('aside.capsule', { 'data-concept': c.id, 'aria-label': 'Regla' },
        h('div.cap-h', h('span.cap-k', 'Regla'), c.titulo ? h('span.cap-t', c.titulo) : null),
        c.formula ? h('div.cap-formula', c.formula.split(' + ').map(function (x, i) { return [i ? h('span.cap-op', '+') : null, h('span.cap-slot', x)]; })) : null,
        c.regla ? h('p.cap-r', F.md(c.regla)) : null,
        c.errores && c.errores.length ? h('details.cap-err', o.open ? { open: true } : null, h('summary', 'Errores típicos (' + c.errores.length + ')'), h('ul', c.errores.map(function (e) { return h('li', F.md(e)); }))) : null,
        c.ejemplo ? h('div.cap-ex', h('span.cap-b', F.rich(c.ejemplo.antes.replace(/\*\*/g, '')).concat([]), ' '), h('span.cap-arrow', { 'aria-hidden': 'true' }, '→'), ' ', h('span.cap-a', F.md(c.ejemplo.despues))) : null);
    }
    // «Dominada» = ≥6 intentos con ≥85 % de aciertos en ese tipo de error (errorTag). Al dominarla la regla deja de mostrarse sola.
    function dominated(item) {
      var t = (eng.state().tags || {})[item.errorTag];
      return !!t && t.n >= 6 && (t.n - t.f) / t.n >= 0.85;
    }
    function sessionFrame(mainChildren, dockNode) {
      var s = S.session, pos = Math.min(s.position() + (S.cur && S.cur.fb ? 1 : 0), s.length());
      var bar = h('div.progress', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(s.length()), 'aria-valuenow': String(pos) }, h('div.progress-fill', { style: 'width:' + Math.round(100 * pos / s.length()) + '%' }));
      var auto = h('button.auto-chip', { type: 'button', id: 'auto', 'aria-pressed': prefs.get('auto') ? 'true' : 'false', 'aria-label': 'Avance automático al acertar', onclick: function () { prefs.set('auto', !prefs.get('auto')); this.setAttribute('aria-pressed', prefs.get('auto') ? 'true' : 'false'); } }, 'Auto');
      return shell('', iconBtn('Terminar sesión', '✕', endEarly), [bar, h('span.count', pos + '/' + s.length()), auto],
        [saveBanner(), S.warnings.length && s.position() === 0 && !S.answeredAny ? h('div.notice', { role: 'status' }, S.warnings.map(function (w) { return h('div', w.msg); })) : null].concat(mainChildren), [dockNode], 'in-session', S.cur && S.cur.item ? S.cur.item.module : S.module);
    }
    // Escalera de ayuda: nivel del tipo de error según los intentos acumulados (variants.ladderLevel). Apagable en Ajustes.
    function ladderLevel(item) {
      if (prefs.get('ladder') === false) return undefined;
      return D.variants.ladderLevel((eng.state().tags || {})[item.errorTag]);
    }
    function question(note, again) {
      var s = S.session; S.screen = 'session'; cancelAuto();
      if (s.done()) return summary();
      var v = s.view(), item = s.currentItem();
      // «Casi»: se vuelve a pintar el MISMO ejercicio y la misma variante (sin barajar otra vez), con lo escrito.
      var spec = again ? again.spec : D.variants.pick(item, v, { store: eng.store, rnd: ctx.rnd, mode: S.mode, last: S.lastSpec, level: ladderLevel(item) });
      if (again && again.prefill != null) spec = Object.assign({}, spec, { prefill: again.prefill });
      S.lastSpec = spec;
      S.cur = { view: v, item: item, spec: spec, fb: null, pistaVista: !!(again && S.cur && S.cur.pistaVista), reglaVista: !!(again && S.cur && S.cur.reglaVista), letraVista: !!(again && S.cur && S.cur.letraVista) };   // «Casi»: se conserva si la pista ya se abrió
      var inp = I.mount(spec, item, { rnd: ctx.rnd, tap: function () { buzz(HAP.tap); }, onSubmit: function (resp, extra) { submit(resp, extra); }, onGiveUp: giveUp });
      var tags = h('div.tags', S.kind === 'module' ? null : h('span.tag.mod', modName(v.module)), h('span.tag', D.rules.skillLabel(v.skill)), h('span.tag', v.level), v.retry ? h('span.tag.retry', 'Otra vez') : null);
      var tinfo = tableInfo(item), withTable = !!tinfo && tinfo.level !== 'ninguna';
      // la tabla es la ayuda principal de Deklination: con tabla visible la regla no se abre sola (queda en «¿Por qué?») para que quepa en pantalla
      var cap = rules.capsule(item), auto = !!cap && prefs.get('ruleFirst') !== false && !dominated(item) && !withTable && !(D.rules.pregunta(item) && D.rules.temaVisto(eng.state().tags, item));   // con pista en dos niveles, la regla larga se abre sola sólo la 1.ª vez por tema
      var slot = h('div.why-slot'), open = auto, showAll = !!tinfo && tinfo.level === 'completa';
      // R07: ¿hubo ayuda visible que revela la respuesta antes de responder? (regla abierta, tabla completa, pista que contiene la respuesta)
      S.cur.ayuda = function () { return (open && !!cap) || (withTable && showAll) || !!S.cur.pistaVista || !!S.cur.reglaVista || !!S.cur.letraVista; };
      var why = h('button.btn.secondary.why', { type: 'button', id: 'why', 'aria-expanded': 'false', onclick: function () {
        if (!cap) { toast('Todavía no hay regla escrita para este tema.'); return; }
        open = !open; paint();
      } }, '¿Por qué?');
      function paint() { U.clear(slot); why.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open && cap) { slot.appendChild(capsuleNode(cap)); if (auto) slot.appendChild(h('p.hint.center', 'Regla visible mientras la aprendes; se oculta sola cuando la dominas.')); } }
      paint();
      var tslot = h('div.tbl-slot');
      if (withTable) {
        (function paintT() {
          U.clear(tslot);
          tslot.appendChild(tableNode(tinfo, { masked: showAll ? [] : TB.maskedRows(tinfo.loc, tinfo.table) }));
          if (!showAll) tslot.firstChild.querySelector('.tbl-cap').appendChild(h('button.btn.ghost.reveal', { type: 'button', id: 'reveal', onclick: function () { showAll = true; paintT(); } }, 'Mostrar toda'));
          tslot.appendChild(h('p.hint.center', showAll && tinfo.level === 'media' ? 'Tabla completa (la pediste). La media tabla era parte del reto.' : tinfo.level === 'completa' ? 'Tabla completa mientras aprendes este tipo; después se retira a media tabla y luego desaparece.' : 'Media tabla: falta la mitad donde está la respuesta.'));
        })();
      }
      sessionFrame([h('div.qcard', tags, h('p.qkind', spec.label || ''), promptNode(v, item), why), slot, tslot, inp.answerEl, note ? h('div.notice', { role: 'status' }, note) : null], inp.dockEl);
    }
    function submit(resp, extra) {
      var s = S.session, item = S.cur.item, v = S.cur.view, spec = S.cur.spec;
      var out;
      try { out = s.answer(resp, { mode: S.mode, ayuda: !!(S.cur.ayuda && S.cur.ayuda()), kind: spec && spec.kind }); } catch (e) { toast('Error: ' + e.message); return; }
      S.answeredAny = true;
      noteSave(out);
      if (out.almost) { buzz(HAP.warn); return question('Casi. Revisa una letra e inténtalo otra vez.', { spec: spec, prefill: typeof resp === 'string' ? resp : '' }); }
      var ok = out.evaluation.verdict === 'correct';
      buzz(ok ? HAP.ok : HAP.bad);
      feedback({ ok: ok, out: out, item: item, view: v, resp: resp, gaveUp: false, extra: extra, spec: spec });
    }
    // ¿La pista contiene la respuesta? («zur = zu der» en prep-031, «über + Akk» en gx-prep-zeit-022)
    function pistaRevela(item, hint) {
      if (!hint || item.type === 'order' || item.type === 'minimal-pair') return false;
      var a = U.nfc(String(item.answer || '')).toLowerCase().trim(); if (!a) return false;
      var t = U.nfc(String(hint)).toLowerCase(), i = t.indexOf(a), re = /[a-zäöüß0-9]/;
      while (i >= 0) { if (!re.test(t.charAt(i - 1) || ' ') && !re.test(t.charAt(i + a.length) || ' ')) return true; i = t.indexOf(a, i + 1); }
      return false;
    }
    api.pistaRevela = pistaRevela;
    function noteSave(out) {
      if (out.saveError) { if (!S.saveError) buzz(HAP.warn); S.saveError = out.saveError; } else if (S.saveError) S.saveError = null;
    }
    function giveUp() {
      var s = S.session, item = S.cur.item, v = S.cur.view, out;
      try { out = s.giveUp(); } catch (e) { toast('Error: ' + e.message); return; }
      S.answeredAny = true;
      noteSave(out);
      feedback({ ok: false, out: out, item: item, view: v, resp: null, gaveUp: true, spec: S.cur.spec });
    }
    function expectedText(item) {
      if (item.type === 'minimal-pair') return item.wo.answer + ' / ' + item.wohin.answer;
      return item.answer;
    }
    function cancelAuto() { if (S.timer) { win.clearTimeout(S.timer); S.timer = 0; } }
    function paradigmNode(rows) {
      return h('div.paradigm.result', { 'aria-label': 'Resultado por persona' }, rows.map(function (r) {
        return h('div.prow.' + (r.ok ? 'ok' : 'bad') + (r.target ? '.target' : ''), h('span.plabel', r.label, r.target ? ' ★' : ''),
          h('span.pres', h('strong', r.ok ? r.expected : r.expected), r.ok ? null : h('s', r.given == null ? '—' : r.given), h('span.mark', { 'aria-hidden': 'true' }, r.ok ? '✓' : '✗')));
      }));
    }
    // Pista de sufijo (Artikel) tras fallar: «-ung suele ser die» o, si el sustantivo es excepción, lo dice.
    function fbSuffix(item) {
      var hnt = D.sufijos.hint(item, ctx.sufijos); if (!hnt) return null;
      return h('div.fb-suf', { 'data-suffix': hnt.fin },
        h('b', 'Pista de sufijo: '),
        hnt.coincide ? [h('strong', hnt.fin), ' suele ser ', F.genderBadge(hnt.art), ' (' + hnt.ejemplos + ').']
          : ['Ojo: ', h('strong', hnt.fin), ' suele ser ', F.genderBadge(hnt.art), ', pero ' + hnt.lemma + ' es ', F.genderBadge(hnt.correct), ': una excepción.'],
        hnt.nota && hnt.coincide ? h('span.hint', ' ' + hnt.nota) : null);
    }
    function fbTable(item) {
      var info = tableInfo(item); if (!info) return null;
      return h('div.fb-table', chainNode(item, info), tableNode(info, { hit: info.loc }));
    }
    function feedback(f) {
      var s = S.session, item = f.item;
      S.cur.fb = f; cancelAuto();
      var body = [];
      var ck = F.caseOf(item), ansNodes = F.rich(expectedText(item), { case: ck, noun: item.skill === 'genero' ? item.lemma : null }), cb = ck ? F.caseBadge(ck) : null;
      var say = voice.available() ? h('button.btn.icon.say', { type: 'button', id: 'say', 'aria-label': 'Escuchar en alemán', onclick: function () { var r = voice.speakItem(item); if (!r.ok) toast('No se pudo reproducir el audio.', 'warn'); } }, '🔊') : null;
      var filaMal = f.extra && f.extra.rows ? f.extra.rows.some(function (r) { return !r.ok; }) : false;   // R13: emparejado con filas mal → no avanza solo
      var autoOn = f.ok && !filaMal && prefs.get('auto') && !(f.out.finished || s.done()), ms = ctx.autoMs == null ? 1400 : ctx.autoMs;
      var par = f.extra && f.extra.rows ? paradigmNode(f.extra.rows) : null;
      if (f.ok) {
        body.push(h('div.fb.ok', { role: 'status' }, h('div.fb-h', h('span.fb-ico', { 'aria-hidden': 'true' }, '✓'), h('strong', '¡Correcto!'), f.out.rescued ? h('span.badge.rescue', 'Rescatada: la fallabas antes') : null, say),
          par ? null : h('div.fb-ans', ansNodes), cb, par, autoOn ? h('div.autobar', { style: '--auto-ms:' + ms + 'ms' }, h('i')) : null));
      } else {
        body.push(h('div.fb.bad', { role: 'status' },
          h('div.fb-h', h('span.fb-ico', { 'aria-hidden': 'true' }, '✗'), h('strong', f.gaveUp ? 'Respuesta' : 'No era esa'), say),
          par ? null : h('div.fb-ans', ansNodes), cb, par,
          !f.gaveUp && typeof f.resp === 'string' ? (function () { var dg = D.rules.diagnostico(item, (f.out.evaluation && f.out.evaluation.distractor) || f.resp); return dg ? h('div.fb-diag', dg) : null; })() : null,
          !f.gaveUp && f.resp ? h('div.fb-yours', 'Tu respuesta: ' + (Array.isArray(f.resp) ? f.resp.join(item.type === 'order' ? ' ' : '') : typeof f.resp === 'object' ? 'Wo? ' + f.resp.wo + ' · Wohin? ' + f.resp.wohin : f.resp)) : null,
          h('div.fb-line', rules.oneLine(item)), fbSuffix(item), fbTable(item), capsuleNode(rules.capsule(item)),
          f.out.retryScheduled ? h('div.fb-retry', 'Volverá a salir en unos ejercicios.') : null));
      }
      if (prefs.get('voice') === 'auto' && voice.available()) voice.speakItem(item);
      var go = function () { cancelAuto(); voice.stop(); if (f.out.finished || s.done()) summary(); else question(); };
      var next = h('button.btn.primary.big', { type: 'button', id: 'next', onclick: go }, f.out.finished || s.done() ? 'Ver resumen' : 'Siguiente');
      var pause = autoOn ? h('button.btn.secondary', { type: 'button', id: 'pause', onclick: function () { cancelAuto(); var bar = root.querySelector('.autobar'); if (bar) bar.parentNode.removeChild(bar); this.parentNode.removeChild(this); } }, '⏸ Pausar') : null;
      var dock = h('div.dock-in', h('div.row', f.ok ? pause : h('button.btn.secondary', { type: 'button', id: 'rule', onclick: function () { openRule(item); } }, 'Ver regla'), next));
      var q = h('div.qcard.still', promptNode(f.view, item, true));
      sessionFrame([q].concat(body), dock);
      var nb = root.querySelector('#next'); if (nb && nb.focus) nb.focus({ preventScroll: true });
      if (autoOn) S.timer = win.setTimeout(go, ms);
    }
    function endEarly() {
      cancelAuto();
      if (S.session && S.answeredAny) summary(); else { if (S.session) S.session.finish(); home(); }
    }

    /* ---------- panel «ver regla» ---------- */
    function openSheet(title, content, label, closeLabel) {
      var opener = doc.activeElement, back = h('div.sheet-back', { onclick: function (e) { if (e.target === back) close(); } });
      function close() { if (back.parentNode) back.parentNode.removeChild(back); doc.removeEventListener('keydown', onKey); if (opener && opener.focus) opener.focus(); }
      function onKey(e) { if (e.key === 'Escape') close(); }
      var sheet = h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': (label || 'Regla') + ': ' + title },
        h('div.sheet-h', h('h2', title), h('button.btn.ghost.icon', { type: 'button', 'aria-label': 'Cerrar', onclick: close }, '✕')),
        h('div.sheet-b', content), h('div.sheet-f', h('button.btn.primary.big', { type: 'button', onclick: close }, closeLabel || 'Entendido')));
      back.appendChild(sheet); root.appendChild(back); doc.addEventListener('keydown', onKey);
      var cb = sheet.querySelector('.sheet-f button'); if (cb) cb.focus();
      return close;
    }
    function openRule(item) {
      var p = rules.panel(item), content = [], capn = capsuleNode(rules.capsule(item), { open: true }); if (capn) content.push(capn);
      if (p.concepts.length) content.push(h('div.r-concepts', p.concepts.map(function (c) { return h('div.r-concept', c); })));
      if (p.explanation) content.push(h('p.r-expl', p.explanation));
      if (p.table) content.push(h('table.r-table', h('caption', p.table.caption), h('tbody', p.table.rows.map(function (r) { return h('tr' + (r.hit ? '.hit' : ''), h('th', r.k), h('td', r.v)); }))));
      if (p.examples.length) content.push(h('div.r-ex', h('h3', 'Más ejemplos de este tema'), h('ul', p.examples.map(function (e) { return h('li', h('span', e.prompt), ' → ', h('strong', e.answer)); }))));
      if (!p.explanation) content.push(h('p.r-note', 'Esta versión aún no trae el texto completo de la regla: se muestran el tema, la forma correcta y ejemplos del mismo tema.'));
      openSheet(p.title, content);
    }
    // Hoja de un TIPO de error (mapa de errores): cápsula si hay regla; si no, ejemplos reales de ese tipo. Sin inventar gramática.
    function openTag(tag) {
      var items = eng.store.all.filter(function (it) { return it.errorTag === tag; }), content = [], cap = null;
      for (var i = 0; i < items.length && !cap; i++) cap = rules.capsule(items[i]);
      if (cap) content.push(capsuleNode(cap, { open: true })); else content.push(h('p.r-note', 'Todavía no hay una regla escrita para este tipo de error.'));
      var ex = []; for (var k = 0, step = Math.max(1, Math.floor(items.length / 4)); k < items.length && ex.length < 4; k += step) ex.push(items[k]);
      if (ex.length) content.push(h('div.r-ex', h('h3', 'Ejemplos de este tipo'), h('ul', ex.map(function (it) { return h('li', h('span', it.prompt), ' → ', h('strong', it.answer)); }))));
      openSheet(D.rules.tagLabel(tag), content, 'Tipo de error');
    }
    api.openRule = openRule; api.openTag = openTag;

    /* ---------- resumen ---------- */
    function summary() {
      cancelAuto();
      var s = S.session, sm = s.finish();
      S.screen = 'summary'; S.summary = sm;
      if (sm.saveError) S.saveError = sm.saveError;
      // racha y logros: una sola vez por sesión (el resumen puede repintarse)
      if (S.retFor !== sm.sessionNo) {
        if (sm.answered > 0) { var dly = prefs.get('daily') || {}, dk = D.retention.dateKey(win.Date.now()); dly[dk] = (dly[dk] || 0) + sm.answered; Object.keys(dly).sort().slice(0, -30).forEach(function (kx) { delete dly[kx]; }); prefs.set('daily', dly); }
        S.retFor = sm.sessionNo; S.retInfo = { streak: ret.current().streak, perdonado: false, badges: [] };
        if (sm.answered > 0) {
          var t = ret.touch(); S.retInfo = { streak: t.streak, perdonado: t.perdonado, badges: ret.unlock({ stats: eng.state().stats, summary: sm }) };
          if (S.retInfo.badges.length || t.perdonado || [3, 7, 30].indexOf(t.streak) >= 0 && t.changed) S.retToast = S.retInfo.badges.length ? 'Logro: ' + S.retInfo.badges[0].title : t.perdonado ? 'Perdón usado: tu racha sigue.' : 'Racha de ' + t.streak + ' días';
        }
      }
      var info = S.retInfo, pct = sm.answered ? Math.round(100 * sm.correct / sm.answered) : 0, blocks = [];
      // R3 · momento de celebración: subir de nivel, hito de racha (3/7/30), logro nuevo o sesión limpia. El movimiento se apaga con «reducir movimiento».
      var up = (sm.levelChanges || []).filter(function (c) { return c.change === 'promote' || c.to > c.from; });
      var party = up.length ? 'Subiste de nivel en ' + up.map(function (c) { return c.module; }).join(', ') + ' ✦' : info.badges.length ? 'Logro desbloqueado: ' + info.badges[0].title + ' ✦' : sm.answered >= 10 && sm.correct === sm.answered ? 'Sesión limpia: ¡todo bien a la primera! ✦' : null;
      if (party) { blocks.push(h('div.celebrate', { id: 'celebrate', role: 'status' }, h('span.spark', { 'aria-hidden': 'true' }, '✦'), h('strong', party), h('span.spark.s2', { 'aria-hidden': 'true' }, '✦'))); buzz(HAP.milestone); }
      blocks.push(h('div.sum-score', h('div.sum-big', sm.correct + '/' + sm.answered), h('div.sum-sub', sm.answered ? pct + ' % de aciertos al primer intento' : 'Sin respuestas esta vez')));
      if (info.streak > 0 && sm.answered > 0) blocks.push(h('div.sum-card.streak', { id: 'streak-card' }, h('strong', 'Racha: ' + info.streak + (info.streak === 1 ? ' día' : ' días')), info.perdonado ? h('span.hint', ' · perdoné un día que faltaste (1 por semana)') : null));
      info.badges.forEach(function (b) { blocks.push(h('div.sum-card.badge', { 'data-badge': b.id }, h('strong', 'Logro: ' + b.title), h('span.hint', ' · ' + b.detail))); });
      if (sm.newUnits > 0) blocks.push(h('div.sum-card.learn', h('strong', 'Acertaste por primera vez ' + sm.newUnits + (sm.newUnits === 1 ? ' cosa.' : ' cosas.'))));
      if (sm.rescued && sm.rescued.length) {
        blocks.push(h('div.sum-card.rescue', h('strong', 'Rescataste ' + sm.rescued.length + (sm.rescued.length === 1 ? ' ejercicio' : ' ejercicios') + ' que fallabas.'),
          h('ul', sm.rescued.slice(0, 6).map(function (id) { var it = eng.store.byId[id]; return h('li', it ? it.prompt + ' → ' + expectedText(it) : id); }))));
      }
      var tags = Object.keys(sm.errorsByTag || {}).sort(function (a, b) { return sm.errorsByTag[b] - sm.errorsByTag[a]; });
      if (tags.length) blocks.push(h('div.sum-card', h('strong', 'Errores por tipo'), h('ul.tagl', tags.map(function (t) { return h('li', h('span', D.rules.tagLabel(t)), h('span.n', String(sm.errorsByTag[t]))); }))));
      else if (sm.answered) blocks.push(h('div.sum-card', h('strong', 'Sin errores. Muy bien.')));
      // qué falló y por qué
      var failed = (sm.failed || []).filter(function (id, i, a) { return a.indexOf(id) === i && eng.store.byId[id]; });
      if (failed.length) {
        blocks.push(h('h2.sec-h', 'Qué falló y por qué'));
        failed.slice(0, 8).forEach(function (id) {
          var it = eng.store.byId[id], ck = F.caseOf(it), line = rules.oneLine(it), cap = rules.capsule(it);
          blocks.push(h('div.sum-card.fail', { 'data-id': id },
            h('div.fail-p', it.prompt.replace(/_{2,}/g, '___')), h('div.fail-a', F.rich(expectedText(it), { case: ck, noun: it.skill === 'genero' ? it.lemma : null }), ck ? F.caseBadge(ck) : null),
            line ? h('div.fail-l', line) : null,
            h('button.btn.secondary.fail-b', { type: 'button', 'data-rule': id, onclick: function () { openRule(it); } }, cap ? 'Ver regla' : 'Ver tema')));
        });
        if (failed.length > 8) blocks.push(h('p.hint.center', 'y ' + (failed.length - 8) + ' más en «Mis errores».'));
      }
      // Sprechen (último paso del ciclo Verstehen → Üben → Sprechen): repetir en voz alta las frases de la sesión. Opcional y apagado por defecto (Modo Tren).
      if (prefs.get('sprechen') === true && voice.available()) {
        var seen = {}, phrases = [], order = (sm.failed || []).concat((s.plan && s.plan.items || []).map(function (e) { return e.id; }));
        order.forEach(function (id) {
          var it = eng.store.byId[id]; if (!it || phrases.length >= 5) return;
          var tx = D.voice.spokenText(it); if (!tx || seen[tx] || tx.length > 80 || it.skill === 'pronunciacion') return; seen[tx] = true; phrases.push({ id: id, text: tx });
        });
        if (phrases.length) blocks.push(h('section.sum-card.sprechen', { id: 'sprechen' }, h('strong', 'Sprechen · repite en voz alta'), h('p.hint', 'Escucha, repite y marca «Lo dije». Es sólo para ti: no cuenta como práctica.'),
          phrases.map(function (p) {
            var said = h('button.btn.secondary.said', { type: 'button', 'aria-pressed': 'false', onclick: function () { var on = said.getAttribute('aria-pressed') !== 'true'; said.setAttribute('aria-pressed', String(on)); said.textContent = on ? 'Lo dije ✓' : 'Lo dije'; } }, 'Lo dije');
            return h('div.say-row', { 'data-id': p.id }, h('span.say-t', F.rich(p.text)), h('button.btn.icon.say-b', { type: 'button', 'aria-label': 'Escuchar: ' + p.text, onclick: function () { var r = voice.speak(p.text); if (!r.ok) toast('No se pudo reproducir el audio.', 'warn'); } }, '🔊'), said);
          })));
      }
      (sm.levelChanges || []).forEach(function (c) { blocks.push(h('div.sum-card', h('strong', (c.change === 'promote' || c.to > c.from ? 'Subiste de nivel' : 'Cambio de nivel') + ': ' + c.module + ' ' + c.from + ' → ' + c.to))); });
      shell('Resumen', brand('Resumen', 'Sesión terminada'), null, [saveBanner(), blocks], [h('div.dock-in', h('div.row', h('button.btn.secondary', { type: 'button', onclick: home }, 'Inicio'), h('button.btn.primary.big', { type: 'button', id: 'again', onclick: function () { start({}); } }, 'Otra sesión')))], 'summary');
      if (S.retToast) { var m = S.retToast; S.retToast = null; toast(m, 'ok'); }   // después de pintar: shell() limpia la raíz
    }

    /* ---------- consulta de reglas (separada de los ejercicios) ---------- */
    function lessonNode(L) {
      var ex = function (list) { return h('ul.lec-ex', list.map(function (e) { return h('li', h('span', { lang: 'de' }, e.de), ' — ', e.es); })); };
      return h('div.lec', h('p.r-expl', F.md(L.texto)), ex(L.ejemplos), L.contraste ? [h('p.hint', 'Para comparar'), ex(L.contraste)] : null, L.analogia_es ? h('p.hint', L.analogia_es) : null);
    }
    function consulta(group) {
      S.screen = 'consulta'; var all = ctx.reglas || {};
      var natural = function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); };
      var inGroup = function (k) { return group === 'all' || (group === 'md' ? /^(md|b1|a24):/.test(k) : k.indexOf(group + ':') === 0); };
      var keys = Object.keys(all).filter(function (k) { return !all[k].alias && inGroup(k); }).sort(natural);
      var title = function (r) { return String(r.titulo || '').replace(/^\d+\.\d+\s*·\s*/, ''); };
      var bib = ctx.biblioteca || [];
      var chips = chipRow('Grupo', [['lec', 'Lecciones'], ['all', 'Todo'], ['dm', 'Declinación'], ['cs', 'A1 · gramática'], ['sa2', 'A2 · hoja'], ['sb1', 'B1 · hoja'], ['md', 'Clases'], ['cl', 'Biblioteca']], group, function (v) { consulta(v); }, 'group');
      if (group === 'lec') {     // lecciones cortas (≈ 30 s): una por duda, agrupadas por tema
        var glist = (ctx.lecciones || []).map(function (g) {
          return h('details.lec-grupo', { open: true }, h('summary', h('strong', g.titulo), h('small', g.detalle)),
            h('div.emap', g.lecciones.map(function (l) {
              return h('button.erow', { type: 'button', 'data-leccion': l.id, onclick: function () { openSheet(l.titulo, [lessonNode(l.leccion)], 'Lección'); } }, h('span.el', l.titulo));
            })));
        });
        return shell('Consulta', [iconBtn('Volver', '←', home), brand('Lecciones', 'Una duda, 30 segundos')], null,
          [chips, h('p.hint', 'Solo lectura: no cuenta como práctica.'), glist], [h('div.dock-in', h('button.btn.primary.big', { type: 'button', onclick: home }, 'Listo'))]);
      }
      if (group === 'cl') {      // biblioteca: una ficha por clase (objetivos + errores típicos), sólo lectura
        var blist = h('div.emap', bib.map(function (c) {
          return h('button.erow', { type: 'button', 'data-clase': String(c.n), onclick: function () {
            openSheet(c.titulo, [h('p.hint', 'Clase ' + c.n + (c.nivel ? ' · ' + c.nivel : '')), h('ul.bib-p', c.puntos.map(function (p) { return h('li', F.md(p)); })),
              c.errores.length ? h('details.cap-err', { open: true }, h('summary', 'Errores típicos (' + c.errores.length + ')'), h('ul', c.errores.map(function (e) { return h('li', F.md(e)); }))) : null], 'Clase'); } },
            h('span.el', c.titulo), h('span.en', 'Clase ' + c.n + (c.nivel ? ' · ' + c.nivel : '')));
        }));
        return shell('Consulta', [iconBtn('Volver', '←', home), brand('Biblioteca de clases', bib.length + ' clases')], null,
          [chips, h('p.hint', 'Solo lectura: resumen de cada clase. No cuenta como práctica.'), blist], [h('div.dock-in', h('button.btn.primary.big', { type: 'button', onclick: home }, 'Volver'))]);
      }
      var list = h('div.emap', keys.map(function (k) {
        var r = all[k], first = r.regla ? r.regla.replace(/\*\*/g, '') : (r.formula || (r.errores && r.errores[0] ? r.errores[0].replace(/\*\*/g, '') : ''));
        return h('button.erow', { type: 'button', 'data-concept': k, onclick: function () { openSheet(title(r), [capsuleNode(Object.assign({ id: k }, r), { open: true })], 'Regla'); } },
          h('span.el', title(r)), first ? h('span.en', first.length > 90 ? first.slice(0, 88).replace(/\s+\S*$/, '') + '…' : first) : null);
      }));
      shell('Consulta', [iconBtn('Volver', '←', home), brand('Consulta de reglas', keys.length + ' temas')], null,
        [chips, h('p.hint', 'Solo lectura: no cuenta como práctica. Los temas sin texto escrito no aparecen.'), list], [h('div.dock-in', h('button.btn.primary.big', { type: 'button', onclick: home }, 'Listo'))]);
    }
    api.consulta = consulta;

    /* ---------- Mi progreso (R2) ---------- */
    function progreso() {
      S.screen = 'progreso'; var st = eng.state(), stats = st.stats || {}, daily = prefs.get('daily') || {};
      var per = {}; eng.store.modules().forEach(function (m) {
        var total = 0, seen = 0, mast = 0, lem = {}; (eng.store.unitsByModule[m] || []).forEach(function (u) {
          total++; var us = st.units[u.unit]; if (us && us.n > 0) seen++;
          if (eng.unidadDominada(u.unit)) { mast++; if (u.lemma) lem[u.lemma] = true; }   // R07: la misma definición que el motor
        }); per[m] = { total: total, seen: seen, mast: mast, lemmas: Object.keys(lem).length };
      });
      var acc = stats.answered ? Math.round(100 * stats.correct / stats.answered) : null;
      var days = [], dn = ['D', 'L', 'M', 'X', 'J', 'V', 'S'], now = win.Date.now(), maxN = 1;
      for (var i = 6; i >= 0; i--) { var dt = new win.Date(now - i * 864e5), k = D.retention.dateKey(dt.getTime()), n = daily[k] || 0; if (n > maxN) maxN = n; days.push({ k: k, n: n, d: dn[dt.getDay()] }); }
      var week = days.reduce(function (a, b) { return a + b.n; }, 0);
      function stat(v, l, id) { return h('div.pg-stat', { id: id }, h('strong', String(v)), h('span', l)); }
      var bars = h('div.pg-week', { role: 'img', 'aria-label': 'Ejercicios por día en la última semana: ' + days.map(function (x) { return x.d + ' ' + x.n; }).join(', ') },
        days.map(function (x) { return h('div.pg-day', h('i', { style: 'height:' + Math.round(8 + 64 * x.n / maxN) + 'px' + (x.n ? '' : ';opacity:.35') }), h('b', x.d), h('small', String(x.n))); }));
      var mods = h('div.emap', MODULES.map(function (m) {
        var q = per[m.id] || { total: 0, seen: 0, mast: 0 };
        return h('div.erow.pg-mod', { 'data-module': m.id }, h('span.el', m.name + ' · nivel ' + eng.levelOf(m.id)),
          h('span.eb', { 'aria-hidden': 'true' }, h('i', { style: 'width:' + (q.total ? Math.round(100 * q.seen / q.total) : 0) + '%' })),
          h('span.en', q.mast + (q.mast === 1 ? ' dominado · ' : ' dominados · ') + q.seen + (q.seen === 1 ? ' visto de ' : ' vistos de ') + q.total));
      }));
      shell('Mi progreso', [iconBtn('Volver', '←', home), brand('Mi progreso', (stats.sessions || 0) + ((stats.sessions || 0) === 1 ? ' sesión' : ' sesiones'))], null,
        [h('div.pg-grid', stat((per.wortschatz || {}).mast || 0, 'palabras dominadas', 'pg-words'), stat((per.verben || {}).lemmas || 0, 'verbos con un tiempo dominado', 'pg-verbs'), stat(acc == null ? '—' : acc + ' %', 'aciertos', 'pg-acc'), stat(stats.rescued || 0, 'errores rescatados', 'pg-rescued')),
          h('h2.sec-h', 'Tu semana · ' + week + (week === 1 ? ' ejercicio' : ' ejercicios')), bars,
          h('p.hint', 'Racha: ' + (ret.current().streak || 0) + ' día(s) · mejor: ' + (ret.state().best || 0) + '. «Dominado» = acertado a la primera, sin ayuda a la vista y rápido (hasta 4 s eligiendo, 8 s escribiendo o armando) en 3 días distintos.'),
          h('h2.sec-h', 'Por módulo'), mods],
        [h('div.dock-in', h('button.btn.primary.big', { type: 'button', onclick: home }, 'Listo'))]);
    }
    api.progreso = progreso;

    /* ---------- Mis palabras ---------- */
    function palabras(msg) {
      S.screen = 'palabras'; var W = D.palabras, list = ctx.words = ctx.words || [];
      var inDe = h('input.mw-in', { type: 'text', id: 'mw-de', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', lang: 'de', placeholder: 'der Hund', 'aria-label': 'Palabra en alemán (con artículo si es sustantivo)', maxlength: '40' });
      var inEs = h('input.mw-in', { type: 'text', id: 'mw-es', autocomplete: 'off', lang: 'es', placeholder: 'el perro', 'aria-label': 'Significado en español', maxlength: '60' });
      function add() {
        var r = W.parse(inDe.value, inEs.value, list); if (!r.ok) { palabras(); toast(r.error, 'warn'); return; }
        var w = Object.assign({ id: W.newId(list, win.Date.now()) }, r.word), items = W.make(w, eng.store.all.length ? eng.store.all : [], list);
        if (!items.length) { palabras(); toast('No pude preparar ejercicios con esa palabra.', 'warn'); return; }
        var res = eng.addItems(items); if (!res.added) { palabras(); toast('No se pudo añadir: ' + ((res.errors[0] && res.errors[0].msg) || 'error'), 'warn'); return; }
        list.push(w); var saved = W.save(ctx.storage, list); palabras(); toast(saved ? 'Añadida: ' + w.de + ' · ya entra en tu repaso.' : 'Añadida, pero este navegador no pudo guardarla.', saved ? 'ok' : 'warn');
      }
      function remove(w) {
        eng.removeItems(W.itemIds(w)); ctx.words = list = list.filter(function (x) { return x.id !== w.id; }); W.save(ctx.storage, list); palabras(); toast('Quitada: ' + w.de, 'info');
      }
      inEs.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      var rows = list.length ? h('div.emap', list.slice().reverse().map(function (w) {
        return h('div.erow.mw-row', { 'data-word': w.id }, h('span.el', F.rich(w.de, {})), h('span.en', w.es), h('button.btn.ghost.mw-del', { type: 'button', 'aria-label': 'Quitar ' + w.de, onclick: function () { remove(w); } }, 'Quitar'));
      })) : h('p.hint', 'Aún no hay palabras. Escribe una arriba: entra al Wortschatz con ES→DE, DE→ES y escribirla.');
      shell('Mis palabras', [iconBtn('Volver', '←', home), brand('Mis palabras', list.length + ' / ' + W.MAX)], null,
        [h('p.hint', 'Los sustantivos con artículo (der / die / das). Entran al Wortschatz junto al resto; se guardan en tu copia de seguridad.'),
          h('label.mw-l', { for: 'mw-de' }, 'Alemán'), inDe, h('label.mw-l', { for: 'mw-es' }, 'Español'), inEs,
          h('button.btn.primary.big', { type: 'button', id: 'mw-add', onclick: add }, 'Añadir a mi repaso'),
          list.length ? h('button.btn.secondary.big', { type: 'button', id: 'mw-practice', onclick: function () { start({ kind: 'ids', ids: [].concat.apply([], list.map(W.itemIds)).filter(function (id) { return !!eng.store.byId[id]; }) }); } }, 'Practicar mis palabras (' + list.length + ')') : null, h('h2.sec-h', 'Tu lista'), rows],
        [h('div.dock-in', h('button.btn.secondary.big', { type: 'button', onclick: home }, 'Listo'))]);
    }
    api.palabras = palabras;

    /* ---------- Mis frases ---------- */
    function frases() {
      S.screen = 'frases'; var W = D.palabras, list = ctx.frases = ctx.frases || [];
      var inDe = h('input.mw-in', { type: 'text', id: 'mf-de', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', lang: 'de', placeholder: 'Ich lerne jeden Tag Deutsch.', 'aria-label': 'Frase en alemán', maxlength: '90' });
      var inEs = h('input.mw-in', { type: 'text', id: 'mf-es', autocomplete: 'off', lang: 'es', placeholder: 'Aprendo alemán cada día.', 'aria-label': 'Significado en español', maxlength: '140' });
      function add() {
        var r = W.parseFrase(inDe.value, inEs.value, list); if (!r.ok) { frases(); toast(r.error, 'warn'); return; }
        var f = Object.assign({ id: W.newId(list, win.Date.now()) }, r.frase), res = eng.addItems(W.makeFrase(f));
        if (!res.added) { frases(); toast('No se pudo añadir: ' + ((res.errors[0] && res.errors[0].msg) || 'error'), 'warn'); return; }
        list.push(f); var saved = W.saveFrases(ctx.storage, list); frases(); toast(saved ? 'Frase añadida: ya sale en Satzbau.' : 'Añadida, pero este navegador no pudo guardarla.', saved ? 'ok' : 'warn');
      }
      function remove(f) { eng.removeItems(W.fraseIds(f)); ctx.frases = list = list.filter(function (x) { return x.id !== f.id; }); W.saveFrases(ctx.storage, list); frases(); toast('Quitada.', 'info'); }
      inEs.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      var rows = list.length ? h('div.emap', list.slice().reverse().map(function (f) {
        return h('div.erow.mw-row', { 'data-frase': f.id }, h('span.el', f.de), h('span.en', f.es), h('button.btn.ghost.mw-del', { type: 'button', 'aria-label': 'Quitar la frase: ' + f.de, onclick: function () { remove(f); } }, 'Quitar'));
      })) : h('p.hint', 'Aún no hay frases. Escribe una arriba: la ordenarás con fichas dentro de Satzbau.');
      shell('Mis frases', [iconBtn('Volver', '←', home), brand('Mis frases', list.length + ' / ' + W.MAXF)], null,
        [h('p.hint', 'Una frase tuya de 3 a 12 palabras con su significado. Aparece en Satzbau como «Ordena tu frase» y viaja en tu copia de seguridad.'),
          h('label.mw-l', { for: 'mf-de' }, 'Frase en alemán'), inDe, h('label.mw-l', { for: 'mf-es' }, 'Significado en español'), inEs,
          h('button.btn.primary.big', { type: 'button', id: 'mf-add', onclick: add }, 'Añadir a mi repaso'),
          list.length ? h('button.btn.secondary.big', { type: 'button', id: 'mf-practice', onclick: function () { start({ kind: 'ids', ids: [].concat.apply([], list.map(W.fraseIds)).filter(function (id) { return !!eng.store.byId[id]; }) }); } }, 'Practicar mis frases (' + list.length + ')') : null,
          h('h2.sec-h', 'Tu lista'), rows],
        [h('div.dock-in', h('button.btn.secondary.big', { type: 'button', onclick: home }, 'Listo'))]);
    }
    api.frases = frases;

    /* ---------- copia de seguridad ---------- */
    var IMPORT_ERR = { NOT_JSON: 'Ese archivo no es una copia válida.', NOT_BACKUP: 'No es una copia de Deutschraum Gym.', CHECKSUM: 'La copia está alterada o incompleta: no se cambió nada.', MIGRATION: 'La copia es de una versión que no entiendo: no se cambió nada.', SAVE: 'No pude guardar la copia (almacenamiento lleno o bloqueado): no se cambió nada.', ANEXOS: 'La copia trae palabras o frases dañadas: no se cambió nada.' };
    function exportBackup() {
      var text = withWords(eng.exportJSON()), d = new win.Date(win.Date.now()), pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var name = 'deutschraum-gym-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
      api.lastExport = { name: name, text: text };
      try {
        var url = win.URL.createObjectURL(new win.Blob([text], { type: 'application/json' })), a = h('a', { href: url, download: name });
        doc.body.appendChild(a); a.click(); doc.body.removeChild(a); win.setTimeout(function () { win.URL.revokeObjectURL(url); }, 4000);
        toast('Copia guardada: ' + name, 'ok');
      } catch (e) { toast('No pude crear el archivo en este navegador.', 'warn'); }
    }
    // «Mis palabras» viajan en la copia de seguridad como campo aparte (fuera de `state`, así el checksum del motor no cambia).
    function withWords(text) { try { var pkg = JSON.parse(text); if ((ctx.words || []).length) pkg.misPalabras = ctx.words; if ((ctx.frases || []).length) pkg.misFrases = ctx.frases; return JSON.stringify(pkg); } catch (e) { return text; } }
    // Importar = todo o nada (R06): primero se valida la copia del motor y los anexos (palabras y frases) EN MEMORIA; sólo si todo
    // está bien se escribe progreso + palabras + frases en una sola transacción. Política: el progreso se REEMPLAZA; palabras y
    // frases se FUSIONAN (las que ya tienes, por id o por texto, no se duplican). Un anexo dañado rechaza toda la copia.
    function planAnexos(pkg) {
      var W = D.palabras, mine = (ctx.words || []).slice(), minef = (ctx.frases || []).slice(), addW = [], addF = [], items = [], bad = false;
      if ((pkg.misPalabras != null && !Array.isArray(pkg.misPalabras)) || (pkg.misFrases != null && !Array.isArray(pkg.misFrases))) bad = true;
      (Array.isArray(pkg.misPalabras) ? pkg.misPalabras : []).forEach(function (w) {
        if (!w || typeof w.id !== 'string' || typeof w.de !== 'string' || typeof w.es !== 'string') { bad = true; return; }
        if (mine.concat(addW).some(function (m) { return m.id === w.id || m.de.toLowerCase() === w.de.toLowerCase(); })) return;
        var p = W.parse(w.de, w.es, []); if (!p.ok) { bad = true; return; }
        addW.push({ id: w.id, de: p.word.de, es: p.word.es });
      });
      addW.forEach(function (w) { items = items.concat(W.make(w, eng.store.all, mine.concat(addW))); });
      (Array.isArray(pkg.misFrases) ? pkg.misFrases : []).forEach(function (f) {
        if (!f || typeof f.id !== 'string' || typeof f.de !== 'string' || typeof f.es !== 'string') { bad = true; return; }
        if (minef.concat(addF).some(function (m) { return m.id === f.id; })) return;
        var p = W.parseFrase(f.de, f.es, minef.concat(addF)); if (!p.ok) { bad = true; return; }
        var fr = { id: f.id, de: p.frase.de, es: p.frase.es }; addF.push(fr); items = items.concat(W.makeFrase(fr));
      });
      return { bad: bad, mine: mine, minef: minef, addW: addW, addF: addF, items: items };
    }
    function applyImport(text) {
      var fail = function (code) { toast(IMPORT_ERR[code] || 'No se pudo importar la copia.', 'warn'); return { ok: false, code: code }; };
      var c = eng.progress.checkImport(text); if (!c.ok) return fail(c.code);
      var pl = planAnexos(c.pkg); if (pl.bad) return fail('ANEXOS');
      if (pl.items.length && !eng.addItems(pl.items).added) return fail('ANEXOS');
      var prevState = eng.progress.state, W = D.palabras, r;
      var lote = ctx.storage && ctx.storage.lote ? function (fn) { return ctx.storage.lote(fn); } : function (fn) { return fn(); };
      try {
        r = lote(function () {
          if (pl.addW.length) { ctx.words = pl.mine.concat(pl.addW); W.save(ctx.storage, ctx.words); }
          if (pl.addF.length) { ctx.frases = pl.minef.concat(pl.addF); W.saveFrases(ctx.storage, ctx.frases); }
          var rr = eng.importJSON(text); if (!rr.ok) throw rr; return rr;
        });
      } catch (e) {   // escritura fallida: se deshace todo en memoria (el almacén ya deshizo lo suyo)
        eng.progress.state = prevState; ctx.words = pl.mine; ctx.frases = pl.minef;
        if (pl.items.length) eng.removeItems(pl.items.map(function (x) { return x.id; }));
        return fail((e && e.code) || 'SAVE');
      }
      eng.progress.reconcile(eng.store, ctx.keepIds);          // quita ítems que ya no existen en esta versión
      settings(); toast('Copia importada: ' + (eng.state().stats.sessions || 0) + ' sesiones.', 'ok'); return r;   // primero repintar (shell limpia la raíz), luego el aviso
    }
    api.applyImport = applyImport;
    function askImport(text, filename) {
      // Primero se valida SIN tocar nada (importJSON es atómico, pero aquí se avisa antes de reemplazar).
      var pkg = null; try { pkg = JSON.parse(text); } catch (e) { /* se informa abajo */ }
      if (!pkg || typeof pkg !== 'object' || !pkg.state) { toast(IMPORT_ERR[pkg && typeof pkg === 'object' ? 'NOT_BACKUP' : 'NOT_JSON'], 'warn'); return; }   // el motor valida de verdad (app, checksum, versión) al reemplazar
      var close = openSheet('Importar copia', [h('p.r-expl', 'Esto reemplaza el progreso de este dispositivo por el de «' + filename + '». No se puede deshacer.'),
        h('p.hint', 'Ajustes de pantalla (tema, voz, racha) no van en la copia.'),
        h('button.btn.big.danger', { type: 'button', id: 'confirm-import', onclick: function () { close(); applyImport(text); } }, 'Reemplazar mi progreso')], 'Copia', 'Cancelar');
    }
    function backupSection() {
      var input = h('input.file', { type: 'file', id: 'import-file', accept: '.json,application/json', 'aria-label': 'Elegir archivo de copia', onchange: function () {
        var f = input.files && input.files[0]; if (!f) return;
        var rd = new win.FileReader(); rd.onload = function () { askImport(String(rd.result), f.name); }; rd.onerror = function () { toast('No pude leer el archivo.', 'warn'); }; rd.readAsText(f); input.value = '';
      } });
      return h('section.set', h('h2', 'Copia de seguridad'), h('p.hint', 'El progreso vive solo en este dispositivo. Guarda una copia antes de cambiar de teléfono o limpiar el navegador.'),
        h('div.row', h('button.btn.secondary', { type: 'button', id: 'export-btn', onclick: exportBackup }, 'Exportar copia'), h('label.btn.secondary.filelabel', { for: 'import-file' }, 'Importar copia', input)));
    }

    /* ---------- instalar / sin conexión / almacenamiento ---------- */
    function pwaSection() {
      var st = D.pwa ? D.pwa.state() : { offline: false, installable: false, installed: false, persisted: null };
      var web = /^https?:$/.test(win.location.protocol);
      return h('section.set', { id: 'pwa' }, h('h2', 'Instalar y sin conexión'),
        h('p.hint', st.installed ? 'Ya la usas como app instalada.' : st.installable ? 'Puedes instalarla: icono en la pantalla de inicio y se abre sin la barra del navegador.' : 'En Chrome: menú ⋮ → «Instalar app» (o «Añadir a la pantalla de inicio»).'),
        st.installable ? h('button.btn.secondary.test-voice', { type: 'button', id: 'install-btn', onclick: function () { D.pwa.install().then(function (r) { toast(r === 'accepted' ? 'Instalada.' : 'Instalación cancelada.', r === 'accepted' ? 'ok' : 'info'); }); } }, 'Instalar app') : null,
        h('p.hint#offline-status', st.offline ? 'Sin conexión: lista ✓ (la app ya está guardada en este dispositivo).' : web ? 'Preparando el modo sin conexión…' : 'Abierta como archivo local: sin modo sin conexión ni instalación. Usa la versión publicada (https).'),
        st.persisted === true ? h('p.hint#persist-status', 'Almacenamiento protegido ✓: el navegador no debería borrar tu progreso.') : st.persisted === false ? h('p.hint#persist-status', 'El navegador podría borrar el progreso si falta espacio: exporta una copia de vez en cuando.') : null);
    }

    /* ---------- mapa de errores por tipo ---------- */
    function errmap() {
      S.screen = 'errmap';
      var rows = eng.errorMap(), max = rows.reduce(function (m, r) { return Math.max(m, r.f); }, 1);
      var list = h('div.emap', rows.map(function (r) {
        return h('button.erow', { type: 'button', 'data-tag': r.tag, onclick: function () { openTag(r.tag); } },
          h('span.el', D.rules.tagLabel(r.tag)), h('span.eb', h('i', { style: 'width:' + Math.max(6, Math.round(100 * r.f / max)) + '%' })),
          h('span.en', r.f + ' de ' + r.n + ' · ' + Math.round(100 * r.rate) + ' %'));
      }));
      shell('Mapa de errores', [iconBtn('Volver', '←', home), brand('Mapa de errores', 'Qué practicar')], null,
        [rows.length ? h('p.hint', 'Tipos donde más fallas (primer intento). Toca uno para ver su regla y ejemplos.') : h('div.notice', 'Aún no hay errores registrados. Cuando falles algo aparecerá aquí por tipo.'), list], [h('div.dock-in', h('button.btn.primary.big', { type: 'button', onclick: home }, 'Listo'))]);
    }
    api.errmap = errmap;

    /* ---------- ajustes ---------- */
    function settings() {
      S.screen = 'settings';
      var st = eng.state().settings, theme = prefs.get('theme');
      function seg(name, opts, cur, fn, attr) {
        return h('div.seg', { role: 'radiogroup', 'aria-label': name }, opts.map(function (o) {
          var a = { type: 'button', role: 'radio', 'aria-checked': String(cur) === String(o[0]) ? 'true' : 'false', 'data-v': o[0], onclick: function () { fn(o[0]); settings(); } };
          return h('button.chip' + (String(cur) === String(o[0]) ? '.on' : ''), a, o[1]);
        }));
      }
      var onoff = function (name, key, extra) { return seg(name, [['1', 'Sí'], ['0', 'No']], prefs.get(key) === false || !prefs.get(key) ? '0' : '1', function (v) { prefs.set(key, v === '1'); if (extra) extra(v === '1'); }); };
      var vv = voice.germanVoice(), vst = !voice.available() ? 'Este navegador no ofrece voz alemana.' : vv ? 'Voz alemana encontrada: ' + vv.name + '.' : 'No encuentro una voz alemana. En Android: Ajustes › Sistema › Idiomas › Salida de texto a voz › Motor de Google › Instalar datos de voz › alemán.';
      var secs = [
        h('section.set', h('h2', 'Nivel'), h('p.hint', 'Auto: empiezas en A1 y subes por dominio hasta B1. A1, A2 o B1: practicas ese nivel (con 20 % de repaso de los anteriores) y no ves niveles superiores.'), seg('Nivel', LEVELS, levelMode(), chooseLevel)),
        h('section.set', h('h2', 'Entrada'), h('p.hint', 'Toques es el modo del tren. Escribir pide teclear la respuesta.'), seg('Entrada', [['touch', 'Toques'], ['write', 'Escribir']], prefs.get('entry'), function (v) { prefs.set('entry', v); })),
        h('section.set', h('h2', 'Tamaño de sesión por defecto'), seg('Tamaño de sesión', SIZES.map(function (z) { return [z.n, z.label]; }), S.size, function (v) { S.size = Number(v); prefs.set('size', S.size); })),
        h('section.set', h('h2', 'Avance automático al acertar'), h('p.hint', 'Pasa solo al siguiente tras un acierto; al fallar nunca.'), seg('Avance automático', [['1', 'Sí'], ['0', 'No']], prefs.get('auto') ? '1' : '0', function (v) { prefs.set('auto', v === '1'); })),
        h('section.set', h('h2', 'Modo Casa (laptop)'), h('p.hint', 'Para practicar con teclado: en el inicio elige «Escribir». En cualquier ejercicio: teclas 1–4 para las opciones y Enter para comprobar o continuar. El cursor ya queda en el campo.')),
        h('section.set', h('h2', 'Regla visible al empezar un tema'), h('p.hint', 'Muestra la regla mientras aprendes y la oculta al dominarla.'), seg('Regla visible', [['1', 'Sí'], ['0', 'No']], prefs.get('ruleFirst') === false ? '0' : '1', function (v) { prefs.set('ruleFirst', v === '1'); })),
        h('section.set', h('h2', 'Ayuda que se retira'), h('p.hint', 'Al empezar un tipo: opciones. Luego bloques y terminaciones. Al dominarlo: letras sueltas. Apagado: mezcla clásica.'), seg('Ayuda que se retira', [['1', 'Sí'], ['0', 'No']], prefs.get('ladder') === false ? '0' : '1', function (v) { prefs.set('ladder', v === '1'); })),
        h('section.set', h('h2', 'Tablas de ayuda en Deklination'), h('p.hint', 'Tabla completa al empezar un tipo, media tabla después y ninguna al dominarlo. Tras fallar siempre ves la casilla.'), seg('Tablas de ayuda', [['1', 'Sí'], ['0', 'No']], prefs.get('tables') === false ? '0' : '1', function (v) { prefs.set('tables', v === '1'); })),
        h('section.set', h('h2', 'Más allá del B1 (opcional)'), h('p.hint', 'Suma vocabulario de las clases B2/C1 al Wortschatz. Apagado por defecto: tu práctica de A1–B1 no cambia. Se aplica al reiniciar la app.'),
          seg('Más allá del B1', [['0', 'No'], ['1', 'Sí']], prefs.get('beyond') === true ? '1' : '0', function (v) { prefs.set('beyond', v === '1'); }),
          (prefs.get('beyond') === true) !== !!ctx.beyondOn ? h('button.btn.secondary', { type: 'button', id: 'restart', onclick: function () { win.location.reload(); } }, 'Reiniciar ahora para aplicar') : null),
        h('section.set', h('h2', 'Sprechen al terminar'), h('p.hint', 'Al final de la sesión, repetir en voz alta 5 frases con la voz alemana. Apagado por defecto; necesita voz.'), seg('Sprechen', [['0', 'No'], ['1', 'Sí']], prefs.get('sprechen') === true ? '1' : '0', function (v) { prefs.set('sprechen', v === '1'); })),
        h('section.set', h('h2', 'Voz alemana'), h('p.hint', 'de-DE a velocidad 0,85. Siempre puedes pulsar 🔊 tras responder.'),
          seg('Voz', [['off', 'Manual'], ['auto', 'Al responder']], prefs.get('voice'), function (v) { prefs.set('voice', v); }),
          h('button.btn.secondary.test-voice', { type: 'button', id: 'test-voice', onclick: function () { var r = voice.speak('Guten Tag! Das ist ein Test.'); toast(r.ok ? (r.voice ? 'Voz: ' + r.voice : 'Voz del sistema (sin voz alemana específica)') : 'No se pudo reproducir el audio.', r.ok ? 'info' : 'warn'); } }, '🔊 Probar voz'),
          h('p.hint#voice-status', vst)),
        h('section.set', h('h2', 'Tema'), seg('Tema', [['auto', 'Sistema'], ['light', 'Claro'], ['dark', 'Oscuro']], theme, function (v) { prefs.set('theme', v); U.applyTheme(doc, v); })),
        h('section.set', h('h2', 'Vibración suave'), seg('Vibración', [['1', 'Sí'], ['0', 'No']], prefs.get('vibrate') ? '1' : '0', function (v) { prefs.set('vibrate', v === '1'); })),
        backupSection(),
        pwaSection(),
        h('section.set', h('h2', 'Logros'), h('div.badges', D.retention.BADGES.map(function (b) { var got = ret.earned()[b.id]; return h('div.bdg' + (got ? '.got' : ''), { 'data-badge': b.id }, h('strong', b.title), h('span', got ? 'Desde ' + got : b.detail)); }))),
        h('p.hint', 'El movimiento reducido del sistema se respeta automáticamente' + (reducedMotion() ? ' (activo ahora).' : '.'))
      ];
      // Agrupado en bloques plegables (el primero abierto) para que Ajustes no sea una lista de 17 secciones.
      function grp(id, title, sub, from, to, open) { return h('details.set-grp', Object.assign({ id: id }, open ? { open: true } : {}), h('summary', h('strong', title), h('span.hint', sub)), secs.slice(from, to)); }
      shell('Ajustes', [iconBtn('Volver', '←', home), brand('Ajustes')], null, [
        grp('g-practica', 'Práctica', 'Nivel, entrada, ayudas y contenido', 0, 9, true), grp('g-voz', 'Voz y apariencia', 'Sprechen, voz, tema, vibración', 9, 13, false),
        grp('g-datos', 'Datos y app', 'Copia de seguridad e instalación', 13, 15, false), grp('g-logros', 'Logros', 'Tus insignias', 15, 16, false), secs[16]
      ], [h('div.dock-in', h('button.btn.primary.big', { type: 'button', onclick: home }, 'Listo'))]);
    }

    api.start = start;   // también lo usan las pruebas (sesión por ids)
    api.go = function (name) { ({ home: home, settings: settings }[name] || home)(); };
    U.applyTheme(doc, prefs.get('theme'));
    if (D.pwa) D.pwa.onChange(function (pst) {
      var upd = pst.updated && !S.updToast; if (upd) S.updToast = true;
      if (S.screen === 'settings') settings();                          // primero repintar (shell limpia la raíz) y después el aviso
      if (upd) toast('Hay una versión nueva: se usará al reabrir la app.', 'ok');
    });
    home();
    return api;
  }
  D.mount = mount; D.MODULES = MODULES;
})(typeof globalThis !== 'undefined' ? globalThis : this);
