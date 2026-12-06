// T6 · e2e en jsdom de Género: lección → práctica por terminaciones (bloques + mezcla) → feedback diagnóstico → resumen → mazo → progreso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarGenero } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), genero = await cargarGenero({ cargar: leer });
const porId = new Map(genero.ejercicios.map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)], clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
async function arrancar({ cargar = genero, idb = new IDBFactory() } = {}) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla: 3, cargarGenero: async () => { if (!cargar) throw new Error('sin red'); return cargar; } });
  return { raiz, almacen, app, win, idb };
}
const opciones = (raiz) => qa(raiz, '.opciones button').map((b) => b.dataset.opcion);
/** Contesta hasta llegar al resumen. `fallar(n, item)` decide si la respuesta n-ésima es mala. */
async function terminar(raiz, fallar = () => false, tope = 80) {
  let n = 0; const vistas = [];
  while (raiz.dataset.pantalla === 'genero-practica' && n++ < tope) {
    const it = porId.get(raiz.dataset.item); vistas.push({ it, opciones: opciones(raiz), rotulo: q(raiz, '#genero-rotulo').textContent, avance: q(raiz, '#avance').textContent });
    const mala = fallar(n, it); q(raiz, `[data-opcion="${mala ? it.options.find((o) => o !== it.answer) : it.answer}"]`).click();
    clic(raiz, '#siguiente');
  }
  return vistas;
}

test('inicio: tarjetas de Género y del mazo; la 1.ª vez pasa por la lección (con lang="de") y por la lista de terminaciones', async () => {
  const { raiz } = await arrancar();
  assert.ok(q(raiz, '#tp-sustantivos #genero-terminaciones')); assert.ok(q(raiz, '#abrir-mazo'));
  assert.match(q(raiz, '#mazo-estado').textContent, /vacío/);
  clic(raiz, '#genero-terminaciones'); await espera(); assert.equal(raiz.dataset.pantalla, 'genero-leccion');
  assert.ok(q(raiz, '.leccion [lang="de"]')); assert.ok(!/Satzklammer|MEMORY|trigger|GA-\d/.test(raiz.textContent));
  clic(raiz, '#ver-lista'); assert.equal(raiz.dataset.pantalla, 'genero-lista');
  assert.equal(qa(raiz, 'li.terminacion').length, 14);
  const ung = q(raiz, '[data-terminacion="ung"]').textContent; assert.match(ung, /die/); assert.match(ung, /-ung/); assert.match(ung, /femenino/);
  assert.match(q(raiz, '[data-terminacion="chen"]').textContent, /Kuchen/, 'las excepciones se ven');
  assert.ok(qa(raiz, '#lista-terminaciones .chip .forma').length >= 14, 'cada artículo lleva su forma, no sólo el color');
});

