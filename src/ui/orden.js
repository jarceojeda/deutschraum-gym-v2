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
import { resumenSprint, segundos, guardarSprint, leerHistorial, mejorMedia, comparar } from '../piezas/sprint.js';
import { sugerirRapido } from '../piezas/calibrar.js';
import { N_CLASIFICAR, N_MOVER, TAM_SPRINT_ORDEN, CLAVE_HISTORIAL_ORDEN, resumenSprintOrden } from '../orden/sprint.js';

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
  const motores = {}; let ronda = 0, hechas = [], usadas = new Set(), racha = 0, etapa = 0;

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
  app.alMostrar((nombre) => { if (sesion && nombre !== 'orden-clasificar' && nombre !== 'orden-mover' && nombre !== 'orden-sprint') { sesion.finish(); sesion = null; } });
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

  // ---------- Sprint de Orden (T5b): 10 de Clasificar + 10 de Mover inicio, cronometrados y sin reintentos ----------
  async function abrirSprint() {
    modo = 'sprint';
    try { await preparar(); } catch { const e = raiz.querySelector('#orden-estado'); if (e) e.textContent = 'No pude cargar los ejercicios de orden. Conéctate una vez para descargarlos.'; return; }
    sprintListo();
  }
  function sprintListo() {
    mostrar('orden-sprint-listo', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Sprint de Orden')),
        h('section', { class: 'tarjeta' },
          h('p', {}, `${TAM_SPRINT_ORDEN} elecciones: ${N_CLASIFICAR} de «¿2.º o al final?» y luego ${N_MOVER} de «la misma frase con otro inicio». Se mide cuánto demoras en cada una.`),
          h('p', {}, 'Contesta lo más rápido que puedas, pero sin adivinar: la meta es acertar y que te salga solo. Ver la explicación después no cuenta como tiempo.'),
          h('p', { class: 'dato' }, 'Dura pocos minutos. Si sales a la mitad, ese Sprint no se guarda.')),
        h('div', { class: 'barra' }, boton('Empezar el Sprint', empezarSprint, 'primario', { id: 'empezar-sprint-orden' })),
      );
    });
  }
  function empezarSprint() {
    modo = 'sprint'; etapa = 0; hechas = []; racha = 0;
    sesion = motorDe('clasificar').startSession({ modules: ['satzbau'], size: N_CLASIFICAR, mode: 'touch', retries: false });
    if (!sesion.length()) { sesion = null; app.inicio(); return; }
    mostrar('orden-sprint', pintar);
  }
  function abrirTramoMover() {
    sesion = motorDe('mover').startSession({ modules: ['satzbau'], size: N_MOVER, mode: 'touch', retries: false });
    return !!sesion.length();
  }
  async function resumenDelSprint() {
    const r = resumenSprintOrden(hechas[0].log, hechas[1] ? hechas[1].log : [], { fastClasificar: MODOS.clasificar.fastMs, fastMover: MODOS.mover.fastMs });
    const saveError = unirResumenes(hechas).saveError ? true : false; let guardoMal = saveError, previo = [];
    try { previo = await leerHistorial(almacen, CLAVE_HISTORIAL_ORDEN); await guardarSprint(almacen, r, ahora, { clave: CLAVE_HISTORIAL_ORDEN }); } catch { guardoMal = true; }
    const comp = comparar(r, previo), mejor = mejorMedia(previo);
    raiz.replaceChildren(); app.pantalla = 'orden-sprint-resumen'; raiz.dataset.pantalla = 'orden-sprint-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    app.ultimoSprintOrden = r;
    const linea = (e, extra) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.meta.modo === 'mover' ? e.answer : e.prompt), ' — ', h('span', { class: 'es' }, e.meta.modo === 'mover' ? `empezando con «${e.meta.inicio}»` : e.answer), extra ? h('span', { class: 'dato' }, ` (${extra})`) : null);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Sprint de Orden terminado')),
      h('section', { class: 'tarjeta resultado' },
        r.n && r.aciertos / r.n >= 0.9 && r.rapidas / r.n >= 0.5 ? confeti(h) : null,
        anillo(h, r.n ? r.aciertos / r.n : 0, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'gran', id: 'sprint-aciertos' }, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'mensaje' }, mensajeResultado(r.n ? r.aciertos / r.n : null).texto),
        h('dl', { class: 'cifras' },
          h('div', {}, h('dt', {}, 'Tiempo medio'), h('dd', { id: 'sprint-media' }, segundos(r.mediaMs))),
          h('div', {}, h('dt', {}, 'Clasificar'), h('dd', { id: 'sprint-media-clasificar' }, segundos(r.mediaClasificarMs))),
          h('div', {}, h('dt', {}, 'Mover inicio'), h('dd', { id: 'sprint-media-mover' }, segundos(r.mediaMoverMs))),
          h('div', {}, h('dt', {}, 'Racha más larga'), h('dd', { id: 'sprint-racha' }, `${r.racha} seguidas`)),
          h('div', {}, h('dt', {}, 'Correctas rápidas'), h('dd', { id: 'sprint-rapidas' }, `${r.rapidas} de ${r.n}`))),
        h('p', { class: 'dato' }, `«Rápida» = menos de ${segundos(MODOS.clasificar.fastMs)} en Clasificar y menos de ${segundos(MODOS.mover.fastMs)} en Mover inicio.`),
        comp ? h('p', { id: 'sprint-comparacion' }, comp.difMs === 0 ? 'Igual de rápido que tu Sprint de Orden anterior.' : comp.difMs < 0 ? `${segundos(-comp.difMs)} más rápido que tu Sprint de Orden anterior (${segundos(comp.anteriorMs)}).` : `Esta vez demoraste ${segundos(comp.difMs)} más que en tu Sprint de Orden anterior (${segundos(comp.anteriorMs)}). Es normal que varíe.`)
          : h('p', { class: 'dato', id: 'sprint-comparacion' }, 'Es tu primer Sprint de Orden: queda como punto de partida.'),
        mejor != null ? h('p', { class: 'dato' }, `Tu mejor tiempo medio con 90 % o más de aciertos: ${segundos(mejor)}.`) : null,
        r.falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, r.falladas.map((l) => linea(porId.get(l.id))))) : h('p', {}, 'No fallaste ninguna.'),
        r.lentas.length ? h('div', {}, h('h2', {}, 'Correctas que puedes afinar'), h('ul', { class: 'ejemplos' }, r.lentas.slice(0, 5).map((l) => linea(porId.get(l.id), segundos(l.ms))))) : null,
        guardoMal ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Haz una copia de seguridad desde «Mi progreso».') : null),
      h('div', { class: 'barra' }, boton('Otro Sprint', sprintListo, 'primario', { id: 'otro-sprint-orden' }), boton('Mi progreso', () => app.progreso(), 'secundario', { id: 'ver-progreso' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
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
    const mover = m.modo === 'mover', sp = modo === 'sprint', fraccion = sp ? (etapa * total + pos) / TAM_SPRINT_ORDEN : mover ? (ronda + (pos - 1) / total) / RONDAS_MOVER : (pos) / total;
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const orden = mover ? v.options : [OPC_SEGUNDA, OPC_FINAL];   // Clasificar: siempre en el mismo sitio (la mano aprende dónde está cada botón)
    const opciones = h('div', { class: mover ? 'opciones' : 'opciones dos', role: 'group', 'aria-label': mover ? 'Elige la frase correcta' : '¿Dónde va el verbo?' },
      orden.map((o) => boton(o, () => responder(o, it, panel), mover ? 'opcion' : 'opcion grande', { 'data-opcion': o, ...(mover ? { lang: 'de' } : { lang: 'es' }) })));
    const etiqueta = sp ? `Sprint · ${etapa === 0 ? 'Clasificar' : 'Mover inicio'} · ${pos} / ${total}` : mover ? `Frase ${ronda + 1} de ${RONDAS_MOVER} · ${pos} / ${total}` : `${pos} / ${total}`;
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': sp ? 'Salir del Sprint' : 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, sp && racha > 0 ? h('span', { class: 'repaso', id: 'racha' }, ` · racha ${racha}`) : null, v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': sp ? 'Avance del Sprint' : 'Avance de la serie', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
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
    const correcta = elegida === it.answer, m = it.meta, mover = m.modo === 'mover', sp = modo === 'sprint';
    const r = sesion.answer(elegida); esperando = false;
    if (sp) racha = correcta ? racha + 1 : 0;
    const ultima = sesion.done() && (sp ? etapa === 1 : (!mover || ronda === RONDAS_MOVER - 1));
    raiz.querySelector('#barra').replaceChildren(boton(ultima ? 'Ver resultado' : sesion.done() ? (sp ? 'Siguiente parte' : 'Otra frase') : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    const corregida = mover ? bloques(m.correcta) : fraseClasificar(it, true);
    const nota = mover ? `El verbo «${m.correcta.verbo}» va 2.º; lo que cambia es lo que va antes.` : it.answer === OPC_FINAL ? `El verbo «${m.verbo}» va al final.` : `El verbo «${m.verbo}» va en 2.ª posición.`;
    if (correcta) agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), corregida, h('p', {}, nota), sp && r.ms != null ? h('p', { class: 'dato' }, r.ms <= MODOS[mover ? 'mover' : 'clasificar'].fastMs ? 'Rápido.' : `Correcta. La meta es contestar en menos de ${segundos(MODOS[mover ? 'mover' : 'clasificar'].fastMs)}; con práctica baja.`) : null);
    else {
      const decisivo = PASO_DECISIVO[diagnosticar(it, elegida).tipo];
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, textoFeedback(it, elegida, { feedback: datos.feedback, decision: datos.decision }).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        corregida,
        h('div', { class: 'rutina' }, h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, datos.decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled && !sp ? h('p', { class: 'dato' }, 'Esta frase volverá a salir en unos momentos.') : null);
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function cerrarRonda() {
    hechas.push(sesion.finish()); sesion = null; esperando = false;
    if (modo === 'sprint') { if (etapa === 0) { etapa = 1; if (abrirTramoMover()) { pintar(); return; } } app.sprintOrdenListo = resumenDelSprint(); return; }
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
  /** Para «Mi progreso»: historial del Sprint de Orden. */
  const historialSprint = () => leerHistorial(almacen, CLAVE_HISTORIAL_ORDEN);
  /** T5c: sugerencia de «rápido» por modo (sólo lectura; carga el contenido si hace falta). */
  async function calibracion() {
    await preparar();
    return ['clasificar', 'mover'].map((m) => ({ id: 'orden-' + m, nombre: m === 'clasificar' ? 'Orden · Clasificar' : 'Orden · Mover inicio',
      ...sugerirRapido(motorDe(m).state().items, (m === 'clasificar' ? datos.clasificar : datos.mover).map((e) => e.id), { fastMs: MODOS[m].fastMs }) }));
  }
  return { abrir, abrirSprint, calibracion, motorDe, progreso, historialSprint, get listo() { return !!datos; } };
}
