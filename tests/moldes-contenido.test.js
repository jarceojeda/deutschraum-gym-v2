// T5 · content/moldes/: marcos que validan, series de 8–12, una sola opción válida, tipos de error exactos, coherencia semántica y reproducibilidad.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DG, leerDoc, memStorage, manualClock, CONTENIDO } from './helpers.js';
import { validarArchivo, validarMoldes, MOLDE_MIN_HUECOS, MOLDE_MAX_HUECOS } from '../src/contenido/esquemas.js';
import { construir } from '../tools/gen-moldes.js';
import { forma } from '../src/moldes/generar.js';

const marcos = leerDoc('moldes/marcos.json').items;
const donde = leerDoc('moldes/ejercicios-donde.json').items, conectores = leerDoc('moldes/ejercicios-conectores.json').items;
const todos = [...donde, ...conectores];

test('los marcos validan como moldes: serie de 8–12, ≥ 2 distractores con tipo y grupos con ≥ 2 marcos', () => {
  assert.deepEqual(validarMoldes(marcos), []);
  assert.equal(marcos.length, 22);   // 16 de dónde/adónde (8 grupos de dos vías, T8b) + 6 de conectores
  for (const m of marcos) assert.ok(m.huecos.length >= MOLDE_MIN_HUECOS && m.huecos.length <= MOLDE_MAX_HUECOS, m.id);
  const grupos = Object.groupBy(marcos, (m) => m.grupo);
  assert.equal(Object.keys(grupos).length, 10);   // 8 de dónde/adónde (in, auf, an, neben, hinter, vor, über, unter) + 2 de conectores
  for (const [g, ms] of Object.entries(grupos)) assert.ok(ms.length === (g.startsWith('donde') ? 2 : 3), g);
});

test('feedback, rutina y lecciones validan (lección ≤ 30 s) y hay una rutina y una lección por uso', () => {
  for (const f of ['feedback', 'decision', 'leccion']) assert.deepEqual(validarArchivo(leerDoc(`moldes/${f}.json`)), [], f);
  assert.deepEqual(leerDoc('moldes/decision.json').items.map((d) => d.id), ['dec-moldes-donde', 'dec-moldes-conectores']);
  assert.deepEqual(leerDoc('moldes/leccion.json').items.map((d) => d.id), ['lec-moldes-donde', 'lec-moldes-conectores']);
  assert.deepEqual(leerDoc('moldes/feedback.json').items.map((d) => d.tipo).sort(), ['caso', 'forma', 'orden']);
});

test('cada hueco es un ejercicio del motor con el mismo id y la misma respuesta; los ids no se repiten', () => {
  const huecos = marcos.flatMap((m) => m.huecos.map((h) => ({ m, h })));
  assert.equal(todos.length, huecos.length);
  assert.equal(new Set(todos.map((e) => e.id)).size, todos.length);
  for (const e of todos) {
    const m = marcos.find((x) => x.id === e.meta.marco); assert.ok(m, e.id);
    const h = m.huecos.find((x) => x.respuesta === e.answer); assert.ok(h, e.id);
    assert.equal(e.prompt, m.plantilla); assert.equal(e.translation, h.es); assert.equal(e.level, m.nivel); assert.equal(e.meta.grupo, m.grupo);
    assert.deepEqual(e.options, [h.respuesta, ...h.distractores]);
  }
});

test('cada ejercicio: 3 opciones distintas, UNA sola válida, un hueco, frase completa y un tipo de error por opción equivocada', () => {
  for (const e of todos) {
    assert.equal(e.options.length, 3, e.id); assert.equal(new Set(e.options).size, 3, e.id);
    assert.deepEqual(e.accept, [e.answer], e.id);
    assert.equal((e.prompt.match(/___/g) || []).length, 1, e.id);
    const frase = e.prompt.replace('___', e.answer);
    assert.ok(!/\s{2}|\s[.,!?]/.test(frase), `${e.id}: ${frase}`);
    assert.ok(e.translation.length > 8 && /[.]$/.test(e.translation), e.id);
    assert.deepEqual(Object.keys(e.meta.tipos).sort(), e.options.filter((o) => o !== e.answer).sort(), e.id);
  }
});

test('el motor acepta los ejercicios: 0 errores de validación y cada pool llega al mínimo', () => {
  const store = DG.items.createStore(todos), r = DG.items.validate(store);
  assert.deepEqual(r.errors, []);
  for (const pool of ['moldes-donde', 'moldes-conectores']) assert.ok(store.byPool[`${pool === 'moldes-donde' ? 'praepositionen' : 'konnektoren'}:${pool}`].length >= 12, pool);
});

