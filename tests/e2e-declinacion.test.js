// T9 · e2e en jsdom de «Caso y adjetivos»: tarjeta → lección (1.ª vez) → serie de un solo bloque → fallo con diagnóstico y rutina → mazo → mezclado → Sprint → progreso → copia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones, cargarDeclinacion } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { textoFeedback } from '../src/declinacion/diagnostico.js';
import { INTENTOS_PARA_MEZCLAR } from '../src/declinacion/ruta.js';
import { leerDoc } from './helpers.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const datos = await cargarPreposiciones({ cargar: leer }), decl = await cargarDeclinacion({ cargar: leer });
const porId = new Map(decl.ejercicios.map((e) => [e.id, e]));
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const q = (r, s) => r.querySelector(s), qa = (r, s) => [...r.querySelectorAll(s)], clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
async function arrancar({ cargar = decl, idb = new IDBFactory(), ahora } = {}) {
  const win = new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
  const almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, semilla: 3, ...(ahora ? { ahora } : {}), cargarDeclinacion: async () => { if (!cargar) throw new Error('sin red'); return cargar; }, descargar: () => {}, recargar: () => {} });
  return { raiz, almacen, app, win, idb };
}
async function terminar(raiz, fallar = () => false, tope = 80) {
  let n = 0; const vistas = [];
  while (raiz.dataset.pantalla === 'declinacion-practica' && n++ < tope) {
    if (!q(raiz, '.opciones button')) { await espera(30); n--; continue; }
    const it = porId.get(raiz.dataset.item); vistas.push(it);
    q(raiz, `[data-opcion="${fallar(n, it) ? it.options.find((o) => o !== it.answer) : it.answer}"]`).click();
    clic(raiz, '#siguiente');
  }
  await espera(30); return vistas;
}

