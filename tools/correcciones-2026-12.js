// Correcciones de las auditorías de diciembre 2026 (roadmap R02) sobre los bancos MIGRADOS de la v1
// (sin generador propio en la v2). Son idempotentes: `migrar-v1.js` las aplica a todos los archivos y
// `node tools/correcciones-2026-12.js` las aplica al contenido actual. Los IDs no cambian.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PRON = { Ich: 'ich', Wir: 'wir', Er: 'er', Du: 'du', Ihr: 'ihr', Es: 'es' };   // «Sie» se excluye: no se sabe si es usted o ella/ellos
const TIEMPO = /^(Ich|Wir|Er|Du|Ihr|Es) (\S+) ((?:heute|morgen|gestern|jetzt)(?: (?:Abend|Morgen|Nachmittag|Mittag|früh))?) (.+)$/;

/** «Ich bleibe heute zu Hause, …» → «Heute bleibe ich zu Hause, …» (el adverbio de tiempo puede abrir la frase; el verbo sigue 2.º). */
export function inicioConTiempo(frase) {
  const m = TIEMPO.exec(frase); if (!m) return null;
  const [, suj, verbo, tiempo, resto] = m;
  return tiempo[0].toUpperCase() + tiempo.slice(1) + ' ' + verbo + ' ' + PRON[suj] + ' ' + resto;
}

const TEXTOS = {
  // plan de pistas, paso 2: la explicación que traían era una frase genérica sin relación con el ítem
  'd244-decl-source-quiz-u16-022': { explanation: 'über + Weihnachten = durante las fiestas: «über Weihnachten fahren wir…».' },
  'd244-decl-source-quiz-u16-023': { explanation: 'vor + Dativ: vor dem Essen (antes de la comida).' },
  'tr-001': { explanation: 'En una afirmación (oración principal), el verbo conjugado va en 2.ª posición: si empiezas con «Heute», sigue el verbo.' },
  'tr-033': { explanation: 'Wohin? (hacia dónde va algo) → Akkusativ: el libro termina sobre la mesa.' },
};

export function aplicar(items, nota = () => {}) {
  for (const it of items) {
    const t = TEXTOS[it.id];
    if (t) for (const [k, v] of Object.entries(t)) if (it[k] !== v) { it[k] = v; nota('R02 texto ' + it.id); }
    // plan de pistas, paso 3: el enunciado de «Ordena: weil (verbo al final)» ya daba la regla; ahora sólo dice qué conector usar
    if (it.module === 'konnektoren' && it.type === 'order' && typeof it.prompt === 'string') {
      const np = it.prompt.replace(/ \([^)]*\)$/, '').replace(/^(Ordena: (?:deshalb|trotzdem)) en posición 1 \+ verbo$/, '$1');
      if (np !== it.prompt) { it.prompt = np; nota('Pistas paso 3: enunciado sin la regla'); }
    }
    // paso 3 (revisor): «hatte/war + Partizip II al final» sugería «hatte gegessen»; «con inversión» era jerga; los «-vorn» se piden con el mismo enunciado
    if (it.module === 'satzbau' && it.skill === 'nebensatz-nachdem' && typeof it.hint === 'string' && it.hint.includes('(hatte/war + Partizip II al final)')) { it.hint = it.hint.replace('(hatte/war + Partizip II al final)', '(participio + hatte/war, al final)'); nota('Pistas paso 3: nachdem sin ambigüedad'); }
    if (it.module === 'konnektoren' && typeof it.explanation === 'string' && it.explanation.includes('la principal con inversión')) { it.explanation = it.explanation.replace('la principal con inversión', 'si abre la frase, la principal empieza con el verbo'); nota('Pistas paso 3: sin «inversión»'); }
    if (it.module === 'konnektoren' && typeof it.explanation === 'string' && it.explanation.includes('consecuencia con inversión')) { it.explanation = it.explanation.replace('consecuencia con inversión', 'consecuencia, con el verbo justo después'); nota('Pistas paso 3: sin «inversión»'); }
    if (it.module === 'konnektoren' && it.type === 'order' && /-vorn$/.test(it.skill) && it.prompt !== 'Ordena: la subordinada va primero') { it.prompt = 'Ordena: la subordinada va primero'; nota('Pistas paso 3: enunciado -vorn unificado'); }
    if (it.id === 'gx-art-pl-noun-die-bank-banco') {
      // «die Bank» = banco (asiento: die Bänke) o banco (institución: die Banken): sin contexto valen los dos.
      for (const f of ['Banken', 'Bänke']) if (!it.accept.includes(f)) { it.accept.push(f); nota('R02 Bank acepta ' + f); }
      const tr = 'banco (asiento o institución)'; if (it.translation !== tr) { it.translation = tr; nota('R02 Bank traducción'); }
    }
    if (it.type === 'order' && it.module === 'satzbau' && Array.isArray(it.accept)) {
      for (const a of it.accept.slice()) {
        const alt = inicioConTiempo(a);
        if (alt && !it.accept.includes(alt)) { it.accept.push(alt); nota('R02 orden: inicio con adverbio de tiempo'); }
      }
    }
  }
  return items;
}

// Uso directo: aplica las correcciones a los bancos migrados de content/ (conserva el formato de una línea por ítem).
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const escribirDoc = (ruta, doc) => {   // mismo formato que migrar-v1.js (una línea por ítem); copiado para no crear un import circular
    const { items: lista, ...cab } = doc;
    fs.writeFileSync(ruta, `${JSON.stringify(cab).slice(0, -1)},"items":[\n${lista.map((x) => JSON.stringify(x)).join(',\n')}\n]}\n`);
  };
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const idx = JSON.parse(fs.readFileSync(path.join(raiz, 'content/index.json'), 'utf8'));
  const bit = {};
  for (const a of idx.archivos) {
    if (a.kind !== 'items' || a.propio) continue;
    const ruta = path.join(raiz, 'content', a.archivo), doc = JSON.parse(fs.readFileSync(ruta, 'utf8'));
    const antes = JSON.stringify(doc.items); aplicar(doc.items, (k) => { bit[k] = (bit[k] || 0) + 1; });
    if (JSON.stringify(doc.items) !== antes) escribirDoc(ruta, doc);
  }
  console.log(bit);
}
