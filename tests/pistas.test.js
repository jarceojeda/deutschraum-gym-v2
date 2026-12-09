// Plan de pistas (docs/PLAN-PISTAS.md), paso 1: la pista en dos niveles.
// Nivel 1 = la pregunta que decide (siempre visible, NO es ayuda). Nivel 2 = la regla aplicada a esta frase («Ver regla», SÍ es ayuda).
// Estas pruebas comunes crecen en cada paso: aquí cubren los moldes Wo/Wohin (160 ítems).
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './helpers.js';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

afterEach(cerrarTodas);
const click = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));
const leer = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8')).items;
const MOLDES = leer('content/moldes/ejercicios-donde.json');

function app(ajustes = { auto: false }, before) { const w = abrirApp({ ajustes, before }).window; return w; }
function abrir(id, ajustes, before) { const w = app(ajustes, before); w.DGUI.app.start({ kind: 'ids', ids: [id] }); return w; }
const R = (w) => w.DGUI.rules;

/* ---- contenido: cada ítem de los módulos cubiertos ---- */
test('moldes Wo/Wohin: los 160 ítems tienen nivel 1 y nivel 2', () => {
  const w = app(); assert.equal(MOLDES.length, 160);
  for (const it of MOLDES) {
    assert.ok(R(w).pregunta(it), 'sin nivel 1: ' + it.id);
    assert.ok(R(w).reglaAplicada(it), 'sin nivel 2: ' + it.id);
  }
});
test('el nivel 1 nunca contiene la respuesta ni una opción correcta; el nivel 2 sí es la regla de ese ítem', () => {
  const w = app(), app_ = w.DGUI.app;
  for (const it of MOLDES) {
    const p = R(w).pregunta(it);
    assert.equal(app_.pistaRevela(it, p), false, 'el nivel 1 revela la respuesta: ' + it.id + ' · ' + p);
    for (const a of it.accept) assert.ok(!p.toLowerCase().includes(a.toLowerCase()), 'contiene «' + a + '»: ' + it.id);
    assert.ok(!/\b(Dativ|Akkusativ)\b/.test(p), 'el nivel 1 nombra el caso (sería la respuesta): ' + it.id);
  }
});
test('nivel 1 ≤ 90 caracteres y nivel 2 ≤ 160; NFC; sin undefined/null; nada en inglés', () => {
  const w = app();
  for (const it of MOLDES) for (const [t, max] of [[R(w).pregunta(it), 90], [R(w).reglaAplicada(it), 160]]) {
    assert.ok(t.length <= max, it.id + ' (' + t.length + '): ' + t);
    assert.equal(t, t.normalize('NFC'), 'NFC: ' + it.id);
    assert.doesNotMatch(t, /undefined|null|NaN/, it.id);
    assert.doesNotMatch(t, /\b(accusative|dative|nominative|genitive|masculine|feminine)\b/i, it.id);
  }
});
test('el nivel 1 es propio del ítem: nombra su verbo y es distinto entre marcos', () => {
  const w = app(), vistos = new Set();
  for (const it of MOLDES) {
    const verbo = /^«([^»]+)»/.exec(it.explanation)[1].split(' …')[0];
    assert.ok(R(w).pregunta(it).includes('«' + verbo + '»'), it.id);
    vistos.add(R(w).pregunta(it));
  }
  assert.ok(vistos.size >= 8, 'poca variedad: ' + vistos.size);
});
test('un ítem sin datos suficientes no recibe pista inventada (null)', () => {
  const w = app();
  assert.equal(R(w).pregunta({ skill: 'molde', meta: {}, explanation: '' }), null);
  assert.equal(R(w).reglaAplicada({ skill: 'x', meta: {} }), null);
  assert.equal(R(w).pregunta({ skill: 'x', meta: {}, pista1: 'Mira el verbo.' }), 'Mira el verbo.', 'pista1 del JSON gana');
});