test('la tarjeta «Caso y adjetivos» está en el grupo «Preposiciones y casos», con pocos botones y sin jerga', async () => {
  const { raiz } = await arrancar(); const t = q(raiz, '.tarjeta.declinacion');
  assert.ok(t); assert.equal(t.closest('details.grupo').id, 'g-preps');
  for (const id of ['#decl-articulo', '#decl-adjetivo', '#decl-mezcla', '#sprint-declinacion', '#decl-leccion-articulo', '#decl-leccion-adjetivo']) assert.ok(q(t, id), id);
  assert.ok(qa(t, 'button').length <= 6); assert.ok(!/Satzklammer|MEMORY|trigger|GA-\d/.test(t.textContent));
  assert.ok(!qa(raiz, 'table').length, 'ninguna tabla para leer');
});
test('artículos: 1.ª vez lección; serie de 10 de UN solo caso (con chip de letra y nombre); resumen; después va directo', async () => {
  const { raiz, almacen } = await arrancar();
  clic(raiz, '#decl-articulo'); await espera(); assert.equal(raiz.dataset.pantalla, 'declinacion-leccion');
  assert.ok(q(raiz, '.leccion .contraste')); clic(raiz, '#a-practicar-declinacion'); assert.equal(raiz.dataset.pantalla, 'declinacion-practica');
  assert.equal(q(raiz, '.traduccion').textContent, porId.get(raiz.dataset.item).translation, 'la traducción se ve en la pantalla');
  assert.match(q(raiz, '#avance').textContent, /1 \/ 10/); assert.match(q(raiz, '#declinacion-rotulo').textContent, /Esta serie/);
  assert.match(q(raiz, '#declinacion-rotulo .chip.caso').textContent, /^[NAD]/, 'el caso lleva letra y nombre, no sólo color');
  const vistas = await terminar(raiz);
  assert.equal(vistas.length, 10); assert.ok(vistas.every((v) => v.meta.uso === 'articulo' && v.meta.bloque === vistas[0].meta.bloque));
  assert.equal(raiz.dataset.pantalla, 'declinacion-resumen'); assert.match(q(raiz, '#resultado').textContent, /10 de 10/);
  assert.equal(await almacen.get('declinacion:leccion-vista:lec-decl-articulo'), true);
  clic(raiz, '#inicio'); clic(raiz, '#decl-articulo'); await espera(); assert.equal(raiz.dataset.pantalla, 'declinacion-practica');
  const b1 = vistas[0].meta.bloque, v2 = await terminar(raiz); assert.notEqual(v2[0].meta.bloque, b1, 'la siguiente serie es de otro bloque (el menos practicado)');
});
test('adjetivos: su propia lección, bloques por grupo de terminación, fallo con diagnóstico ≤ 3 líneas y la rutina marca el paso', async () => {
  const { raiz, app } = await arrancar();
  clic(raiz, '#decl-adjetivo'); await espera(); assert.equal(raiz.dataset.pantalla, 'declinacion-leccion'); assert.match(raiz.textContent, /Adjetivos/); clic(raiz, '#a-practicar-declinacion');
  assert.equal(raiz.dataset.pantalla, 'declinacion-practica');
  const it = porId.get(raiz.dataset.item); assert.equal(it.meta.uso, 'adjetivo'); assert.match(q(raiz, '.frase').textContent, /___|…|alt|neu|klein|nett|gut|kalt|frisch|heiß|groß/);
  const mala = it.options.find((o) => o !== it.answer); q(raiz, `[data-opcion="${mala}"]`).click();
  const esperado = textoFeedback(it, mala, { feedback: decl.feedback, decision: decl.decision.find((d) => d.id === 'dec-decl-adjetivo') }).split('\n');
  const mostrado = qa(raiz, '.feedback p').map((p) => p.textContent); assert.deepEqual(mostrado, esperado); assert.ok(mostrado.length <= 3);
  assert.equal(qa(raiz, '.rutina li').length, 3); assert.equal(qa(raiz, '.rutina li.decisivo').length, 1); assert.match(q(raiz, '.rutina .marca').textContent, /la que decidía/);
  assert.ok(q(raiz, '.anatomia .chip.caso'), 'el caso del hueco con letra y nombre');
  assert.ok(q(raiz, '#barra #siguiente') && !q(raiz, '#barra .opcion'), '«Siguiente» abajo');
  await app.mazo.vaciar(); assert.equal(app.mazo.tarjeta(it.id).origen.tema, 'declinacion');
  clic(raiz, '#siguiente'); const vistas = await terminar(raiz);
  assert.ok(vistas.some((v) => v.id === it.id), 'el hueco fallado volvió a salir en la misma serie');
  assert.match(raiz.textContent, /ya están en tu mazo personal|Para repasar/);
});
test('lo que fallas entra al mazo con el tema «Caso y adjetivos» y se repasa desde ahí', async () => {
  const { raiz, almacen, app } = await arrancar();
  clic(raiz, '#decl-articulo'); await espera(); clic(raiz, '#a-practicar-declinacion');
  const it = porId.get(raiz.dataset.item); q(raiz, `[data-opcion="${it.options.find((o) => o !== it.answer)}"]`).click(); await espera(60);
  assert.equal(app.mazo.tarjeta(it.id).origen.tema, 'declinacion'); assert.ok((await almacen.get('mazo:items')).some((x) => x.id === it.id));
  clic(raiz, '#siguiente'); await terminar(raiz); clic(raiz, '#inicio');
  clic(raiz, '#abrir-mazo'); assert.equal(raiz.dataset.pantalla, 'mazo'); assert.match(raiz.textContent, /Caso y adjetivos/);
});
test('con práctica suficiente en todos los bloques la serie sale mezclada', async () => {
  const { raiz, app } = await arrancar();
  clic(raiz, '#decl-articulo'); await espera(); clic(raiz, '#a-practicar-declinacion'); app.inicio();
  const eng = app.declinacion.motorDe(), st = eng.state().items;
  for (const e of decl.ejercicios) st[e.id] = { ...(st[e.id] || {}), a: INTENTOS_PARA_MEZCLAR };
  clic(raiz, '#decl-articulo'); await espera(); assert.equal(raiz.dataset.pantalla, 'declinacion-practica');
  assert.match(q(raiz, '#declinacion-rotulo').textContent, /Mezclado/); const v = await terminar(raiz); assert.ok(new Set(v.map((x) => x.meta.bloque)).size >= 2);
});
test('mezcla de 12: pide las dos lecciones la primera vez y mezcla artículos y adjetivos', async () => {
  const { raiz } = await arrancar();
  clic(raiz, '#decl-mezcla'); await espera(); assert.equal(raiz.dataset.pantalla, 'declinacion-leccion'); clic(raiz, '#a-practicar-declinacion');
  assert.equal(raiz.dataset.pantalla, 'declinacion-leccion', 'la segunda lección'); clic(raiz, '#a-practicar-declinacion');
  assert.equal(raiz.dataset.pantalla, 'declinacion-practica'); assert.match(q(raiz, '#avance').textContent, /1 \/ 12/); assert.match(q(raiz, '#declinacion-rotulo').textContent, /Mezcla/);
  const v = await terminar(raiz); assert.equal(v.length, 12); assert.deepEqual([...new Set(v.map((x) => x.meta.uso))].sort(), ['adjetivo', 'articulo']);
});
test('Sprint de 20: sin reintentos, historial, comparación y «Mi progreso» con tiempos y «dominado» sólo con evidencia', async () => {
  const { raiz, almacen, app } = await arrancar();
  clic(raiz, '#sprint-declinacion'); await espera(); clic(raiz, '#a-practicar-declinacion'); clic(raiz, '#a-practicar-declinacion');
  assert.equal(raiz.dataset.pantalla, 'declinacion-sprint-listo'); clic(raiz, '#empezar-sprint-declinacion');
  const vistas = await terminar(raiz, (n) => n === 4); assert.equal(vistas.length, 20, 'sin reintentos: exactamente 20');
  assert.equal(raiz.dataset.pantalla, 'declinacion-sprint-resumen'); assert.match(q(raiz, '#sprint-aciertos').textContent, /19 de 20/);
  assert.match(q(raiz, '#sprint-comparacion').textContent, /primer Sprint/); await espera(100);
  assert.equal((await almacen.get('sprint-declinacion:historial')).length, 1);
  clic(raiz, '#ver-progreso'); await espera(80);
  const sec = q(raiz, '#declinacion-progreso'); assert.ok(sec); assert.equal(qa(sec, '[data-modo-declinacion]').length, 2);
  assert.match(sec.textContent, /de media/); assert.match(sec.textContent, /0 de \d+ dominados/, 'ninguno dominado tras un solo día');
  assert.match(sec.textContent, /menos de 5,0 s/); assert.ok(q(sec, '#sprints-declinacion'));
  const mot = await app.declinacion.progreso(); assert.ok(mot.every((m) => m.dominados === 0 && m.fastMs === 5000));
});
test('«dominado» sólo con acierto rápido a la primera en ≥ 3 días distintos (reloj controlado)', async () => {
  let t = new Date(2026, 0, 5, 9).getTime(); const DIA = 86400000;
  const { app } = await arrancar({ ahora: () => t });
  await app.declinacion.progreso(); const motor = app.declinacion.motorDe(), id = decl.ejercicios[0].id;
  const responder = (bien) => { const s = motor.startSession({ modules: ['deklination'], kind: 'ids', ids: [id], size: 1, mode: 'touch', retries: false }); s.view(); s.answer(bien ? decl.ejercicios[0].answer : decl.ejercicios[0].options.find((o) => o !== decl.ejercicios[0].answer)); s.finish(); };
  for (let d = 1; d <= 2; d++) { responder(true); t += DIA; assert.equal(motor.latencia([id]).dominados, 0, `tras ${d} día(s)`); }
  responder(true); assert.equal(motor.latencia([id]).dominados, 1, 'al tercer día distinto');
  t += DIA; responder(false); assert.equal(motor.latencia([id]).dominados, 0, 'un fallo quita el «dominado»');
});
test('copia de seguridad: el progreso de Caso y adjetivos y su Sprint viajan en la copia', async () => {
  const { raiz, almacen } = await arrancar();
  clic(raiz, '#sprint-declinacion'); await espera(); clic(raiz, '#a-practicar-declinacion'); clic(raiz, '#a-practicar-declinacion'); clic(raiz, '#empezar-sprint-declinacion'); await terminar(raiz); await espera(100);
  const { exportar } = await import('../src/storage/backup.js'); const copia = JSON.parse(await exportar(almacen));
  const claves = JSON.stringify(Object.keys(copia.datos || copia)); assert.match(claves, /motor:dg\.declinacion/); assert.match(claves, /sprint-declinacion:historial/);
});
test('sin contenido descargado: aviso claro y el inicio sigue vivo', async () => {
  const { raiz } = await arrancar({ cargar: null }); clic(raiz, '#decl-articulo'); await espera();
  assert.equal(raiz.dataset.pantalla, 'inicio'); assert.match(q(raiz, '#declinacion-estado').textContent, /No pude cargar/);
});
