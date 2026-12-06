// T7 · e2e en jsdom de Pasado: lección → serie (con un fallo y su diagnóstico) → resumen → conjugar un verbo completo con su ficha
// → Sprint de 20 sin reintentos → mazo → «Mi progreso» → copia de seguridad → moldes de pasado → sin contenido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarPasado, cargarMoldes } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { textoFeedback } from '../src/pasado/diagnostico.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), pasado = await cargarPasado({ cargar: leer }), moldes = await cargarMoldes({ cargar: leer });
const porId = new Map([...pasado.ejercicios, ...pasado.conjugar].map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)], clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
async function arrancar({ cargar = pasado, idb = new IDBFactory() } = {}) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app'), descargas = [], recargas = [];
  const app = await montarPiezas({ raiz, datos, almacen, semilla: 3, cargarPasado: async () => { if (!cargar) throw new Error('sin red'); return cargar; }, cargarMoldes: async () => moldes, descargar: (n, x) => descargas.push({ n, x }), recargar: () => recargas.push(1) });
  return { raiz, almacen, app, win, idb, descargas, recargas };
}
/** Contesta hasta salir de la práctica. `fallar(n, item)` decide si la respuesta n-ésima es mala. */
async function terminar(raiz, fallar = () => false, tope = 80) {
  let n = 0; const vistas = [];
  while (raiz.dataset.pantalla === 'pasado-practica' && n++ < tope) {
    if (!q(raiz, '.opciones button')) { await espera(30); n--; continue; }   // el resumen del Sprint espera al historial en IndexedDB
    const it = porId.get(raiz.dataset.item); vistas.push(it);
    const mala = fallar(n, it); q(raiz, `[data-opcion="${mala ? it.options.find((o) => o !== it.answer) : it.answer}"]`).click();
    clic(raiz, '#siguiente');
  }
  return vistas;
}

test('inicio: tarjeta «Pasado» con sus botones; la 1.ª vez pasa por la lección (lang="de", sin jerga) y la serie son 10', async () => {
  const { raiz, almacen, app } = await arrancar();
  assert.ok(q(raiz, '.tarjeta.tema.pasado'));
  for (const id of ['#pasado-practicar', '#pasado-conjugar', '#moldes-pasado', '#sprint-pasado', '#pasado-leccion-btn']) assert.ok(q(raiz, id), id);
  clic(raiz, '#pasado-practicar'); await espera(); assert.equal(raiz.dataset.pantalla, 'pasado-leccion');
  assert.ok(q(raiz, '.leccion [lang="de"]')); assert.ok(!/Satzklammer|MEMORY|trigger|GA-\d|Präteritum regular/.test(raiz.textContent));
  assert.match(raiz.textContent, /Perfekt/); assert.match(raiz.textContent, /gerundio|-ando|estoy/i, 'la lección explica que no hay gerundio');
  clic(raiz, '#a-practicar-pasado'); assert.equal(raiz.dataset.pantalla, 'pasado-practica');
  assert.match(q(raiz, '#avance').textContent, /Pasado · 1 \/ 10/); assert.equal(q(raiz, '.frase').getAttribute('lang'), 'de');
  const vistas = await terminar(raiz); assert.equal(vistas.length, 10); assert.equal(raiz.dataset.pantalla, 'pasado-resumen');
  assert.match(q(raiz, '#resultado').textContent, /10 de 10 a la primera/);
  await espera(300);
  assert.ok(JSON.parse(await almacen.get('motor:dg.pasado')).stats.answered >= 10);
  app.inicio(); clic(raiz, '#pasado-practicar'); await espera(); assert.equal(raiz.dataset.pantalla, 'pasado-practica', 'la lección ya vista no vuelve a interponerse');
  assert.ok(!/null/.test(raiz.textContent));
});

