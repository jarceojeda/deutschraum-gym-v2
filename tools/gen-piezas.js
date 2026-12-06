// Genera content/preposiciones/ (T2) a partir de la tabla original de tools/piezas-datos.js.
// Uso: node tools/gen-piezas.js            (reescribe los 6 archivos y su entrada en content/index.json)
// Es determinista: la misma tabla produce los mismos bytes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LINEAS, PREP_CASO, DOS_VIAS, USOS } from './piezas-datos.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMA = 'preposiciones';

// ---------- morfología mínima ----------
const ART_DEF = { Dat: { m: 'dem', f: 'der', n: 'dem', pl: 'den' }, Akk: { m: 'den', f: 'die', n: 'das', pl: 'die' } };
const FIN = { Dat: { m: 'em', f: 'er', n: 'em', pl: 'en' }, Akk: { m: 'en', f: 'e', n: '', pl: 'e' } };
const CONTRACCIONES = { 'zu dem': 'zum', 'zu der': 'zur', 'in dem': 'im', 'in das': 'ins', 'an dem': 'am', 'an das': 'ans', 'bei dem': 'beim', 'von dem': 'vom' };
const OTRO = { Dat: 'Akk', Akk: 'Dat' };
const BASE_DE = { zum: 'zu', zur: 'zu', im: 'in', ins: 'in', am: 'an', ans: 'an', beim: 'bei', vom: 'von' }; // contracción → preposición


const articulo = (caso, g, det) => (det === 'def' ? ART_DEF[caso][g] : det + FIN[caso][g]);
/** prep + artículo + sustantivo, con la contracción cuando el artículo es definido. */
export function pieza(base, caso, g, det, sust) {
  const bruto = `${base} ${articulo(caso, g, det)}`;
  const cont = det === 'def' ? CONTRACCIONES[bruto] : null;
  return `${cont || bruto} ${sust}`;
}
// plural de dos vías: «Stühlen» (Dat) ↔ «Stühle» (Akk)
const pluralOtro = (sust, casoActual) => (casoActual === 'Dat' ? sust.replace(/n$/, '') : (/n$/.test(sust) ? sust : sust + 'n'));
const slug = (s) => s.toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- lectura de la tabla ----------
function leerLinea(l, n) {
  const f = l.split('|').map((x) => x.trim().normalize('NFC'));
  const [base, caso, gen, sust, es, frase, trad, ...resto] = f;
  const soloDat = resto.includes('solo-dat'); if (soloDat) resto.splice(resto.indexOf('solo-dat'), 1);
  const nivel = /^(A1|A2|B1)$/.test(resto[resto.length - 1]) ? resto.pop() : 'A1';
  const dosVias = DOS_VIAS.includes(base);
  const err = (m) => { throw new Error(`piezas-datos línea ${n + 1} («${l.slice(0, 40)}…»): ${m}`); };
  if (!(base in PREP_CASO) && !dosVias) err(`preposición desconocida «${base}»`);
  if (!['Dat', 'Akk'].includes(caso)) err('caso inválido');
  if (PREP_CASO[base] && PREP_CASO[base] !== caso && gen !== '=') err(`«${base}» pide ${PREP_CASO[base]}`);
  if ((frase.match(/___/g) || []).length !== 1) err('la frase lleva un solo ___');
  const [g, det0] = gen.split(':');
  const literal = gen === '=';
  if (!literal && !['m', 'f', 'n', 'pl'].includes(g)) err('género inválido');
  const det = literal ? null : (det0 || 'def');
  if (det === 'ein' && g === 'pl') err('«ein» no tiene plural');
  return { base, caso, g: literal ? null : g, det, sust, es, frase, trad, malas: resto, nivel, literal, dosVias, soloDat };
}

