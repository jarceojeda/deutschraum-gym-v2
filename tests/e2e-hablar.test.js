// T8 · e2e en jsdom con la API de voz SIMULADA: botón «Hablar» en Piezas, Moldes y Pasado → lección → serie con voz (oír, oír despacio, tres autoevaluaciones)
// → «no me salió» al mazo con tema «Hablar» → modo en silencio → sin voz alemana / sin soporte / voz que falla → progreso sin «dominado» → copia de seguridad → sin contenido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarMoldes, cargarPasado, cargarHablar } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { crearVoz, VELOCIDAD } from '../src/hablar/voz.js';
import { frase, TAM_SERIE } from '../src/hablar/ruta.js';
import { exportar } from '../src/storage/backup.js';
import { leerDoc } from './helpers.js';
import { crearSintesis } from './voz-simulada.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), moldes = await cargarMoldes({ cargar: leer }), pasado = await cargarPasado({ cargar: leer }), hablar = await cargarHablar({ cargar: leer });
const todos = new Map([...datos.ejercicios, ...moldes.donde, ...moldes.conectores, ...moldes.pasado, ...pasado.ejercicios].map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)], clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };

async function arrancar({ voces, synthOpts = {}, sinSoporte = false, idb = new IDBFactory(), cargarM = moldes } = {}) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  let usos = 0; Object.defineProperty(win, 'localStorage', { get() { usos++; return {}; } });
  const sim = crearSintesis({ ...(voces ? { voces } : {}), ...synthOpts });
  const voz = sinSoporte ? crearVoz({}) : crearVoz({ synth: sim.synth, Utterance: sim.Utterance, espera: 20, tope: 200 });
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla: 4, voz, cargarHablar: async () => hablar, cargarMoldes: async () => { if (!cargarM) throw new Error('sin red'); return cargarM; }, cargarPasado: async () => pasado });
  return { raiz, almacen, app, win, idb, sim, voz, usos: () => usos };
}
const abrir = async (raiz, id) => { clic(raiz, id); await espera(); };
/** Cruza la lección (si sale) y llega a la pantalla de elegir. */
async function aListo(raiz, id) { await abrir(raiz, id); if (raiz.dataset.pantalla === 'hablar-leccion') clic(raiz, '#a-practicar-hablar'); assert.equal(raiz.dataset.pantalla, 'hablar-listo'); }
/** Juega la serie: `nivel(n, item)` devuelve 'solo' | 'esfuerzo' | 'no' | 'repeti'. */
async function jugar(raiz, nivel = () => 'solo', tope = 40) {
  const vistos = []; let n = 0;
  while (raiz.dataset.pantalla === 'hablar-practica' && n++ < tope) {
    const it = todos.get(raiz.dataset.item); vistos.push(it);
    const v = nivel(vistos.length, it); clic(raiz, `#nivel-${v}`);
    if (v === 'no') clic(raiz, '#siguiente');
    await espera(2);
  }
  return vistos;
}

test('las tres tarjetas de inicio tienen «Hablar» y no nace una tarjeta nueva (el inicio se reordena en T8c)', async () => {
  const { raiz } = await arrancar();
  for (const id of ['#hablar-piezas', '#hablar-moldes', '#hablar-pasado']) assert.ok(q(raiz, id), id);
  assert.ok(!q(raiz, '.tarjeta.tema.hablar') && !q(raiz, '#t-hablar'), 'sin tarjeta propia');
  for (const [id, t] of [['hablar-piezas', 'piezas'], ['hablar-moldes', 'moldes'], ['hablar-pasado', 'pasado']]) assert.ok(q(raiz, `.tarjeta.tema.${t} #${id}`), `${id} dentro de la tarjeta ${t}`);
});

