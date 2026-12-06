// Qué se dice en Hablar (T8): las MISMAS frases de Piezas, Moldes y Pasado (sin duplicar contenido), con el hueco ya lleno.
import { rng as Rng } from '../engine/index.js';

export const TAM_SERIE = 8;
export const NIVELES = ['solo', 'esfuerzo', 'no'];
export const ORIGENES = ['piezas', 'moldes', 'pasado'];
const CLASES_PASADO = new Set(['pieza', 'siete', 'gerundio']);   // las frases completas de Pasado; auxiliar y participio sueltos se practican en Pasado

/** La frase completa, lista para decirla (NFC). */
export const frase = (it) => it.prompt.replace('___', it.answer).normalize('NFC');

/** Los ejercicios de cada entrada. `d` = { piezas: [...], moldes: { donde, conectores }, pasado: { ejercicios, moldes } }. */
export function itemsHablar(origen, d) {
  if (origen === 'piezas') return d.piezas.slice();
  if (origen === 'moldes') return [...d.moldes.donde, ...d.moldes.conectores];
  if (origen === 'pasado') return [...d.pasado.moldes, ...d.pasado.ejercicios.filter((e) => CLASES_PASADO.has(e.meta && e.meta.clase))];
  throw new Error(`origen desconocido: ${origen}`);
}

/** La respuesta que se le da al motor: «solo» y «con esfuerzo» cuentan como acierto; «no me salió» como fallo (una opción equivocada). */
export function respuestaMotor(it, nivel) {
  if (!NIVELES.includes(nivel)) throw new Error(`nivel desconocido: ${nivel}`);
  if (nivel !== 'no') return it.answer;
  const ok = new Set([it.answer, ...(it.accept || [])]);
  const mala = it.options.find((o) => !ok.has(o)); if (mala === undefined) throw new Error(`${it.id}: sin opción equivocada`);
  return mala;
}

/** Serie del modo «en silencio» (sin motor): primero lo que no te salió, luego lo que nunca dijiste, al final lo que ya te salió solo. Misma semilla, mismo resultado. */
export function elegirSilencio(items, registro, semilla, tam = TAM_SERIE) {
  const r = Rng.create(semilla == null ? Date.now() : semilla), reg = registro || {};
  const grupo = (it) => { const x = reg[it.id]; if (!x) return 1; if (x.no > 0 && x.no >= (x.veces || x.solo.length)) return 0; return x.solo.length ? 3 : 2; };
  const filas = items.map((it) => ({ it, g: grupo(it), azar: r.next() }));
  return filas.sort((a, b) => a.g - b.g || a.azar - b.azar).slice(0, tam).map((f) => f.it);
}