function construir(l) {
  const de = l.literal ? `${l.base} ${l.sust}` : pieza(l.base, l.caso, l.g, l.det, l.sust);
  const tipos = {};            // pieza distractora → {t, base}
  const poner = (p, t, base) => { if (p === de || tipos[p]) throw new Error(`distractor repetido o igual a la respuesta: «${p}» (${de})`); tipos[p] = { t, base }; };
  // 1) distractor «mismo base, otro caso»: wo/wohin (dos vías) o artículo equivocado (el resto)
  if (!l.literal) {
    if (l.dosVias && !l.soloDat) {
      const sustOtro = l.g === 'pl' ? pluralOtro(l.sust, l.caso) : l.sust;
      poner(pieza(l.base, OTRO[l.caso], l.g, l.det, sustOtro), 'wo-wohin', l.base);
    } else {
      poner(pieza(l.base, OTRO[l.caso], l.g, l.det, l.sust), 'forma', l.base);
    }
  }
  // 2) distractores de OTRA preposición (escritos a mano: la frase y la traducción los descartan)
  for (const m of l.malas) {
    if (m.includes(' ')) {
      { const w = m.split(' ')[0]; poner(m, 'prep', BASE_DE[w] || w); }
    } else {
      const [b, c] = m.split(':');
      const caso = c || PREP_CASO[b];
      if (!caso) throw new Error(`«${b}» es de dos vías: escribe ${b}:Dat o ${b}:Akk`);
      if (l.literal) throw new Error(`línea literal «${de}»: los distractores van como pieza completa`);
      poner(pieza(b, caso, l.g, l.det, l.g === 'pl' && caso !== l.caso ? pluralOtro(l.sust, l.caso) : l.sust), 'prep', b);
    }
  }
  if (Object.keys(tipos).length !== 3) throw new Error(`«${de}»: se necesitan 3 distractores y hay ${Object.keys(tipos).length}`);
  return { de, tipos };
}

// ---------- salida ----------
const BASE_DOC = (kind, items, extra = {}) => ({ kind, version: 1, tema: TEMA, origen: 'v2:original', ...extra, items });
const escribir = (rel, doc) => {
  const ruta = path.join(RAIZ, 'content', TEMA, rel);
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  const { items, datos, ...cab } = doc;
  const cuerpo = (items || []).map((i) => JSON.stringify(i)).join(',\n');
  const txt = items ? `${JSON.stringify(cab).slice(0, -1)},"items":[\n${cuerpo}\n]}\n` : JSON.stringify(doc) + '\n';
  fs.writeFileSync(ruta, txt.normalize('NFC'));
};

