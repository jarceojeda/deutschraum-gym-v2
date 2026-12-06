// Generador de ejercicios de Orden (puro): opciones, distractores, meta y diagnóstico por tipo de error.
import test from 'node:test';
import assert from 'node:assert/strict';
import { distractores, partes, ejercicioClasificar, ejerciciosMover, generar, OPC_SEGUNDA, OPC_FINAL } from '../src/orden/generar.js';
import { leerDoc } from './helpers.js';

const PRI = { id: 'or-x', frase: 'Ich fahre morgen mit dem Bus.', es: 'Mañana voy en micro.', tipo: 'principal', nivel: 'A1', verbo_pos: 2, inicios: ['Ich', 'Morgen', 'Mit dem Bus'], variantes: ['Ich fahre morgen mit dem Bus.', 'Morgen fahre ich mit dem Bus.', 'Mit dem Bus fahre ich morgen.'] };
const SUB = { id: 'or-s', frase: 'weil ich müde bin', es: 'porque estoy cansado', tipo: 'subordinada', nivel: 'A1', verbo_pos: 4, inicios: [], clave: 'weil' };
const CON = { id: 'or-c', frase: 'Ich bleibe heute zu Hause, denn ich bin krank.', es: 'Hoy me quedo en casa, porque estoy enfermo.', tipo: 'principal', nivel: 'A2', verbo_pos: 2, inicios: ['Ich', 'Heute', 'Zu Hause'], clave: 'denn', verbo_clave_pos: 2, variantes: ['Ich bleibe heute zu Hause, denn ich bin krank.', 'Heute bleibe ich zu Hause, denn ich bin krank.', 'Zu Hause bleibe ich heute, denn ich bin krank.'] };
const diagnosticar = (e, o) => ({ tipo: e.meta.tipos[o].t });   // el tipo de error de cada opción viaja en el ejercicio

test('partes: primer bloque, verbo y resto', () => {
  assert.deepEqual(partes('Mit dem Bus fahre ich morgen.', 3), { primero: 'Mit dem Bus', verbo: 'fahre', resto: 'ich morgen.' });
});
test('distractores: sin inversión y verbo al final', () => {
  assert.deepEqual(distractores('Morgen fahre ich mit dem Bus.', 1, 1), { sinInversion: 'Morgen ich fahre mit dem Bus.', verboFinal: 'Morgen ich mit dem Bus fahre.' });
  assert.deepEqual(distractores('Heute bleibe ich zu Hause, denn ich bin krank.', 1, 1), { sinInversion: 'Heute ich bleibe zu Hause, denn ich bin krank.', verboFinal: 'Heute ich zu Hause bleibe, denn ich bin krank.' });
  assert.throws(() => distractores('Morgen fahre ich.', 1, 1));
  // conector sin coma: el verbo va al final de SU parte, antes del conector (no al final de toda la frase)
  assert.equal(distractores('Heute kocht meine Mutter Obst und mein Vater kauft Suppe.', 1, 2, 'und').verboFinal, 'Heute meine Mutter Obst kocht und mein Vater kauft Suppe.');
  assert.equal(distractores('Heute kocht meine Mutter Obst, und mein Vater kauft Suppe.', 1, 2, 'und').verboFinal, 'Heute meine Mutter Obst kocht, und mein Vater kauft Suppe.');
});
test('Clasificar: subordinada → «Al final» y su error es sub-como-principal', () => {
  const e = ejercicioClasificar(SUB);
  assert.equal(e.answer, OPC_FINAL); assert.deepEqual(e.options, [OPC_SEGUNDA, OPC_FINAL]);
  assert.equal(e.meta.verbo, 'bin'); assert.equal(e.meta.clave, 'weil'); assert.equal(e.meta.verboIdx, 3);
  assert.equal(diagnosticar(e, OPC_SEGUNDA).tipo, 'sub-como-principal');
});
test('Clasificar: principal → «2.ª» y reparte las variantes; el verbo marcado es el conjugado', () => {
  const vistos = [0, 1, 2].map((i) => ejercicioClasificar(PRI, i));
  assert.deepEqual(vistos.map((e) => e.prompt), PRI.variantes);
  assert.deepEqual(vistos.map((e) => e.meta.verbo), ['fahre', 'fahre', 'fahre']);
  assert.deepEqual(vistos.map((e) => e.meta.primero), PRI.inicios);
  for (const e of vistos) { assert.equal(e.answer, OPC_SEGUNDA); assert.equal(diagnosticar(e, OPC_FINAL).tipo, 'principal-como-sub'); }
});
test('Clasificar: conector → «2.ª» con el verbo de la parte tras la clave', () => {
  const e = ejercicioClasificar(CON, 0);
  assert.equal(e.answer, OPC_SEGUNDA); assert.equal(e.meta.clave, 'denn'); assert.equal(e.meta.verbo, 'bin'); assert.equal(e.meta.primero, 'ich');
  assert.equal(diagnosticar(e, OPC_FINAL).tipo, 'coordinante');
});
test('Mover inicio: una pregunta por inicio (menos el primero), 3 opciones distintas y una sola correcta', () => {
  const ms = ejerciciosMover(PRI);
  assert.equal(ms.length, 2); assert.deepEqual(ms.map((m) => m.id), ['mi-or-x-1', 'mi-or-x-2']);
  for (const m of ms) {
    assert.equal(m.options.length, 3); assert.equal(new Set(m.options).size, 3); assert.ok(m.options.includes(m.answer));
    assert.equal(Object.keys(m.meta.tipos).length, 2); assert.ok(!(m.answer in m.meta.tipos));
  }
  assert.deepEqual(ejerciciosMover(SUB), []);
});
test('generar: una lista de frases da sus ejercicios; las ids no se repiten', () => {
  const g = generar([PRI, SUB, CON]);
  assert.equal(g.clasificar.length, 3); assert.equal(g.mover.length, 4);
  const ids = [...g.clasificar, ...g.mover].map((e) => e.id); assert.equal(new Set(ids).size, ids.length);
});
