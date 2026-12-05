// e2e en jsdom del modo Piezas: lección la 1.ª vez → serie de 10 → feedback que diagnostica → resumen → el progreso sobrevive a «reabrir la app».
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones } from '../src/ui/contenido.js';
import { montarPiezas, TAM_SERIE } from '../src/ui/piezas.js';
import { textoFeedback } from '../src/piezas/diagnostico.js';
import { leerDoc } from './helpers.js';

const datos = await cargarPreposiciones({ cargar: async (ruta) => leerDoc(ruta.replace('content/', '')) });
const nuevaVentana = () => new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
const ctx = { feedback: datos.feedback, decision: datos.decision, usos: datos.usos };
const porId = new Map(datos.ejercicios.map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function arrancar({ idb = new IDBFactory(), win = nuevaVentana(), semilla = 11, almacenFalla = false } = {}) {
  const almacen = await abrirDB({ idb });
  if (almacenFalla) { const set = almacen.set; almacen.set = async (k, v) => { if (String(k).startsWith('motor:')) throw new Error('disco lleno'); return set(k, v); }; }
  const raiz = win.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla });
  return { idb, win, raiz, app, almacen };
}
const q = (raiz, sel) => raiz.querySelector(sel);
const clic = (raiz, sel) => { const b = q(raiz, sel); assert.ok(b, 'no hay ' + sel); b.click(); };
const itemActual = (raiz) => porId.get(raiz.dataset.item);

test('1.ª vez: el inicio manda a la lección; la lección tiene ejemplos con lang="de" y se puede reabrir', async () => {
  const { raiz } = await arrancar();
  assert.equal(raiz.dataset.pantalla, 'inicio');
  assert.match(q(raiz, '#practicar').textContent, /primero, la lección/);
  clic(raiz, '#practicar');
  assert.equal(raiz.dataset.pantalla, 'leccion');
  assert.ok(q(raiz, 'h1').textContent.length > 0);
  assert.ok(raiz.querySelectorAll('.ejemplos li .de[lang="de"]').length >= 1);
  assert.equal(raiz.querySelectorAll('.contraste p').length, 2);
  const palabras = raiz.querySelector('.leccion').textContent.split(/\s+/).filter(Boolean).length;
  assert.ok(palabras <= 130, 'cabe en ~30 s de lectura: ' + palabras);
  clic(raiz, '#a-practicar');
  assert.equal(raiz.dataset.pantalla, 'practica');
});

test('un ejercicio: frase con hueco, traducción, pista y 4 piezas en botones con lang="de"', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#practicar'); clic(raiz, '#a-practicar');
  assert.equal(q(raiz, '.frase').getAttribute('lang'), 'de');
  assert.ok(q(raiz, '.hueco'));
  assert.ok(q(raiz, '.traduccion').textContent.length > 3 && q(raiz, '.pista').textContent.startsWith('Pista'));
  const ops = [...raiz.querySelectorAll('button.opcion')];
  assert.equal(ops.length, 4);
  for (const o of ops) assert.equal(o.getAttribute('lang'), 'de');
  assert.equal(q(raiz, '#avance').textContent.trim(), `1 / ${TAM_SERIE}`);
});

test('un fallo muestra el diagnóstico exacto, la rutina de 3 preguntas y la pieza correcta en el hueco', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#practicar'); clic(raiz, '#a-practicar');
  const it = itemActual(raiz), mala = it.options.find((o) => o !== it.answer);
  q(raiz, `[data-opcion="${mala}"]`).click();
  const panel = q(raiz, '.panel.fallo'); assert.ok(panel);
  const esperado = textoFeedback(it, mala, ctx).split('\n');
  assert.deepEqual([...panel.querySelectorAll('.feedback p')].map((p) => p.textContent), esperado);
  assert.equal(panel.querySelectorAll('.rutina li').length, 3);
  assert.equal(q(raiz, '.hueco').textContent, it.answer);
  assert.ok(![...panel.querySelectorAll('.feedback span')].some((s) => s.getAttribute('lang') !== 'de'));
  assert.ok(!/[{}]/.test(panel.textContent));
  assert.equal(raiz.querySelectorAll('button.opcion').length, 0, 'las opciones desaparecen: sólo queda «Siguiente»');
  assert.ok(q(raiz, '#siguiente'));
  assert.match(panel.textContent, /volverá a salir/);
});

