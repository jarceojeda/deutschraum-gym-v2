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

test('arriba va «Siguiente recomendado» con un solo botón; los grupos vienen plegados', async () => {
  const { raiz } = await arrancar();
  const hijos = [...q(raiz, 'header.marca-app').parentElement.children], iS = hijos.findIndex((e) => e.classList.contains('sugerencia')), iG = hijos.findIndex((e) => e.matches('details.grupo'));
  assert.ok(iS >= 0 && iS < iG, 'la sugerencia va antes que los grupos');
  assert.equal(q(raiz, '#siguiente-recomendado').dataset.tema, 'piezas', 'sin historial, Piezas');
  assert.deepEqual(todos(raiz, 'details.grupo').map((d) => d.id), ['g-preps', 'g-orden', 'g-moldes', 'g-genero', 'g-pasado', 'g-hablar']);
  assert.ok(todos(raiz, 'details.grupo').every((d) => !d.open));
  // después de los grupos: Mazo, Sprint, Progreso
  const resto = hijos.slice(hijos.lastIndexOf(todos(raiz, 'details.grupo').at(-1)) + 1).filter((e) => e.matches('section')).map((e) => e.className.split(' ').find((c) => ['mazo', 'sprint', 'progreso'].includes(c)));
  assert.deepEqual(resto, ['mazo', 'sprint', 'progreso']);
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
    'pasado-practicar', 'pasado-conjugar', 'moldes-pasado', 'sprint-pasado', 'pasado-leccion-btn', 'moldes-leccion-pasado', 'hablar-piezas', 'hablar-moldes', 'hablar-pasado', 'abrir-mazo', 'sprint', 'progreso-btn'];
  for (const id of ids) assert.ok(q(raiz, `button#${id}`), id);
  for (const s of todos(raiz, 'details.grupo > summary')) assert.ok(s.textContent.trim().length > 3);
});