/* ---- pantalla ---- */
test('el nivel 1 se ve bajo la frase y NO cuenta como ayuda', () => {
  const w = abrir('mol-in-wo-park'), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /«bin»/);
  assert.equal(d.querySelector('#pista-n2'), null, 'el nivel 2 no se ve solo');
  assert.doesNotMatch(d.querySelector('.qcard').textContent, /Dativ/);
  click(d.querySelector('[data-opt="dem Park"]'));
  assert.equal(w.DGUI.engine.state().items['mol-in-wo-park'].ay, undefined, 'acertar sólo con el nivel 1 no es ayudado');
});
test('«Ver regla» muestra el nivel 2 y el acierto queda como asistido', () => {
  const w = abrir('mol-in-wo-park'), d = w.document;
  click(d.querySelector('#ver-regla'));
  assert.match(d.querySelector('#pista-n2').textContent, /Dativ/);
  assert.equal(d.querySelector('#ver-regla'), null);
  assert.ok(d.querySelector('#pista-n1'), 'el nivel 1 sigue visible');
  click(d.querySelector('[data-opt="dem Park"]'));
  assert.equal(w.DGUI.engine.state().items['mol-in-wo-park'].ay, 1);
});
test('«Ver regla» tiene un objetivo táctil de ≥ 48 px en el CSS', () => {
  const css = fs.readFileSync(path.join(RAIZ, 'src', 'estilo.css'), 'utf8');
  assert.match(css, /\.btn\{[^}]*min-height:52px/);
  const w = abrir('mol-in-wo-park');
  assert.ok(w.document.querySelector('#ver-regla').classList.contains('btn'), 'usa .btn (min-height 52 px)');
});
test('tema visto: la regla larga sólo se abre sola la primera vez por tema (helper puro)', () => {
  const w = app(), it = MOLDES[0];
  assert.equal(R(w).temaVisto({}, it), false, 'sin intentos: primera vez');
  assert.equal(R(w).temaVisto({ 'molde:mol-in-wo': { n: 0, f: 0 } }, it), false, 'n = 0 no cuenta');
  assert.equal(R(w).temaVisto({ 'molde:mol-in-wo': { n: 1, f: 0 } }, it), true, 'ya visto');
  assert.equal(R(w).temaVisto({ 'molde:mol-vor-wohin': { n: 2, f: 1 } }, it), true, 'otro marco del mismo tema también cuenta');
  assert.equal(R(w).temaVisto({ 'verb:praesens': { n: 9, f: 0 } }, it), false, 'otro tema no cuenta');
});
test('la primera vez por tema: tras practicar un ítem del tema, el botón «¿Por qué?» sigue disponible a pedido', () => {
  const w = abrir('mol-in-wo-park', { auto: false, ruleFirst: true }), d = w.document;
  click(d.querySelector('[data-opt="dem Park"]'));
  assert.ok(w.DGUI.engine.state().tags['molde:mol-in-wo'].n >= 1);
  assert.ok(R(w).temaVisto(w.DGUI.engine.state().tags, MOLDES[0]));
});

/* ---- Wortschatz: sin pista; sólo «Ver primera letra» al escribir, y cuenta como ayuda ---- */
function escribirEn(doc, texto) {
  const inp = doc.querySelector('#answer'); assert.ok(inp, 'hay campo de texto'); inp.value = texto;
  click([...doc.querySelectorAll('button')].find((b) => b.textContent === 'Comprobar'));
}
const escribiendo = (id) => { const w = abrir(id, { auto: false, entry: 'write' }); return w; };

test('primeraLetra: quita el artículo (la gramática no se regala) y conserva mayúscula y diéresis', () => {
  const w = app();
  assert.equal(R(w).primeraLetra({ module: 'wortschatz', skill: 'es-de', answer: 'der November' }), 'N');
  assert.equal(R(w).primeraLetra({ module: 'wortschatz', skill: 'produccion', answer: 'gewinnen' }), 'g');
  assert.equal(R(w).primeraLetra({ module: 'wortschatz', skill: 'contexto', answer: 'Ärztin' }), 'Ä');
  assert.equal(R(w).primeraLetra({ module: 'wortschatz', skill: 'pronunciacion', answer: '/aɪ̯/ (como «ai»)' }), null, 'no aplica a pronunciación');
  assert.equal(R(w).primeraLetra({ module: 'verben', skill: 'praesens', answer: 'gehe' }), null, 'sólo Wortschatz');
});
test('Escribir · Wortschatz: «Ver primera letra» existe, no se ve la letra y no hay otra pista', () => {
  const w = escribiendo('wz-md009-38-produccion'), d = w.document;
  assert.ok(d.querySelector('#ver-letra'));
  assert.equal(d.querySelector('#pista-n1'), null);
  assert.doesNotMatch(d.querySelector('.qcard').textContent, /Empieza con/);
  assert.ok(d.querySelector('#ver-letra').classList.contains('btn'), 'usa .btn (≥ 48 px)');
});
test('Escribir · acertar sin tocar «Ver primera letra» NO es asistido', () => {
  const w = escribiendo('wz-md009-38-produccion'), d = w.document;
  escribirEn(d, 'gewinnen');
  assert.ok(d.querySelector('.fb.ok'));
  assert.equal(w.DGUI.engine.state().items['wz-md009-38-produccion'].ay, undefined);
});
test('Escribir · «Ver primera letra» la muestra y el acierto queda asistido', () => {
  const w = escribiendo('wz-md009-38-produccion'), d = w.document;
  click(d.querySelector('#ver-letra'));
  assert.match(d.querySelector('#letra-pista').textContent, /Empieza con «g»/);
  assert.equal(d.querySelector('#ver-letra'), null);
  escribirEn(d, 'gewinnen');
  assert.equal(w.DGUI.engine.state().items['wz-md009-38-produccion'].ay, 1);
});
test('Por toques (no Escribir) no hay «Ver primera letra»', () => {
  const w = abrir('wz-md009-38-produccion', { auto: false, entry: 'touch' });
  assert.equal(w.document.querySelector('#ver-letra'), null);
});
