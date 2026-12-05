/* data/wortschatz-beyond.json: vocabulario B2/C1 de las clases («Más allá del B1», opcional). Sólo palabra + significado, sin ejemplos de clase. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DG, dataset, datosV1 } from './helpers.js';
const D = datosV1, B = D('wortschatz-beyond.json'), W = D('wortschatz.json'), { data, concepts } = dataset();
test('validan con el motor junto al Wortschatz normal, NFC, ids únicos, sin repetir palabras del A1–B1 y con una sola opción válida', () => {
  const rep = DG.items.validate(DG.items.createStore(data.concat(W, B)), { concepts }); assert.deepEqual(rep.errors, []);
  assert.equal(new Set(B.map(i => i.id)).size, B.length); const t = JSON.stringify(B); assert.equal(t, t.normalize('NFC'));
  const base = new Set(W.map(i => String(i.lemma).toLowerCase())); assert.equal(B.filter(i => base.has(String(i.lemma).toLowerCase())).length, 0);
  B.forEach(i => { if (i.options.length) assert.deepEqual(i.options.filter(o => i.accept.includes(o)), [i.answer], i.id); });
  assert.deepEqual([...new Set(B.map(i => i.skill))].sort(), ['de-es', 'es-de', 'produccion']);
});
