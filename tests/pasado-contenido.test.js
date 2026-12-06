// T7 · content/pasado/: lista cerrada de sein, 5 formas de participio, ejercicios con UNA sola opción válida, tipos de error exactos,
// conjugación completa (presente, Perfekt y los 7 en Präteritum), gerundio, moldes y generador reproducible.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { leerDoc, indice, CONTENIDO } from './helpers.js';
import { validarArchivo, validarMoldes, VERBOS_SEIN, MOLDE_MIN_HUECOS, MOLDE_MAX_HUECOS } from '../src/contenido/esquemas.js';
import { construir } from '../tools/gen-pasado.js';
import { VERBOS, SIETE, GERUNDIO, FRASES_SIETE, PERSONAS, IRREGULARES, PRESENTE_COMPLETO } from '../tools/pasado-datos.js';
import { presente } from '../src/pasado/generar.js';

const piezas = leerDoc('pasado/participios.json').items, marcos = leerDoc('pasado/marcos.json').items;
const frases = leerDoc('pasado/ejercicios.json').items, conj = leerDoc('pasado/conjugar.json').items, moldes = leerDoc('pasado/moldes.json').items;
const todos = [...frases, ...conj, ...moldes];
const porClase = (l, c) => l.filter((e) => e.meta.clase === c);

test('la lista cerrada de sein está completa en las piezas y el resto lleva haben por defecto', () => {
  const lemas = new Set(piezas.map((p) => p.lema));
  for (const v of VERBOS_SEIN) { assert.ok(lemas.has(v), `falta ${v}`); assert.equal(piezas.find((p) => p.lema === v).aux, 'sein', v); }
  for (const p of piezas.filter((x) => !VERBOS_SEIN.includes(x.lema))) assert.equal(p.aux, 'haben', p.lema);
  for (const v of ['fahren', 'gehen', 'kommen', 'fliegen', 'bleiben', 'werden', 'sein', 'passieren']) assert.ok(VERBOS_SEIN.includes(v), v);
  assert.deepEqual(validarArchivo(leerDoc('pasado/participios.json')), []);
  assert.equal(piezas.length, VERBOS.length); assert.equal(new Set(piezas.map((p) => p.lema)).size, piezas.length);
});

test('las 5 formas de participio están cubiertas, con verbos de A1 y A2', () => {
  for (const f of ['regular', 'fuerte', 'mixto', 'separable', 'inseparable']) assert.ok(piezas.filter((p) => p.forma === f).length >= 2, f);
  assert.ok(piezas.filter((p) => p.forma === 'fuerte').length >= 10);
  assert.ok(piezas.some((p) => p.nivel === 'A1') && piezas.some((p) => p.nivel === 'A2'));
  // comprobación independiente de la regla del ge- (no reutiliza el validador)
  for (const p of piezas) {
    if (p.forma === 'inseparable') assert.ok(!p.participio.startsWith('ge') || p.lema.startsWith('ge'), p.id);
    else if (p.forma === 'separable') assert.ok(p.participio === p.prefijo + 'ge' + p.participio.slice(p.prefijo.length + 2) && p.lema.startsWith(p.prefijo), p.id);
    else assert.ok(p.participio.startsWith('ge'), p.id);
  }
});

test('cada ejercicio: un solo hueco, 3–4 opciones distintas, UNA válida y un tipo de error exacto por opción equivocada', () => {
  assert.ok(todos.length > 1000);
  assert.equal(new Set(todos.map((e) => e.id)).size, todos.length);
  for (const e of todos) {
    assert.equal((e.prompt.match(/___/g) || []).length, 1, e.id); assert.ok(e.options.length >= 3 && e.options.length <= 5, e.id);
    assert.equal(new Set(e.options).size, e.options.length, e.id); assert.deepEqual(e.accept, [e.answer], e.id); assert.equal(e.options.filter((o) => o === e.answer).length, 1, e.id);
    assert.deepEqual(Object.keys(e.meta.tipos).sort(), e.options.filter((o) => o !== e.answer).sort(), e.id);
    assert.ok(e.meta.rutina && e.meta.lema, e.id); assert.ok(/^[a-z0-9_.:-]+$/.test(e.id), e.id); assert.ok(e.translation && e.translation.length > 3, e.id);
  }
});

