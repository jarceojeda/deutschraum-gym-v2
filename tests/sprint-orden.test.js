// T5b · funciones puras del Sprint de Orden: 20 elecciones (10 Clasificar + 10 Mover inicio), historial propio y comparación con el anterior.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { guardarSprint, leerHistorial, comparar, mejorMedia } from '../src/piezas/sprint.js';
import { TAM_SPRINT_ORDEN, N_CLASIFICAR, N_MOVER, CLAVE_HISTORIAL_ORDEN, resumenSprintOrden } from '../src/orden/sprint.js';

const L = (pref, ...xs) => xs.map(([correct, ms], i) => ({ id: pref + i, correct, ms }));

test('un Sprint de Orden son 20 elecciones: 10 de Clasificar y 10 de Mover inicio', () => {
  assert.equal(TAM_SPRINT_ORDEN, 20); assert.equal(N_CLASIFICAR + N_MOVER, 20);
});

test('resumen: «rápida» se mide con el umbral de CADA modo (4 s Clasificar, 8 s Mover) y se separan las medias', () => {
  const r = resumenSprintOrden(L('c', [1, 1000], [1, 5000], [0, 2000]), L('m', [1, 7000], [1, 9000]), { fastClasificar: 4000, fastMover: 8000 });
  assert.equal(r.n, 5); assert.equal(r.aciertos, 4);
  assert.equal(r.rapidas, 2, 'c0 (1 s ≤ 4 s) y m0 (7 s ≤ 8 s)');
  assert.deepEqual(r.lentas.map((x) => x.id), ['m1', 'c1'], 'de más lenta a menos, cada una contra su umbral');
  assert.equal(r.mediaMs, Math.round((1000 + 5000 + 2000 + 7000 + 9000) / 5));
  assert.equal(r.mediaClasificarMs, Math.round(8000 / 3)); assert.equal(r.mediaMoverMs, 8000);
  assert.equal(r.racha, 2);
});

test('el historial de Orden es APARTE del de Piezas y la comparación usa el Sprint anterior de Orden', async () => {
  const almacen = await abrirDB({ idb: new IDBFactory() });
  assert.deepEqual(await leerHistorial(almacen, CLAVE_HISTORIAL_ORDEN), []);
  const mk = (media, extra) => ({ n: 20, aciertos: 19, mediaMs: media, racha: 7, rapidas: 12, ...extra });
  await guardarSprint(almacen, mk(5000, { mediaClasificarMs: 3000, mediaMoverMs: 7000 }), () => 1, { clave: CLAVE_HISTORIAL_ORDEN });
  await guardarSprint(almacen, mk(1234), () => 2);   // un Sprint de Piezas
  const orden = await leerHistorial(almacen, CLAVE_HISTORIAL_ORDEN);
  assert.equal(orden.length, 1); assert.equal(orden[0].mediaClasificarMs, 3000); assert.equal(orden[0].mediaMoverMs, 7000);
  assert.equal((await leerHistorial(almacen)).length, 1, 'el de Piezas no se mezcla');
  assert.deepEqual(comparar({ mediaMs: 4200 }, orden), { anteriorMs: 5000, difMs: -800 });
  assert.equal(mejorMedia(orden), 5000);
});
