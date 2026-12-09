// Paso 8 del roadmap (R08 · G-B05 prep-031, C-B06): la pista que CONTIENE la respuesta se ve sólo si la pides, y cuenta como ayuda.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

afterEach(cerrarTodas);
const click = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));
function abrir(id) { const w = abrirApp({ ajustes: { auto: false, ruleFirst: false } }).window; w.DGUI.app.start({ kind: 'ids', ids: [id] }); return w; }

// R08 sigue vigente para los ítems sin pista en dos niveles (el vocabulario en contexto): aquí la pista «foto» contiene la respuesta «Foto».
const ID = 'wz-noun-das-foto-foto-contexto', PISTA = /\bfoto\b/i, OPC = 'Foto';
const pistaVisible = (d) => d.querySelector('.p-hint');
test('sin nivel 1 (aún): la pista con la respuesta no se ve antes de responder; hay un botón «Ver pista»', () => {
  const w = abrir(ID), d = w.document;
  assert.equal(pistaVisible(d), null);
  assert.ok(d.querySelector('#ver-pista'));
});
test('prep-031 (ya con dos niveles): ni «zur = zu der» ni «Ver pista»; el nivel 1 es una pregunta', () => {
  const w = abrir('prep-031'), d = w.document;
  assert.doesNotMatch(d.querySelector('.qcard').textContent, /zur = zu der/);
  assert.equal(d.querySelector('#ver-pista'), null);
  assert.ok(d.querySelector('#pista-n1'));
});

test('sin abrir la pista, acertar NO cuenta como asistido', () => {
  const w = abrir(ID), d = w.document;
  click(d.querySelector('[data-opt="' + OPC + '"]'));
  assert.equal(w.DGUI.engine.state().items[ID].ay, undefined);
  assert.match(d.body.textContent, PISTA, 'después de responder la pista sí se ve');
});

test('al tocar «Ver pista» aparece y el acierto queda como asistido', () => {
  const w = abrir(ID), d = w.document;
  click(d.querySelector('#ver-pista'));
  assert.match(pistaVisible(d).textContent, PISTA);
  assert.equal(d.querySelector('#ver-pista'), null);
  click(d.querySelector('[data-opt="' + OPC + '"]'));
  assert.equal(w.DGUI.engine.state().items[ID].ay, 1);
});

test('una pista que no contiene la respuesta se sigue viendo como siempre', () => {
  const w = abrir('pas-pieza-fahren'), d = w.document;
  assert.match(d.querySelector('.qcard').textContent, /en Perfekt/);
  assert.equal(d.querySelector('#ver-pista'), null);
});
