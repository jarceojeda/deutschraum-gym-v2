import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';

const nueva = async () => abrirDB({ idb: new IDBFactory() });

test('set/get/delete/keys', async () => {
  const a = await nueva();
  assert.equal(await a.get('x'), undefined);
  await a.set('x', { n: 1 }); await a.set('y', [1, 2]);
  assert.deepEqual(await a.get('x'), { n: 1 });
  assert.deepEqual((await a.keys()).sort(), ['x', 'y']);
  await a.delete('x');
  assert.equal(await a.get('x'), undefined);
  a.close();
});

test('los datos persisten al reabrir la base', async () => {
  const idb = new IDBFactory();
  const a = await abrirDB({ idb }); await a.set('k', 'Übung'); a.close();
  const b = await abrirDB({ idb });
  assert.equal(await b.get('k'), 'Übung');
  b.close();
});

test('el texto alemán NFC sobrevive intacto (diéresis)', async () => {
  const a = await nueva(); const t = 'Ich möchte größer üben'.normalize('NFC');
  await a.set('t', t);
  const v = await a.get('t');
  assert.equal(v, t); assert.equal(v, v.normalize('NFC'));
  a.close();
});

test('sin IndexedDB falla con mensaje claro', async () => {
  await assert.rejects(abrirDB({ idb: null }), /IndexedDB/);
});
