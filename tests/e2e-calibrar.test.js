// e2e en jsdom (T5c): «Mi progreso» muestra la sugerencia de «rápido» con los tiempos reales y NO cambia nada por sí sola.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarOrden } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), orden = await cargarOrden({ cargar: leer });
const espera = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
let t = 1.7e12; const ahora = () => t;

async function arrancar() {
  const almacen = await abrirDB({ idb: new IDBFactory() }), raiz = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla: 2, ahora, cargarOrden: async () => orden });
  return { raiz, app };
}
const porId = new Map(datos.ejercicios.map((e) => [e.id, e]));

test('sin respuestas: dice que no hay datos suficientes y deja «rápida» en 4 s', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#progreso-btn'); await espera();
  const c = q(raiz, '#calibracion'); assert.ok(c);
  assert.match(q(c, '[data-calibracion="piezas"]').textContent, /Aún no hay datos suficientes \(0 de 30 respuestas\)\. «Rápida» sigue en 4,0 s/);
  assert.match(q(c, '[data-calibracion="orden-mover"]').textContent, /sigue en 8,0 s/);
  assert.match(c.textContent, /no cambia nada por sí solo/);
});

test('con ≥ 30 respuestas rápidas sugiere un número, pero el umbral del motor y las «dominadas» no cambian', async () => {
  const { raiz, app } = await arrancar();
  // 4 series de 10 de Piezas, 2 s por respuesta, todas bien
  for (let s = 0; s < 4; s++) {
    clic(raiz, '#practicar'); await espera();
    if (raiz.dataset.pantalla === 'leccion') { clic(raiz, '#a-practicar'); await espera(); }
    let n = 0; while (raiz.dataset.pantalla === 'practica' && n++ < 30) {
      const e = porId.get(raiz.dataset.item); t += 2000; q(raiz, `[data-opcion="${e.answer}"]`).click(); clic(raiz, '#siguiente');
    }
    await espera(); if (raiz.dataset.pantalla !== 'inicio') clic(raiz, '#inicio');
    await espera();
  }
  const motor = app.motor, ids = datos.ejercicios.map((e) => e.id), fast0 = motor.cfg.fastMs, dom0 = motor.latencia(ids).dominados;
  clic(raiz, '#progreso-btn'); await espera(60);
  const txt = q(raiz, '[data-calibracion="piezas"]').textContent;
  assert.match(txt, /Sugerencia: 2,0 s \(hoy: 4,0 s\)\. Con \d+ respuestas, el 25 % más veloz de tus piezas llega a 2,0 s/);
  assert.equal(motor.cfg.fastMs, fast0); assert.equal(fast0, 4000, 'el umbral NO cambió solo');
  assert.equal(motor.latencia(ids).dominados, dom0);
  assert.match(q(raiz, '#tiempos').textContent, /rápidas/);   // el resto del panel sigue usando 4 s
  assert.ok(!raiz.querySelector('#calibracion button'), 'no hay botón que aplique la sugerencia');
});
