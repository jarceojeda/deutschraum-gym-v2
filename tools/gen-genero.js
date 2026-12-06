// Genera content/genero/ desde los datos originales (tools/genero-datos.js). Reproducible: node tools/gen-genero.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generar } from '../src/genero/generar.js';
import { validarArchivo } from '../src/contenido/esquemas.js';
import * as D from './genero-datos.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMA = 'genero', DIR = path.join(RAIZ, 'content', TEMA);
const doc = (kind, items) => ({ kind, version: 1, tema: TEMA, origen: 'v2:original', items });
const texto = (d) => (`{"kind":"${d.kind}","version":${d.version},"tema":"${d.tema}","origen":"${d.origen}","items":[\n` + d.items.map((i) => JSON.stringify(i)).join(',\n') + '\n]}\n').normalize('NFC');

export function construir() {
  const { terminaciones, sustantivos, ejercicios } = generar(D);
  const archivos = {
    'terminaciones.json': doc('terminacion', terminaciones), 'sustantivos.json': doc('sustantivo', sustantivos), 'ejercicios.json': doc('items', ejercicios),
    'feedback.json': doc('feedback', D.FEEDBACK), 'decision.json': doc('decision', [D.DECISION]), 'leccion.json': doc('leccion', [D.LECCION]),
  };
  const errs = ['terminaciones.json', 'sustantivos.json', 'feedback.json', 'decision.json', 'leccion.json'].flatMap((f) => validarArchivo(archivos[f]));
  if (errs.length) throw new Error(`genero: ${errs[0].code} ${errs[0].id || ''} ${errs[0].msg}`);
  return Object.fromEntries(Object.entries(archivos).map(([f, d]) => [f, texto(d)]));
}

export function generarGenero() {
  const archivos = construir();
  fs.mkdirSync(DIR, { recursive: true });
  for (const [f, t] of Object.entries(archivos)) fs.writeFileSync(path.join(DIR, f), t);
  const rutaIdx = path.join(RAIZ, 'content', 'index.json'), idx = JSON.parse(fs.readFileSync(rutaIdx, 'utf8'));
  const kinds = { 'terminaciones.json': 'terminacion', 'sustantivos.json': 'sustantivo', 'ejercicios.json': 'items', 'feedback.json': 'feedback', 'decision.json': 'decision', 'leccion.json': 'leccion' };
  const mias = Object.keys(archivos).map((a) => ({ archivo: `${TEMA}/${a}`, tema: TEMA, kind: kinds[a], n: JSON.parse(archivos[a]).items.length, nucleo: false, defecto: true, propio: true }));
  const pos = idx.archivos.findIndex((e) => e.tema === TEMA), resto = idx.archivos.filter((e) => e.tema !== TEMA);
  idx.archivos = pos < 0 ? [...resto, ...mias] : [...resto.slice(0, pos), ...mias, ...resto.slice(pos)];
  fs.writeFileSync(rutaIdx, JSON.stringify(idx, null, 1) + '\n');
  return Object.fromEntries(Object.entries(archivos).map(([f, t]) => [f, JSON.parse(t).items.length]));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(generarGenero());
