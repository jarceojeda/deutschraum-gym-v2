// T7: esquema nuevo `participio` (pieza de pasado = auxiliar + participio). Pruebas escritas ANTES que el código y vistas fallar.
// Por qué un esquema nuevo: `chunk` exige `caso` (Akk/Dat/Gen) y que la pieza empiece por una preposición o un verbo con Dativ; «habe gekauft» no tiene caso.
//  · `participio` = {id, de, es, lema, aux, participio, forma, prefijo?, nivel, tags[]}; `de` es siempre «habe/bin + participio» (persona ich).
//  · `aux` sale de una lista cerrada (VERBOS_SEIN): los demás llevan haben por defecto.
//  · `forma` dice cómo se hace el participio: regular (ge-…-t), fuerte (ge-…-en), mixto (ge-…-t con cambio de vocal),
//    separable (ein·ge·kauft: ge- entre el prefijo y la raíz; lleva `prefijo`) o inseparable (sin ge-: besucht).
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarParticipio, validarArchivo, VERBOS_SEIN } from '../src/contenido/esquemas.js';

const codigos = (errs) => errs.map((e) => e.code).sort();
const sin = (o, ...ks) => { const c = { ...o }; ks.forEach((k) => delete c[k]); return c; };

const REG = { id: 'pp-kaufen', de: 'habe gekauft', es: 'comprar', lema: 'kaufen', aux: 'haben', participio: 'gekauft', forma: 'regular', nivel: 'A1', tags: ['regular'] };
const FUERTE = { id: 'pp-gehen', de: 'bin gegangen', es: 'ir', lema: 'gehen', aux: 'sein', participio: 'gegangen', forma: 'fuerte', nivel: 'A1', tags: ['fuerte', 'sein'] };
const SEP = { id: 'pp-einkaufen', de: 'habe eingekauft', es: 'hacer las compras', lema: 'einkaufen', aux: 'haben', participio: 'eingekauft', forma: 'separable', prefijo: 'ein', nivel: 'A1', tags: ['separable'] };
const INSEP = { id: 'pp-besuchen', de: 'habe besucht', es: 'visitar', lema: 'besuchen', aux: 'haben', participio: 'besucht', forma: 'inseparable', nivel: 'A1', tags: ['inseparable'] };
const MIXTO = { id: 'pp-bringen', de: 'habe gebracht', es: 'traer', lema: 'bringen', aux: 'haben', participio: 'gebracht', forma: 'mixto', nivel: 'A2', tags: ['mixto'] };

test('la lista cerrada de sein tiene los verbos que pidió el diseño y ninguna repetición', () => {
  for (const v of ['fahren', 'gehen', 'kommen', 'fliegen', 'bleiben', 'werden', 'sein', 'passieren']) assert.ok(VERBOS_SEIN.includes(v), v);
  assert.equal(new Set(VERBOS_SEIN).size, VERBOS_SEIN.length);
});

test('participios válidos de las 5 formas', () => {
  for (const p of [REG, FUERTE, SEP, INSEP, MIXTO]) assert.deepEqual(validarParticipio(p), [], p.id);
  assert.deepEqual(validarArchivo({ kind: 'participio', version: 1, tema: 'pasado', items: [REG, FUERTE, SEP, INSEP, MIXTO] }), []);
});

test('la pieza es auxiliar + participio (persona ich), sin puntuación ni hueco', () => {
  assert.deepEqual(codigos(validarParticipio({ ...REG, de: 'gekauft' })), ['pieza-no-es-aux-participio']);
  assert.deepEqual(codigos(validarParticipio({ ...REG, de: 'hast gekauft' })), ['pieza-no-es-aux-participio']);
  assert.deepEqual(codigos(validarParticipio({ ...REG, de: 'bin gekauft' })), ['pieza-no-es-aux-participio']);   // aux haben → «habe»
  assert.deepEqual(codigos(validarParticipio({ ...FUERTE, de: 'habe gegangen' })), ['pieza-no-es-aux-participio']);
  assert.deepEqual(codigos(validarParticipio({ ...REG, de: 'habe gekauft.' })), ['pieza-no-es-aux-participio']);
  assert.deepEqual(codigos(validarParticipio({ ...REG, de: 'habe ___' })), ['pieza-no-es-aux-participio']);
});

test('el auxiliar respeta la lista cerrada: sein sólo si el verbo está en ella, y a la inversa', () => {
  assert.deepEqual(codigos(validarParticipio({ ...FUERTE, aux: 'haben', de: 'habe gegangen' })), ['aux-contra-lista']);   // gehen está en la lista
  assert.deepEqual(codigos(validarParticipio({ ...REG, aux: 'sein', de: 'bin gekauft' })), ['aux-contra-lista']);   // kaufen no
  assert.deepEqual(codigos(validarParticipio({ ...REG, aux: 'war' })), ['pieza-no-es-aux-participio', 'valor-invalido']);
});

test('ge-: regulares, fuertes y mixtos lo llevan; los inseparables no; los separables lo llevan entre el prefijo y la raíz', () => {
  assert.deepEqual(codigos(validarParticipio({ ...REG, participio: 'kauft', de: 'habe kauft' })), ['ge-incorrecto']);
  assert.deepEqual(codigos(validarParticipio({ ...INSEP, participio: 'gebesucht', de: 'habe gebesucht' })), ['ge-incorrecto']);
  assert.deepEqual(codigos(validarParticipio({ ...SEP, participio: 'einkauft', de: 'habe einkauft' })), ['ge-incorrecto']);
  assert.deepEqual(codigos(validarParticipio(sin(SEP, 'prefijo'))), ['campo-faltante']);
  assert.deepEqual(codigos(validarParticipio({ ...SEP, prefijo: 'aus' })), ['ge-incorrecto']);   // el lema no empieza por «aus»
  // un verbo cuya raíz empieza por «ge» (gewinnen) es inseparable y conserva su «ge» sin que cuente como participio
  assert.deepEqual(validarParticipio({ ...INSEP, id: 'pp-gewinnen', de: 'habe gewonnen', lema: 'gewinnen', participio: 'gewonnen', es: 'ganar' }), []);
});

test('terminación: regular y mixto en -t; fuerte en -en', () => {
  assert.deepEqual(codigos(validarParticipio({ ...REG, participio: 'gekaufen', de: 'habe gekaufen' })), ['terminacion-incorrecta']);
  assert.deepEqual(codigos(validarParticipio({ ...FUERTE, participio: 'gegangt', de: 'bin gegangt' })), ['terminacion-incorrecta']);
  assert.deepEqual(codigos(validarParticipio({ ...MIXTO, participio: 'gebrachen', de: 'habe gebrachen' })), ['terminacion-incorrecta']);
});

test('campos obligatorios, forma y nivel conocidos, tags y NFC', () => {
  for (const c of ['de', 'es', 'lema', 'aux', 'participio', 'forma', 'nivel', 'tags']) assert.ok(codigos(validarParticipio(sin(REG, c))).includes('campo-faltante'), c);
  assert.deepEqual(codigos(validarParticipio({ ...REG, forma: 'raro' })), ['valor-invalido']);
  assert.deepEqual(codigos(validarParticipio({ ...REG, nivel: 'C2' })), ['valor-invalido']);
  assert.deepEqual(codigos(validarParticipio({ ...REG, tags: ['a', 'a'] })), ['tags-repetidos']);
  const nfd = 'gespröchen';   // «ö» descompuesta
  assert.ok(codigos(validarParticipio({ ...REG, es: nfd })).includes('no-nfc'));
});
