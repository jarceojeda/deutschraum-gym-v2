// Generador de «Verbos con Dativ» (T5a), puro: de los datos originales saca las piezas (`chunk` con verbo) y los ejercicios del motor.
const ascii = (t) => t.replace(/ö/g, 'oe').replace(/ä/g, 'ae').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const INVERTIDOS = new Set(['gefallen', 'schmecken', 'fehlen', 'passen', 'stehen']);
const GENERO = { m: 'm', f: 'f', pl: 'pl', pron: undefined };

/** → {piezas: [chunk…], ejercicios: [item…]} */
export function generar({ VERBOS, PIEZAS }) {
  const lemas = new Map(VERBOS.map(([l, es, nivel]) => [l, { es, nivel }])), cuenta = {};
  const piezas = [], ejercicios = [];
  for (const e of PIEZAS) {
    const info = lemas.get(e.lema); if (!info) throw new Error(`verbo fuera de la lista: ${e.lema}`);
    const n = (cuenta[e.lema] = (cuenta[e.lema] || 0) + 1), id = `vd-${ascii(e.lema)}-${n}`;
    const de = `${e.verbo} ${e.dat}`, akk = `${e.verbo} ${e.akk}`, mal = `${e.verbo} ${e.mal}`, akkV = `${e.akkV} ${e.dat}`;
    const genero = GENERO[e.g];
    piezas.push({ id, de, es: e.es, verbo: e.verbo, lema: e.lema, caso: 'Dat', ...(genero ? { genero } : {}), nivel: info.nivel, tags: ['verbo-dativ', e.lema] });
    ejercicios.push({
      id, module: 'praepositionen', level: info.nivel, type: 'cloze', skill: 'verbo-dativ', pool: 'verbos-dativ',
      prompt: e.prompt, answer: de, accept: [de], options: [de, akk, mal, akkV],
      hint: `Pista: «${info.es}»`, translation: e.es, needs_translation: true,
      explanation: `«${e.lema}» pide Dativ (¿wem?): «${e.prompt.replace('___', de)}» = ${e.es}${INVERTIDOS.has(e.lema) ? ' Ojo: en alemán la persona va en Dativ, al revés que en español.' : ''}`, conceptIds: [], errorTag: `verbo-dativ:${e.lema}`, source: 'v2:verbos-dativ',
      meta: { chunk: id, lema: e.lema, verbo: e.verbo, caso: 'Dat', dat: e.dat, tipos: { [akk]: { t: 'caso' }, [mal]: { t: 'forma' }, [akkV]: { t: 'verbo', verbo_elegido: e.akkV } } },
    });
  }
  return { piezas, ejercicios };
}
