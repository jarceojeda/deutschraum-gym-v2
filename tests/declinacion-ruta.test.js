// T9: elección de series de «Caso y adjetivos» (pura): primero un solo bloque (un caso o un grupo de terminación), luego mezclado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { elegirSerie, elegirSprint, BLOQUES, TAM_SERIE, TAM_MEZCLA, TAM_SPRINT, INTENTOS_PARA_MEZCLAR } from '../src/declinacion/ruta.js';
import { leerDoc } from './helpers.js';

const E = leerDoc('declinacion/ejercicios.json').items, porId = new Map(E.map((e) => [e.id, e]));
const id = (l) => l;
const estadoCon = (fn) => Object.fromEntries(E.map((e) => [e.id, { a: fn(e) }]));

test('sin práctica: una serie de 10 de UN solo bloque, sin repetidos, del uso pedido y repartida entre géneros', () => {
  for (const uso of ['articulo', 'adjetivo']) {
    const s = elegirSerie(E, uso, {}, { mezclar: id });
    assert.equal(s.ids.length, TAM_SERIE); assert.equal(new Set(s.ids).size, TAM_SERIE); assert.equal(s.mezcla, false);
    assert.ok(BLOQUES[uso].includes(s.bloque), String(s.bloque));
    for (const i of s.ids) { assert.equal(porId.get(i).meta.uso, uso); assert.equal(porId.get(i).meta.bloque, s.bloque); }
    assert.ok(new Set(s.ids.map((i) => porId.get(i).meta.genero)).size >= 3, 'la serie no es de un solo género');
  }
});
test('el bloque que se ofrece es el menos practicado', () => {
  const est = estadoCon((e) => (e.meta.uso === 'articulo' && e.meta.bloque !== 'Dat' ? 3 : 0));
  assert.equal(elegirSerie(E, 'articulo', est, { mezclar: id }).bloque, 'Dat');
  const est2 = estadoCon((e) => (e.meta.uso === 'adjetivo' && e.meta.bloque !== 'strong' ? 3 : 0));
  assert.equal(elegirSerie(E, 'adjetivo', est2, { mezclar: id }).bloque, 'strong');
});
test('lo menos visto va primero dentro del bloque', () => {
  const dat = E.filter((e) => e.meta.uso === 'articulo' && e.meta.bloque === 'Dat');
  const vistos = new Set(dat.slice(0, 12).map((e) => e.id));
  const est = estadoCon((e) => (e.meta.uso === 'articulo' && e.meta.bloque === 'Dat' ? (vistos.has(e.id) ? 1 : 0) : 99));
  const s = elegirSerie(E, 'articulo', est, { mezclar: id });
  assert.equal(s.bloque, 'Dat'); for (const i of s.ids) assert.ok(!vistos.has(i), i);
});
test('cuando todos los bloques tienen práctica suficiente, la serie sale mezclada (de todos los bloques)', () => {
  const est = estadoCon(() => INTENTOS_PARA_MEZCLAR);
  for (const uso of ['articulo', 'adjetivo']) {
    const s = elegirSerie(E, uso, est, { mezclar: id });
    assert.equal(s.mezcla, true); assert.equal(s.bloque, null); assert.equal(s.ids.length, TAM_SERIE);
    assert.equal(new Set(s.ids.map((i) => porId.get(i).meta.bloque)).size, 3, uso);
  }
});
test('«mezcla» forzada: artículos y adjetivos juntos, de todos los bloques, aunque no haya práctica', () => {
  const s = elegirSerie(E, 'mezcla', {}, { mezclar: id });
  assert.equal(s.ids.length, TAM_MEZCLA); assert.equal(new Set(s.ids).size, TAM_MEZCLA); assert.equal(s.mezcla, true);
  const usos = s.ids.map((i) => porId.get(i).meta.uso); assert.ok(usos.includes('articulo') && usos.includes('adjetivo'));
  assert.ok(new Set(s.ids.map((i) => porId.get(i).meta.bloque)).size >= 4);
});
test('Sprint: 20 elecciones, mitad artículo y mitad adjetivo, sin repetidos', () => {
  const ids = elegirSprint(E, {}, { mezclar: id });
  assert.equal(ids.length, TAM_SPRINT); assert.equal(new Set(ids).size, TAM_SPRINT);
  const n = (u) => ids.filter((i) => porId.get(i).meta.uso === u).length; assert.equal(n('articulo'), TAM_SPRINT / 2); assert.equal(n('adjetivo'), TAM_SPRINT / 2);
});
test('un uso o bloque desconocido falla en voz alta', () => { assert.throws(() => elegirSerie(E, 'nada', {})); });
