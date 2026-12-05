// T2 · content/preposiciones/: cobertura de las listas cerradas, una sola opción válida, coherencia pieza↔ejercicio y que el motor lo sirva.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DG, leerDoc, memStorage, manualClock } from './helpers.js';
import { validarArchivo } from '../src/contenido/esquemas.js';
import { generar } from '../tools/gen-piezas.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const piezas = leerDoc('preposiciones/piezas.json').items;
const ejercicios = leerDoc('preposiciones/ejercicios.json').items;
const porId = new Map(piezas.map((p) => [p.id, p]));

test('hay ≥ 200 piezas y cada una tiene su ejercicio con el mismo id', () => {
  assert.ok(piezas.length >= 200, String(piezas.length));
  assert.equal(ejercicios.length, piezas.length);
  assert.equal(new Set(piezas.map((p) => p.de)).size, piezas.length, 'piezas repetidas');
  for (const e of ejercicios) {
    const p = porId.get(e.id); assert.ok(p, 'ejercicio sin pieza: ' + e.id);
    assert.equal(e.answer, p.de); assert.equal(e.meta.chunk, p.id); assert.equal(e.level, p.nivel);
  }
});

test('listas cerradas completas: 9 de Dativ, Akkusativ, las 9 de dos vías (con pares wo/wohin) y las contracciones', () => {
  const bases = (g) => new Set(piezas.filter((p) => p.tags.includes(g)).map((p) => p.tags[0]));
  for (const b of ['aus', 'außer', 'bei', 'mit', 'nach', 'seit', 'von', 'zu', 'gegenüber']) assert.ok(bases('dativ').has(b), 'falta Dativ: ' + b);
  for (const b of ['durch', 'für', 'gegen', 'ohne', 'um']) assert.ok(bases('akkusativ').has(b), 'falta Akkusativ: ' + b);
  assert.ok(piezas.some((p) => p.tags[0] === 'bis' && /^bis zu(m|r) /.test(p.de)), 'falta bis (bis zum / bis zur)');
  for (const b of ['an', 'auf', 'hinter', 'in', 'neben', 'über', 'unter', 'vor', 'zwischen']) {
    const dv = piezas.filter((p) => p.tags[0] === b && p.tags.includes('dos-vias'));
    assert.ok(dv.some((p) => p.tags.includes('wo')) && dv.some((p) => p.tags.includes('wohin')), 'faltan wo y wohin de ' + b);
    // un par: el mismo sustantivo en Dativ (wo) y en Akkusativ (wohin)
    const sust = (p) => p.de.split(' ').slice(2).join(' ');
    assert.ok(dv.some((p) => p.tags.includes('wo') && dv.some((q) => q.tags.includes('wohin') && sust(q).replace(/n$/, '') === sust(p).replace(/n$/, ''))), 'sin par wo/wohin de ' + b);
  }
  for (const c of ['zum', 'zur', 'im', 'am', 'ins', 'ans', 'beim', 'vom']) assert.ok(piezas.some((p) => p.prep === c && p.tags.includes('contraccion')), 'falta la contracción ' + c);
  for (const p of piezas) assert.ok(p.caso === 'Dat' || p.caso === 'Akk', p.id);
});

test('cada ejercicio: 4 opciones distintas, UNA sola válida, un solo hueco y frase completa', () => {
  for (const e of ejercicios) {
    assert.equal(e.options.length, 4, e.id); assert.equal(new Set(e.options).size, 4, e.id);
    assert.deepEqual(e.accept, [e.answer], e.id); assert.equal(e.options.filter((o) => e.accept.includes(o)).length, 1, e.id);
    assert.equal((e.prompt.match(/___/g) || []).length, 1, e.id);
    const frase = e.prompt.replace('___', e.answer);
    assert.ok(!/\s{2}|\s[.,!?]/.test(frase), `${e.id}: ${frase}`);
    assert.ok(e.translation && e.hint.startsWith('Pista: «'), e.id);
    assert.deepEqual(Object.keys(e.meta.tipos).sort(), e.options.filter((o) => o !== e.answer).sort(), e.id);
    for (const t of Object.values(e.meta.tipos)) assert.ok(['prep', 'forma', 'wo-wohin'].includes(t.t), e.id);
    // dos vías → siempre hay el distractor wo/wohin (el otro caso); el resto → el artículo equivocado
    const tipos = Object.values(e.meta.tipos).map((t) => t.t);
    const temporal = e.meta.base === 'vor' && /^antes /.test(porId.get(e.id).es); // «vor» de tiempo sólo admite Dativ
    if (porId.get(e.id).tags.includes('dos-vias')) assert.ok(tipos.includes(temporal ? 'forma' : 'wo-wohin'), e.id);
  }
});

