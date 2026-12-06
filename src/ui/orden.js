// Orden de la oración (T4): modos «Clasificar» (¿verbo 2.º o al final?) y «Mover inicio» (la misma frase con otros inicios).
// Comparte el motor, los tokens visuales y la medición de tiempo con Piezas; cada modo tiene su propio progreso (dg.orden-clasificar / dg.orden-mover).
// Pantallas: orden-leccion (la 1.ª vez, reabrible) → orden-clasificar | orden-mover → orden-resumen.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../orden/diagnostico.js';
import { OPC_SEGUNDA, OPC_FINAL, fichas } from '../orden/generar.js';
import { conAleman, agregar } from './dom.js';
import { anillo, confeti } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';
import { resumenSprint, segundos } from '../piezas/sprint.js';

export const TAM_CLASIFICAR = 10, RONDAS_MOVER = 3;
const CLAVE_LECCION = 'orden:leccion-vista';
const MODOS = {
  clasificar: { clave: 'dg.orden-clasificar', pantalla: 'orden-clasificar', fastMs: 4000 },
  mover: { clave: 'dg.orden-mover', pantalla: 'orden-mover', fastMs: 8000 },   // hay que leer 3 frases: más tiempo para «rápido»
};
const quitaPunto = (t) => t.replace(/[.,;:!?]+$/, '');

/** Suma los resúmenes de varias rondas (cada ronda es una sesión del motor). */
export function unirResumenes(lista) {
  return lista.reduce((a, s) => ({
    answered: a.answered + s.answered, correct: a.correct + s.correct, failed: a.failed.concat(s.failed), log: a.log.concat(s.log),
    newUnits: a.newUnits + (s.newUnits || 0), saveError: a.saveError || s.saveError,
  }), { answered: 0, correct: 0, failed: [], log: [], newUnits: 0, saveError: undefined });
}