test('práctica por terminaciones: bloques del MISMO molde y luego mezcla; los 3 botones (der, die, das) siempre en el mismo orden, con forma y palabra', async () => {
  const { raiz, almacen } = await arrancar();
  clic(raiz, '#genero-terminaciones'); await espera(); clic(raiz, '#a-practicar-genero');
  assert.equal(raiz.dataset.pantalla, 'genero-practica'); assert.match(q(raiz, '#avance').textContent, /Terminación 1 de \d · 1 \//);
  const vistas = await terminar(raiz);
  assert.equal(raiz.dataset.pantalla, 'genero-resumen');
  assert.ok(vistas.every((v) => v.opciones.join() === 'der,die,das'), 'siempre der, die, das en este orden');
  const bloques = vistas.filter((v) => /^Terminación/.test(v.avance)), mezcla = vistas.filter((v) => /mezcladas/.test(v.avance));
  assert.ok(bloques.length >= 10 && mezcla.length === 10, `${bloques.length} de bloques y ${mezcla.length} de mezcla`);
  // cada bloque: una sola terminación y 5 palabras
  const por = new Map(); for (const v of bloques) { const k = v.avance.match(/Terminación (\d)/)[1]; (por.get(k) || por.set(k, []).get(k)).push(v); }
  for (const [, vs] of por) { assert.equal(new Set(vs.map((v) => v.it.meta.terminacion)).size, 1); assert.equal(vs.length, 5); assert.ok(vs[0].rotulo.includes(`«${vs[0].it.meta.fin}»`)); }
  assert.ok(new Set(mezcla.map((v) => v.it.meta.terminacion)).size >= 2, 'la mezcla intercala terminaciones');
  assert.ok(new Set(mezcla.map((v) => v.it.answer)).size >= 2, 'y con distinto artículo');
  assert.match(q(raiz, '#resultado').textContent, /\d+ de \d+ a la primera/); assert.equal(q(raiz, '#ir-mazo'), null, 'sin fallos no hay mazo que ver');
  assert.equal(await almacen.get('genero:leccion-vista'), true);
  await espera(300); assert.ok(JSON.parse(await almacen.get('motor:dg.genero')).stats.answered >= 25);
});

test('botones: color + forma + palabra y lang="de"; el artículo correcto se anuncia con su género', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#genero-terminaciones'); await espera(); clic(raiz, '#a-practicar-genero');
  const bs = qa(raiz, '.opciones button');
  assert.deepEqual(bs.map((b) => b.className.match(/g-(m|f|n)/)[1]), ['m', 'f', 'n']);
  assert.deepEqual(bs.map((b) => b.querySelector('.forma').textContent), ['■', '●', '▲']);
  assert.deepEqual(bs.map((b) => b.querySelector('.art').textContent), ['der', 'die', 'das']);
  assert.ok(bs.every((b) => b.getAttribute('lang') === 'de' && /masculino|femenino|neutro/.test(b.getAttribute('aria-label'))));
  assert.equal(q(raiz, '.frase').getAttribute('lang'), 'de');
});

test('un fallo muestra el diagnóstico (≤ 3 líneas) con la rutina marcada, vuelve en la misma práctica y queda en el mazo', async () => {
  const { raiz, app, almacen } = await arrancar();
  clic(raiz, '#genero-terminaciones'); await espera(); clic(raiz, '#a-practicar-genero');
  const it = porId.get(raiz.dataset.item), mala = it.options.find((o) => o !== it.answer);
  q(raiz, `[data-opcion="${mala}"]`).click();
  const fb = qa(raiz, '.feedback p').map((p) => p.textContent);
  assert.ok(fb.length <= 3 && fb[0].includes(`«${mala}»`) && fb.join(' ').includes(`${it.answer} ${it.meta.sustantivo}`), fb.join(' | '));
  assert.ok(q(raiz, '.rutina li.decisivo')); assert.equal(qa(raiz, '.rutina li').length, 3);
  assert.ok(q(raiz, '.panel .chip .forma'), 'la forma correcta se ve con color + forma + palabra');
  assert.ok(q(raiz, '#barra #siguiente'), '«Siguiente» sigue en la barra de abajo');
  assert.ok(!q(raiz, '#barra .opcion'));
  await app.mazo.vaciar(); assert.equal(app.mazo.resumen().total, 1); assert.equal(app.mazo.tarjeta(it.id).origen.tema, 'genero');
  const vistas = (clic(raiz, '#siguiente'), await terminar(raiz));
  assert.ok(vistas.some((v) => v.it.id === it.id), 'la palabra fallada volvió a salir');
  assert.ok(q(raiz, '#ir-mazo'), 'tras un fallo, el resumen ofrece ir al mazo');
  assert.match(raiz.textContent, /ya están en tu mazo personal/);
  await espera(100); assert.ok((await almacen.get('mazo:items')).some((x) => x.id === it.id), 'el mazo está en IndexedDB');
  clic(raiz, '#ir-mazo'); assert.equal(raiz.dataset.pantalla, 'mazo'); assert.ok(q(raiz, `[data-tarjeta="${it.id}"]`));
});

