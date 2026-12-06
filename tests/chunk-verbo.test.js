// T5a: el esquema `chunk` se extiende para piezas que empiezan por un VERBO (verbos con Dativ), no por una preposición.
// Pruebas escritas ANTES que el código y vistas fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarChunk, validarArchivo } from '../src/contenido/esquemas.js';

const codigos = (errs) => errs.map((e) => e.code).sort();
const sin = (o, ...ks) => { const c = { ...o }; ks.forEach((k) => delete c[k]); return c; };
const VERBO = { id: 'vd-helfen-1', de: 'helfe meinem Bruder', es: 'ayudo a mi hermano', verbo: 'helfe', lema: 'helfen', caso: 'Dat', genero: 'm', nivel: 'A1', tags: ['verbo-dativ', 'helfen'] };
const PREP = { id: 'prep-mit-dem-bus', de: 'mit dem Bus', es: 'en autobús', prep: 'mit', caso: 'Dat', genero: 'm', nivel: 'A1', tags: ['dativ'] };

test('una pieza de verbo válida: empieza por el verbo y no lleva prep', () => {
  assert.deepEqual(validarChunk(VERBO), []);
  assert.deepEqual(validarArchivo({ kind: 'chunk', version: 1, tema: 'verbos-dativ', items: [VERBO] }), []);
});
test('las piezas con preposición siguen siendo válidas (nada cambia)', () => { assert.deepEqual(validarChunk(PREP), []); });
test('una pieza necesita prep o verbo, y no las dos', () => {
  assert.deepEqual(codigos(validarChunk(sin(VERBO, 'verbo', 'lema'))), ['campo-faltante']);
  assert.deepEqual(codigos(validarChunk({ ...VERBO, prep: 'mit' })), ['prep-y-verbo']);
});
test('la pieza de verbo debe empezar por «verbo» y declarar su infinitivo (`lema`)', () => {
  assert.deepEqual(codigos(validarChunk({ ...VERBO, de: 'meinem Bruder helfe' })), ['pieza-sin-verbo']);
  assert.deepEqual(codigos(validarChunk(sin(VERBO, 'lema'))), ['campo-faltante']);
  assert.deepEqual(codigos(validarChunk({ ...VERBO, lema: '' })), ['campo-vacio']);
});
test('el resto de reglas de chunk se mantienen en las piezas de verbo', () => {
  assert.deepEqual(codigos(validarChunk({ ...VERBO, de: 'helfe meinem ___' })), ['hueco-en-pieza']);
  assert.deepEqual(codigos(validarChunk({ ...VERBO, de: 'helfe meinem Bruder.' })), ['pieza-con-puntuacion']);
  assert.deepEqual(codigos(validarChunk({ ...VERBO, caso: 'Nom' })), ['valor-invalido']);
});
