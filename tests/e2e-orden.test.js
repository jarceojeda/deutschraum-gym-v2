// e2e en jsdom de Orden de la oración (T4): Clasificar y Mover inicio, de la lección al resumen, con tiempos y progreso en IndexedDB.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarOrden } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { TAM_CLASIFICAR, RONDAS_MOVER } from '../src/ui/orden.js';
import { textoFeedback } from '../src/orden/diagnostico.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), orden = await cargarOrden({ cargar: leer });
const porId = new Map([...orden.clasificar, ...orden.mover].map((e) => [e.id, e]));
const ctx = { feedback: orden.feedback, decision: orden.decision };
const nuevaVentana = () => new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (raiz, sel) => raiz.querySelector(sel);
const clic = (raiz, sel) => { const b = q(raiz, sel); assert.ok(b, 'no hay ' + sel); b.click(); };
const actual = (raiz) => porId.get(raiz.dataset.item);
const reloj = () => { let t = 1.7e12; return { now: () => t, avanzar: (ms) => { t += ms; } }; };

async function arrancar({ idb = new IDBFactory(), win = nuevaVentana(), semilla = 5, cargar = orden, r = reloj() } = {}) {
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla, ahora: r.now, cargarOrden: async () => { if (!cargar) throw new Error('sin red'); return cargar; } });
  return { idb, win, raiz, app, almacen, r };
}
const abrir = async (raiz, id) => { clic(raiz, id); await espera(); };
const jugarSerie = async (raiz, pantalla, { fallarPrimero = false } = {}) => {
  let falloHecho = !fallarPrimero, n = 0;
  while (raiz.dataset.pantalla === pantalla && n++ < 60) {
    const it = actual(raiz), mala = it.options.find((o) => o !== it.answer);
    q(raiz, `[data-opcion="${falloHecho ? it.answer : mala}"]`).click(); falloHecho = true;
    clic(raiz, '#siguiente');
  }
};

test('el inicio tiene la tarjeta de Orden; la 1.ª vez Clasificar pasa por la lección de 30 s (reabrible)', async () => {
  const { raiz } = await arrancar();
  assert.ok(q(raiz, '#tp-frases')); assert.ok(q(raiz, '#orden-clasificar') && q(raiz, '#orden-mover') );
  await abrir(raiz, '#orden-clasificar');
  assert.equal(raiz.dataset.pantalla, 'orden-leccion');
  assert.ok(raiz.querySelectorAll('.ejemplos li .de[lang="de"]').length >= 1); assert.equal(raiz.querySelectorAll('.contraste p').length, 2);
  assert.ok(q(raiz, '.leccion').textContent.split(/\s+/).filter(Boolean).length <= 130);
  assert.ok(!/Satzklammer|MEMORY|trigger/.test(raiz.textContent));
  clic(raiz, '#a-practicar-orden'); assert.equal(raiz.dataset.pantalla, 'orden-clasificar');
});

test('Clasificar: 2 botones grandes en orden fijo, palabra clave marcada y el verbo oculto hasta contestar', async () => {
  const { raiz } = await arrancar({ semilla: 3 });
  await abrir(raiz, '#orden-clasificar'); clic(raiz, '#a-practicar-orden');
  const botones = [...raiz.querySelectorAll('button.opcion')];
  assert.deepEqual(botones.map((b) => b.dataset.opcion), ['En 2.ª posición', 'Al final']);
  assert.ok(botones.every((b) => b.classList.contains('grande')));
  assert.equal(q(raiz, '.frase').getAttribute('lang'), 'de'); assert.ok(q(raiz, '.traduccion').textContent.length > 3);
  assert.equal(q(raiz, '#avance').textContent.trim(), `1 / ${TAM_CLASIFICAR}`);
  assert.equal(raiz.querySelectorAll('mark.verbo').length, 0);
  // busca una subordinada: la palabra clave sale marcada con mark.clave
  let n = 0; while (actual(raiz).meta.tipo !== 'subordinada' && n++ < 10) { q(raiz, `[data-opcion="${actual(raiz).answer}"]`).click(); clic(raiz, '#siguiente'); }
  const it = actual(raiz); assert.equal(it.meta.tipo, 'subordinada');
  assert.equal(q(raiz, 'mark.clave').textContent, it.meta.clave); assert.match(q(raiz, '.pista').textContent, new RegExp(it.meta.clave));
});

