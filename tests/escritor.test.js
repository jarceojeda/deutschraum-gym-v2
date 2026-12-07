// Paso 5 del roadmap (R05 · G-B03): dos instancias de la app no se pisan el progreso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB, crearAlmacenMotor, tomarEscritura, soltarEscritura } from '../src/storage/index.js';
import { DG, dataset, manualClock, respond } from './helpers.js';

// Web Locks mínimo (ifAvailable y steal, como en el navegador).
function candadosFalsos() {
  const tenidos = new Map();   // nombre → {rechazar}
  return {
    request(nombre, opts, cb) {
      return new Promise((resolve, reject) => {
        const actual = tenidos.get(nombre);
        if (actual && opts.ifAvailable) { Promise.resolve(cb(null)).then(resolve, reject); return; }
        if (actual && opts.steal) { tenidos.delete(nombre); const e = new Error('robado'); e.name = 'AbortError'; actual.rechazar(e); }
        else if (actual) throw new Error('el doble sólo admite ifAvailable o steal');
        tenidos.set(nombre, { rechazar: reject });
        Promise.resolve(cb({ name: nombre })).then((v) => { tenidos.delete(nombre); resolve(v); }, reject);
      });
    },
  };
}
// BroadcastChannel compartido entre «pestañas»
function canales() {
  const todos = [];
  return () => { const ls = []; const c = { addEventListener: (_, f) => ls.push(f), removeEventListener: (_, f) => { const i = ls.indexOf(f); if (i >= 0) ls.splice(i, 1); },
    postMessage: (data) => todos.filter((o) => o !== c).forEach((o) => o._ls.forEach((f) => f({ data }))), _ls: ls }; todos.push(c); return c; };
}

test('sin Web Locks se sigue como antes (no bloquea a nadie)', async () => {
  assert.deepEqual(await tomarEscritura({ locks: null }), { ok: true, sinCandado: true });
});

test('la segunda instancia no obtiene el candado; con «Usar aquí» lo toma y la primera deja de guardar', async () => {
  const locks = candadosFalsos(), canal = canales();
  let perdio = false;
  const a = await tomarEscritura({ locks, alPerder: () => { perdio = true; } });
  assert.equal(a.ok, true);
  const b = await tomarEscritura({ locks });
  assert.equal(b.ok, false);
  const b2 = await tomarEscritura({ locks, robar: true, canal: canal(), esperaMs: 20 });
  assert.equal(b2.ok, true);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(perdio, true);
});

test('dos pestañas: el fallo de A y el de B quedan, cada uno una sola vez', async () => {
  const idb = new IDBFactory(), locks = candadosFalsos(), nuevoCanal = canales(), clock = manualClock(), { data, concepts } = dataset();
  const cA = nuevoCanal(), cB = nuevoCanal();
  // Pestaña A
  const dbA = await abrirDB({ idb }), almA = await crearAlmacenMotor(dbA);
  const okA = await tomarEscritura({ locks, canal: cA, alPerder: () => soltarEscritura(almA, cA) });
  assert.equal(okA.ok, true);
  const eA = DG.engine.createEngine({ data, concepts, storage: almA, clock, rng: DG.rng.create(3) });
  const sA = eA.startSession({ kind: 'mix', size: 6 });
  const idA = sA.currentItem().id; sA.answer(respond(sA.currentItem(), false), { mode: 'touch' });
  // Pestaña B: abierta mientras A sigue viva → no puede escribir; «Usar aquí» espera a que A suelte y RECIÉN entonces lee
  assert.equal((await tomarEscritura({ locks, canal: cB })).ok, false);
  const okB = await tomarEscritura({ locks, canal: cB, robar: true, esperaMs: 2000 });
  assert.equal(okB.ok, true);
  const almB = await crearAlmacenMotor(await abrirDB({ idb }));
  const eB = DG.engine.createEngine({ data, concepts, storage: almB, clock, rng: DG.rng.create(4) });
  assert.ok(eB.state().errors[idA], 'B ve el fallo que hizo A');
  // A ya no guarda: su siguiente respuesta avisa saveError y no pisa nada
  const outA = sA.answer(respond(sA.currentItem(), true), { mode: 'touch' });
  assert.ok(outA.saveError, 'A avisa que ya no guarda');
  // B falla otro ítem
  const sB = eB.startSession({ kind: 'ids', ids: data.filter((x) => x.id !== idA && x.type !== 'minimal-pair').slice(0, 5).map((x) => x.id), size: 5 });
  const idB = sB.currentItem().id; sB.answer(respond(sB.currentItem(), false), { mode: 'touch' });
  await almB.vaciar(); await almA.vaciar().catch(() => {});
  // Recargar: los dos fallos siguen, cada uno con f = 1
  const eR = DG.engine.createEngine({ data, concepts, storage: await crearAlmacenMotor(await abrirDB({ idb })), clock });
  assert.equal(eR.state().errors[idA].f, 1);
  assert.equal(eR.state().errors[idB].f, 1);
});
