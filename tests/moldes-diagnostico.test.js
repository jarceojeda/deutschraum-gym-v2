// Feedback diagnóstico de Moldes (DISEÑO P6): qué elegiste → la pregunta que decide → la forma correcta, en ≤ 3 líneas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../src/moldes/diagnostico.js';
import { leerDoc } from './helpers.js';

const feedback = leerDoc('moldes/feedback.json').items, decisiones = leerDoc('moldes/decision.json').items;
const items = [...leerDoc('moldes/ejercicios-donde.json').items, ...leerDoc('moldes/ejercicios-conectores.json').items];
const ctxDe = (e) => ({ feedback, decision: decisiones.find((d) => d.id === (e.meta.uso === 'donde' ? 'dec-moldes-donde' : 'dec-moldes-conectores')) });
const el = (id) => items.find((e) => e.id === id);

test('error de caso (wo/wohin): dice qué caso elegiste, qué pide el verbo y la forma correcta', () => {
  assert.equal(textoFeedback(el('mol-in-wo-park'), 'den Park', ctxDe(el('mol-in-wo-park'))),
    'Elegiste «den Park», que lleva Akkusativ; aquí el verbo dice dónde está algo (¿wo?) y eso pide Dativ.\n¿Qué dice el verbo: dónde está algo (¿wo?) o hacia dónde lo llevo (¿wohin?)?\nCorrecto: «dem Park».');
  assert.equal(textoFeedback(el('mol-auf-wohin-tisch'), 'dem Tisch', ctxDe(el('mol-auf-wohin-tisch'))).split('\n')[0],
    'Elegiste «dem Tisch», que lleva Dativ; aquí el verbo lleva algo a un lugar nuevo (¿wohin?) y eso pide Akkusativ.');
});

test('error de forma: nombra el género del sustantivo y el artículo que le toca (y la -n del plural en Dativ)', () => {
  assert.equal(textoFeedback(el('mol-in-wohin-kueche'), 'den Küche', ctxDe(el('mol-in-wohin-kueche'))),
    '«den Küche» no cabe aquí: «Küche» es femenino y en Akkusativ lleva «die».\n¿Qué género tiene el sustantivo: der, die, das o plural?\nCorrecto: «die Küche».');
  assert.match(textoFeedback(el('mol-in-wo-berge'), 'den Berge', ctxDe(el('mol-in-wo-berge'))), /«Bergen» es plural y en Dativ lleva «den» y el sustantivo termina en -n\./);
});

test('error de orden (conectores): dice qué hiciste mal y qué hace el conector con el verbo', () => {
  assert.equal(textoFeedback(el('mol-weil-fiesta-01'), 'ich bin krank', ctxDe(el('mol-weil-fiesta-01'))),
    'Elegiste «ich bin krank»: dejaste el verbo en segundo lugar (se oye en la calle, pero aquí vale la forma escrita).\n¿Qué hace «weil» con el verbo de su frase?\nCorrecto: «ich krank bin», porque «weil» manda el verbo al final de su frase.');
  assert.match(textoFeedback(el('mol-denn-fiesta-01'), 'ich krank bin', ctxDe(el('mol-denn-fiesta-01'))), /mandaste el verbo al final/);
  assert.match(textoFeedback(el('mol-denn-fiesta-01'), 'bin ich krank', ctxDe(el('mol-denn-fiesta-01'))), /pusiste el verbo antes del sujeto/);
  assert.match(textoFeedback(el('mol-deshalb-fiesta-01'), 'ich bleibe zu Hause', ctxDe(el('mol-deshalb-fiesta-01'))), /pusiste el sujeto antes del verbo.*«deshalb» ocupa el primer lugar/s);
});

test('TODA opción equivocada de TODO ejercicio produce un feedback de ≤ 3 líneas, sin huecos {x}, con la forma correcta y el paso de la rutina que decide', () => {
  let n = 0;
  for (const e of items) for (const o of e.options.filter((x) => x !== e.answer)) {
    const t = textoFeedback(e, o, ctxDe(e)); n++;
    assert.ok(t.split('\n').length <= 3, e.id); assert.ok(!/[{}]|undefined|null/.test(t), `${e.id}: ${t}`);
    assert.ok(t.includes(`«${o}»`) && t.includes(`«${e.answer}»`), `${e.id}: ${t}`);
    const { tipo } = diagnosticar(e, o); assert.ok(tipo in PASO_DECISIVO, tipo);
    assert.ok(t.includes(e.meta.uso === 'donde' ? ctxDe(e).decision.pasos[PASO_DECISIVO[tipo]] : e.meta.pregunta), e.id);
  }
  assert.equal(n, 240);
});

test('una opción desconocida no inventa feedback', () => { assert.throws(() => textoFeedback(el('mol-in-wo-park'), 'zzz', ctxDe(el('mol-in-wo-park'))), /desconocida/); });
