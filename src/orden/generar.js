// Convierte las frases de content/orden/ (esquema `orden`) en ejercicios del motor. Puro: sin DOM ni red.
//  · Clasificar: «¿el verbo conjugado va en 2.ª posición o al final?» → 2 opciones fijas.
//  · Mover inicio: la misma frase con otro inicio → 3 frases: la correcta, «sin inversión» y «verbo al final».
// Los ejercicios son del módulo `satzbau` del motor (ya existía: no se toca src/engine/). El tipo de cada error va en `meta.tipos`.
export const OPC_SEGUNDA = 'En 2.ª posición';
export const OPC_FINAL = 'Al final';
export const TIPOS_ERROR = ['sub-como-principal', 'principal-como-sub', 'coordinante', 'sin-inversion', 'verbo-final'];

export const fichas = (t) => t.trim().split(/\s+/);
const limpia = (t) => t.replace(/[.,;:!?]+$/, '');
const puntua = (t) => (t.match(/[.,;:!?]+$/) || [''])[0];
const nPal = (t) => fichas(t.replace(/[.,;:!?]/g, ' ')).length;
const unir = (ws) => ws.join(' ');

/** Parte una frase en [primer bloque | verbo | resto] sabiendo cuántas palabras tiene el primer bloque. */
export function partes(texto, nIni) {
  const w = fichas(texto);
  return { primero: unir(w.slice(0, nIni)), verbo: limpia(w[nIni]), resto: unir(w.slice(nIni + 1)) };
}

/** Dos errores típicos al mover el inicio. `variante` = «Morgen fahre ich mit dem Bus.»; nIni = palabras del inicio; nSuj = palabras del sujeto. */
export function distractores(variante, nIni, nSuj, clave = null) {
  const w = fichas(variante), X = w.slice(0, nIni), V = w[nIni], S = w.slice(nIni + 1, nIni + 1 + nSuj), R = w.slice(nIni + 1 + nSuj);
  if (!R.length || S.some((t) => puntua(t)) || puntua(V)) throw new Error(`variante sin resto o con puntuación en el sujeto/verbo: ${variante}`);
  // sin inversión: el sujeto se queda antes del verbo («Morgen ich fahre …»)
  const sinInversion = unir([...X, ...S, V, ...R]);
  // verbo al final de la primera parte, como en una subordinada («Morgen ich mit dem Bus fahre.»; con coma interna, antes de la coma)
  // La primera parte acaba en el conector (und, aber…) si lo hay; si no, en la coma o al final de la frase.
  const iClave = clave ? R.findIndex((t) => limpia(t).toLowerCase() === clave.toLowerCase()) : -1;
  const corte = iClave >= 0 ? iClave - 1 : R.findIndex((t) => /,$/.test(t)), cl = (corte < 0 ? R : R.slice(0, corte + 1)), cola = corte < 0 ? [] : R.slice(corte + 1);
  if (!cl.length) throw new Error(`nada entre el sujeto y el conector: ${variante}`);
  const ult = cl[cl.length - 1], pu = puntua(ult);
  return { sinInversion, verboFinal: unir([...X, ...S, ...cl.slice(0, -1), limpia(ult), V + pu, ...cola]) };
}

const base = (it, id, extra) => ({
  id, module: 'satzbau', level: it.nivel, type: 'cloze', needs_translation: true, translation: it.es, conceptIds: [], source: 'v2:orden', ...extra,
});

