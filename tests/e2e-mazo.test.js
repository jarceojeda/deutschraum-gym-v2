// T6 · e2e en jsdom del mazo personal: lo que fallas (Piezas y Género) entra solo, se repasa, lleva TU frase y viaja en la copia de seguridad.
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
const piezas = new Map(datos.ejercicios.map((e) => [e.id, e])), gen = new Map(genero.ejercicios.map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)], clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
async function arrancar({ idb = new IDBFactory() } = {}) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app'), descargas = [], recargas = [];
  const app = await montarPiezas({ raiz, datos, almacen, semilla: 3, cargarGenero: async () => genero, descargar: (n, x) => descargas.push({ n, x }), recargar: () => recargas.push(1) });
  return { raiz, almacen, app, win, idb, descargas, recargas };
}
/** Falla UNA pregunta de Piezas y UNA de Género por la pantalla (como lo haría Jorge). */
async function conDosTarjetas() {
  const c = await arrancar();
  clic(c.raiz, '#practicar'); clic(c.raiz, '#a-practicar');
  const p = piezas.get(c.raiz.dataset.item); q(c.raiz, `[data-opcion="${p.options.find((o) => o !== p.answer)}"]`).click();
  c.app.inicio();
  clic(c.raiz, '#genero-sustantivos'); await espera(); clic(c.raiz, '#a-practicar-genero');
  const g = gen.get(c.raiz.dataset.item); q(c.raiz, `[data-opcion="${g.options.find((o) => o !== g.answer)}"]`).click();
  c.app.inicio(); await c.app.mazo.vaciar();
  return { ...c, p, g };
}
test('lo que fallas en Piezas y en Género entra al mazo solo, sin duplicados, con su origen; el inicio lo cuenta', async () => {
  const { raiz, app, p, g } = await conDosTarjetas();
  assert.equal(app.mazo.resumen().total, 2); assert.equal(app.mazo.tarjeta(p.id).origen.tema, 'piezas'); assert.equal(app.mazo.tarjeta(g.id).origen.tema, 'genero');
  assert.match(q(raiz, '#mazo-estado').textContent, /2 tarjetas, 2 para repasar ahora/);
  clic(raiz, '#abrir-mazo'); assert.equal(raiz.dataset.pantalla, 'mazo');
  assert.match(q(raiz, '#mazo-repasar').textContent, /2 para repasar ahora/);
  assert.equal(qa(raiz, '#lista-mazo li').length, 2); assert.ok(q(raiz, `[data-tarjeta="${g.id}"] [lang="de"]`));
  assert.match(q(raiz, '#mazo-dominadas').textContent, /Dominadas: 0 de 2/);
});

test('mazo vacío: explica qué pasa y no ofrece repasar', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#abrir-mazo'); assert.match(q(raiz, '#mazo-vacio').textContent, /Tu mazo está vacío/); assert.equal(q(raiz, '#repasar-mazo'), null);
});

test('repaso: la tarjeta fallada vuelve, el diagnóstico de Género se ve, escribes tu frase y se guarda; «Siguiente» siempre en la barra', async () => {
  const { raiz, app, almacen, g, p } = await conDosTarjetas();
  clic(raiz, '#abrir-mazo'); clic(raiz, '#repasar-mazo'); await espera();
  assert.equal(raiz.dataset.pantalla, 'mazo-practica'); assert.match(q(raiz, '#avance').textContent, /Mi mazo · 1 \/ 2/);
  let n = 0; const vistas = new Set(), diagnosticos = { genero: 0, otra: 0 };
  while (raiz.dataset.pantalla === 'mazo-practica' && n++ < 20) {
    const id = raiz.dataset.item, it = id === g.id ? g : p, esGenero = id === g.id, primera = !vistas.has(id); vistas.add(id);
    if (esGenero) assert.deepEqual(qa(raiz, '.opciones button').map((b) => b.dataset.opcion), ['der', 'die', 'das'], 'Género: siempre der, die, das');
    if (primera) {                                                   // la primera vez que sale cada tarjeta, mal
      q(raiz, `[data-opcion="${it.options.find((o) => o !== it.answer)}"]`).click();
      assert.ok(q(raiz, '.panel.fallo')); assert.ok(q(raiz, '#barra #siguiente'));
      if (esGenero) { diagnosticos.genero++; assert.ok(q(raiz, '.rutina li.decisivo')); assert.ok(qa(raiz, '.feedback p').length <= 3); } else { diagnosticos.otra++; assert.match(q(raiz, '.panel').textContent, /Correcto:/); }
    } else q(raiz, `[data-opcion="${it.answer}"]`).click();
    const area = q(raiz, '#nota-texto'); assert.ok(area, 'el editor de la frase aparece tras responder');
    if (id === g.id && n > 1 || n === 2) { area.value = `Mi frase ${n}`; clic(raiz, '#guardar-nota'); await espera(); assert.match(q(raiz, '#nota-estado').textContent, /Guardada/); }
    clic(raiz, '#siguiente');
  }
  assert.deepEqual(diagnosticos, { genero: 1, otra: 1 }, 'cada tarjeta se falló una vez y se vio su feedback');
  assert.equal(raiz.dataset.pantalla, 'mazo-resumen'); assert.match(q(raiz, '#resultado').textContent, /de \d+ a la primera/);
  assert.match(q(raiz, '#mazo-dominadas').textContent, /Dominadas: 0 de 2/, 'un solo día no basta');
  await espera(200); const notas = await almacen.get('mazo:notas'); assert.ok(Object.keys(notas).length >= 1, 'la frase está en IndexedDB');
  assert.ok(Object.values(notas).every((t) => /^Mi frase \d$/.test(t)));
  clic(raiz, '#ver-mazo'); assert.match(q(raiz, '#lista-mazo').textContent, /Tu frase: Mi frase/);
  assert.equal(app.mazo.motor().state().stats.answered >= 2, true);
});

