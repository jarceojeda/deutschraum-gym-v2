// T9 · DISEÑO P6: el feedback diagnostica TU error (≤ 3 líneas, sin huecos) con plantillas por tipo de error; la rutina marca el paso que decidía.
import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnosticar, pasoDecisivo, textoFeedback, PASOS } from '../src/declinacion/diagnostico.js';
import { leerDoc } from './helpers.js';

const E = leerDoc('declinacion/ejercicios.json').items, feedback = leerDoc('declinacion/feedback.json').items;
const decisiones = leerDoc('declinacion/decision.json').items, dec = (it) => decisiones.find((d) => d.id === (it.meta.uso === 'articulo' ? 'dec-decl-articulo' : 'dec-decl-adjetivo'));
const equivocadas = (it) => it.options.filter((o) => o !== it.answer);

test('TODA opción equivocada de TODO ejercicio tiene diagnóstico de ≤ 3 líneas, sin huecos {x} y con la forma correcta y la traducción', () => {
  let n = 0;
  for (const it of E) for (const o of equivocadas(it)) {
    const t = textoFeedback(it, o, { feedback, decision: dec(it) }), lineas = t.split('\n');
    assert.ok(lineas.length <= 3, `${it.id}/${o}: ${lineas.length} líneas`);
    assert.doesNotMatch(t, /\{|\}|undefined|null/, `${it.id}/${o}: ${t}`);
    assert.ok(t.includes(`«${o}»`), `${it.id}/${o}: no nombra lo que elegiste`);
    assert.ok(t.includes(it.answer) && t.includes(it.translation), `${it.id}/${o}: falta la forma correcta o la traducción`);
    assert.ok(lineas[1].startsWith('¿'), `${it.id}/${o}: la línea 2 debe ser la pregunta que decide`);
    n++;
  }
  assert.ok(n >= 300, `se comprobaron ${n} errores`);
});
test('el paso que decide existe en la rutina del ejercicio y es coherente con el tipo de error', () => {
  for (const it of E) for (const o of equivocadas(it)) {
    const p = pasoDecisivo(it, o), { tipo } = diagnosticar(it, o);
    assert.ok(p >= 0 && p < dec(it).pasos.length, `${it.id}/${o}`);
    assert.equal(p, PASOS[it.meta.uso][tipo], `${it.id}/${o}`);
  }
  assert.equal(PASOS.articulo.caso, 0); assert.equal(PASOS.articulo.genero, 1);
  assert.equal(PASOS.adjetivo.grupo, 0); assert.equal(PASOS.adjetivo.caso, 1); assert.equal(PASOS.adjetivo.genero, 1); assert.equal(PASOS.adjetivo.terminacion, 2);
});
test('los cuatro tipos de error del adjetivo y los dos del artículo aparecen en los datos (no es todo del mismo tipo)', () => {
  const tipos = (uso) => new Set(E.filter((e) => e.meta.uso === uso).flatMap((e) => Object.values(e.meta.tipos).map((t) => t.t)));
  assert.deepEqual([...tipos('articulo')].sort(), ['caso', 'genero']);
  for (const t of ['grupo', 'caso', 'genero']) assert.ok(tipos('adjetivo').has(t), t);
});
test('ejemplos concretos: un error de caso, uno de género y uno de grupo se nombran con su causa', () => {
  const art = E.find((e) => e.answer === 'meinem' && e.meta.via === 'helfen');
  const caso = textoFeedback(art, art.options.find((o) => art.meta.tipos[o]?.t === 'caso'), { feedback, decision: dec(art) });
  assert.match(caso, /«helfen» lleva Dativ/); assert.match(caso, /Akkusativ|Nominativ/);
  const gen = textoFeedback(art, art.options.find((o) => art.meta.tipos[o]?.t === 'genero'), { feedback, decision: dec(art) });
  assert.match(gen, /es masculino \(der\)/); assert.match(gen, /«der Bruder»/);
  const adj = E.find((e) => e.meta.uso === 'adjetivo' && e.meta.grupo === 'strong' && e.meta.genero === 'm' && e.meta.caso === 'Nom');
  const grupo = adj.options.find((o) => adj.meta.tipos[o]?.t === 'grupo'); assert.ok(grupo, 'sin error de grupo');
  assert.match(textoFeedback(adj, grupo, { feedback, decision: dec(adj) }), /sin artículo/);
});
test('una opción desconocida lanza (nunca un feedback inventado)', () => {
  assert.throws(() => diagnosticar(E[0], 'zzz'), /opción desconocida/);
});
