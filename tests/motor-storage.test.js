// El motor guarda su progreso en IndexedDB (nunca localStorage) mediante un adaptador síncrono con caché.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { crearAlmacenMotor } from '../src/storage/motor.js';
import { DG, dataset, manualClock, respond } from './helpers.js';

test('lo que escribe el motor llega a IndexedDB y sobrevive a reabrir la base', async () => {
  const idb = new IDBFactory();
  const db = await abrirDB({ idb });
  const alm = await crearAlmacenMotor(db);
  assert.equal(alm.getItem('dg.progress'), null);
  alm.setItem('dg.progress', '{"a":"Übung"}');
  assert.equal(alm.getItem('dg.progress'), '{"a":"Übung"}'); // lectura síncrona inmediata
  await alm.vaciar();
  db.close();
  const db2 = await abrirDB({ idb });
  const alm2 = await crearAlmacenMotor(db2);
  assert.equal(alm2.getItem('dg.progress'), '{"a":"Übung"}');
  alm2.removeItem('dg.progress'); await alm2.vaciar();
  assert.equal((await abrirDB({ idb }).then((d) => d.get('motor:dg.progress'))), undefined);
});

test('un motor real guarda y recupera el progreso por IndexedDB', async () => {
  const idb = new IDBFactory(), clock = manualClock(), { data, concepts } = dataset();
  const db = await abrirDB({ idb });
  const alm1 = await crearAlmacenMotor(db);
  const e1 = DG.engine.createEngine({ data, concepts, storage: alm1, clock, rng: DG.rng.create(7) });
  const s = e1.startSession({ kind: 'mix', size: 6 });
  for (let i = 0; i < 3 && !s.done(); i++) s.answer(respond(s.currentItem(), true), { mode: 'touch' });
  const antes = e1.state().stats.answered;
  assert.ok(antes >= 1);
  await alm1.vaciar();
  // reabrir con un adaptador nuevo (la caché se carga de IndexedDB)
  const alm = await crearAlmacenMotor(db);
  const e2 = DG.engine.createEngine({ data, concepts, storage: alm, clock, rng: DG.rng.create(7) });
  assert.equal(e2.state().stats.answered, antes);
  db.close();
});

test('si una escritura falla, el motor se entera en el siguiente guardado (saveError)', async () => {
  const db = await abrirDB({ idb: new IDBFactory() });
  const alm = await crearAlmacenMotor(db);
  const real = db.set;
  db.set = async () => { throw new Error('cuota llena'); };
  alm.setItem('k', 'a');
  await alm.vaciar().catch(() => {});
  assert.throws(() => alm.setItem('k', 'b'), /cuota llena/);
  db.set = real;
  alm.setItem('k', 'c'); // se recupera
  await alm.vaciar();
  assert.equal(await db.get('motor:k'), 'c');
  db.close();
});
