// tools/migrar-v1.js: las correcciones, el NFC y la reproducibilidad (si la v1 está al lado).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { aNFC, corregir, origenGenerico } from '../tools/migrar-v1.js';
import { RAIZ } from './helpers.js';

const base = { module: 'verben', level: 'B1', type: 'cloze', skill: 'praesens', answer: 'x', accept: ['x'], options: [] };

test('aNFC convierte NFD a NFC en cualquier profundidad (y no toca números ni booleanos)', () => {
  const nfd = 'Müller über Straße'.normalize('NFD');
  assert.notEqual(nfd, 'Müller über Straße');
  const r = aNFC({ a: [nfd, { b: nfd, n: 3, ok: true }], [nfd]: 1 });
  assert.equal(r.a[0], 'Müller über Straße'); assert.equal(r.a[1].b, 'Müller über Straße'); assert.equal(r.a[1].n, 3); assert.equal(r.a[1].ok, true);
  assert.deepEqual(Object.keys(r).sort(), ['Müller über Straße', 'a']);
});

test('origenGenerico borra el número de clase y conserva lo demás', () => {
  assert.equal(origenGenerico('clase-012'), 'v1:clases');
  assert.equal(origenGenerico('beyond-clase-050'), 'v1:clases-mas-alla');
  assert.equal(origenGenerico('a1-2.4.4'), 'v1:referencia-a1');
  assert.equal(origenGenerico('gen+d244'), 'gen+d244');
  assert.equal(origenGenerico(undefined), undefined);
});

test('A1: bewerben pasa a «sich bewerben» (lema, id y enunciado)', () => {
  const items = [{ ...base, id: 'gx-verb-bewerben-praesens-ich', lemma: 'bewerben', prompt: 'bewerben · praesens · ich' }];
  const bit = {}; corregir(items, bit);
  assert.equal(items[0].lemma, 'sich bewerben'); assert.equal(items[0].id, 'gx-verb-sich_bewerben-praesens-ich');
  assert.equal(items[0].prompt, 'sich bewerben · praesens · ich'); assert.equal(bit['A1 bewerben → sich bewerben'], 1);
});
test('A1: si el id nuevo ya existe, para en vez de pisarlo', () => {
  const items = [{ ...base, id: 'gx-verb-bewerben-x', lemma: 'bewerben', prompt: 'p' }, { ...base, id: 'gx-verb-sich_bewerben-x', lemma: 'sich bewerben', prompt: 'p' }];
  assert.throws(() => corregir(items, {}), /ya existe/);
});
test('A3: brechen acepta haben y sein con pista y multi_ok', () => {
  const items = [{ ...base, id: 'gx-verb-brechen-aux', lemma: 'brechen', skill: 'hilfsverb', answer: 'haben', accept: ['haben'], options: ['haben', 'sein'], prompt: 'brechen · Perfekt: haben o sein' }];
  corregir(items, {});
  assert.deepEqual(items[0].accept, ['haben', 'sein']); assert.equal(items[0].multi_ok, true); assert.match(items[0].hint, /haben = .*sein = /);
});
test('A4: espacio doble antes del paréntesis y «!.» al final de una pista', () => {
  const items = [{ ...base, module: 'deklination', id: 'a', prompt: 'Wegen ___ Wetters.  (wegen: por)', hint: 'Komm mit!.' }];
  corregir(items, {});
  assert.equal(items[0].prompt, 'Wegen ___ Wetters. (wegen: por)'); assert.equal(items[0].hint, 'Komm mit!');
});
test('corregir es idempotente', () => {
  const mk = () => [{ ...base, id: 'gx-verb-bewerben-a', lemma: 'bewerben', prompt: 'bewerben · a' }, { ...base, id: 'b', prompt: 'x  (y)', lemma: 'z' }];
  const a = mk(); corregir(a, {}); const copia = JSON.stringify(a); corregir(a, {}); assert.equal(JSON.stringify(a), copia);
});

// Reproducibilidad: sólo si la v1 está junto al repo (en CI de la v2 no está y se omite).
const V1 = process.env.DG_V1 || path.join(RAIZ, '..', 'deutschraum-gym');
test('migrar-v1.js reproduce exactamente content/ y el informe', { skip: !fs.existsSync(path.join(V1, 'data')) && 'la v1 no está junto al repo' }, () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'migra-'));
  try {
    execFileSync('node', [path.join(RAIZ, 'tools', 'migrar-v1.js'), '--v1', V1, '--salida', tmp], { stdio: 'pipe' });
    const lista = (d, b = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? lista(path.join(d, x.name), b + x.name + '/') : [b + x.name]));
    // content/ también guarda contenido NUEVO de la v2 (entradas `propio` del índice): la migración sólo responde de lo migrado.
    const idxRepo = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content', 'index.json'), 'utf8'));
    const propias = idxRepo.archivos.filter((e) => e.propio).map((e) => e.archivo);
    const temasPropios = new Set(idxRepo.archivos.filter((e) => e.propio).map((e) => e.tema));
    const migrados = (f) => f !== 'index.json' && !propias.includes(f) && !temasPropios.has(f.split('/')[0]);
    const a = lista(path.join(tmp, 'content')).filter(migrados).sort(), b = lista(path.join(RAIZ, 'content')).filter(migrados).sort();
    assert.deepEqual(a, b);
    for (const f of a) assert.equal(fs.readFileSync(path.join(tmp, 'content', f), 'utf8'), fs.readFileSync(path.join(RAIZ, 'content', f), 'utf8'), f);
    const idxTmp = JSON.parse(fs.readFileSync(path.join(tmp, 'content', 'index.json'), 'utf8'));
    assert.deepEqual(idxTmp, { ...idxRepo, archivos: idxRepo.archivos.filter((e) => !e.propio) }, 'índice migrado = índice del repo sin lo propio');
    assert.equal(fs.readFileSync(path.join(tmp, 'docs', 'MIGRACION-INFORME.md'), 'utf8'), fs.readFileSync(path.join(RAIZ, 'docs', 'MIGRACION-INFORME.md'), 'utf8'));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
