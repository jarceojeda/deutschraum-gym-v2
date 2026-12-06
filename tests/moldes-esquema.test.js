// T5: el esquema `frame` se afina para el modo Moldes (grupo de marcos que se confunden, pregunta que decide,
// tipo de cada distractor y serie de 8–12 huecos). Estas pruebas se escribieron ANTES que el código y se vieron fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarFrame, validarMolde, validarMoldes, validarArchivo, MOLDE_MIN_HUECOS, MOLDE_MAX_HUECOS } from '../src/contenido/esquemas.js';

const codigos = (errs) => errs.map((e) => e.code).sort();
const hueco = (n) => ({ respuesta: `dem Ort ${n}`, es: `Estoy en el lugar ${n}.`, distractores: [`den Ort ${n}`, `der Ort ${n}`], tipos: ['caso', 'genero'] });
const MOLDE = {
  id: 'mol-wo-in', plantilla: 'Ich bin in ___.', caso: 'Dat', nivel: 'A1', grupo: 'wo-in', pregunta: '¿Estás ahí o vas hacia allá?',
  nota: 'Con «bin» ya estás en el lugar: ¿wo? → Dativ.', huecos: Array.from({ length: 8 }, (_, i) => hueco(i + 1)),
};
const HERMANO = { ...MOLDE, id: 'mol-wohin-in', plantilla: 'Ich gehe in ___.', caso: 'Akk' };
const sin = (o, ...ks) => { const c = { ...o }; ks.forEach((k) => delete c[k]); return c; };

test('el molde completo es un frame válido y un molde válido', () => {
  assert.deepEqual(validarFrame(MOLDE), []);
  assert.deepEqual(validarMolde(MOLDE), []);
  assert.equal(MOLDE_MIN_HUECOS, 8); assert.equal(MOLDE_MAX_HUECOS, 12);
});

test('frame: los campos nuevos son opcionales, pero si existen deben estar bien formados', () => {
  assert.deepEqual(validarFrame(sin(MOLDE, 'grupo', 'pregunta')), []);
  assert.deepEqual(codigos(validarFrame({ ...MOLDE, grupo: 'Grupo Raro!' })), ['id-invalido']);
  assert.deepEqual(codigos(validarFrame({ ...MOLDE, pregunta: 'sin signos' })), ['paso-no-es-pregunta']);
  const mal = { ...MOLDE, huecos: [{ ...hueco(1), tipos: ['caso'] }, ...MOLDE.huecos.slice(1)] };
  assert.deepEqual(codigos(validarFrame(mal)), ['tipos-desalineados']);
  const tipoRaro = { ...MOLDE, huecos: [{ ...hueco(1), tipos: ['caso', 'Tipo Raro'] }, ...MOLDE.huecos.slice(1)] };
  assert.deepEqual(codigos(validarFrame(tipoRaro)), ['id-invalido']);
});

test('molde: exige grupo y pregunta', () => {
  assert.deepEqual(codigos(validarMolde(sin(MOLDE, 'grupo'))), ['molde-sin-grupo']);
  assert.deepEqual(codigos(validarMolde(sin(MOLDE, 'pregunta'))), ['molde-sin-pregunta']);
});

test('molde: la serie es de 8 a 12 huecos', () => {
  assert.deepEqual(codigos(validarMolde({ ...MOLDE, huecos: MOLDE.huecos.slice(0, 7) })), ['molde-serie-fuera-de-rango']);
  const trece = { ...MOLDE, huecos: Array.from({ length: 13 }, (_, i) => hueco(i + 1)) };
  assert.deepEqual(codigos(validarMolde(trece)), ['molde-serie-fuera-de-rango']);
  assert.deepEqual(validarMolde({ ...MOLDE, huecos: Array.from({ length: 12 }, (_, i) => hueco(i + 1)) }), []);
});

test('molde: cada hueco lleva al menos 2 distractores con su tipo', () => {
  const sinDistractores = { ...MOLDE, huecos: [{ respuesta: 'dem Ort 1', es: 'x', distractores: ['den Ort 1'], tipos: ['caso'] }, ...MOLDE.huecos.slice(1)] };
  assert.deepEqual(codigos(validarMolde(sinDistractores)), ['molde-pocos-distractores']);
  const sinTipos = { ...MOLDE, huecos: [{ respuesta: 'dem Ort 1', es: 'x', distractores: ['a', 'b'] }, ...MOLDE.huecos.slice(1)] };
  assert.deepEqual(codigos(validarMolde(sinTipos)), ['tipos-desalineados']);
  const repetidos = { ...MOLDE, huecos: [{ respuesta: 'dem Ort 1', es: 'x', distractores: ['a', 'a'], tipos: ['caso', 'caso'] }, ...MOLDE.huecos.slice(1)] };
  assert.deepEqual(codigos(validarMolde(repetidos)), ['distractores-repetidos']);
});

test('moldes: un grupo necesita al menos 2 marcos distintos y los ids no se repiten', () => {
  assert.deepEqual(validarMoldes([MOLDE, HERMANO]), []);
  assert.deepEqual(codigos(validarMoldes([MOLDE])), ['grupo-con-un-solo-marco']);
  assert.deepEqual(codigos(validarMoldes([MOLDE, { ...HERMANO, plantilla: MOLDE.plantilla }])), ['plantilla-repetida']);
  assert.deepEqual(codigos(validarMoldes([MOLDE, { ...HERMANO, id: MOLDE.id }])), ['id-repetido']);
});

test('un archivo kind:frame con moldes pasa por validarArchivo', () => {
  assert.deepEqual(validarArchivo({ kind: 'frame', version: 1, tema: 'moldes', items: [MOLDE, HERMANO] }), []);
});
