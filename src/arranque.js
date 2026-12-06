// Arranque de la app: junta el contenido, el motor y la interfaz. No toca el navegador por su cuenta:
// recibe la ventana, el almacén síncrono (IndexedDB con memoria delante) y una función `leer(ruta)` que devuelve JSON.
// Así se usa igual en el navegador (fetch) y en las pruebas (fs + jsdom).
import { createEngine, rng } from './engine/index.js';
import { armar } from './consulta/indice.js';

/** Lee del disco o de la red todo lo que la app necesita (ejercicios, reglas, tablas, lecciones). `leer(ruta)` devuelve JSON. */
export async function cargarContenido(leer) {
  const indice = await leer('content/index.json');
  const archivos = indice.archivos.filter((e) => e.kind === 'items');
  const docs = await Promise.all(archivos.map((e) => leer('content/' + e.archivo).then((d) => ({ e, items: d.items }))));
  const ejercicios = docs.filter(({ e }) => e.defecto).flatMap(({ items }) => items);
  const beyond = docs.filter(({ e }) => !e.defecto).flatMap(({ items }) => items);   // «Más allá del B1»: opcional
  const ref = (ruta) => leer('content/' + ruta).then((d) => d.datos);
  const [conceptos, reglas, tablas, verbos, sufijos, lecciones] = await Promise.all([
    ref('conceptos/conceptos.json'), ref('lecciones-v1/reglas.json'), ref('tablas/tablas.json'), ref('verbos-es/verbos-es.json'), ref('sufijos/sufijos.json'), cargarLecciones(leer),
  ]);
  return { ejercicios, beyond, conceptos, reglas, tablas, verbos, sufijos, lecciones };
}

/** Lecciones cortas de consulta, agrupadas según content/consulta/indice.json. */
async function cargarLecciones(leer) {
  const indice = await leer('content/consulta/indice.json');
  const docs = await Promise.all(indice.archivos.map((a) => leer('content/' + a)));
  return armar(indice, docs.flatMap((d) => d.items)).grupos;
}

/** Crea el motor y monta la interfaz. Síncrono: `almacen` es el almacén síncrono (IndexedDB con memoria delante). */
export function montar({ win, raiz, almacen, contenido: C, semilla = null, autoMs }) {
  const D = win.DGUI;
  const prefs = D.util.prefs(almacen);
  const beyondOn = prefs.get('beyond') === true;
  // «Más allá del B1» apagado: se cargan sin ejercicios, pero su progreso NO se poda (keepIds).
  let data = beyondOn ? C.ejercicios.concat(C.beyond) : C.ejercicios;
  const keepIds = beyondOn ? [] : C.beyond.map((i) => i.id);
  const words = D.palabras.load(almacen);              // «Mis palabras»: ítems propios del alumno
  if (words.length) data = data.concat(D.palabras.makeAll(words, data));
  const frases = D.palabras.loadFrases(almacen);       // «Mis frases»: oraciones propias para ordenar
  frases.forEach((f) => { data = data.concat(D.palabras.makeFrase(f)); });
  const opts = { data, concepts: C.conceptos, storage: almacen, keepIds, clock: { now: () => win.Date.now() } };   // un solo reloj para el motor y la interfaz
  if (semilla != null) opts.rng = rng.create(semilla);
  const engine = createEngine(opts);
  const app = D.mount(raiz, {
    win, engine, concepts: C.conceptos, lecciones: C.lecciones, reglas: C.reglas.reglas || {}, biblioteca: C.reglas.biblioteca || [],
    tablas: C.tablas.tablas || {}, sufijos: C.sufijos.sufijos || [], verbos: C.verbos.verbos || {},
    storageOk: true, prefs, beyondOn, words, frases, storage: almacen, keepIds,
    rnd: semilla != null ? rng.create(semilla + 1).next : null, autoMs,
  });
  D.engine = engine; D.app = app;
  D.pwa.init(win);
  return app;
}