export function generar() {
  const filas = LINEAS.map(leerLinea);
  const chunks = [], ejercicios = [], vistos = new Set();
  for (const l of filas) {
    const { de, tipos } = construir(l);
    const id = slug(de);
    if (vistos.has(id)) throw new Error(`pieza repetida: «${de}»`);
    vistos.add(id);
    const prepPieza = de.split(' ')[0];
    const grupo = l.dosVias ? 'dos-vias' : (PREP_CASO[l.base] === 'Dat' ? 'dativ' : 'akkusativ');
    const tags = [l.base, grupo, ...(l.dosVias ? [l.caso === 'Dat' ? 'wo' : 'wohin'] : []), ...(CONTRACCIONES[`${l.base} ${l.g ? articulo(l.caso, l.g, 'def') : ''}`] === prepPieza ? ['contraccion'] : [])];
    chunks.push({ id: 'pz-' + id, de, es: l.es, prep: prepPieza, caso: l.caso, ...(l.g ? { genero: l.g } : {}), nivel: l.nivel, tags: [...new Set(tags)] });
    const opciones = [de, ...Object.keys(tipos)];
    ejercicios.push({
      id: 'pz-' + id, module: 'praepositionen', level: l.nivel, type: 'cloze', skill: 'piezas', pool: 'piezas',
      prompt: l.frase, answer: de, accept: [de], options: opciones, hint: `Pista: «${l.es}»`, translation: l.trad, needs_translation: true,
      explanation: `«${l.base}» ${USOS[l.base]}.`, conceptIds: [], errorTag: 'prep:' + l.base, source: 'v2:piezas',
      meta: { chunk: 'pz-' + id, base: l.base, caso: l.caso, ...(l.g ? { genero: l.g } : {}), sustantivo: l.sust.replace(/^.*\s/, ''), tipos },
    });
  }

  const feedback = [
    { id: 'fb-prep', tipo: 'prep', parametros: ['elegida', 'prep_elegida', 'uso_elegida', 'pregunta', 'correcta', 'prep_correcta', 'uso_correcta'],
      plantilla: 'Elegiste «{elegida}»: «{prep_elegida}» {uso_elegida}.\n{pregunta}\nCorrecto: «{correcta}», porque «{prep_correcta}» {uso_correcta}.' },
    { id: 'fb-forma', tipo: 'forma', parametros: ['elegida', 'prep', 'caso_txt', 'sustantivo', 'genero_txt', 'pregunta', 'correcta'],
      plantilla: 'Elegiste «{elegida}»: con «{prep}» va {caso_txt} y «{sustantivo}» es {genero_txt}.\n{pregunta}\nCorrecto: «{correcta}».' },
    { id: 'fb-wo-wohin', tipo: 'wo-wohin', parametros: ['elegida', 'sentido_elegida', 'sentido_correcta', 'pregunta', 'correcta'],
      plantilla: 'Elegiste «{elegida}», que dice {sentido_elegida}; la frase pide {sentido_correcta}.\n{pregunta}\nCorrecto: «{correcta}».' },
  ];
  const decision = [{
    id: 'dec-piezas', tema: TEMA,
    pasos: [
      '¿Qué quiero decir: con quién o con qué, de dónde, hacia dónde, para quién, cuándo…?',
      '¿Qué caso pide: Dativ, Akkusativ o, en las de dos vías, Dativ si estoy y Akkusativ si voy?',
      '¿Qué género tiene: masculino, femenino, neutro o plural?',
    ],
    ejemplos: [
      { de: 'Ich fahre mit dem Bus zur Arbeit.', es: 'Voy al trabajo en autobús.' },
      { de: 'Wir gehen ins Kino.', es: 'Vamos al cine.' },
    ],
  }];
  const leccion = [{
    id: 'lec-piezas', tema: TEMA,
    texto: 'Aprende la pieza entera, no la preposición suelta: «mit dem Bus» (en autobús). Unas preposiciones piden siempre Dativ (como mit, nach, zu, von), otras siempre Akkusativ (como für, ohne, durch, um). Con nueve depende: Dativ si estás en un lugar, Akkusativ si vas hacia él (con tiempo, siempre Dativ).',
    ejemplos: [
      { de: 'mit dem Bus', es: 'en autobús' },
      { de: 'für meinen Bruder', es: 'para mi hermano' },
      { de: 'zum Arzt', es: 'al médico' },
      { de: 'mit den Kollegen', es: 'con los colegas (plural: «den»)' },
    ],
    contraste: [
      { de: 'Ich bin im Kino.', es: 'Estoy en el cine (estoy dentro).' },
      { de: 'Ich gehe ins Kino.', es: 'Voy al cine (me muevo hacia él).' },
    ],
    analogia_es: 'Como en español “a + el” se dice “al”, en alemán «zu + dem» se dice «zum» (y «zu + der», «zur»).',
  }];

  const usos = { kind: 'referencia', version: 1, tema: TEMA, origen: 'v2:original', datos: USOS };
  escribir('piezas.json', BASE_DOC('chunk', chunks));
  escribir('ejercicios.json', BASE_DOC('items', ejercicios));
  escribir('feedback.json', BASE_DOC('feedback', feedback));
  escribir('decision.json', BASE_DOC('decision', decision));
  escribir('leccion.json', BASE_DOC('leccion', leccion));
  escribir('usos.json', usos);

  // content/index.json: sustituye las entradas de este tema; el resto (migradas) no se toca.
  const rutaIdx = path.join(RAIZ, 'content', 'index.json');
  const idx = JSON.parse(fs.readFileSync(rutaIdx, 'utf8'));
  const mias = [
    ['piezas.json', 'chunk', chunks.length], ['ejercicios.json', 'items', ejercicios.length], ['feedback.json', 'feedback', feedback.length],
    ['decision.json', 'decision', decision.length], ['leccion.json', 'leccion', leccion.length], ['usos.json', 'referencia', Object.keys(USOS).length],
  ].map(([a, kind, n]) => ({ archivo: `${TEMA}/${a}`, tema: TEMA, kind, n, nucleo: false, defecto: true, propio: true }));
  // en su sitio: las entradas del tema se sustituyen donde estaban (así el orden del índice no depende de qué generador corrió último)
  const pos = idx.archivos.findIndex((e) => e.tema === TEMA), resto = idx.archivos.filter((e) => e.tema !== TEMA);
  idx.archivos = pos < 0 ? [...resto, ...mias] : [...resto.slice(0, pos), ...mias, ...resto.slice(pos)];
  fs.writeFileSync(rutaIdx, JSON.stringify(idx, null, 1) + '\n');
  return { piezas: chunks.length, ejercicios: ejercicios.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = generar();
  console.log(`content/${TEMA}/: ${r.piezas} piezas, ${r.ejercicios} ejercicios`);
}
