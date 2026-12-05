// Modo «Piezas» (T2): elegir la pieza (preposición + artículo + sustantivo) que cabe en el hueco.
// Pantallas: inicio → lección (la 1.ª vez, reabrible) → práctica (series de 10) → resumen.
// El motor corre aparte (clave dg.piezas) y guarda en IndexedDB mediante src/storage/motor.js.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../piezas/diagnostico.js';
import { crearH, conAleman } from './dom.js';
import { TAM_SPRINT, segundos } from '../piezas/sprint.js';
import { crearSprint } from './sprint.js';
import { crearProgreso } from './progreso.js';

export const TAM_SERIE = 10;
const CLAVE_MOTOR = 'dg.piezas';
const CLAVE_LECCION = 'piezas:leccion-vista';

export async function montarPiezas({ raiz, datos, almacen, ahora = () => Date.now(), semilla, historial = true, descargar, recargar }) {
  const doc = raiz.ownerDocument, win = doc.defaultView, h = crearH(doc);
  const storage = await crearAlmacenMotor(almacen);
  const motor = createEngine({
    data: datos.ejercicios, storage, key: CLAVE_MOTOR, clock: { now: ahora },
    rng: semilla == null ? Rng.create() : Rng.create(semilla),
  });
  const porId = new Map(datos.ejercicios.map((e) => [e.id, e]));
  const ctx = { feedback: datos.feedback, decision: datos.decision, usos: datos.usos };
  let sesion = null, modo = 'practica', racha = 0, esperando = false, leccionVista = !!(await almacen.get(CLAVE_LECCION));
  const api = { motor, pantalla: 'inicio' };

  // ---------- historial: el botón «atrás» del móvil vuelve a la pantalla anterior en vez de cerrar la app ----------
  const mostrar = (nombre, fn, { empujar = true } = {}) => {
    if (sesion && nombre !== 'practica' && nombre !== 'sprint') { sesion.finish(); sesion = null; }
    api.pantalla = nombre;
    if (historial && empujar && nombre !== 'inicio') win.history.pushState({ p: nombre }, '');
    raiz.replaceChildren(); raiz.dataset.pantalla = nombre; fn();
    const t = raiz.querySelector('h1, [data-foco]'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
  };
  if (historial) win.addEventListener('popstate', () => { if (api.pantalla !== 'inicio') inicio({ empujar: false }); });

  const boton = (texto, onclick, clase = '', attrs = {}) => h('button', { type: 'button', class: clase, onclick, ...attrs }, texto);

  // ---------- inicio ----------
  function inicio({ empujar = true } = {}) {
    mostrar('inicio', () => {
      const st = motor.state().stats;
      raiz.append(
        h('header', { class: 'cabecera' }, h('h1', {}, 'Deutschraum Gym')),
        h('section', { class: 'tarjeta', 'aria-labelledby': 't-piezas' },
          h('h2', { id: 't-piezas' }, 'Piezas · Preposiciones'),
          h('p', {}, 'Elige la pieza que cabe en el hueco: ', h('span', { lang: 'de', class: 'de' }, 'mit dem Bus'), ', ', h('span', { lang: 'de', class: 'de' }, 'zum Arzt'), ', ', h('span', { lang: 'de', class: 'de' }, 'ins Kino'), '…'),
          h('p', { class: 'dato', id: 'progreso', role: 'status' }, st.answered ? `Llevas ${st.answered} respuestas, ${st.correct} acertadas.` : 'Aún no has practicado. Una serie dura 2–3 minutos.'),
          boton(leccionVista ? `Practicar ${TAM_SERIE} piezas` : 'Empezar (primero, la lección de 30 s)', () => (leccionVista ? practica() : leccion({ primera: true })), 'primario', { id: 'practicar' }),
          boton('Ver la lección (30 s)', () => leccion({ primera: false }), 'secundario', { id: 'ver-leccion' }),
        ),
        h('section', { class: 'tarjeta', 'aria-labelledby': 't-sprint' },
          h('h2', { id: 't-sprint' }, 'Sprint · velocidad'),
          h('p', {}, `${TAM_SPRINT} elecciones cronometradas: mide si ya te salen solas.`),
          boton(`Sprint de ${TAM_SPRINT}`, () => sprint.listo(), 'primario', { id: 'sprint' }),
          boton('Mi progreso', () => progreso.pantalla(), 'secundario', { id: 'progreso-btn' }),
        ),
        h('p', { id: 'estado', class: 'dato', role: 'status', 'aria-live': 'polite' }),
        h('button', { id: 'instalar', type: 'button', class: 'secundario', hidden: true }, 'Instalar en el celular'),
      );
    }, { empujar });
  }

  // ---------- lección (≤ 30 s) ----------
  function leccion({ primera }) {
    const L = datos.leccion;
    mostrar('leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'La pieza, no la regla')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))),
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null,
        ),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          leccionVista = true; almacen.set(CLAVE_LECCION, true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          practica();
        }, 'primario', { id: 'a-practicar' })),
      );
    });
  }

  // ---------- práctica ----------
  function practica() {
    modo = 'practica';
    sesion = motor.startSession({ modules: ['praepositionen'], size: TAM_SERIE, mode: 'touch' });
    if (!sesion.length()) { inicio(); return; }
    mostrar('practica', pintarEjercicio);
  }

  // Sprint: 20 elecciones, sin reintentos dentro de la serie (cada pieza cuenta una vez, con su tiempo).
  function empezarSprint() {
    modo = 'sprint'; racha = 0;
    sesion = motor.startSession({ modules: ['praepositionen'], size: TAM_SPRINT, mode: 'touch', retries: false });
    if (!sesion.length()) { inicio(); return; }
    mostrar('sprint', pintarEjercicio);
  }

  // Si la pantalla se oculta mientras se espera la respuesta (llamada, otra app), ese tiempo no es fiable: se descarta.
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  function pintarEjercicio() {
    if (!sesion) return;   // doble toque en «Ver resultado» mientras se guarda el Sprint
    if (sesion.done()) { resumen(); return; }
    const v = sesion.view(), it = porId.get(v.id), pos = sesion.position() + 1, total = sesion.length();
    esperando = true;
    raiz.replaceChildren();
    const [antes, despues] = v.prompt.split('___');
    const hueco = h('span', { class: 'hueco', role: 'img', 'aria-label': 'hueco' }, '___');
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const opciones = h('div', { class: 'opciones', role: 'group', 'aria-label': 'Elige la pieza' },
      v.options.map((o) => boton(o, () => responder(o, it, opciones, panel, hueco), 'opcion', { lang: 'de', 'data-opcion': o })));
    raiz.append(
      h('header', { class: 'cabecera practica-cab' },
        boton('✕ Salir', () => inicio(), 'enlace', { 'aria-label': modo === 'sprint' ? 'Salir del Sprint' : 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, `${pos} / ${total}`,
          modo === 'sprint' && racha > 0 ? h('span', { class: 'repaso', id: 'racha' }, ` · racha ${racha}`) : null,
          v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'cuerpo' },
        h('p', { class: 'frase', lang: 'de' }, antes, h('span', { class: 'junto' }, hueco, despues.match(/^[.,!?;:]*/)[0]), despues.replace(/^[.,!?;:]*/, '')),
        h('p', { class: 'traduccion', lang: 'es' }, v.translation),
        h('p', { class: 'pista', lang: 'es' }, v.hint),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); // el lector de pantalla lee la frase nueva
  }

  function responder(elegida, it, opciones, panel, hueco) {
    const correcta = elegida === it.answer;
    const r = sesion.answer(elegida); esperando = false;
    if (modo === 'sprint') racha = correcta ? racha + 1 : 0;
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    const barra = raiz.querySelector('#barra');
    const siguiente = boton(sesion.done() ? 'Ver resultado' : 'Siguiente', pintarEjercicio, 'primario', { id: 'siguiente' });
    barra.replaceChildren(siguiente);
    panel.replaceChildren();
    panel.classList.add(correcta ? 'acierto' : 'fallo');
    const tiempo = modo === 'sprint' && r.ms != null ? ` · ${segundos(r.ms)}` : '';
    if (correcta) {
      panel.append(h('p', { class: 'veredicto' }, `✓ Richtig${tiempo}`), h('p', {}, h('span', { lang: 'de', class: 'de' }, it.answer), ' = ', it.hint.replace(/^Pista: «|»$/g, '')),
        modo === 'sprint' && r.ms != null ? h('p', { class: 'dato' }, r.ms <= motor.cfg.fastMs ? 'Rápido.' : `Correcta. La meta es contestar en menos de ${segundos(motor.cfg.fastMs)}; con práctica baja.`) : null);
    } else if (modo === 'sprint') {
      panel.append(h('p', { class: 'veredicto' }, `✗ No es esa${tiempo}`), h('div', { class: 'feedback' }, textoFeedback(it, elegida, ctx).split('\n').map((l) => h('p', {}, conAleman(h, l)))));
    } else {
      const lineas = textoFeedback(it, elegida, ctx).split('\n'), decisivo = PASO_DECISIVO[diagnosticar(it, elegida).tipo];
      panel.append(
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, lineas.map((l) => h('p', {}, conAleman(h, l)))),
        h('div', { class: 'rutina' },
          h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, datos.decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled ? h('p', { class: 'dato' }, 'Esta pieza volverá a salir en unos momentos.') : null,
      );
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true });
    panel.scrollIntoView?.({ block: 'nearest' });
  }

  // ---------- resumen ----------
  function resumen() {
    const sm = sesion.finish(); sesion = null; esperando = false;
    api.resumen = sm;
    if (modo === 'sprint') { api.sprintListo = sprint.resumen(sm).then((r) => { api.resumenSprint = r; }); return; }
    raiz.replaceChildren(); api.pantalla = 'resumen'; raiz.dataset.pantalla = 'resumen'; delete raiz.dataset.item;
    const porcentaje = sm.answered ? Math.round((100 * sm.correct) / sm.answered) : 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Serie terminada')),
      h('section', { class: 'tarjeta' },
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        sm.newUnits ? h('p', {}, `Piezas nuevas acertadas hoy: ${sm.newUnits}.`) : null,
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.answer), ' — ', h('span', { class: 'es' }, e.hint.replace(/^Pista: «|»$/g, '')))))) : h('p', {}, 'Ninguna pieza fallada en esta serie.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null,
      ),
      h('div', { class: 'barra' }, boton('Otra serie', practica, 'primario', { id: 'otra' }), boton('Inicio', () => inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  // Contexto compartido con las pantallas de Sprint y Progreso (cada una en su archivo).
  const app = { h, raiz, doc, win, boton, mostrar, inicio, motor, datos, porId, almacen, storage, ahora, descargar, recargar, empezarSprint, progreso: () => progreso.pantalla() };
  Object.defineProperty(app, 'pantalla', { get: () => api.pantalla, set: (v) => { api.pantalla = v; } });
  const sprint = crearSprint(app), progreso = crearProgreso(app);

  inicio({ empujar: false });
  return Object.assign(api, { inicio, leccion, practica, empezarSprint, storage });
}
