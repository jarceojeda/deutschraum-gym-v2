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

// Moldes (T5): sólo se pide cuando la persona abre un molde.
const ARCHIVOS_MOLDES = ['marcos', 'ejercicios-donde', 'ejercicios-conectores', 'feedback', 'decision', 'leccion'];
export async function cargarMoldes({ cargar, base = 'content/moldes/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const [marcos, donde, conectores, feedback, decision, leccion] = await Promise.all(ARCHIVOS_MOLDES.map((a) => pedir(`${base}${a}.json`)));
  return { marcos: marcos.items, donde: donde.items, conectores: conectores.items, feedback: feedback.items, decision: decision.items, leccion: leccion.items };
}

// Verbos con Dativ (T5a): sólo se pide cuando la persona abre el tema.
const ARCHIVOS_VERBOS = ['ejercicios', 'feedback', 'decision', 'leccion'];
export async function cargarVerbos({ cargar, base = 'content/verbos-dativ/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const [ejercicios, feedback, decision, leccion] = await Promise.all(ARCHIVOS_VERBOS.map((a) => pedir(`${base}${a}.json`)));
  return { ejercicios: ejercicios.items, feedback: feedback.items, decision: decision.items[0], leccion: leccion.items[0] };
}

// Género (T6): sólo se pide cuando la persona abre el tema (el service worker ya lo tiene en caché).
const ARCHIVOS_GENERO = ['ejercicios', 'terminaciones', 'feedback', 'decision', 'leccion'];
export async function cargarGenero({ cargar, base = 'content/genero/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const [ejercicios, terminaciones, feedback, decision, leccion] = await Promise.all(ARCHIVOS_GENERO.map((a) => pedir(`${base}${a}.json`)));
  return { ejercicios: ejercicios.items, terminaciones: terminaciones.items, feedback: feedback.items, decision: decision.items[0], leccion: leccion.items[0] };
}
