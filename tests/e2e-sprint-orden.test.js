// e2e en jsdom del Sprint de Orden (T5b): 10 Clasificar + 10 Mover cronometrados, historial propio, comparación y «Mi progreso».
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
const porId = new Map([...orden.clasificar, ...orden.mover].map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
const reloj = () => { let t = 1.7e12; return { now: () => t, avanzar: (ms) => { t += ms; } }; };
const ventana = () => new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;

async function arrancar(idb = new IDBFactory(), r = reloj()) {
  const almacen = await abrirDB({ idb }), raiz = ventana().document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla: 4, ahora: r.now, cargarOrden: async () => orden });
  return { raiz, app, almacen, r, idb };
}
/** Juega el Sprint entero; `ms` por respuesta; `fallar` = posiciones (1-based) que se responden mal. */
async function jugar(raiz, r, { ms = 2000, fallar = new Set() } = {}) {
  const log = []; let n = 0;
  while (n++ < 20) {
    const it = porId.get(raiz.dataset.item), etiqueta = q(raiz, '#avance').textContent;
    log.push({ modo: it.meta.modo, etiqueta });
    r.avanzar(ms);
    const mala = it.options.find((o) => o !== it.answer);
    q(raiz, `[data-opcion="${fallar.has(n) ? mala : it.answer}"]`).click(); clic(raiz, '#siguiente');
  }
  return log;
}

test('el inicio tiene «Sprint de Orden»; son 20 elecciones: 10 de Clasificar y luego 10 de Mover inicio, sin reintentos', async () => {
  const { raiz, app, r } = await arrancar();
  clic(raiz, '#sprint-orden'); await espera(); assert.equal(raiz.dataset.pantalla, 'orden-sprint-listo');
  assert.match(raiz.textContent, /20 elecciones/);
  clic(raiz, '#empezar-sprint-orden'); assert.equal(raiz.dataset.pantalla, 'orden-sprint');
  assert.match(q(raiz, '#avance').textContent, /Sprint · Clasificar · 1 \/ 10/);
  const log = await jugar(raiz, r, { fallar: new Set([3, 14]) });
  assert.equal(log.length, 20, 'un fallo NO vuelve a salir dentro del Sprint');
  assert.deepEqual(log.map((l) => l.modo), [...Array(10).fill('clasificar'), ...Array(10).fill('mover')]);
  assert.match(log[10].etiqueta, /Mover inicio · 1 \/ 10/);
  await app.orden.listo; await espera(40);
  assert.equal(raiz.dataset.pantalla, 'orden-sprint-resumen');
  assert.match(q(raiz, '#sprint-aciertos').textContent, /18 de 20 correctas/);
  assert.equal(q(raiz, '#sprint-media').textContent, '2,0 s'); assert.equal(q(raiz, '#sprint-media-clasificar').textContent, '2,0 s');
  assert.match(q(raiz, '#sprint-racha').textContent, /\d+ seguidas/); assert.match(q(raiz, '#sprint-comparacion').textContent, /primer Sprint de Orden/);
  assert.equal(raiz.querySelectorAll('.ejemplos li').length >= 2, true, 'las 2 falladas aparecen para repasar');
});

test('el 2.º Sprint se compara con el anterior; el historial es aparte del de Piezas y «Mi progreso» lo muestra', async () => {
  const { raiz, app, almacen, r } = await arrancar();
  for (const ms of [3000, 2000]) {
    clic(raiz, raiz.querySelector('#otro-sprint-orden') ? '#otro-sprint-orden' : '#sprint-orden'); await espera();
    clic(raiz, '#empezar-sprint-orden'); await jugar(raiz, r, { ms }); await espera(40);
  }
  assert.match(q(raiz, '#sprint-comparacion').textContent, /1,0 s más rápido que tu Sprint de Orden anterior \(3,0 s\)/);
  assert.equal((await almacen.get('sprint-orden:historial')).length, 2); assert.equal(await almacen.get('sprint:historial'), undefined);
  clic(raiz, '#ver-progreso'); await espera(40);
  assert.equal(raiz.querySelectorAll('#sprints-orden li').length, 2); assert.match(q(raiz, '#sprints-orden-progreso').textContent, /Mejor tiempo medio.*2,0 s/);
  assert.ok(!q(raiz, '#sprints'), 'no se mezcla con los Sprints de Piezas');
  const j = JSON.parse(await almacen.get('motor:dg.orden-mover')); assert.ok(Object.values(j.items).some((i) => i.lt && i.lt.n > 0), 'los tiempos de Mover quedaron en el motor');
});

test('sin contenido de Orden: avisa; salir a la mitad no guarda el Sprint', async () => {
  const a = await arrancar();
  clic(a.raiz, '#sprint-orden'); await espera(); clic(a.raiz, '#empezar-sprint-orden');
  q(a.raiz, '.opcion').click(); clic(a.raiz, '#siguiente'); clic(a.raiz, '.practica-cab .enlace'); await espera();
  assert.equal(await a.almacen.get('sprint-orden:historial'), undefined);
  const win = ventana(), almacen = await abrirDB({ idb: new IDBFactory() }), raiz = win.document.getElementById('app');
  await montarPiezas({ raiz, datos, almacen, cargarOrden: async () => { throw new Error('sin red'); } });
  clic(raiz, '#sprint-orden'); await espera(); assert.match(q(raiz, '#orden-estado').textContent, /No pude cargar/);
});
