// T7 · diagnóstico (DISENO P6): TODAS las opciones equivocadas de TODOS los ejercicios producen feedback de ≤ 3 líneas, sin huecos, con la pregunta que decide y la forma correcta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leerDoc } from './helpers.js';
import { textoFeedback, diagnosticar, pasoDecisivo, PASOS } from '../src/pasado/diagnostico.js';

const feedback = leerDoc('pasado/feedback.json').items, decisiones = leerDoc('pasado/decision.json').items;
const todos = ['ejercicios', 'conjugar', 'moldes'].flatMap((f) => leerDoc(`pasado/${f}.json`).items);
const decisionDe = (e) => decisiones.find((d) => d.id === (e.meta.rutina === 'moldes-pasado' ? 'dec-moldes-pasado' : `dec-${e.meta.rutina}`));

test('todas las opciones equivocadas tienen feedback ≤ 3 líneas, sin huecos, con la pregunta decisiva y la forma correcta', () => {
  let n = 0;
  for (const e of todos) {
    const dec = decisionDe(e); assert.ok(dec, e.id);
    for (const o of Object.keys(e.meta.tipos)) {
      const t = textoFeedback(e, o, { feedback, decision: dec }); n++;
      assert.ok(t.split('\n').length <= 3, `${e.id}: ${t}`); assert.ok(!/[{}]|undefined|null/.test(t), `${e.id}: ${t}`);
      assert.ok(t.includes(dec.pasos[pasoDecisivo(e, o)]), `${e.id}: falta la pregunta que decide`); assert.ok(t.includes(e.answer), `${e.id}: falta la forma correcta`);
      assert.ok(t.includes(o), `${e.id}: no nombra lo que elegiste`);
    }
  }
  assert.ok(n > 3000, String(n));
});

test('cada tipo de error lleva a la pregunta correcta de su rutina', () => {
  const e = (id) => todos.find((x) => x.id === id), tipoDe = (it, t) => Object.entries(it.meta.tipos).find(([, v]) => v.t === t)[0];
  const aux = e('pas-pieza-fahren'), tiempo = aux, ger = e('pas-ger-01'), conjP = e('pas-conj-pres-fahren-2'), conjF = e('pas-conj-perf-fahren-3');
  assert.equal(pasoDecisivo(aux, tipoDe(aux, 'auxiliar')), 1);   // ¿me muevo o cambio de estado?
  assert.equal(pasoDecisivo(tiempo, tipoDe(tiempo, 'tiempo')), 0);   // ¿es uno de los 7 o Perfekt?
  assert.equal(pasoDecisivo(aux, tipoDe(aux, 'participio')), 2);   // ¿lleva ge-?
  assert.equal(pasoDecisivo(ger, tipoDe(ger, 'gerundio')), 1); assert.equal(pasoDecisivo(ger, tipoDe(ger, 'ahora')), 0);
  assert.equal(pasoDecisivo(conjP, tipoDe(conjP, 'vocal')), 1); assert.equal(pasoDecisivo(conjP, tipoDe(conjP, 'persona')), 0); assert.equal(pasoDecisivo(conjF, tipoDe(conjF, 'auxiliar')), 2);
  const siete = e('pas-siete-haben-1'); assert.equal(pasoDecisivo(siete, tipoDe(siete, 'persona')), 0); assert.equal(pasoDecisivo(siete, tipoDe(siete, 'mezcla')), 0);
  for (const [r, mapa] of Object.entries(PASOS)) for (const p of Object.values(mapa)) assert.ok(p >= 0 && p < decisiones.find((d) => d.id === (r === 'moldes-pasado' ? 'dec-moldes-pasado' : `dec-${r}`)).pasos.length, r);
});

test('el feedback dice lo concreto: el auxiliar correcto y su porqué, la regla del participio y el calco del gerundio', () => {
  const dec = (id) => decisiones.find((d) => d.id === id), ctx = (id) => ({ feedback, decision: dec(id) }), it = (id) => todos.find((x) => x.id === id);
  const a = it('pas-aux-fahren'), t1 = textoFeedback(a, 'habe', ctx('dec-pasado'));
  assert.match(t1, /«bin»/); assert.match(t1, /te mueves o cambias de estado/);
  const p = it('pas-part-einkaufen'), t2 = textoFeedback(p, 'einkauft', ctx('dec-pasado')); assert.match(t2, /falta el ge-/); assert.match(t2, /ein·ge·kauft/);
  const q = it('pas-part-besuchen'), t3 = textoFeedback(q, 'gebesucht', ctx('dec-pasado')); assert.match(t3, /sobra el ge-/);
  const g = it('pas-ger-02'), t4 = textoFeedback(g, 'bin arbeitend', ctx('dec-gerundio')); assert.match(t4, /no existe el gerundio/);
  const z = it('pas-pieza-kaufen'), t5 = textoFeedback(z, 'kaufte ich einen Kaffee', ctx('dec-pasado')); assert.match(t5, /Perfekt/); assert.match(t5, /7 verbos/);
  assert.throws(() => diagnosticar(a, 'zzz'), /opción desconocida/);
});
