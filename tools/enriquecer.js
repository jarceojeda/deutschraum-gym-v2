// Pasada final sobre content/ (idempotente; se llama al final de migrar-v1 y se puede correr sola: node tools/enriquecer.js):
//  1) Traducción visible: todo ejercicio de gramática que ya trae `translation` la muestra (needs_translation: true). Wortschatz no: allí la traducción ES la respuesta.
//     (Las frases de orden la muestran siempre; los verbos muestran su significado desde `verbos-es`.)
//  2) Frases sin traducir: se completan desde tools/traducciones-frases.json (id → español de Chile), si existe; esa tabla manda sobre lo que haya.
//  3) hilfsverb: guarda el participio en meta.participio para enseñar el «bloque» infinitivo – ist/hat – participio.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODULOS = new Set(['artikel', 'deklination', 'konnektoren', 'praepositionen', 'satzbau']);
const camina = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? camina(path.join(d, e.name)) : e.name.endsWith('.json') ? [path.join(d, e.name)] : []));

export function enriquecer({ dir = path.join(RAIZ, 'content'), tablaFrases = path.join(RAIZ, 'tools', 'traducciones-frases.json'), escribir = true } = {}) {
  const frases = fs.existsSync(tablaFrases) ? JSON.parse(fs.readFileSync(tablaFrases, 'utf8')) : {};
  const docs = [];
  for (const f of camina(dir)) {
    let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
    if (Array.isArray(j.items) && j.items.some((i) => i && i.module)) docs.push({ f, j, cambios: 0 });
  }
  const part = new Map();   // lema → participio (de las unidades partizip-ii)
  for (const { j } of docs) for (const i of j.items) if (i.module === 'verben' && i.skill === 'partizip-ii' && i.lemma && i.answer) part.set(i.lemma, i.answer);
  const r = { banderas: 0, frases: 0, participios: 0 };
  for (const d of docs) {
    for (const i of d.j.items) {
      if (!i.module) continue;
      if (MODULOS.has(i.module) && i.type !== 'order') {
        if (frases[i.id] && i.translation !== frases[i.id]) { i.translation = frases[i.id]; r.frases++; d.cambios++; }
        if (i.translation && i.needs_translation !== true) { i.needs_translation = true; r.banderas++; d.cambios++; }
      } else if (i.type === 'order' && frases[i.id] && i.translation !== frases[i.id]) { i.translation = frases[i.id]; r.frases++; d.cambios++; }
      if (i.module === 'verben' && i.skill === 'hilfsverb' && i.lemma && part.has(i.lemma) && !(i.meta && i.meta.participio)) { i.meta = { ...(i.meta || {}), participio: part.get(i.lemma) }; r.participios++; d.cambios++; }
    }
    if (d.cambios && escribir) {
      const { items, ...resto } = d.j, cab = JSON.stringify(resto).slice(0, -1);
      fs.writeFileSync(d.f, (cab + (Object.keys(resto).length ? ',' : '') + '"items":[\n' + items.map((i) => JSON.stringify(i)).join(',\n') + '\n]}\n').normalize('NFC'));
    }
  }
  return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(enriquecer());
