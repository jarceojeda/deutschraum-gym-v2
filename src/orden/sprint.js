// Sprint de Orden (T5b), puro: 20 elecciones cronometradas = 10 de Clasificar + 10 de Mover inicio, con historial propio.
import { resumenSprint, rachaMaxima } from '../piezas/sprint.js';

export const N_CLASIFICAR = 10, N_MOVER = 10, TAM_SPRINT_ORDEN = N_CLASIFICAR + N_MOVER;
export const CLAVE_HISTORIAL_ORDEN = 'sprint-orden:historial';

/** Une los dos tramos. «Rápida» se mide contra el umbral de CADA modo (Mover exige leer tres frases); la media y la racha son del Sprint entero. */
export function resumenSprintOrden(logClasificar, logMover, { fastClasificar, fastMover }) {
  const c = resumenSprint(logClasificar, { fastMs: fastClasificar }), m = resumenSprint(logMover, { fastMs: fastMover });
  const todo = resumenSprint([...logClasificar, ...logMover], { fastMs: 0 });
  return {
    n: todo.n, aciertos: todo.aciertos, conTiempo: todo.conTiempo, mediaMs: todo.mediaMs, racha: rachaMaxima([...logClasificar, ...logMover]),
    rapidas: c.rapidas + m.rapidas, lentas: [...c.lentas.map((l) => ({ ...l, umbral: fastClasificar })), ...m.lentas.map((l) => ({ ...l, umbral: fastMover }))].sort((a, b) => b.ms - a.ms),
    falladas: [...c.falladas, ...m.falladas], mediaClasificarMs: c.mediaMs, mediaMoverMs: m.mediaMs,
  };
}
