// T9 · Genera los ejercicios de «Caso y adjetivos» desde datos compactos (frases escritas a mano con una marca {forma}) y las formas de tablas.js.
// Garantías (las comprueban las pruebas): una sola respuesta válida por hueco, distractores que son errores reales (caso, género, grupo o terminación de otro lugar),
// y cada frase verificada contra las formas: si una frase usa «den» donde toca «dem», la generación FALLA en vez de publicar el error.
import { CASOS, GENEROS, NOMBRE_CASO, NOMBRE_GENERO, GENERO_CORTO, ARTICULOS, TERMINACIONES, GRUPOS, GRUPO_TXT, CONTRACCIONES, FUNCIONES, motivo, grupoDeDeterminante } from './tablas.js';

const unir = (lista) => lista.join(' o ');
const quitaPunt = (s) => s.replace(/^[¿¡("«]+|[.,;:!?)"»]+$/g, '');

/** Mapa forma → [{g, num:'sg'|'pl'|'pldat', l}] del léxico de sustantivos. */
export function indexarLexico(LEXICO) {
  const m = new Map(), poner = (forma, v) => { if (!m.has(forma)) m.set(forma, []); m.get(forma).push(v); };
  for (const l of LEXICO) {
    const g = { der: 'm', die: 'f', das: 'n' }[l.art];
    if (l.sg) { if (!g) throw new Error(`sustantivo sin género: ${l.sg}`); poner(l.sg, { g, num: 'sg', l }); }
    if (l.pl) poner(l.pl, { g: 'pl', num: 'pl', l });
    if (l.pldat && l.pldat !== l.pl) poner(l.pldat, { g: 'pl', num: 'pldat', l }); else if (l.pldat) m.get(l.pl).push({ g: 'pl', num: 'pldat', l });
  }
  return m;
}

/** El sustantivo que sigue a la marca debe existir en el léxico con el género y el número de la frase (y la forma de Dativ plural si toca). */
function comprobarSustantivo(token, g, caso, indice, id) {
  const cands = (indice.get(token) || []).filter((c) => c.g === g);
  if (!cands.length) throw new Error(`${id}: «${token}» no es un sustantivo del léxico con género «${g}»`);
  const ok = cands.some((c) => (g === 'pl' ? (caso === 'Dat' ? c.num === 'pldat' : c.num === 'pl') : (caso === 'Nom' || !c.l.soloNom)));
  if (!ok) throw new Error(`${id}: «${token}» no tiene esa forma en ${caso}`);
  const l = cands[0].l;
  return { l, sustantivo: g === 'pl' ? token : `${l.art} ${l.sg}`, es: l.es };
}

function opcionesArticulo(fam, g, ci, correcta) {
  const T = ARTICULOS[fam], opts = [{ v: correcta, t: null }];
  const casos = (f) => CASOS.filter((c, i) => T[g][i] === f), generos = (f) => GENEROS.filter((x) => T[x] && x !== g && T[x][ci] === f);
  // Preferimos distractores «limpios»: un error de caso que no sea también otro género en este caso, y viceversa (así el diagnóstico no es ambiguo).
  const candCaso = CASOS.filter((c) => c !== CASOS[ci]).map((c) => T[g][CASOS.indexOf(c)]).filter((f) => f !== correcta);
  if (!candCaso.length) throw new Error(`sin distractor de caso para ${fam} ${g} ${CASOS[ci]}`);
  const casoForma = candCaso.find((f) => !generos(f).length) || candCaso[0], g2 = generos(casoForma);
  opts.push({ v: casoForma, t: 'caso', cual: unir(casos(casoForma).map((c) => NOMBRE_CASO[c])) + (g2.length ? ` (y también del ${unir(g2.map((x) => GENERO_CORTO[x]))})` : '') });
  const candGen = GENEROS.filter((x) => x !== g && T[x]).map((x) => T[x][ci]).filter((f) => f !== correcta && f !== casoForma);
  const generoForma = candGen.find((f) => !CASOS.some((c, i) => i !== ci && T[g][i] === f)) || candGen[0];
  if (!generoForma) throw new Error(`sin distractor de género para ${fam} ${g} ${CASOS[ci]}`);
  const c2 = CASOS.filter((c, i) => i !== ci && T[g][i] === generoForma);
  opts.push({ v: generoForma, t: 'genero', cual: unir(generos(generoForma).map((x) => NOMBRE_GENERO[x])) + (c2.length ? ` (y también con ${unir(c2.map((c) => NOMBRE_CASO[c]))})` : '') });
  return opts;
}

function opcionesAdjetivo(grupo, g, ci, correcta) {
  const E = TERMINACIONES, opts = [{ v: correcta, t: null }], usadas = new Set([correcta]);
  const poner = (v, t, cual) => { if (v && !usadas.has(v)) { usadas.add(v); opts.push({ v, t, cual }); } };
  const otroGrupo = GRUPOS.filter((k) => k !== grupo).map((k) => E[k][g][ci]).find((f) => f !== correcta);
  if (otroGrupo) poner(otroGrupo, 'grupo', unir(GRUPOS.filter((k) => k !== grupo && E[k][g][ci] === otroGrupo).map((k) => GRUPO_TXT[k].tras)));
  const otroCaso = CASOS.filter((c, i) => i !== ci).map((c) => E[grupo][g][CASOS.indexOf(c)]).find((f) => f !== correcta && !usadas.has(f));
  if (otroCaso) poner(otroCaso, 'caso', unir(CASOS.filter((c, i) => E[grupo][g][i] === otroCaso).map((c) => NOMBRE_CASO[c])));
  const otroGenero = GENEROS.filter((x) => x !== g).map((x) => E[grupo][x][ci]).find((f) => f !== correcta && !usadas.has(f));
  if (otroGenero) poner(otroGenero, 'genero', unir(GENEROS.filter((x) => x !== g && E[grupo][x][ci] === otroGenero).map((x) => NOMBRE_GENERO[x])));
  for (const f of ['e', 'en', 'er', 'es', 'em']) { if (opts.length >= 3) break; poner(f, 'terminacion', ''); }
  return opts;
}

const NIVEL_ART = { Nom: 'A1', Akk: 'A1', Dat: 'A2' }, NIVEL_ADJ = { weak: 'A2', mixed: 'A2', strong: 'B1' };

/** Una frase de artículo: [texto con {forma}, traducción, género, función, vía]. */
function ejercicioArticulo(fila, n, indice) {
  const [texto, es, g, fun, via] = fila, id = `decl-art-${String(n).padStart(3, '0')}`;
  const F = FUNCIONES[fun]; if (!F) throw new Error(`${id}: función desconocida «${fun}»`);
  if ((F.via === null) !== (via == null)) throw new Error(`${id}: la función «${fun}» ${F.via ? 'necesita' : 'no lleva'} vía`);
  const marca = /\{([^}]+)\}/.exec(texto); if (!marca) throw new Error(`${id}: falta la marca {forma}`);
  if (marca.index === 0) throw new Error(`${id}: la frase no puede empezar por el hueco`);
  const forma = marca[1], ci = CASOS.indexOf(F.caso);
  const fam = Object.keys(ARTICULOS).find((f) => ARTICULOS[f][g] && ARTICULOS[f][g][ci] === forma);
  if (!fam) throw new Error(`${id}: «${forma}» no es la forma de ${F.caso} con género «${g}»`);
  const sig = /^\s*([^\s.,;:!?]+)/.exec(texto.slice(marca.index + marca[0].length)); if (!sig) throw new Error(`${id}: falta el sustantivo tras el hueco`);
  const s = comprobarSustantivo(sig[1], g, F.caso, indice, id), prompt = texto.replace(marca[0], '___');
  const opts = opcionesArticulo(fam, g, ci, forma), motivoTxt = motivo(fun, via);
  return {
    id, module: 'deklination', level: NIVEL_ART[F.caso], type: 'cloze', skill: 'decl-articulo', pool: 'decl-articulo', prompt, answer: forma, accept: [forma],
    options: opts.map((o) => o.v), hint: '', translation: es, needs_translation: true,
    explanation: `${motivoTxt[0].toUpperCase()}${motivoTxt.slice(1)}. «${s.sustantivo}» es ${NOMBRE_GENERO[g]}: «${forma}».`,
    conceptIds: [], errorTag: `decl-art:${F.caso}:${g}`, source: 'v2:declinacion',
    meta: {
      uso: 'articulo', rutina: 'articulo', bloque: F.caso, caso: F.caso, genero: g, fun, via: via || null, familia: fam, sustantivo: s.sustantivo, motivo: motivoTxt,
      tipos: Object.fromEntries(opts.slice(1).map((o) => [o.v, { t: o.t, cual: o.cual }])),
    },
  };
}

