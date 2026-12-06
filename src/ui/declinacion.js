// Modo «Caso y adjetivos» (T9): el artículo (der, den, dem…) y la terminación del adjetivo como AUTOMATISMO, no como tabla.
// Usos: artículos · adjetivos (series de 10: primero un solo bloque, luego mezclado) · mezcla de 12 · Sprint de 20 (cronometrado, sin reintentos).
// Pantallas: declinacion-leccion (la 1.ª vez de cada uso, reabrible) → declinacion-practica → declinacion-resumen; declinacion-sprint-listo → declinacion-sprint-resumen.
// Un solo motor (`dg.declinacion`): «rápido» = ≤ 5 s para artículos y adjetivos (el adjetivo pide tres decisiones; ver docs/ESTADO.md).
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, pasoDecisivo } from '../declinacion/diagnostico.js';
import { elegirSerie, elegirSprint, NOMBRE_BLOQUE, TAM_SERIE, TAM_MEZCLA, TAM_SPRINT } from '../declinacion/ruta.js';
import { conAleman, agregar } from './dom.js';
import { anillo, confeti, chipCaso } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';
import { resumenSprint, segundos, guardarSprint, leerHistorial, mejorMedia, comparar } from '../piezas/sprint.js';

export const FAST_MS = 5000;
export const CLAVE_HISTORIAL_DECL = 'sprint-declinacion:historial';
const CLAVE = 'dg.declinacion', CLAVE_LECCION = (id) => `declinacion:leccion-vista:${id}`;
const LECCION = { articulo: 'lec-decl-articulo', adjetivo: 'lec-decl-adjetivo' };
const RUTINA = { articulo: 'dec-decl-articulo', adjetivo: 'dec-decl-adjetivo' };
const TITULO = { articulo: 'Artículos: der, den, dem', adjetivo: 'Adjetivos: -e, -en, -er', mezcla: 'Mezcla: artículo y adjetivo', sprint: 'Sprint de Caso y adjetivos' };
const ROTULO_USO = { articulo: '¿Qué función tiene? → ¿qué género? → forma', adjetivo: '¿Qué hay antes? → ¿caso y género? → terminación' };

