// T11 · Auditoría automática del CONTENIDO de content/ (portada de la v1 y adaptada a la v2). Sin red, sin Chromium, sin gastar tokens.
// Uso: node tools/audit-contenido.js [--json]   → informe en consola; sale con 1 si hay hallazgos GRAVES.
// Mira dos zonas: lo PUBLICADO (TEMAS_PUBLICOS: lo que Jorge ve) con todas las reglas, y el material heredado de la v1 con las reglas de datos (NFC, ids, motor).
//   grave  = Jorge lo vería roto o equivocado (o rompe una regla del proyecto)   medio = se ve mal o confunde   info = números para el informe
import { indice, leerDoc } from './cargar-contenido.js';
import { TEMAS_PUBLICOS } from './build-site.js';
import { VALIDADORES, validarArchivo, MAX_PALABRAS_LECCION } from '../src/contenido/esquemas.js';
import * as DG from '../src/engine/index.js';

const F = [], info = {};
const nota = (sev, code, id, msg) => F.push({ sev, code, id, msg: String(msg).slice(0, 140) });
const EXCLUIDO = /(^|\/)frases-[^/]*\.json$|^pasado\/(ejercicios|conjugar|participios)\.json$/;   // igual que el sitio: se generan en el navegador

// ---- reglas de texto (VOZ-Y-RELATO.md §2) ----
const ORIGEN = /MEMORY|Satzklammer|\btrigger\b|BAU ES UM|\bGA-\d|\bA[12]-\d\d|\bB1-\d\d|Das Leben|Grammatik aktiv|\bclase \d|según el libro|el libro dice|\bKlett(?![a-zäöüß])|Hueber|Schritte|Deutschraum/iu;
const ESPANA = /\b(vosotros|vosotras|vuestro|vuestra|coche|ordenador|móvil|billete|zumo|gafas|piso|autobús|guay|currar|chaval)\b/i;
const MOJIBAKE = /[�]|Ã[\u0080-¿]|â€|\?\?/;
const NFD = /[̀-̮̰-ͯ]/;
const PERSONAL = /jarceojeda|gmail\.com|https?:\/\//i;

const cadenas = function* (v) { if (typeof v === 'string') yield v; else if (Array.isArray(v)) for (const x of v) yield* cadenas(x); else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* cadenas(x); };
const palabras = (s) => s.split(/\s+/).filter(Boolean).length;
const texto = (it) => [...cadenas(it)];

// ---- carga ----
const archivos = indice().map((e) => ({ ...e, doc: leerDoc(e.archivo), publicado: TEMAS_PUBLICOS.includes(e.tema) }));
const publicados = archivos.filter((a) => a.publicado);
info.archivos = archivos.length; info.publicados = publicados.length;

// 1) estructura: esquemas de los kinds nuevos (todos los archivos con validador)
let nSch = 0;
for (const a of archivos) if (a.kind in VALIDADORES) for (const e of validarArchivo(a.doc)) { nSch++; nota('grave', 'esquema:' + e.code, e.id || a.archivo, `${a.archivo}: ${e.msg}`); }
info.esquemas_con_error = nSch;

// 2) ids únicos en TODO el contenido (ejercicios, piezas, frases, lecciones, feedback…)
{ const vistos = new Map(); let n = 0;
  for (const a of archivos) { if (a.doc.kind === 'consulta-indice' || !Array.isArray(a.doc.items)) continue;
    for (const it of a.doc.items) { n++; if (!it.id) continue; const k = a.kind === 'items' ? it.id : a.tema + '|' + it.id;
      if (vistos.has(k) && a.kind === 'items') nota('grave', 'id-repetido', it.id, `${a.archivo} y ${vistos.get(k)}`); else vistos.set(k, a.archivo); } }
  info.registros = n; }

// 3) texto de TODO content/: NFC, sin NFD suelto, sin caracteres rotos, sin datos personales
for (const a of archivos) {
  for (const s of cadenas(a.doc)) {
    if (s !== s.normalize('NFC')) { nota('grave', 'nfc', a.archivo, 'texto fuera de NFC: ' + s.slice(0, 40)); break; }
  }
  const t = JSON.stringify(a.doc);
  if (NFD.test(t) && !/pronunciacion/.test(a.archivo)) nota('grave', 'nfd', a.archivo, 'diacríticos combinantes sueltos');
  if (MOJIBAKE.test(t)) nota('grave', 'mojibake', a.archivo, 'caracteres rotos');
  if (PERSONAL.test(t)) nota('grave', 'privacidad', a.archivo, 'dato personal o enlace');
}