test('tarjeta: escribir tu frase (NFC, máx. 280), verla en la lista y quitar la tarjeta con confirmación', async () => {
  const { raiz, app, g } = await conDosTarjetas();
  clic(raiz, '#abrir-mazo'); clic(raiz, `[data-abrir="${g.id}"]`); assert.equal(raiz.dataset.pantalla, 'mazo-tarjeta');
  const area = q(raiz, '#nota-texto'); assert.equal(area.getAttribute('maxlength'), '280'); assert.ok(q(raiz, 'label[for="nota-texto"]'));
  area.value = 'Die Zeitung liegt auf dem Tisch'.normalize('NFD'); clic(raiz, '#guardar-nota'); await espera();
  assert.equal(app.mazo.nota(g.id), 'Die Zeitung liegt auf dem Tisch'.normalize('NFC'));
  clic(raiz, '#volver-mazo'); assert.match(q(raiz, `[data-tarjeta="${g.id}"]`).textContent, /Tu frase: Die Zeitung/);
  clic(raiz, `[data-abrir="${g.id}"]`); clic(raiz, '#quitar'); assert.match(raiz.textContent, /Se borran la tarjeta, tu frase y su progreso/);
  clic(raiz, '#cancelar-quitar'); assert.ok(q(raiz, '#quitar')); assert.equal(app.mazo.resumen().total, 2);
  clic(raiz, '#quitar'); clic(raiz, '#confirmar-quitar'); await espera();
  assert.equal(raiz.dataset.pantalla, 'mazo'); assert.equal(app.mazo.resumen().total, 1); assert.equal(app.mazo.nota(g.id), '');
});

test('copia de seguridad por la pantalla «Mi progreso»: guardar → teléfono nuevo → restaurar → el mazo, tu frase y su progreso vuelven', async () => {
  const c = await conDosTarjetas();
  c.app.inicio(); clic(c.raiz, '#abrir-mazo'); clic(c.raiz, `[data-abrir="${c.g.id}"]`);
  q(c.raiz, '#nota-texto').value = 'mi depa en Leipzig'; clic(c.raiz, '#guardar-nota'); await espera();
  c.app.inicio(); clic(c.raiz, '#abrir-mazo'); clic(c.raiz, '#repasar-mazo'); await espera();
  const it = c.app.mazo.tarjeta(c.raiz.dataset.item).item; q(c.raiz, `[data-opcion="${it.answer}"]`).click(); clic(c.raiz, '#siguiente');
  c.app.inicio(); clic(c.raiz, '#progreso-btn'); await espera();
  assert.match(q(c.raiz, '#mazo-progreso').textContent, /2 · \d para repasar ahora/);
  clic(c.raiz, '#guardar-copia'); await espera(80);
  assert.equal(c.descargas.length, 1);
  const copia = JSON.parse(c.descargas[0].x);
  assert.equal(copia.datos['mazo:items'].length, 2); assert.equal(copia.datos['mazo:notas'][c.g.id], 'mi depa en Leipzig'); assert.ok(copia.datos['motor:dg.mazo']);
  assert.equal(JSON.parse(copia.datos['motor:dg.mazo']).items[it.id].a, 1, 'incluye la última respuesta');

  const nuevo = await arrancar();
  clic(nuevo.raiz, '#progreso-btn'); await espera();
  const archivo = new nuevo.win.File([c.descargas[0].x], 'copia.json', { type: 'application/json' });
  const inp = q(nuevo.raiz, '#archivo-copia'); Object.defineProperty(inp, 'files', { value: [archivo], configurable: true }); inp.dispatchEvent(new nuevo.win.Event('change')); await espera(60);
  clic(nuevo.raiz, '#confirmar-restaurar'); await espera(80); assert.equal(nuevo.recargas.length, 1);
  const reabierto = await arrancar({ idb: nuevo.idb });
  assert.match(q(reabierto.raiz, '#mazo-estado').textContent, /2 tarjetas/);
  assert.equal(reabierto.app.mazo.nota(c.g.id), 'mi depa en Leipzig');
  assert.equal(reabierto.app.mazo.motor().state().items[it.id].a, 1);
  assert.equal(reabierto.app.mazo.tarjeta(c.p.id).origen.tema, 'piezas');
});

test('fallar de nuevo una tarjeta que ya está en el mazo no la duplica (sólo suma un fallo)', async () => {
  const c = await conDosTarjetas();
  clic(c.raiz, '#genero-sustantivos'); await espera();
  const it = c.app.mazo.tarjeta(c.g.id).item; await c.app.mazo.agregar(it, 'genero');
  assert.equal(c.app.mazo.resumen().total, 2); assert.equal(c.app.mazo.tarjeta(c.g.id).origen.fallos, 2);
});
