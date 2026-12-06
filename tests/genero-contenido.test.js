// T6 · content/genero/: lista cerrada de terminaciones con su regla y sus excepciones, sustantivos con artículo, ejercicios de UNA sola opción válida,
// feedback diagnóstico por tipo (≤ 3 líneas, sin huecos) y generador reproducible.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { leerDoc } from './helpers.js';
import { DG } from './helpers.js';
import { validarArchivo } from '../src/contenido/esquemas.js';
import { construir } from '../tools/gen-genero.js';
import { GRUPOS } from '../tools/genero-datos.js';

const F = (n) => leerDoc(`genero/${n}.json`);
const terms = F('terminaciones').items, sust = F('sustantivos').items, ejercicios = F('ejercicios').items;
const diagnosticar = (e, o) => ({ tipo: e.meta.tipos[o].t });   // el tipo de error de cada opción viaja en el ejercicio
const porFin = new Map(terms.map((t) => [t.id, t]));
const termina = (s, fin) => s.toLowerCase().endsWith(fin.replace('-', '').toLowerCase());

test('los archivos nuevos validan con los esquemas (terminacion, sustantivo, lección)', () => {
  for (const f of ['terminaciones', 'sustantivos', 'leccion']) assert.deepEqual(validarArchivo(F(f)), [], f);
});

test('cobertura: la lista cerrada incluye -ung, -heit, -keit, -schaft, -chen, -lein, -ismus y -er, cada una con ≥ 6 sustantivos y su regla', () => {
  for (const id of ['ung', 'heit', 'keit', 'schaft', 'chen', 'lein', 'ismus', 'er', 'tion', 'in', 'ling', 'ist', 'ment', 'um']) {
    const t = porFin.get(id); assert.ok(t, `falta la terminación ${id}`);
    assert.equal(sust.filter((s) => s.tipo === 'terminacion' && s.fin === t.fin).length >= 6, true, `${id}: pocos sustantivos`);
    assert.ok(t.regla.length > 20);
  }
  assert.equal(terms.length, 14);
  assert.deepEqual(['ung', 'heit', 'keit', 'schaft'].map((i) => porFin.get(i).articulo), ['die', 'die', 'die', 'die']);
  assert.deepEqual(['chen', 'lein'].map((i) => porFin.get(i).articulo), ['das', 'das']);
  assert.deepEqual(['ismus', 'ling', 'er'].map((i) => porFin.get(i).articulo), ['der', 'der', 'der']);
  assert.equal(porFin.get('er').fiabilidad, 'media'); assert.ok(porFin.get('er').excepciones.length >= 8, '-er: muchas excepciones');
  assert.ok(porFin.get('chen').excepciones.some((e) => e.de === 'der Kuchen'));
});

test('cada sustantivo de una terminación lleva el artículo de esa terminación; cada excepción, otro; ninguno de «sin pista» termina como la lista', () => {
  for (const s of sust) {
    if (s.tipo === 'terminacion') { const t = porFin.get(s.fin.slice(1)); assert.equal(s.articulo, t.articulo, s.id); assert.ok(termina(s.sustantivo, s.fin), s.id); }
    else if (s.tipo === 'excepcion') { const t = porFin.get(s.fin.slice(1)); assert.notEqual(s.articulo, t.articulo, s.id); assert.ok(termina(s.sustantivo, s.fin), s.id); }
    else for (const t of terms) assert.ok(!termina(s.sustantivo, t.fin), `${s.id} termina en ${t.fin}: no es «sin pista»`);
  }
  for (const t of terms) for (const e of t.excepciones) assert.ok(sust.some((s) => s.de === e.de && s.tipo === 'excepcion'), `la excepción ${e.de} no tiene ejercicio`);
  assert.equal(new Set(sust.map((s) => s.sustantivo)).size, sust.length, 'sustantivos repetidos');
});

test('grupos: cada terminación está en un solo grupo, y dentro del grupo hay géneros distintos (si no, la mezcla no entrena nada)', () => {
  const vistas = GRUPOS.flatMap((g) => g.fines);
  assert.deepEqual([...vistas].sort(), terms.map((t) => t.id).sort());
  for (const g of GRUPOS) { assert.ok(new Set(g.fines.map((f) => porFin.get(f).articulo)).size >= 2, g.id); for (const f of g.fines) assert.equal(porFin.get(f).grupo, g.id); }
});

