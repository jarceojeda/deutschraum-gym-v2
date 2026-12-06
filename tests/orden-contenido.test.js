// Contenido de content/orden/ (T4): cantidades, validez, coherencia del generador y de los ejercicios con el motor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DG, leerDoc, indice } from './helpers.js';
import { validarArchivo } from '../src/contenido/esquemas.js';
import { generar } from '../src/orden/generar.js';

const frases = ['principales', 'subordinadas', 'conectores'].flatMap((n) => leerDoc(`orden/frases-${n}.json`).items);
const cl = leerDoc('orden/ejercicios-clasificar.json').items, mv = leerDoc('orden/ejercicios-mover.json').items;

test('≥ 150 frases originales: principales con 3–5 inicios, subordinadas y conectores, todas con traducción y nivel', () => {
  assert.ok(frases.length >= 150, String(frases.length));
  const por = (f) => frases.filter(f).length;
  assert.ok(por((f) => f.tipo === 'principal' && !f.clave) >= 60); assert.ok(por((f) => f.tipo === 'subordinada') >= 55); assert.ok(por((f) => f.clave && f.tipo === 'principal') >= 40);
  for (const f of frases) {
    assert.ok(f.es && f.es.length > 3, f.id);
    if (f.tipo === 'principal') { assert.ok(f.inicios.length >= 3 && f.inicios.length <= 5, f.id); assert.equal(f.variantes.length, f.inicios.length, f.id); }
  }
  assert.equal(new Set(frases.map((f) => f.id)).size, frases.length, 'ids repetidos');
  assert.equal(new Set(frases.map((f) => f.frase.toLowerCase())).size, frases.length, 'frases repetidas');
  for (const n of ['A1', 'A2', 'B1']) assert.ok(frases.filter((f) => f.nivel === n).length >= 20, n);
});
test('todos los archivos de orden validan con su esquema y el índice los lista', () => {
  for (const e of indice().filter((x) => x.tema === 'orden' && x.kind !== 'items')) assert.deepEqual(validarArchivo(leerDoc(e.archivo)), [], e.archivo);
  const idx = indice().filter((e) => e.tema === 'orden'); assert.equal(idx.length, 8); assert.ok(idx.every((e) => e.propio));
});
test('los ejercicios del disco son exactamente lo que genera el generador (reproducible)', () => {
  const g = generar(frases);
  assert.deepEqual(cl, g.clasificar); assert.deepEqual(mv, g.mover);
});
test('el motor valida los ejercicios: 0 errores, una sola opción válida, pools ≥ 12', () => {
  for (const datos of [cl, mv]) {
    const store = DG.items.createStore(datos);
    assert.deepEqual(DG.items.validate(store, {}).errors, []);
  }
  assert.ok(cl.length >= 150 && mv.length >= 150);
});
test('Clasificar: 2 opciones fijas; la respuesta coincide con el tipo de frase; el verbo marcado existe', () => {
  for (const e of cl) {
    assert.deepEqual(e.options, ['En 2.ª posición', 'Al final'], e.id);
    const w = e.prompt.split(/\s+/);
    assert.equal(e.answer === 'Al final', e.meta.tipo === 'subordinada', e.id);
    assert.equal(w[e.meta.verboIdx].replace(/[.,;:!?]+$/, ''), e.meta.verbo, e.id);
    if (e.meta.tipo === 'subordinada') assert.equal(e.meta.verboIdx, w.length - 1, e.id);
  }
});
test('Mover inicio: la correcta empieza con el inicio pedido y el verbo queda 2.º; los distractores son los dos errores', () => {
  for (const e of mv) {
    assert.ok(e.answer.toLowerCase().startsWith(e.meta.inicio.toLowerCase()), e.id);
    const w = e.answer.split(/\s+/), nIni = e.meta.inicio.split(/\s+/).length;
    assert.equal(w[nIni].replace(/[.,]+$/, ''), e.meta.correcta.verbo, e.id);
    assert.deepEqual(Object.values(e.meta.tipos).map((t) => t.t).sort(), ['sin-inversion', 'verbo-final'], e.id);
    for (const o of e.options.filter((x) => x !== e.answer)) assert.equal([...o.matchAll(/\S+/g)].length, w.length, e.id);
  }
});
test('español de Chile: nada de «autobús», «coche», «móvil» ni «ordenador» en la traducción', () => {
  const malo = /\b(autob[uú]s|coche|m[oó]vil|ordenador)\b/i;
  for (const f of frases) assert.ok(!malo.test(f.es), f.id + ': ' + f.es);
});