export function crearOrden(app) {
  const { h, raiz, doc, boton, mostrar, almacen, ahora } = app;
  let datos = null, porId = null, storage = null, sesion = null, modo = 'clasificar', esperando = false, leccionVista = false;
  const motores = {}; let ronda = 0, hechas = [], usadas = new Set(), racha = 0;

  async function preparar() {
    if (datos) return;
    const d = await app.cargarOrden();
    storage = await crearAlmacenMotor(almacen); leccionVista = !!(await almacen.get(CLAVE_LECCION));
    porId = new Map([...d.clasificar, ...d.mover].map((e) => [e.id, e])); datos = d;
  }
  const motorDe = (m) => motores[m] || (motores[m] = createEngine({
    data: m === 'clasificar' ? datos.clasificar : datos.mover, storage, key: MODOS[m].clave, clock: { now: ahora }, config: { fastMs: MODOS[m].fastMs },
    rng: app.semilla == null ? Rng.create() : Rng.create(app.semilla),
  }));

  // El menú vive en el inicio: aquí sólo se avisa si no se pudo cargar.
  async function abrir(m, { soloLeccion = false } = {}) {
    modo = m;
    try { await preparar(); } catch { const e = raiz.querySelector('#orden-estado'); if (e) e.textContent = 'No pude cargar los ejercicios de orden. Conéctate una vez para descargarlos.'; return; }
    if (soloLeccion || !leccionVista) leccion({ primera: !soloLeccion }); else empezar();
  }
  const empezar = () => (modo === 'clasificar' ? empezarClasificar() : empezarMover());
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };
  app.alMostrar((nombre) => { if (sesion && nombre !== 'orden-clasificar' && nombre !== 'orden-mover') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  // ---------- lección (≤ 30 s) ----------
  function leccion({ primera }) {
    const L = datos.leccion;
    mostrar('orden-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'El verbo tiene su lugar')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))),
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          leccionVista = true; almacen.set(CLAVE_LECCION, true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          empezar();
        }, 'primario', { id: 'a-practicar-orden' })),
      );
    });
  }

  // ---------- frases marcadas: la palabra clave y el verbo, con color + subrayado + texto (nunca sólo color) ----------
  function fraseClasificar(it, revelar) {
    const m = it.meta, pos = it.answer === OPC_SEGUNDA ? '2.º' : 'final';
    return h('p', { class: 'frase', lang: 'de' }, fichas(it.prompt).flatMap((t, i) => {
      const nodo = revelar && i === m.verboIdx ? h('mark', { class: 'verbo' }, t, h('span', { class: 'pos' }, ` verbo ${pos}`)) : i === m.claveIdx ? h('mark', { class: 'clave' }, t) : t;
      return [nodo, ' '];
    }));
  }
  /** «[1.º Mit dem Bus] [verbo 2.º fahre] ich morgen.» */
  function bloques(p) {
    return h('p', { class: 'frase bloques', lang: 'de' }, h('span', { class: 'blq' }, p.primero, h('span', { class: 'pos' }, ' 1.º')), ' ', h('mark', { class: 'verbo' }, p.verbo, h('span', { class: 'pos' }, ' verbo 2.º')), ' ', p.resto);
  }

  // ---------- Clasificar ----------
  function empezarClasificar() {
    modo = 'clasificar'; ronda = 0; hechas = [];
    sesion = motorDe('clasificar').startSession({ modules: ['satzbau'], size: TAM_CLASIFICAR, mode: 'touch' });
    if (!sesion.length()) { app.inicio(); return; }
    mostrar('orden-clasificar', pintar);
  }

  // ---------- Mover inicio: cada «ronda» es UNA frase con todos sus inicios (3 rondas por serie) ----------
  function empezarMover() {
    modo = 'mover'; ronda = 0; hechas = []; usadas = new Set(); racha = 0;
    if (!abrirRonda()) { app.inicio(); return; }
    mostrar('orden-mover', pintar);
  }
  function abrirRonda() {
    const mot = motorDe('mover'); let id = null;
    for (let i = 0; i < 10 && !id; i++) {   // el planificador del motor elige la frase (errores y repasos primero); abrir una sesión no escribe nada
      const t = mot.startSession({ modules: ['satzbau'], size: 1, mode: 'touch' }), e = t.currentEntry();
      if (!e) break;
      const o = porId.get(e.id).meta.orden; if (!usadas.has(o)) id = o;
    }
    if (!id) { const o = datos.mover.find((e) => !usadas.has(e.meta.orden)); id = o ? o.meta.orden : null; }
    if (!id) return false;
    usadas.add(id);
    const ids = datos.mover.filter((e) => e.meta.orden === id).map((e) => e.id);
    sesion = mot.startSession({ kind: 'ids', ids, size: ids.length, mode: 'touch', retries: false });
    return !!sesion.length();
  }

  function pintar() {
    if (!sesion) return;   // doble toque mientras se cambia de ronda
    if (sesion.done()) { cerrarRonda(); return; }
    const v = sesion.view(), it = porId.get(v.id), m = it.meta, total = sesion.length(), pos = sesion.position() + 1;
    esperando = true; raiz.replaceChildren();
    const mover = modo === 'mover', fraccion = mover ? (ronda + (pos - 1) / total) / RONDAS_MOVER : (pos) / total;
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const orden = mover ? v.options : [OPC_SEGUNDA, OPC_FINAL];   // Clasificar: siempre en el mismo sitio (la mano aprende dónde está cada botón)
    const opciones = h('div', { class: mover ? 'opciones' : 'opciones dos', role: 'group', 'aria-label': mover ? 'Elige la frase correcta' : '¿Dónde va el verbo?' },
      orden.map((o) => boton(o, () => responder(o, it, panel), mover ? 'opcion' : 'opcion grande', { 'data-opcion': o, ...(mover ? { lang: 'de' } : { lang: 'es' }) })));
    const etiqueta = mover ? `Frase ${ronda + 1} de ${RONDAS_MOVER} · ${pos} / ${total}` : `${pos} / ${total}`;
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance de la serie', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          mover ? [h('p', { class: 'dato rotulo' }, 'La frase'), bloques(m.ancla)] : fraseClasificar(it, false),
          h('p', { class: 'traduccion', lang: 'es' }, v.translation),
          mover ? h('p', { class: 'orden-pide' }, 'Ahora empieza con: ', h('span', { class: 'inicio', lang: 'de' }, m.inicio))
            : h('p', { class: 'pista', lang: 'es' }, m.clave ? `Mira la palabra marcada («${m.clave}»). ¿Dónde va el verbo conjugado?` : '¿Dónde va el verbo conjugado?')),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }

  function responder(elegida, it, panel) {
    const correcta = elegida === it.answer, m = it.meta, mover = modo === 'mover';
    const r = sesion.answer(elegida); esperando = false;
    const ultima = sesion.done() && (!mover || ronda === RONDAS_MOVER - 1);
    raiz.querySelector('#barra').replaceChildren(boton(ultima ? 'Ver resultado' : sesion.done() ? 'Otra frase' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    const corregida = mover ? bloques(m.correcta) : fraseClasificar(it, true);
    const nota = mover ? `El verbo «${m.correcta.verbo}» va 2.º; lo que cambia es lo que va antes.` : it.answer === OPC_FINAL ? `El verbo «${m.verbo}» va al final.` : `El verbo «${m.verbo}» va en 2.ª posición.`;
    if (correcta) agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), corregida, h('p', {}, nota));
    else {
      const decisivo = PASO_DECISIVO[diagnosticar(it, elegida).tipo];
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, textoFeedback(it, elegida, { feedback: datos.feedback, decision: datos.decision }).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        corregida,
        h('div', { class: 'rutina' }, h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, datos.decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled ? h('p', { class: 'dato' }, 'Esta frase volverá a salir en unos momentos.') : null);
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function cerrarRonda() {
    hechas.push(sesion.finish()); sesion = null; esperando = false;
    if (modo === 'mover' && ronda < RONDAS_MOVER - 1) { ronda++; if (abrirRonda()) { pintar(); return; } }
    resumen();
  }

  // ---------- resumen ----------
  function resumen() {
    const sm = unirResumenes(hechas), r = resumenSprint(sm.log, { fastMs: MODOS[modo].fastMs });
    const p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'orden-resumen'; raiz.dataset.pantalla = 'orden-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    const linea = (e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.modo === 'mover' || e.meta.modo === 'mover' ? e.answer : e.prompt), ' — ', h('span', { class: 'es' }, e.meta.modo === 'mover' ? `empezando con «${e.meta.inicio}»` : e.answer));
    app.ultimoOrden = { modo, ...sm, mediaMs: r.mediaMs };
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Serie terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= MODOS[modo].fastMs ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        r.mediaMs != null ? h('p', { class: 'dato', id: 'orden-media' }, `Tiempo medio: ${segundos(r.mediaMs)}`) : null,
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map(linea))) : h('p', {}, 'Ninguna fallada en esta serie.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      h('div', { class: 'barra' }, boton('Otra serie', empezar, 'primario', { id: 'otra' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  /** Para «Mi progreso»: tiempos y dominio de cada modo de Orden (carga el contenido si hace falta; falla si nunca se descargó y no hay red). */
  async function progreso() {
    await preparar();
    return ['clasificar', 'mover'].map((m) => {
      const lista = m === 'clasificar' ? datos.clasificar : datos.mover;
      return { id: m, nombre: m === 'clasificar' ? 'Clasificar' : 'Mover inicio', fastMs: MODOS[m].fastMs, ...motorDe(m).latencia(lista.map((e) => e.id)) };
    });
  }
  return { abrir, motorDe, progreso, get listo() { return !!datos; } };
}
