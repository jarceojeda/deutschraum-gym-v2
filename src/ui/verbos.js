// Modo «Verbos: Dativ o Akkusativ» (T5a, ampliado en T8b): 15 verbos con Dativ (lista cerrada) mezclados con 15 muy frecuentes con Akkusativ; la pieza empieza por el VERBO («helfe meinem Bruder» / «besuche meinen Bruder»).
// Pantallas: verbos-leccion (la 1.ª vez, reabrible) → verbos-practica (series de 10) → verbos-resumen. Motor aparte: dg.verbos-dativ.
// Nota técnica: es una copia reducida de moldes.js (sin marcos); unificar con Piezas queda como deuda anotada en docs/ESTADO.md.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../verbos/diagnostico.js';
import { conAleman, agregar } from './dom.js';
import { anillo, confeti } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';
import { resumenSprint, segundos } from '../piezas/sprint.js';

export const TAM_VERBOS = 10;
export const FAST_MS = 4000;
const CLAVE = 'dg.verbos-dativ', CLAVE_LECCION = 'verbos:leccion-vista';

export function crearVerbos(app) {
  const { h, raiz, doc, boton, mostrar, almacen, ahora } = app;
  let datos = null, porId = null, storage = null, motor = null, sesion = null, vista = false, esperando = false;

  async function preparar() {
    if (datos) return;
    const d = await app.cargarVerbos();
    storage = await crearAlmacenMotor(almacen); vista = !!(await almacen.get(CLAVE_LECCION));
    porId = new Map(d.ejercicios.map((e) => [e.id, e])); datos = d;
  }
  const motorDe = () => motor || (motor = createEngine({ data: datos.ejercicios, storage, key: CLAVE, clock: { now: ahora }, config: { fastMs: FAST_MS }, rng: app.semilla == null ? Rng.create() : Rng.create(app.semilla) }));

  async function abrir({ soloLeccion = false } = {}) {
    try { await preparar(); } catch { const e = raiz.querySelector('#verbos-estado'); if (e) e.textContent = 'No pude cargar los verbos. Conéctate una vez para descargarlos.'; return; }
    if (soloLeccion || !vista) leccion({ primera: !soloLeccion }); else empezar();
  }
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };
  app.alMostrar((nombre) => { if (sesion && nombre !== 'verbos-practica') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  function leccion({ primera }) {
    const L = datos.leccion;
    mostrar('verbos-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Verbos: Dativ o Akkusativ')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))),
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          vista = true; almacen.set(CLAVE_LECCION, true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          empezar();
        }, 'primario', { id: 'a-practicar-verbos' })),
      );
    });
  }

  function empezar() {
    sesion = motorDe().startSession({ modules: ['praepositionen'], size: TAM_VERBOS, mode: 'touch' });
    if (!sesion.length()) { sesion = null; app.inicio(); return; }
    mostrar('verbos-practica', pintar);
  }

  function pintar() {
    if (!sesion) return;
    if (sesion.done()) { resumen(); return; }
    const v = sesion.view(), it = porId.get(v.id), total = sesion.length(), pos = sesion.position() + 1, fraccion = pos / total;
    esperando = true; raiz.replaceChildren();
    const etiqueta = `Verbos · ${pos} / ${total}`;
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
          h('p', { class: 'dato rotulo', id: 'verbo-rotulo' }, '¿Wem? → Dativ · ¿Wen? / ¿Was? → Akkusativ'),
          h('p', { class: 'frase', lang: 'de' }, pre, h('span', { class: 'junto' }, hueco, post.match(/^[.,!?;:]*/)[0]), post.replace(/^[.,!?;:]*/, '')),
          h('p', { class: 'traduccion', lang: 'es' }, v.translation),
          v.hint ? h('p', { class: 'dato' }, v.hint) : null),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }

  function responder(elegida, it, panel, hueco) {
    const correcta = elegida === it.answer, r = sesion.answer(elegida); esperando = false;
    if (!correcta && app.alFallar) app.alFallar(it, 'verbos');
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    raiz.querySelector('#barra').replaceChildren(boton(sesion.done() ? 'Ver resultado' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    if (correcta) agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), h('p', {}, conAleman(h, it.explanation)));
    else {
      const decision = datos.decision, decisivo = PASO_DECISIVO[diagnosticar(it, elegida).tipo];
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, textoFeedback(it, elegida, { feedback: datos.feedback, decision }).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        h('div', { class: 'rutina' }, h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled ? h('p', { class: 'dato' }, 'Este hueco volverá a salir en unos momentos.') : null);
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function resumen() {
    const sm = sesion.finish(); sesion = null; esperando = false;
    const r = resumenSprint(sm.log, { fastMs: FAST_MS }), p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'verbos-resumen'; raiz.dataset.pantalla = 'verbos-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Práctica terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= FAST_MS ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        r.mediaMs != null ? h('p', { class: 'dato', id: 'verbos-media' }, `Tiempo medio: ${segundos(r.mediaMs)}`) : null,
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.prompt.replace('___', e.answer)), ' — ', h('span', { class: 'es' }, e.translation))))) : h('p', {}, 'Ningún hueco fallado en esta práctica.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      h('div', { class: 'barra' }, boton('Otra práctica', empezar, 'primario', { id: 'otra' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  async function progreso() { await preparar(); return { id: 'verbos', nombre: 'Verbos: Dativ o Akkusativ', fastMs: FAST_MS, ...motorDe().latencia(datos.ejercicios.map((e) => e.id)) }; }
  return { abrir, motorDe, progreso, get listo() { return !!datos; } };
}
