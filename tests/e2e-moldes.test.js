// e2e en jsdom de Moldes (T5): de la lección a la mezcla y el resumen, con tiempos y progreso en IndexedDB.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarMoldes } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { textoFeedback } from '../src/moldes/diagnostico.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), moldes = await cargarMoldes({ cargar: leer });
const porId = new Map([...moldes.donde, ...moldes.conectores].map((e) => [e.id, e]));
const decisionDe = (e) => moldes.decision.find((d) => d.id === (e.meta.uso === 'donde' ? 'dec-moldes-donde' : 'dec-moldes-conectores'));
const nuevaVentana = () => new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (raiz, sel) => raiz.querySelector(sel);
const clic = (raiz, sel) => { const b = q(raiz, sel); assert.ok(b, 'no hay ' + sel); b.click(); };
const actual = (raiz) => porId.get(raiz.dataset.item);
const reloj = () => { let t = 1.7e12; return { now: () => t, avanzar: (ms) => { t += ms; } }; };

async function arrancar({ idb = new IDBFactory(), win = nuevaVentana(), semilla = 5, cargar = moldes, r = reloj() } = {}) {
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla, ahora: r.now, cargarMoldes: async () => { if (!cargar) throw new Error('sin red'); return cargar; } });
  return { idb, win, raiz, app, almacen, r };
}
const abrir = async (raiz, id) => { clic(raiz, id); await espera(); };
/** Juega toda la ruta; devuelve [{marco, pantallaEtiqueta}] por pregunta. */
async function jugarRuta(raiz, { r, ms = 2000, fallar = new Set() } = {}) {
  const log = []; let n = 0;
  while (raiz.dataset.pantalla === 'moldes-practica' && n++ < 80) {
    const it = actual(raiz); log.push({ marco: it.meta.marco, id: it.id, etiqueta: q(raiz, '#avance').textContent });
    if (r) r.avanzar(ms);
    const mala = it.options.find((o) => o !== it.answer);
    q(raiz, `[data-opcion="${fallar.has(log.length) ? mala : it.answer}"]`).click(); clic(raiz, '#siguiente');
  }
  return log;
}

test('el inicio tiene la tarjeta de Moldes con sus dos usos y sus dos lecciones; la 1.ª vez cada uso pasa por su lección de 30 s (reabrible)', async () => {
  const { raiz } = await arrancar();
  assert.ok(q(raiz, '#tp-frases #moldes-conectores')); for (const id of ['#caso-dos-vias', '#moldes-conectores', '#lecciones-orden']) assert.ok(q(raiz, id), id);
  await abrir(raiz, '#moldes-conectores');
  assert.equal(raiz.dataset.pantalla, 'moldes-leccion'); assert.match(q(raiz, 'h1').textContent, /conector manda el verbo/);
  assert.ok(raiz.querySelectorAll('.ejemplos li .de[lang="de"]').length >= 3); assert.equal(raiz.querySelectorAll('.contraste p').length, 2);
  assert.ok(q(raiz, '.leccion').textContent.split(/\s+/).filter(Boolean).length <= 130);
  assert.ok(!/Satzklammer|MEMORY|trigger|GA-\d|Das Leben/.test(raiz.textContent));
  clic(raiz, '#a-practicar-moldes'); assert.equal(raiz.dataset.pantalla, 'moldes-practica');
  clic(raiz, '.enlace'); await abrir(raiz, '#caso-dos-vias'); assert.equal(raiz.dataset.pantalla, 'moldes-leccion', 'la lección de «dónde» es otra, aún no vista');
});

