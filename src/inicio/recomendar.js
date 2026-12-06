// «Siguiente recomendado» (T8c): una sola sugerencia para sesiones de 2–5 min. Pura: sin DOM ni almacenamiento.
// 1) Si hay tarjetas del mazo para repasar, se repasa (es lo que más rápido se olvida).
// 2) Si no, el tema que hace más tiempo que no se practica (los nunca practicados van primero, en este orden).
export const ORDEN_TEMAS = ['piezas', 'orden', 'caso', 'declinacion', 'moldes', 'pasado', 'genero', 'hablar'];
export const NOMBRES = {
  piezas: 'Piezas · Preposiciones', orden: 'Orden de la oración', caso: 'Caso · Dativ o Akkusativ', declinacion: 'Caso y adjetivos · der, den, dem', moldes: 'Moldes · el marco no cambia',
  pasado: 'Pasado · Perfekt', genero: 'Género · der, die, das', hablar: 'Hablar · oír y decir', mazo: 'Mi mazo personal',
};
const DETALLE = {
  piezas: 'Una serie de 10 piezas (2–3 min).', orden: 'Clasificar: ¿el verbo va 2.º o al final?', caso: 'Dativ y Akkusativ mezclados (12 huecos).', declinacion: 'Una serie de 10: ¿der, den o dem? Un caso a la vez.',
  moldes: 'Dónde y adónde: un marco, un hueco.', pasado: 'Una serie de 10 con habe/bin + participio.', genero: 'Terminaciones: -ung → die, -chen → das…', hablar: 'Oír la frase y decirla en voz alta.',
};

/** Tema al que pertenece una pantalla de práctica (o null si no es de práctica). */
export function temaDePantalla(nombre) {
  if (nombre === 'practica' || nombre === 'sprint') return 'piezas';
  const m = /^(orden|moldes|genero|pasado|hablar|caso|declinacion)-(practica|clasificar|mover|sprint)$/.exec(nombre);
  if (m) return m[1];
  if (nombre === 'verbos-practica') return 'caso';
  return null;
}

/** `recientes`: { tema: ms de la última práctica }. Devuelve { tema, titulo, detalle } con tema 'mazo' o uno de ORDEN_TEMAS. */
export function recomendar({ mazo = { total: 0, paraRepasar: 0 }, recientes = {} } = {}) {
  if (mazo.paraRepasar > 0) return { tema: 'mazo', titulo: NOMBRES.mazo, detalle: `${mazo.paraRepasar} ${mazo.paraRepasar === 1 ? 'tarjeta' : 'tarjetas'} para repasar ahora.` };
  let mejor = null, t0 = Infinity;
  for (const t of ORDEN_TEMAS) { const v = Number.isFinite(recientes[t]) ? recientes[t] : -1; if (v < t0) { t0 = v; mejor = t; } }
  return { tema: mejor, titulo: NOMBRES[mejor], detalle: t0 < 0 ? `Aún no lo has probado. ${DETALLE[mejor]}` : DETALLE[mejor] };
}
