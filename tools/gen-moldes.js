// Genera content/moldes/ desde los datos originales (tools/moldes-datos.js). Reproducible: node tools/gen-moldes.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generar } from '../src/moldes/generar.js';
import { validarArchivo, validarMoldes } from '../src/contenido/esquemas.js';
import * as D from './moldes-datos.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMA = 'moldes', DIR = path.join(RAIZ, 'content', TEMA);
const doc = (kind, items) => ({ kind, version: 1, tema: TEMA, origen: 'v2:original', items });
const texto = (d) => (`{"kind":"${d.kind}","version":${d.version},"tema":"${d.tema}","origen":"${d.origen}","items":[\n` + d.items.map((i) => JSON.stringify(i)).join(',\n') + '\n]}\n').normalize('NFC');
const quitar = ({ id, tema, pasos, ejemplos }) => ({ id, tema, pasos, ejemplos });

/** → {archivo: texto}. Lanza si algo no valida (nunca se escribe contenido roto). */
export function construir() {
  const { marcos, ejercicios } = generar(D);
  const archivos = {
    'marcos.json': doc('frame', marcos),
    'ejercicios-donde.json': doc('items', ejercicios.donde),
    'ejercicios-conectores.json': doc('items', ejercicios.conectores),
    'feedback.json': doc('feedback', D.FEEDBACK),
    'decision.json': doc('decision', [quitar(D.DECISION_DONDE), quitar(D.DECISION_CONECTORES)]),
    'leccion.json': doc('leccion', [D.LECCION_DONDE, D.LECCION_CONECTORES]),
  };
  const errs = [...validarMoldes(marcos), ...['feedback.json', 'decision.json', 'leccion.json'].flatMap((f) => validarArchivo(archivos[f]))];
  if (errs.length) throw new Error(`moldes: ${errs[0].code} ${errs[0].id || ''} ${errs[0].msg}`);
  return Object.fromEntries(Object.entries(archivos).map(([f, d]) => [f, texto(d)]));
}

export function generarMoldes() {
  const archivos = construir();
  fs.mkdirSync(DIR, { recursive: true });
  for (const [f, t] of Object.entries(archivos)) fs.writeFileSync(path.join(DIR, f), t);
  const rutaIdx = path.join(RAIZ, 'content', 'index.json'), idx = JSON.parse(fs.readFileSync(rutaIdx, 'utf8'));
  const kinds = { 'marcos.json': 'frame', 'ejercicios-donde.json': 'items', 'ejercicios-conectores.json': 'items', 'feedback.json': 'feedback', 'decision.json': 'decision', 'leccion.json': 'leccion' };
  const mias = Object.keys(archivos).map((a) => ({ archivo: `${TEMA}/${a}`, tema: TEMA, kind: kinds[a], n: JSON.parse(archivos[a]).items.length, nucleo: false, defecto: true, propio: true }));
  const pos = idx.archivos.findIndex((e) => e.tema === TEMA), resto = idx.archivos.filter((e) => e.tema !== TEMA);
  idx.archivos = pos < 0 ? [...resto, ...mias] : [...resto.slice(0, pos), ...mias, ...resto.slice(pos)];
  fs.writeFileSync(rutaIdx, JSON.stringify(idx, null, 1) + '\n');
  return Object.fromEntries(Object.entries(archivos).map(([f, t]) => [f, JSON.parse(t).items.length]));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(generarMoldes());
