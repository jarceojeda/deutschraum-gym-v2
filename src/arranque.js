// Arranque de la app: junta el contenido, el motor y la interfaz. No toca el navegador por su cuenta:
// recibe la ventana, el almacén síncrono (IndexedDB con memoria delante) y una función `leer(ruta)` que devuelve JSON.
// Así se usa igual en el navegador (fetch) y en las pruebas (fs + jsdom).
import { createEngine, rng } from './engine/index.js';
import { armar } from './consulta/indice.js';

const ref = (doc) => doc.datos;

/** Lee index.json y junta los ítems de los temas «por defecto». «Más allá del B1» es opcional y se apaga con `beyondOn`. */
async function cargarItems(leer, beyondOn) {
  const indice = await leer('content/index.json');
  const archivos = indice.archivos.filter((e) => e.kind === 'items');
  const docs = await Promise.all(archivos.map((e) => leer('content/' + e.archivo).then((d) => ({ e, items: d.items }))));
  let data = []; let beyond = [];
  for (const { e, items } of docs) {
    if (e.defecto) data = data.concat(items); else beyond = beyond.concat(items);
  }
  // Apagado: se cargan sin ejercicios, pero su progreso NO se poda (keepIds).
  return beyondOn ? { data: data.concat(beyond), keepIds: [] } : { data, keepIds: beyond.map((i) => i.id) };
}

/** Lecciones cortas de consulta, agrupadas según content/consulta/indice.json. */
async function cargarLecciones(leer) {
  const indice = await leer('content/consulta/indice.json');
  const docs = await Promise.all(indice.archivos.map((a) => leer('content/' + a)));
  return armar(indice, docs.flatMap((d) => d.items)).grupos;
}

export async function arrancar({ win, raiz, almacen, leer, semilla = null }) {
  const D = win.DGUI;
  const prefs = D.util.prefs(almacen);
  const beyondOn = prefs.get('beyond') === true;
  const [{ data: base, keepIds }, grupos, conceptos, lecciones, tablas, verbos, sufijos] = await Promise.all([
    cargarItems(leer, beyondOn),
    cargarLecciones(leer),
    leer('content/conceptos/conceptos.json').then(ref),
    leer('content/lecciones-v1/reglas.json').then(ref),
    leer('content/tablas/tablas.json').then(ref),
    leer('content/verbos-es/verbos-es.json').then(ref),
    leer('content/sufijos/sufijos.json').then(ref),
  ]);
  let data = base;
  const words = D.palabras.load(almacen);              // «Mis palabras»: ítems propios del alumno
  if (words.length) data = data.concat(D.palabras.makeAll(words, data));
  const frases = D.palabras.loadFrases(almacen);       // «Mis frases»: oraciones propias para ordenar
  frases.forEach((f) => { data = data.concat(D.palabras.makeFrase(f)); });
  const opts = { data, concepts: conceptos, storage: almacen, keepIds };
  if (semilla != null) opts.rng = rng.create(semilla);
  const engine = createEngine(opts);
  const app = D.mount(raiz, {
    win, engine, concepts: conceptos, lecciones: grupos, reglas: lecciones.reglas || {}, biblioteca: lecciones.biblioteca || [],
    tablas: tablas.tablas || {}, sufijos: sufijos.sufijos || [], verbos: verbos.verbos || {},
    storageOk: true, prefs, beyondOn, words, frases, storage: almacen, keepIds,
    rnd: semilla != null ? rng.create(semilla + 1).next : null,
  });
  D.engine = engine; D.app = app;
  return app;
}
