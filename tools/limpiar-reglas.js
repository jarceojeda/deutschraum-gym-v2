// Plan de pistas, paso 6: las reglas largas de la v1 (content/lecciones-v1/reglas.json) traían jerga de la app anterior
// («MEMORY:», «ALARMA MEJOR», «REUSE», «ADUSO», «trigger», «chunk», «cheat sheet») y títulos numerados («1.1 · …»).
// Aquí se reemplazan por español llano SIN quitar ninguna idea. Idempotente: `migrar-v1.js` lo aplica y
// `node tools/limpiar-reglas.js` lo aplica al archivo actual.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NUMERO = /^\s*\d+(\.\d+)*\s*[·.\-:]\s*/;
const SUSTITUCIONES = [   // orden importa
  [/\*\*MEMORY:\s*/g, '**'],                 // «**MEMORY:** texto» → «texto» (se arregla abajo); «**MEMORY:denn** …» → «**denn** …»
  [/\bMEMORY:\s*/g, '· '],
  [/\*\*ALARMA MEJOR:\*\*/g, '**Ojo:**'],
  [/\*\*REUSE:\*\*/g, '**Se reutiliza:**'],
  [/\*\*LÍMITE DE LA METÁFORA:\*\*/g, '**Límite de la comparación:**'],
  [/\bREUSE, ahora para narrar/g, 'se reutiliza, ahora para narrar'],
  [/busca el trigger/g, 'busca la señal'],
  [/\bEl trigger\b/g, 'Lo que viene antes (preposición o verbo)'],
  [/\bcheat sheet\b/g, 'guía'],
  [/Esta guía te enseña/g, 'Esta guía te enseña'],
  [/Tres alarmas del sustantivo/g, 'Tres señales de alerta del sustantivo'],
  [/Aprende chunks:/g, 'Aprende bloques:'],
  [/aprende el chunk/g, 'aprende el bloque'],
  [/\bchunks\b/g, 'bloques'],
  [/\bcomo chunk\b/g, 'como bloque'],
  [/La regla ADUSO: conjunciones en posición cero/g, 'Las conjunciones que no cambian el orden'],
  [/de la regla \*\*ADUSO\*\*/g, 'que no cambian el orden (aber, denn, und, sondern, oder)'],
  [/ADUSO significa \*\*([^*]+)\*\*/g, 'Los conectores que no cambian el orden son **$1**'],
  [/es CORE reutilizable/g, 'es una base reutilizable'],
  [/\bpara CORE\b/g, 'para lo básico'],
  [/\bdel CORE\b/g, 'de lo básico'],
  [/Fórmula (humana|técnica)/g, 'Fórmula'],
];

function limpia(s) {
  let t = s;
  for (const [re, por] of SUSTITUCIONES) t = t.replace(re, por);
  // «**MEMORY:** texto» quedó como «**** texto»: se quita el par de asteriscos vacío
  t = t.replace(/^\*\*\*\*\s*/, '');
  return t;
}
function recorre(o, nota) {
  if (typeof o === 'string') { const n = limpia(o); if (n !== o) nota('Pistas paso 6: jerga fuera de las reglas'); return n; }
  if (Array.isArray(o)) return o.map((x) => recorre(x, nota));
  if (o && typeof o === 'object') { const r = {}; for (const [k, v] of Object.entries(o)) r[k] = recorre(v, nota); return r; }
  return o;
}
export function limpiarReglas(datos, nota = () => {}) {
  for (const [k, v] of Object.entries(datos.reglas || {})) {
    let n = recorre(v, nota);
    if (typeof n.titulo === 'string' && NUMERO.test(n.titulo)) { n = { ...n, titulo: n.titulo.replace(NUMERO, '') }; nota('Pistas paso 6: título sin numeración'); }
    datos.reglas[k] = n;
  }
  for (const [k, v] of Object.entries(datos)) if (k !== 'reglas' && k !== 'fuentes') datos[k] = recorre(v, nota);   // lecciones y demás secciones (los nombres de archivo de origen no se ven)
  return datos;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const f = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/lecciones-v1/reglas.json');
  const doc = JSON.parse(fs.readFileSync(f, 'utf8')), c = {};
  limpiarReglas(doc.datos, (k) => { c[k] = (c[k] || 0) + 1; });
  fs.writeFileSync(f, JSON.stringify(doc) + '\n');
  console.log(c);
}
