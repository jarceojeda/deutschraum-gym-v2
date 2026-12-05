/* data/relativ.json: Relativpronomen (deklination, B1) generado por tools/gen-relativ.js; tabla s11-6 y su localización por la UI. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DG, dataset, datosV1 } from './helpers.js';
const R = datosV1('relativ.json'), { data, concepts } = dataset();
const FORM = { M: ['der', 'den', 'dem', 'dessen'], F: ['die', 'die', 'der', 'deren'], N: ['das', 'das', 'dem', 'dessen'], PL: ['die', 'die', 'denen', 'deren'] };

test('validan con el motor, NFC, ids únicos, ≥90 ítems, una sola opción válida', () => {
  const rep = DG.items.validate(DG.items.createStore(data.concat(R)), { concepts }); assert.deepEqual(rep.errors, []);
  assert.equal(new Set(R.map(i => i.id)).size, R.length); assert.ok(R.length >= 90);
  const t = JSON.stringify(R); assert.equal(t, t.normalize('NFC'));
  R.forEach(i => { assert.equal(i.options.length, 4); assert.equal(new Set(i.options).size, 4); assert.deepEqual(i.options.filter(o => i.accept.includes(o)), [i.answer]); assert.equal((i.prompt.match(/___/g) || []).length, 1); });
});
test('la respuesta sigue la tabla (género del antecedente × caso) y los cuatro casos y géneros aparecen', () => {
  const gen = { Der: 'M', Die: null, Das: 'N' }, cases = new Set(), gs = new Set();
  R.forEach(i => {
    const col = Object.keys(FORM).filter(g => FORM[g][['nominative', 'accusative', 'dative', 'genitive'].indexOf(i.case)] === i.answer);
    assert.ok(col.length >= 1, i.id); cases.add(i.case); col.forEach(c => gs.add(c));
    const art = i.prompt.split(' ')[0]; if (art === 'Der') assert.ok(col.includes('M'), i.id); if (art === 'Das') assert.ok(col.includes('N'), i.id);
  });
  assert.equal(cases.size, 4); assert.equal(gs.size, 4);
});
