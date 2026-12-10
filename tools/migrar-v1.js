#!/usr/bin/env node
// Migración reproducible v1 → v2 (ver docs/MIGRACION.md).
//   node tools/migrar-v1.js [--v1 ../deutschraum-gym] [--salida .]
// Lee SÓLO archivos de datos de la v1 (nunca apuntes de clase ni hojas de terceros), los corrige,
// los pasa a NFC, los reparte por tema en content/<tema>/ y escribe content/index.json y
// docs/MIGRACION-INFORME.md. Es idempotente: ejecutarlo dos veces da los mismos archivos.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { aplicar as aplicarAuditoria } from './correcciones-2026-12.js';
import { aplicarPistas } from './pistas-trampas.js';
import { aplicarDeclinacion } from './pistas-declinacion.js';
import { limpiarReglas } from './limpiar-reglas.js';
import { enriquecer } from './enriquecer.js';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opcion = (n, def) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : def; };
const RAIZ = path.resolve(opcion('--salida', path.join(AQUI, '..')));
const V1 = path.resolve(opcion('--v1', path.join(RAIZ, '..', 'deutschraum-gym')));

// ---------- mapa de archivos ----------
// Cada archivo de ítems de la v1 se reparte por el campo `module` de sus ítems (= tema).
// nucleo: va en el mazo por defecto. false = opcional, apagado por defecto («Más allá del B1»).
export const ARCHIVOS_ITEMS = [
  { v1: 'verben.json', nombre: 'verben', nucleo: true },
  { v1: 'gramatica.json', nombre: 'gramatica-b1', nucleo: false },
  { v1: 'artikel.json', nombre: 'artikel', nucleo: true },
  { v1: 'deklination.json', nombre: 'deklination', nucleo: true },
  { v1: 'relativ.json', nombre: 'relativpronomen', nucleo: false },
  { v1: 'steigerung.json', nombre: 'steigerung', nucleo: false },
  { v1: 'praepositionen.json', nombre: 'praepositionen', nucleo: true },
  { v1: 'konnektoren.json', nombre: 'konnektoren', nucleo: true },
  { v1: 'satzbau.json', nombre: 'satzbau', nucleo: false },
  { v1: 'satzbau-b1.json', nombre: 'satzbau-b1', nucleo: false },
  { v1: 'tekamolo.json', nombre: 'tekamolo', nucleo: false },
  { v1: 'trampas.json', nombre: 'trampas', nucleo: false },
  { v1: 'wortschatz.json', nombre: 'wortschatz', nucleo: false },
  { v1: 'wortschatz-beyond.json', nombre: 'mas-alla-b1', nucleo: false, opcional: true },
  { v1: 'pronunciacion.json', nombre: 'pronunciacion', nucleo: false },
];
// Material de consulta de la v1 (no es de estilo v2: se reescribe en T10).
export const ARCHIVOS_REFERENCIA = [
  { v1: 'data/concepts.json', tema: 'conceptos', nombre: 'conceptos', kind: 'conceptos' },
  { v1: 'ui/reglas.json', tema: 'lecciones-v1', nombre: 'reglas', kind: 'lecciones-v1' },
  { v1: 'ui/sufijos.json', tema: 'sufijos', nombre: 'sufijos', kind: 'referencia' },
  { v1: 'ui/tablas.json', tema: 'tablas', nombre: 'tablas', kind: 'referencia' },
  { v1: 'ui/verbos-es.json', tema: 'verbos-es', nombre: 'verbos-es', kind: 'referencia' },
];

// El `source` de la v1 nombraba la clase (clase-012…): se reduce a una etiqueta genérica.
export function origenGenerico(s) {
  if (!s) return s;
  if (/^beyond-clase-/.test(s)) return 'v1:clases-mas-alla';
  if (/^clase-/.test(s)) return 'v1:clases';
  if (s === 'a1-2.4.4') return 'v1:referencia-a1';
  return s;
}

// ---------- utilidades ----------
export function aNFC(v) {
  if (typeof v === 'string') return v.normalize('NFC');
  if (Array.isArray(v)) return v.map(aNFC);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k.normalize('NFC'), aNFC(x)]));
  return v;
}
const leer = (rel) => JSON.parse(fs.readFileSync(path.join(V1, rel), 'utf8'));
const PERSONAL = /jorge|jarceojeda|gmail\.com|@[a-z0-9-]+\.[a-z]{2,}|https?:\/\/|pixel\s*10/i;

