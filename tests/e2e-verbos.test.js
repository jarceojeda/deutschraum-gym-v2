// e2e en jsdom de Verbos con Dativ (T5a): lección, serie de 10, feedback diagnóstico y progreso en IndexedDB.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarVerbos } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), verbos = await cargarVerbos({ cargar: leer });
const porId = new Map(verbos.ejercicios.map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
async function arrancar(cargar = verbos) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const idb = new IDBFactory(), almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  await montarPiezas({ raiz, datos, almacen, semilla: 3, cargarVerbos: async () => { if (!cargar) throw new Error('sin red'); return cargar; } });
  return { raiz, almacen };
}

test('la tarjeta existe; la 1.ª vez pasa por la lección y luego una serie de 10 termina con resumen', async () => {
  const { raiz, almacen } = await arrancar();
  assert.ok(q(raiz, '#tp-verbos #verbos-dativ'));
  clic(raiz, '#verbos-dativ'); await espera(); assert.equal(raiz.dataset.pantalla, 'verbos-leccion');
  assert.ok(!/Satzklammer|MEMORY|trigger|GA-\d/.test(raiz.textContent));
  clic(raiz, '#a-practicar-verbos'); assert.equal(raiz.dataset.pantalla, 'verbos-practica');
  assert.match(q(raiz, '#avance').textContent, /1 \/ 10/);
  let n = 0;
  while (raiz.dataset.pantalla === 'verbos-practica' && n++ < 40) {
    const it = porId.get(raiz.dataset.item);
    q(raiz, `[data-opcion="${n === 1 ? it.options.find((o) => o !== it.answer) : it.answer}"]`).click();
    if (n === 1) { assert.ok(q(raiz, '.rutina li.decisivo')); assert.ok(q(raiz, '.feedback').textContent.includes(it.answer)); }
    clic(raiz, '#siguiente');
  }
  assert.equal(raiz.dataset.pantalla, 'verbos-resumen'); assert.match(q(raiz, '#resultado').textContent, /de \d+ a la primera/);
  assert.equal(await almacen.get('verbos:leccion-vista'), true);
  await espera(300); const j = JSON.parse(await almacen.get('motor:dg.verbos-dativ')); assert.ok(j.stats.answered >= 10);
  clic(raiz, '#inicio'); clic(raiz, '#verbos-dativ'); await espera(); assert.equal(raiz.dataset.pantalla, 'verbos-practica', 'ya vista la lección, va directo');
});

test('sin red y sin contenido descargado: avisa sin romper', async () => {
  const { raiz } = await arrancar(null);
  clic(raiz, '#verbos-dativ'); await espera();
  assert.match(q(raiz, '#verbos-estado').textContent, /No pude cargar los verbos/);
});
