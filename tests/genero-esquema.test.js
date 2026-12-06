// T6: esquemas nuevos para el género. Pruebas escritas ANTES que el código y vistas fallar.
//  · `terminacion` = una terminación fiable de la lista cerrada (-ung → die) con su regla y sus excepciones.
//  · `sustantivo`  = un sustantivo con su artículo; `tipo` dice qué pista lo decide (terminación, excepción o ninguna: pieza entera).
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarTerminacion, validarSustantivo, validarArchivo } from '../src/contenido/esquemas.js';

const codigos = (errs) => errs.map((e) => e.code).sort();
const sin = (o, ...ks) => { const c = { ...o }; ks.forEach((k) => delete c[k]); return c; };

const TERM = {
  id: 'ung', fin: '-ung', articulo: 'die', genero: 'f', fiabilidad: 'alta', grupo: 'die-abstractas', nivel: 'A1',
  regla: 'Todo sustantivo que termina en -ung es femenino: die Wohnung.',
  excepciones: [],
  ejemplos: [{ de: 'die Wohnung', es: 'el departamento' }, { de: 'die Einladung', es: 'la invitación' }, { de: 'die Prüfung', es: 'el examen' }],
};
const TERM_EXC = { ...TERM, id: 'chen', fin: '-chen', articulo: 'das', genero: 'n', fiabilidad: 'alta',
  regla: 'Los diminutivos en -chen son neutros: das Mädchen.',
  excepciones: [{ de: 'der Kuchen', es: 'el pastel' }],
  ejemplos: [{ de: 'das Mädchen', es: 'la niña' }, { de: 'das Brötchen', es: 'el panecillo' }, { de: 'das Hähnchen', es: 'el pollo' }] };

const SUST = { id: 'ge-t-ung-wohnung', de: 'die Wohnung', articulo: 'die', sustantivo: 'Wohnung', genero: 'f', es: 'departamento', tipo: 'terminacion', fin: '-ung', nivel: 'A1', tags: ['terminacion', 'ung'] };
const SUST_EXC = { id: 'ge-e-chen-kuchen', de: 'der Kuchen', articulo: 'der', sustantivo: 'Kuchen', genero: 'm', es: 'pastel', tipo: 'excepcion', fin: '-chen', nivel: 'A1', tags: ['excepcion', 'chen'] };
const SUST_SP = { id: 'ge-s-bus', de: 'der Bus', articulo: 'der', sustantivo: 'Bus', genero: 'm', es: 'bus', tipo: 'sin-pista', nivel: 'A1', tags: ['sin-pista'] };

test('terminación válida (con y sin excepciones)', () => {
  assert.deepEqual(validarTerminacion(TERM), []);
  assert.deepEqual(validarTerminacion(TERM_EXC), []);
  assert.deepEqual(validarArchivo({ kind: 'terminacion', version: 1, tema: 'genero', items: [TERM, TERM_EXC] }), []);
});
test('terminación: la forma lleva guion, el artículo concuerda con el género y la fiabilidad es conocida', () => {
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, fin: 'ung' })), ['fin-sin-guion']);
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, articulo: 'der' })), ['articulo-no-concuerda', 'ejemplo-sin-terminacion']);   // los ejemplos «die …» ya no cuadran con «der»
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, fiabilidad: 'segura' })), ['valor-invalido']);
  assert.deepEqual(codigos(validarTerminacion(sin(TERM, 'regla'))), ['campo-faltante']);
  assert.deepEqual(codigos(validarTerminacion(sin(TERM, 'excepciones'))), ['campo-faltante']);
});
test('terminación: los ejemplos (≥ 3) llevan el artículo y terminan como dice la terminación', () => {
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, ejemplos: TERM.ejemplos.slice(0, 2) })), ['sin-ejemplos']);
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, ejemplos: [...TERM.ejemplos.slice(0, 2), { de: 'die Tür', es: 'la puerta' }] })), ['ejemplo-sin-terminacion']);
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, ejemplos: [...TERM.ejemplos.slice(0, 2), { de: 'der Prüfung', es: 'el examen' }] })), ['ejemplo-sin-terminacion']);
});
test('terminación: una excepción termina igual pero lleva OTRO artículo', () => {
  assert.deepEqual(codigos(validarTerminacion({ ...TERM_EXC, excepciones: [{ de: 'das Kuchen', es: 'el pastel' }] })), ['excepcion-igual']);
  assert.deepEqual(codigos(validarTerminacion({ ...TERM_EXC, excepciones: [{ de: 'der Tisch', es: 'la mesa' }] })), ['excepcion-sin-terminacion']);
});
test('terminación: la regla cabe en ≤ 3 líneas y no usa jerga heredada', () => {
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, regla: 'a\nb\nc\nd' })), ['mas-de-3-lineas']);
  assert.deepEqual(codigos(validarTerminacion({ ...TERM, regla: 'Es un trigger de género.' })), ['jerga']);
});
test('terminación: NFC obligatorio', () => {
  assert.deepEqual(codigos(validarTerminacion({ ...TERM_EXC, regla: 'Los diminutivos: das Mädchen.' })), ['no-nfc']);
});

test('sustantivo válido: terminación, excepción y sin pista', () => {
  for (const s of [SUST, SUST_EXC, SUST_SP]) assert.deepEqual(validarSustantivo(s), [], s.id);
  assert.deepEqual(validarArchivo({ kind: 'sustantivo', version: 1, tema: 'genero', items: [SUST, SUST_EXC, SUST_SP] }), []);
});
test('sustantivo: «de» = artículo + sustantivo y el artículo concuerda con el género', () => {
  assert.deepEqual(codigos(validarSustantivo({ ...SUST, de: 'die Wohnungen' })), ['de-no-cuadra']);
  assert.deepEqual(codigos(validarSustantivo({ ...SUST, genero: 'm' })), ['articulo-no-concuerda']);
  assert.deepEqual(codigos(validarSustantivo({ ...SUST, genero: 'pl' })), ['valor-invalido']);
});
test('sustantivo: terminación y excepción exigen `fin` y el sustantivo debe terminar así; sin pista no lleva `fin`', () => {
  assert.deepEqual(codigos(validarSustantivo(sin(SUST, 'fin'))), ['tipo-requiere-fin']);
  assert.deepEqual(codigos(validarSustantivo({ ...SUST, fin: '-heit' })), ['sustantivo-sin-terminacion']);
  assert.deepEqual(codigos(validarSustantivo({ ...SUST_SP, fin: '-ung' })), ['sin-pista-con-fin']);
  assert.deepEqual(codigos(validarSustantivo({ ...SUST, tipo: 'mágico' })), ['valor-invalido']);
});
test('sustantivo: «es» no puede estar vacío y el texto va en NFC', () => {
  assert.deepEqual(codigos(validarSustantivo({ ...SUST, es: ' ' })), ['campo-vacio']);
  assert.deepEqual(codigos(validarSustantivo({ ...SUST_EXC, es: 'pastel', sustantivo: 'Kuchen', de: 'der Kuchen', tags: ['ü'] })), ['no-nfc']);
});
