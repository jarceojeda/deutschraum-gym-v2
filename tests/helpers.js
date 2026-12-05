// Ayudas comunes de las pruebas del motor (portadas de la v1: ahora módulos ES y contenido en content/).
import * as DG from '../src/engine/index.js';

export { DG };
import { RAIZ, CONTENIDO, indice, leerDoc, datosV1, cargarNucleo } from '../tools/cargar-contenido.js';
export { RAIZ, CONTENIDO, indice, leerDoc, datosV1 };

let _cache = null;
export function dataset() { return _cache || (_cache = cargarNucleo()); }

export function memStorage() { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, _m: m }; }
export function manualClock(t0) { let t = t0 || 1.7e12; return { now: () => t, advance: ms => { t += ms; }, set: v => { t = v; } }; }
export function newEngine(opts) {
  opts = opts || {};
  const { data, concepts } = dataset();
  const clock = opts.clock || manualClock();
  const storage = opts.storage || memStorage();
  const eng = DG.engine.createEngine({ data: opts.data || data, concepts, storage, clock, rng: DG.rng.create(opts.seed == null ? 1234 : opts.seed), config: opts.config, keepIds: opts.keepIds, schedulerConfig: opts.schedulerConfig });
  return { eng, clock, storage };
}
// Respuesta «del alumno» para un ítem (correcta o deliberadamente mala).
export function respond(item, correct) {
  if (item.type === 'minimal-pair') return correct ? { wo: item.wo.answer, wohin: item.wohin.answer } : { wo: 'zzz', wohin: 'zzz' };
  return correct ? item.answer : '¿¿??';
}
