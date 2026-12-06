// T7 · rutas puras de Pasado: qué verbo conjugar y la ficha completa de un verbo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leerDoc } from './helpers.js';
import { verbosParaConjugar, elegirVerbo, fichaVerbo, TAM_SERIE, TAM_SPRINT } from '../src/pasado/ruta.js';
import { SIETE, VERBOS } from '../tools/pasado-datos.js';

const conj = leerDoc('pasado/conjugar.json').items, lista = verbosParaConjugar(conj);

test('la lista de verbos tiene los 3 grupos y 12 huecos por verbo (6 por cada uno de los 7)', () => {
  assert.equal(lista.length, VERBOS.filter((v) => !v.noConj).length + SIETE.length);
  for (const v of lista) assert.equal(v.ids.length, v.grupo === 'siete' ? 6 : 12, v.lema);
  assert.deepEqual([...new Set(lista.map((v) => v.grupo))].sort(), ['haben', 'sein', 'siete']);
  assert.equal(TAM_SERIE, 10); assert.equal(TAM_SPRINT, 20);
});

test('elegirVerbo: el menos practicado; si empatan, el primero; sin datos, el primero', () => {
  assert.equal(elegirVerbo(lista, {}).lema, lista[0].lema);
  const estado = {}; for (const id of lista[0].ids) estado[id] = { a: 3 };
  assert.equal(elegirVerbo(lista, estado).lema, lista[1].lema);
  for (const v of lista.slice(1)) for (const id of v.ids) estado[id] = { a: 1 };
  estado[lista[5].ids[0]] = { a: 0 };
  assert.equal(elegirVerbo(lista, estado).lema, lista[5].lema);
  assert.throws(() => elegirVerbo([], {}), /no hay verbos/);
});

test('fichaVerbo: 6 filas con presente y Perfekt (o Präteritum en los 7), con el auxiliar concordado', () => {
  const f = fichaVerbo(conj, 'fahren');
  assert.equal(f.tipoPasado, 'Perfekt'); assert.equal(f.filas.length, 6);
  assert.deepEqual(f.filas.map((x) => x.persona), ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie (plural)']);
  assert.deepEqual(f.filas.map((x) => x.presente), ['fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren']);
  assert.deepEqual(f.filas.map((x) => x.pasado), ['bin gefahren', 'bist gefahren', 'ist gefahren', 'sind gefahren', 'seid gefahren', 'sind gefahren']);
  const k = fichaVerbo(conj, 'können'); assert.equal(k.tipoPasado, 'Präteritum'); assert.deepEqual(k.filas.map((x) => x.pasado), ['konnte', 'konntest', 'konnte', 'konnten', 'konntet', 'konnten']); assert.equal(k.filas[0].presente, null);
});