// ---------- correcciones (AUDITORIA v1 §1 A1–A4) ----------
export function corregir(items, bitacora) {
  const nota = (clave, n = 1) => { bitacora[clave] = (bitacora[clave] || 0) + n; };
  const existe = new Set(items.map((x) => x.id));

  // A4 (cosmético): doble espacio antes del paréntesis de ayuda y «!.» al final de una pista.
  const limpiar = (s, clave) => {
    const t = s.replace(/ {2,}\(/g, ' (').replace(/([!?])\.$/, '$1');
    if (t !== s) nota(clave);
    return t;
  };
  for (const it of items) {
    if (typeof it.prompt === 'string') it.prompt = limpiar(it.prompt, 'A4 espacio doble en enunciados');
    if (typeof it.hint === 'string') it.hint = limpiar(it.hint, 'A4 «!.» en pistas');
  }

  // A1: `bewerben` sin «sich» (se usa siempre «sich bewerben um»). Como el resto de reflexivos,
  // el lema lleva «sich» y las formas son las del verbo sin pronombre.
  for (const it of items) {
    if (it.module === 'verben' && it.lemma === 'bewerben') {
      const nuevo = it.id.replace('gx-verb-bewerben-', 'gx-verb-sich_bewerben-');
      if (existe.has(nuevo)) throw new Error('A1: ya existe ' + nuevo);
      it.id = nuevo; it.lemma = 'sich bewerben';
      if (typeof it.prompt === 'string') it.prompt = it.prompt.replace(/^bewerben /, 'sich bewerben ');
      nota('A1 bewerben → sich bewerben');
    }
  }

  // A2: `hängen` con dos sentidos. En la v1 ya están separados (estar colgado: hing/gehangen; colgar algo:
  // hängte/gehängt). Aquí sólo se comprueba que siga así; si no, se avisa en el informe.
  const colgado = items.filter((x) => x.lemma === 'hängen' && /estar colgado/.test(x.prompt));
  const colgar = items.filter((x) => x.lemma === 'hängen' && /colgar algo/.test(x.prompt));
  const pp = (l) => l.find((x) => /-pp$/.test(x.id));
  if (pp(colgado)?.answer === 'gehangen' && pp(colgar)?.answer === 'gehängt') nota('A2 hängen: ya separado en dos sentidos (sin cambios)');
  else nota('A2 hängen: REVISAR (no coincide con lo esperado)');

  // A3: `brechen` sólo aceptaba «haben». Con sentido intransitivo (el hielo se rompió) es «sein»,
  // igual que `treten`: se aceptan los dos y se explica en la pista.
  for (const it of items) {
    if (it.module === 'verben' && it.id === 'gx-verb-brechen-aux') {
      it.accept = ['haben', 'sein'];
      it.hint = 'Depende del sentido: haben = romper algo (Er hat den Ast gebrochen) · sein = romperse (Der Ast ist gebrochen). Valen las dos.';
      it.multi_ok = true;
      nota('A3 brechen: acepta haben y sein');
    }
  }
  const treten = items.find((x) => x.id === 'gx-verb-treten-aux');
  if (treten && treten.accept.length === 2) nota('A3 treten: ya aceptaba haben y sein (sin cambios)');
}

// ---------- escritura ----------
export function escribirDoc(ruta, doc, clavesItems = 'items') {
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  const { [clavesItems]: lista, ...cabecera } = doc;
  const cab = JSON.stringify(cabecera).slice(0, -1); // sin la llave final
  const cuerpo = lista.map((x) => JSON.stringify(x)).join(',\n');
  fs.writeFileSync(ruta, `${cab},"${clavesItems}":[\n${cuerpo}\n]}\n`);
}

function migrar() {
  const informe = { copiados: [], referencia: [], correcciones: {}, avisos: [], personales: 0 };
  const manifiesto = [];
  const outContent = path.join(RAIZ, 'content');
  fs.rmSync(outContent, { recursive: true, force: true });

  for (const a of ARCHIVOS_ITEMS) {
    const origen = aNFC(leer('data/' + a.v1));
    for (const it of origen) if (it.source) it.source = origenGenerico(it.source);
    if (a.v1 === 'verben.json') corregir(origen, informe.correcciones);
    else {
      // el resto sólo recibe la limpieza cosmética A4
      const tmp = {}; corregir(origen.filter((x) => x.module !== 'verben'), tmp);
      for (const [k, v] of Object.entries(tmp)) if (k.startsWith('A4')) informe.correcciones[k] = (informe.correcciones[k] || 0) + v;
    }
    aplicarAuditoria(origen, (k) => { informe.correcciones[k] = (informe.correcciones[k] || 0) + 1; });   // R02 (auditorías 2026-12)
    aplicarPistas(origen, (k) => { informe.correcciones[k] = (informe.correcciones[k] || 0) + 1; });       // plan de pistas, paso 2
    aplicarDeclinacion(origen, (k) => { informe.correcciones[k] = (informe.correcciones[k] || 0) + 1; });  // plan de pistas, paso 4
    const porTema = new Map();
    for (const it of origen) {
      if (PERSONAL.test(JSON.stringify(it))) { informe.personales++; informe.avisos.push('dato personal en ' + it.id + ' (descartado)'); continue; }
      if (!porTema.has(it.module)) porTema.set(it.module, []);
      porTema.get(it.module).push(it);
    }
    for (const [tema, items] of [...porTema].sort()) {
      const rel = `content/${tema}/${a.nombre}.json`;
      escribirDoc(path.join(RAIZ, rel), { kind: 'items', version: 1, tema, origen: 'v1:data/' + a.v1, items });
      manifiesto.push({ archivo: `${tema}/${a.nombre}.json`, tema, kind: 'items', n: items.length, nucleo: a.nucleo, defecto: !a.opcional });
      informe.copiados.push({ rel, v1: 'data/' + a.v1, n: items.length, nucleo: a.nucleo, opcional: !!a.opcional });
    }
  }

  for (const r of ARCHIVOS_REFERENCIA) {
    const datos = aNFC(leer(r.v1));
    if (r.nombre === 'reglas') limpiarReglas(datos, (k) => { informe.correcciones[k] = (informe.correcciones[k] || 0) + 1; });   // plan de pistas, paso 6
    if (r.tema === 'verbos-es') {   // el motor usa «sich bewerben» (corrección A1): el significado debe colgar de la misma forma
      datos.verbos['sich bewerben'] = 'postularse';
      datos.verbos = Object.fromEntries(Object.entries(datos.verbos).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)));
    }
    if (PERSONAL.test(JSON.stringify(datos))) { informe.personales++; informe.avisos.push('dato personal en ' + r.v1 + ' (no copiado)'); continue; }
    const rel = `content/${r.tema}/${r.nombre}.json`;
    fs.mkdirSync(path.join(RAIZ, 'content', r.tema), { recursive: true });
    fs.writeFileSync(path.join(RAIZ, rel), JSON.stringify({ kind: r.kind, version: 1, tema: r.tema, origen: 'v1:' + r.v1, datos }) + '\n');
    const cuenta = (x) => (Array.isArray(x) ? x.length : Object.keys(x).length);
    const n = Array.isArray(datos) ? datos.length : Math.max(...Object.values(datos).filter((x) => x && typeof x === 'object').map(cuenta), 0);
    manifiesto.push({ archivo: `${r.tema}/${r.nombre}.json`, tema: r.tema, kind: r.kind, n, nucleo: false, defecto: true });
    informe.referencia.push({ rel, v1: r.v1, n });
  }

  // Las entradas `propio: true` son contenido nuevo de la v2 (lo escriben sus propios generadores, p. ej. tools/gen-piezas.js): se conservan.
  const rutaIdx = path.join(RAIZ, 'content', 'index.json');
  const propias = fs.existsSync(rutaIdx) ? JSON.parse(fs.readFileSync(rutaIdx, 'utf8')).archivos.filter((e) => e.propio) : [];
  fs.writeFileSync(rutaIdx, JSON.stringify({ version: 1, archivos: [...manifiesto, ...propias] }, null, 1) + '\n');
  return informe;
}

