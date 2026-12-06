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

// Cuenta lo que se ve sin tocar nada: botones que no están dentro de un <details> cerrado ni de algo oculto.
const entradasVisibles = (raiz) => todos(raiz, 'button, summary, a[href]').filter((e) => { for (let p = e; p && p !== raiz; p = p.parentElement) { if (p.hidden) return false; if (p !== e && p.matches('details:not([open])') && !(e.tagName === 'SUMMARY' && e.parentElement === p)) return false; } return true; });
const MAX_ENTRADAS_VISIBLES = 9;   // viaje de Jorge: Empezar + 4 temas + 3 discretas (Mazo, Consulta, Mi progreso) + 1 por si «Instalar»
const MAX_ELECCIONES_POR_PANTALLA = 5;   // ninguna pantalla de tema ofrece más de 5 filas de práctica

test('el inicio muestra «Empezar» + 4 temas con sus palabras + 3 discretas, y nada más', async () => {
  const { raiz } = await arrancar();
  const vis = entradasVisibles(raiz);
  assert.deepEqual(vis.map((e) => e.id), ['siguiente-recomendado', 'tema-preposiciones', 'tema-verbos', 'tema-sustantivos', 'tema-frases', 'abrir-mazo', 'consulta-btn', 'progreso-btn']);
  assert.ok(vis.length <= MAX_ENTRADAS_VISIBLES, `entradas visibles: ${vis.length}`);
  assert.deepEqual(todos(raiz, '.tema-tile .fila-titulo').map((e) => e.textContent), ['Preposiciones', 'Verbos', 'Sustantivos', 'Frases']);
});
test('cada tema es una pantalla con pocas filas de un toque; las demás pantallas de tema no se ven', async () => {
  const { raiz } = await arrancar();
  for (const t of ['preposiciones', 'verbos', 'sustantivos', 'frases']) {
    q(raiz, `#tema-${t}`).click(); assert.equal(raiz.dataset.pantalla, `tema-${t}`);
    const vis = entradasVisibles(raiz);
    assert.equal(vis.filter((e) => e.classList.contains('fila')).length >= 3 && vis.filter((e) => e.classList.contains('fila')).length <= MAX_ELECCIONES_POR_PANTALLA, true, `${t}: filas de práctica`);
    assert.ok(vis.length <= 12, `${t}: ${vis.length} botones`);
    assert.ok(q(raiz, '#tema-volver'), 'se puede volver'); assert.ok(!vis.some((e) => e.id.startsWith('tema-') && e.id !== 'tema-volver'), 'los otros temas no se ven');
    q(raiz, '#tema-volver').click(); assert.equal(raiz.dataset.pantalla, 'inicio');
  }
});
test('el botón atrás del móvil vuelve del tema al inicio', async () => {
  const { raiz } = await arrancar(); const win = raiz.ownerDocument.defaultView;
  q(raiz, '#tema-verbos').click(); assert.equal(raiz.dataset.pantalla, 'tema-verbos');
  win.history.back(); await espera(30); assert.equal(raiz.dataset.pantalla, 'inicio');
});
test('empezar una práctica toma 1 toque desde «Siguiente recomendado» y 2 desde un tema', async () => {
  const { raiz } = await arrancar();
  q(raiz, '#siguiente-recomendado').click(); assert.notEqual(raiz.dataset.pantalla, 'inicio');
  const { raiz: r2 } = await arrancar(); q(r2, '#tema-frases').click(); q(r2, '#orden-clasificar').click(); await espera(); assert.match(r2.dataset.pantalla, /^orden/);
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
test('no se pierde ninguna función: todos los accesos anteriores (y los de Caso y adjetivos) siguen en el inicio', async () => {
  const { raiz } = await arrancar();
  const ids = ['practicar', 'orden-clasificar', 'orden-mover', 'sprint-orden', 'moldes-conectores', 'verbos-dativ', 'caso-dativ', 'caso-akkusativ', 'caso-mezcla', 'caso-dos-vias', 'decl-articulo', 'decl-adjetivo', 'decl-mezcla', 'sprint-declinacion',
    'genero-terminaciones', 'genero-sustantivos', 'genero-lista-btn', 'pasado-practicar', 'pasado-conjugar', 'moldes-pasado', 'sprint-pasado', 'hablar-piezas', 'hablar-moldes', 'hablar-pasado', 'abrir-mazo', 'sprint', 'progreso-btn', 'consulta-btn',
    'lecciones-preps', 'lecciones-pasado', 'lecciones-genero', 'lecciones-orden'];
  for (const id of ids) assert.ok(q(raiz, `button#${id}`), id);
  // las lecciones ya no son un botón por tema: todas están en la Consulta
  assert.ok(q(raiz, 'button#consulta-btn'));
});
