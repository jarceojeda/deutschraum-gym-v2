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

/* ================= Paso 2 · Preposiciones, verbos con Dativ/Akkusativ y Trampa ================= */
const TODOS = fs.readdirSync(path.join(RAIZ, 'content')).flatMap((t) => {
  const d = path.join(RAIZ, 'content', t);
  return fs.statSync(d).isDirectory() ? fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => path.join('content', t, f)) : [];
}).flatMap((f) => { try { const j = JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8')); return j.kind === 'items' ? j.items : []; } catch { return []; } });
const PASO2 = ['piezas', 'praep-wahl', 'wechsel-wo', 'wechsel-wohin', 'kontraktion', 'praep-artikel', 'praep-zeit', 'verb-praeposition', 'verb-praeposition-artikel', 'verbo-dativ', 'verbo-akkusativ', 'trampa'];
const BASE = TODOS.filter((i) => !i.id.startsWith('ax-'));   // el contenido de la ampliación (ids «ax-») lo cubre el test global del paso 4 de la ampliación; los pasos 2–6 cuentan exacto lo anterior
const ITEMS2 = BASE.filter((i) => PASO2.includes(i.skill));

test('paso 2: cada habilidad cubierta existe y suma los ítems esperados', () => {
  const n = (s) => ITEMS2.filter((i) => i.skill === s).length;
  assert.deepEqual(PASO2.map(n), [214, 45, 37, 37, 32, 24, 25, 38, 28, 30, 30, 53]);
});
test('paso 2: TODOS los ítems cubiertos traen nivel 1 y nivel 2', () => {
  const w = app();
  for (const it of ITEMS2) {
    assert.ok(R(w).pregunta(it), 'sin nivel 1: ' + it.id);
    assert.ok(R(w).reglaAplicada(it), 'sin nivel 2: ' + it.id);
  }
});
test('paso 2: el nivel 1 nunca contiene la respuesta, una forma aceptada ni una opción correcta; ≤ 90; el 2, ≤ 160', () => {
  const w = app();
  for (const it of ITEMS2) {
    const p = R(w).pregunta(it), q = R(w).reglaAplicada(it), bajo = p.toLowerCase();
    assert.equal(w.DGUI.app.pistaRevela(it, p), false, 'revela la respuesta: ' + it.id + ' · ' + p);
    for (const a of it.accept) assert.ok(!new RegExp('(^|[^a-zäöüß])' + a.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-zäöüß]|$)').test(bajo), it.id + ' contiene «' + a + '»: ' + p);
    assert.ok(p.length <= 90, it.id + ' (' + p.length + '): ' + p);
    assert.ok(q.length <= 160, it.id + ' nivel 2 (' + q.length + '): ' + q);
    for (const t of [p, q]) {
      assert.equal(t, t.normalize('NFC'), 'NFC ' + it.id);
      assert.doesNotMatch(t, /undefined|null|NaN|\[object/, it.id);
      assert.doesNotMatch(t, /\b(accusative|dative|nominative|genitive|masculine|feminine)\b/i, 'inglés ' + it.id);
      assert.doesNotMatch(t, /MEMORY|ALARMA|REUSE|ADUSO|Satzklammer|trigger/, 'jerga ' + it.id);
    }
  }
});
test('paso 2: el nivel 1 no repite la traducción ni el significado («Pista: «…»»)', () => {
  const w = app();
  for (const it of ITEMS2) {
    const p = R(w).pregunta(it);
    assert.doesNotMatch(p, /^Pista:/, it.id);
    if (it.translation) assert.ok(!p.includes(it.translation.replace(/\.$/, '')), 'repite la traducción: ' + it.id);
  }
});
test('paso 2: el nivel 1 es propio del ítem (nombra su sustantivo, verbo o preposición) en la gran mayoría', () => {
  const w = app();
  const propio = ITEMS2.filter((it) => /«[^»]+»/.test(R(w).pregunta(it)) || it.skill === 'trampa').length;
  assert.ok(propio / ITEMS2.length >= 0.95, 'sólo ' + propio + ' de ' + ITEMS2.length + ' nombran algo del ítem');
});
test('paso 2: la regla larga correcta del tipo: ningún ítem de caso muestra el nivel 1 de otro tipo', () => {
  const w = app();
  for (const it of ITEMS2.filter((i) => /^wechsel-wo/.test(i.skill))) assert.match(R(w).pregunta(it), /dónde está algo o hacia dónde va/, it.id);
  for (const it of ITEMS2.filter((i) => i.skill === 'kontraktion')) assert.match(R(w).pregunta(it), /se juntan en una sola palabra/, it.id);
  for (const it of ITEMS2.filter((i) => /^verbo-(dativ|akkusativ)$/.test(i.skill))) assert.match(R(w).pregunta(it), new RegExp('«' + it.meta.lema + '»'), it.id);
});
test('paso 2 · pantalla: la pista vieja (que repetía la traducción o daba la respuesta) ya no se ve; el nivel 1 sí', () => {
  const w = abrir('pz-mit-dem-handy'), d = w.document;
  assert.doesNotMatch(d.querySelector('.qcard').textContent, /Pista:|con el celular»/);
  assert.match(d.querySelector('#pista-n1').textContent, /«Handy»/);
  assert.equal(d.querySelector('#ver-pista'), null);
  click(d.querySelector('[data-opt="mit dem Handy"]'));
  assert.equal(w.DGUI.engine.state().items['pz-mit-dem-handy'].ay, undefined, 'sólo con el nivel 1 no es ayudado');
});
test('paso 2 · pantalla: «Ver regla» muestra el nivel 2 y cuenta como ayuda (verbo con Dativ)', () => {
  const w = abrir('vd-begegnen-1'), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /«begegnen»/);
  click(d.querySelector('#ver-regla'));
  assert.match(d.querySelector('#pista-n2').textContent, /Dativ/);
  click(d.querySelector('[data-opt="begegne meiner Nachbarin"]'));
  assert.equal(w.DGUI.engine.state().items['vd-begegnen-1'].ay, 1);
});
test('paso 2 · motor: pista1 y pista2 del JSON llegan al ítem (Trampa)', () => {
  const w = abrir('tr-001'), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /posición/);
  assert.equal(w.DGUI.app.pistaRevela({ answer: 'x', hint: '' }, ''), false);
});
test('paso 2 · el nivel 1 no nombra sustantivos declinados que delaten el caso (Kindern, Busses, Monaten…) ni pregunta el género de un plural', () => {
  const w = app();
  for (const it of ITEMS2) {
    const p = R(w).pregunta(it);
    assert.doesNotMatch(p, /«(Kindern|Busses|Wetters|Regens|Monaten|Büchern|Stühlen|Häusern)»/, it.id + ' · ' + p);
    assert.doesNotMatch(p, /género de «(Frauen|Ferien|Kinder|Bücher|Monate)»/, it.id + ' · ' + p);
  }
  assert.match(R(w).pregunta(ITEMS2.find((i) => i.id === 'pz-von-den-kindern')), /es plural/);
});
test('paso 2 · «nach/zu Hause» y «bis zum/zur»: el nivel 1 pregunta lo que decide', () => {
  const w = app(), por = (id) => ITEMS2.find((i) => i.id === id);
  assert.match(R(w).pregunta(por('pz-nach-hause')), /hacia dónde vas o dónde estás/);
  assert.match(R(w).reglaAplicada(por('pz-zu-hause')), /nach Hause.*hacia casa.*zu Hause.*en casa/);
  assert.match(R(w).pregunta(por('pz-bis-zum-bahnhof')), /Hasta dónde llega/);
});
test('paso 2 · las explicaciones genéricas de d244 (u16-022/023) ahora hablan de su ítem', () => {
  const w = app();
  for (const id of ['d244-decl-source-quiz-u16-022', 'd244-decl-source-quiz-u16-023']) {
    const it = TODOS.find((i) => i.id === id);
    assert.doesNotMatch(it.explanation, /dos casos más frecuentes/, id);
    assert.ok(R(w).reglaAplicada(it).includes(id.endsWith('022') ? 'über' : 'vor'), id);
  }
});

/* ================= Paso 3 · Conectores y orden de la frase ================= */
const SK3 = { 'konnektor-wahl': 73, 'als-wenn-ob': 12, 'aber-sondern': 8, 'adverb-konnektor': 6, doppelkonnektor: 6, 'transform-weil': 12, 'transform-deshalb': 12,
  denn: 12, weil: 12, 'weil-vorn': 12, deshalb: 12, wenn: 8, 'wenn-vorn': 8, obwohl: 6, 'obwohl-vorn': 6, trotzdem: 6, dass: 8, ob: 5, damit: 4, 'nebensatz-b1': 8,
  clasificar: 181, mover: 268, 'nebensatz-weil': 20, 'nebensatz-wenn': 16, 'nebensatz-obwohl': 16, 'nebensatz-damit': 12, 'nebensatz-nachdem': 12 };
const ITEMS3 = BASE.filter((i) => (i.skill === 'molde' && i.module === 'konnektoren') || (i.skill in SK3 && ['konnektoren', 'satzbau'].includes(i.module)));

test('paso 3: cobertura esperada por habilidad (moldes de conectores, conectores, nebensatz-*, clasificar y mover)', () => {
  assert.equal(ITEMS3.filter((i) => i.skill === 'molde').length, 60);
  for (const [sk, n] of Object.entries(SK3)) assert.equal(ITEMS3.filter((i) => i.skill === sk).length, n, sk);
});
test('paso 3: TODOS los ítems traen nivel 1 y nivel 2', () => {
  const w = app();
  for (const it of ITEMS3) {
    assert.ok(R(w).pregunta(it), 'sin nivel 1: ' + it.id);
    assert.ok(R(w).reglaAplicada(it), 'sin nivel 2: ' + it.id + ' (' + it.skill + ')');
  }
});
test('paso 3: el nivel 1 no contiene la respuesta; ≤ 90; el 2 ≤ 160; NFC; sin undefined/jerga/inglés', () => {
  const w = app();
  for (const it of ITEMS3) {
    const p = R(w).pregunta(it), q = R(w).reglaAplicada(it);
    assert.equal(w.DGUI.app.pistaRevela(it, p), false, 'revela: ' + it.id + ' · ' + p);
    for (const a of it.accept || []) if (a.length > 3 && !/^(En 2|Al final)/.test(a)) assert.ok(!p.toLowerCase().includes(a.toLowerCase()), it.id + ' contiene la respuesta: ' + p);
    assert.ok(p.length <= 90, it.id + ' (' + p.length + '): ' + p);
    assert.ok(q.length <= 160, it.id + ' nivel 2 (' + q.length + '): ' + q);
    for (const t of [p, q]) {
      assert.equal(t, t.normalize('NFC'), 'NFC ' + it.id);
      assert.doesNotMatch(t, /undefined|null|NaN|\[object/, it.id);
      assert.doesNotMatch(t, /MEMORY|ALARMA|REUSE|ADUSO|Satzklammer|trigger|\bV₂\b/, 'jerga ' + it.id);
      assert.doesNotMatch(t, /\b(accusative|dative|verb|clause)\b/i, 'inglés ' + it.id);
    }
  }
});
test('paso 3: el nivel 1 de clasificar nunca dice la posición («2.ª posición», «al final»)', () => {
  const w = app();
  for (const it of ITEMS3.filter((i) => i.skill === 'clasificar')) assert.doesNotMatch(R(w).pregunta(it), /2\.ª posición|Al final/, it.id);
});
test('paso 3: los enunciados «Ordena: …» ya no traen la regla entre paréntesis', () => {
  for (const it of ITEMS3.filter((i) => i.type === 'order' && i.module === 'konnektoren')) {
    assert.doesNotMatch(it.prompt, /\(|posición 1|verbo al final|verbo en 2/, it.id + ' · ' + it.prompt);
  }
});
test('paso 3: mapa de reglas — la subordinada usa «el verbo va al final» y no la de aber/denn/und', () => {
  const w = app(), reglas = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/lecciones-v1/reglas.json'), 'utf8')).datos.reglas;
  const cap = (id) => R(w).pickCapsule(TODOS.find((i) => i.id === id), reglas).titulo;
  const primero = (skill, mod = 'konnektoren') => TODOS.find((i) => i.skill === skill && i.module === mod).id;
  for (const sk of ['weil', 'weil-vorn', 'wenn', 'dass', 'damit', 'obwohl']) assert.match(cap(primero(sk)), /Nebensätze: el verbo va al final/, sk);
  assert.match(cap(primero('nebensatz-weil', 'satzbau')), /Nebensätze/);
  assert.match(cap(primero('denn')), /aber, denn, und/);
  assert.match(cap(primero('deshalb')), /Conectores B1/);
  for (const it of ITEMS3.filter((i) => i.skill === 'konnektor-wahl' && /^(weil|dass|wenn|obwohl|damit)$/i.test(i.answer))) assert.match(R(w).pickCapsule(it, reglas).titulo, /Nebensätze/, it.id);
});
test('paso 3 · pantalla: clasificar muestra el nivel 1 y la pregunta vieja ya no', () => {
  const w = abrir('cl-or-pri-001'), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /weil, dass o wenn/);
  assert.doesNotMatch(d.querySelector('.qcard').textContent, /Dónde va el verbo conjugado\?$/);
  click(d.querySelector('#ver-regla'));
  assert.match(d.querySelector('#pista-n2').textContent, /fahre/);
});
test('paso 3 · pantalla: mover conserva «Empieza con …» dentro del nivel 1', () => {
  const w = abrir('mi-or-pri-001-1'), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /Empieza con «Morgen»/);
});
test('paso 3 (revisor) · konnektor-wahl cita la frase completa o nada; als-wenn-ob incluye la condición; oder/und ya no engañan', () => {
  const w = app();
  for (const it of ITEMS3.filter((i) => i.skill === 'konnektor-wahl')) assert.doesNotMatch(R(w).pregunta(it), /…»/, it.id);
  assert.match(R(w).pregunta(ITEMS3.find((i) => i.skill === 'als-wenn-ob')), /condición/);
  assert.match(R(w).pregunta(ITEMS3.find((i) => i.skill === 'aber-sondern')), /se suman, se elige entre ellas/);
});
test('paso 3 (revisor) · conectores solange/falls/sobald van a «Nebensätze»; clasificar con «ob» también', () => {
  const w = app(), reglas = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/lecciones-v1/reglas.json'), 'utf8')).datos.reglas;
  for (const c of ['solange', 'falls', 'sobald', 'ob']) {
    const it = ITEMS3.find((i) => i.skill === 'clasificar' && i.meta.clave === c);
    if (it) assert.match(R(w).pickCapsule(it, reglas).titulo, /Nebensätze/, c);
  }
});
test('paso 3 (revisor) · nachdem: el nivel 2 ya no sugiere «hatte gegessen»; sin «inversión»; enunciados -vorn unificados', () => {
  const w = app();
  for (const it of ITEMS3.filter((i) => i.skill === 'nebensatz-nachdem')) assert.doesNotMatch(R(w).reglaAplicada(it), /hatte\/war \+ Partizip/, it.id);
  for (const it of ITEMS3.filter((i) => i.module === 'konnektoren')) assert.doesNotMatch(it.explanation || '', /con inversión/, it.id);
  for (const it of ITEMS3.filter((i) => /-vorn$/.test(i.skill))) assert.equal(it.prompt, 'Ordena: la subordinada va primero', it.id);
});
test('paso 3 (revisor) · el nivel 2 de conectores trae la frase del ítem como ejemplo', () => {
  const w = app(), it = ITEMS3.find((i) => i.id === 'gx-konn-aber-sondern-003');
  assert.match(R(w).reglaAplicada(it), /«Er ist nicht krank, sondern müde\.»/);
  assert.match(R(w).reglaAplicada(ITEMS3.find((i) => i.skill === 'doppelkonnektor')), /«[^»]*sowohl[^»]*als auch[^»]*»/);
});

/* ================= Paso 4 · Declinación ================= */
const SK4 = { 'decl-articulo': 92, 'decl-adjetivo': 72, 'adjektivendung-weak': 44, 'adjektivendung-mixed': 44, 'adjektivendung-strong': 34,
  'kasus-article': 81, 'kasus-possessive_article': 17, 'kasus-adjective': 14, 'kasus-predicate_noun': 1, 'kasus-personal_pronoun': 10, 'kasus-possessive_pronoun': 5,
  'kasus-dative_plural': 1, 'kasus-two_way_preposition': 14, 'genitiv-noun': 26, 'genitiv-article': 13, 'genitiv-prep': 12, 'n-deklination': 63, 'dativ-plural': 38 };
const ITEMS4 = BASE.filter((i) => i.skill in SK4);
const escRe = (a) => a.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('paso 4: cobertura esperada por habilidad (581 ítems)', () => {
  for (const [sk, n] of Object.entries(SK4)) assert.equal(ITEMS4.filter((i) => i.skill === sk).length, n, sk);
  assert.equal(ITEMS4.length, 581);
});
test('paso 4: TODOS los ítems traen nivel 1 y nivel 2', () => {
  const w = app();
  for (const it of ITEMS4) {
    assert.ok(R(w).pregunta(it), 'sin nivel 1: ' + it.id);
    assert.ok(R(w).reglaAplicada(it), 'sin nivel 2: ' + it.id + ' (' + it.skill + ')');
  }
});
test('paso 4: el nivel 1 no contiene la respuesta ni formas aceptadas; ≤ 90; el 2 ≤ 160; NFC; sin undefined/jerga/inglés', () => {
  const w = app();
  for (const it of ITEMS4) {
    const p = R(w).pregunta(it), q = R(w).reglaAplicada(it), bajo = p.toLowerCase();
    assert.equal(w.DGUI.app.pistaRevela(it, p), false, 'revela: ' + it.id + ' · ' + p);
    for (const a of it.accept) assert.ok(!new RegExp('(^|[^a-zäöüß])' + escRe(a) + '([^a-zäöüß]|$)').test(bajo), it.id + ' contiene «' + a + '»: ' + p);
    assert.ok(p.length <= 90, it.id + ' (' + p.length + '): ' + p);
    assert.ok(q.length <= 160, it.id + ' nivel 2 (' + q.length + '): ' + q);
    for (const t of [p, q]) {
      assert.equal(t, t.normalize('NFC'), 'NFC ' + it.id);
      assert.doesNotMatch(t, /undefined|null|NaN|\[object/, it.id);
      assert.doesNotMatch(t, /\b(accusative|dative|nominative|genitive|masculine|feminine|neuter)\b/i, 'inglés ' + it.id);
      assert.doesNotMatch(t, /MEMORY|ALARMA|REUSE|ADUSO|Satzklammer|trigger|alcance A1|Goethe|telc|Compara la terminación/, 'jerga ' + it.id);
    }
  }
});
test('paso 4: el nivel 1 de los casos nunca nombra el caso correcto (Nominativ/Akkusativ/Dativ/Genitiv) en decl-* y kasus-*', () => {
  const w = app();
  for (const it of ITEMS4.filter((i) => /^(decl-|kasus-)/.test(i.skill))) assert.doesNotMatch(R(w).pregunta(it), /\b(Nominativ|Akkusativ|Dativ|Genitiv)\b/, it.id);
});
test('paso 4: ya no queda inglés ni explicaciones de gestión en las pistas y explicaciones de Declinación', () => {
  for (const it of ITEMS4) for (const t of [it.hint || '', it.explanation || '']) {
    assert.doesNotMatch(t, /\b(accusative|dative|nominative|genitive|masculine|feminine|neuter)\b/i, 'inglés ' + it.id);
    assert.doesNotMatch(t, /Fuera del alcance|Compara la terminación|no exigible en A1|Goethe\/telc|Repaso comparativo|Declinación completa del adjetivo: A2/, 'gestión ' + it.id);
  }
});
test('paso 4: adjektivendung-* en español («Dativ plural», «Akkusativ masculino»)', () => {
  const l = ITEMS4.filter((i) => /^adjektivendung-/.test(i.skill));
  assert.ok(l.some((i) => /Dativ plural/.test(i.explanation)));
  assert.ok(l.some((i) => /Akkusativ masculino/.test(i.explanation)));
  assert.ok(l.some((i) => /Nominativ femenino/.test(i.hint)));
});
test('paso 4: el nivel 1 es propio del ítem (nombra su verbo/preposición/sustantivo) en decl-articulo y decl-adjetivo', () => {
  const w = app();
  const l = ITEMS4.filter((i) => i.skill === 'decl-articulo' && i.meta.via && !/^wo(hin)?$/.test(i.meta.fun));
  assert.ok(l.length > 50);
  for (const it of l) assert.ok(R(w).pregunta(it).includes('«' + it.meta.via + '»'), it.id);
  const vistos = new Set(ITEMS4.filter((i) => i.skill === 'decl-articulo').map((i) => R(w).pregunta(i)));
  assert.ok(vistos.size >= 30, 'poca variedad: ' + vistos.size);
});
test('paso 4: nivel 1 de plurales no pregunta el género y los sustantivos declinados no delatan el caso', () => {
  const w = app();
  for (const it of ITEMS4.filter((i) => (i.skill === 'decl-articulo' || i.skill === 'decl-adjetivo') && i.meta.genero === 'pl')) {
    assert.match(R(w).pregunta(it), /plural/, it.id); assert.doesNotMatch(R(w).pregunta(it), /género/, it.id);
  }
});
test('paso 4: los pronombres y artículos de kasus reciben una explicación concreta con su respuesta', () => {
  const w = app();
  const e = (re) => ITEMS4.find((i) => re.test(i.prompt));
  assert.match(R(w).reglaAplicada(e(/Kannst du ____ hören/)), /Akkusativ: «mich»/);
  assert.match(R(w).reglaAplicada(e(/Ich danke _____\. \(Sie/)), /Dativ: «Ihnen»/);
  assert.match(R(w).reglaAplicada(e(/Sylvia kommt/)), /«von» \+ «dem» se juntan.*«vom»/);
  assert.match(R(w).reglaAplicada(e(/Der Film ist _____/)), /no lleva terminación/);
  assert.match(R(w).reglaAplicada(e(/Er hängt das Bild an _____ Wand/)), /Akkusativ/);
});
test('paso 4 · pantalla: decl-articulo muestra el nivel 1 y «Ver regla» el nivel 2 como ayuda', () => {
  const id = ITEMS4.find((i) => i.skill === 'decl-articulo' && i.meta.fun === 'dverbo').id;
  const w = abrir(id), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /objeto directo/);
  assert.equal(d.querySelector('#pista-n2'), null);
  click(d.querySelector('#ver-regla'));
  assert.match(d.querySelector('#pista-n2').textContent, /Dativ/);
});
test('paso 4 · pantalla: un adjektivendung muestra el nivel 1 propio y no la pista vieja en inglés', () => {
  const id = ITEMS4.find((i) => i.skill === 'adjektivendung-weak').id;
  const w = abrir(id), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /antes del adjetivo/);
  assert.doesNotMatch(d.querySelector('.qcard').textContent, /dative|accusative|nominative/);
});

test('paso 4 (revisor) · la preposición de dos casos no decide: lo dice el verbo; los casos por preposición, «sein» y genitivos sin posesión tienen su pregunta', () => {
  const w = app(), id = (re) => ITEMS4.find((i) => re.test(i.prompt));
  const wo = ITEMS4.find((i) => i.skill === 'decl-articulo' && i.meta.fun === 'wohin');
  assert.match(R(w).pregunta(wo), /verbo dice dónde está algo/); assert.match(R(w).reglaAplicada(wo), /^Si el verbo dice hacia dónde va/);
  assert.match(R(w).pregunta(id(/Ich fahre mit ___ Bus/)), /Qué caso pide «mit»/);
  assert.match(R(w).pregunta(id(/^Completa: Das ist ____ Vater/)), /sein/);
  assert.match(R(w).reglaAplicada(id(/^Completa: Das ist ____ Vater/)), /Tras «sein»/);
  assert.match(R(w).pregunta(id(/Wegen _____ schlechten/)), /Qué caso pide «wegen»/);
  assert.match(R(w).reglaAplicada(id(/Berlin ist nicht/)), /no tan… como/);
  assert.doesNotMatch(R(w).pregunta(ITEMS4.find((i) => i.skill === 'dativ-plural')), /Dativ/);
  assert.equal(ITEMS4.filter((i) => /^adjektivendung-/.test(i.skill) && /\((débil|mixta|fuerte)\)/.test(i.hint + i.explanation)).length, 0);
});
test('paso 4 (revisor) · preposiciones con otra opción también válida: esa opción se retira', () => {
  const it = TODOS.find((i) => i.id.endsWith('quiz-u05-012')); assert.ok(!it.options.includes('um') && it.options.includes('gegen'));
});

/* ================= Paso 5 · Verbos y pasado ================= */
const SK5 = { praesens: 1571, praeteritum: 1565, konjunktiv2: 414, plusquamperfekt: 360, futur: 360, 'partizip-ii': 263, hilfsverb: 263, passiv: 222, 'passiv-praeteritum': 222, imperativ: 189,
  'pasado-conjugar-presente': 390, 'pasado-conjugar-perfekt': 390, 'pasado-pieza': 66, 'pasado-auxiliar': 66, 'pasado-participio': 66, 'pasado-conjugar-preteritum': 42, 'pasado-molde': 39, 'pasado-siete': 14, 'pasado-gerundio': 14 };
const ITEMS5 = BASE.filter((i) => i.module === 'verben' && i.skill in SK5);

test('paso 5: cobertura esperada por habilidad (6.516 ítems)', () => {
  for (const [sk, n] of Object.entries(SK5)) assert.equal(ITEMS5.filter((i) => i.skill === sk).length, n, sk);
  assert.equal(ITEMS5.length, 6516);
});
test('paso 5: TODOS los ítems traen nivel 1 y nivel 2', () => {
  const w = app();
  for (const it of ITEMS5) {
    assert.ok(R(w).pregunta(it), 'sin nivel 1: ' + it.id);
    assert.ok(R(w).reglaAplicada(it), 'sin nivel 2: ' + it.id + ' (' + it.skill + ')');
  }
});
test('paso 5: el nivel 1 no contiene la respuesta; ≤ 90; el 2 ≤ 160; NFC; sin undefined/jerga/inglés', () => {
  const w = app();
  for (const it of ITEMS5) {
    const p = R(w).pregunta(it), q = R(w).reglaAplicada(it), bajo = p.toLowerCase();
    const prop = (it.lemma || '').toLowerCase();   // el lema ya está en el enunciado: si coincide con la respuesta (haben/sein) no es una filtración
    for (const a of it.accept) if (a.toLowerCase() !== prop) assert.ok(!new RegExp('(^|[^a-zäöüß])' + escRe(a) + '([^a-zäöüß]|$)').test(bajo), it.id + ' contiene «' + a + '»: ' + p);
    assert.ok(p.length <= 90, it.id + ' (' + p.length + '): ' + p);
    assert.ok(q.length <= 160, it.id + ' nivel 2 (' + q.length + '): ' + q);
    for (const t of [p, q]) {
      assert.equal(t, t.normalize('NFC'), 'NFC ' + it.id);
      assert.doesNotMatch(t, /undefined|null|NaN|\[object/, it.id);
      assert.doesNotMatch(t, /\b(accusative|dative|nominative|genitive|masculine|feminine|neuter)\b/i, 'inglés ' + it.id);
      assert.doesNotMatch(t, /MEMORY|ALARMA|REUSE|ADUSO|Satzklammer|trigger/, 'jerga ' + it.id);
    }
  }
});
test('paso 5: el nivel 2 muestra la forma correcta del ítem (menos en pasado-*, que explica la regla)', () => {
  const w = app();
  for (const it of ITEMS5.filter((i) => !/^pasado-/.test(i.skill) && i.skill !== 'hilfsverb')) assert.ok(R(w).reglaAplicada(it).includes(it.answer), it.id + ' · ' + R(w).reglaAplicada(it));
});
test('paso 5: presente — vocal que cambia, verbos irregulares y -t/-d (casos concretos)', () => {
  const w = app(), f = (re) => ITEMS5.find((i) => i.skill === 'praesens' && re.test(i.prompt));
  assert.match(R(w).pregunta(f(/^fahren · praesens · du/)), /cambia la vocal con «du»/); assert.match(R(w).reglaAplicada(f(/^fahren · praesens · du/)), /cambia la vocal.*«fährst»/);
  assert.match(R(w).pregunta(f(/^sein · praesens · ich/)), /muy irregular/);
  assert.match(R(w).pregunta(f(/^arbeiten · praesens · du/)), /-t o -d/); assert.match(R(w).reglaAplicada(f(/^arbeiten · praesens · du/)), /una -e/);
  assert.match(R(w).pregunta(f(/^machen · praesens · wir/)), /terminación lleva «wir»/);
});
test('paso 5: Partizip II — -ieren, prefijo inseparable, separable y ge-', () => {
  const w = app(), f = (l) => ITEMS5.find((i) => i.skill === 'partizip-ii' && i.lemma === l);
  assert.match(R(w).reglaAplicada(f('kritisieren')), /-ieren no llevan «ge-»/);
  assert.match(R(w).reglaAplicada(f('erhalten')), /inseparable/);
  assert.match(R(w).reglaAplicada(f('aufräumen')), /entre el prefijo y el verbo/);
  assert.match(R(w).reglaAplicada(f('sagen')), /regular/); assert.match(R(w).reglaAplicada(f('geben')), /fuerte/);
});
test('paso 5: pasado — el nivel 1 conserva el significado del verbo y la regla del nivel 2 sale de su ítem (molde con su propio participio)', () => {
  const w = app();
  const c = ITEMS5.find((i) => i.skill === 'pasado-conjugar-perfekt'); assert.match(R(w).pregunta(c), /^«.+»/);
  const m = ITEMS5.find((i) => i.skill === 'pasado-molde' && /Suppe gekocht/.test(i.answer)); assert.match(R(w).reglaAplicada(m), /gekocht/); assert.doesNotMatch(R(w).reglaAplicada(m), /gekauft/);
});
test('paso 5 · pantalla: un verbo de «verben» muestra el nivel 1 y «Ver regla» el nivel 2 como ayuda', () => {
  const id = ITEMS5.find((i) => i.skill === 'praesens' && /^fahren · praesens · du/.test(i.prompt)).id;
  const w = abrir(id), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /cambia la vocal/);
  assert.equal(d.querySelector('#pista-n2'), null);
  click(d.querySelector('#ver-regla'));
  assert.match(d.querySelector('#pista-n2').textContent, /fährst/);
});
test('paso 5 · pantalla: pasado conserva el significado del verbo en el nivel 1', () => {
  const id = ITEMS5.find((i) => i.skill === 'pasado-conjugar-perfekt').id;
  const w = abrir(id), d = w.document;
  assert.match(d.querySelector('#pista-n1').textContent, /«ir/);
});

test('paso 5 (revisor) · Präteritum: fuertes no salen «mixtos»; haben, mixtos y modales con su regla', () => {
  const w = app(), r = (re) => R(w).reglaAplicada(ITEMS5.find((i) => i.skill === 'praeteritum' && re.test(i.prompt)));
  assert.match(r(/^halten · praeteritum · sie/), /fuerte/); assert.match(r(/^tun · praeteritum · sie/), /fuerte/);
  assert.match(r(/^haben · praeteritum · ich/), /regular, pero pierde la -b-/);
  assert.match(r(/^denken · praeteritum · ich/), /mixto/); assert.match(r(/^können · praeteritum · ich/), /mixto/);
});
test('paso 5 (revisor) · hilfsverb: sein/bleiben son excepciones y el criterio incluye objeto y reflexivos', () => {
  const w = app(), it = (l) => ITEMS5.find((i) => i.skill === 'hilfsverb' && i.lemma === l);
  assert.match(R(w).reglaAplicada(it('bleiben')), /excepción/); assert.match(R(w).reglaAplicada(it('sein')), /excepción/);
  assert.match(R(w).reglaAplicada(it('bringen')), /haces una actividad \(o lleva objeto, o es reflexivo\)/);
  assert.match(R(w).pregunta(it('bringen')), /algo cambia en ti.*o haces una actividad/);
});
test('paso 5 (revisor) · imperativo: separables sin cambio de vocal, sein/werden irregulares, Sie con prefijo al final', () => {
  const w = app(), r = (re) => R(w).reglaAplicada(ITEMS5.find((i) => i.skill === 'imperativ' && re.test(i.prompt)));
  assert.doesNotMatch(r(/^aufstehen · imperativ · du/), /cambia también/); assert.match(r(/^sein · imperativ · du/), /irregular/);
  assert.match(r(/^abfahren · imperativ · sie/), /prefijo separable va al final/); assert.match(r(/^lesen · imperativ · du/), /cambia también/);
});
test('paso 5 (revisor) · Partizip II: verbos que ya empiezan con ge-, ver- inseparable y -ieren sin excepción falsa', () => {
  const w = app(), r = (l) => R(w).reglaAplicada(ITEMS5.find((i) => i.skill === 'partizip-ii' && i.lemma === l));
  assert.match(r('gewinnen'), /ya empieza con «ge-»/); assert.match(r('vergessen'), /inseparable/); assert.doesNotMatch(r('verlieren'), /-ieren no llevan/);
  assert.doesNotMatch(r('vergessen'), /entre el prefijo/); assert.match(r('denken'), /mixto/);
  const p = ITEMS5.find((i) => i.skill === 'pasado-participio' && /gegangen/.test(i.answer)); assert.doesNotMatch(R(w).reglaAplicada(p), /ya empieza con «ge-»/);
});
test('paso 5 (revisor) · presente: vocal que cambia con raíz en -t/-s, -z/-x y wir/sie iguales al infinitivo', () => {
  const w = app(), r = (re) => R(w).reglaAplicada(ITEMS5.find((i) => i.skill === 'praesens' && re.test(i.prompt)));
  assert.doesNotMatch(r(/^essen · praesens · du/), /lleva -st/); assert.match(r(/^halten · praesens · er/), /cambia la vocal/);
  assert.match(r(/^tanzen · praesens · du/), /-z/); assert.match(r(/^können · praesens · wir/), /coincide con el infinitivo/);
  assert.match(r(/^möchten · praesens · er/), /irregular/);
});
test('paso 5 (revisor) · pasado: el nivel 2 del conjugar trae regla, «sie (plural)» no rompe y el molde no regala la respuesta', () => {
  const w = app();
  for (const it of ITEMS5.filter((i) => /^pasado-conjugar/.test(i.skill))) assert.doesNotMatch(R(w).reglaAplicada(it) + R(w).pregunta(it), /undefined|plural\)/, it.id);
  const m = ITEMS5.find((i) => i.skill === 'pasado-molde' && i.meta.marco === 'pasado-habe'); assert.doesNotMatch(R(w).pregunta(m), /al final/);
  const c = ITEMS5.find((i) => i.skill === 'pasado-conjugar-presente' && i.meta.sujeto === 'ich'); assert.match(R(w).reglaAplicada(c), /lleva -e/);
});

/* ---- paso 6: artículos (género, plural, indefinido), reglas sin jerga y pistas de tema ocultas ---- */
const ITEMS6 = BASE.filter((i) => i.module === 'artikel');
test('paso 6: artículos — cobertura esperada (1.523 ítems) y todos traen nivel 1 y 2', () => {
  const w = app(), n = (s) => ITEMS6.filter((i) => i.skill === s).length;
  assert.equal(n('genero'), 668); assert.equal(n('plural'), 407); assert.equal(n('indefinido'), 448); assert.equal(ITEMS6.length, 1523);
  for (const it of ITEMS6) { assert.ok(R(w).pregunta(it), 'sin nivel 1: ' + it.id); assert.ok(R(w).reglaAplicada(it), 'sin nivel 2: ' + it.id); }
});
test('paso 6: artículos — nivel 1 sin la respuesta, ≤ 90; nivel 2 ≤ 160; NFC; sin jerga ni undefined', () => {
  const w = app();
  for (const it of ITEMS6) {
    const p = R(w).pregunta(it), q = R(w).reglaAplicada(it);
    for (const a of it.accept) if (a !== it.lemma) assert.ok(!new RegExp('(^|[^a-zäöüß])' + escRe(a.toLowerCase()) + '([^a-zäöüß]|$)').test(p.toLowerCase()), it.id + ' contiene «' + a + '»: ' + p);   // plural igual al singular: el lema ya está en el enunciado
    assert.ok(p.length <= 90, it.id + ' (' + p.length + '): ' + p); assert.ok(q.length <= 160, it.id + ' nivel 2 (' + q.length + '): ' + q);
    for (const t of [p, q]) { assert.equal(t, t.normalize('NFC')); assert.doesNotMatch(t, /undefined|null|NaN|\[object|MEMORY|ALARMA|REUSE|trigger/, it.id); }
  }
});
test('paso 6: género — sólo afirma una regla de terminación si coincide con el artículo', () => {
  const w = app(), g = (l) => ITEMS6.find((i) => i.skill === 'genero' && i.lemma === l);
  assert.match(R(w).reglaAplicada(g('Freundin')), /lo más común es «die», pero hay excepciones/); assert.match(R(w).reglaAplicada(g('Wohnung')), /-ung → die/); assert.match(R(w).reglaAplicada(g('Name')), /No hay una terminación/);
  for (const it of ITEMS6.filter((i) => i.skill === 'genero')) { const m = /Terminación -(\S+) → (der|die|das)/.exec(R(w).reglaAplicada(it)); if (m) assert.equal(m[2], it.answer, it.id); }
});
test('paso 6: plural — nivel 2 coherente con la transformación real', () => {
  const w = app(), r = (l) => R(w).reglaAplicada(ITEMS6.find((i) => i.skill === 'plural' && i.lemma === l));
  assert.match(r('Freundin'), /-innen/); assert.match(r('Stadt'), /cambia la vocal/); assert.match(r('Foto'), /-s/); assert.match(r('Partner'), /no añade nada/);
});
test('paso 6: indefinido — nivel 2 según el género', () => {
  const w = app(), it = ITEMS6.find((i) => i.skill === 'indefinido' && i.answer === 'eine');
  assert.match(R(w).reglaAplicada(it), /femenino/);
});
test('haben/sein: nivel 1 por el resultado («algo cambia en ti»); nivel 2 con el bloque infinitivo – ist/hat – participio', () => {
  const w = app(), h = (l) => ITEMS5.find((i) => i.skill === 'hilfsverb' && i.lemma === l);
  assert.match(R(w).pregunta(h('ankommen')), /algo cambia en ti/); assert.doesNotMatch(R(w).pregunta(h('ankommen')), /lleva objeto|trayecto/);
  assert.match(R(w).reglaAplicada(h('ankommen')), /algo cambia en ti.*sein.*Apréndelo en bloque: ankommen – ist angekommen\./);
  assert.match(R(w).reglaAplicada(h('schlafen')), /haces una actividad.*schlafen – hat geschlafen\./);
  assert.match(R(w).reglaAplicada(h('bleiben')), /excepción.*bleiben – ist geblieben\./);
  for (const it of ITEMS5.filter((i) => i.skill === 'hilfsverb')) assert.ok(it.meta && it.meta.participio, 'sin participio: ' + it.id);
});
test('haben/sein: la explicación de los ejercicios de pasado contrasta actividad y cambio, y da el bloque', () => {
  const e = (id) => TODOS.find((i) => i.id === id).explanation;
  assert.match(e('pas-aux-ankommen'), /llegas: tu lugar cambió → «sein».*Bloque: ankommen – ist angekommen.*Compara: warten \(esperar\) es una actividad: hat gewartet/);
  assert.match(e('pas-aux-einschlafen'), /Compara: schlafen \(dormir\) es un estado: hat geschlafen/);
  assert.match(e('pas-aux-kaufen'), /haces una actividad → «haben».*Bloque: kaufen – hat gekauft/);
  for (const it of TODOS.filter((i) => /^pasado-(auxiliar|pieza)$/.test(i.skill))) assert.doesNotMatch(it.explanation, /vas a otro lugar o cambias de estado/, it.id);
});
test('indefinido: el nivel 1 no muestra el artículo del sustantivo (eso ya sería la respuesta)', () => {
  const w = app(); for (const it of ITEMS6.filter((i) => i.skill === 'indefinido')) assert.doesNotMatch(R(w).pregunta(it), /\b(der|die|das) /i, it.id);
});
test('traducciones: todo ejercicio de gramática con traducción la muestra; los de orden y verbos la tienen por otra vía', () => {
  for (const it of TODOS.filter((i) => ['artikel', 'deklination', 'konnektoren', 'praepositionen', 'satzbau'].includes(i.module) && i.type !== 'order' && i.translation)) assert.equal(it.needs_translation, true, 'traducción oculta: ' + it.id);
});
test('paso 6: las reglas de lecciones-v1 no traen jerga ni numeración en el título', () => {
  const d = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/lecciones-v1/reglas.json'), 'utf8')), txt = JSON.stringify(d.datos, (k, v) => (k === 'fuentes' ? undefined : v));   // los nombres de los archivos de origen no se ven en pantalla
  assert.doesNotMatch(txt, /MEMORY|ALARMA|REUSE|ADUSO|trigger|cheat sheet|chunk/i);
  for (const e of Object.values(d.datos).flat().filter((x) => x && typeof x === 'object')) if (e.titulo) assert.doesNotMatch(e.titulo, /^\s*\d+(\.\d+)*\s*[·.\-:]\s*/, e.titulo);
});
test('paso 6: Wortschatz de-es no muestra la pista de tema; el contexto (traducción) sí', () => {
  const de = TODOS.find((i) => i.module === 'wortschatz' && i.skill === 'de-es' && i.hint);
  const w = abrir(de.id), d = w.document; assert.equal(d.querySelector('.p-hint'), null, 'pista de tema visible');
  const ctx = TODOS.find((i) => i.module === 'wortschatz' && i.skill !== 'de-es' && i.hint && !/^[a-z ]+$/.test(i.hint));
  if (ctx) { const w2 = abrir(ctx.id); assert.ok(w2.document.querySelector('.p-hint, #ver-pista, .p-pista'), 'contexto sin pista'); }
});
test('paso 6 (revisor) · género: días y meses sin texto roto; plural con Umlaut en mayúscula tiene explicación', () => {
  const w = app(), g = ITEMS6.find((i) => i.skill === 'genero' && i.lemma === 'Montag');
  if (g) assert.equal(R(w).reglaAplicada(g), 'Los días de la semana y los meses son «der»: der Montag.');
  const a = ITEMS6.find((i) => i.skill === 'plural' && i.lemma === 'Apfel'); if (a) assert.match(R(w).reglaAplicada(a), /vocal/);
  for (const it of ITEMS6) assert.doesNotMatch(R(w).reglaAplicada(it), /mess|Los día /, it.id);
});

/* ---- ampliación, paso 1: terminaciones de los verbos regulares fuera del presente ---- */
test('ampliación 1: la consulta trae las terminaciones de Präteritum, Perfekt, Futur, Konjunktiv II, Imperativ y Passiv', () => {
  const d = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/consulta/terminaciones.json'), 'utf8')).items, t = (id) => d.find((l) => l.id === id).texto;
  assert.equal(d.length, 6);
  for (const e of ['-te', '-test', '-ten', '-tet']) assert.ok(t('lec-term-praeteritum').includes(e), e);
  for (const e of ['habe', 'hast', 'hat', 'habt', 'ge-', 'hatte']) assert.ok(t('lec-term-perfekt').includes(e), e);
  for (const e of ['werde', 'wirst', 'wird', 'werden', 'werdet']) assert.ok(t('lec-term-futur').includes(e), e);
  for (const e of ['würde', 'würdest', 'würden', 'würdet', 'hätte', 'wäre']) assert.ok(t('lec-term-konj2').includes(e), e);
  for (const e of ['Mach', 'Macht', 'Machen Sie']) assert.ok(t('lec-term-imperativ').includes(e), e);
  assert.ok(t('lec-term-passiv').includes('wird gemacht') && t('lec-term-passiv').includes('wurde gemacht'));
  const idx = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/consulta/indice.json'), 'utf8'));
  assert.ok(idx.archivos.includes('consulta/terminaciones.json')); assert.ok(idx.grupos.some((g) => g.id === 'terminaciones' && g.lecciones.length === 6));
});
test('ampliación 1: el nivel 2 de Präteritum regular dice la terminación concreta de cada persona', () => {
  const w = app(), r = (re) => R(w).reglaAplicada(ITEMS5.find((i) => i.skill === 'praeteritum' && re.test(i.prompt)));
  assert.match(r(/^lernen · praeteritum · du/), /-test/); assert.match(r(/^lernen · praeteritum · wir/), /-ten/); assert.match(r(/^lernen · praeteritum · ihr/), /-tet/);
  assert.match(r(/^arbeiten · praeteritum · du/), /-e \+ -test/);
  const k = ITEMS5.find((i) => i.skill === 'konjunktiv2' && /^lernen · konjunktiv2 · du/.test(i.prompt)); assert.match(R(w).reglaAplicada(k), /würdest/);
});

/* ---- ampliación, paso 4: toda habilidad de gramática tiene nivel 1 y nivel 2 (Wortschatz es vocabulario y no lleva pista de regla) ---- */
test('ampliación 4: TODO ítem de gramática (todos los módulos menos wortschatz) trae nivel 1 y nivel 2, en tamaño y sin fugas', () => {
  const w = app(), gram = TODOS.filter((i) => i.module !== 'wortschatz');
  assert.ok(gram.length >= 11082);
  for (const it of gram) {
    const p = R(w).pregunta(it), q = R(w).reglaAplicada(it);
    assert.ok(p, 'sin nivel 1: ' + it.id + ' (' + it.module + '/' + it.skill + ')'); assert.ok(q, 'sin nivel 2: ' + it.id + ' (' + it.module + '/' + it.skill + ')');
    assert.ok(p.length <= 90, it.id + ' N1 ' + p.length + ': ' + p); assert.ok(q.length <= 160, it.id + ' N2 ' + q.length + ': ' + q);
    for (const t of [p, q]) { assert.equal(t, t.normalize('NFC'), it.id); assert.doesNotMatch(t, /undefined|null|NaN|\[object|MEMORY|ALARMA|REUSE|trigger/, it.id); }
    if (it.type === 'cloze') for (const a of (it.accept || []).filter((x) => x.length > 2)) assert.ok(!new RegExp('(^|[^a-zäöüß])' + escRe(a.toLowerCase()) + '([^a-zäöüß]|$)').test(p.toLowerCase()) || a.toLowerCase() === (it.lemma || '').toLowerCase(), it.id + ' N1 contiene «' + a + '»: ' + p);
  }
});
test('ampliación 4: el comparativo y el superlativo dicen qué cambia (-er, Umlaut, forma propia)', () => {
  const w = app(), r = (s, ans) => R(w).reglaAplicada(TODOS.find((i) => i.module === 'deklination' && i.skill === s && i.answer === ans));
  assert.match(r('komparativ', 'schneller'), /se añade -er/); assert.match(r('komparativ', 'schwächer'), /cambia la vocal/); assert.match(r('komparativ', 'müder'), /sólo se añade -r/);
  assert.match(r('superlativ', 'schnellsten'), /-sten/); assert.match(r('superlativ', 'interessantesten'), /-esten/); assert.match(r('superlativ', 'größten'), /-ß/);
});
test('ampliación 4: wechsel-pair explica Wohin → Akkusativ y Wo → Dativ con las respuestas del par', () => {
  const w = app(), it = TODOS.find((i) => i.skill === 'wechsel-pair' && i.wohin.answer === 'an die'); assert.match(R(w).reglaAplicada(it), /Akkusativ[^.]*«an die».*Dativ[^.]*«an der»/);
});
