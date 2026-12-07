// Paso 6 del roadmap (R06 · G-B04): importar una copia es todo o nada, con anexos (palabras y frases) incluidos.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB, crearAlmacenMotor } from '../src/storage/index.js';
import P from '../src/engine/progress.js';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

afterEach(cerrarTodas);
const palabra = (id, de, es) => ({ id, de, es });

function copiaDe(w, extra = {}) { return Object.assign(JSON.parse(w.DGUI.engine.exportJSON()), extra); }
const palabras = (w) => JSON.parse(w.localStorage.getItem('dg.words') || '{"words":[]}').words;

test('motor: checkImport valida y migra SIN aplicar; importJSON sigue siendo atómico', () => {
  const pr = P.create({ storage: null }); pr.load();
  const otra = P.create({ storage: null }); otra.load(); otra.state.sessionCounter = 9;
  const txt = otra.exportJSON();
  const r = pr.checkImport(txt);
  assert.equal(r.ok, true); assert.equal(r.state.sessionCounter, 9);
  assert.equal(pr.state.sessionCounter, 0, 'no se aplicó nada');
  const malo = JSON.parse(txt); malo.state.sessionCounter = 3;
  assert.equal(pr.checkImport(JSON.stringify(malo)).code, 'CHECKSUM');
});

test('checksum malo + palabra válida: no queda NINGUNA palabra nueva ni cambia el progreso', () => {
  const w = abrirApp().window;
  const pkg = copiaDe(w, { misPalabras: [palabra('w-x1', 'der Löffel', 'cuchara'), palabra('w-x2', 'die Gabel', 'tenedor')] });
  pkg.state.sessionCounter += 5;   // alterada
  const antes = w.localStorage.getItem('dg:dg.progress') ?? w.localStorage.getItem('dg.progress');
  const r = w.DGUI.app.applyImport(JSON.stringify(pkg));
  assert.equal(r.ok, false); assert.equal(r.code, 'CHECKSUM');
  assert.deepEqual(palabras(w), []);
  assert.equal(w.DGUI.engine.store.byId['w-x1-es-de'] || null, null);
  assert.equal(w.localStorage.getItem('dg:dg.progress') ?? w.localStorage.getItem('dg.progress'), antes);
});

test('anexo inválido rechaza toda la copia (progreso intacto)', () => {
  const w = abrirApp().window;
  const otra = abrirApp({ seed: 5 }).window;
  const pkg = copiaDe(otra, { misPalabras: [palabra('w-ok', 'der Löffel', 'cuchara'), { id: 'w-mal', de: '', es: 'nada' }] });
  const r = w.DGUI.app.applyImport(JSON.stringify(pkg));
  assert.equal(r.ok, false); assert.equal(r.code, 'ANEXOS');
  assert.deepEqual(palabras(w), []);
});

test('copia válida importada dos veces: palabras sin duplicar; copia antigua sin anexos también entra', () => {
  const w = abrirApp().window;
  const txt = JSON.stringify(copiaDe(abrirApp({ seed: 6 }).window, { misPalabras: [palabra('w-a', 'der Löffel', 'cuchara')] }));
  assert.equal(w.DGUI.app.applyImport(txt).ok, true);
  assert.equal(w.DGUI.app.applyImport(txt).ok, true);
  assert.deepEqual(palabras(w).map((x) => x.id), ['w-a']);
  const vieja = JSON.parse(w.DGUI.engine.exportJSON()); delete vieja.misPalabras;
  assert.equal(w.DGUI.app.applyImport(JSON.stringify(vieja)).ok, true);
});

test('IndexedDB: un lote se escribe en UNA transacción; si falla, no queda ninguna clave a medias', async () => {
  const idb = new IDBFactory(), db = await abrirDB({ idb });
  const alm = await crearAlmacenMotor(db);
  alm.setItem('a', 'viejo-a'); alm.setItem('b', 'viejo-b'); await alm.vaciar();
  const real = db.ponerVarios;
  db.ponerVarios = async () => { throw new Error('disco lleno'); };
  alm.lote(() => { alm.setItem('a', 'nuevo-a'); alm.setItem('b', 'nuevo-b'); });
  await alm.vaciar().catch(() => {});
  db.ponerVarios = real;
  const alm2 = await crearAlmacenMotor(await abrirDB({ idb }));
  assert.equal(alm2.getItem('a'), 'viejo-a'); assert.equal(alm2.getItem('b'), 'viejo-b');
  alm2.lote(() => { alm2.setItem('a', 'nuevo-a'); alm2.setItem('b', 'nuevo-b'); }); await alm2.vaciar();
  const alm3 = await crearAlmacenMotor(await abrirDB({ idb }));
  assert.equal(alm3.getItem('a'), 'nuevo-a'); assert.equal(alm3.getItem('b'), 'nuevo-b');
});