// 4) ejercicios PUBLICADOS (kind items): una sola correcta, traducción, sin etiquetas, explicación corta
let nEj = 0, nOpc = 0, nPares = 0; const vistoPE = new Map();
for (const a of publicados.filter((x) => x.kind === 'items' && !EXCLUIDO.test(x.archivo))) {
  for (const it of a.doc.items) {
    nEj++; const id = it.id;
    const ops = it.options || [], acc = new Set([it.answer, ...(it.accept || [])]);
    if (ops.length) {
      nOpc++;
      if (new Set(ops).size !== ops.length) nota('grave', 'opciones-duplicadas', id, ops.join(' | '));
      if (!ops.includes(it.answer)) nota('grave', 'sin-respuesta-en-opciones', id, it.answer);
      const buenas = ops.filter((o) => acc.has(o));
      if (buenas.length !== 1) nota('grave', 'correcta-no-unica', id, `${buenas.length} opciones válidas: ${buenas.join(' | ')}`);
      if (ops.length < 2) nota('grave', 'una-sola-opcion', id, ops.join());
      else if (ops.length < 3 && a.tema !== 'caso') info.pocas_opciones = (info.pocas_opciones || 0) + 1;
    }
    if (it.needs_translation !== true) nota('medio', 'sin-bandera-traduccion', id, 'needs_translation no es true: la traducción no se mostraría');
    if (!it.translation || !String(it.translation).trim()) nota('grave', 'sin-traduccion', id, a.archivo);
    const k = a.tema + '|' + it.prompt + '|' + it.answer;
    if (vistoPE.has(k)) nota('medio', 'duplicado', id, 'igual que ' + vistoPE.get(k)); else vistoPE.set(k, id);
    if (it.explanation) { const l = String(it.explanation).split('\n').length; if (l > 3) nota('medio', 'explicacion-larga', id, l + ' líneas'); }
    if (/\{\w+\}/.test(texto(it).join(' '))) nota('grave', 'marcador-suelto', id, 'queda un {marcador} sin resolver');
    for (const s of texto({ p: it.prompt, h: it.hint, t: it.translation, e: it.explanation })) {
      if (ORIGEN.test(s)) nota('grave', 'etiqueta-de-origen', id, s.slice(0, 80));
      if (ESPANA.test(s)) nota('medio', 'espanol-de-espana', id, (s.match(ESPANA) || [])[0] + ' en «' + s.slice(0, 60) + '»');
    }
  }
}
info.ejercicios_publicados = nEj; info.con_opciones = nOpc;

// 5) piezas / marcos / frases de Orden publicados: traducción presente y sin etiquetas
for (const a of publicados.filter((x) => ['chunk', 'frame', 'orden', 'sustantivo', 'terminacion', 'participio'].includes(x.kind) && !(x.kind === 'orden' && false))) {
  for (const it of a.doc.items) {
    if (a.kind === 'chunk' && !(it.es || '').trim()) nota('grave', 'sin-traduccion', it.id, a.archivo);
    if (a.kind === 'orden') {
      if (!(it.es || '').trim()) nota('grave', 'sin-traduccion', it.id, a.archivo);
      if (it.tipo === 'principal' && (!it.variantes || !it.variantes.includes(it.frase))) nota('grave', 'orden-sin-variante-base', it.id, 'la frase no está entre sus variantes');
    }
    for (const s of cadenas(it)) { if (ORIGEN.test(s)) nota('grave', 'etiqueta-de-origen', it.id, s.slice(0, 80)); if (ESPANA.test(s)) nota('medio', 'espanol-de-espana', it.id, (s.match(ESPANA) || [])[0]); }
  }
}

// 6) feedback y rutinas de decisión PUBLICADOS: ≤ 3 líneas, marcadores declarados y usados, sin etiquetas
let nFb = 0, nDec = 0;
for (const a of publicados.filter((x) => x.kind === 'feedback' || x.kind === 'decision')) {
  for (const it of a.doc.items) {
    if (a.kind === 'feedback') { nFb++; const usados = new Set([...it.plantilla.matchAll(/\{(\w+)\}/g)].map((m) => m[1])); for (const u of usados) if (!it.parametros.includes(u)) nota('grave', 'marcador-sin-declarar', it.id, `{${u}}`); for (const p of it.parametros) if (!usados.has(p)) nota('medio', 'parametro-sin-usar', it.id, p); if (it.plantilla.split('\n').length > 3) nota('grave', 'feedback-mas-de-3-lineas', it.id, ''); }
    else { nDec++; if (!Array.isArray(it.pasos) || it.pasos.length < 2 || it.pasos.length > 3) nota('medio', 'rutina-no-2-3-pasos', it.id, String((it.pasos || []).length)); }
    for (const s of cadenas(it)) { if (ORIGEN.test(s)) nota('grave', 'etiqueta-de-origen', it.id, s.slice(0, 80)); if (ESPANA.test(s)) nota('medio', 'espanol-de-espana', it.id, (s.match(ESPANA) || [])[0]); }
  }
}
info.feedback = nFb; info.rutinas = nDec;

