// Carga por tema, bajo demanda: la app sólo pide los archivos del tema que va a usar (el service worker ya los tiene en caché).
const ARCHIVOS = ['ejercicios', 'feedback', 'decision', 'leccion', 'usos'];

export async function cargarPreposiciones({ cargar, base = 'content/preposiciones/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const docs = await Promise.all(ARCHIVOS.map((a) => pedir(`${base}${a}.json`)));
  const [ejercicios, feedback, decision, leccion, usos] = docs;
  return { ejercicios: ejercicios.items, feedback: feedback.items, decision: decision.items[0], leccion: leccion.items[0], usos: usos.datos };
}

// Orden de la oración (T4): sólo se pide cuando la persona abre Clasificar o Mover inicio.
const ARCHIVOS_ORDEN = ['ejercicios-clasificar', 'ejercicios-mover', 'feedback', 'decision', 'leccion'];
export async function cargarOrden({ cargar, base = 'content/orden/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const [clasificar, mover, feedback, decision, leccion] = await Promise.all(ARCHIVOS_ORDEN.map((a) => pedir(`${base}${a}.json`)));
  return { clasificar: clasificar.items, mover: mover.items, feedback: feedback.items, decision: decision.items[0], leccion: leccion.items[0] };
}
