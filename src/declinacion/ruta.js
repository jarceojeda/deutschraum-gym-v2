// Rutas puras de «Caso y adjetivos» (T9): qué ejercicios van en cada serie. Sin DOM ni motor.
// Progresión (DISEÑO P4): primero UN solo bloque (un caso en los artículos; un grupo de terminación en los adjetivos), el menos practicado; cuando todos
// tienen práctica suficiente, la serie sale mezclada. «Mezcla» y Sprint siempre mezclan.
export const TAM_SERIE = 10, TAM_MEZCLA = 12, TAM_SPRINT = 20;
export const BLOQUES = { articulo: ['Nom', 'Akk', 'Dat'], adjetivo: ['weak', 'mixed', 'strong'] };
export const NOMBRE_BLOQUE = { Nom: 'Sujeto · Nominativ', Akk: 'Objeto · Akkusativ', Dat: 'Dativ', weak: 'Tras der · die · das', mixed: 'Tras ein · kein · mein', strong: 'Sin artículo' };
/** Intentos (a la primera o con reintentos) que debe sumar CADA bloque antes de que la serie se mezcle: dos series completas por bloque. */
export const INTENTOS_PARA_MEZCLAR = 2 * TAM_SERIE;

const intentos = (estado, id) => (estado[id] && estado[id].a) || 0;
const visto = (estado, id) => (estado[id] && estado[id].ls) || 0;
const azar = (l) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };

/** Lo menos practicado primero (desempate: lo visto hace más tiempo, luego el orden mezclado). */
const porPractica = (items, estado, mezclar) => mezclar(items).map((e, i) => ({ e, i }))
  .sort((x, y) => intentos(estado, x.e.id) - intentos(estado, y.e.id) || visto(estado, x.e.id) - visto(estado, y.e.id) || x.i - y.i).map((x) => x.e);

/** Lo menos practicado primero y, dentro de cada nivel de práctica, repartido por `clave` (así lo nuevo manda, pero una serie no es diez veces lo mismo). */
function ordenar(items, estado, mezclar, clave) {
  const orden = porPractica(items, estado, mezclar), salida = [];
  for (let i = 0; i < orden.length;) {
    let j = i; while (j < orden.length && intentos(estado, orden[j].id) === intentos(estado, orden[i].id)) j++;
    salida.push(...intercalar(orden.slice(i, j), clave)); i = j;
  }
  return salida;
}
/** Reparte por `clave` (una de cada una por vuelta) para que una serie no sea diez veces lo mismo. */
function intercalar(items, clave) {
  const colas = new Map(); for (const it of items) { const k = clave(it); if (!colas.has(k)) colas.set(k, []); colas.get(k).push(it); }
  const salida = [], cs = [...colas.values()];
  while (cs.some((c) => c.length)) for (const c of cs) if (c.length) salida.push(c.shift());
  return salida;
}
const deUso = (ejercicios, uso) => ejercicios.filter((e) => e.meta && e.meta.uso === uso);
const deBloque = (ejercicios, uso, b) => deUso(ejercicios, uso).filter((e) => e.meta.bloque === b);
const practicaDe = (items, estado) => items.reduce((s, e) => s + intentos(estado, e.id), 0);

/** Serie de `uso` = 'articulo' | 'adjetivo' (un bloque o mezclada según la práctica) o 'mezcla' (artículos + adjetivos, siempre mezclada). Devuelve {ids, bloque, mezcla}. */
export function elegirSerie(ejercicios, uso, estado = {}, { mezclar = azar, tam } = {}) {
  if (uso === 'mezcla') {
    const n = tam || TAM_MEZCLA, a = mezclada(ejercicios, 'articulo', estado, mezclar), b = mezclada(ejercicios, 'adjetivo', estado, mezclar), ids = [];
    for (let i = 0; ids.length < n && (i < a.length || i < b.length); i++) { if (i < a.length && ids.length < n) ids.push(a[i].id); if (i < b.length && ids.length < n) ids.push(b[i].id); }
    return { ids, bloque: null, mezcla: true };
  }
  if (!BLOQUES[uso]) throw new Error(`uso desconocido: ${uso}`);
  const n = tam || TAM_SERIE, practica = BLOQUES[uso].map((b) => ({ b, p: practicaDe(deBloque(ejercicios, uso, b), estado) }));
  if (practica.every((x) => x.p >= INTENTOS_PARA_MEZCLAR)) return { ids: mezclada(ejercicios, uso, estado, mezclar).slice(0, n).map((e) => e.id), bloque: null, mezcla: true };
  const { b } = practica.reduce((m, x) => (x.p < m.p ? x : m), practica[0]);
  return { ids: ordenar(deBloque(ejercicios, uso, b), estado, mezclar, (e) => e.meta.genero).slice(0, n).map((e) => e.id), bloque: b, mezcla: false };
}
/** Todos los bloques de un uso, lo menos practicado primero, repartido entre bloques. */
function mezclada(ejercicios, uso, estado, mezclar) {
  return ordenar(deUso(ejercicios, uso), estado, mezclar, (e) => e.meta.bloque);
}

/** Sprint: mitad artículos y mitad adjetivos, de todos los bloques. */
export function elegirSprint(ejercicios, estado = {}, { mezclar = azar, tam = TAM_SPRINT } = {}) {
  const a = mezclada(ejercicios, 'articulo', estado, mezclar), b = mezclada(ejercicios, 'adjetivo', estado, mezclar), ids = [];
  for (let i = 0; ids.length < tam && (i < a.length || i < b.length); i++) { if (i < a.length && ids.length < tam) ids.push(a[i].id); if (i < b.length && ids.length < tam) ids.push(b[i].id); }
  return ids;
}
