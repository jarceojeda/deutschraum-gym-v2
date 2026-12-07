// Paso 4 del roadmap (R04 · C-B02, G-B02 rp-031): el color de género sale del SUSTANTIVO, nunca de la forma del artículo.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

afterEach(cerrarTodas);
function clases(w, texto, o) {
  const div = w.document.createElement('div');
  w.DGUI.fmt.rich(texto, o).forEach((n) => div.append(n));
  return [...div.querySelectorAll('.art')].map((e) => e.className.replace('art ', '') + ':' + e.textContent.replace(/[●◆⬢]/g, ''));
}

test('artículo con sustantivo de género conocido y coincidente: con color', () => {
  const w = abrirApp().window;
  assert.deepEqual(clases(w, 'Ich sehe den Hund und der Tisch ist neu.'), ['g-der:der']);
  assert.deepEqual(clases(w, 'die Wohnung'), ['g-die:die']);
  assert.deepEqual(clases(w, 'der kleine Tisch'), ['g-der:der']);
});

test('artículo que no es el del género del sustantivo, plural o sin sustantivo: sin color', () => {
  const w = abrirApp().window;
  assert.deepEqual(clases(w, 'Das Bild hängt an der Wand.'), ['g-das:Das']);   // «Das Bild» sí; «an der Wand» no
  assert.deepEqual(clases(w, 'Die Kinder spielen.'), []);
  assert.deepEqual(clases(w, 'Das ist das Auto der Mutter.'), ['g-das:das']);   // sólo «das Auto»; «Das ist» y «der Mutter» no
  assert.deepEqual(clases(w, 'Die Frau, mit der ich gesprochen habe, ist nett.'), ['g-die:Die']);
  assert.deepEqual(clases(w, 'der'), []);
});

test('respuesta suelta de un ejercicio de Género: color con el sustantivo del ítem', () => {
  const w = abrirApp().window;
  assert.deepEqual(clases(w, 'die', { noun: 'Wohnung' }), ['g-die:die']);
});

test('rp-031: las opciones der/das/… de un relativo no llevan color de género', () => {
  const dom = abrirApp(); const w = dom.window;
  w.DGUI.app.start({ kind: 'ids', ids: ['rp-031'] });
  const opts = [...w.document.querySelectorAll('.btn.opt')];
  assert.ok(opts.length >= 2);
  assert.equal(opts.filter((b) => /g-(der|die|das)/.test(b.className)).length, 0);
});

test('ejercicio de Género: las opciones der/die/das sí llevan color y forma', () => {
  const dom = abrirApp(); const w = dom.window;
  w.DGUI.app.start({ kind: 'ids', ids: ['ge-t-ung-wohnung'] });
  assert.equal([...w.document.querySelectorAll('.btn.opt')].filter((b) => /g-(der|die|das)/.test(b.className)).length, 3);
});