/** Ejercicio «Clasificar» de una frase. `ordinal` reparte las frases principales entre sus variantes (unas empiezan por el sujeto, otras no). */
export function ejercicioClasificar(it, ordinal = 0) {
  const sub = it.tipo === 'subordinada', conector = !!it.clave && !sub;
  const idx = sub || !it.variantes ? 0 : ordinal % it.variantes.length;
  const texto = sub ? it.frase : (it.variantes ? it.variantes[idx] : it.frase), w = fichas(texto);
  let verboIdx, claveIdx = null, primero = null, tipo, respuesta, error;
  if (sub) { verboIdx = w.length - 1; claveIdx = 0; tipo = 'subordinada'; respuesta = OPC_FINAL; error = ['sub-como-principal', OPC_SEGUNDA]; }
  else if (conector) {
    claveIdx = w.findIndex((t, i) => i > 0 && limpia(t).toLowerCase() === it.clave.toLowerCase());
    verboIdx = claveIdx + it.verbo_clave_pos; primero = unir(w.slice(claveIdx + 1, verboIdx).map(limpia));
    tipo = 'conector'; respuesta = OPC_SEGUNDA; error = ['coordinante', OPC_FINAL];
  } else {
    verboIdx = nPal(it.inicios[idx]); primero = it.inicios[idx]; tipo = 'principal'; respuesta = OPC_SEGUNDA; error = ['principal-como-sub', OPC_FINAL];
  }
  if (claveIdx === -1 || verboIdx >= w.length) throw new Error(`${it.id}: no encuentro el verbo`);
  return base(it, `cl-${it.id}`, {
    skill: 'clasificar', pool: 'orden-clasificar', prompt: texto, answer: respuesta, accept: [respuesta], options: [OPC_SEGUNDA, OPC_FINAL],
    hint: sub ? '¿Dónde va el verbo conjugado? Mira la palabra marcada.' : conector ? `¿Dónde va el verbo conjugado después de «${it.clave}»?` : '¿Dónde va el verbo conjugado?',
    explanation: 'En una frase principal el verbo conjugado va en 2.ª posición; tras weil, dass, wenn… va al final. Und, aber, denn, oder y sondern no cambian nada.',
    errorTag: 'orden:clasificar',
    meta: { orden: it.id, modo: 'clasificar', tipo, clave: sub ? limpia(w[0]) : conector ? limpia(w[claveIdx]) : null, claveIdx: sub || conector ? claveIdx : null, verboIdx, verbo: limpia(w[verboIdx]), primero, tipos: { [error[1]]: { t: error[0] } } },
  });
}

/** Ejercicios «Mover inicio» de una frase principal: uno por cada inicio distinto del primero (2–4). */
export function ejerciciosMover(it) {
  if (it.tipo !== 'principal' || !it.variantes) return [];
  const n0 = nPal(it.inicios[0]), ancla = { texto: it.frase, ...partes(it.frase, n0) };
  return it.variantes.slice(1).map((v, j) => {
    const k = j + 1, nIni = nPal(it.inicios[k]), d = distractores(v, nIni, n0, it.clave), opciones = [v, d.sinInversion, d.verboFinal];
    if (new Set(opciones.map((o) => o.toLowerCase())).size !== 3) throw new Error(`${it.id}[${k}]: opciones repetidas`);
    return base(it, `mi-${it.id}-${k}`, {
      skill: 'mover', pool: 'orden-mover', prompt: it.frase, answer: v, accept: [v], options: opciones, hint: `Empieza con «${it.inicios[k]}»`,
      explanation: 'En una afirmación (oración principal), el verbo conjugado va en 2.ª posición: lo que cambia es lo que va antes.', errorTag: 'orden:mover',
      meta: { orden: it.id, modo: 'mover', paso: k, pasos: it.variantes.length - 1, ancla, inicio: it.inicios[k], correcta: { texto: v, ...partes(v, nIni) }, sujeto: fichas(v).slice(nIni + 1, nIni + 1 + n0).join(' '), tipos: { [d.sinInversion]: { t: 'sin-inversion' }, [d.verboFinal]: { t: 'verbo-final' } } },
    });
  });
}

/** Todos los ejercicios de una lista de frases `orden`. */
export function generar(frases) {
  const clasificar = frases.map((it, i) => ejercicioClasificar(it, i)), mover = frases.flatMap((it) => ejerciciosMover(it));
  return { clasificar, mover };
}
