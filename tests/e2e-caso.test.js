// e2e en jsdom de Caso (T8b): tarjeta unificada, lección única, series por lista y mezcla, mazo y vía de dos sentidos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarCaso, cargarMoldes } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { LISTAS } from '../src/caso/ruta.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), caso = await cargarCaso({ cargar: leer }), moldes = await cargarMoldes({ cargar: leer });
const porId = new Map(datos.ejercicios.map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
async function arrancar(cargarCaso2 = async () => caso) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const idb = new IDBFactory(), almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const api = await montarPiezas({ raiz, datos, almacen, semilla: 5, cargarCaso: cargarCaso2, cargarMoldes: async () => moldes });
  return { raiz, almacen, api };
}
async function serie(raiz, { fallarPrimera = false } = {}) {
  let n = 0;
  while (raiz.dataset.pantalla === 'caso-practica' && n++ < 40) {
    const it = porId.get(raiz.dataset.item);
    q(raiz, `[data-opcion="${n === 1 && fallarPrimera ? it.options.find((o) => o !== it.answer) : it.answer}"]`).click();
    clic(raiz, '#siguiente');
  }
}

test('la tarjeta «Caso» reúne verbos, preposiciones por lista, mezcla y dos vías, sin jerga', async () => {
  const { raiz } = await arrancar(); const t = q(raiz, '.tarjeta.caso');
  assert.ok(t); for (const s of ['#verbos-dativ', '#caso-dativ', '#caso-akkusativ', '#caso-mezcla', '#caso-dos-vias', '#verbos-leccion-btn', '#caso-leccion-btn']) assert.ok(q(t, s), s);
  assert.ok(!/Satzklammer|MEMORY|trigger|GA-\d/.test(t.textContent));
  assert.ok(!raiz.textContent.includes('Verbos con Dativ'), 'el título viejo ya no está');
});
test('Dativ: 1.ª vez lección; serie de 10 sólo con preposiciones de la lista; resumen; después va directo', async () => {
  const { raiz, almacen } = await arrancar();
  clic(raiz, '#caso-dativ'); await espera(); assert.equal(raiz.dataset.pantalla, 'caso-leccion');
  clic(raiz, '#a-practicar-caso'); assert.equal(raiz.dataset.pantalla, 'caso-practica');
  assert.match(q(raiz, '#avance').textContent, /1 \/ 10/); assert.match(q(raiz, '#caso-rotulo').textContent, /Dativ: aus/);
  const vistas = new Set(); let n = 0;
  while (raiz.dataset.pantalla === 'caso-practica' && n++ < 40) {
    const it = porId.get(raiz.dataset.item); vistas.add(it.meta.base); assert.equal(it.meta.caso, 'Dat');
    q(raiz, `[data-opcion="${it.answer}"]`).click(); clic(raiz, '#siguiente');
  }
  for (const b of vistas) assert.ok(LISTAS.dativ.preps.includes(b), b);
  assert.equal(raiz.dataset.pantalla, 'caso-resumen'); assert.match(q(raiz, '#resultado').textContent, /10 de 10/);
  assert.equal(await almacen.get('caso:leccion-vista'), true);
  clic(raiz, '#inicio'); clic(raiz, '#caso-akkusativ'); await espera(); assert.equal(raiz.dataset.pantalla, 'caso-practica');
  assert.match(q(raiz, '#caso-rotulo').textContent, /Akkusativ: durch/);
});
test('un fallo da feedback con rutina, entra al mazo y se guarda en el motor de Piezas', async () => {
  const { raiz, almacen, api } = await arrancar();
  clic(raiz, '#caso-mezcla'); await espera(); clic(raiz, '#a-practicar-caso');
  assert.match(q(raiz, '#avance').textContent, /1 \/ 12/);
  const it = porId.get(raiz.dataset.item); q(raiz, `[data-opcion="${it.options.find((o) => o !== it.answer)}"]`).click();
  assert.ok(q(raiz, '.rutina li.decisivo')); assert.ok(q(raiz, '.feedback').textContent.length > 10);
  await espera(50); assert.ok(api.mazo.resumen().total >= 1, 'entró al mazo');
  clic(raiz, '#siguiente'); await serie(raiz);
  assert.equal(raiz.dataset.pantalla, 'caso-resumen'); await espera(300);
  const j = JSON.parse(await almacen.get('motor:dg.piezas')); assert.ok(j.stats.answered >= 12);
});
test('salir a la mitad no deja la sesión abierta; «dos vías» abre Moldes dónde/adónde', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#caso-dativ'); await espera(); clic(raiz, '#a-practicar-caso'); clic(raiz, '[aria-label="Salir de la serie"]');
  assert.equal(raiz.dataset.pantalla, 'inicio');
  clic(raiz, '#caso-dos-vias'); await espera(); assert.match(raiz.dataset.pantalla, /^moldes/);
});
test('sin red: avisa y la tarjeta sigue en pie', async () => {
  const { raiz } = await arrancar(async () => { throw new Error('sin red'); });
  clic(raiz, '#caso-dativ'); await espera(); assert.equal(raiz.dataset.pantalla, 'inicio');
  assert.match(q(raiz, '#caso-estado').textContent, /No pude cargar/);
});
