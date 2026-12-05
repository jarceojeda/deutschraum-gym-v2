import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB, exportar, importar, validarCopia, ErrorCopia, canonico } from '../src/storage/index.js';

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

test('exportar → importar en otra base reproduce los datos', async () => {
  const a = await nueva();
  await a.set('progreso', { 'mit dem Bus': { aciertos: 3, ms: [900, 700] } }); await a.set('ajustes', { modo: 'tren' });
  const texto = await exportar(a, () => new Date('2026-01-02T03:04:05Z'));
  const copia = JSON.parse(texto);
  assert.equal(copia.fecha, '2026-01-02T03:04:05.000Z'); assert.match(copia.checksum, /^[0-9a-f]{64}$/);
  const b = await nueva();
  assert.equal(await importar(b, texto), 2);
  assert.deepEqual(await b.todo(), await a.todo());
  a.close(); b.close();
});

test('importar reemplaza todo lo anterior', async () => {
  const a = await nueva(); await a.set('a', 1);
  const b = await nueva(); await b.set('viejo', 1); await b.set('a', 99);
  await importar(b, await exportar(a));
  assert.deepEqual(await b.todo(), { a: 1 });
  a.close(); b.close();
});

test('una copia manipulada se rechaza y no toca nada', async () => {
  const a = await nueva(); await a.set('a', 1);
  const copia = JSON.parse(await exportar(a)); copia.datos.a = 2;
  const b = await nueva(); await b.set('intacto', true);
  await assert.rejects(importar(b, JSON.stringify(copia)), e => e instanceof ErrorCopia && e.codigo === 'checksum');
  assert.deepEqual(await b.todo(), { intacto: true });
  a.close(); b.close();
});

test('entradas inválidas dan errores claros', async () => {
  await assert.rejects(validarCopia('no es json'), { codigo: 'json' });
  await assert.rejects(validarCopia('{"formato":"otro"}'), { codigo: 'formato' });
  await assert.rejects(validarCopia({ formato: 'deutschraum-gym-backup', version: 99 }), { codigo: 'version' });
  await assert.rejects(validarCopia({ formato: 'deutschraum-gym-backup', version: 1 }), { codigo: 'datos' });
  await assert.rejects(validarCopia(null), { codigo: 'formato' });
});

test('el checksum no depende del orden de las claves', () => {
  assert.equal(canonico({ b: 1, a: { d: 2, c: 3 } }), canonico({ a: { c: 3, d: 2 }, b: 1 }));
});

test('sin IndexedDB falla con mensaje claro', async () => {
  await assert.rejects(abrirDB({ idb: null }), /IndexedDB/);
});
