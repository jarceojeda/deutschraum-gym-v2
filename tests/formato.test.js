// T3b · género y caso: color + forma + palabra (el color nunca es la única señal).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERO, CASO, generoDe, casoDe, articuloDe, mensajeResultado } from '../src/piezas/formato.js';
import { leerDoc } from './helpers.js';

const ejercicios = leerDoc('preposiciones/ejercicios.json').items;

test('cada género tiene clase, FORMA distinta, artículo y nombre en español', () => {
  assert.deepEqual(Object.keys(GENERO), ['m', 'f', 'n', 'pl']);
  const formas = Object.values(GENERO).map((g) => g.forma), clases = Object.values(GENERO).map((g) => g.cls);
  assert.equal(new Set(formas).size, 4); assert.equal(new Set(clases).size, 4);
  for (const g of Object.values(GENERO)) { assert.ok(g.palabra && g.nombre && g.forma); }
  assert.deepEqual(['m', 'f', 'n', 'pl'].map((k) => GENERO[k].palabra), ['der', 'die', 'das', 'die']);
});

test('los 4 casos tienen clase, letra y nombre distintos', () => {
  assert.deepEqual(Object.keys(CASO), ['Nom', 'Akk', 'Dat', 'Gen']);
  assert.equal(new Set(Object.values(CASO).map((c) => c.letra)).size, 4);
  assert.equal(CASO.Dat.nombre, 'Dativ');
});

test('todas las piezas tienen caso; todas tienen género salvo 7 sin artículo propio (zu Hause, seit zwei Wochen, bis zum…)', () => {
  const sin = [];
  for (const e of ejercicios) { assert.ok(casoDe(e), 'caso de ' + e.id); if (!generoDe(e)) sin.push(e.answer); }
  assert.deepEqual(sin.sort(), ['bis zum Bahnhof', 'bis zum Ende', 'bis zur Ampel', 'bis zur Kreuzung', 'nach Hause', 'seit zwei Wochen', 'zu Hause']);
  assert.equal(articuloDe(ejercicios.find((e) => e.answer === 'zu Hause')), null);
});

test('articuloDe: artículo y sustantivo de la pieza según su género', () => {
  const bus = ejercicios.find((e) => e.id === 'pz-mit-dem-bus');
  assert.deepEqual(articuloDe(bus), { palabra: 'der', sustantivo: 'Bus', texto: 'der Bus' });
  const schweiz = ejercicios.find((e) => e.id === 'pz-aus-der-schweiz');
  assert.equal(articuloDe(schweiz).texto, 'die Schweiz');
  assert.equal(generoDe(schweiz).cls, 'g-f');
});

test('mensajeResultado: honesto, sin halagos falsos ni reproche', () => {
  assert.equal(mensajeResultado(0.95).nivel, 'alto'); assert.equal(mensajeResultado(0.8).nivel, 'medio'); assert.equal(mensajeResultado(0.3).nivel, 'bajo');
  for (const p of [0, 0.3, 0.8, 1]) { const m = mensajeResultado(p).texto; assert.ok(m.length > 10 && !/dominad|perfect|genial/i.test(m)); }
  assert.equal(mensajeResultado(null).nivel, 'bajo');
});
