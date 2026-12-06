// T8c: el recomendador del inicio (puro).
import test from 'node:test';
import assert from 'node:assert/strict';
import { recomendar, temaDePantalla, ORDEN_TEMAS, NOMBRES } from '../src/inicio/recomendar.js';

test('con tarjetas por repasar, recomienda el mazo', () => {
  const r = recomendar({ mazo: { total: 5, paraRepasar: 2 }, recientes: {} });
  assert.equal(r.tema, 'mazo'); assert.match(r.detalle, /2 tarjetas/);
  assert.match(recomendar({ mazo: { total: 1, paraRepasar: 1 } }).detalle, /1 tarjeta para/);
});
test('sin nada previo, empieza por Piezas y sigue el orden', () => {
  const rec = {}; const vistos = [];
  for (let i = 0; i < ORDEN_TEMAS.length; i++) { const r = recomendar({ recientes: rec }); vistos.push(r.tema); rec[r.tema] = 1000 + i; }
  assert.deepEqual(vistos, ORDEN_TEMAS);
  assert.match(recomendar({}).detalle, /^Aún no lo has probado/);
});
test('con todo practicado, el que hace más tiempo; nunca el recién hecho', () => {
  const rec = Object.fromEntries(ORDEN_TEMAS.map((t, i) => [t, 100 + i]));
  assert.equal(recomendar({ recientes: rec }).tema, 'piezas');
  rec.piezas = 999; assert.equal(recomendar({ recientes: rec }).tema, 'orden');
  assert.doesNotMatch(recomendar({ recientes: rec }).detalle, /Aún no/);
});
test('toda recomendación tiene título en español y detalle', () => {
  for (const t of ORDEN_TEMAS) { const rec = Object.fromEntries(ORDEN_TEMAS.filter((x) => x !== t).map((x) => [x, 5])); const r = recomendar({ recientes: rec }); assert.equal(r.tema, t); assert.equal(r.titulo, NOMBRES[t]); assert.ok(r.detalle.length > 10); }
});
test('qué pantallas cuentan como práctica de qué tema', () => {
  const m = { practica: 'piezas', sprint: 'piezas', 'orden-clasificar': 'orden', 'orden-mover': 'orden', 'orden-sprint': 'orden', 'moldes-practica': 'moldes', 'verbos-practica': 'caso', 'caso-practica': 'caso', 'genero-practica': 'genero', 'pasado-practica': 'pasado', 'hablar-practica': 'hablar' };
  for (const [k, v] of Object.entries(m)) assert.equal(temaDePantalla(k), v, k);
  for (const k of ['inicio', 'leccion', 'mazo', 'mazo-practica', 'progreso', 'caso-leccion', 'caso-resumen']) assert.equal(temaDePantalla(k), null, k);
});

// T9: «Caso y adjetivos» entra en el recomendador (después de Caso) y sus pantallas cuentan como práctica de ese tema.
test('T9: «declinacion» está en el orden, tiene título y sus pantallas cuentan como práctica', () => {
  assert.ok(ORDEN_TEMAS.includes('declinacion'));
  assert.equal(ORDEN_TEMAS.indexOf('declinacion'), ORDEN_TEMAS.indexOf('caso') + 1);
  assert.match(NOMBRES.declinacion, /Caso y adjetivos/);
  for (const p of ['declinacion-practica', 'declinacion-sprint']) assert.equal(temaDePantalla(p), 'declinacion', p);
  const rec = Object.fromEntries(ORDEN_TEMAS.filter((x) => x !== 'declinacion').map((x) => [x, 5]));
  const r = recomendar({ recientes: rec }); assert.equal(r.tema, 'declinacion'); assert.match(r.detalle, /^Aún no lo has probado/);
});
