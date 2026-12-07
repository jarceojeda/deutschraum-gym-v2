// Paso 8 del roadmap (R08 · G-B05 prep-031, C-B06): la pista que CONTIENE la respuesta se ve sólo si la pides, y cuenta como ayuda.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

afterEach(cerrarTodas);
const click = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));
function abrir(id) { const w = abrirApp({ ajustes: { auto: false, ruleFirst: false } }).window; w.DGUI.app.start({ kind: 'ids', ids: [id] }); return w; }

test('prep-031: «zur = zu der» no se ve antes de responder; hay un botón «Ver pista»', () => {
  const w = abrir('prep-031'), d = w.document;
  assert.doesNotMatch(d.querySelector('.qcard').textContent, /zur = zu der/);
  assert.ok(d.querySelector('#ver-pista'));
});

test('sin abrir la pista, acertar NO cuenta como asistido', () => {
  const w = abrir('prep-031'), d = w.document;
  click(d.querySelector('[data-opt="zur"]'));
  assert.equal(w.DGUI.engine.state().items['prep-031'].ay, undefined);
  assert.match(d.body.textContent, /zur = zu der/, 'después de responder la pista sí se ve');
});

test('al tocar «Ver pista» aparece y el acierto queda como asistido', () => {
  const w = abrir('prep-031'), d = w.document;
  click(d.querySelector('#ver-pista'));
  assert.match(d.querySelector('.qcard').textContent, /zur = zu der/);
  assert.equal(d.querySelector('#ver-pista'), null);
  click(d.querySelector('[data-opt="zur"]'));
  assert.equal(w.DGUI.engine.state().items['prep-031'].ay, 1);
});

test('una pista que no contiene la respuesta se sigue viendo como siempre', () => {
  const w = abrir('pas-pieza-fahren'), d = w.document;
  assert.match(d.querySelector('.qcard').textContent, /en Perfekt/);
  assert.equal(d.querySelector('#ver-pista'), null);
});