function escribirInforme(inf) {
  const total = inf.copiados.reduce((s, x) => s + x.n, 0);
  const tabla = (filas) => filas.join('\n');
  const md = `# Informe de migración v1 → v2

Generado por \`node tools/migrar-v1.js\` (no editar a mano: se vuelve a generar).

## Resumen
- **${inf.copiados.length} archivos de ejercicios** → ${total.toLocaleString('es')} ítems en \`content/<tema>/\`; ${inf.referencia.length} archivos de consulta de la v1.
- Todo el texto pasó a **NFC**. Datos personales detectados y descartados: **${inf.personales}**.
- El \`source\` de los ítems de clase se reemplazó por una etiqueta genérica (\`v1:clases\`): el repo es público.

## Ejercicios copiados
| Archivo v2 | Origen v1 | Ítems | En el mazo por defecto |
|---|---|---:|---|
${tabla(inf.copiados.map((x) => `| \`${x.rel}\` | \`${x.v1}\` | ${x.n} | ${x.opcional ? 'no (opcional «Más allá del B1»)' : x.nucleo ? 'sí (núcleo)' : 'no (todavía sin modo de práctica en v2)'} |`))}

## Material de consulta copiado
| Archivo v2 | Origen v1 | Entradas |
|---|---|---:|
${tabla(inf.referencia.map((x) => `| \`${x.rel}\` | \`${x.v1}\` | ${x.n} |`))}