test('cada pieza de frase: el auxiliar sale de la lista cerrada, habe/bin va 2.º tras el inicio y el participio queda al final', () => {
  const piezasFrase = porClase(frases, 'pieza'), v = new Map(VERBOS.map((x) => [x.lema, x]));
  assert.equal(piezasFrase.length, VERBOS.filter((x) => !x.sinFrase).length);
  for (const e of piezasFrase) {
    const d = v.get(e.meta.lema), sein = VERBOS_SEIN.includes(d.lema), pal = e.answer.split(' ');
    assert.equal(e.meta.aux, sein ? 'sein' : 'haben', e.id);
    assert.ok(['bin', 'ist'].includes(pal[0]) === sein && ['habe', 'hat'].includes(pal[0]) === !sein, e.id + ': auxiliar ' + pal[0]);
    assert.equal(pal.at(-1), d.part, e.id);
    const completa = e.prompt.replace('___', e.answer); assert.ok(completa.endsWith('.'), e.id);
    assert.equal(e.options.find((o) => e.meta.tipos[o] && e.meta.tipos[o].t === 'tiempo').split(' ')[0], d.pret, e.id);
  }
  assert.ok(!frases.some((e) => e.meta.lema === 'sein' && e.meta.clase !== 'siete'), 'sein va en Präteritum (war): no hay frase de Perfekt con sein');
});

test('los 7 verbos cortos: 7 verbos × 2 frases, y sólo el Präteritum suelto vale', () => {
  assert.deepEqual(SIETE.map((s) => s.lema), ['sein', 'haben', 'können', 'wollen', 'müssen', 'dürfen', 'sollen']);
  const siete = porClase(frases, 'siete'); assert.equal(siete.length, FRASES_SIETE.length);
  for (const s of SIETE) assert.equal(siete.filter((e) => e.meta.lema === s.lema).length, 2, s.lema);
  for (const e of siete) {
    assert.deepEqual(Object.values(e.meta.tipos).map((t) => t.t).sort(), ['mezcla', 'persona', 'presente'], e.id);
    const mezcla = e.options.find((o) => e.meta.tipos[o]?.t === 'mezcla'); assert.equal(mezcla.split(' ')[1], e.answer, e.id);
    assert.ok(!/ge[a-zäöü]+(t|en)$/.test(e.answer), e.id);
  }
});

test('conjugar el verbo completo: 6 personas de presente y de Perfekt por verbo, y 6 de Präteritum por cada uno de los 7', () => {
  const conjugables = VERBOS.filter((v) => !v.noConj);
  for (const v of conjugables) {
    for (const clase of ['conj-pres', 'conj-perfekt']) {
      const e = conj.filter((x) => x.meta.clase === clase && x.meta.lema === v.lema);
      assert.equal(e.length, 6, `${v.lema} ${clase}`); assert.deepEqual(e.map((x) => x.meta.sujeto), PERSONAS.map((p) => p.pron), v.lema);
    }
    const aux = PERSONAS.map((p) => p.aux[v.aux === 'sein' ? 1 : 0]);
    conj.filter((x) => x.meta.clase === 'conj-perfekt' && x.meta.lema === v.lema).forEach((x, i) => assert.equal(x.answer, `${aux[i]} ${v.part}`, x.id));   // el auxiliar concuerda y el participio no cambia
  }
  for (const s of SIETE) {
    const e = conj.filter((x) => x.meta.clase === 'conj-pret' && x.meta.lema === s.lema); assert.equal(e.length, 6, s.lema);
    assert.deepEqual(e.map((x) => x.answer), s.pret, s.lema);
  }
  assert.equal(conj.length, conjugables.length * 12 + SIETE.length * 6);
});