// 7) lecciones (de los temas y de la consulta): ≤ 90 palabras, ejemplos con traducción, sin etiquetas; y repeticiones
const lecciones = publicados.filter((x) => x.kind === 'leccion').flatMap((a) => a.doc.items.map((l) => ({ a: a.archivo, l })));
const ids = new Set(); const ids2 = []; for (const { a, l } of lecciones) { if (ids.has(l.id)) nota('grave', 'leccion-repetida', l.id, a); ids.add(l.id); }
let masLargas = 0; const pal = [];
for (const { a, l } of lecciones) {
  const n = palabras(l.texto + ' ' + (l.analogia_es || '')); pal.push(n);
  if (n > MAX_PALABRAS_LECCION) nota('grave', 'leccion-larga', l.id, `${n} palabras (máx. ${MAX_PALABRAS_LECCION})`);
  if (n > 75) masLargas++;
  for (const e of [...(l.ejemplos || []), ...(l.contraste || [])]) if (!e.es || !e.de) nota('grave', 'ejemplo-sin-traduccion', l.id, a);
  for (const s of texto(l)) { if (ORIGEN.test(s)) nota('grave', 'etiqueta-de-origen', l.id, s.slice(0, 80)); if (ESPANA.test(s)) nota('medio', 'espanol-de-espana', l.id, (s.match(ESPANA) || [])[0]); }
}
// ejemplos alemanes que se repiten entre lecciones (misma frase en 2 lecciones = repetición)
{ const por = new Map(); for (const { l } of lecciones) for (const e of [...(l.ejemplos || []), ...(l.contraste || [])]) { const k = e.de.trim(); (por.get(k) || por.set(k, new Set()).get(k)).add(l.id); }
  const rep = [...por].filter(([, s]) => s.size > 1); info.ejemplos_repetidos_entre_lecciones = rep.length; for (const [k, s] of rep) nota('medio', 'ejemplo-repetido', [...s].join(' + '), k); }
info.lecciones = lecciones.length; info.lecciones_mas_de_75_palabras = masLargas; info.palabras_max_leccion = Math.max(...pal); info.palabras_media_leccion = Math.round(pal.reduce((x, y) => x + y, 0) / pal.length);

// 8) la consulta: el índice cubre todas las lecciones (lo vigila una prueba; aquí sólo el recuento)
{ const idx = leerDoc('consulta/indice.json'), enIndice = idx.grupos.flatMap((g) => g.lecciones.map((l) => l.id)); const todas = new Set(lecciones.map(({ l }) => l.id));
  for (const id of enIndice) if (!todas.has(id)) nota('grave', 'consulta-sin-leccion', id, 'el índice nombra una lección que no existe');
  for (const id of todas) if (!enIndice.includes(id)) nota('medio', 'leccion-fuera-de-consulta', id, 'existe pero no sale en la Consulta');
  info.consulta_lecciones = enIndice.length; }

// 9) el motor valida TODO junto (ejercicios heredados y nuevos)
{ const todo = archivos.filter((a) => a.kind === 'items').flatMap((a) => a.doc.items), concepts = leerDoc('conceptos/conceptos.json').datos;
  const rep = DG.items.validate(DG.items.createStore(todo), { concepts });
  for (const e of rep.errors) nota('grave', 'motor:' + e.code, e.id, e.msg);
  info.motor = { ejercicios: todo.length, errores: rep.errors.length, avisos: rep.warnings.length }; }

// ---- informe ----
const porSev = {}; for (const f of F) { const k = f.sev + ' · ' + f.code; porSev[k] = (porSev[k] || 0) + 1; }
const graves = F.filter((f) => f.sev === 'grave').length, medios = F.filter((f) => f.sev === 'medio').length;
if (process.argv.includes('--json')) console.log(JSON.stringify({ info, graves, medios, hallazgos: F }, null, 1));
else {
  console.log('audit-contenido · ' + info.archivos + ' archivos (' + info.publicados + ' publicados) · ' + info.registros + ' registros');
  console.log('  ejercicios publicados: ' + info.ejercicios_publicados + ' (con opciones: ' + info.con_opciones + ') · feedback: ' + info.feedback + ' · rutinas: ' + info.rutinas + ' · lecciones: ' + info.lecciones + ' (media ' + info.palabras_media_leccion + ' palabras, máx. ' + info.palabras_max_leccion + ', > 75: ' + info.lecciones_mas_de_75_palabras + ')');
  console.log('  motor: ' + JSON.stringify(info.motor) + ' · ejemplos repetidos entre lecciones: ' + info.ejemplos_repetidos_entre_lecciones);
  console.log('  hallazgos: ' + F.length + ' (graves ' + graves + ', medios ' + medios + ')' + (F.length ? ' ' + JSON.stringify(porSev) : ''));
  for (const f of F.slice(0, 40)) console.log('   ', f.sev, f.code, f.id, '—', f.msg);
  if (F.length > 40) console.log('    … y ' + (F.length - 40) + ' más (usa --json)');
}
process.exit(graves ? 1 : 0);
