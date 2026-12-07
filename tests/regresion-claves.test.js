// Paso 2 del roadmap (R02 · G-B02, C-B01 L3, C-B15): claves y reglas que enseñan alemán correcto.
// Por cada clave cambiada: una alternativa válida que pasa y un error cercano que falla.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './helpers.js';
import Ev from '../src/engine/evaluator.js';
import Items from '../src/engine/items.js';
import { aplicar } from '../tools/correcciones-2026-12.js';

const idx = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/index.json'), 'utf8'));
const crudos = [];
for (const a of idx.archivos) if (a.kind === 'items') crudos.push(...JSON.parse(fs.readFileSync(path.join(RAIZ, 'content', a.archivo), 'utf8')).items);
const store = Items.createStore(crudos);
const it = (id) => { const x = store.byId[id]; assert.ok(x, 'falta ' + id); return x; };
const pasa = (id, r, mode = 'write') => Ev.evaluate(it(id), r, { mode }).verdict === 'correct';

test('sb2-001: «Heute bleibe ich …» pasa; «Heute ich bleibe …» y la forma canónica rota fallan', () => {
  assert.ok(pasa('sb2-001', 'Ich bleibe heute zu Hause, weil ich krank bin.'));
  assert.ok(pasa('sb2-001', 'Heute bleibe ich zu Hause, weil ich krank bin.'));
  assert.ok(!pasa('sb2-001', 'Heute ich bleibe zu Hause, weil ich krank bin.'));
  assert.ok(!pasa('sb2-001', 'Ich bleibe heute zu Hause, weil ich bin krank.'));
});

test('ordenar con adverbio de tiempo: también vale empezar por él (V2), nunca «Heute ich …»', () => {
  assert.ok(pasa('sb-t06', 'Heute habe ich gearbeitet.'));
  assert.ok(!pasa('sb-t06', 'Heute ich habe gearbeitet.'));
  assert.ok(pasa('sb-286', 'Heute Abend packe ich meinen Koffer.'));
  assert.ok(!pasa('sb-286', 'Heute packe ich Abend meinen Koffer.'));
});

test('die Bank: «Banken» y «Bänke» pasan; «Banke» falla', () => {
  const id = 'gx-art-pl-noun-die-bank-banco';
  assert.ok(pasa(id, 'Banken')); assert.ok(pasa(id, 'Bänke')); assert.ok(!pasa(id, 'Banke'));
});

test('piezas de pasado: la pista pide Perfekt (así «fuhr» no es una respuesta defendible)', () => {
  const x = it('pas-pieza-fahren');
  assert.match(x.hint, /Perfekt/); assert.doesNotMatch(x.hint, /al hablar/);
  assert.ok(!pasa('pas-pieza-fahren', 'fuhr ich nach Leipzig', 'touch'));
  assert.ok(pasa('pas-pieza-fahren', 'bin ich nach Leipzig gefahren', 'touch'));
});

test('ningún texto visible enseña las reglas falsas de la auditoría', () => {
  const visibles = [];
  for (const x of crudos) visibles.push(x.explanation || '', x.hint || '');
  const lec = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/preposiciones/leccion.json'), 'utf8')).items;
  for (const l of lec) visibles.push(l.texto || '');
  const todo = visibles.join('\n');
  assert.doesNotMatch(todo, /con tiempo, siempre Dativ/);
  assert.doesNotMatch(todo, /movimiento\) → Akkusativ/);
  assert.doesNotMatch(todo, /va siempre en 2\.ª posición/);
  assert.doesNotMatch(todo, /al hablar va solo en Präteritum/);
});

test('las correcciones son idempotentes: aplicarlas al contenido actual no cambia nada', () => {
  const copia = structuredClone(crudos);
  aplicar(copia, () => {});
  assert.deepEqual(copia, crudos);
});
