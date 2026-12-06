// Caso (T8b): las listas cerradas y la elección de series (pura, sin DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { LISTAS, ejerciciosDe, elegirIds, TAM_SERIE, TAM_MEZCLA } from '../src/caso/ruta.js';
import { cargarPreposiciones } from '../src/ui/contenido.js';
import { leerDoc } from './helpers.js';

const datos = await cargarPreposiciones({ cargar: async (r) => leerDoc(r.replace('content/', '')) });
const E = datos.ejercicios, porId = new Map(E.map((e) => [e.id, e]));
const id = (l) => l;

test('cada lista sólo trae piezas de sus preposiciones y de su caso', () => {
  for (const [k, L] of Object.entries(LISTAS)) {
    const xs = ejerciciosDe(E, k); assert.ok(xs.length >= 30, k);
    for (const e of xs) { assert.ok(L.preps.includes(e.meta.base), e.id); assert.equal(e.meta.caso, L.caso, e.id); }
    for (const p of L.preps) assert.ok(xs.some((e) => e.meta.base === p), `${k}: sin piezas de «${p}»`);
  }
  assert.throws(() => ejerciciosDe(E, 'nada'));
});
test('las dos listas no se cruzan ni incluyen preposiciones de dos vías', () => {
  const a = new Set(LISTAS.dativ.preps), b = new Set(LISTAS.akkusativ.preps);
  for (const p of a) assert.ok(!b.has(p), p);
  for (const p of ['in', 'an', 'auf', 'über', 'unter', 'vor', 'hinter', 'neben', 'zwischen']) assert.ok(!a.has(p) && !b.has(p), p);
});
test('serie de una lista: tamaño, sin repetidos, reparte entre preposiciones', () => {
  for (const k of ['dativ', 'akkusativ']) {
    const ids = elegirIds(E, k, {}, { mezclar: id }); assert.equal(ids.length, TAM_SERIE); assert.equal(new Set(ids).size, TAM_SERIE);
    const bases = ids.map((i) => porId.get(i).meta.base); assert.ok(new Set(bases).size >= Math.min(5, LISTAS[k].preps.length), `${k}: ${bases}`);
  }
});
test('mezcla: mitad Dativ y mitad Akkusativ, alternadas', () => {
  const ids = elegirIds(E, 'mezcla', {}, { mezclar: id }), casos = ids.map((i) => porId.get(i).meta.caso);
  assert.equal(ids.length, TAM_MEZCLA); assert.equal(new Set(ids).size, TAM_MEZCLA);
  assert.equal(casos.filter((c) => c === 'Dat').length, TAM_MEZCLA / 2); assert.equal(casos.filter((c) => c === 'Akk').length, TAM_MEZCLA / 2);
  casos.forEach((c, i) => assert.equal(c, i % 2 ? 'Akk' : 'Dat'));
});
test('prefiere lo menos practicado dentro de cada preposición', () => {
  const todos = ejerciciosDe(E, 'dativ'), vistos = {}, nuevos = new Set(), cuenta = {};
  for (const e of todos) { cuenta[e.meta.base] = (cuenta[e.meta.base] || 0) + 1; if (cuenta[e.meta.base] <= 2) nuevos.add(e.id); else vistos[e.id] = { a: 3, ls: 3 }; }
  const ids = elegirIds(E, 'dativ', vistos, { mezclar: id });
  assert.equal(ids.filter((i) => nuevos.has(i)).length, ids.length);
});