test('la ruta de «dónde y adónde»: 8 del MISMO marco, 8 del otro y 12 mezclados (28 preguntas); el marco no cambia dentro de un bloque', async () => {
  const { raiz, app, r } = await arrancar();
  await abrir(raiz, '#caso-dos-vias'); clic(raiz, '#a-practicar-moldes');
  assert.equal(q(raiz, '#avance').textContent.trim(), 'Molde 1 de 2 · 1 / 8');
  assert.match(q(raiz, '#molde-rotulo').textContent, /no cambia: sólo el hueco/);
  const log = await jugarRuta(raiz, { r });
  assert.equal(log.length, 28);
  const b1 = log.slice(0, 8), b2 = log.slice(8, 16), mezcla = log.slice(16);
  assert.equal(new Set(b1.map((x) => x.marco)).size, 1); assert.equal(new Set(b2.map((x) => x.marco)).size, 1);
  assert.notEqual(b1[0].marco, b2[0].marco);
  assert.equal(new Set(b1.map((x) => x.id)).size, 8);
  assert.deepEqual(new Set(mezcla.map((x) => x.marco)), new Set([b1[0].marco, b2[0].marco]), 'la mezcla intercala los dos marcos del grupo');
  assert.ok(mezcla.every((x) => /Moldes mezclados/.test(x.etiqueta)));
  assert.equal(raiz.dataset.pantalla, 'moldes-resumen');
  assert.match(q(raiz, '#resultado').textContent, /^28 de 28 a la primera \(100 %\)/); assert.match(q(raiz, '#moldes-media').textContent, /2,0 s/);
  assert.equal(app.ultimoMolde.answered, 28);
});

test('la ruta de conectores: 3 bloques (weil, denn, deshalb) de 8 y una mezcla de 12 con 4 de cada marco', async () => {
  const { raiz } = await arrancar();
  await abrir(raiz, '#moldes-conectores'); clic(raiz, '#a-practicar-moldes');
  const log = await jugarRuta(raiz);
  assert.equal(log.length, 36);
  const marcos = [0, 8, 16].map((i) => log[i].marco); assert.equal(new Set(marcos).size, 3);
  assert.deepEqual(marcos.map((m) => m.split('-')[1]).sort(), ['denn', 'deshalb', 'weil']);
  const mezcla = log.slice(24); for (const m of marcos) assert.equal(mezcla.filter((x) => x.marco === m).length, 4, m);
});

test('un fallo muestra el diagnóstico exacto, la rutina de 3 preguntas con la decisiva marcada y el hueco vuelve a salir', async () => {
  const { raiz } = await arrancar();
  await abrir(raiz, '#caso-dos-vias'); clic(raiz, '#a-practicar-moldes');
  const it = actual(raiz), mala = it.options.find((o) => o !== it.answer);
  q(raiz, `[data-opcion="${mala}"]`).click();
  const panel = q(raiz, '.panel.fallo'); assert.ok(panel);
  assert.deepEqual([...panel.querySelectorAll('.feedback p')].map((p) => p.textContent), textoFeedback(it, mala, { feedback: moldes.feedback, decision: decisionDe(it) }).split('\n'));
  assert.equal(panel.querySelectorAll('.rutina li').length, 3); assert.ok(q(panel, '.rutina li.decisivo'));
  assert.equal(q(raiz, '.hueco').textContent, it.answer, 'el hueco muestra la forma correcta');
  assert.ok(!/[{}]|null|undefined/.test(raiz.textContent)); assert.equal(raiz.querySelectorAll('button.opcion').length, 0);
  assert.match(panel.textContent, /volverá a salir/);
  clic(raiz, '#siguiente');
  const vistos = []; let n = 0; while (raiz.dataset.pantalla === 'moldes-practica' && n++ < 40) { vistos.push(raiz.dataset.item); const x = actual(raiz); q(raiz, `[data-opcion="${x.answer}"]`).click(); clic(raiz, '#siguiente'); }
  assert.ok(vistos.includes(it.id), 'la pieza fallada volvió a salir en la misma práctica');
});

test('conectores: el feedback de cada tipo de error aparece con el conector y su efecto', async () => {
  const { raiz } = await arrancar();
  await abrir(raiz, '#moldes-conectores'); clic(raiz, '#a-practicar-moldes');
  const it = actual(raiz), mala = it.options.find((o) => o !== it.answer);
  q(raiz, `[data-opcion="${mala}"]`).click();
  const t = q(raiz, '.feedback').textContent; assert.ok(t.includes(`«${it.meta.conector}»`) && t.includes(it.answer), t);
  assert.ok(q(raiz, '.rutina li.decisivo').textContent.startsWith('¿Dónde queda el verbo'));
  assert.ok(t.includes(it.meta.pregunta));
});

