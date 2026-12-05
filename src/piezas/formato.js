// Género y caso con COLOR + FORMA + PALABRA (T3b). Puro: sin DOM. El color nunca es la única señal.
export const GENERO = {
  m:  { cls: 'g-m',  forma: '■', palabra: 'der', nombre: 'masculino' },
  f:  { cls: 'g-f',  forma: '●', palabra: 'die', nombre: 'femenino' },
  n:  { cls: 'g-n',  forma: '▲', palabra: 'das', nombre: 'neutro' },
  pl: { cls: 'g-pl', forma: '◆', palabra: 'die', nombre: 'plural' },
};
export const CASO = {
  Nom: { cls: 'c-nom', letra: 'N', nombre: 'Nominativ' },
  Akk: { cls: 'c-akk', letra: 'A', nombre: 'Akkusativ' },
  Dat: { cls: 'c-dat', letra: 'D', nombre: 'Dativ' },
  Gen: { cls: 'c-gen', letra: 'G', nombre: 'Genitiv' },
};

/** Género de la pieza de un ejercicio, o null si la pieza no lleva artículo propio. */
export const generoDe = (ej) => (ej.meta && GENERO[ej.meta.genero]) || null;
export const casoDe = (ej) => (ej.meta && CASO[ej.meta.caso]) || null;

/** {palabra:'der', sustantivo:'Bus', texto:'der Bus'} o null. */
export function articuloDe(ej) {
  const g = generoDe(ej); if (!g || !ej.meta.sustantivo) return null;
  return { palabra: g.palabra, sustantivo: ej.meta.sustantivo, texto: `${g.palabra} ${ej.meta.sustantivo}` };
}

/** Mensaje del resumen de una serie según el % de aciertos a la primera. Honesto: ni halagos falsos ni reproche. */
export function mensajeResultado(p) {
  if (p != null && p >= 0.9) return { nivel: 'alto', texto: 'Buena serie. Acertaste casi todas a la primera; la prueba de que te salen solas es repetirlo otro día.' };
  if (p != null && p >= 0.6) return { nivel: 'medio', texto: 'Quedaron algunas por fijar. Las que fallaste vuelven pronto.' };
  return { nivel: 'bajo', texto: 'Fallar es parte de practicar. Las que fallaste vuelven pronto.' };
}
