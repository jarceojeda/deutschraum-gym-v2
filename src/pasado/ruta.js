// Rutas puras de «Pasado» (T7): qué verbo conjugar a continuación y la ficha completa de un verbo. Sin DOM ni motor.
export const TAM_SERIE = 10, TAM_SPRINT = 20, GRUPOS = { sein: 'Con sein (te mueves o cambias)', haben: 'Con haben (el resto)', siete: 'Los 7 cortos: Präteritum' };

const intentos = (estado, id) => (estado[id] && estado[id].a) || 0;

/** De los ejercicios de conjugar saca la lista de verbos: [{lema, glosa, grupo, nivel, ids[]}] en el orden en que aparecen. */
export function verbosParaConjugar(items) {
  const por = new Map();
  for (const e of items) {
    const m = e.meta; if (!por.has(m.lema)) por.set(m.lema, { lema: m.lema, glosa: m.glosa, grupo: m.grupo, nivel: m.nivel, ids: [] });
    por.get(m.lema).ids.push(e.id);
  }
  return [...por.values()];
}

/** El verbo menos practicado (promedio de intentos por hueco); si empatan, el primero de la lista. */
export function elegirVerbo(lista, estado) {
  if (!lista.length) throw new Error('no hay verbos para conjugar');
  const media = (v) => v.ids.reduce((s, id) => s + intentos(estado, id), 0) / v.ids.length;
  return lista.reduce((mejor, v) => (media(v) < media(mejor) ? v : mejor), lista[0]);
}

/** La ficha de un verbo: una fila por persona con su presente y su pasado (Perfekt o Präteritum), sacadas de los propios ejercicios. */
export function fichaVerbo(items, lema) {
  const de = items.filter((e) => e.meta.lema === lema), pres = de.filter((e) => e.meta.clase === 'conj-pres'), pasado = de.filter((e) => e.meta.clase !== 'conj-pres');
  return {
    lema, glosa: de[0] ? de[0].meta.glosa : '', tipoPasado: pasado[0] && pasado[0].meta.clase === 'conj-pret' ? 'Präteritum' : 'Perfekt',
    filas: pasado.map((e, i) => ({ persona: e.meta.sujeto, presente: pres[i] ? pres[i].answer : null, pasado: e.answer })),
  };
}
