// T3 · Latencia en el motor: tiempo de respuesta por ítem, «rápido», días distintos y «dominado».
// Estas pruebas se escribieron ANTES del cambio del motor y se vieron fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DG, leerDoc, memStorage } from './helpers.js';

const ejercicios = leerDoc('preposiciones/ejercicios.json').items;
const MIN = 60000, H = 3600000, DIA = 24 * H;
// Mediodía local: sumar minutos no cambia de día; sumar 36 h siempre sí.
const T0 = new Date(2026, 0, 10, 12, 0, 0).getTime();

function reloj(t0 = T0) { let t = t0; return { now: () => t, advance: (ms) => { t += ms; } }; }
function motor({ clock = reloj(), storage = memStorage(), config, seed = 5 } = {}) {
  const eng = DG.engine.createEngine({ data: ejercicios, storage, clock, rng: DG.rng.create(seed), config, key: 'dg.piezas' });
  return { eng, clock, storage };
}
const porId = new Map(ejercicios.map((e) => [e.id, e]));
/** Muestra el ítem actual, «piensa» `ms` y responde (bien o mal). Devuelve el id. */
function jugar(s, clock, ms, bien = true) {
  const v = s.view(); const it = porId.get(v.id);
  clock.advance(ms);
  const resp = bien ? it.answer : it.options.find((o) => o !== it.answer);
  s.answer(resp);
  return it.id;
}

test('el motor guarda el tiempo de respuesta del primer intento (desde que se ve la pieza)', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 3 });
  const id = jugar(s, clock, 2500);
  const lt = eng.state().items[id].lt;
  assert.equal(lt.n, 1);
  assert.equal(lt.avg, 2500);
  assert.equal(s.summary().log[0].ms, 2500);
});

test('el tiempo corre desde que se MUESTRA el ítem, no desde que se contestó el anterior', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 3 });
  jugar(s, clock, 1000);
  clock.advance(60000);             // el usuario lee el feedback un minuto: no cuenta
  const id2 = jugar(s, clock, 1800);
  assert.equal(eng.state().items[id2].lt.avg, 1800);
});

test('responder sin haber mostrado el ítem no inventa un tiempo', () => {
  const { eng } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 3 });
  const it = s.currentItem();
  s.answer(it.answer);
  assert.equal(eng.state().items[it.id].lt, undefined);
  assert.equal(s.summary().log[0].ms, null);
});

test('un tiempo enorme (dejó el teléfono) se recorta a latCapMs', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 3 });
  const id = jugar(s, clock, 10 * MIN);
  assert.equal(eng.state().items[id].lt.avg, eng.cfg.latCapMs);
});

test('s.skipTiming() descarta el tiempo del ítem actual (pantalla oculta) pero cuenta el acierto', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 3 });
  const v = s.view(); clock.advance(5000); s.skipTiming();
  const it = porId.get(v.id); clock.advance(9000); s.answer(it.answer);
  const is = eng.state().items[it.id];
  assert.equal(is.a, 1); assert.equal(is.lt, undefined); assert.equal(s.summary().log[0].ms, null);
  assert.deepEqual(is.fd || [], []);   // sin tiempo fiable no se puede decir «rápido»
});

test('sólo cuenta el primer intento: el reintento del mismo ítem no toca el tiempo', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 12 });
  const id = jugar(s, clock, 3000, false);       // fallo
  let guard = 0, hecho = false;
  while (!s.done() && guard++ < 40) {
    const v = s.view();
    if (v.id === id && v.retry) { jugar(s, clock, 500); hecho = true; } else jugar(s, clock, 3000);
  }
  assert.ok(hecho, 'el fallo debía volver como reintento');
  assert.equal(eng.state().items[id].lt.n, 1);
  assert.equal(eng.state().items[id].lt.avg, 3000);
});

test('un fallo guarda tiempo pero no cuenta como «rápido»', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 3 });
  const id = jugar(s, clock, 800, false);
  assert.equal(eng.state().items[id].lt.n, 1);
  assert.deepEqual(eng.state().items[id].fd || [], []);
});

test('acierto lento (> fastMs) no cuenta como rápido; acierto rápido sí, y el mismo día no se repite', () => {
  const { eng, clock } = motor();
  const id = ejercicios[0].id;
  const una = (ms, bien = true) => {
    const s = eng.startSession({ kind: 'ids', ids: [id], size: 1 });
    jugar(s, clock, ms, bien); s.finish(); clock.advance(2 * MIN);
  };
  una(eng.cfg.fastMs + 1);
  assert.deepEqual(eng.state().items[id].fd || [], []);
  una(eng.cfg.fastMs);
  assert.equal(eng.state().items[id].fd.length, 1);
  una(1200); una(900);
  assert.equal(eng.state().items[id].fd.length, 1, 'varios aciertos rápidos el MISMO día valen 1 día');
});