test('sustantivos y excepciones: serie de 10; el feedback que se ve en pantalla es exactamente el diagnóstico del error elegido (≤ 3 líneas, sin huecos)', async () => {
  const { textoFeedback } = await import('../src/genero/diagnostico.js');
  const { raiz } = await arrancar();
  clic(raiz, '#genero-sustantivos'); await espera(); clic(raiz, '#a-practicar-genero');
  assert.match(q(raiz, '#avance').textContent, /Sustantivos · 1 \/ 10/);
  let n = 0; const vistos = [], tipos = new Set();
  while (raiz.dataset.pantalla === 'genero-practica' && n++ < 40) {
    const it = porId.get(raiz.dataset.item); vistos.push(it);
    if (n % 2 === 1) {                                           // se falla una de cada dos, con las dos opciones malas por turno
      const malas = it.options.filter((o) => o !== it.answer), mala = malas[(n >> 1) % 2];
      q(raiz, `[data-opcion="${mala}"]`).click();
      const mostrado = qa(raiz, '.feedback p').map((p) => p.textContent);
      assert.deepEqual(mostrado, textoFeedback(it, mala, genero).split('\n')); assert.ok(mostrado.length <= 3 && !/[{}]/.test(mostrado.join('')));
      tipos.add(it.meta.tipos[mala].t);
    } else q(raiz, `[data-opcion="${it.answer}"]`).click();
    clic(raiz, '#siguiente');
  }
  assert.equal(raiz.dataset.pantalla, 'genero-resumen'); assert.ok(vistos.length >= 10 && vistos.length <= 16);
  assert.ok(vistos.every((v) => v.meta.tipo !== 'terminacion'), 'esta ruta no incluye las palabras con terminación de la lista');
  assert.ok(tipos.size >= 1, [...tipos].join());
});

test('«Mi progreso» muestra Género (tiempos, dominadas sólo con evidencia) y el mazo', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#progreso-btn'); await espera();
  assert.match(q(raiz, '[data-modo-genero="terminaciones"]').textContent, /sin datos aún · 0 de \d+ dominadas/);
  assert.match(q(raiz, '#mazo-progreso').textContent, /vacío/);
  clic(raiz, '#inicio'); clic(raiz, '#genero-terminaciones'); await espera(); clic(raiz, '#a-practicar-genero'); await terminar(raiz);
  clic(raiz, '#inicio'); clic(raiz, '#progreso-btn'); await espera();
  const t = q(raiz, '[data-modo-genero="terminaciones"]').textContent;
  assert.match(t, /\d,\d s de media/); assert.match(t, /0 de \d+ dominadas/, 'un solo día: nada se declara dominado');
  assert.match(q(raiz, '#genero-progreso').textContent, /Sin esa evidencia no se marca/);
});

test('sin contenido descargado y sin red: avisa sin romper', async () => {
  const { raiz } = await arrancar({ cargar: null });
  clic(raiz, '#genero-terminaciones'); await espera();
  assert.match(q(raiz, '#genero-estado').textContent, /No pude cargar el género/);
  clic(raiz, '#progreso-btn'); await espera(); assert.match(q(raiz, '#genero-progreso').textContent, /con conexión/);
});

test('reabrir la app: el progreso de Género sobrevive y la lección ya vista lleva directo a practicar', async () => {
  const a = await arrancar();
  clic(a.raiz, '#genero-sustantivos'); await espera(); clic(a.raiz, '#a-practicar-genero'); await terminar(a.raiz); await espera(300);
  const b = await arrancar({ idb: a.idb });
  clic(b.raiz, '#genero-sustantivos'); await espera(); assert.equal(b.raiz.dataset.pantalla, 'genero-practica');
  assert.ok(b.app.genero.motorDe().state().stats.answered >= 10);
});
