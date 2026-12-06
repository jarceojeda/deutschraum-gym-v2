// T5a · content/verbos-dativ/: lista cerrada de 15 verbos, piezas que empiezan por el verbo, una sola opción válida, feedback por tipo y generador reproducible.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { leerDoc } from './helpers.js';
import { validarArchivo } from '../src/contenido/esquemas.js';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../src/verbos/diagnostico.js';
import { construir } from '../tools/gen-verbos-dativ.js';
import { VERBOS, AKK_VERBOS } from '../tools/verbos-dativ-datos.js';

const piezas = leerDoc('verbos-dativ/piezas.json').items, ejercicios = leerDoc('verbos-dativ/ejercicios.json').items;
const ctx = { feedback: leerDoc('verbos-dativ/feedback.json').items, decision: leerDoc('verbos-dativ/decision.json').items[0] };

test('lista cerrada de 15 verbos con Dativ, cada uno con 2 piezas que empiezan por el verbo (no por una preposición)', () => {
  assert.equal(VERBOS.length, 15);
  const dat = piezas.filter((p) => p.caso === 'Dat');
  for (const v of ['helfen', 'danken', 'gefallen', 'gehören', 'antworten', 'gratulieren', 'passen', 'schmecken', 'fehlen']) assert.ok(dat.some((p) => p.lema === v), v);
  for (const [l] of VERBOS) assert.equal(dat.filter((p) => p.lema === l).length, 2, l);
  assert.deepEqual(validarArchivo(leerDoc('verbos-dativ/piezas.json')), []);
  for (const p of piezas) { assert.ok(!('prep' in p)); assert.ok(p.de.startsWith(p.verbo + ' '), p.id); }
  assert.equal(piezas.length, ejercicios.length);
});

test('T8b: 15 verbos muy frecuentes con Akkusativ mezclados con los de Dativ (2 piezas cada uno), ninguno repetido entre las dos listas', () => {
  assert.equal(AKK_VERBOS.length, 15);
  const akk = piezas.filter((p) => p.caso === 'Akk');
  for (const [l] of AKK_VERBOS) assert.equal(akk.filter((p) => p.lema === l).length, 2, l);
  for (const v of ['besuchen', 'kaufen', 'sehen', 'brauchen']) assert.ok(akk.some((p) => p.lema === v), v);
  assert.equal(akk.length, 30); assert.equal(piezas.length - akk.length, 30);
  const dat = new Set(VERBOS.map(([l]) => l)); for (const [l] of AKK_VERBOS) assert.ok(!dat.has(l), `${l} está en las dos listas`);
  for (const e of ejercicios.filter((x) => x.meta.caso === 'Akk')) {
    assert.equal(e.skill, 'verbo-akkusativ'); assert.ok(e.explanation.includes('Akkusativ'), e.id);
    const g = piezas.find((p) => p.id === e.id).genero, primera = e.meta.objeto.split(' ')[0].replace(/^mehr$/, e.meta.objeto.split(' ')[1]);
    if (g === 'm') assert.ok(/en$/.test(e.meta.objeto.split(' ')[0]) || /^(den|einen)$/.test(primera), `${e.id}: el masculino en Akkusativ termina en -en: ${e.meta.objeto}`);
    if (g === 'f') assert.ok(/e$/.test(e.meta.objeto.split(' ')[0]), `${e.id}: el femenino en Akkusativ no cambia (die/eine/-e): ${e.meta.objeto}`);
  }
});

test('cada ejercicio: 4 opciones distintas, UNA válida, un hueco, y tipos de error para las otras 3', () => {
  for (const e of ejercicios) {
    assert.equal(e.options.length, 4); assert.equal(new Set(e.options).size, 4, e.id);
    assert.deepEqual(e.accept, [e.answer]); assert.equal((e.prompt.match(/___/g) || []).length, 1, e.id);
    assert.deepEqual(Object.keys(e.meta.tipos).sort(), e.options.filter((o) => o !== e.answer).sort(), e.id);
    assert.deepEqual(Object.values(e.meta.tipos).map((t) => t.t).sort(), ['caso', 'forma', 'verbo'], e.id);
    assert.ok(/^[a-z0-9_.:-]+$/.test(e.id), e.id);
  }
  assert.ok(/[äöüß]/.test(JSON.stringify(ejercicios)));
});

test('feedback: ≤ 3 líneas, sin huecos, con la pregunta que decide y la forma correcta', () => {
  for (const e of ejercicios) for (const o of Object.keys(e.meta.tipos)) {
    const t = textoFeedback(e, o, ctx), tipo = diagnosticar(e, o).tipo;
    assert.ok(t.split('\n').length <= 3, t); assert.ok(!/[{}]/.test(t), t);
    assert.ok(t.includes(ctx.decision.pasos[PASO_DECISIVO[tipo]]), t); assert.ok(t.includes(e.answer), t);
  }
  assert.equal(ctx.decision.pasos.length, 3);
});

test('minilección ≤ 30 s, todo en NFC y el índice declara los 5 archivos', () => {
  const L = leerDoc('verbos-dativ/leccion.json').items[0];
  assert.ok((L.texto + L.ejemplos.map((e) => e.de + e.es).join(' ')).split(/\s+/).length <= 130);
  for (const f of ['piezas', 'ejercicios', 'feedback', 'decision', 'leccion']) { const t = fs.readFileSync(path.join('content/verbos-dativ', f + '.json'), 'utf8'); assert.equal(t, t.normalize('NFC'), f); }
  const idx = leerDoc('index.json').archivos.filter((e) => e.tema === 'verbos-dativ');
  assert.deepEqual(idx.map((e) => e.archivo.split('/')[1]).sort(), ['decision.json', 'ejercicios.json', 'feedback.json', 'leccion.json', 'piezas.json']);
});

test('el generador es reproducible: produce exactamente content/verbos-dativ/', () => {
  for (const [f, t] of Object.entries(construir())) assert.equal(fs.readFileSync(path.join('content/verbos-dativ', f), 'utf8'), t, f);
});
