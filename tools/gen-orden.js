// Genera los ejercicios de content/orden/ desde las frases (frases-*.json). Reproducible: node tools/gen-orden.js
// Escribe ejercicios-clasificar.json, ejercicios-mover.json y las entradas `propio` de content/index.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generar } from '../src/orden/generar.js';
import { validarArchivo } from '../src/contenido/esquemas.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMA = 'orden', DIR = path.join(RAIZ, 'content', TEMA);
const FRASES = ['frases-principales.json', 'frases-subordinadas.json', 'frases-conectores.json'];
const leer = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const escribir = (f, doc) => {
  const txt = `{"kind":"${doc.kind}","version":${doc.version},"tema":"${doc.tema}","origen":"${doc.origen}","items":[\n` + doc.items.map((i) => JSON.stringify(i)).join(',\n') + '\n]}\n';
  fs.writeFileSync(path.join(DIR, f), txt.normalize('NFC'));
};

export function generarOrden() {
  const frases = FRASES.flatMap((f) => { const d = leer(f); const e = validarArchivo(d); if (e.length) throw new Error(`${f}: ${e[0].msg}`); return d.items; });
  const { clasificar, mover } = generar(frases);
  escribir('ejercicios-clasificar.json', { kind: 'items', version: 1, tema: TEMA, origen: 'v2:original', items: clasificar });
  escribir('ejercicios-mover.json', { kind: 'items', version: 1, tema: TEMA, origen: 'v2:original', items: mover });
  const rutaIdx = path.join(RAIZ, 'content', 'index.json'), idx = JSON.parse(fs.readFileSync(rutaIdx, 'utf8'));
  const n = (f) => leer(f).items.length;
  const mias = [...FRASES.map((f) => [f, 'orden']), ['ejercicios-clasificar.json', 'items'], ['ejercicios-mover.json', 'items'], ['feedback.json', 'feedback'], ['decision.json', 'decision'], ['leccion.json', 'leccion']]
    .map(([a, kind]) => ({ archivo: `${TEMA}/${a}`, tema: TEMA, kind, n: n(a), nucleo: false, defecto: true, propio: true }));
  const pos = idx.archivos.findIndex((e) => e.tema === TEMA), resto = idx.archivos.filter((e) => e.tema !== TEMA);
  idx.archivos = pos < 0 ? [...resto, ...mias] : [...resto.slice(0, pos), ...mias, ...resto.slice(pos)];
  fs.writeFileSync(rutaIdx, JSON.stringify(idx, null, 1) + '\n');
  return { frases: frases.length, clasificar: clasificar.length, mover: mover.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = generarOrden();
  console.log(`content/${TEMA}/: ${r.frases} frases → ${r.clasificar} ejercicios de Clasificar y ${r.mover} de Mover inicio`);
}