test('presente: tablas comprobadas a mano (vocal que cambia, -e- de apoyo, -s/-z, separables) y wir = sie = infinitivo', () => {
  const D = { IRREGULARES, PRESENTE_COMPLETO }, v = (l) => VERBOS.find((x) => x.lema === l);
  const T = {
    fahren: ['fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'], essen: ['esse', 'isst', 'isst', 'essen', 'esst', 'essen'], arbeiten: ['arbeite', 'arbeitest', 'arbeitet', 'arbeiten', 'arbeitet', 'arbeiten'],
    reisen: ['reise', 'reist', 'reist', 'reisen', 'reist', 'reisen'], putzen: ['putze', 'putzt', 'putzt', 'putzen', 'putzt', 'putzen'], werden: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'],
    einladen: ['lade ein', 'lädst ein', 'lädt ein', 'laden ein', 'ladet ein', 'laden ein'], fernsehen: ['sehe fern', 'siehst fern', 'sieht fern', 'sehen fern', 'seht fern', 'sehen fern'],
    finden: ['finde', 'findest', 'findet', 'finden', 'findet', 'finden'], lesen: ['lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'], vergessen: ['vergesse', 'vergisst', 'vergisst', 'vergessen', 'vergesst', 'vergessen'],
  };
  for (const [l, esperado] of Object.entries(T)) assert.deepEqual(presente(v(l), D).formas, esperado, l);
  for (const x of VERBOS.filter((y) => !y.noConj)) { const f = presente(x, D).formas; assert.equal(f[3], f[5], x.lema); assert.ok(f[3].startsWith(x.sep ? x.lema.slice(x.sep.length) : x.lema), x.lema); }
});

test('conjugar: las opciones de presente incluyen el error «no cambió la vocal» y las de Perfekt los 3 errores (persona, auxiliar, participio)', () => {
  const de = (l, i) => conj.find((x) => x.id === `pas-conj-pres-${l}-${i}`);
  assert.deepEqual(Object.entries(de('fahren', 2).meta.tipos).find(([, t]) => t.t === 'vocal')[0], 'fahrst');
  // fahren, fliegen, laufen, reisen y wandern: «habe gefahren» sin complemento también se oye bien, así que el 3.er distractor es otra persona (nunca el otro auxiliar)
  const DUDOSO = ['fahren', 'fliegen', 'laufen', 'reisen', 'wandern'];
  for (const e of conj.filter((x) => x.meta.clase === 'conj-perfekt')) {
    const ts = Object.values(e.meta.tipos).map((t) => t.t).sort().map((t) => (t === 'ge' ? 'participio' : t));
    assert.deepEqual(ts, DUDOSO.includes(e.meta.lema) ? ['participio', 'persona', 'persona'] : ['auxiliar', 'participio', 'persona'], e.id);
    if (DUDOSO.includes(e.meta.lema)) assert.ok(!e.options.some((o) => o.startsWith('habe ') || o.startsWith('hast ') || o.startsWith('hat ') || o.startsWith('haben ') || o.startsWith('habt ')) || e.meta.aux === 'haben', e.id);
  }
  for (const e of conj.filter((x) => x.meta.clase === 'conj-pret')) assert.deepEqual(Object.values(e.meta.tipos).map((t) => t.t).sort(), ['persona', 'persona', 'presente'], e.id);
});

test('gerundio: «estoy comiendo» = presente (+ gerade); el calco «sein + -end» y el pasado son errores', () => {
  const g = porClase(frases, 'gerundio'); assert.equal(g.length, GERUNDIO.length); assert.ok(g.length >= 12);
  for (const e of g) {
    assert.deepEqual(Object.values(e.meta.tipos).map((t) => t.t).sort(), ['ahora', 'gerundio', 'persona'], e.id);
    const calco = e.options.find((o) => e.meta.tipos[o]?.t === 'gerundio'); assert.ok(/^(bin|bist|ist|sind|seid) \S+end$/.test(calco), calco);
    assert.ok(/gerade|jetzt/.test(e.prompt), e.id + ': el contexto de «ahora» está en la frase');
    assert.ok(!/end$/.test(e.answer), e.id);
  }
});

