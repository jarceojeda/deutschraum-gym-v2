// Diagnóstico del error en el modo Piezas (DISENO P6): qué elegiste → por qué no → la pregunta que decide → la forma correcta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leerDoc } from './helpers.js';
import { diagnosticar, textoFeedback } from '../src/piezas/diagnostico.js';

const items = leerDoc('preposiciones/ejercicios.json').items;
const fb = leerDoc('preposiciones/feedback.json').items;
const decision = leerDoc('preposiciones/decision.json').items[0];
const usos = leerDoc('preposiciones/usos.json').datos;
const ctx = { feedback: fb, decision, usos };
const item = (id) => items.find((i) => i.id === id);

test('preposición equivocada: dice qué elegiste, para qué sirve, la pregunta de función y la correcta', () => {
  const it = item('pz-mit-dem-bus');
  const eleg = Object.keys(it.meta.tipos).find((p) => it.meta.tipos[p].t === 'prep');
  assert.equal(diagnosticar(it, eleg).tipo, 'prep');
  const t = textoFeedback(it, eleg, ctx);
  assert.ok(t.includes(`«${eleg}»`), t);
  assert.ok(t.includes('«mit dem Bus»'), t);
  assert.ok(t.includes(decision.pasos[0]), 'usa la 1.ª pregunta de la rutina: ' + t);
  assert.ok(t.split('\n').length <= 3, t);
});

test('artículo equivocado: nombra el caso que pide la preposición y el género del sustantivo', () => {
  const it = item('pz-mit-dem-bus');
  const eleg = Object.keys(it.meta.tipos).find((p) => it.meta.tipos[p].t === 'forma');
  assert.equal(diagnosticar(it, eleg).tipo, 'forma');
  const t = textoFeedback(it, eleg, ctx);
  assert.match(t, /Dativ/); assert.match(t, /masculino/); assert.ok(t.includes('«Bus»'), t);
  assert.ok(t.includes(decision.pasos[2]), t);
});

test('wo / wohin: contrasta dónde estás (Dativ) con adónde vas (Akkusativ)', () => {
  const it = item('pz-ins-kino');
  assert.equal(it.answer, 'ins Kino');
  const t = textoFeedback(it, 'im Kino', ctx);
  assert.match(t, /dónde estás \(Dativ\)/); assert.match(t, /adónde vas \(Akkusativ\)/); assert.ok(t.includes('«ins Kino»'), t);
  const it2 = item('pz-im-kino');
  assert.match(textoFeedback(it2, 'ins Kino', ctx), /pide dónde estás \(Dativ\)/);
});

test('una opción desconocida lanza (nunca se inventa un diagnóstico)', () => {
  assert.throws(() => diagnosticar(item('pz-mit-dem-bus'), 'zzz'), /opción/);
});

test('el feedback no deja huecos {x} ni salta de 3 líneas para NINGUNA opción equivocada de las 214 piezas', () => {
  let n = 0;
  for (const it of items) for (const eleg of Object.keys(it.meta.tipos)) {
    const t = textoFeedback(it, eleg, ctx); n++;
    assert.ok(!/[{}]/.test(t), `${it.id}/${eleg}: ${t}`);
    assert.ok(t.split('\n').length <= 3, `${it.id}/${eleg}`);
    assert.ok(t.includes(`«${eleg}»`) && t.includes(`«${it.answer}»`), `${it.id}/${eleg}: ${t}`);
    assert.equal(t, t.normalize('NFC'));
  }
  assert.equal(n, items.length * 3);
});

test('«vor» de tiempo sólo admite Dativ: «vor das Essen» es un error de artículo, no de wo/wohin', () => {
  for (const id of ['pz-vor-dem-essen', 'pz-vor-dem-unterricht']) {
    const it = item(id), otro = Object.keys(it.meta.tipos).find((p) => /^vor (das|den) /.test(p));
    assert.equal(it.meta.tipos[otro].t, 'forma', id);
    assert.doesNotMatch(textoFeedback(it, otro, ctx), /adónde vas/);
  }
});

test('un distractor de otra preposición con plural usa el plural correcto («für die Kinder», no «die Kindern»)', () => {
  const it = item('pz-von-den-kindern');
  assert.ok(Object.keys(it.meta.tipos).some((p) => /^für die Kinder$/.test(p)), Object.keys(it.meta.tipos).join());
  assert.ok(!Object.entries(it.meta.tipos).some(([p, t]) => t.t === 'prep' && /die Kindern/.test(p)), 'los distractores de otra preposición no enseñan formas agramaticales');
});
