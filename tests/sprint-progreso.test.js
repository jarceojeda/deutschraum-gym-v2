// T3 · funciones puras del Sprint y del panel «Mi progreso».
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { TAM_SPRINT, rachaMaxima, resumenSprint, segundos, guardarSprint, leerHistorial, mejorMedia, comparar } from '../src/piezas/sprint.js';
import { temasPiezas, progresoPorTema, piezasLentas } from '../src/piezas/progreso.js';
import { leerDoc, memStorage, DG } from './helpers.js';

const L = (...xs) => xs.map(([correct, ms], i) => ({ id: 'x' + i, correct, ms }));

test('un Sprint son 20 elecciones', () => assert.equal(TAM_SPRINT, 20));

test('racha = más larga de aciertos seguidos', () => {
  assert.equal(rachaMaxima(L([1, 1], [1, 1], [0, 1], [1, 1], [1, 1], [1, 1], [0, 1])), 3);
  assert.equal(rachaMaxima([]), 0);
  assert.equal(rachaMaxima(L([0, 1], [0, 1])), 0);
});

test('resumen: aciertos, media, racha, rápidas y lentas (sólo cuentan las respuestas con tiempo)', () => {
  const r = resumenSprint(L([1, 1000], [1, 5000], [0, 2000], [1, null]), { fastMs: 4000 });
  assert.equal(r.n, 4); assert.equal(r.aciertos, 3); assert.equal(r.conTiempo, 3);
  assert.equal(r.mediaMs, Math.round((1000 + 5000 + 2000) / 3));
  assert.equal(r.racha, 2); assert.equal(r.rapidas, 1);
  assert.deepEqual(r.lentas.map((x) => x.id), ['x1']);
  assert.equal(resumenSprint([], { fastMs: 4000 }).mediaMs, null);
});

test('segundos: formato chileno con coma y un decimal', () => {
  assert.equal(segundos(2340), '2,3 s'); assert.equal(segundos(10000), '10,0 s'); assert.equal(segundos(null), '—');
});

test('historial: se guarda en IndexedDB, conserva sólo los últimos 30 y se lee de vuelta', async () => {
  const almacen = await abrirDB({ idb: new IDBFactory() });
  assert.deepEqual(await leerHistorial(almacen), []);
  for (let i = 0; i < 33; i++) await guardarSprint(almacen, { n: 20, aciertos: 15, mediaMs: 3000 + i, racha: 4, rapidas: 9, conTiempo: 20 }, () => 1000 + i);
  const h = await leerHistorial(almacen);
  assert.equal(h.length, 30); assert.equal(h[29].mediaMs, 3032); assert.equal(h[0].mediaMs, 3003);
});

test('un historial dañado no rompe la app', async () => {
  const almacen = await abrirDB({ idb: new IDBFactory() });
  await almacen.set('sprint:historial', 'basura');
  assert.deepEqual(await leerHistorial(almacen), []);
});

test('mejorMedia sólo mira Sprints con ≥ 90 % de aciertos; comparar con el anterior', () => {
  const h = [{ n: 20, aciertos: 10, mediaMs: 1000 }, { n: 20, aciertos: 19, mediaMs: 3500 }, { n: 20, aciertos: 20, mediaMs: 3000 }];
  assert.equal(mejorMedia(h), 3000);
  assert.equal(mejorMedia([{ n: 20, aciertos: 5, mediaMs: 900 }]), null);
  assert.deepEqual(comparar({ mediaMs: 2500 }, [{ mediaMs: 3000 }]), { anteriorMs: 3000, difMs: -500 });
  assert.equal(comparar({ mediaMs: 2500 }, []), null);
});

const ejercicios = leerDoc('preposiciones/ejercicios.json').items;

test('temas: Dativ + Akkusativ cubren todas las piezas sin repetir', () => {
  const t = temasPiezas(ejercicios);
  assert.deepEqual(t.map((x) => x.id), ['todas', 'Dat', 'Akk']);
  assert.equal(t[0].ids.length, ejercicios.length);
  assert.equal(t[1].ids.length + t[2].ids.length, ejercicios.length);
  assert.ok(t.every((x) => x.nombre.length > 3));
});

test('progreso por tema: sin práctica no hay media ni «dominado»; con práctica sale el tiempo real', () => {
  const clock = (() => { let t = new Date(2026, 0, 10, 12).getTime(); return { now: () => t, advance: (ms) => { t += ms; } }; })();
  const eng = DG.engine.createEngine({ data: ejercicios, storage: memStorage(), clock, rng: DG.rng.create(3) });
  let p = progresoPorTema(eng, ejercicios);
  assert.ok(p.every((x) => x.mediaMs === null && x.dominados === 0 && x.conDatos === 0));
  assert.equal(p[0].total, ejercicios.length);
  const s = eng.startSession({ modules: ['praepositionen'], size: 5, retries: false });
  while (!s.done()) { const v = s.view(); const it = ejercicios.find((e) => e.id === v.id); clock.advance(2000); s.answer(it.answer); }
  s.finish();
  p = progresoPorTema(eng, ejercicios);
  assert.equal(p[0].conDatos, 5); assert.equal(p[0].mediaMs, 2000); assert.equal(p[0].dominados, 0);
  assert.equal(p[1].conDatos + p[2].conDatos, 5);
});

test('piezasLentas: las de mayor tiempo medio primero, sólo con ≥ 2 respuestas, y limitadas', () => {
  const eng = { state: () => ({ items: {
    [ejercicios[0].id]: { lt: { n: 3, avg: 6000 } }, [ejercicios[1].id]: { lt: { n: 2, avg: 9000 } },
    [ejercicios[2].id]: { lt: { n: 1, avg: 20000 } }, [ejercicios[3].id]: { lt: { n: 5, avg: 3000 } } } }) };
  const l = piezasLentas(eng, ejercicios, 2);
  assert.deepEqual(l.map((x) => x.id), [ejercicios[1].id, ejercicios[0].id]);
  assert.equal(l[0].mediaMs, 9000); assert.equal(l[0].pieza, ejercicios[1].answer);
  assert.deepEqual(piezasLentas({ state: () => ({ items: {} }) }, ejercicios), []);
});
