// Ruta de una práctica de Moldes (puro): bloques de 8 con el MISMO marco y al final un intercalado de los marcos del grupo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { armarRuta, elegirGrupo, TAM_BLOQUE, TAM_MEZCLA } from '../src/moldes/ruta.js';

const ids = (m, n) => Array.from({ length: n }, (_, i) => `${m}-${i + 1}`);
const POR = new Map([['a-wo', ids('a-wo', 10)], ['a-wohin', ids('a-wohin', 10)], ['b-wo', ids('b-wo', 9)], ['b-wohin', ids('b-wohin', 9)]]);
const GA = { grupo: 'a', marcos: ['a-wo', 'a-wohin'] }, GB = { grupo: 'b', marcos: ['b-wo', 'b-wohin'] };
const sinAzar = (l) => [...l];   // el desempate «al azar» se vuelve predecible

test('constantes: bloques de 8 y mezcla de 12 (DISEÑO P4: series de 8–12)', () => { assert.equal(TAM_BLOQUE, 8); assert.equal(TAM_MEZCLA, 12); });

test('la ruta es: un bloque por marco (8 del mismo marco) y luego una mezcla de los marcos del grupo', () => {
  const r = armarRuta(GA, POR, {}, { mezclar: sinAzar });
  assert.deepEqual(r.map((e) => e.tipo), ['bloque', 'bloque', 'mezcla']);
  assert.deepEqual(r.map((e) => e.marco ?? null), ['a-wo', 'a-wohin', null]);
  assert.equal(r[0].ids.length, 8); assert.ok(r[0].ids.every((i) => i.startsWith('a-wo-')));
  assert.equal(r[1].ids.length, 8); assert.ok(r[1].ids.every((i) => i.startsWith('a-wohin-')));
  assert.equal(r[2].ids.length, 12);
  assert.equal(r[2].ids.filter((i) => i.startsWith('a-wo-')).length, 6, 'mitad y mitad');
  assert.equal(new Set(r[2].ids).size, 12);
});

test('con tres marcos hay tres bloques y la mezcla reparte a partes iguales (4 de cada uno)', () => {
  const g = { grupo: 'c', marcos: ['x', 'y', 'z'] }, por = new Map(['x', 'y', 'z'].map((m) => [m, ids(m, 10)]));
  const r = armarRuta(g, por, {}, { mezclar: sinAzar });
  assert.deepEqual(r.map((e) => e.tipo), ['bloque', 'bloque', 'bloque', 'mezcla']);
  for (const m of ['x', 'y', 'z']) assert.equal(r[3].ids.filter((i) => i.startsWith(`${m}-`)).length, 4, m);
});

test('prefiere lo menos visto: en el bloque salen primero los huecos con menos intentos, y la mezcla estrena los que no salieron en los bloques', () => {
  const estado = {}; for (const i of ids('a-wo', 10).slice(0, 8)) estado[i] = { a: 5, ls: 100 };   // 8 ya vistos; faltan los nº 9 y 10
  const r = armarRuta(GA, POR, estado, { mezclar: sinAzar });
  assert.ok(r[0].ids.includes('a-wo-9') && r[0].ids.includes('a-wo-10'), 'lo nuevo va primero');
  const bloque = new Set([...r[0].ids, ...r[1].ids]);
  const nuevosEnMezcla = r[2].ids.filter((i) => !bloque.has(i));
  // los 2 de cada marco que NO salieron en los bloques entran primero en la mezcla (a-wo: los 2 ya vistos que quedaron fuera; a-wohin: sus nº 9 y 10)
  assert.deepEqual(nuevosEnMezcla.sort(), ['a-wo-7', 'a-wo-8', 'a-wohin-10', 'a-wohin-9']);
});

test('si un marco tiene menos huecos que un bloque, usa los que hay', () => {
  const por = new Map([['a-wo', ids('a-wo', 8)], ['a-wohin', ids('a-wohin', 8)]]);
  const r = armarRuta(GA, por, {}, { mezclar: sinAzar, tamBloque: 12 });
  assert.equal(r[0].ids.length, 8); assert.equal(r[2].ids.length, 12);
});

test('elegirGrupo: el grupo menos practicado (promedio de intentos por hueco); empate → el primero', () => {
  assert.equal(elegirGrupo([GA, GB], POR, {}).grupo, 'a');
  const estado = {}; for (const i of [...POR.get('a-wo'), ...POR.get('a-wohin')]) estado[i] = { a: 3, ls: 1 };
  assert.equal(elegirGrupo([GA, GB], POR, estado).grupo, 'b');
  assert.equal(elegirGrupo([GA], POR, estado).grupo, 'a');
  assert.throws(() => elegirGrupo([], POR, {}));
});