test('dónde/adónde: cada marco cubre los 4 géneros, la verbo del marco corresponde a wo o a wohin y las formas son las que manda la gramática', () => {
  const wo = new Set(['bin', 'liegt', 'hängt', 'steht']), wohin = new Set(['gehe', 'lege', 'hänge', 'stelle', 'werfe', 'schiebe']);
  for (const m of marcos.filter((x) => x.grupo.startsWith('donde'))) {
    const es = donde.filter((e) => e.meta.marco === m.id), esWo = m.id.endsWith('-wo');
    assert.deepEqual([...new Set(es.map((e) => e.meta.genero))].sort(), ['f', 'm', 'n', 'pl'], m.id);
    assert.equal(m.caso, esWo ? 'Dat' : 'Akk');
    const verbo = m.plantilla.split(' ').find((w) => (esWo ? wo : wohin).has(w)); assert.ok(verbo, `${m.id}: el verbo del marco no es de ${esWo ? 'wo' : 'wohin'}`);
    const arts = esWo ? { m: 'dem', f: 'der', n: 'dem', pl: 'den' } : { m: 'den', f: 'die', n: 'das', pl: 'die' };
    for (const e of es) assert.equal(e.answer.split(' ')[0], arts[e.meta.genero], e.id);
    // los dos marcos de un grupo comparten los mismos sustantivos (así el único cambio es el verbo)
    const otro = marcos.find((x) => x.grupo === m.grupo && x.id !== m.id);
    assert.deepEqual(m.huecos.map((h) => h.respuesta.split(' ').slice(1).join(' ')).sort().map((s) => s.replace(/n$/, '')), otro.huecos.map((h) => h.respuesta.split(' ').slice(1).join(' ')).sort().map((s) => s.replace(/n$/, '')), m.id);
  }
  // casos que se saben de memoria
  const k = (id) => donde.find((e) => e.id === id);
  assert.equal(k('mol-in-wo-kueche').answer, 'der Küche'); assert.equal(k('mol-in-wohin-kueche').answer, 'die Küche');
  assert.equal(k('mol-in-wo-park').answer, 'dem Park'); assert.equal(k('mol-in-wohin-park').answer, 'den Park');
  assert.equal(k('mol-in-wo-berge').answer, 'den Bergen'); assert.equal(k('mol-in-wohin-berge').answer, 'die Berge');
  assert.deepEqual(k('mol-in-wo-park').options, ['dem Park', 'den Park', 'der Park']);
  assert.equal(forma({ de: 'Büro', g: 'n' }, 'Dat'), 'dem Büro');
});

test('conectores: weil = verbo al final, denn = sujeto + verbo, deshalb = verbo + sujeto; mismas causas en weil y denn', () => {
  const motivo = (marco) => conectores.filter((e) => e.meta.marco === marco).map((e) => e.answer);
  for (const g of ['fiesta', 'bus']) {
    const weil = motivo(`mol-weil-${g}`), denn = motivo(`mol-denn-${g}`);
    assert.equal(weil.length, denn.length);
    weil.forEach((w, i) => {   // «ich krank bin» ↔ «ich bin krank»: mismas palabras, el verbo cambia de sitio (de 2.º a último)
      assert.deepEqual(w.split(' ').sort(), denn[i].split(' ').sort(), w);
      const v = denn[i].split(' ')[denn[i].split(' ').findIndex((_, j, a) => j === (a[0] === 'mein' || a[0] === 'meine' || a[0] === 'der' ? 2 : 1))];
      assert.equal(w.split(' ').at(-1), v, `${w}: el verbo debe ir al final`);
    });
  }
  const tipos = (marco) => new Set(conectores.filter((e) => e.meta.marco === marco).flatMap((e) => Object.values(e.meta.tipos).map((t) => t.t)));
  assert.deepEqual([...tipos('mol-weil-fiesta')].sort(), ['inversion', 'verbo-segundo']);
  assert.deepEqual([...tipos('mol-denn-fiesta')].sort(), ['inversion', 'verbo-final']);
  assert.deepEqual([...tipos('mol-deshalb-fiesta')].sort(), ['sin-inversion', 'verbo-final']);
  assert.equal(conectores.find((e) => e.id === 'mol-weil-fiesta-01').answer, 'ich krank bin');
  assert.equal(conectores.find((e) => e.id === 'mol-deshalb-fiesta-01').answer, 'bleibe ich zu Hause');
});

test('español de Chile y sin jerga ni etiquetas de origen en el contenido de moldes', () => {
  const t = fs.readdirSync(path.join(CONTENIDO, 'moldes')).map((f) => fs.readFileSync(path.join(CONTENIDO, 'moldes', f), 'utf8')).join('\n');
  assert.ok(!/autobús|coche\b|móvil|ordenador|zumo|gafas|vosotros|billete|\bpiso\b/i.test(t), 'español de España');
  assert.ok(!/MEMORY|Satzklammer|trigger|Das Leben|Grammatik aktiv|\bGA-\d|\bA[12]-\d\d|clase \d/.test(t), 'jerga o etiqueta de origen');
  assert.equal(t, t.normalize('NFC'));
});

test('reproducible: tools/gen-moldes.js produce byte a byte lo que hay en content/moldes/', () => {
  for (const [f, texto] of Object.entries(construir())) assert.equal(fs.readFileSync(path.join(CONTENIDO, 'moldes', f), 'utf8'), texto, f);
});

test('el motor sirve una serie de un marco con sus propios ejercicios', () => {
  const eng = DG.engine.createEngine({ data: todos, storage: memStorage(), clock: manualClock(), rng: DG.rng.create(3) });
  const ids = donde.filter((e) => e.meta.marco === 'mol-in-wo').map((e) => e.id);
  const s = eng.startSession({ modules: ['praepositionen'], kind: 'ids', ids, size: 8, mode: 'touch' });
  assert.equal(s.length(), 8);
  for (let i = 0; i < 8; i++) { assert.ok(ids.includes(s.view().id)); s.answer(s.view().options.find((o) => o === todos.find((e) => e.id === s.view().id).answer)); }
  assert.ok(s.done());
});
