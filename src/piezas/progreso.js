// Panel «Mi progreso» (T3): datos reales del motor agrupados por tema. Puro (sin DOM).
// «Dominada» sólo si el motor lo afirma (acierto rápido en ≥ 3 días distintos): la app nunca lo dice sin evidencia (DISEÑO P11).

/** Temas del modo Piezas: todas, y por caso (en las de dos vías, el caso del ejercicio: wo = Dativ, wohin = Akkusativ). */
export function temasPiezas(ejercicios) {
  const por = (caso) => ejercicios.filter((e) => e.meta.caso === caso).map((e) => e.id);
  return [
    { id: 'todas', nombre: 'Todas las piezas', ids: ejercicios.map((e) => e.id) },
    { id: 'Dat', nombre: 'Piezas con Dativ', ejemplos: 'mit dem Bus, zum Arzt…', ids: por('Dat') },
    { id: 'Akk', nombre: 'Piezas con Akkusativ', ejemplos: 'für ihn, ohne den Mantel…', ids: por('Akk') },
  ];
}

/** → [{id, nombre, total, conDatos, mediaMs, rapidos, dominados}] */
export function progresoPorTema(motor, ejercicios) {
  return temasPiezas(ejercicios).map((t) => ({ id: t.id, nombre: t.nombre, ejemplos: t.ejemplos, ...motor.latencia(t.ids) }));
}

/** Las piezas con peor tiempo medio (≥ 2 respuestas para no juzgar por un solo toque). */
export function piezasLentas(motor, ejercicios, max = 5) {
  const items = motor.state().items;
  return ejercicios
    .map((e) => ({ e, lt: items[e.id] && items[e.id].lt }))
    .filter((x) => x.lt && x.lt.n >= 2)
    .sort((a, b) => b.lt.avg - a.lt.avg)
    .slice(0, max)
    .map((x) => ({ id: x.e.id, pieza: x.e.answer, mediaMs: x.lt.avg, n: x.lt.n }));
}