test('cada ejercicio: opciones der/die/das SIEMPRE en ese orden, UNA válida (el artículo del sustantivo) y un tipo de error por cada otra opción', () => {
  assert.equal(ejercicios.length, sust.length);
  for (const e of ejercicios) {
    assert.deepEqual(e.options, ['der', 'die', 'das']); assert.deepEqual(e.accept, [e.answer]);
    assert.ok(['der', 'die', 'das'].includes(e.answer)); assert.equal((e.prompt.match(/___/g) || []).length, 1, e.id);
    const s = sust.find((x) => x.id === e.id); assert.equal(e.answer, s.articulo, e.id); assert.equal(e.prompt, `___ ${s.sustantivo}`);
    assert.deepEqual(Object.keys(e.meta.tipos).sort(), e.options.filter((o) => o !== e.answer).sort(), e.id);
    assert.ok(/^[a-z0-9_.:-]+$/.test(e.id), e.id);
    assert.equal(e.translation, s.es);
  }
  assert.ok(/[äöü]/.test(JSON.stringify(ejercicios)));
  const rep = DG.items.validate(DG.items.createStore(ejercicios)); assert.deepEqual(rep.errors, [], JSON.stringify(rep.errors.slice(0, 2)));
});

test('sustantivos de género ambiguo no entran (der/das Joghurt, der/die See, das/der Teil…): sólo una opción válida de verdad', () => {
  const ambiguos = ['Joghurt', 'See', 'Teil', 'Leiter', 'Band', 'Gehalt', 'Kiefer', 'Tor', 'Radio', 'Ketchup', 'Mayonnaise', 'Cola', 'Bereich', 'Schild', 'Steuer', 'Weise', 'Erbe', 'Kunde'];
  for (const a of ambiguos) assert.ok(!sust.some((s) => s.sustantivo === a), a);
});

test('vocabulario: ≥ 60 sustantivos salen del vocabulario por capítulo y su artículo coincide con el de ese vocabulario', () => {
  const voc = JSON.parse(fs.readFileSync('fuentes/mapa/vocabulario.json', 'utf8')).vocabulario.filter((v) => v.tipo === 'sustantivo');
  const dePorSust = new Map(voc.map((v) => [v.de.replace(/^(der|die|das)\s+/, '').split(/[,/]/)[0].trim(), v.de.split(/\s+/)[0]]));
  let comunes = 0;
  for (const s of sust) { const art = dePorSust.get(s.sustantivo); if (art) { comunes++; assert.equal(s.articulo, art, `${s.sustantivo}: el vocabulario dice «${art}»`); } }
  assert.ok(comunes >= 60, `sólo ${comunes} sustantivos vienen del vocabulario`);
});

test('texto limpio: NFC, sin etiquetas de origen ni jerga, español de Chile', () => {
  const todo = ['terminaciones', 'sustantivos', 'ejercicios', 'leccion'].map((f) => fs.readFileSync(path.join('content/genero', f + '.json'), 'utf8'));
  for (const t of todo) assert.equal(t, t.normalize('NFC'));
  const junto = todo.join('\n');
  assert.ok(!/GA-\d|A[12B]-?\d\d|Das Leben|clase \d|MEMORY|Satzklammer|trigger|Grammatik aktiv/i.test(junto));
  assert.ok(!/\b(autobús|coche|móvil|ordenador|piso|zumo|gafas|billete|vosotros|vale|guay)\b/i.test(junto));
});

test('minilección ≤ 30 s con 2 ejemplos de contraste, y el índice declara los 6 archivos', () => {
  const L = F('leccion').items[0];
  assert.ok((L.texto + ' ' + (L.analogia_es || '')).split(/\s+/).length <= 90);
  assert.equal(L.contraste.length, 2);
  const idx = leerDoc('index.json').archivos.filter((e) => e.tema === 'genero');
  assert.deepEqual(idx.map((e) => e.archivo.split('/')[1]).sort(), ['ejercicios.json', 'leccion.json', 'sustantivos.json', 'terminaciones.json']);
});

test('el generador es reproducible: produce exactamente content/genero/', () => {
  for (const [f, t] of Object.entries(construir())) assert.equal(fs.readFileSync(path.join('content/genero', f), 'utf8'), t, f);
});
