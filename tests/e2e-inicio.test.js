// e2e en jsdom de T8c: inicio ordenado — «Siguiente recomendado», grupos plegables, y nada de lo anterior se pierde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarCaso, cargarMoldes, cargarOrden } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), caso = await cargarCaso({ cargar: leer }), moldes = await cargarMoldes({ cargar: leer }), ordenD = await cargarOrden({ cargar: leer });
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), todos = (r, s) => [...r.querySelectorAll(s)];
async function arrancar({ idb = new IDBFactory(), ahora } = {}) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const api = await montarPiezas({ raiz, datos, almacen, semilla: 5, ahora, cargarCaso: async () => caso, cargarMoldes: async () => moldes, cargarOrden: async () => ordenD });
  return { raiz, almacen, api, idb };
}

// Cuenta lo que se ve sin tocar nada: botones y títulos de grupo que no están dentro de un <details> cerrado.
const entradasVisibles = (raiz) => todos(raiz, 'button, summary, a[href]').filter((e) => { for (let p = e.parentElement; p && p !== raiz; p = p.parentElement) if (p.matches('details:not([open])') && !(e.tagName === 'SUMMARY' && e.parentElement === p)) return false; return !e.hidden; });
const MAX_ENTRADAS_VISIBLES = 6;   // T10 · A: el inicio debe verse simple (Empezar, Practicar, Mazo, Consulta, Más…)

test('T10 · el inicio muestra pocas entradas sin tocar nada (máximo razonable) y «Siguiente recomendado» va primero', async () => {
  const { raiz } = await arrancar();
  const vis = entradasVisibles(raiz);
  assert.ok(vis.length <= MAX_ENTRADAS_VISIBLES, `entradas visibles: ${vis.length} (${vis.map((e) => e.id || e.textContent.trim().slice(0, 20)).join(' | ')}) > ${MAX_ENTRADAS_VISIBLES}`);
  assert.ok(vis.length >= 4, 'hay un camino claro y las entradas principales');
  assert.equal(vis[0].id, 'siguiente-recomendado', 'lo primero que se ve es el camino recomendado');
  for (const id of ['abrir-mazo', 'consulta-btn']) assert.ok(vis.some((e) => e.id === id), `${id} visible`);
});
test('arriba va «Siguiente recomendado» con un solo botón; los temas van dentro de «Practicar por tema», plegados', async () => {
  const { raiz } = await arrancar();
  const hijos = [...q(raiz, 'header.marca-app').parentElement.children], iS = hijos.findIndex((e) => e.classList.contains('sugerencia')), iE = hijos.findIndex((e) => e.classList.contains('entradas'));
  assert.ok(iS >= 0 && iS < iE, 'la sugerencia va antes que las entradas');
  assert.equal(q(raiz, '#siguiente-recomendado').dataset.tema, 'piezas', 'sin historial, Piezas');
  assert.deepEqual([...q(raiz, '.entradas').children].map((e) => e.id), ['g-practicar', 'abrir-mazo', 'consulta-btn', 'g-mas']);
  assert.deepEqual(todos(raiz, '#g-practicar details.grupo').map((d) => d.id), ['g-preps', 'g-orden', 'g-moldes', 'g-genero', 'g-pasado', 'g-hablar']);
  assert.ok(todos(raiz, 'details').every((d) => !d.open));
  assert.deepEqual(todos(raiz, '#g-mas button').map((b) => b.id), ['sprint', 'progreso-btn']);
});
test('«Empezar» lleva a la lección de Piezas la 1.ª vez; el tema practicado deja de ser el recomendado', async () => {
  const { raiz, almacen } = await arrancar();
  q(raiz, '#siguiente-recomendado').click(); assert.equal(raiz.dataset.pantalla, 'leccion');
  q(raiz, '#a-practicar').click(); assert.equal(raiz.dataset.pantalla, 'practica'); await espera(30);
  assert.ok(JSON.parse(await almacen.get('inicio:recientes')).piezas > 0);
  q(raiz, '[aria-label="Salir de la serie"]').click();
  assert.equal(q(raiz, '#siguiente-recomendado').dataset.tema, 'orden', 'rota al siguiente tema');
  assert.match(q(raiz, '#sugerencia-titulo').textContent, /Orden/);
});
test('lo recomendado se recuerda entre aperturas; con tarjetas por repasar recomienda el mazo', async () => {
  let t = 1000; const idb = new IDBFactory(), ahora = () => t;
  const a = await arrancar({ idb, ahora }); a.raiz.querySelector('#siguiente-recomendado').click(); a.raiz.querySelector('#a-practicar').click(); await espera(30);
  const b = await arrancar({ idb, ahora }); assert.equal(q(b.raiz, '#siguiente-recomendado').dataset.tema, 'orden');
  await b.api.mazo.agregar(datos.ejercicios[0], 'piezas'); t += 3 * 86400000;
  const c = await arrancar({ idb, ahora }); assert.equal(q(c.raiz, '#siguiente-recomendado').dataset.tema, 'mazo'); assert.match(q(c.raiz, '#sugerencia-detalle').textContent, /para repasar/);
  q(c.raiz, '#siguiente-recomendado').click(); await espera(); assert.match(c.raiz.dataset.pantalla, /^mazo/);
});
test('un grupo abierto sigue abierto al volver al inicio', async () => {
  const { raiz } = await arrancar();
  const d = q(raiz, '#g-orden'); d.open = true; d.dispatchEvent(new raiz.ownerDocument.defaultView.Event('toggle'));
  q(raiz, '#orden-clasificar').click(); await espera(); q(raiz, '[aria-label="Volver al inicio"]')?.click(); if (raiz.dataset.pantalla !== 'inicio') q(raiz, '#inicio, .cabecera button')?.click();
  assert.equal(raiz.dataset.pantalla, 'inicio'); assert.ok(q(raiz, '#g-orden').open); assert.ok(!q(raiz, '#g-genero').open);
});
test('no se pierde ninguna función: todos los accesos anteriores (y los de Caso y adjetivos) siguen en el inicio', async () => {
  const { raiz } = await arrancar();
  const ids = ['practicar', 'ver-leccion', 'orden-clasificar', 'orden-mover', 'sprint-orden', 'orden-leccion', 'moldes-donde', 'moldes-conectores', 'moldes-leccion-donde', 'moldes-leccion-conectores',
    'verbos-dativ', 'verbos-leccion-btn', 'caso-dativ', 'caso-akkusativ', 'caso-mezcla', 'caso-dos-vias', 'caso-leccion-btn', 'decl-articulo', 'decl-adjetivo', 'decl-mezcla', 'sprint-declinacion', 'decl-leccion-articulo', 'decl-leccion-adjetivo', 'genero-terminaciones', 'genero-sustantivos', 'genero-leccion-btn', 'genero-lista-btn',
    'pasado-practicar', 'pasado-conjugar', 'moldes-pasado', 'sprint-pasado', 'pasado-leccion-btn', 'moldes-leccion-pasado', 'hablar-piezas', 'hablar-moldes', 'hablar-pasado', 'abrir-mazo', 'sprint', 'progreso-btn', 'consulta-btn'];
  for (const id of ids) assert.ok(q(raiz, `button#${id}`), id);
  for (const s of todos(raiz, 'details > summary')) assert.ok(s.textContent.trim().length > 3);
});
