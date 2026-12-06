// Consulta única (T10 · F4): junta TODAS las lecciones en un solo índice de datos (content/consulta/indice.json).
// Puro y sin DOM: `armar` cruza los grupos con las lecciones cargadas y avisa de cualquier id que no exista.
export const ARCHIVO_INDICE = 'content/consulta/indice.json';

/** @param {{grupos:Array<{id,titulo,detalle,lecciones:Array<{id,titulo}>}>}} indice
 *  @param {Array<{id:string}>} lecciones todas las lecciones de todos los archivos */
export function armar(indice, lecciones) {
  const porId = new Map(); const repetidas = [];
  for (const l of lecciones) { if (porId.has(l.id)) repetidas.push(l.id); porId.set(l.id, l); }
  const usadas = new Set(), faltan = [], dobles = [];
  const grupos = indice.grupos.map((g) => ({
    id: g.id, titulo: g.titulo, detalle: g.detalle,
    lecciones: g.lecciones.map((r) => {
      const l = porId.get(r.id); if (!l) faltan.push(r.id);
      if (usadas.has(r.id)) dobles.push(r.id); usadas.add(r.id);
      return { id: r.id, titulo: r.titulo, leccion: l };
    }).filter((x) => x.leccion),
  }));
  const sinGrupo = [...porId.keys()].filter((id) => !usadas.has(id));
  return { grupos, faltan, dobles, repetidas, sinGrupo, total: usadas.size - faltan.length };
}
