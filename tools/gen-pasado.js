// Genera content/pasado/ desde los datos originales (tools/pasado-datos.js). Reproducible: node tools/gen-pasado.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generar } from '../src/pasado/generar.js';
import { validarArchivo, validarMoldes } from '../src/contenido/esquemas.js';
import * as D from './pasado-datos.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMA = 'pasado', DIR = path.join(RAIZ, 'content', TEMA);
const doc = (kind, items) => ({ kind, version: 1, tema: TEMA, origen: 'v2:original', items });
const texto = (d) => (`{"kind":"${d.kind}","version":${d.version},"tema":"${d.tema}","origen":"${d.origen}","items":[\n` + d.items.map((i) => JSON.stringify(i)).join(',\n') + '\n]}\n').normalize('NFC');
const KINDS = { 'participios.json': 'participio', 'marcos.json': 'frame', 'ejercicios.json': 'items', 'conjugar.json': 'items', 'moldes.json': 'items', 'datos.json': 'datos-pasado', 'feedback.json': 'feedback', 'decision.json': 'decision', 'leccion.json': 'leccion' };

export function construir() {
  const verbos = D.VERBOS.map((v) => ({ ...v })), { piezas, marcos, ejercicios, conjugar, moldes } = generar({ ...D, VERBOS: verbos });
  const archivos = {
    'participios.json': doc('participio', piezas), 'marcos.json': doc('frame', marcos), 'ejercicios.json': doc('items', ejercicios), 'conjugar.json': doc('items', conjugar), 'moldes.json': doc('items', moldes),
    // datos compactos: el sitio publica SÓLO esto y el navegador genera ejercicios y conjugar con el mismo generador (el sitio no pasa de 1,5 MB)
    'datos.json': JSON.stringify({ kind: 'datos-pasado', version: 1, tema: TEMA, origen: 'v2:original', datos: Object.fromEntries(['PERSONAS', 'VERBOS', 'IRREGULARES', 'PRESENTE_COMPLETO', 'SIETE', 'FRASES_SIETE', 'GERUNDIO', 'MARCOS'].map((k) => [k, D[k]])) }).normalize('NFC') + '\n',
    'feedback.json': doc('feedback', D.FEEDBACK), 'decision.json': doc('decision', D.DECISIONES), 'leccion.json': doc('leccion', D.LECCIONES),
  };
  const errs = ['participios.json', 'marcos.json', 'feedback.json', 'decision.json', 'leccion.json'].flatMap((f) => validarArchivo(archivos[f])).concat(validarMoldes(marcos));
  if (errs.length) throw new Error(`pasado: ${errs[0].code} ${errs[0].id || ''} ${errs[0].msg}`);
  return Object.fromEntries(Object.entries(archivos).map(([f, d]) => [f, typeof d === 'string' ? d : texto(d)]));
}

export function generarPasado() {
  const archivos = construir();
  fs.mkdirSync(DIR, { recursive: true });
  for (const [f, t] of Object.entries(archivos)) fs.writeFileSync(path.join(DIR, f), t);
  const rutaIdx = path.join(RAIZ, 'content', 'index.json'), idx = JSON.parse(fs.readFileSync(rutaIdx, 'utf8'));
  const mias = Object.keys(archivos).map((a) => ({ archivo: `${TEMA}/${a}`, tema: TEMA, kind: KINDS[a], ...(KINDS[a] === 'datos-pasado' ? {} : { n: JSON.parse(archivos[a]).items.length }), nucleo: false, defecto: true, propio: true }));
  const pos = idx.archivos.findIndex((e) => e.tema === TEMA), resto = idx.archivos.filter((e) => e.tema !== TEMA);
  idx.archivos = pos < 0 ? [...resto, ...mias] : [...resto.slice(0, pos), ...mias, ...resto.slice(pos)];
  fs.writeFileSync(rutaIdx, JSON.stringify(idx, null, 1) + '\n');
  return Object.fromEntries(Object.entries(archivos).map(([f, t]) => [f, (JSON.parse(t).items || []).length]));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(generarPasado());
