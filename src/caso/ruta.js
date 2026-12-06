// Caso (T8b · DISEÑO P3): las listas cerradas de preposiciones por caso, practicadas con las MISMAS piezas de Piezas (sin duplicar contenido).
// «bis» queda fuera de las listas: en las piezas aparece como «bis zum / bis zur» (el Dativ lo pone «zu»), y «entlang» aún no tiene piezas.
export const LISTAS = {
  dativ: { caso: 'Dat', nombre: 'con Dativ', preps: ['aus', 'außer', 'bei', 'mit', 'nach', 'seit', 'von', 'zu', 'gegenüber'] },
  akkusativ: { caso: 'Akk', nombre: 'con Akkusativ', preps: ['durch', 'für', 'gegen', 'ohne', 'um'] },
};
export const TAM_SERIE = 10, TAM_MEZCLA = 12;

/** Los ejercicios de Piezas cuya preposición está en la lista (y cuyo caso coincide con el de la lista). */
export function ejerciciosDe(ejercicios, lista) {
  const L = LISTAS[lista]; if (!L) throw new Error(`lista desconocida: ${lista}`);
  return ejercicios.filter((e) => e.meta && L.preps.includes(e.meta.base) && e.meta.caso === L.caso);
}

const intentos = (estado, id) => (estado[id] && estado[id].a) || 0;
const visto = (estado, id) => (estado[id] && estado[id].ls) || 0;
const azar = (l) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };

/** Lo menos visto primero, pero repartido entre preposiciones (una por vuelta) para que una sola serie no sea «mit» diez veces. */
function repartir(items, estado, mezclar) {
  const porPrep = new Map();
  for (const it of mezclar(items).map((e, i) => ({ e, i })).sort((x, y) => intentos(estado, x.e.id) - intentos(estado, y.e.id) || visto(estado, x.e.id) - visto(estado, y.e.id) || x.i - y.i).map((x) => x.e)) {
    if (!porPrep.has(it.meta.base)) porPrep.set(it.meta.base, []); porPrep.get(it.meta.base).push(it);
  }
  const colas = [...porPrep.values()].sort((a, b) => intentos(estado, a[0].id) - intentos(estado, b[0].id)), salida = [];
  while (colas.some((c) => c.length)) for (const c of colas) if (c.length) salida.push(c.shift());
  return salida;
}

/** Ids de una serie: `lista` = 'dativ' | 'akkusativ' (una sola lista) o 'mezcla' (mitad y mitad, alternando). `estado` = items del motor. */
export function elegirIds(ejercicios, lista, estado = {}, { mezclar = azar, tam } = {}) {
  if (lista === 'mezcla') {
    const n = tam || TAM_MEZCLA, a = repartir(ejerciciosDe(ejercicios, 'dativ'), estado, mezclar), b = repartir(ejerciciosDe(ejercicios, 'akkusativ'), estado, mezclar), ids = [];
    for (let i = 0; ids.length < n && (i < a.length || i < b.length); i++) { if (i < a.length && ids.length < n) ids.push(a[i].id); if (i < b.length && ids.length < n) ids.push(b[i].id); }
    return ids;
  }
  return repartir(ejerciciosDe(ejercicios, lista), estado, mezclar).slice(0, tam || TAM_SERIE).map((e) => e.id);
}
