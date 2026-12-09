// Registra en content/index.json los archivos de ejercicios de content/ampliacion/ (PLAN-AMPLIACION) tras validarlos. Idempotente: node tools/gen-ampliacion.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarArchivo } from '../src/contenido/esquemas.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMA = 'ampliacion', DIR = path.join(RAIZ, 'content', TEMA);

const CAMPOS = ['id', 'module', 'level', 'type', 'skill', 'prompt', 'answer', 'accept'];
function revisarItems(doc) {
  const errs = [], ids = new Set();
  for (const it of doc.items || []) {
    const par = it.type === 'minimal-pair';   // el par mínimo lleva su respuesta dentro de «wo» y «wohin»
    for (const c of par ? ['id', 'module', 'level', 'type', 'skill', 'prompt', 'wo', 'wohin'] : CAMPOS) if (it[c] === undefined || it[c] === '') errs.push({ code: 'campo-faltante', id: it.id, msg: `falta «${c}»` });
    if (ids.has(it.id)) errs.push({ code: 'id-repetido', id: it.id, msg: 'id repetido' }); ids.add(it.id);
    if (!['A1', 'A2', 'B1'].includes(it.level)) errs.push({ code: 'nivel-invalido', id: it.id, msg: 'nivel A1, A2 o B1' });
  }
  return errs;
}

export function registrarAmpliacion() {
  const archivos = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort() : [];
  const mias = [];
  for (const f of archivos) {
    const doc = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), errs = doc.kind === 'items' ? revisarItems(doc) : validarArchivo(doc);   // los ítems del motor los validan además tests/contenido.test.js e items.test.js
    if (errs.length) throw new Error(`${TEMA}/${f}: ${errs[0].code} ${errs[0].id || ''} ${errs[0].msg}`);
    mias.push({ archivo: `${TEMA}/${f}`, tema: TEMA, kind: doc.kind, n: doc.items.length, nucleo: false, defecto: true, propio: true });
  }
  const rutaIdx = path.join(RAIZ, 'content', 'index.json'), idx = JSON.parse(fs.readFileSync(rutaIdx, 'utf8'));
  idx.archivos = [...idx.archivos.filter((e) => e.tema !== TEMA), ...mias];
  fs.writeFileSync(rutaIdx, JSON.stringify(idx, null, 1) + '\n');
  return Object.fromEntries(mias.map((m) => [m.archivo, m.n]));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(registrarAmpliacion());