test('niveles: cada uno tiene ≥ 12 ejercicios (pool del motor) y todo está en NFC', () => {
  for (const n of ['A1', 'A2', 'B1']) assert.ok(ejercicios.filter((e) => e.level === n).length >= 12, n);
  for (const f of ['piezas', 'ejercicios', 'feedback', 'decision', 'leccion', 'usos']) {
    const t = fs.readFileSync(path.join('content', 'preposiciones', f + '.json'), 'utf8'); assert.equal(t, t.normalize('NFC'), f);
  }
  assert.ok(/[äöüß]/.test(JSON.stringify(ejercicios)));
});

test('feedback, rutina de decisión (3 preguntas) y minilección (≤ 30 s) validan con 0 errores', () => {
  for (const f of ['feedback', 'decision', 'leccion']) assert.deepEqual(validarArchivo(leerDoc(`preposiciones/${f}.json`)), [], f);
  assert.equal(leerDoc('preposiciones/decision.json').items[0].pasos.length, 3);
  assert.equal(leerDoc('preposiciones/feedback.json').items.length, 3);
});

test('el índice declara los 6 archivos como propios y sin núcleo; los ids no chocan con la v1', () => {
  const idx = leerDoc('index.json').archivos.filter((e) => e.tema === 'preposiciones');
  assert.deepEqual(idx.map((e) => e.archivo.split('/')[1]).sort(), ['decision.json', 'ejercicios.json', 'feedback.json', 'leccion.json', 'piezas.json', 'usos.json']);
  assert.ok(idx.every((e) => e.propio && !e.nucleo));
  assert.ok(ejercicios.every((e) => e.id.startsWith('pz-')));
});

test('el generador es reproducible: la tabla produce exactamente content/preposiciones/', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-'));
  try {
    const antes = Object.fromEntries(fs.readdirSync('content/preposiciones').map((f) => [f, fs.readFileSync(path.join('content/preposiciones', f), 'utf8')]));
    const idx = fs.readFileSync('content/index.json', 'utf8');
    generar();
    for (const f of Object.keys(antes)) assert.equal(fs.readFileSync(path.join('content/preposiciones', f), 'utf8'), antes[f], f);
    assert.equal(fs.readFileSync('content/index.json', 'utf8'), idx, 'index.json');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('el motor sirve sólo las piezas: una serie completa, y un fallo vuelve a salir en la misma serie', () => {
  const eng = DG.engine.createEngine({ data: ejercicios, storage: memStorage(), clock: manualClock(), rng: DG.rng.create(7) });
  assert.deepEqual(eng.validate().errors.filter((e) => e.code !== 'pool-too-small'), []);
  const s = eng.startSession({ modules: ['praepositionen'], size: 10, mode: 'touch' });
  assert.equal(s.length(), 10);
  const v = s.view(); assert.equal(v.input, 'choice'); assert.equal(v.options.length, 4);
  const id = s.currentItem().id, malo = v.options.find((o) => o !== s.currentItem().answer);
  const r = s.answer(malo); assert.equal(r.evaluation.correct, false); assert.equal(r.retryScheduled, true);
  let vuelve = false;
  while (!s.done()) { if (s.currentItem().id === id) vuelve = true; s.answer(s.currentItem().answer); }
  assert.ok(vuelve, 'la pieza fallada vuelve a aparecer en la serie');
  assert.ok(s.finish().answered >= 10);
});
