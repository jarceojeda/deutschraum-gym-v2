// Paso 1 del roadmap (R01 · G-B01): en modo «Escribir» el control tiene que servir para el tipo de ejercicio.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

afterEach(cerrarTodas);

function sesion(id, entry = 'write') {
  const dom = abrirApp({ ajustes: { entry } });
  const w = dom.window, doc = w.document;
  w.DGUI.app.start({ kind: 'ids', ids: [id] });
  return { w, doc, eng: w.DGUI.engine };
}
const click = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));
function escribir(doc, texto) {
  const inp = doc.querySelector('#answer'); assert.ok(inp, 'hay campo de texto'); inp.value = texto;
  const btn = [...doc.querySelectorAll('button')].find((b) => b.textContent === 'Comprobar'); click(btn);
}
function elegirPar(doc, wo, wohin) {
  click(doc.querySelector(`[data-pair="wo"][data-opt="${wo}"]`));
  click(doc.querySelector(`[data-pair="wohin"][data-opt="${wohin}"]`));
  click([...doc.querySelectorAll('button')].find((b) => b.textContent === 'Comprobar'));
}

test('Escribir · par Wo/Wohin bien resuelto cuenta como acierto y no entra a errores', () => {
  const { doc, eng } = sesion('gx-pair-001');
  elegirPar(doc, 'an der', 'an die');
  assert.ok(doc.querySelector('.fb.ok'), 'debe salir «¡Correcto!»');
  assert.equal(eng.state().errors['gx-pair-001'], undefined);
});

test('Escribir · par invertido falla', () => {
  const { doc, eng } = sesion('gx-pair-001');
  elegirPar(doc, 'an die', 'an der');
  assert.ok(doc.querySelector('.fb.bad'));
  assert.ok(eng.state().errors['gx-pair-001']);
});

test('Escribir · ordenar muestra las palabras desordenadas y tocar una la escribe', () => {
  const { doc } = sesion('sb-289');
  const chips = [...doc.querySelectorAll('.wbank [data-word]')].map((b) => b.getAttribute('data-word'));
  assert.deepEqual(chips.slice().sort(), ['.', 'Monat', 'Reise', 'Wir', 'eine', 'für', 'nächsten', 'planen'].sort());
  click(doc.querySelector('.wbank [data-word="Wir"]'));
  assert.match(doc.querySelector('#answer').value, /^Wir/);
});

test('Escribir · terminación acepta «er» y «-er», rechaza «en»', () => {
  for (const [t, ok] of [['er', true], ['-er', true], ['en', false]]) {
    const { doc } = sesion('decl-adj-068');
    escribir(doc, t);
    assert.ok(doc.querySelector(ok ? '.fb.ok' : '.fb.bad'), `«${t}» debería ${ok ? 'pasar' : 'fallar'}`);
    cerrarTodas();
  }
});
