// e2e en jsdom de T10 · B: Consulta única — una pantalla con todas las lecciones, se abre desde el inicio, cada lección se abre y se vuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarConsulta } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), consulta = await cargarConsulta({ cargar: leer });
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), todos = (r, s) => [...r.querySelectorAll(s)];
async function arrancar({ cargar = async () => consulta } = {}) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const almacen = await abrirDB({ idb: new IDBFactory() }), raiz = win.document.getElementById('app');
  await montarPiezas({ raiz, datos, almacen, semilla: 5, cargarConsulta: cargar });
  return { raiz, win };
}

test('«Consulta» se abre desde el inicio y lista TODAS las lecciones del índice, agrupadas', async () => {
  const { raiz } = await arrancar();
  q(raiz, '#consulta-btn').click(); await espera();
  assert.equal(raiz.dataset.pantalla, 'consulta');
  const grupos = todos(raiz, 'details.grupo'), filas = todos(raiz, 'button.consulta-fila');
  assert.equal(grupos.length, consulta.indice.grupos.length);
  assert.equal(filas.length, consulta.indice.grupos.reduce((n, g) => n + g.lecciones.length, 0));
  assert.ok(grupos.every((d) => !d.open), 'plegados al abrir');
  assert.ok(filas.every((b) => b.textContent.trim().length > 3));
});
test('cada lección de la consulta se abre, muestra su texto y ejemplos con lang="de", y se vuelve a la lista y al inicio', async () => {
  const { raiz } = await arrancar();
  q(raiz, '#consulta-btn').click(); await espera();
  const ids = todos(raiz, 'button.consulta-fila').map((b) => b.id);
  for (const id of ids) {
    q(raiz, `#${id}`).click();
    assert.equal(raiz.dataset.pantalla, 'consulta-leccion', id);
    assert.ok(q(raiz, '#consulta-articulo p').textContent.length > 40, id);
    assert.ok(todos(raiz, '#consulta-articulo li').length >= 1 && q(raiz, '#consulta-articulo li [lang="de"]'), id);
    q(raiz, '#consulta-atras').click(); assert.equal(raiz.dataset.pantalla, 'consulta', `volver desde ${id}`);
  }
  q(raiz, '#consulta-volver').click(); assert.equal(raiz.dataset.pantalla, 'inicio');
});
test('sin cargador o sin contenido: avisa en el inicio y no rompe nada', async () => {
  const { raiz } = await arrancar({ cargar: async () => { throw new Error('sin red'); } });
  q(raiz, '#consulta-btn').click(); await espera();
  assert.equal(raiz.dataset.pantalla, 'inicio'); assert.match(q(raiz, '#consulta-estado').textContent, /No pude cargar la consulta/);
});