export function crearDeclinacion(app) {
  const { h, raiz, doc, boton, mostrar, almacen, ahora } = app;
  let datos = null, porId = null, storage = null, motor = null, sesion = null, modo = 'articulo', serie = null, vistas = {}, esperando = false, racha = 0;

  async function preparar() {
    if (datos) return;
    const d = await app.cargarDeclinacion();
    storage = await crearAlmacenMotor(almacen);
    for (const id of Object.values(LECCION)) vistas[id] = !!(await almacen.get(CLAVE_LECCION(id)));
    porId = new Map(d.ejercicios.map((e) => [e.id, e])); datos = d;
  }
  const motorDe = () => motor || (motor = createEngine({ data: datos.ejercicios, storage, key: CLAVE, clock: { now: ahora }, config: { fastMs: FAST_MS }, rng: app.semilla == null ? Rng.create() : Rng.create(app.semilla) }));
  const opcionesRuta = () => (app.semilla == null ? {} : { mezclar: (l) => l });
  const estadoItems = () => motorDe().state().items;

  /** `que` = articulo | adjetivo | mezcla | sprint. La lección de cada uso se ofrece la primera vez (mezcla y Sprint piden las dos). */
  async function abrir(que, { soloLeccion = false } = {}) {
    try { await preparar(); } catch { const e = raiz.querySelector('#declinacion-estado'); if (e) e.textContent = 'No pude cargar este tema. Conéctate una vez para descargarlo.'; return; }
    if (soloLeccion) { leccion(LECCION[que] || LECCION.articulo, { primera: false, despues: que }); return; }
    seguir(que);
  }
  /** Con el contenido ya cargado (síncrono): la lección que falte o la práctica. */
  function seguir(que) {
    const falta = (que === 'articulo' || que === 'adjetivo' ? [que] : ['articulo', 'adjetivo']).map((u) => LECCION[u]).find((id) => !vistas[id]);
    if (falta) { leccion(falta, { primera: true, despues: que }); return; }
    if (que === 'sprint') sprintListo(); else empezarSerie(que);
  }
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };
  app.alMostrar((nombre) => { if (sesion && nombre !== 'declinacion-practica') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  function leccion(id, { primera, despues }) {
    const L = datos.leccion.find((x) => x.id === id);
    mostrar('declinacion-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, id === LECCION.articulo ? 'Artículos: der, den, dem' : 'Adjetivos: la terminación')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          L.contraste ? h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))) : null,
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          vistas[id] = true; almacen.set(CLAVE_LECCION(id), true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          seguir(despues);
        }, 'primario', { id: 'a-practicar-declinacion' })),
      );
    });
  }

  // ---------- series y Sprint ----------
  function empezarSerie(uso) {
    modo = uso; racha = 0;
    serie = elegirSerie(datos.ejercicios, uso, estadoItems(), opcionesRuta());
    arrancar({ ids: serie.ids, retries: true });
  }
  function sprintListo() {
    modo = 'sprint';
    mostrar('declinacion-sprint-listo', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, TITULO.sprint)),
        h('section', { class: 'tarjeta' },
          h('p', {}, `${TAM_SPRINT} elecciones: la mitad de artículos y la mitad de adjetivos, de todos los casos. Se mide cuánto demoras en cada una.`),
          h('p', {}, 'Contesta lo más rápido que puedas, pero sin adivinar: la meta es acertar y que te salga solo. Ver la explicación después no cuenta como tiempo.'),
          h('p', { class: 'dato' }, 'Si sales a la mitad, ese Sprint no se guarda.')),
        h('div', { class: 'barra' }, boton('Empezar el Sprint', empezarSprint, 'primario', { id: 'empezar-sprint-declinacion' })));
    });
  }
  function empezarSprint() {
    modo = 'sprint'; racha = 0; serie = { ids: elegirSprint(datos.ejercicios, estadoItems(), opcionesRuta()), bloque: null, mezcla: true };
    arrancar({ ids: serie.ids, retries: false });
  }
  function arrancar({ ids, retries }) {
    sesion = ids.length ? motorDe().startSession({ modules: ['deklination'], kind: 'ids', ids, size: ids.length, mode: 'touch', retries }) : null;
    if (!sesion || !sesion.length()) { sesion = null; app.inicio(); return; }
    mostrar('declinacion-practica', pintar);
  }

  // ---------- pregunta ----------
  function rotulo(it) {
    if (modo === 'sprint') return h('p', { class: 'dato rotulo', id: 'declinacion-rotulo' }, 'Sprint · contesta rápido, sin adivinar');
    if (modo === 'mezcla') return h('p', { class: 'dato rotulo', id: 'declinacion-rotulo' }, 'Mezcla: tú decides el caso y la terminación');
    const uso = it.meta.uso;
    if (serie && serie.bloque) {
      const chip = uso === 'articulo' ? chipCaso(h, serie.bloque) : null;
      return h('p', { class: 'dato rotulo', id: 'declinacion-rotulo' }, 'Esta serie: ', chip || NOMBRE_BLOQUE[serie.bloque], chip ? null : null);
    }
    return h('p', { class: 'dato rotulo', id: 'declinacion-rotulo' }, `Mezclado: ya practicaste cada bloque · ${ROTULO_USO[uso]}`);
  }

  function pintar() {
    if (!sesion) return;
    if (sesion.done()) { cerrar(); return; }
    const v = sesion.view(), it = porId.get(v.id), total = sesion.length(), pos = sesion.position() + 1, fraccion = pos / total;
    esperando = true; raiz.replaceChildren();
    const etiqueta = `${modo === 'sprint' ? 'Sprint' : 'Caso y adjetivos'} · ${pos} / ${total}`;
    const [pre, post] = v.prompt.split('___');
    const hueco = h('span', { class: 'hueco', role: 'img', 'aria-label': 'hueco' }, '___');
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const opciones = h('div', { class: 'opciones', role: 'group', 'aria-label': 'Elige lo que cabe en el hueco' },
      v.options.map((o) => boton(o, () => responder(o, it, panel, hueco), 'opcion', { lang: 'de', 'data-opcion': o })));
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance de la práctica', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          rotulo(it),
          h('p', { class: 'frase', lang: 'de' }, pre, h('span', { class: 'junto' }, hueco, post.match(/^[.,!?;:]*/)[0]), post.replace(/^[.,!?;:]*/, '')),
          h('p', { class: 'traduccion', lang: 'es' }, v.translation)),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }

  function responder(elegida, it, panel, hueco) {
    const correcta = elegida === it.answer, r = sesion.answer(elegida); esperando = false;
    if (!correcta && app.alFallar) app.alFallar(it, 'declinacion');
    if (modo === 'sprint') racha = correcta ? racha + 1 : 0;
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    raiz.querySelector('#barra').replaceChildren(boton(sesion.done() ? 'Ver resultado' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    const tiempo = modo === 'sprint' && r.ms != null ? ` · ${segundos(r.ms)}` : '';
    const caso = h('p', { class: 'anatomia' }, 'Aquí: ', chipCaso(h, it.meta.caso), ' ', h('span', { lang: 'de', class: 'de' }, it.meta.palabra || it.meta.sustantivo));
    if (correcta) {
      agregar(panel, h('p', { class: 'veredicto' }, `✓ Richtig${tiempo}`), h('p', {}, conAleman(h, it.explanation)), caso,
        modo === 'sprint' && r.ms != null ? h('p', { class: 'dato' }, r.ms <= FAST_MS ? 'Rápido.' : `Correcta. La meta es contestar en menos de ${segundos(FAST_MS)}; con práctica baja.`) : null);
    } else {
      const decision = datos.decision.find((d) => d.id === RUTINA[it.meta.uso]), decisivo = pasoDecisivo(it, elegida);
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, textoFeedback(it, elegida, { feedback: datos.feedback, decision }).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        caso,
        h('div', { class: 'rutina' }, h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled && modo !== 'sprint' ? h('p', { class: 'dato' }, 'Este hueco volverá a salir en unos momentos.') : null);
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function cerrar() { const sm = sesion.finish(); sesion = null; esperando = false; if (modo === 'sprint') { app.sprintDeclinacionListo = resumenSprintPantalla(sm); return; } resumen(sm); }

  function resumen(sm) {
    const r = resumenSprint(sm.log, { fastMs: FAST_MS }), p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'declinacion-resumen'; raiz.dataset.pantalla = 'declinacion-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Práctica terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= FAST_MS ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        r.mediaMs != null ? h('p', { class: 'dato', id: 'declinacion-media' }, `Tiempo medio: ${segundos(r.mediaMs)}`) : null,
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.prompt.replace('___', e.answer)), ' — ', h('span', { class: 'es' }, e.translation))))) : h('p', {}, 'Ningún hueco fallado en esta práctica.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      h('div', { class: 'barra' }, boton('Otra práctica', () => empezarSerie(modo), 'primario', { id: 'otra' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  // ---------- resumen del Sprint (cronometrado, con historial) ----------
  async function resumenSprintPantalla(sm) {
    const r = resumenSprint(sm.log, { fastMs: FAST_MS });
    let previo = [], saveError = !!sm.saveError;
    try { previo = await leerHistorial(almacen, CLAVE_HISTORIAL_DECL); await guardarSprint(almacen, r, ahora, { clave: CLAVE_HISTORIAL_DECL }); } catch { saveError = true; }
    const comp = comparar(r, previo), mejor = mejorMedia(previo), limite = segundos(FAST_MS);
    raiz.replaceChildren(); app.pantalla = 'declinacion-sprint-resumen'; raiz.dataset.pantalla = 'declinacion-sprint-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    app.ultimoSprintDeclinacion = r;
    const linea = (l, extra) => { const e = porId.get(l.id); return h('li', {}, h('span', { lang: 'de', class: 'de' }, e.prompt.replace('___', e.answer)), ' — ', h('span', { class: 'es' }, e.translation), extra ? h('span', { class: 'dato' }, ` (${extra})`) : null); };
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Sprint de Caso y adjetivos terminado')),
      h('section', { class: 'tarjeta resultado' },
        r.n && r.aciertos / r.n >= 0.9 && r.mediaMs != null && r.mediaMs <= FAST_MS ? confeti(h) : null,
        anillo(h, r.n ? r.aciertos / r.n : 0, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'gran', id: 'sprint-aciertos' }, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'mensaje' }, mensajeResultado(r.n ? r.aciertos / r.n : null).texto),
        h('dl', { class: 'cifras' },
          h('div', {}, h('dt', {}, 'Tiempo medio'), h('dd', { id: 'sprint-media' }, segundos(r.mediaMs))),
          h('div', {}, h('dt', {}, 'Racha más larga'), h('dd', { id: 'sprint-racha' }, `${r.racha} seguidas`)),
          h('div', {}, h('dt', {}, `Correctas en menos de ${limite}`), h('dd', { id: 'sprint-rapidas' }, `${r.rapidas} de ${r.n}`))),
        comp ? h('p', { id: 'sprint-comparacion' }, comp.difMs === 0 ? 'Igual de rápido que tu Sprint anterior de este tema.' : comp.difMs < 0 ? `${segundos(-comp.difMs)} más rápido que tu Sprint anterior de este tema (${segundos(comp.anteriorMs)}).` : `Esta vez demoraste ${segundos(comp.difMs)} más que en tu Sprint anterior de este tema (${segundos(comp.anteriorMs)}).`)
          : h('p', { class: 'dato', id: 'sprint-comparacion' }, 'Es tu primer Sprint de este tema: queda como punto de partida.'),
        mejor != null ? h('p', { class: 'dato' }, `Tu mejor tiempo medio con 90 % o más de aciertos: ${segundos(mejor)}.`) : null,
        r.falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, r.falladas.map((l) => linea(l)))) : h('p', {}, 'No fallaste ninguna.'),
        r.lentas.length ? h('div', {}, h('h2', {}, `Correctas que puedes afinar (más de ${limite})`), h('ul', { class: 'ejemplos' }, r.lentas.slice(0, 5).map((l) => linea(l, segundos(l.ms))))) : null,
        saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Haz una copia de seguridad desde «Mi progreso».') : null),
      h('div', { class: 'barra' }, boton('Otro Sprint', sprintListo, 'primario', { id: 'otro-sprint-declinacion' }), boton('Mi progreso', () => app.progreso(), 'secundario', { id: 'ver-progreso' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
    return r;
  }

  /** Para «Mi progreso»: tiempos y dominio de artículos y de adjetivos (carga el contenido si hace falta). */
  async function progreso() {
    await preparar();
    const ids = (uso) => datos.ejercicios.filter((e) => e.meta.uso === uso).map((e) => e.id);
    return [
      { id: 'articulo', nombre: 'Artículos · der, den, dem', fastMs: FAST_MS, ...motorDe().latencia(ids('articulo')) },
      { id: 'adjetivo', nombre: 'Adjetivos · -e, -en, -er…', fastMs: FAST_MS, ...motorDe().latencia(ids('adjetivo')) },
    ];
  }
  const historialSprint = () => leerHistorial(almacen, CLAVE_HISTORIAL_DECL);
  return { abrir, motorDe, progreso, historialSprint, get listo() { return !!datos; } };
}
