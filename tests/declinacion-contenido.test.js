// T9 · «Caso y adjetivos»: esquema y contenido. Una sola respuesta válida, distractores que son errores reales, NFC, traducción, español de Chile,
// el caso viene de las listas de T8b, cobertura de todas las celdas (caso × género × grupo) y reproducibilidad.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { leerDoc, RAIZ } from './helpers.js';
import { ARTICULOS, TERMINACIONES, CASOS, GENEROS, GRUPOS, FUNCIONES, DOS_VIAS } from '../src/declinacion/tablas.js';
import { LISTAS } from '../src/caso/ruta.js';
import { VERBOS, AKK_VERBOS } from '../tools/verbos-dativ-datos.js';
import { construir } from '../tools/gen-declinacion.js';
import { validarArchivo, validarLeccion } from '../src/contenido/esquemas.js';
import { generar } from '../src/declinacion/generar.js';
import * as D from '../tools/declinacion-datos.js';

const E = leerDoc('declinacion/ejercicios.json').items, ART = E.filter((e) => e.meta.uso === 'articulo'), ADJ = E.filter((e) => e.meta.uso === 'adjetivo');
const textos = (e) => [e.prompt, e.translation, e.explanation, e.answer, ...e.options, e.meta.motivo];

test('las formas coinciden con una tabla escrita a mano aparte (por si una cifra de tablas.js estuviera mal)', () => {
  assert.deepEqual(ARTICULOS.der, { m: ['der', 'den', 'dem'], f: ['die', 'die', 'der'], n: ['das', 'das', 'dem'], pl: ['die', 'die', 'den'] });
  assert.deepEqual(ARTICULOS.ein, { m: ['ein', 'einen', 'einem'], f: ['eine', 'eine', 'einer'], n: ['ein', 'ein', 'einem'] });
  assert.deepEqual(ARTICULOS.kein.pl, ['keine', 'keine', 'keinen']); assert.deepEqual(ARTICULOS.mein.f, ['meine', 'meine', 'meiner']);
  assert.deepEqual(TERMINACIONES.weak, { m: ['e', 'en', 'en'], f: ['e', 'e', 'en'], n: ['e', 'e', 'en'], pl: ['en', 'en', 'en'] });
  assert.deepEqual(TERMINACIONES.mixed, { m: ['er', 'en', 'en'], f: ['e', 'e', 'en'], n: ['es', 'es', 'en'], pl: ['en', 'en', 'en'] });
  assert.deepEqual(TERMINACIONES.strong, { m: ['er', 'en', 'em'], f: ['e', 'e', 'er'], n: ['es', 'es', 'em'], pl: ['e', 'e', 'en'] });
});
test('cada ejercicio tiene UNA sola respuesta válida: opciones sin repetir, la respuesta una vez, 3–4 opciones y un tipo de error por cada equivocada', () => {
  assert.ok(E.length >= 160, `solo hay ${E.length}`);
  const ids = new Set();
  for (const e of E) {
    assert.ok(!ids.has(e.id), `id repetido ${e.id}`); ids.add(e.id);
    assert.equal(e.type, 'cloze'); assert.deepEqual(e.accept, [e.answer], e.id);
    assert.equal(new Set(e.options).size, e.options.length, `${e.id}: opciones repetidas`);
    assert.equal(e.options.filter((o) => o === e.answer).length, 1, e.id);
    assert.ok(e.options.length >= 3 && e.options.length <= 4, `${e.id}: ${e.options.length} opciones`);
    assert.equal((e.prompt.match(/___/g) || []).length, 1, e.id);
    const malas = e.options.filter((o) => o !== e.answer); assert.deepEqual(Object.keys(e.meta.tipos).sort(), [...malas].sort(), e.id);
    for (const t of Object.values(e.meta.tipos)) assert.ok(['caso', 'genero', 'grupo', 'terminacion'].includes(t.t), e.id);
  }
});
test('los distractores son errores REALES: cada uno es la forma correcta de otro caso, género o grupo, y nunca la de este hueco', () => {
  for (const e of ART) {
    const m = e.meta, ci = CASOS.indexOf(m.caso);
    for (const [o, t] of Object.entries(e.meta.tipos)) {
      assert.notEqual(o, ARTICULOS[m.familia][m.genero][ci], e.id);
      if (t.t === 'caso') assert.ok(CASOS.some((c, i) => i !== ci && ARTICULOS[m.familia][m.genero][i] === o), `${e.id}/${o}`);
      if (t.t === 'genero') assert.ok(GENEROS.some((g) => g !== m.genero && ARTICULOS[m.familia][g] && ARTICULOS[m.familia][g][ci] === o), `${e.id}/${o}`);
    }
  }
  for (const e of ADJ) {
    const m = e.meta, ci = CASOS.indexOf(m.caso), fin = (o) => o.slice(1);
    assert.equal(e.answer, `-${TERMINACIONES[m.grupo][m.genero][ci]}`, e.id);
    for (const [o, t] of Object.entries(e.meta.tipos)) {
      assert.notEqual(fin(o), TERMINACIONES[m.grupo][m.genero][ci], e.id);
      if (t.t === 'grupo') assert.ok(GRUPOS.some((k) => k !== m.grupo && TERMINACIONES[k][m.genero][ci] === fin(o)), `${e.id}/${o}`);
      if (t.t === 'caso') assert.ok(CASOS.some((c, i) => i !== ci && TERMINACIONES[m.grupo][m.genero][i] === fin(o)), `${e.id}/${o}`);
      if (t.t === 'genero') assert.ok(GENEROS.some((g) => g !== m.genero && TERMINACIONES[m.grupo][g][ci] === fin(o)), `${e.id}/${o}`);
    }
  }
});
test('todo el texto está en NFC, con traducción en español y sin jerga ni palabras de España', () => {
  const prohibidas = /\b(coche|móvil|ordenador|zumo|gafas|vosotros|billete|autobús|MEMORY|Satzklammer|trigger)\b/i;
  for (const e of E) {
    assert.equal(e.needs_translation, true, `${e.id}: la traducción debe mostrarse`); assert.ok(e.translation && e.translation.length > 8, `${e.id}: sin traducción`);
    assert.doesNotMatch(e.translation, /[A-Za-z]+ (der|die|das|den|dem) /, `${e.id}: la traducción parece alemana`);
    for (const t of textos(e).filter(Boolean)) { assert.equal(t, t.normalize('NFC'), `${e.id}: no es NFC`); assert.doesNotMatch(t, prohibidas, `${e.id}: ${t}`); }
  }
  for (const f of ['feedback', 'decision', 'leccion']) { const txt = fs.readFileSync(`${RAIZ}/content/declinacion/${f}.json`, 'utf8'); assert.equal(txt, txt.normalize('NFC'), f); assert.doesNotMatch(txt, prohibidas, f); }
});
test('el caso viene de las listas de T8b: verbos con Dativ, verbos con Akkusativ, preposiciones por caso y dos vías', () => {
  const dat = new Set(VERBOS.map((v) => v[0])), akk = new Set(AKK_VERBOS.map((v) => v[0])), pd = new Set(LISTAS.dativ.preps), pa = new Set(LISTAS.akkusativ.preps), dv = new Set(DOS_VIAS);
  const lista = { dverbo: dat, akk, pdat: pd, pakk: pa, wohin: dv, wo: dv };
  for (const e of E) {
    const { fun, via, caso } = e.meta; assert.equal(FUNCIONES[fun].caso, caso, e.id);
    if (fun === 'suj') assert.equal(via, null, e.id); else assert.ok(lista[fun].has(via), `${e.id}: «${via}» no está en la lista de ${fun}`);
  }
  assert.ok(new Set(E.filter((e) => e.meta.fun === 'dverbo').map((e) => e.meta.via)).size >= 6, 'pocos verbos con Dativ distintos');
  assert.ok(new Set(E.filter((e) => e.meta.fun === 'pdat').map((e) => e.meta.via)).size >= 5, 'pocas preposiciones de Dativ distintas');
});
test('cobertura: cada caso × género tiene ≥ 3 frases de artículo y cada grupo × caso × género ≥ 2 de adjetivo', () => {
  for (const c of CASOS) for (const g of GENEROS) assert.ok(ART.filter((e) => e.meta.caso === c && e.meta.genero === g).length >= 3, `artículo ${c} ${g}`);
  for (const k of GRUPOS) for (const c of CASOS) for (const g of GENEROS) assert.ok(ADJ.filter((e) => e.meta.grupo === k && e.meta.caso === c && e.meta.genero === g).length >= 2, `adjetivo ${k} ${c} ${g}`);
  for (const b of CASOS) assert.ok(ART.filter((e) => e.meta.bloque === b).length >= 20, `bloque ${b}`);
  for (const b of GRUPOS) assert.ok(ADJ.filter((e) => e.meta.bloque === b).length >= 20, `bloque ${b}`);
});
test('niveles: artículos A1–A2, adjetivos tras der/ein A2 y sin artículo B1', () => {
  for (const e of ART) assert.equal(e.level, e.meta.caso === 'Dat' ? 'A2' : 'A1', e.id);
  for (const e of ADJ) assert.equal(e.level, e.meta.grupo === 'strong' ? 'B1' : 'A2', e.id);
});
test('la generación falla en voz alta si una frase usa la forma equivocada (no se publica un error)', () => {
  const base = { LEXICO: D.LEXICO, ARTICULO: [], ADJETIVO: [] };
  assert.throws(() => generar({ ...base, ARTICULO: [['Ich sehe {dem} Hund im Park.', 'Veo al perro.', 'm', 'akk', 'sehen']] }), /no es la forma/);
  assert.throws(() => generar({ ...base, ARTICULO: [['Ich sehe {den} Hund im Park.', 'Veo al perro.', 'f', 'akk', 'sehen']] }), /no es la forma|sustantivo/);
  assert.throws(() => generar({ ...base, ARTICULO: [['Ich sehe {die} Tür.', 'Veo la puerta.', 'm', 'akk', 'sehen']] }), /no es la forma|sustantivo/);
  assert.throws(() => generar({ ...base, ADJETIVO: [['Ich sehe den alt{er} Mann.', 'Veo al hombre mayor.', 'm', 'akk', 'sehen']] }), /terminación/);
  assert.throws(() => generar({ ...base, ADJETIVO: [['Ich sehe den alt{en} Hunde.', 'Veo al hombre mayor.', 'm', 'akk', 'sehen']] }), /sustantivo/);
  assert.throws(() => generar({ ...base, ARTICULO: [['Ich sehe {den} Hund.', 'Veo al perro.', 'm', 'suj']] }), /no es la forma/);
  assert.throws(() => generar({ ...base, ARTICULO: [['{Der} Hund schläft.', 'El perro duerme.', 'm', 'suj']] }), /empezar/);
});
test('lecciones y rutinas válidas (≤ 30 s, 3 preguntas) y la rutina del adjetivo empieza por «qué hay antes»', () => {
  for (const f of ['feedback', 'decision', 'leccion']) assert.deepEqual(validarArchivo(leerDoc(`declinacion/${f}.json`)), [], f);
  const dec = leerDoc('declinacion/decision.json').items, lec = leerDoc('declinacion/leccion.json').items;
  assert.equal(dec.length, 2); assert.equal(lec.length, 2);
  for (const d of dec) assert.equal(d.pasos.length, 3, d.id);
  assert.match(dec.find((d) => d.id === 'dec-decl-adjetivo').pasos[0], /antes del adjetivo/);
  assert.match(dec.find((d) => d.id === 'dec-decl-articulo').pasos[0], /función/);
  for (const l of lec) assert.deepEqual(validarLeccion(l), [], l.id);
});
test('reproducible: lo escrito en content/declinacion/ es exactamente lo que generan los datos', () => {
  for (const [f, t] of Object.entries(construir())) assert.equal(fs.readFileSync(`${RAIZ}/content/declinacion/${f}`, 'utf8'), t, f);
});
test('la tabla de la v1 se retiró como forma de estudiar: no se publica ni la usa ninguna pantalla', async () => {
  const { TEMAS_PUBLICOS } = await import('../tools/build-site.js');
  assert.ok(!TEMAS_PUBLICOS.includes('tablas') && !TEMAS_PUBLICOS.includes('deklination'));
  assert.ok(TEMAS_PUBLICOS.includes('declinacion'));
  for (const f of fs.readdirSync(`${RAIZ}/src/ui`)) assert.doesNotMatch(fs.readFileSync(`${RAIZ}/src/ui/${f}`, 'utf8'), /content\/tablas|tablas\.json/, f);
});