test('Clasificar: un fallo muestra el diagnóstico exacto, el verbo marcado con texto, la rutina de 3 preguntas y el reintento', async () => {
  const { raiz } = await arrancar();
  await abrir(raiz, '#orden-clasificar'); clic(raiz, '#a-practicar-orden');
  const it = actual(raiz), mala = it.options.find((o) => o !== it.answer);
  q(raiz, `[data-opcion="${mala}"]`).click();
  const panel = q(raiz, '.panel.fallo'); assert.ok(panel);
  assert.deepEqual([...panel.querySelectorAll('.feedback p')].map((p) => p.textContent), textoFeedback(it, mala, ctx).split('\n'));
  assert.equal(panel.querySelectorAll('.rutina li').length, 3); assert.ok(q(panel, '.rutina li.decisivo'));
  const verbo = q(panel, 'mark.verbo'); assert.ok(verbo.textContent.startsWith(it.meta.verbo)); assert.match(verbo.textContent, /verbo (2\.º|final)/);
  assert.ok(!/[{}]|null|undefined/.test(raiz.textContent));
  assert.equal(raiz.querySelectorAll('button.opcion').length, 0); assert.match(panel.textContent, /volverá a salir/);
});

test('Clasificar: serie completa → resumen, tiempos de respuesta y progreso guardados en IndexedDB', async () => {
  const r = reloj(), { raiz, idb, app } = await arrancar({ r });
  await abrir(raiz, '#orden-clasificar'); clic(raiz, '#a-practicar-orden');
  for (let i = 0; i < TAM_CLASIFICAR && raiz.dataset.pantalla === 'orden-clasificar'; i++) {
    r.avanzar(2500); q(raiz, `[data-opcion="${actual(raiz).answer}"]`).click(); clic(raiz, '#siguiente');
  }
  assert.equal(raiz.dataset.pantalla, 'orden-resumen');
  assert.match(q(raiz, '#resultado').textContent, /^10 de 10 a la primera \(100 %\)/); assert.match(q(raiz, '#orden-media').textContent, /2,5 s/);
  await espera();
  const g = JSON.parse(await (await abrirDB({ idb })).get('motor:dg.orden-clasificar'));
  assert.equal(g.stats.answered, 10); const lts = Object.values(g.items).map((i) => i.lt);
  assert.ok(lts.every((lt) => lt && lt.n === 1 && lt.avg === 2500), 'cada respuesta guarda su tiempo');
  assert.equal(app.motor.state().stats.answered, 0, 'el progreso de Piezas no se toca');
});

test('Mover inicio: 3 frases, cada una con todos sus inicios; 3 opciones; el diagnóstico distingue los dos errores', async () => {
  const { raiz, app } = await arrancar({ semilla: 8 });
  await abrir(raiz, '#orden-mover'); clic(raiz, '#a-practicar-orden');
  assert.equal(raiz.dataset.pantalla, 'orden-mover');
  const anclas = [], vistos = { 'sin-inversion': 0, 'verbo-final': 0 }; let preguntas = 0, n = 0;
  while (raiz.dataset.pantalla === 'orden-mover' && n++ < 30) {
    const it = actual(raiz); preguntas++;
    if (!anclas.includes(it.meta.orden)) anclas.push(it.meta.orden);
    assert.equal(q(raiz, '.frase.bloques mark.verbo').textContent.split(' ')[0], it.meta.ancla.verbo);
    assert.equal(q(raiz, '.inicio').textContent, it.meta.inicio);
    const ops = [...raiz.querySelectorAll('button.opcion')]; assert.equal(ops.length, 3); assert.ok(ops.every((o) => o.getAttribute('lang') === 'de'));
    const tipo = [Object.keys(it.meta.tipos)[preguntas % 2]][0], malo = it.meta.tipos[tipo].t;
    if (preguntas <= 2) {
      q(raiz, `[data-opcion="${tipo}"]`).click(); vistos[malo]++;
      assert.deepEqual([...q(raiz, '.panel.fallo').querySelectorAll('.feedback p')].map((p) => p.textContent), textoFeedback(it, tipo, ctx).split('\n'));
      assert.equal(q(raiz, '.panel mark.verbo').textContent.split(' ')[0], it.meta.correcta.verbo);
    } else q(raiz, `[data-opcion="${it.answer}"]`).click();
    clic(raiz, '#siguiente');
  }
  assert.equal(anclas.length, RONDAS_MOVER); assert.equal(raiz.dataset.pantalla, 'orden-resumen');
  const esperadas = anclas.reduce((a, o) => a + orden.mover.filter((e) => e.meta.orden === o).length, 0);
  assert.equal(preguntas, esperadas); assert.equal(app.ultimoOrden.answered, esperadas);
  assert.equal(app.ultimoOrden.failed.length, 2); assert.ok(q(raiz, '.ejemplos'));
});

