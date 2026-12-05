// e2e en jsdom (T3): Sprint de 20, tiempos, racha, historial, «Mi progreso», «dominado» sólo con evidencia y copia de seguridad.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { cargarPreposiciones } from '../src/ui/contenido.js';
import { montarPiezas } from '../src/ui/piezas.js';
import { leerDoc } from './helpers.js';

const datos = await cargarPreposiciones({ cargar: async (ruta) => leerDoc(ruta.replace('content/', '')) });
const porId = new Map(datos.ejercicios.map((e) => [e.id, e]));
const nuevaVentana = () => new JSDOM('<!DOCTYPE html><html lang="es"><body><main id="app"></main></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }).window;
const T0 = new Date(2026, 0, 10, 12).getTime();
const q = (r, s) => r.querySelector(s);
const clic = (r, s) => { const b = q(r, s); assert.ok(b, 'no hay ' + s); b.click(); };
/** Pulsa el botón de la pieza `op` (se busca por su atributo: algunas piezas llevan comillas o ß/ü). */
const pulsa = (r, op) => { const b = [...r.querySelectorAll('button.opcion')].find((x) => x.dataset.opcion === op); assert.ok(b, 'no hay opción ' + op); b.click(); };
const espera = (ms = 30) => new Promise((r) => setTimeout(r, ms));

async function arrancar({ idb = new IDBFactory(), t0 = T0, descargas = [], recargas = [] } = {}) {
  let t = t0; const reloj = { now: () => t, avanza: (ms) => { t += ms; } };
  const win = nuevaVentana(), almacen = await abrirDB({ idb }), raiz = win.document.getElementById('app');
  const app = await montarPiezas({ raiz, datos, almacen, ahora: reloj.now, semilla: 21, descargar: (n, x) => descargas.push({ n, x }), recargar: () => recargas.push(1) });
  return { idb, win, raiz, app, almacen, reloj, descargas, recargas };
}
/** Juega un Sprint entero; `plan(i)` → {ms, bien}. Devuelve lo que se vio en cada respuesta. */
async function sprint(ctx, plan) {
  const { raiz, reloj, app } = ctx; const vistos = [];
  clic(raiz, '#sprint'); clic(raiz, '#empezar-sprint');
  for (let i = 0; i < 20; i++) {
    assert.equal(raiz.dataset.pantalla, 'sprint');
    assert.equal(q(raiz, '#avance').textContent.split('·')[0].trim(), `${i + 1} / 20`);
    const it = porId.get(raiz.dataset.item), { ms, bien } = plan(i);
    reloj.avanza(ms);
    const op = bien ? it.answer : it.options.find((o) => o !== it.answer);
    pulsa(raiz, op);
    vistos.push(q(raiz, '.veredicto').textContent);
    reloj.avanza(7000);        // leer el feedback: no cuenta
    clic(raiz, '#siguiente');
  }
  await app.sprintListo; await espera();
  return vistos;
}

test('el inicio ofrece Sprint y Mi progreso; el Sprint avisa antes de arrancar el cronómetro', async () => {
  const { raiz } = await arrancar();
  assert.ok(q(raiz, '#sprint') && q(raiz, '#progreso-btn'));
  clic(raiz, '#sprint');
  assert.equal(raiz.dataset.pantalla, 'sprint-listo');
  assert.match(raiz.textContent, /20 elecciones/);
  clic(raiz, '#empezar-sprint');
  assert.equal(raiz.dataset.pantalla, 'sprint');
  assert.equal(q(raiz, '#avance').textContent, '1 / 20');
});

test('un Sprint de 20: cada respuesta muestra su tiempo, la racha avanza y el resumen da media y racha exactas', async () => {
  const ctx = await arrancar();
  // aciertos salvo los fallos 4.º y 12.º (índices 3 y 11); 2000 ms cada uno
  const vistos = await sprint(ctx, (i) => ({ ms: 2000, bien: i !== 3 && i !== 11 }));
  assert.ok(vistos[0].includes('2,0 s') && vistos[0].startsWith('✓'));
  assert.ok(vistos[3].startsWith('✗') && vistos[3].includes('2,0 s'));
  const { raiz } = ctx;
  assert.equal(raiz.dataset.pantalla, 'sprint-resumen');
  assert.equal(q(raiz, '#sprint-aciertos').textContent, '18 de 20 correctas');
  assert.equal(q(raiz, '#sprint-media').textContent, '2,0 s');
  assert.equal(q(raiz, '#sprint-racha').textContent, '8 seguidas');          // del 13.º al 20.º
  assert.equal(q(raiz, '#sprint-rapidas').textContent, '18 de 20');
  assert.match(q(raiz, '#sprint-comparacion').textContent, /primer Sprint/);
  assert.equal(raiz.querySelectorAll('.ejemplos li .de[lang="de"]').length, 2, 'las 2 falladas, con lang="de"');
  assert.equal(ctx.app.resumenSprint.racha, 8);
});

test('sin reintentos: un fallo no alarga el Sprint (siempre 20 respuestas) y queda en el historial de IndexedDB', async () => {
  const ctx = await arrancar();
  await sprint(ctx, (i) => ({ ms: 1500, bien: i % 2 === 0 }));
  assert.equal(ctx.app.motor.state().stats.answered, 20);
  const h = await ctx.almacen.get('sprint:historial');
  assert.equal(h.length, 1); assert.equal(h[0].n, 20); assert.equal(h[0].aciertos, 10); assert.equal(h[0].mediaMs, 1500);
});

test('el segundo Sprint se compara con el anterior; el tiempo baja → «más rápido»', async () => {
  const ctx = await arrancar();
  await sprint(ctx, () => ({ ms: 3000, bien: true }));
  clic(ctx.raiz, '#otro-sprint'); clic(ctx.raiz, '#empezar-sprint');
  // (la 2.ª vuelta se juega a mano para reutilizar la misma app)
  for (let i = 0; i < 20; i++) { const it = porId.get(ctx.raiz.dataset.item); ctx.reloj.avanza(2000); pulsa(ctx.raiz, it.answer); clic(ctx.raiz, '#siguiente'); }
  await ctx.app.sprintListo; await espera();
  assert.match(q(ctx.raiz, '#sprint-comparacion').textContent, /1,0 s más rápido.*3,0 s/);
  assert.match(ctx.raiz.textContent, /mejor tiempo medio/);
});

test('salir a la mitad: el Sprint incompleto no entra al historial', async () => {
  const ctx = await arrancar();
  clic(ctx.raiz, '#sprint'); clic(ctx.raiz, '#empezar-sprint');
  const it = porId.get(ctx.raiz.dataset.item); ctx.reloj.avanza(1500); pulsa(ctx.raiz, it.answer);
  clic(ctx.raiz, '#siguiente'); clic(ctx.raiz, 'button.enlace');
  assert.equal(ctx.raiz.dataset.pantalla, 'inicio');
  assert.equal(await ctx.almacen.get('sprint:historial'), undefined);
});

test('si la pantalla se oculta mientras se espera, ese tiempo se descarta (la respuesta sí cuenta)', async () => {
  const ctx = await arrancar(), { win, raiz } = ctx;
  clic(raiz, '#sprint'); clic(raiz, '#empezar-sprint');
  const it = porId.get(raiz.dataset.item);
  Object.defineProperty(win.document, 'hidden', { value: true, configurable: true });
  win.document.dispatchEvent(new win.Event('visibilitychange'));
  ctx.reloj.avanza(20000); pulsa(raiz, it.answer);
  assert.equal(q(raiz, '.veredicto').textContent, '✓ Richtig');          // sin tiempo en pantalla
  const is = ctx.app.motor.state().items[it.id];
  assert.equal(is.a, 1); assert.equal(is.lt, undefined);
});

test('Mi progreso: sin práctica no hay tiempos ni «dominadas»; después del Sprint sale el tiempo medio real por tema', async () => {
  const ctx = await arrancar(), { raiz } = ctx;
  clic(raiz, '#progreso-btn'); await espera();
  assert.equal(raiz.dataset.pantalla, 'progreso');
  assert.equal(q(raiz, '#dominadas').textContent, `0 de ${datos.ejercicios.length}`);
  assert.match(raiz.textContent, /Aún no hay tiempos medidos/);
  assert.ok([...raiz.querySelectorAll('#tiempos dd')].every((d) => d.textContent === 'sin datos aún'));
  clic(raiz, '#inicio');
  await sprint(ctx, () => ({ ms: 2500, bien: true }));
  clic(raiz, '#ver-progreso'); await espera();
  const todas = q(raiz, '[data-tema="todas"] dd').textContent;
  assert.match(todas, /^2,5 s de media · 20 de 20 rápidas · 0 dominadas/);
  const dat = q(raiz, '[data-tema="Dat"] dd').textContent, akk = q(raiz, '[data-tema="Akk"] dd').textContent;
  assert.ok(/2,5 s/.test(dat) || /sin datos/.test(dat)); assert.ok(/2,5 s/.test(akk) || /sin datos/.test(akk));
  assert.equal(q(raiz, '#dominadas').textContent, `0 de ${datos.ejercicios.length}`, 'un solo día NO es «dominada»');
  assert.equal(raiz.querySelectorAll('#sprints li').length, 1);
  assert.match(raiz.textContent, /cuenta como dominada si la acertaste a la primera y en menos de 4,0 s, en 3 días distintos/);
});

test('«dominada» aparece sólo tras acierto rápido en 3 días distintos', async () => {
  const ctx = await arrancar();
  let dias = 0;
  for (let d = 0; d < 3; d++) {
    await sprint(ctx, () => ({ ms: 1500, bien: true }));
    if (d < 2) assert.equal(datos.ejercicios.filter((e) => ctx.app.motor.dominado(e.id)).length, 0, 'con menos de 3 días nada es «dominada»');
    ctx.reloj.avanza(36 * 3600000); clic(ctx.raiz, '#inicio'); dias++;
  }
  clic(ctx.raiz, '#progreso-btn'); await espera();
  const n = Number(q(ctx.raiz, '#dominadas').textContent.split(' ')[0]);
  const esperadas = datos.ejercicios.filter((e) => ctx.app.motor.dominado(e.id)).length;
  assert.equal(n, esperadas);
  for (const e of datos.ejercicios) { const fd = (ctx.app.motor.state().items[e.id] || {}).fd || []; assert.equal(ctx.app.motor.dominado(e.id), fd.length >= 3); }
  assert.ok(dias === 3 && n <= 20 * 3);
});

test('copia de seguridad: guardar trae hasta la última respuesta; restaurar en otro teléfono recupera tiempos; una copia dañada no cambia nada', async () => {
  const ctx = await arrancar({});
  await sprint(ctx, () => ({ ms: 1800, bien: true }));
  clic(ctx.raiz, '#ver-progreso'); await espera();
  clic(ctx.raiz, '#guardar-copia'); await espera(60);
  assert.equal(ctx.descargas.length, 1); assert.match(ctx.descargas[0].n, /^deutschraum-gym-copia-\d{4}-\d{2}-\d{2}\.json$/);
  const copia = JSON.parse(ctx.descargas[0].x);
  assert.equal(JSON.parse(copia.datos['motor:dg.piezas']).stats.answered, 20, 'incluye la última respuesta');
  assert.equal(copia.datos['sprint:historial'].length, 1);

  const subir = async (c, texto) => {
    const archivo = new c.win.File([texto], 'copia.json', { type: 'application/json' });
    const inp = q(c.raiz, '#archivo-copia'); Object.defineProperty(inp, 'files', { value: [archivo], configurable: true });
    inp.dispatchEvent(new c.win.Event('change')); await espera(60);
  };
  // dañada
  const mala = JSON.parse(ctx.descargas[0].x); mala.datos['sprint:historial'] = []; 
  await subir(ctx, JSON.stringify(mala));
  clic(ctx.raiz, '#confirmar-restaurar'); await espera(60);
  assert.match(q(ctx.raiz, '#copia-estado').textContent, /dañada.*No se cambió nada/);
  assert.equal(ctx.recargas.length, 0);
  assert.equal((await ctx.almacen.get('sprint:historial')).length, 1);
  // teléfono nuevo
  const nuevo = await arrancar({});
  clic(nuevo.raiz, '#progreso-btn'); await espera();
  await subir(nuevo, ctx.descargas[0].x);
  assert.match(nuevo.raiz.textContent, /reemplaza todo tu progreso/);
  clic(nuevo.raiz, '#confirmar-restaurar'); await espera(60);
  assert.equal(nuevo.recargas.length, 1);
  const reabierto = await arrancar({ idb: nuevo.idb });
  assert.equal(reabierto.app.motor.state().stats.answered, 20);
  assert.equal(reabierto.app.motor.latencia(datos.ejercicios.map((e) => e.id)).mediaMs, 1800);
});

test('cancelar la restauración no cambia nada', async () => {
  const ctx = await arrancar();
  clic(ctx.raiz, '#progreso-btn'); await espera();
  const inp = q(ctx.raiz, '#archivo-copia');
  Object.defineProperty(inp, 'files', { value: [new ctx.win.File(['{}'], 'x.json')], configurable: true });
  inp.dispatchEvent(new ctx.win.Event('change')); await espera(60);
  clic(ctx.raiz, '#cancelar-restaurar');
  assert.equal(q(ctx.raiz, '#copia-estado').textContent, 'No se cambió nada.'); assert.equal(ctx.recargas.length, 0);
});

test('ninguna pantalla muestra «null» ni «undefined» como texto (append nativo con hijos nulos)', async () => {
  const ctx = await arrancar(), { raiz } = ctx;
  const limpio = (donde) => assert.ok(!/null|undefined/.test(raiz.textContent), `«null/undefined» visible en ${donde}: ${raiz.textContent.slice(0, 200)}`);
  limpio('inicio');
  clic(raiz, '#progreso-btn'); await espera(); limpio('progreso vacío'); clic(raiz, '#inicio');
  await sprint(ctx, () => ({ ms: 1000, bien: true })); limpio('resumen del sprint');
  clic(raiz, '#otro-sprint'); clic(raiz, '#empezar-sprint');
  for (let i = 0; i < 3; i++) {                       // acierto y fallo SIN reintento (Sprint): antes salía «null»
    const it = porId.get(raiz.dataset.item); pulsa(raiz, i % 2 ? it.options.find((o) => o !== it.answer) : it.answer); limpio('Sprint respuesta ' + i); clic(raiz, '#siguiente');
  }
  clic(raiz, 'button.enlace'); clic(raiz, '#practicar'); if (raiz.dataset.pantalla === 'leccion') clic(raiz, '#a-practicar');
  for (let i = 0; i < 2; i++) { const it = porId.get(raiz.dataset.item); pulsa(raiz, i ? it.options.find((o) => o !== it.answer) : it.answer); limpio('práctica ' + i); clic(raiz, '#siguiente'); }
  clic(raiz, 'button.enlace'); clic(raiz, '#progreso-btn'); await espera(); limpio('progreso con datos');
});

test('T3b: tras responder se ve la pieza descompuesta con caso (letra+nombre) y género (forma+artículo+nombre); el color no va solo', async () => {
  const ctx = await arrancar(), { raiz } = ctx;
  clic(raiz, '#sprint'); clic(raiz, '#empezar-sprint');
  let vistos = 0;
  for (let i = 0; i < 6; i++) {
    const it = porId.get(raiz.dataset.item); pulsa(raiz, i % 2 ? it.options.find((o) => o !== it.answer) : it.answer);
    const an = q(raiz, '.panel .anatomia'); assert.ok(an, 'sin anatomía en ' + it.id);
    const caso = an.querySelector('.chip.caso');
    assert.match(caso.textContent, /^[NADG](Nominativ|Akkusativ|Dativ|Genitiv)$/); assert.equal(caso.querySelector('[lang="de"]').textContent, it.meta.caso === 'Dat' ? 'Dativ' : 'Akkusativ');
    assert.equal(an.querySelector('.de').textContent, it.meta.base);
    const g = an.querySelector('.chip:not(.caso)');
    if (it.meta.genero) { assert.match(g.className, /\bg-(m|f|n|pl)\b/); assert.match(g.textContent, /^[■●▲◆](der|die|das) \S+\((masculino|femenino|neutro|plural)\)$/); assert.ok(g.querySelector('.forma[aria-hidden="true"]')); assert.equal(g.querySelector('[lang="de"]').textContent.split(' ')[1], it.meta.sustantivo); vistos++; } else assert.equal(g, null);
    clic(raiz, '#siguiente');
  }
  assert.ok(vistos >= 3, 'se vieron chips de género: ' + vistos);
});

test('T3b: el resumen trae anillo con etiqueta accesible; el confeti sólo en series firmes y sin texto', async () => {
  const ctx = await arrancar({});
  await sprint(ctx, () => ({ ms: 1500, bien: true }));          // 20/20
  const { raiz } = ctx;
  assert.equal(q(raiz, '.anillo').getAttribute('role'), 'img'); assert.equal(q(raiz, '.anillo').getAttribute('aria-label'), '20 de 20 correctas');
  assert.equal(q(raiz, '.anillo .num').textContent, '100 %');
  assert.ok(q(raiz, '.confeti') && q(raiz, '.confeti').textContent === '' && q(raiz, '.confeti').getAttribute('aria-hidden') === 'true');
  assert.match(q(raiz, '.mensaje').textContent, /Buena serie/);
  clic(raiz, '#otro-sprint'); clic(raiz, '#empezar-sprint');
  for (let i = 0; i < 20; i++) { const it = porId.get(raiz.dataset.item); pulsa(raiz, it.options.find((o) => o !== it.answer)); clic(raiz, '#siguiente'); }
  await ctx.app.sprintListo; await espera();
  assert.equal(q(raiz, '.confeti'), null); assert.equal(q(raiz, '.anillo .num').textContent, '0 %');
  assert.ok(!/dominad|genial|perfect/i.test(q(raiz, '.mensaje').textContent));
});
