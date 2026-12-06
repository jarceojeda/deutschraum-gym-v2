// La ruta de una práctica de Moldes (DISEÑO P4), pura: primero series del MISMO marco (un hueco que varía), luego el intercalado
// de los marcos que se confunden (los de un mismo grupo). Elige lo menos visto primero, igual que el motor.
export const TAM_BLOQUE = 8, TAM_MEZCLA = 12;

const intentos = (estado, id) => (estado[id] && estado[id].a) || 0;
const visto = (estado, id) => (estado[id] && estado[id].ls) || 0;

/** Ordena ids de lo menos visto a lo más visto (intentos, luego último uso más antiguo); `mezclar` rompe los empates. */
function porNovedad(ids, estado, mezclar) {
  return mezclar(ids).map((id, i) => ({ id, i })).sort((x, y) => intentos(estado, x.id) - intentos(estado, y.id) || visto(estado, x.id) - visto(estado, y.id) || x.i - y.i).map((x) => x.id);
}
const azar = (l) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };

/** El grupo de marcos menos practicado (promedio de intentos por hueco); si empatan, el primero. */
export function elegirGrupo(grupos, idsPorMarco, estado) {
  if (!grupos.length) throw new Error('no hay grupos de moldes');
  const media = (g) => { const todos = g.marcos.flatMap((m) => idsPorMarco.get(m) || []); return todos.length ? todos.reduce((s, id) => s + intentos(estado, id), 0) / todos.length : 0; };
  return grupos.reduce((mejor, g) => (media(g) < media(mejor) ? g : mejor), grupos[0]);
}

/** → [{tipo:'bloque', marco, ids}, …, {tipo:'mezcla', ids}] para un grupo {grupo, marcos[]}. */
export function armarRuta(grupo, idsPorMarco, estado, { mezclar = azar, tamBloque = TAM_BLOQUE, tamMezcla = TAM_MEZCLA } = {}) {
  const orden = new Map(grupo.marcos.map((m) => [m, porNovedad(idsPorMarco.get(m) || [], estado, mezclar)]));
  const usados = new Set(), etapas = [];
  for (const m of grupo.marcos) {
    const ids = orden.get(m).slice(0, tamBloque);
    ids.forEach((id) => usados.add(id));
    etapas.push({ tipo: 'bloque', marco: m, ids });
  }
  // La mezcla reparte a partes iguales; dentro de cada marco estrena primero lo que no salió en los bloques.
  const cuota = Math.floor(tamMezcla / grupo.marcos.length), mezcla = [];
  grupo.marcos.forEach((m, k) => {
    const n = k === grupo.marcos.length - 1 ? tamMezcla - mezcla.length : cuota;
    const nuevos = orden.get(m).filter((id) => !usados.has(id)), viejos = orden.get(m).filter((id) => usados.has(id));
    mezcla.push(...[...nuevos, ...viejos].slice(0, n));
  });
  etapas.push({ tipo: 'mezcla', ids: mezcla });
  return etapas;
}