\`content/lecciones-v1/reglas.json\` es **material de consulta, no de estilo**: las explicaciones nuevas se reescriben según DISENO §P7 (T10).

## Correcciones aplicadas (AUDITORIA v1 §1)
${Object.keys(inf.correcciones).length ? Object.entries(inf.correcciones).sort().map(([k, v]) => `- ${k}${typeof v === 'number' && v > 1 ? ` — ${v} ítems` : ''}`).join('\n') : '- (ninguna)'}

## Descartado (no se copia)
- \`dist/\` y el HTML único (límite de 6 MB: lo que la v2 evita).
- \`docs/fuentes/aleman-markups/\` (apuntes de clase con datos personales): **no se copian**; los datos derivados sólo conservan una etiqueta genérica.
- \`docs/referencia/*.html\` (hojas de terceros): sólo consulta en la v1.
- \`ui/dgui-app.js\` y \`ui/style.css\` (UI monolítica) y el resto de \`ui/dgui-*.js\`: se leen en la v1 cuando toque cada modo (T2+). Sus pruebas de interfaz tampoco pasan.
- Pruebas de la v1 que dependen de la UI/HTML (\`ui-*\`, \`e2e-jsdom\`, \`pwa\`): no se portan; la PWA ya tiene las suyas desde T0.
- \`tools/gen-wortschatz-satzbau.js\` y los \`extract-*\` (leen las fuentes excluidas): no se copian.
- \`localStorage\`: el motor ya no lo usa; se guarda en IndexedDB mediante \`src/storage/motor.js\`.

## Avisos
${inf.avisos.length ? inf.avisos.map((a) => '- ' + a).join('\n') : '- Ninguno.'}
- **Procedencia:** \`wortschatz\` (4.150 ítems) mezcla una hoja de referencia de terceros (\`v1:referencia-a1\`) con vocabulario sacado de clases (\`v1:clases\`). Son palabras sueltas con su traducción, sin frases ni datos personales, pero Jorge debe saber que viene de ahí.
- **Primera versión:** según la v1, \`wortschatz\` y \`satzbau\` son una primera versión generada con un script; los datos definitivos del pipeline externo, cuando lleguen, los sustituyen (mismo esquema).
- **Calidad no revisada:** el contenido migrado es el de la v1 (revisado allí). Sólo se corrigió lo listado arriba.
`;
  fs.mkdirSync(path.join(RAIZ, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(RAIZ, 'docs', 'MIGRACION-INFORME.md'), md);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!fs.existsSync(path.join(V1, 'data'))) { console.error('No encuentro la v1 en ' + V1 + ' (usa --v1 <ruta>)'); process.exit(1); }
  const inf = migrar();
  escribirInforme(inf);
  console.log('enriquecido (traducciones visibles, participios):', JSON.stringify(enriquecer({ dir: path.join(RAIZ, 'content') })));
  console.log('migrado:', inf.copiados.length, 'archivos de ejercicios,', inf.referencia.length, 'de consulta; personales descartados:', inf.personales);
}
