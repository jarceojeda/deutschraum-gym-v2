// Carga por tema, bajo demanda: la app sólo pide los archivos del tema que va a usar (el service worker ya los tiene en caché).
import { generar } from '../pasado/generar.js';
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
const ARCHIVOS_PASADO_MOLDES = ['marcos', 'moldes', 'feedback', 'decision', 'leccion'];
export async function cargarMoldes({ cargar, base = 'content/moldes/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const basePasado = base.replace(/moldes\/$/, 'pasado/');   // T7: los moldes de pasado viven en content/pasado/ (marcos, moldes y sus textos)
  const [marcos, donde, conectores, feedback, decision, leccion, pMarcos, pMoldes, pFeedback, pDecision, pLeccion] = await Promise.all([
    ...ARCHIVOS_MOLDES.map((a) => pedir(`${base}${a}.json`)), ...ARCHIVOS_PASADO_MOLDES.map((a) => pedir(`${basePasado}${a}.json`))]);
  return {
    marcos: [...marcos.items, ...pMarcos.items], donde: donde.items, conectores: conectores.items, pasado: pMoldes.items,
    feedback: [...feedback.items, ...pFeedback.items], decision: [...decision.items, ...pDecision.items], leccion: [...leccion.items, ...pLeccion.items],
  };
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

// Pasado (T7): sólo se pide cuando la persona abre el tema (el service worker ya lo tiene en caché).
const ARCHIVOS_PASADO = ['datos', 'feedback', 'decision', 'leccion'];
export async function cargarPasado({ cargar, base = 'content/pasado/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const [datos, feedback, decision, leccion] = await Promise.all(ARCHIVOS_PASADO.map((a) => pedir(`${base}${a}.json`)));
  // ejercicios y conjugar no se descargan: se generan aquí desde los datos compactos (mismo generador que escribe content/pasado/)
  const { ejercicios, conjugar } = generar({ ...datos.datos, VERBOS: datos.datos.VERBOS.map((v) => ({ ...v })) });
  return { ejercicios, conjugar, feedback: feedback.items, decision: decision.items, leccion: leccion.items };
}

// Hablar (T8): sólo la minilección; las frases son las de Piezas, Moldes y Pasado (no se duplican).
export async function cargarHablar({ cargar, base = 'content/hablar/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const leccion = await pedir(`${base}leccion.json`);
  return { leccion: leccion.items };
}

// Caso (T8b): sólo la minilección de las listas cerradas; las piezas son las de Piezas (no se duplican).
export async function cargarCaso({ cargar, base = 'content/caso/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const leccion = await pedir(`${base}leccion.json`);
  return { leccion: leccion.items };
}

// Caso y adjetivos (T9): ejercicios, feedback, rutinas y lecciones de content/declinacion/ (≈ 160 ejercicios: viajan tal cual).
export async function cargarDeclinacion({ cargar, base = 'content/declinacion/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const [ejercicios, feedback, decision, leccion] = await Promise.all(['ejercicios', 'feedback', 'decision', 'leccion'].map((a) => pedir(`${base}${a}.json`)));
  return { ejercicios: ejercicios.items, feedback: feedback.items, decision: decision.items, leccion: leccion.items };
}

// Consulta (T10 · F4): el índice y TODAS las lecciones; sólo se pide cuando la persona abre «Consulta» (el service worker ya las tiene).
export async function cargarConsulta({ cargar, base = 'content/' } = {}) {
  const pedir = cargar || (async (ruta) => { const r = await fetch(new URL(ruta, document.baseURI)); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return r.json(); });
  const indice = await pedir(`${base}consulta/indice.json`);
  const docs = await Promise.all(indice.archivos.map((a) => pedir(`${base}${a}`)));
  return { indice, lecciones: docs.flatMap((d) => d.items) };
}