test('al reabrir la app el progreso de cada modo sigue y la lección no vuelve a imponerse', async () => {
  const a = await arrancar();
  await abrir(a.raiz, '#orden-mover'); clic(a.raiz, '#a-practicar-orden'); await jugarSerie(a.raiz, 'orden-mover'); await espera();
  const b = await arrancar({ idb: a.idb });
  await abrir(b.raiz, '#orden-mover'); assert.equal(b.raiz.dataset.pantalla, 'orden-mover');
  assert.ok(b.app.orden.motorDe('mover').state().stats.answered >= 6);
  clic(b.raiz, '.enlace'); await b.app.orden.abrir('clasificar', { soloLeccion: true }); await espera(); assert.equal(b.raiz.dataset.pantalla, 'orden-leccion'); assert.match(q(b.raiz, '#a-practicar-orden').textContent, /Practicar ahora/);
});

test('«Salir» y el botón atrás del móvil vuelven al inicio', async () => {
  const { raiz, win } = await arrancar();
  await abrir(raiz, '#orden-clasificar'); clic(raiz, '#a-practicar-orden');
  const it = actual(raiz); q(raiz, `[data-opcion="${it.answer}"]`).click(); clic(raiz, '#siguiente');
  win.history.back(); await espera(30); assert.equal(raiz.dataset.pantalla, 'inicio');
  await abrir(raiz, '#orden-mover'); clic(raiz, '.enlace'); assert.equal(raiz.dataset.pantalla, 'inicio');
  await abrir(raiz, '#orden-clasificar'); assert.equal(raiz.dataset.pantalla, 'orden-clasificar');
  win.history.back(); await espera(30); assert.equal(raiz.dataset.pantalla, 'inicio');
});

test('si no se pueden cargar los ejercicios, el inicio lo dice y no se rompe', async () => {
  const { raiz } = await arrancar({ cargar: null });
  await abrir(raiz, '#orden-clasificar');
  assert.equal(raiz.dataset.pantalla, 'inicio'); assert.match(q(raiz, '#orden-estado').textContent, /No pude cargar/);
});

test('ningún texto alemán queda sin lang="de" y nunca se ve «null» ni un hueco {x}', async () => {
  const { raiz } = await arrancar();
  const sinLang = () => [...raiz.querySelectorAll('.de, .frase, .opcion[lang], mark, .inicio')].filter((e) => !e.closest('[lang="de"]') && !e.closest('.traduccion'));
  await abrir(raiz, '#orden-mover'); assert.deepEqual(sinLang(), []);
  clic(raiz, '#a-practicar-orden'); assert.deepEqual(sinLang(), []);
  q(raiz, `[data-opcion="${actual(raiz).answer}"]`).click(); assert.deepEqual(sinLang(), []);
  assert.ok(!/null|undefined|[{}]/.test(raiz.textContent));
});

test('«Mi progreso» incluye Orden (Clasificar y Mover inicio): «sin datos» al principio y tiempos reales después de practicar', async () => {
  const { raiz } = await arrancar({ semilla: 7 });
  clic(raiz, '#progreso-btn'); await espera(40);
  assert.equal(raiz.dataset.pantalla, 'progreso');
  const orden0 = q(raiz, '#orden-progreso'); assert.ok(orden0, 'falta la sección de Orden');
  assert.ok(/sin datos aún/.test(q(raiz, '[data-modo-orden="clasificar"]').textContent) && /sin datos aún/.test(q(raiz, '[data-modo-orden="mover"]').textContent));
  assert.ok(/0 de 181/.test(q(raiz, '[data-modo-orden="clasificar"]').textContent), 'dominadas: 0 de 181 sin evidencia');
  clic(raiz, '#inicio');
  await abrir(raiz, '#orden-clasificar'); clic(raiz, '#a-practicar-orden');
  await jugarSerie(raiz, 'orden-clasificar');
  clic(raiz, '#inicio'); clic(raiz, '#progreso-btn'); await espera(40);
  assert.ok(!/sin datos aún/.test(q(raiz, '[data-modo-orden="clasificar"]').textContent), 'Clasificar ya tiene tiempos');
  assert.ok(/sin datos aún/.test(q(raiz, '[data-modo-orden="mover"]').textContent), 'Mover sigue sin datos');
});