test('un fallo muestra el diagnóstico exacto (≤ 3 líneas, sin huecos) con la rutina marcada, vuelve a salir y queda en el mazo', async () => {
  const { raiz, app, almacen } = await arrancar();
  clic(raiz, '#pasado-practicar'); await espera(); clic(raiz, '#a-practicar-pasado');
  const it = porId.get(raiz.dataset.item), mala = it.options.find((o) => o !== it.answer);
  q(raiz, `[data-opcion="${mala}"]`).click();
  const mostrado = qa(raiz, '.feedback p').map((p) => p.textContent), decision = pasado.decision.find((d) => d.id === `dec-${it.meta.rutina}`);
  assert.deepEqual(mostrado, textoFeedback(it, mala, { feedback: pasado.feedback, decision }).split('\n'));
  assert.ok(mostrado.length <= 3 && !/[{}_]{2,}|\{/.test(mostrado.join('')));
  assert.ok(q(raiz, '.rutina li.decisivo')); assert.equal(qa(raiz, '.rutina li').length, decision.pasos.length);
  assert.ok(q(raiz, '#barra #siguiente'), '«Siguiente» sigue abajo'); assert.ok(!q(raiz, '#barra .opcion'));
  await app.mazo.vaciar(); assert.equal(app.mazo.resumen().total, 1); assert.equal(app.mazo.tarjeta(it.id).origen.tema, 'pasado');
  clic(raiz, '#siguiente'); const vistas = await terminar(raiz);
  assert.ok(vistas.some((v) => v.id === it.id), 'el hueco fallado volvió a salir en la misma serie');
  assert.match(raiz.textContent, /ya están en tu mazo personal/);
  await espera(100); assert.ok((await almacen.get('mazo:items')).some((x) => x.id === it.id));
  clic(raiz, '#ir-mazo'); assert.equal(raiz.dataset.pantalla, 'mazo'); assert.ok(q(raiz, `[data-tarjeta="${it.id}"]`));
});

test('todas las respuestas equivocadas de una serie dan feedback ≤ 3 líneas sin huecos sin cortar la práctica', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#pasado-practicar'); await espera(); clic(raiz, '#a-practicar-pasado');
  let n = 0;
  while (raiz.dataset.pantalla === 'pasado-practica' && n++ < 30) {
    const it = porId.get(raiz.dataset.item), malas = it.options.filter((o) => o !== it.answer);
    if (n === 1) for (const m of malas.slice(0, 1)) q(raiz, `[data-opcion="${m}"]`).click();
    else q(raiz, `[data-opcion="${it.answer}"]`).click();
    const fb = qa(raiz, '.feedback p'); assert.ok(fb.length <= 3);
    clic(raiz, '#siguiente');
  }
  assert.equal(raiz.dataset.pantalla, 'pasado-resumen');
});

test('conjugar un verbo completo: lección, verbo sugerido, 12 toques, la ficha con presente y pasado de las 6 personas', async () => {
  const { raiz, almacen } = await arrancar();
  clic(raiz, '#pasado-conjugar'); await espera(); assert.equal(raiz.dataset.pantalla, 'pasado-leccion'); clic(raiz, '#a-practicar-pasado');
  assert.equal(raiz.dataset.pantalla, 'pasado-verbos'); assert.ok(qa(raiz, '[data-verbo]').length >= 55, 'verbos elegibles: ' + qa(raiz, '[data-verbo]').length + ' ' + raiz.textContent.slice(0, 200));
  clic(raiz, '[data-verbo="fahren"]'); assert.equal(raiz.dataset.pantalla, 'pasado-practica');
  assert.match(q(raiz, '#avance').textContent, /fahren · 1 \/ 12/);
  const vistas = await terminar(raiz); assert.equal(vistas.length, 12);
  assert.ok(vistas.every((v) => v.meta.lema === 'fahren'));
  assert.equal(new Set(vistas.map((v) => v.meta.clase)).size, 2, 'presente y Perfekt');
  assert.equal(raiz.dataset.pantalla, 'pasado-resumen');
  const ficha = q(raiz, '#ficha-verbo'); assert.ok(ficha); assert.equal(qa(ficha, 'tbody tr').length, 6);
  assert.match(ficha.textContent, /fährst/); assert.match(ficha.textContent, /bist gefahren/); assert.ok(qa(ficha, '[lang="de"]').length >= 6);
  clic(raiz, '#otra'); assert.equal(raiz.dataset.pantalla, 'pasado-verbos');
  await espera(300); assert.ok(JSON.parse(await almacen.get('motor:dg.pasado-conjugar')).stats.answered >= 12);
});

test('Sprint de Pasado: 20 sin reintentos, resumen con racha e historial en IndexedDB; el segundo Sprint se compara con el primero', async () => {
  const { raiz, almacen } = await arrancar();
  clic(raiz, '#sprint-pasado'); await espera(); assert.equal(raiz.dataset.pantalla, 'pasado-leccion'); clic(raiz, '#a-practicar-pasado');
  assert.equal(raiz.dataset.pantalla, 'pasado-sprint-listo'); clic(raiz, '#empezar-sprint-pasado');
  const vistas = await terminar(raiz, (n) => n === 3);
  assert.equal(vistas.length, 20, 'sin reintentos: son exactamente 20'); assert.equal(raiz.dataset.pantalla, 'pasado-sprint-resumen');
  assert.match(q(raiz, '#sprint-aciertos').textContent, /19 de 20/); assert.match(q(raiz, '#sprint-racha').textContent, /\d+ seguidas/);
  assert.match(q(raiz, '#sprint-comparacion').textContent, /primer Sprint de Pasado/);
  await espera(100); const h = await almacen.get('sprint-pasado:historial'); assert.equal(h.length, 1);
  clic(raiz, '#otro-sprint-pasado'); clic(raiz, '#empezar-sprint-pasado'); await terminar(raiz);
  assert.doesNotMatch(q(raiz, '#sprint-comparacion').textContent, /primer Sprint/);
});