/** Una frase de adjetivo: [texto con raíz{terminación}, traducción, género, función, vía]. */
function ejercicioAdjetivo(fila, n, indice) {
  const [texto, es, g, fun, via] = fila, id = `decl-adj-${String(n).padStart(3, '0')}`;
  const F = FUNCIONES[fun]; if (!F) throw new Error(`${id}: función desconocida «${fun}»`);
  if ((F.via === null) !== (via == null)) throw new Error(`${id}: la función «${fun}» ${F.via ? 'necesita' : 'no lleva'} vía`);
  const marca = /\{([^}]+)\}/.exec(texto); if (!marca) throw new Error(`${id}: falta la marca {terminación}`);
  const fin = marca[1], ci = CASOS.indexOf(F.caso), ini = texto.lastIndexOf(' ', marca.index) + 1, raiz = texto.slice(ini, marca.index);
  if (!raiz) throw new Error(`${id}: falta la raíz del adjetivo antes de la marca`);
  const antes = texto.slice(0, ini).trim().split(/\s+/).filter(Boolean), prev = antes.length ? quitaPunt(antes[antes.length - 1]).toLowerCase() : '';
  const grupo = grupoDeDeterminante(prev), correcta = TERMINACIONES[grupo][g][ci];
  if (fin !== correcta) throw new Error(`${id}: la terminación «-${fin}» no es la de ${grupo} ${F.caso} ${g} (toca «-${correcta}»)`);
  if (grupo !== 'strong') {   // el determinante escrito debe ser el que toca en ese caso y género
    const det = CONTRACCIONES[prev] || prev, ok = Object.values(ARTICULOS).some((T) => T[g] && T[g][ci] === det);
    if (!ok) throw new Error(`${id}: «${prev}» no es un artículo de ${F.caso} con género «${g}»`);
  }
  const sig = /^\s*([^\s.,;:!?]+)/.exec(texto.slice(marca.index + marca[0].length)); if (!sig) throw new Error(`${id}: falta el sustantivo tras el adjetivo`);
  const s = comprobarSustantivo(sig[1], g, F.caso, indice, id), prompt = texto.replace(marca[0], '___');
  const opts = opcionesAdjetivo(grupo, g, ci, correcta), motivoTxt = motivo(fun, via), palabra = `${antes.length && grupo !== 'strong' ? `${prev} ` : ''}${raiz}${fin} ${sig[1]}`;
  return {
    id, module: 'deklination', level: NIVEL_ADJ[grupo], type: 'cloze', skill: 'decl-adjetivo', pool: 'decl-adjetivo', prompt, answer: `-${correcta}`, accept: [`-${correcta}`, correcta],   // «-er» es la etiqueta; «er» (lo que se escribe) también vale
    options: opts.map((o) => `-${o.v}`), hint: '', translation: es, needs_translation: true,
    explanation: `${GRUPO_TXT[grupo].tras[0].toUpperCase()}${GRUPO_TXT[grupo].tras.slice(1)}, con ${NOMBRE_CASO[F.caso]} y ${NOMBRE_GENERO[g]}: «-${correcta}» (${palabra}).`,
    conceptIds: [], errorTag: `decl-adj:${grupo}:${F.caso}:${g}`, source: 'v2:declinacion',
    meta: {
      uso: 'adjetivo', rutina: 'adjetivo', bloque: grupo, caso: F.caso, genero: g, fun, via: via || null, grupo, determinante: grupo === 'strong' ? null : prev, sustantivo: s.sustantivo, palabra, motivo: motivoTxt,
      tipos: Object.fromEntries(opts.slice(1).map((o) => [`-${o.v}`, { t: o.t, cual: o.cual }])),
    },
  };
}

/** Entrada: {LEXICO, ARTICULO[], ADJETIVO[]}. Salida: los ejercicios (artículos y luego adjetivos). */
export function generar({ LEXICO, ARTICULO, ADJETIVO }) {
  const indice = indexarLexico(LEXICO);
  return [...ARTICULO.map((f, i) => ejercicioArticulo(f, i + 1, indice)), ...ADJETIVO.map((f, i) => ejercicioAdjetivo(f, i + 1, indice))];
}
