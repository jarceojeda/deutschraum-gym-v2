/* Guardia común: ningún ítem de ningún archivo de data/ pierde su enunciado (el validador del motor no lo exige; la UI sí lo necesita). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { indice, leerDoc } from './helpers.js';
test('todos los ítems de content/**/*.json (salvo pares mínimos y artikel, que usa el lema) tienen prompt de texto y respuesta', () => {
  indice().filter(e => e.kind === 'items').forEach(e => {
    const f = e.archivo;
    leerDoc(f).items.forEach(i => {
      if (i.module === 'artikel') { assert.ok(i.lemma && i.answer, f + ' ' + i.id); return; }   // artikel se enuncia con el lema
      if (i.type === 'minimal-pair') { assert.ok(i.wo && i.wohin, f + ' ' + i.id); return; }
      assert.ok(typeof i.prompt === 'string' && i.prompt.length >= 1, f + ' ' + i.id + ' sin prompt');
      assert.ok(typeof i.answer === 'string' && i.answer.length > 0, f + ' ' + i.id + ' sin answer');
    });
  });
});
