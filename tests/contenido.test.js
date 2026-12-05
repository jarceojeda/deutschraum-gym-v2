// Todo el contenido de content/: estructura, NFC, esquemas, validación del motor y privacidad (el repo es público).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DG, CONTENIDO, indice, leerDoc } from './helpers.js';
import { validarArchivo, VALIDADORES } from '../src/contenido/esquemas.js';

const archivosEnDisco = (dir = CONTENIDO, base = '') => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((d) => (d.isDirectory() ? archivosEnDisco(path.join(dir, d.name), base + d.name + '/') : [base + d.name]));
const textoDe = (a) => fs.readFileSync(path.join(CONTENIDO, a), 'utf8');
const todosLosItems = () => indice().filter((e) => e.kind === 'items').flatMap((e) => leerDoc(e.archivo).items);

test('el índice lista exactamente los archivos de content/ y sus recuentos son ciertos', () => {
  const idx = indice();
  assert.deepEqual(idx.map((e) => e.archivo).sort(), archivosEnDisco().filter((f) => f !== 'index.json').sort());
  for (const e of idx) {
    const d = leerDoc(e.archivo);
    assert.equal(d.kind, e.kind, e.archivo); assert.equal(d.tema, e.tema, e.archivo);
    assert.ok(Number.isInteger(d.version) && d.version >= 1, e.archivo + ': sin version');
    if (e.kind === 'items') assert.equal(d.items.length, e.n, e.archivo);
    assert.equal(path.dirname(e.archivo), e.tema, e.archivo + ': el archivo debe estar en la carpeta de su tema');
  }
});

test('todo archivo de content/ está en NFC (nunca NFD) y no pierde diéresis', () => {
  for (const f of archivosEnDisco()) { const t = textoDe(f); assert.equal(t, t.normalize('NFC'), f); }
  const t = todosLosItems().map((i) => JSON.stringify(i)).join('');
  assert.ok(/[äöüß]/.test(t), 'el contenido migrado debe conservar ä/ö/ü/ß');
  assert.ok(!/[\u0300-\u032e\u0330-\u036f]/.test(t), 'no puede haber diacríticos combinantes sueltos');
});

test('los archivos con esquema nuevo (chunk, frame, orden, decision, leccion, feedback) validan con 0 errores', () => {
  for (const e of indice().filter((x) => x.kind in VALIDADORES)) assert.deepEqual(validarArchivo(leerDoc(e.archivo)), [], e.archivo);
});

test('todos los ejercicios (13.575) validan con el motor: 0 errores, ids únicos', () => {
  const items = todosLosItems(), concepts = leerDoc('conceptos/conceptos.json').datos;
  assert.ok(items.length > 13000, String(items.length));
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'ids repetidos entre archivos');
  const rep = DG.items.validate(DG.items.createStore(items), { concepts });
  assert.deepEqual(rep.errors, []);
  // avisos conocidos de la v1: sólo conceptIds sin entrada (md:indefinitpronomen, md:gradpartikeln)
  assert.ok(rep.warnings.every((w) => /concept/i.test(w.code + w.msg)), JSON.stringify(rep.warnings.slice(0, 3)));
});

test('el mazo núcleo (lo que carga el motor por defecto) son 5 temas y el opcional «Más allá del B1» está apagado', () => {
  const nucleo = indice().filter((e) => e.nucleo).map((e) => e.tema).sort();
  assert.deepEqual([...new Set(nucleo)], ['artikel', 'deklination', 'konnektoren', 'praepositionen', 'verben']);
  const beyond = indice().find((e) => e.archivo === 'wortschatz/mas-alla-b1.json');
  assert.equal(beyond.nucleo, false); assert.equal(beyond.n, 693);
});

test('privacidad: sin datos personales, correos, enlaces ni rastro de los apuntes de clase en un repo público', () => {
  const PERSONAL = /jorge|jarceojeda|gmail\.com|@[a-z0-9-]+\.[a-z]{2,}|https?:\/\/|pixel\s*10/i;
  for (const f of archivosEnDisco()) assert.ok(!PERSONAL.test(textoDe(f)), f + ' contiene un dato personal');
  for (const i of todosLosItems()) assert.ok(!/clase-\d/.test(i.source || ''), i.id + ': source nombra una clase');
});

test('correcciones de la auditoría v1 (A1–A4) presentes', () => {
  const items = todosLosItems(), v = items.filter((i) => i.module === 'verben');
  assert.equal(v.filter((i) => i.lemma === 'bewerben').length, 0, 'A1: bewerben sin sich');
  assert.ok(v.filter((i) => i.lemma === 'sich bewerben').length >= 10, 'A1: sich bewerben');
  const brechen = items.find((i) => i.id === 'gx-verb-brechen-aux');
  assert.deepEqual(brechen.accept.sort(), ['haben', 'sein']); assert.equal(brechen.multi_ok, true); // A3
  assert.equal(items.find((i) => i.id === 'gx-verb-treten-aux').accept.length, 2);
  assert.equal(items.find((i) => i.id === 'gx-verb-hängen-pp').answer, 'gehangen'); // A2
  assert.equal(items.find((i) => i.id === 'gx-verb-hängen-colgar-pp').answer, 'gehängt');
  assert.equal(items.filter((i) => /  \(/.test(i.prompt || '')).length, 0, 'A4: doble espacio');
  assert.equal(items.filter((i) => /[!?]\.$/.test(i.hint || '')).length, 0, 'A4: «!.»');
});