test('Piezas: lección la 1.ª vez → serie de 8 con voz; «Oír» dice la frase COMPLETA en alemán, normal y despacio; ninguna pregunta lleva tiempo', async () => {
  const { raiz, almacen, sim, app, usos } = await arrancar();
  await abrir(raiz, '#hablar-piezas'); assert.equal(raiz.dataset.pantalla, 'hablar-leccion');
  assert.ok(q(raiz, '.leccion [lang="de"]')); assert.ok(!/Satzklammer|MEMORY|trigger|GA-\d/.test(raiz.textContent));
  clic(raiz, '#a-practicar-hablar'); assert.equal(raiz.dataset.pantalla, 'hablar-listo');
  assert.ok(q(raiz, '#hablar-silencio') && q(raiz, '#hablar-empezar') && !q(raiz, '#voz-aviso'), 'con voz alemana no hay aviso');
  clic(raiz, '#hablar-empezar'); assert.equal(raiz.dataset.pantalla, 'hablar-practica');
  assert.match(q(raiz, '#avance').textContent, new RegExp(`Hablar · 1 / ${TAM_SERIE}`));
  const it = todos.get(raiz.dataset.item), f = q(raiz, '#hablar-frase');
  assert.equal(f.getAttribute('lang'), 'de'); assert.equal(f.textContent, frase(it)); assert.ok(!f.textContent.includes('___'));
  assert.equal(q(raiz, '.traduccion').getAttribute('lang'), 'es'); assert.equal(q(raiz, '.traduccion').textContent, it.translation);
  clic(raiz, '#oir'); await espera(5); clic(raiz, '#oir-lenta'); await espera(5);
  assert.deepEqual(sim.synth.dichas.map((d) => [d.texto, d.lang, d.rate]), [[frase(it), 'de-DE', VELOCIDAD.normal], [frase(it), 'de-DE', VELOCIDAD.lenta]]);
  const vistos = await jugar(raiz, () => 'solo'); assert.equal(vistos.length, TAM_SERIE); assert.equal(raiz.dataset.pantalla, 'hablar-resumen');
  assert.match(q(raiz, '#resultado').textContent, /8 solas, 0 con esfuerzo, 0 que no te salieron/); assert.ok(!/null/.test(raiz.textContent));
  await espera(100);
  const motor = JSON.parse(await almacen.get('motor:dg.hablar-piezas'));
  assert.equal(motor.stats.answered, 8, 'alimenta el motor existente');
  assert.ok(Object.values(motor.items).every((x) => !x.lt && !(x.fd && x.fd.length)), 'sin tiempos y sin días rápidos: nunca «dominado» (P11)');
  assert.ok(app.hablar.listo);
  assert.equal((await almacen.get('hablar:registro'))[vistos[0].id].veces, 1);
  assert.equal(usos(), 0, 'nada usa localStorage');
  clic(raiz, '#inicio'); clic(raiz, '#hablar-piezas'); await espera(); assert.equal(raiz.dataset.pantalla, 'hablar-listo', 'la lección ya vista no vuelve a interponerse');
});

