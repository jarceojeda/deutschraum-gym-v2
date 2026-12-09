// Paso 7 del roadmap (R07 · C-B03, G-B05): una sola definición de «dominado» (DISEÑO P1 + sin ayuda que revele la respuesta).
// Escritas ANTES del cambio del motor y vistas fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DG, leerDoc, memStorage } from './helpers.js';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

const ejercicios = leerDoc('preposiciones/ejercicios.json').items;
const H = 3600000, DIA = 24 * H;
const T0 = new Date(2026, 0, 10, 12, 0, 0).getTime();
const porId = new Map(ejercicios.map((e) => [e.id, e]));
function reloj(t0 = T0) { let t = t0; return { now: () => t, advance: (ms) => { t += ms; } }; }
function motor(storage = memStorage()) {
  const clock = reloj();
  const eng = DG.engine.createEngine({ data: ejercicios, storage, clock, rng: DG.rng.create(5), key: 'dg.piezas' });
  return { eng, clock, storage };
}
/** Una sesión por ids con UN ítem; se responde tras `ms` con las opciones dadas. */
function responder(eng, clock, id, ms, aopts = {}, bien = true) {
  const s = eng.startSession({ kind: 'ids', ids: [id], size: 1, retries: false });
  s.view(); clock.advance(ms);
  const it = porId.get(id);
  const out = s.answer(bien ? it.answer : it.options.find((o) => o !== it.answer), aopts);
  s.finish(); return out;
}
const ID = ejercicios[0].id;

test('acertar con ayuda visible: nota 1 en el repaso (como «casi») y no suma días rápidos', () => {
  const { eng, clock } = motor();
  responder(eng, clock, ID, 1500, { ayuda: true });
  const is = eng.state().items[ID], u = eng.state().units[eng.store.byId[ID].unit];
  assert.equal((is.fd || []).length, 0, 'con ayuda no cuenta como acierto rápido');
  assert.equal(is.ay, 1, 'se registra que hubo ayuda');
  // SRS: una nota 1 deja la unidad con menos intervalo que una nota 2
  const b = motor(); responder(b.eng, b.clock, ID, 1500);
  assert.ok(u.i <= b.eng.state().units[b.eng.store.byId[ID].unit].i);
});

test('dos aciertos seguidos con ayuda NUNCA dan «dominado»; tres días sin ayuda y rápidos sí', () => {
  const { eng, clock } = motor();
  for (let d = 0; d < 3; d++) { responder(eng, clock, ID, 1200, { ayuda: true }); clock.advance(DIA); }
  assert.equal(eng.dominado(ID), false);
  for (let d = 0; d < 3; d++) { responder(eng, clock, ID, 1200); clock.advance(DIA); }
  assert.equal(eng.dominado(ID), true);
  responder(eng, clock, ID, 1200, {}, false);
  assert.equal(eng.dominado(ID), false, 'un fallo después lo quita');
});

test('rápido depende de cómo se responde: construir (letras, fichas, texto) ≤ 8 s; elegir ≤ 4 s', () => {
  const { eng, clock } = motor();
  responder(eng, clock, ID, 6000, { kind: 'choice' });
  assert.equal((eng.state().items[ID].fd || []).length, 0, 'elegir en 6 s no es rápido');
  clock.advance(DIA);
  responder(eng, clock, ID, 6000, { kind: 'letters' });
  assert.equal(eng.state().items[ID].fd.length, 1, 'armar con letras en 6 s sí');
});

test('QA: escribir el par Wo/Wohin (kind pair, modo escribir) también es construir: ≤ 8 s', () => {
  const { eng, clock } = motor();
  responder(eng, clock, ID, 6000, { kind: 'pair', mode: 'write' });
  assert.equal(eng.state().items[ID].fd.length, 1, 'teclear dos respuestas en 6 s es rápido');
});

test('unidadDominada: la unidad está dominada si uno de sus ítems lo está y ninguno está en «Mis errores»', () => {
  const { eng, clock } = motor();
  const u = eng.store.byId[ID].unit;
  assert.equal(eng.unidadDominada(u), false);
  for (let d = 0; d < 3; d++) { responder(eng, clock, ID, 1200); clock.advance(DIA); }
  assert.equal(eng.unidadDominada(u), true);
});

test('progreso antiguo (sin campos nuevos) carga y responde sin errores', () => {
  const st = memStorage(); const a = motor(st); responder(a.eng, a.clock, ID, 1200);
  const raw = JSON.parse(st.getItem('dg.piezas')); delete raw.items[ID].ay; st.setItem('dg.piezas', JSON.stringify(raw));
  const b = motor(st); responder(b.eng, b.clock, ID, 1200, { ayuda: true });
  assert.equal(b.eng.state().items[ID].ay, 1);
});

test('pantalla: prep-031 dos veces con la regla (nivel 2) a la vista → «Mi progreso» muestra 0 dominados', () => {
  const dom = abrirApp({ ajustes: { auto: false } }); const w = dom.window, d = w.document;
  for (let k = 0; k < 2; k++) {
    w.DGUI.app.start({ kind: 'ids', ids: ['prep-031'] });
    d.querySelector('#ver-regla').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));   // la regla aplicada (nivel 2), abierta
    d.querySelector('[data-opt="zur"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  }
  const st = w.DGUI.engine.state().items['prep-031'];
  assert.equal(st.ay, 2, 'las dos respuestas cuentan como asistidas');
  w.DGUI.app.progreso();
  const fila = d.querySelector('.pg-mod[data-module="praepositionen"]');
  assert.match(fila.querySelector('.en').textContent, /^0 dominados/);
  cerrarTodas();
});

test('resumen: no dice «ayer no sabías» y «Mi progreso» explica la definición real', () => {
  const dom = abrirApp({ ajustes: { auto: false } }); const w = dom.window, d = w.document;
  w.DGUI.app.start({ kind: 'ids', ids: ['prep-031'] });
  d.querySelector('[data-opt="zur"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  d.querySelector('#next').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.doesNotMatch(d.body.textContent, /ayer no sabías/);
  w.DGUI.app.progreso();
  assert.doesNotMatch(d.body.textContent, /repasado con éxito 2 veces/);
  assert.match(d.body.textContent, /sin ayuda/);
  cerrarTodas();
});
