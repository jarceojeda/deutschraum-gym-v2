// Calibrar «rápido» (T5c), puro y de sólo lectura. Los umbrales (4 s Piezas y Clasificar, 8 s Mover) fueron una elección del modelo:
// aquí se calcula una SUGERENCIA con los tiempos reales guardados. No cambia nada por sí sola: la app sólo la muestra en «Mi progreso».
// Dato disponible: el motor guarda, por pieza, la media móvil de sus tiempos (`lt.avg`, `lt.n` respuestas) y si el último intento fue correcto (`lr`);
// no guarda cada respuesta suelta. Por eso el percentil se calcula sobre esas medias por pieza, ponderadas por su nº de respuestas.
export const MIN_RESPUESTAS = 30, PERCENTIL = 0.25, MIN_MS = 1500, MAX_MS = 15000;

/** → {estado:'sin-datos', respuestas, faltan, actualMs} | {estado:'ok', respuestas, p25Ms, sugeridoMs, actualMs}. `items` = engine.state().items. */
export function sugerirRapido(items, ids, { fastMs }) {
  const muestras = [];
  for (const id of ids) {
    const x = items && items[id];
    if (x && x.lr === 1 && x.lt && x.lt.n > 0) muestras.push({ ms: x.lt.avg, n: x.lt.n });
  }
  const respuestas = muestras.reduce((s, m) => s + m.n, 0);
  if (respuestas < MIN_RESPUESTAS) return { estado: 'sin-datos', respuestas, faltan: MIN_RESPUESTAS - respuestas, actualMs: fastMs };
  muestras.sort((a, b) => a.ms - b.ms);
  const meta = PERCENTIL * respuestas; let acum = 0, p = muestras[muestras.length - 1].ms;
  for (const m of muestras) { acum += m.n; if (acum >= meta) { p = m.ms; break; } }
  const sugeridoMs = Math.min(MAX_MS, Math.max(MIN_MS, Math.round(p / 500) * 500));
  return { estado: 'ok', respuestas, p25Ms: p, sugeridoMs, actualMs: fastMs };
}