test('tres autoevaluaciones con símbolo + palabra; «no me salió» muestra la frase, va al mazo con tema «Hablar» y vuelve a salir; «con esfuerzo» cuenta pero no es «solo»', async () => {
  const { raiz, app, almacen } = await arrancar();
  await aListo(raiz, '#hablar-piezas'); clic(raiz, '#hablar-empezar');
  const textos = qa(raiz, '.autoeval button').map((b) => b.textContent.trim());
  assert.deepEqual(textos, ['✓ Me salió solo', '≈ Con esfuerzo', '✗ No me salió'], 'el color nunca es la única señal');
  assert.ok(qa(raiz, '.autoeval button').every((b) => b.classList.contains('opcion')));
  const primera = todos.get(raiz.dataset.item); clic(raiz, '#nivel-no');
  assert.ok(q(raiz, '.panel.fallo')); assert.match(q(raiz, '.panel').textContent, /mazo/); assert.ok(q(raiz, '#siguiente') && !q(raiz, '#nivel-solo'), 'Siguiente pulsable');
  assert.match(q(raiz, '.panel').textContent, new RegExp(frase(primera).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  await espera(40);
  assert.equal(app.mazo.tarjeta(primera.id).origen.tema, 'hablar'); assert.equal(app.mazo.tarjeta(primera.id).origen.fallos, 1);
  clic(raiz, '#siguiente'); clic(raiz, '#nivel-esfuerzo');
  const vistos = await jugar(raiz, () => 'solo');
  assert.ok(vistos.some((x) => x.id === primera.id), 'la que no salió vuelve a salir en la misma serie');
  assert.match(q(raiz, '#resultado').textContent, /\d+ solas, 1 con esfuerzo, 1 que no te salieron/);
  assert.ok(qa(raiz, '.ejemplos li').some((l) => l.textContent.includes(frase(primera))), 'Para repasar');
  const reg = await almacen.get('hablar:registro'); assert.equal(reg[primera.id].no, 1); assert.equal(Object.values(reg).reduce((s, r) => s + r.esf, 0), 1);
  clic(raiz, '#ir-mazo'); await espera(); assert.ok(q(raiz, `[data-tarjeta="${primera.id}"]`)); assert.match(q(raiz, `[data-tarjeta="${primera.id}"]`).textContent, /Hablar/);
});

test('modo en silencio: oyes (Oír sigue), «la repetí» no deja nada en el motor y «no me salió» sí', async () => {
  const { raiz, almacen, sim } = await arrancar();
  await aListo(raiz, '#hablar-piezas'); clic(raiz, '#hablar-silencio');
  assert.match(q(raiz, '#avance').textContent, /en silencio/); assert.deepEqual(qa(raiz, '.autoeval button').map((b) => b.id), ['nivel-repeti', 'nivel-no']);
  clic(raiz, '#oir'); await espera(5); assert.equal(sim.synth.dichas.length, 1);
  const ids = []; ids.push(raiz.dataset.item); clic(raiz, '#nivel-repeti'); ids.push(raiz.dataset.item); clic(raiz, '#nivel-no'); clic(raiz, '#siguiente');
  await jugar(raiz, () => 'repeti'); assert.equal(raiz.dataset.pantalla, 'hablar-resumen');
  assert.match(q(raiz, '#resultado').textContent, /7 repetidas, 1 que no te salieron/); await espera(60);
  const motor = JSON.parse(await almacen.get('motor:dg.hablar-piezas')); assert.equal(motor.stats.answered, 1, 'sólo el «no me salió» llega al motor');
  const reg = await almacen.get('hablar:registro'); assert.deepEqual(Object.keys(reg), [ids[1]], 'lo repetido en la mente no se anota como práctica hablada');
  assert.equal(reg[ids[1]].no, 1);
});

test('Moldes y Pasado: usan las mismas frases (sin contenido propio) y se juega una serie completa en cada uno', async () => {
  for (const [id, fuente] of [['#hablar-moldes', new Set([...moldes.donde, ...moldes.conectores].map((e) => e.id))], ['#hablar-pasado', new Set([...moldes.pasado, ...pasado.ejercicios].map((e) => e.id))]]) {
    const { raiz } = await arrancar(); await aListo(raiz, id); clic(raiz, '#hablar-empezar');
    const vistos = await jugar(raiz, () => 'solo'); assert.equal(vistos.length, TAM_SERIE, id);
    assert.ok(vistos.every((x) => fuente.has(x.id)), id + ': frases del contenido existente');
    assert.equal(raiz.dataset.pantalla, 'hablar-resumen');
  }
});

test('sin voz alemana: aviso claro, «Oír» desactivado, y la serie se puede hacer igual (decir la frase y marcar)', async () => {
  const { raiz, sim } = await arrancar({ voces: [{ name: 'English', lang: 'en-US', localService: true }] });
  await aListo(raiz, '#hablar-piezas'); assert.match(q(raiz, '#voz-aviso').textContent, /voz en alemán/); clic(raiz, '#hablar-empezar');
  assert.ok(q(raiz, '#oir').disabled && q(raiz, '#oir-lenta').disabled); assert.ok(q(raiz, '#voz-aviso'), 'el aviso sigue visible al practicar');
  clic(raiz, '#oir'); assert.equal(sim.synth.dichas.length, 0);
  const vistos = await jugar(raiz, () => 'esfuerzo'); assert.equal(vistos.length, TAM_SERIE); assert.equal(raiz.dataset.pantalla, 'hablar-resumen');
});

test('sin soporte de voz en el navegador: avisa y todo lo demás sigue funcionando', async () => {
  const { raiz } = await arrancar({ sinSoporte: true });
  await aListo(raiz, '#hablar-piezas'); assert.match(q(raiz, '#voz-aviso').textContent, /no puede reproducir voz/); clic(raiz, '#hablar-silencio');
  assert.ok(q(raiz, '#oir').disabled); await jugar(raiz, () => 'repeti'); assert.equal(raiz.dataset.pantalla, 'hablar-resumen');
});

test('la voz falla en pleno uso (p. ej. voz de red SIN RED): mensaje claro y la serie sigue', async () => {
  const { raiz } = await arrancar({ synthOpts: { error: 'network' } });
  await aListo(raiz, '#hablar-piezas'); clic(raiz, '#hablar-empezar'); clic(raiz, '#oir'); await espera(20);
  assert.match(q(raiz, '#voz-estado').textContent, /La app no pudo reproducir la voz/); assert.ok(!q(raiz, '#oir').disabled, 'se puede reintentar');
  await jugar(raiz, () => 'solo'); assert.equal(raiz.dataset.pantalla, 'hablar-resumen');
});

test('salir a mitad corta la voz y no deja una sesión abierta; «Mi progreso» muestra Hablar sin «dominado»; la copia de seguridad lo incluye y se restaura', async () => {
  const idb = new IDBFactory(); const { raiz, almacen, sim } = await arrancar({ idb });
  await aListo(raiz, '#hablar-piezas'); clic(raiz, '#hablar-empezar'); clic(raiz, '#nivel-solo'); clic(raiz, '#oir'); clic(raiz, '#nivel-solo');
  const c0 = sim.synth.cancelaciones; clic(raiz, '.practica-cab button'); assert.equal(raiz.dataset.pantalla, 'inicio'); assert.ok(sim.synth.cancelaciones > c0, 'se corta la voz');
  await espera(60); clic(raiz, '#progreso-btn'); await espera(80);
  const sec = q(raiz, '#hablar-progreso'); assert.ok(sec); assert.match(sec.textContent, /Te salió solo/);
  assert.match(q(sec, '[data-hablar="solo"] dd').textContent, /2 veces, en 1 día distinto/); assert.ok(!/dominad[oa]s?\b(?! nada)/i.test(sec.textContent.replace('no marca nada como dominado', '')));
  const copia = await exportar(almacen); assert.ok(copia.includes('hablar:registro') && copia.includes('motor:dg.hablar-piezas'));
  const { raiz: r2 } = await arrancar({ idb }); clic(r2, '#progreso-btn'); await espera(80);
  assert.match(q(r2, '#hablar-progreso [data-hablar="solo"] dd').textContent, /2 veces/, 'sobrevive a reabrir');
});

test('sin contenido descargado (SIN RED y sin caché): mensaje claro en la tarjeta, nada se rompe', async () => {
  const { raiz } = await arrancar({ cargarM: null }); clic(raiz, '#hablar-moldes'); await espera();
  assert.equal(raiz.dataset.pantalla, 'inicio'); assert.match(q(raiz, '#hablar-estado-moldes').textContent, /No pude cargar/);
  await aListo(raiz, '#hablar-piezas');   // Piezas ya está cargada: sigue disponible
});