test('tiempos y progreso quedan guardados en IndexedDB aparte (dg.moldes-donde) y no tocan Piezas ni Orden', async () => {
  const r = reloj(), { raiz, idb, app } = await arrancar({ r });
  await abrir(raiz, '#caso-dos-vias'); clic(raiz, '#a-practicar-moldes'); await jugarRuta(raiz, { r, ms: 3000 }); await espera();
  const g = JSON.parse(await (await abrirDB({ idb })).get('motor:dg.moldes-donde'));
  assert.equal(g.stats.answered, 28); assert.ok(Object.values(g.items).every((i) => i.lt && i.lt.avg === 3000));
  assert.equal(app.motor.state().stats.answered, 0);
  assert.equal(await (await abrirDB({ idb })).get('motor:dg.moldes-conectores'), undefined);
});

test('al reabrir la app el progreso sigue, no se repite la lección y la ruta siguiente cambia de grupo (lo menos practicado)', async () => {
  const a = await arrancar();
  await abrir(a.raiz, '#caso-dos-vias'); clic(a.raiz, '#a-practicar-moldes');
  const log1 = await jugarRuta(a.raiz); await espera();
  const b = await arrancar({ idb: a.idb });
  await abrir(b.raiz, '#caso-dos-vias'); assert.equal(b.raiz.dataset.pantalla, 'moldes-practica');
  const log2 = await jugarRuta(b.raiz);
  const grupo = (l) => porId.get(l[0].id).meta.grupo;
  assert.notEqual(grupo(log1), grupo(log2), 'la 2.ª ruta usa otro grupo (in → auf)');
  assert.equal(b.app.moldes.motorDe('donde').state().stats.answered, 56);
});

test('«Salir» y el botón atrás del móvil vuelven al inicio; si no hay contenido el inicio lo dice', async () => {
  const { raiz, win, app: app0 } = await arrancar();
  await app0.moldes.abrir('donde', { soloLeccion: true }); await espera(); clic(raiz, '#a-practicar-moldes');
  win.history.back(); await espera(30); assert.equal(raiz.dataset.pantalla, 'inicio');
  await abrir(raiz, '#caso-dos-vias'); clic(raiz, '.cabecera .enlace'); assert.equal(raiz.dataset.pantalla, 'inicio');
  const sin = await arrancar({ cargar: null });
  await abrir(sin.raiz, '#caso-dos-vias'); assert.equal(sin.raiz.dataset.pantalla, 'inicio'); assert.match(q(sin.raiz, '#caso-estado').textContent, /No pude cargar/);
});

test('ningún texto alemán queda sin lang="de" y nunca se ve «null» ni un hueco {x}', async () => {
  const { raiz } = await arrancar();
  const sinLang = () => [...raiz.querySelectorAll('.de, .frase, .opcion, mark, .hueco.ok, .hueco.mal')].filter((e) => !e.closest('[lang="de"]') && !e.closest('.traduccion') && e.getAttribute('lang') !== 'de');
  await abrir(raiz, '#moldes-conectores'); assert.deepEqual(sinLang(), []);
  clic(raiz, '#a-practicar-moldes'); assert.deepEqual(sinLang(), []);
  const it = actual(raiz); q(raiz, `[data-opcion="${it.options.find((o) => o !== it.answer)}"]`).click(); assert.deepEqual(sinLang(), []);
  assert.ok(!/null|undefined|[{}]/.test(raiz.textContent));
});

test('«Mi progreso» incluye Moldes: «sin datos» al principio y tiempos reales después de practicar', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#progreso-btn'); await espera(40);
  assert.ok(q(raiz, '#moldes-progreso')); assert.ok(/sin datos aún · 0 de 160/.test(q(raiz, '[data-modo-moldes="donde"]').textContent));
  clic(raiz, '#inicio'); await abrir(raiz, '#caso-dos-vias'); clic(raiz, '#a-practicar-moldes'); await jugarRuta(raiz);
  clic(raiz, '#inicio'); clic(raiz, '#progreso-btn'); await espera(40);
  assert.ok(!/sin datos aún/.test(q(raiz, '[data-modo-moldes="donde"]').textContent)); assert.ok(/sin datos aún/.test(q(raiz, '[data-modo-moldes="conectores"]').textContent));
});
