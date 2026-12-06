// T5c · «rápido» calibrado con los tiempos reales de Jorge: una SUGERENCIA (P25 de sus tiempos), nunca un cambio automático.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sugerirRapido, MIN_RESPUESTAS, PERCENTIL } from '../src/piezas/calibrar.js';

// estado del motor: items con lt {n, avg} y lr (1 = último intento correcto)
const it = (avg, n, lr = 1) => ({ lt: { n, avg }, lr });
const estado = (...xs) => Object.fromEntries(xs.map((x, i) => ['i' + i, x]));
const ids = (e) => Object.keys(e);

test('constantes: se exigen 30 respuestas y se usa el percentil 25', () => { assert.equal(MIN_RESPUESTAS, 30); assert.equal(PERCENTIL, 0.25); });

test('con menos de 30 respuestas dice que no hay datos suficientes y deja el umbral como está', () => {
  const e = estado(it(2000, 10), it(3000, 19));   // 29 respuestas
  const s = sugerirRapido(e, ids(e), { fastMs: 4000 });
  assert.equal(s.estado, 'sin-datos'); assert.equal(s.respuestas, 29); assert.equal(s.faltan, 1); assert.equal(s.actualMs, 4000);
  assert.equal('sugeridoMs' in s, false, 'no propone ningún número');
  assert.equal(sugerirRapido({}, [], { fastMs: 4000 }).estado, 'sin-datos');
});

test('con ≥ 30 respuestas sugiere el percentil 25 de los tiempos (ponderado por respuestas), redondeado a medio segundo', () => {
  // 40 respuestas: 10 a 1,6 s · 10 a 2,6 s · 10 a 3,4 s · 10 a 6 s → el 25 % más veloz llega hasta 1,6 s (10 de 40)
  const e = estado(it(1600, 10), it(2600, 10), it(3400, 10), it(6000, 10));
  const s = sugerirRapido(e, ids(e), { fastMs: 4000 });
  assert.equal(s.estado, 'ok'); assert.equal(s.respuestas, 40); assert.equal(s.p25Ms, 1600); assert.equal(s.sugeridoMs, 1500); assert.equal(s.actualMs, 4000);
  // si el 25 % cae dentro del 2.º grupo (11 de 40 en el primero)
  const e2 = estado(it(1600, 5), it(2600, 15), it(3400, 10), it(6000, 10));
  assert.equal(sugerirRapido(e2, ids(e2), { fastMs: 4000 }).p25Ms, 2600);
  assert.equal(sugerirRapido(e2, ids(e2), { fastMs: 4000 }).sugeridoMs, 2500);
});

test('sólo cuentan las piezas pedidas y cuyo último intento fue correcto; los límites son 1,5 s y 15 s', () => {
  const e = estado(it(900, 40), it(500, 40, 0), it(20000, 40));   // la 2.ª falló al final; la 3.ª es muy lenta
  const s = sugerirRapido(e, ['i0', 'i2'], { fastMs: 4000 });
  assert.equal(s.respuestas, 80); assert.equal(s.sugeridoMs, 1500, 'mínimo 1,5 s');
  const lenta = estado(it(25000, 40)); assert.equal(sugerirRapido(lenta, ids(lenta), { fastMs: 8000 }).sugeridoMs, 15000, 'máximo 15 s');
  assert.equal(sugerirRapido(estado({ lr: 1 }, it(1000, 0)), ['i0', 'i1', 'nada'], { fastMs: 4000 }).estado, 'sin-datos', 'sin tiempos o ids que no existen no cuentan');
});

test('es de sólo lectura: no modifica el estado ni el umbral que recibe', () => {
  const e = estado(it(1600, 10), it(2600, 10), it(3400, 10), it(6000, 10)), copia = JSON.stringify(e), cfg = { fastMs: 4000 };
  sugerirRapido(e, ids(e), cfg); assert.equal(JSON.stringify(e), copia); assert.deepEqual(cfg, { fastMs: 4000 });
});
