// Modo Sprint (T3): 20 elecciones cronometradas. Funciones puras (sin DOM) + historial en IndexedDB.
export const TAM_SPRINT = 20;
const CLAVE_HISTORIAL = 'sprint:historial';
const MAX_HISTORIAL = 30;
const UMBRAL_BUENO = 0.9; // «mejor tiempo» sólo cuenta si acertaste ≥ 90 %: ser rápido tirando al azar no es automatizar

/** Racha = la secuencia más larga de aciertos seguidos. */
export function rachaMaxima(log) {
  let mejor = 0, act = 0;
  for (const l of log) { act = l.correct ? act + 1 : 0; if (act > mejor) mejor = act; }
  return mejor;
}

/** Resume un Sprint a partir del `log` del motor ({id, correct, ms}). `fastMs` viene de motor.cfg.fastMs. */
export function resumenSprint(log, { fastMs }) {
  const conT = log.filter((l) => l.ms != null);
  const suma = conT.reduce((a, l) => a + l.ms, 0);
  return {
    n: log.length,
    aciertos: log.filter((l) => l.correct).length,
    conTiempo: conT.length,
    mediaMs: conT.length ? Math.round(suma / conT.length) : null,
    racha: rachaMaxima(log),
    rapidas: log.filter((l) => l.correct && l.ms != null && l.ms <= fastMs).length,
    lentas: log.filter((l) => l.correct && l.ms != null && l.ms > fastMs).sort((a, b) => b.ms - a.ms),
    falladas: log.filter((l) => !l.correct),
  };
}

/** 2340 → «2,3 s» (coma decimal, como se escribe en Chile). */
export function segundos(ms) {
  if (ms == null) return '—';
  return (Math.round(ms / 100) / 10).toFixed(1).replace('.', ',') + ' s';
}

export async function leerHistorial(almacen, clave = CLAVE_HISTORIAL) {
  try {
    const h = await almacen.get(clave);
    return Array.isArray(h) ? h.filter((x) => x && typeof x === 'object') : [];
  } catch { return []; }
}

/** Añade este Sprint al historial (últimos 30). Devuelve el historial nuevo. */
export async function guardarSprint(almacen, r, ahora = () => Date.now(), { clave = CLAVE_HISTORIAL } = {}) {
  const h = await leerHistorial(almacen, clave);
  const extra = {}; for (const k of ['mediaClasificarMs', 'mediaMoverMs']) if (r[k] !== undefined) extra[k] = r[k];   // T5b: medias por modo
  h.push({ t: ahora(), n: r.n, aciertos: r.aciertos, mediaMs: r.mediaMs, racha: r.racha, rapidas: r.rapidas, ...extra });
  const recorte = h.slice(-MAX_HISTORIAL);
  await almacen.set(clave, recorte);
  return recorte;
}

/** Mejor tiempo medio entre los Sprints con ≥ 90 % de aciertos, o null. */
export function mejorMedia(historial) {
  const buenos = historial.filter((x) => x.mediaMs != null && x.n && x.aciertos / x.n >= UMBRAL_BUENO);
  return buenos.length ? Math.min(...buenos.map((x) => x.mediaMs)) : null;
}

/** Compara con el Sprint anterior (el historial NO incluye aún el actual). null si no hay anterior. */
export function comparar(actual, historialPrevio) {
  const ant = historialPrevio[historialPrevio.length - 1];
  if (!ant || ant.mediaMs == null || actual.mediaMs == null) return null;
  return { anteriorMs: ant.mediaMs, difMs: actual.mediaMs - ant.mediaMs };
}
