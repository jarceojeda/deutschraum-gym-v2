// Funde las 4 fuentes en UN mapa de conocimiento (fuentes/mapa/*.json): capítulos (unidades temáticas) ↔ teoría ↔ competencias de entrenamiento ↔ vocabulario.
// Las fuentes se quedan en fuentes/ (sólo lectura); este script NO copia sus explicaciones: guarda ids, títulos, vínculos y datos estructurados.
// Uso: node tools/mapa-fuentes.js   (idempotente; `npm run mapa`). Lo usan las pruebas y las tareas de redacción de lecciones.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (f) => fs.readFileSync(path.join(raiz, 'fuentes', f), 'utf8').normalize('NFC');
const limpia = (s) => String(s).replace(/`/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const lista = (s) => (s || '').split(/[,;]/).map((x) => x.trim()).filter((x) => x && x !== '—');

// ---- Teoría (Gramática): «### A1-06-01 — Título (alemán)» bajo «## A1 · Unidad 6 (p. 82)»
const gram = leer('Deutschraum_Gramatica_Das_Leben_A1_A2_B1.md');
const teoria = [];
for (const m of gram.matchAll(/^### ((?:A1|A2|B1)-\d{2}-\d{2}) — (.+)$/gm)) {
  const id = m[1], [nivel, unidad] = id.split('-');
  const t = limpia(m[2]), par = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(t);
  teoria.push({ id, nivel, capitulo: `${nivel}-${unidad}`, titulo: par ? par[1] : t, aleman: par ? par[2] : null });
}

// ---- Vocabulario: unidades «### A1-01 — Tema» y filas «| VOC-A1-01-N-01 | der Name | Namen | nombre |»
const voc = leer('Deutschraum_Vocabulario_Das_Leben_A1_A2_B1.md');
const capitulos = {};
for (const m of voc.matchAll(/^\| ((?:A1|A2|B1)-\d{2}) \| ([^|]+) \| ([^|]+) \| (\d+) \|$/gm)) {
  capitulos[m[1]] = { id: m[1], nivel: m[1].slice(0, 2), tema: limpia(m[2]), campos: limpia(m[3]).split(';').map((x) => x.trim()), entradas: +m[4] };
}
const anexos = [];
for (const m of voc.matchAll(/^### (REF-\d{2}) — (.+)\n\n\*\*Campos temáticos:\*\* (.+)$/gm)) anexos.push({ id: m[1], tema: limpia(m[2]), campos: limpia(m[3]) });
const TIPOS = { N: 'sustantivo', V: 'verbo', A: 'adjetivo/adverbio', E: 'expresión', O: 'otro' };
const vocabulario = [];
for (const l of voc.split('\n')) {
  const m = /^\| (VOC-(A1|A2|B1|REF)-(\d{2})-([NVAEO])-(\d+)) \| (.+) \|$/.exec(l); if (!m) continue;
  const c = m[6].split('|').map((x) => limpia(x));
  const [de, plural, es] = c.length >= 3 ? [c[0], c[1], c[2]] : [c[0], null, c[1]];
  vocabulario.push({ id: m[1], capitulo: `${m[2]}-${m[3]}`, tipo: TIPOS[m[4]], de, ...(plural && plural !== '—' ? { plural } : {}), es });
}

// ---- Competencias (Training): tabla del mapa + fichas «#### GA-10 — Nombre»
const tr = leer('Deutschraum_Grammatik_Training_A1_B1.md');
const competencias = {};
for (const m of tr.matchAll(/^\| (GA-\d{2}) \| (A1|A2|B1) \| (\d+) \| ([^|]+) \| ([^|]+) \| ([^|]*) \| ([^|]*) \|$/gm)) {
  competencias[m[1]] = { id: m[1], nivel: m[2], nombre: limpia(m[4]), estado: limpia(m[5]), teoria: lista(m[6]), prerreq: lista(m[7]) };
}
const fichas = tr.split(/^#### (GA-\d{2}) — .*$/m); // [antes, id, cuerpo, id, cuerpo…]
for (let i = 1; i < fichas.length; i += 2) {
  const c = competencias[fichas[i]]; if (!c) continue;
  const campo = (rot) => { const r = new RegExp(`^- \\*\\*${rot}[^:]*:\\*\\*\\s*(.+)$`, 'm').exec(fichas[i + 1]); return r ? limpia(r[1]) : null; };
  c.competencia = campo('Competencia'); c.patron = campo('Patrón'); c.evidencia = campo('Evidencia específica');
}

// ---- Vínculos: capítulo ← teoría y competencias (por el código de unidad; el mismo en las tres fuentes)
for (const k of Object.keys(capitulos)) { capitulos[k].teoria = teoria.filter((t) => t.capitulo === k).map((t) => t.id); capitulos[k].competencias = []; }
for (const c of Object.values(competencias)) {
  const caps = new Set(c.teoria.map((t) => t.split('-').slice(0, 2).join('-')));
  c.capitulos = [...caps].filter((k) => capitulos[k]).sort();
  for (const k of c.capitulos) capitulos[k].competencias.push(c.id);
}
const orden = Object.values(capitulos).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
const out = path.join(raiz, 'fuentes', 'mapa'); fs.mkdirSync(out, { recursive: true });
const guardar = (n, d) => fs.writeFileSync(path.join(out, n), JSON.stringify(d, null, 1) + '\n');
guardar('capitulos.json', { version: 1, origen: 'fuentes/ (Vocabulario + Gramática + Training)', capitulos: orden, anexos });
guardar('teoria.json', { version: 1, teoria });
guardar('competencias.json', { version: 1, competencias: Object.values(competencias) });
guardar('vocabulario.json', { version: 1, vocabulario });
console.log(`anexos ${anexos.length} · capítulos ${orden.length} · teoría ${teoria.length} · competencias ${Object.keys(competencias).length} · vocabulario ${vocabulario.length}`);
