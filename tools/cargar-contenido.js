// Carga el contenido de content/ desde Node (pruebas, simulación, scripts). La app NO usa esto: carga por tema con fetch.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENIDO = process.env.DG_CONTENIDO || path.join(RAIZ, 'content');

export const indice = () => JSON.parse(fs.readFileSync(path.join(CONTENIDO, 'index.json'), 'utf8')).archivos;
export const leerDoc = (archivo) => JSON.parse(fs.readFileSync(path.join(CONTENIDO, archivo), 'utf8'));

/** Ítems de un archivo de la v1 (p. ej. 'relativ.json'): reúne los content/<tema>/*.json cuyo `origen` es ese archivo. */
export function datosV1(nombreV1) {
  const out = [];
  for (const e of indice()) {
    if (e.kind !== 'items') continue;
    const doc = leerDoc(e.archivo);
    if (doc.origen === 'v1:data/' + nombreV1) out.push(...doc.items);
  }
  return out;
}

/** Mazo «núcleo» (verben, artikel, deklination, praepositionen, konnektoren) + conceptos, como loadAll() de la v1. */
export function cargarNucleo() {
  const data = [];
  for (const e of indice()) if (e.kind === 'items' && e.nucleo) data.push(...leerDoc(e.archivo).items);
  return { data, concepts: leerDoc('conceptos/conceptos.json').datos };
}