test('«dominado» = acierto rápido en ≥ 3 días DISTINTOS y último intento correcto; nunca antes', () => {
  const { eng, clock } = motor();
  const id = ejercicios[0].id;
  const dia = (ms = 1500, bien = true) => {
    const s = eng.startSession({ kind: 'ids', ids: [id], size: 1 });
    jugar(s, clock, ms, bien); s.finish(); clock.advance(36 * H);
  };
  assert.equal(eng.dominado(id), false);            // sin datos
  dia(); assert.equal(eng.dominado(id), false);
  dia(); assert.equal(eng.dominado(id), false);     // 2 días: aún no
  dia(); assert.equal(eng.dominado(id), true);      // 3 días distintos
  dia(1500, false);                                  // un fallo después: ya no se afirma «dominado»
  assert.equal(eng.dominado(id), false);
  dia(); assert.equal(eng.dominado(id), true);
});

test('3 aciertos rápidos el mismo día NO son dominado', () => {
  const { eng, clock } = motor();
  const id = ejercicios[0].id;
  for (let i = 0; i < 3; i++) { const s = eng.startSession({ kind: 'ids', ids: [id], size: 1 }); jugar(s, clock, 1000); s.finish(); clock.advance(2 * MIN); }
  assert.equal(eng.dominado(id), false);
});

test('latencia(ids) resume tiempo medio, ítems con datos y dominados', () => {
  const { eng, clock } = motor();
  const [a, b, c] = ejercicios.slice(0, 3).map((e) => e.id);
  const responder = (id, ms) => { const s = eng.startSession({ kind: 'ids', ids: [id], size: 1 }); jugar(s, clock, ms); s.finish(); clock.advance(36 * H); };
  responder(a, 2000); responder(b, 4000);
  const r = eng.latencia([a, b, c]);
  assert.equal(r.total, 3); assert.equal(r.conDatos, 2); assert.equal(r.dominados, 0);
  assert.equal(r.mediaMs, 3000);
  assert.deepEqual(eng.latencia([c]), { total: 1, conDatos: 0, dominados: 0, mediaMs: null, rapidos: 0 });
});

test('la media se acerca al tiempo reciente (promedio móvil) y n sigue contando', () => {
  const { eng, clock } = motor();
  const id = ejercicios[0].id;
  for (const ms of [6000, 6000, 2000, 2000, 2000, 2000]) { const s = eng.startSession({ kind: 'ids', ids: [id], size: 1 }); jugar(s, clock, ms); s.finish(); clock.advance(2 * MIN); }
  const lt = eng.state().items[id].lt;
  assert.equal(lt.n, 6);
  assert.ok(lt.avg < 4000 && lt.avg > 2000, 'avg=' + lt.avg);
});

test('el tiempo y los días sobreviven a guardar y reabrir', () => {
  const storage = memStorage(), clock = reloj(), id = ejercicios[0].id;
  const a = motor({ storage, clock }).eng;
  const s = a.startSession({ kind: 'ids', ids: [id], size: 1 }); jugar(s, clock, 1400); s.finish();
  const b = motor({ storage, clock }).eng;
  assert.equal(b.state().items[id].lt.avg, 1400);
  assert.equal(b.state().items[id].fd.length, 1);
});

test('retries:false en la sesión (Sprint): un fallo no se reinserta en la cola', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 8, retries: false });
  assert.equal(s.length(), 8);
  let n = 0; while (!s.done() && n++ < 30) jugar(s, clock, 1000, false);
  assert.equal(n, 8);
  const normal = motor({ seed: 5 }).eng.startSession({ modules: ['praepositionen'], size: 8 });
  assert.equal(normal.length(), 8);
});

test('no se rompe el progreso antiguo (sin lt ni fd)', () => {
  const storage = memStorage(), id = ejercicios[0].id;
  const base = motor({ storage }).eng; base.state().items[id] = { a: 3, f: 1, ls: 1, lr: 1 }; base.progress.save();
  const { eng } = motor({ storage });
  assert.equal(eng.dominado(id), false);
  assert.equal(eng.latencia([id]).conDatos, 0);
});

test('answer() devuelve ms (para mostrar «2,1 s» al instante) y null si no hay tiempo fiable', () => {
  const { eng, clock } = motor();
  const s = eng.startSession({ modules: ['praepositionen'], size: 3 });
  const v = s.view(); clock.advance(2100);
  assert.equal(s.answer(porId.get(v.id).answer).ms, 2100);
  const it = s.currentItem();
  assert.equal(s.answer(it.answer).ms, null);   // sin view(): nunca se mostró
});
