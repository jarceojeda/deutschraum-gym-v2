// T3 · Decisión: UNA sola copia de seguridad = src/storage/backup.js (todo IndexedDB, SHA-256).
// El motor ya guarda su progreso (con tiempos y días) bajo «motor:dg.piezas», así que entra solo; el `exportJSON` del motor
// (FNV, sólo el motor) queda como herramienta heredada que la interfaz NO usa. Estas pruebas fijan que la decisión funciona.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { exportar, importar, ErrorCopia } from '../src/storage/backup.js';
import { crearAlmacenMotor } from '../src/storage/motor.js';
import { guardarSprint, leerHistorial } from '../src/piezas/sprint.js';
import { DG, leerDoc } from './helpers.js';

const ejercicios = leerDoc('preposiciones/ejercicios.json').items;
const porId = new Map(ejercicios.map((e) => [e.id, e]));
const T0 = new Date(2026, 0, 10, 12).getTime();
const reloj = () => { let t = T0; return { now: () => t, advance: (ms) => { t += ms; } }; };

async function abrirMotor(db, clock) {
  const storage = await crearAlmacenMotor(db);
  const eng = DG.engine.createEngine({ data: ejercicios, storage, clock, rng: DG.rng.create(9), key: 'dg.piezas' });
  return { eng, storage };
}
function practicar(eng, clock, n, ms) {
  const s = eng.startSession({ modules: ['praepositionen'], size: n, retries: false });
  while (!s.done()) { const v = s.view(); clock.advance(ms); s.answer(porId.get(v.id).answer); }
  s.finish();
}

test('ida y vuelta: exportar → borrar todo → importar recupera tiempos, días «rápidos», Sprint y lección vista', async () => {
  const clock = reloj(), db = await abrirDB({ idb: new IDBFactory() });
  const { eng, storage } = await abrirMotor(db, clock);
  practicar(eng, clock, 6, 1800);
  await db.set('piezas:leccion-vista', true);
  await guardarSprint(db, { n: 20, aciertos: 18, mediaMs: 2500, racha: 9, rapidas: 14, conTiempo: 20 }, () => 1);
  await storage.vaciar();                       // paso obligatorio antes de exportar (la cola de escritura es asíncrona)
  const antes = JSON.parse(JSON.stringify(eng.state()));
  const texto = await exportar(db);

  const db2 = await abrirDB({ idb: new IDBFactory() });          // «teléfono nuevo»
  assert.equal(await importar(db2, texto) > 0, true);
  const { eng: eng2 } = await abrirMotor(db2, clock);
  assert.deepEqual(eng2.state().items, antes.items);
  const id = Object.keys(antes.items)[0];
  assert.equal(eng2.state().items[id].lt.avg, 1800);
  assert.equal(eng2.state().items[id].fd.length, 1);
  assert.equal(await db2.get('piezas:leccion-vista'), true);
  assert.equal((await leerHistorial(db2))[0].racha, 9);
});

test('tras vaciar la cola de escritura, la copia trae hasta la última respuesta (la interfaz vacía antes de exportar)', async () => {
  const clock = reloj(), db = await abrirDB({ idb: new IDBFactory() });
  const { eng, storage } = await abrirMotor(db, clock);
  practicar(eng, clock, 3, 1000);
  await storage.vaciar();
  const buena = JSON.parse(await exportar(db)).datos['motor:dg.piezas'];
  assert.ok(JSON.parse(buena).stats.answered === 3);
});

test('una copia dañada se rechaza y no toca nada del progreso actual', async () => {
  const clock = reloj(), db = await abrirDB({ idb: new IDBFactory() });
  const { eng, storage } = await abrirMotor(db, clock);
  practicar(eng, clock, 3, 1000); await storage.vaciar();
  const copia = JSON.parse(await exportar(db));
  copia.datos['motor:dg.piezas'] = copia.datos['motor:dg.piezas'].replace('"lt"', '"xx"');
  await assert.rejects(importar(db, JSON.stringify(copia)), (e) => e instanceof ErrorCopia && e.codigo === 'checksum');
  assert.equal(JSON.parse(await db.get('motor:dg.piezas')).stats.answered, 3);
});

test('el exportJSON del motor sigue funcionando (herramienta heredada, no usada por la interfaz)', async () => {
  const clock = reloj(), db = await abrirDB({ idb: new IDBFactory() });
  const { eng } = await abrirMotor(db, clock);
  practicar(eng, clock, 3, 1000);
  const t = eng.exportJSON(), e2 = (await abrirMotor(await abrirDB({ idb: new IDBFactory() }), clock)).eng;
  assert.equal(e2.importJSON(t).ok, true);
  assert.equal(e2.state().stats.answered, 3);
});