test('una serie entera (con un fallo que vuelve) acaba en el resumen y se guarda en IndexedDB', async () => {
  const { raiz, idb, app } = await arrancar();
  clic(raiz, '#practicar'); clic(raiz, '#a-practicar');
  const primero = itemActual(raiz).id; let falloHecho = false, vecesPrimero = 0, pasos = 0;
  while (raiz.dataset.pantalla === 'practica' && pasos++ < 40) {
    const it = itemActual(raiz); if (it.id === primero) vecesPrimero++;
    if (!falloHecho) { falloHecho = true; q(raiz, `[data-opcion="${it.options.find((o) => o !== it.answer)}"]`).click(); }
    else q(raiz, `[data-opcion="${it.answer}"]`).click();
    assert.ok(q(raiz, '.panel.acierto, .panel.fallo'));
    clic(raiz, '#siguiente');
  }
  assert.equal(raiz.dataset.pantalla, 'resumen');
  assert.ok(vecesPrimero >= 2, 'la pieza fallada volvió a salir');
  assert.match(q(raiz, '#resultado').textContent, /^\d+ de \d+ a la primera/);
  assert.equal(app.resumen.failed.length, 1);
  assert.ok(q(raiz, '.ejemplos'), 'lista «Para repasar»');
  // el progreso está de verdad en IndexedDB (clave motor:dg.piezas), no en localStorage
  await espera();
  const db2 = await abrirDB({ idb });
  const guardado = JSON.parse(await db2.get('motor:dg.piezas'));
  assert.ok(guardado.stats.answered >= TAM_SERIE && guardado.stats.sessions === 1);
  assert.equal(guardado.items[primero].f, 1);
  assert.equal(await db2.get('piezas:leccion-vista'), true);
});

test('al reabrir la app: la lección no vuelve a imponerse y el progreso está ahí; la lección sigue reabrible', async () => {
  const a = await arrancar();
  clic(a.raiz, '#practicar'); clic(a.raiz, '#a-practicar');
  for (let i = 0; i < 40 && a.raiz.dataset.pantalla === 'practica'; i++) { q(a.raiz, `[data-opcion="${itemActual(a.raiz).answer}"]`).click(); clic(a.raiz, '#siguiente'); }
  await espera();
  const b = await arrancar({ idb: a.idb });
  assert.match(q(b.raiz, '#practicar').textContent, /^Practicar 10 piezas/);
  assert.match(q(b.raiz, '#progreso').textContent, /Llevas 10 respuestas, 10 acertadas/);
  clic(b.raiz, '#ver-leccion'); assert.equal(b.raiz.dataset.pantalla, 'leccion');
  assert.match(q(b.raiz, '#a-practicar').textContent, /Practicar ahora/);
});

test('«Salir» y el botón atrás del móvil vuelven al inicio sin perder lo respondido', async () => {
  const { raiz, win, app } = await arrancar();
  clic(raiz, '#practicar'); clic(raiz, '#a-practicar');
  const it = itemActual(raiz); q(raiz, `[data-opcion="${it.answer}"]`).click(); clic(raiz, '#siguiente');
  win.history.back(); await espera(30);
  assert.equal(raiz.dataset.pantalla, 'inicio');
  assert.equal(app.motor.state().stats.answered, 1);
  clic(raiz, '#practicar'); clic(raiz, '.enlace');
  assert.equal(raiz.dataset.pantalla, 'inicio');
});

test('si IndexedDB falla al escribir, el aviso llega a la pantalla (role=alert) y se puede seguir', async () => {
  const { raiz } = await arrancar({ almacenFalla: true });
  clic(raiz, '#practicar'); clic(raiz, '#a-practicar');
  let aviso = false;
  for (let i = 0; i < 6 && !aviso; i++) {
    q(raiz, `[data-opcion="${itemActual(raiz).answer}"]`).click(); await espera();
    aviso = !!q(raiz, '.panel [role="alert"]'); if (!aviso) clic(raiz, '#siguiente');
  }
  assert.ok(aviso, 'el segundo guardado lanza el error pendiente y la pantalla lo muestra');
  assert.ok(q(raiz, '#siguiente'));
});

test('ningún texto alemán queda sin lang="de" en las pantallas (inicio, lección, práctica)', async () => {
  const { raiz } = await arrancar();
  const sinLang = () => [...raiz.querySelectorAll('.de, .frase, .opcion')].filter((e) => !e.closest('[lang="de"]'));
  assert.deepEqual(sinLang(), []);
  clic(raiz, '#practicar'); assert.deepEqual(sinLang(), []);
  clic(raiz, '#a-practicar'); assert.deepEqual(sinLang(), []);
});
