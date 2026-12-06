// Modo «Caso» (T8b · DISEÑO P3): las listas cerradas de preposiciones con Dativ y con Akkusativ.
// Reutiliza las piezas y el motor de Piezas (el progreso se comparte; no hay contenido duplicado): series de una sola lista y luego mezcladas.
// Verbos (Dativ o Akkusativ) y las preposiciones de dos vías (Moldes dónde/adónde) se abren desde la misma tarjeta de inicio.
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../piezas/diagnostico.js';
import { LISTAS, elegirIds } from '../caso/ruta.js';
import { conAleman, agregar } from './dom.js';
import { anatomia, anillo, confeti } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';
import { resumenSprint } from '../piezas/sprint.js';

const CLAVE_LECCION = 'caso:leccion-vista';
const ROTULO = {
  dativ: `Con Dativ: ${LISTAS.dativ.preps.join(' · ')}`,
  akkusativ: `Con Akkusativ: ${LISTAS.akkusativ.preps.join(' · ')}`,
  mezcla: 'Dativ y Akkusativ mezclados: ¿con cuál va?',
};

export function crearCaso(app) {
  const { h, raiz, doc, boton, mostrar, almacen } = app;
  let leccionDatos = null, vista = false, sesion = null, lista = 'dativ', esperando = false;

  async function preparar() {
    if (leccionDatos) return;
    const d = await app.cargarCaso(); vista = !!(await almacen.get(CLAVE_LECCION)); leccionDatos = d.leccion[0];
  }
  async function abrir(cual, { soloLeccion = false } = {}) {
    try { await preparar(); } catch { const e = raiz.querySelector('#caso-estado'); if (e) e.textContent = 'No pude cargar la lección de casos. Conéctate una vez para descargarla.'; return; }
    lista = cual || 'dativ';
    if (soloLeccion || !vista) leccion({ primera: !soloLeccion }); else empezar();
  }
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };
  app.alMostrar((nombre) => { if (sesion && nombre !== 'caso-practica') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  function leccion({ primera }) {
    const L = leccionDatos;
    mostrar('caso-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Preposiciones: Dativ o Akkusativ')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))),
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          vista = true; almacen.set(CLAVE_LECCION, true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          empezar();
        }, 'primario', { id: 'a-practicar-caso' })),
      );
    });
  }

  function empezar() {
    const ids = elegirIds(app.datos.ejercicios, lista, app.motor.state().items, app.semilla == null ? {} : { mezclar: (l) => l });
    sesion = ids.length ? app.motor.startSession({ modules: ['praepositionen'], kind: 'ids', ids, size: ids.length, mode: 'touch' }) : null;
    if (!sesion || !sesion.length()) { sesion = null; app.inicio(); return; }
    mostrar('caso-practica', pintar);
  }

  function pintar() {
    if (!sesion) return;
    if (sesion.done()) { resumen(); return; }
    const v = sesion.view(), it = app.porId.get(v.id), total = sesion.length(), pos = sesion.position() + 1, fraccion = pos / total;
    esperando = true; raiz.replaceChildren();
    const etiqueta = `Casos · ${pos} / ${total}`, [pre, post] = v.prompt.split('___');
    const hueco = h('span', { class: 'hueco', role: 'img', 'aria-label': 'hueco' }, '___');
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const opciones = h('div', { class: 'opciones', role: 'group', 'aria-label': 'Elige la pieza' },
      v.options.map((o) => boton(o, () => responder(o, it, panel, hueco), 'opcion', { lang: 'de', 'data-opcion': o })));
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance de la serie', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          h('p', { class: 'dato rotulo', id: 'caso-rotulo' }, ROTULO[lista]),
          h('p', { class: 'frase', lang: 'de' }, pre, h('span', { class: 'junto' }, hueco, post.match(/^[.,!?;:]*/)[0]), post.replace(/^[.,!?;:]*/, '')),
          h('p', { class: 'traduccion', lang: 'es' }, v.translation),
          h('p', { class: 'pista', lang: 'es' }, v.hint)),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }

  function responder(elegida, it, panel, hueco) {
    const correcta = elegida === it.answer, r = sesion.answer(elegida); esperando = false;
    if (!correcta) app.alFallar(it, 'piezas');
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    raiz.querySelector('#barra').replaceChildren(boton(sesion.done() ? 'Ver resultado' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    const ctx = { feedback: app.datos.feedback, decision: app.datos.decision, usos: app.datos.usos };
    if (correcta) agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), h('p', {}, h('span', { lang: 'de', class: 'de' }, it.answer), ' = ', it.hint.replace(/^Pista: «|»$/g, '')), anatomia(h, it));
    else {
      const decisivo = PASO_DECISIVO[diagnosticar(it, elegida).tipo];
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, textoFeedback(it, elegida, ctx).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        anatomia(h, it),
        h('div', { class: 'rutina' }, h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, app.datos.decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled ? h('p', { class: 'dato' }, 'Esta pieza volverá a salir en unos momentos.') : null);
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function resumen() {
    const sm = sesion.finish(); sesion = null; esperando = false;
    const r = resumenSprint(sm.log, { fastMs: app.motor.cfg.fastMs }), p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'caso-resumen'; raiz.dataset.pantalla = 'caso-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => app.porId.get(id)).filter(Boolean);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Serie terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= app.motor.cfg.fastMs ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.answer), ' — ', h('span', { class: 'es' }, e.hint.replace(/^Pista: «|»$/g, '')))))) : h('p', {}, 'Ninguna pieza fallada en esta serie.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      h('div', { class: 'barra' }, boton('Otra serie', empezar, 'primario', { id: 'otra' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }
  return { abrir };
}