test('moldes: 4 marcos en 2 grupos, series de 8–12, el auxiliar viene en el marco y el participio queda al final', () => {
  assert.deepEqual(validarMoldes(marcos), []); assert.equal(marcos.length, 4);
  assert.deepEqual([...new Set(marcos.map((m) => m.grupo))].sort(), ['pasado-ge', 'pasado-klammer']);
  for (const m of marcos) assert.ok(m.huecos.length >= MOLDE_MIN_HUECOS && m.huecos.length <= MOLDE_MAX_HUECOS, m.id);
  assert.equal(moldes.length, marcos.reduce((s, m) => s + m.huecos.length, 0));
  const v = new Map(VERBOS.map((x) => [x.lema, x]));
  for (const e of moldes) {
    const m = marcos.find((x) => x.id === e.meta.marco), h = m.huecos.find((x) => x.respuesta === e.answer);
    assert.ok(h, e.id); assert.equal(e.prompt, m.plantilla); assert.equal(e.translation, h.es); assert.deepEqual(e.options, [h.respuesta, ...h.distractores]);
    assert.equal(e.answer.split(' ').at(-1), v.get(e.meta.lema).part, e.id);   // el participio, al final
    assert.ok(e.options.some((o) => e.meta.tipos[o]?.t === 'orden') || m.grupo === 'pasado-ge', e.id);
  }
  assert.ok(moldes.some((e) => Object.values(e.meta.tipos).some((t) => t.t === 'orden')), 'hay errores de orden (participio fuera del final)');
});

test('español de Chile y sin etiquetas de origen en los textos visibles', () => {
  const visibles = JSON.stringify([...todos.map((e) => [e.translation, e.explanation, e.hint]), ...leerDoc('pasado/leccion.json').items, ...piezas.map((p) => p.es), ...marcos.map((m) => [m.nota, m.pregunta])]);
  assert.ok(!/ordenador|\bmóvil|\bcoche\b|\bzumo\b|\bgafas\b|vosotros|billete|\bpiso\b|autobús|\bhe (comprado|hecho|ido)\b/i.test(visibles), 'vocabulario de España');
  assert.ok(!/GA-\d|A[12]-\d\d|Das Leben|clase \d|Grammatik aktiv|MEMORY|Satzklammer|trigger/i.test(visibles), 'etiqueta de origen o jerga');
  assert.ok(/[äöüß]/.test(visibles));
});

test('lecciones ≤ 30 s, todo en NFC y el índice declara los 7 archivos', () => {
  assert.deepEqual(validarArchivo(leerDoc('pasado/leccion.json')), []);
  assert.deepEqual(leerDoc('pasado/leccion.json').items.map((d) => d.id), ['lec-pasado', 'lec-conjugar', 'lec-moldes-pasado']);
  for (const L of leerDoc('pasado/leccion.json').items) assert.ok((L.texto + (L.analogia_es || '')).split(/\s+/).length <= 90, L.id);
  for (const f of fs.readdirSync(path.join(CONTENIDO, 'pasado'))) { const t = fs.readFileSync(path.join(CONTENIDO, 'pasado', f), 'utf8'); assert.equal(t, t.normalize('NFC'), f); }
  const idx = indice().filter((e) => e.tema === 'pasado').map((e) => e.archivo.split('/')[1]).sort();
  assert.deepEqual(idx, ['conjugar.json', 'datos.json', 'ejercicios.json', 'leccion.json', 'marcos.json', 'moldes.json', 'participios.json']);
});

test('el generador es reproducible: lo escrito en content/pasado/ es exactamente lo que genera', () => {
  const a = construir(), b = construir();
  assert.deepEqual(a, b);
  for (const [f, t] of Object.entries(a)) assert.equal(fs.readFileSync(path.join(CONTENIDO, 'pasado', f), 'utf8'), t, f);
});

test('conjugar: cada verbo y tiempo es UNA unidad del motor con sus 6 personas (como Verben en la v1), así las personas salen parejo', async () => {
  const { DG } = await import('./helpers.js');
  const store = DG.items.createStore(conj);
  const unidades = Object.values(store.unitInfo);
  assert.equal(unidades.length, 65 * 2 + 7, '65 verbos × (presente, Perfekt) + 7 en Präteritum');
  for (const u of unidades) {
    assert.equal(u.items.length, 6, `${u.unit}: seis personas por unidad`);
    assert.equal(new Set(u.items.map((e) => e.prompt.split(' ')[0])).size, 6, `${u.unit}: una persona distinta por ejercicio`);
  }
});