test('«Mi progreso» muestra Pasado con tiempos y dominadas sólo con evidencia de días distintos', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#progreso-btn'); await espera();
  assert.match(q(raiz, '[data-modo-pasado="frases"]').textContent, /sin datos aún · 0 de \d+ dominados/);
  clic(raiz, '#inicio'); clic(raiz, '#pasado-practicar'); await espera(); clic(raiz, '#a-practicar-pasado'); await terminar(raiz);
  clic(raiz, '#inicio'); clic(raiz, '#progreso-btn'); await espera();
  const t = q(raiz, '[data-modo-pasado="frases"]').textContent; assert.match(t, /\d,\d s de media/); assert.match(t, /0 de \d+ dominados/, 'un solo día: nada se declara dominado');
  assert.match(q(raiz, '#pasado-progreso').textContent, /3 días distintos/);
});

test('copia de seguridad: el progreso, la lección vista y el mazo de Pasado viajan y vuelven en un teléfono nuevo', async () => {
  const a = await arrancar();
  clic(a.raiz, '#pasado-practicar'); await espera(); clic(a.raiz, '#a-practicar-pasado'); await terminar(a.raiz, (n) => n === 2); await espera(300);
  clic(a.raiz, '#inicio'); clic(a.raiz, '#progreso-btn'); await espera(); clic(a.raiz, '#guardar-copia'); await espera(80);
  const copia = JSON.parse(a.descargas[0].x);
  assert.ok(copia.datos['motor:dg.pasado']); assert.ok(copia.datos['mazo:items'].length >= 1); assert.ok(copia.datos['pasado:leccion-vista:lec-pasado'], 'la lección vista viaja');
  const nuevo = await arrancar();
  clic(nuevo.raiz, '#progreso-btn'); await espera();
  const archivo = new nuevo.win.File([a.descargas[0].x], 'copia.json', { type: 'application/json' });
  const inp = q(nuevo.raiz, '#archivo-copia'); Object.defineProperty(inp, 'files', { value: [archivo], configurable: true }); inp.dispatchEvent(new nuevo.win.Event('change')); await espera(60);
  clic(nuevo.raiz, '#confirmar-restaurar'); await espera(80);
  const b = await arrancar({ idb: nuevo.idb });
  assert.ok(JSON.parse(await b.almacen.get('motor:dg.pasado')).stats.answered >= 10);
  clic(b.raiz, '#pasado-practicar'); await espera(); assert.equal(b.raiz.dataset.pantalla, 'pasado-practica', 'la lección vista también viajó');
});

test('moldes de pasado: lección, marco con «habe/bin … participio» y mezcla; los fallos entran al mazo con tema pasado', async () => {
  const { raiz, app } = await arrancar();
  clic(raiz, '#moldes-pasado'); await espera(); assert.equal(raiz.dataset.pantalla, 'moldes-leccion');
  assert.ok(q(raiz, '.leccion [lang="de"]')); clic(raiz, '#a-practicar-moldes'); await espera();
  assert.equal(raiz.dataset.pantalla, 'moldes-practica');
  const it = moldes.pasado.find((e) => e.id === raiz.dataset.item); assert.ok(it, 'el ejercicio es de moldes de pasado');
  q(raiz, `[data-opcion="${it.options.find((o) => o !== it.answer)}"]`).click();
  assert.ok(qa(raiz, '.feedback p').length <= 3 && qa(raiz, '.feedback p').length >= 1); assert.ok(q(raiz, '.rutina li.decisivo'));
  await app.mazo.vaciar(); assert.equal(app.mazo.tarjeta(it.id).origen.tema, 'moldes', 'los moldes de pasado entran al mazo como Moldes');
});

test('sin contenido descargado y sin red: avisa sin romper', async () => {
  const { raiz } = await arrancar({ cargar: null });
  clic(raiz, '#pasado-practicar'); await espera();
  assert.match(q(raiz, '#pasado-estado').textContent, /No pude cargar el pasado/);
  clic(raiz, '#progreso-btn'); await espera(); assert.match(q(raiz, '#pasado-progreso').textContent, /con conexión/);
});
