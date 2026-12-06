// Mazo personal (T6 · DISEÑO P9): lo que fallas (sustantivos y piezas) forma un mazo propio, con repaso espaciado y una frase o imagen tuya por tarjeta.
// DECISIÓN: se REUTILIZA el motor (clave `dg.mazo`): repaso espaciado por tarjeta, tiempos y «dominada» sólo con evidencia, sin reescribirlos.
// Aparte, en el mismo IndexedDB (así entra solo en la copia de seguridad), van: las tarjetas (`mazo:items`), tus frases (`mazo:notas`) y su origen (`mazo:origen`).
// Sólo IndexedDB (nada del almacenamiento web simple). No toca src/engine/.
import { createEngine, rng as Rng, srs as SRS } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';

export const CLAVE_MOTOR = 'dg.mazo';
export const CLAVES = { items: 'mazo:items', notas: 'mazo:notas', origen: 'mazo:origen' };
export const TAM_REPASO = 10, MAX_NOTA = 280;
export const TEMAS = { piezas: 'Piezas', genero: 'Género', verbos: 'Verbos: Dativ o Akkusativ', declinacion: 'Caso y adjetivos', moldes: 'Moldes', pasado: 'Pasado', hablar: 'Hablar' };

/** Ids que tocan repasar ahora, en este orden: lo aprendiendo que ya venció, lo más atrasado y, al final, lo nuevo. Lo que aún no toca no entra. */
export function seleccionarRepaso(ids, unidades, ahora, tam = Infinity) {
  const filas = [];
  ids.forEach((id, i) => {
    const u = unidades[id], c = SRS.classify(u, ahora);
    if (c === 'new') filas.push({ id, g: 2, o: 0, i });
    else if (c === 'due') filas.push(u.s === 'l' || u.s === 'x' ? { id, g: 0, o: 0, i } : { id, g: 1, o: -SRS.overdueRatio(u, ahora), i });
  });
  return filas.sort((a, b) => a.g - b.g || a.o - b.o || a.i - b.i).slice(0, tam).map((f) => f.id);
}

const esTarjeta = (it) => it && typeof it === 'object' && typeof it.id === 'string' && it.id && it.type === 'cloze' && typeof it.prompt === 'string' && it.prompt.includes('___') && Array.isArray(it.options) && it.options.length >= 2 && it.options.includes(it.answer);

export async function crearMazo({ almacen, ahora = () => Date.now(), semilla } = {}) {
  const storage = await crearAlmacenMotor(almacen);
  let items = (await almacen.get(CLAVES.items)) || [], notas = (await almacen.get(CLAVES.notas)) || {}, origen = (await almacen.get(CLAVES.origen)) || {};
  let eng = null, cola = Promise.resolve();
  const encolar = (fn) => { const p = cola.then(fn); cola = p.catch(() => {}); return p; };
  const guardar = (...claves) => encolar(async () => { const v = { items, notas, origen }; for (const k of claves) await almacen.set(CLAVES[k], v[k]); });
  const porId = (id) => items.find((x) => x.id === id) || null;

  function motor() {
    if (!items.length) return null;
    return eng || (eng = createEngine({ data: items, storage, key: CLAVE_MOTOR, clock: { now: ahora }, rng: semilla == null ? Rng.create() : Rng.create(semilla) }));
  }
  const tarjeta = (id) => { const item = porId(id); return item ? { item, origen: origen[id] || null, nota: notas[id] || '' } : null; };
  const nota = (id) => notas[id] || '';
  const modulos = () => [...new Set(items.map((x) => x.module))];
  function paraRepasar(tam = Infinity) { const m = motor(); return m ? seleccionarRepaso(items.map((x) => x.id), m.state().units, ahora(), tam) : []; }

  async function agregar(item, tema) {
    if (!esTarjeta(item)) throw new Error('no es una tarjeta de elegir: necesita id, opciones y respuesta');
    if (!TEMAS[tema]) throw new Error(`tema de mazo desconocido: ${tema}`);
    const t = ahora(), o = origen[item.id];
    origen[item.id] = { tema: o ? o.tema : tema, fallos: (o ? o.fallos : 0) + 1, primera: o ? o.primera : t, ultima: t };
    const nuevo = !porId(item.id);
    if (nuevo) {
      const copia = JSON.parse(JSON.stringify(item)); delete copia.lemma;   // sin `lemma` el motor repasa CADA tarjeta por separado (su unidad de repaso es su id)
      items = [...items, copia]; eng = null;
    }   // el motor se rearma con las tarjetas nuevas (su progreso vive en storage)
    await guardar(...(nuevo ? ['items', 'origen'] : ['origen']));
    return { nuevo };
  }

  async function guardarNota(id, texto) {
    if (!porId(id)) throw new Error(`no hay una tarjeta «${id}» en el mazo`);
    const limpio = String(texto == null ? '' : texto).normalize('NFC').trim().slice(0, MAX_NOTA).trim();
    if (limpio) notas = { ...notas, [id]: limpio }; else { notas = { ...notas }; delete notas[id]; }
    await guardar('notas');
  }

  async function quitar(id) {
    if (!porId(id)) return;
    const m = motor(); m.removeItems([id]);      // borra también su progreso y su cola de errores
    items = items.filter((x) => x.id !== id); eng = null;
    notas = { ...notas }; delete notas[id]; origen = { ...origen }; delete origen[id];
    await guardar('items', 'notas', 'origen');
  }

  function resumen() {
    const m = motor();
    if (!m) return { total: 0, paraRepasar: 0, dominadas: 0, conDatos: 0, rapidas: 0, mediaMs: null };
    const l = m.latencia(items.map((x) => x.id));
    return { total: l.total, paraRepasar: paraRepasar().length, dominadas: l.dominados, conDatos: l.conDatos, rapidas: l.rapidos, mediaMs: l.mediaMs };
  }

  return { motor, tarjeta, tarjetas: () => items.map((x) => tarjeta(x.id)), nota, modulos, paraRepasar, agregar, guardarNota, quitar, resumen, async vaciar() { await cola; await storage.vaciar(); }, get fastMs() { return 4000; } };
}
