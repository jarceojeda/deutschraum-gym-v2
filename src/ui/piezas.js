// Modo «Piezas» (T2): elegir la pieza (preposición + artículo + sustantivo) que cabe en el hueco.
// Pantallas: inicio → lección (la 1.ª vez, reabrible) → práctica (series de 10) → resumen.
// El motor corre aparte (clave dg.piezas) y guarda en IndexedDB mediante src/storage/motor.js.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../piezas/diagnostico.js';
import { crearH, conAleman, agregar } from './dom.js';
import { TAM_SPRINT, segundos, resumenSprint } from '../piezas/sprint.js';
import { crearSprint } from './sprint.js';
import { crearProgreso } from './progreso.js';
import { icono, anatomia, anillo, confeti } from './visual.js';
import { crearOrden } from './orden.js';
import { crearMoldes } from './moldes.js';
import { crearVerbos } from './verbos.js';
import { crearGenero } from './genero.js';
import { crearPasado } from './pasado.js';
import { crearMazoUI } from './mazo.js';
import { crearHablar } from './hablar.js';
import { crearCaso } from './caso.js';
import { crearDeclinacion } from './declinacion.js';
import { crearConsulta } from './consulta.js';
import { vozDelNavegador } from '../hablar/voz.js';
import { crearMazo } from '../mazo/mazo.js';
import { mensajeResultado } from '../piezas/formato.js';
import { recomendar, temaDePantalla } from '../inicio/recomendar.js';

export const TAM_SERIE = 10;
const CLAVE_MOTOR = 'dg.piezas';
const CLAVE_LECCION = 'piezas:leccion-vista', CLAVE_RECIENTES = 'inicio:recientes';

export async function montarPiezas({ raiz, datos, almacen, ahora = () => Date.now(), semilla, historial = true, descargar, recargar, cargarOrden, cargarMoldes, cargarVerbos, cargarGenero, cargarPasado, cargarHablar, cargarCaso, cargarDeclinacion, cargarConsulta, voz }) {
  const doc = raiz.ownerDocument, win = doc.defaultView, h = crearH(doc);
  const storage = await crearAlmacenMotor(almacen);
  const motor = createEngine({
    data: datos.ejercicios, storage, key: CLAVE_MOTOR, clock: { now: ahora },
    rng: semilla == null ? Rng.create() : Rng.create(semilla),
  });
  const mazo = await crearMazo({ almacen, ahora, semilla });   // mazo personal (T6): lo que se falla en cualquier modo entra aquí
  const porId = new Map(datos.ejercicios.map((e) => [e.id, e]));
  const ctx = { feedback: datos.feedback, decision: datos.decision, usos: datos.usos };
  let sesion = null, modo = 'practica', racha = 0, esperando = false, leccionVista = !!(await almacen.get(CLAVE_LECCION));
  let recientes = {}; try { recientes = JSON.parse((await almacen.get(CLAVE_RECIENTES)) || '{}') || {}; } catch { recientes = {}; }
  const api = { motor, pantalla: 'inicio' };
  const alMostrarFns = [];   // otros modos (Orden) se enteran de que se cambió de pantalla para cerrar su sesión

  // ---------- historial: el botón «atrás» del móvil vuelve a la pantalla anterior en vez de cerrar la app ----------
  const mostrar = (nombre, fn, { empujar = true } = {}) => {
    if (sesion && nombre !== 'practica' && nombre !== 'sprint') { sesion.finish(); sesion = null; }
    alMostrarFns.forEach((f) => f(nombre));
    api.pantalla = nombre;
    const tema = temaDePantalla(nombre); if (tema) { recientes[tema] = ahora(); almacen.set(CLAVE_RECIENTES, JSON.stringify(recientes)).catch(() => { /* la sugerencia sólo es una ayuda */ }); }
    if (historial && empujar && nombre !== 'inicio') win.history.pushState({ p: nombre }, '');
    raiz.replaceChildren(); raiz.dataset.pantalla = nombre; fn();
    const t = raiz.querySelector('h1, [data-foco]'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
  };
  if (historial) win.addEventListener('popstate', () => { if (api.pantalla !== 'inicio') inicio({ empujar: false }); });

  const boton = (texto, onclick, clase = '', attrs = {}) => h('button', { type: 'button', class: clase, onclick, ...attrs }, texto);


  // ---------- inicio ----------
  const irA = {
    mazo: () => mazoUI.abrir(), piezas: () => (leccionVista ? practica() : leccion({ primera: true })), orden: () => orden.abrir('clasificar'), caso: () => caso.abrir('mezcla'), declinacion: () => declinacion.abrir('articulo'),
    moldes: () => moldes.abrir('donde'), pasado: () => pasado.abrir('serie'), genero: () => genero.abrir('terminaciones'), hablar: () => hablar.abrir('piezas'),
  };
  function sugerencia() {
    const r = recomendar({ mazo: mazo.resumen(), recientes });
    return h('section', { class: 'tarjeta sugerencia', 'aria-labelledby': 't-sugerencia' },
      h('h2', { id: 't-sugerencia' }, 'Siguiente recomendado'),
      h('p', { class: 'sug-titulo', id: 'sugerencia-titulo' }, r.titulo),
      h('p', { class: 'dato', id: 'sugerencia-detalle' }, r.detalle),
      boton('Empezar', () => irA[r.tema](), 'primario', { id: 'siguiente-recomendado', 'data-tema': r.tema }));
  }
  // T10 (iteración con Jorge): el inicio es «Empezar» + 4 temas con SUS palabras (Preposiciones, Verbos, Sustantivos, Frases) + una fila discreta.
  // Cada tema es una pantalla propia (≤ 5 filas, un toque empieza); las lecciones viven en Consulta; Sprint y Hablar son enlaces discretos del tema.
  // Todas las pantallas de tema están en el mismo DOM (ocultas) para que los ids de siempre sigan existiendo; sólo se ve la que se eligió.
  const fila = (id, titulo, detalle, onclick) => h('button', { type: 'button', class: 'fila', id, onclick }, h('span', { class: 'fila-titulo' }, titulo), h('span', { class: 'fila-detalle' }, detalle));
  const enlace = (id, texto, onclick) => h('button', { type: 'button', class: 'discreto', id, onclick }, texto);
  const lecciones = (grupo) => enlace(`lecciones-${[grupo].flat()[0]}`, 'Lecciones de este tema', () => consulta.abrir({ grupo }));
  const TEMAS = {
    preposiciones: { titulo: 'Preposiciones', detalle: 'mit dem Bus, zum Arzt, ins Kino', id: 'tema-preposiciones', cuerpo: () => [
      fila('practicar', `Piezas (${TAM_SERIE})`, leccionVista ? 'Elige la pieza que cabe. Mezcla todas.' : 'Mezcla todas. Hoy: primero, la lección de 30 s.', () => (leccionVista ? practica() : leccion({ primera: true }))),
      fila('caso-dativ', 'Solo Dativ', 'aus, bei, mit, nach, seit, von, zu…', () => caso.abrir('dativ')),
      fila('caso-akkusativ', 'Solo Akkusativ', 'durch, für, gegen, ohne, um', () => caso.abrir('akkusativ')),
      fila('caso-mezcla', 'Dativ y Akkusativ juntos', '¿Con cuál va?', () => caso.abrir('mezcla')),
      fila('caso-dos-vias', 'Dos vías: ¿hay movimiento?', 'in, an, auf… (dónde / adónde)', () => moldes.abrir('donde')),
      h('p', { id: 'progreso', class: 'dato', role: 'status' }, motor.state().stats.answered ? `Llevas ${motor.state().stats.answered} respuestas, ${motor.state().stats.correct} acertadas.` : 'Aún no has practicado. Una serie dura 2–3 minutos.'),
      h('p', { id: 'caso-estado', class: 'dato', role: 'status' }), h('p', { id: 'hablar-estado-piezas', class: 'dato', role: 'status' }),
      enlace('sprint', `Sprint de ${TAM_SPRINT} piezas`, () => sprint.listo()), enlace('hablar-piezas', 'Decir las frases en voz alta', () => hablar.abrir('piezas')), lecciones(['preps', 'casos'])] },
    verbos: { titulo: 'Verbos', detalle: 'Dativ o Akkusativ, pasado, conjugar', id: 'tema-verbos', cuerpo: () => [
      fila('verbos-dativ', 'Verbos: Dativ o Akkusativ', '¿Wem? → Dativ · ¿Wen? / ¿Was? → Akkusativ', () => verbos.abrir()),
      fila('pasado-practicar', `Pasado (${TAM_SERIE})`, 'habe o bin + participio', () => pasado.abrir('serie')),
      fila('pasado-conjugar', 'Conjugar un verbo completo', 'ich, du, er… en presente y pasado', () => pasado.abrir('conjugar')),
      fila('moldes-pasado', 'Moldes de pasado', 'habe/bin … participio', () => moldes.abrir('pasado')),
      h('p', { id: 'verbos-estado', class: 'dato', role: 'status' }), h('p', { id: 'pasado-estado', class: 'dato', role: 'status' }), h('p', { id: 'hablar-estado-pasado', class: 'dato', role: 'status' }),
      enlace('sprint-pasado', 'Sprint de pasado (20)', () => pasado.abrir('sprint')), enlace('hablar-pasado', 'Decir frases de pasado en voz alta', () => hablar.abrir('pasado')), lecciones('pasado')] },
    sustantivos: { titulo: 'Sustantivos', detalle: 'der, die, das · artículos y adjetivos', id: 'tema-sustantivos', cuerpo: () => [
      fila('genero-terminaciones', 'Terminaciones', '-ung → die, -chen → das…', () => genero.abrir('terminaciones')),
      fila('genero-sustantivos', 'Sustantivos y excepciones', '¿der, die o das?', () => genero.abrir('sustantivos')),
      fila('decl-articulo', 'Artículos: der, den, dem', '¿Qué forma pide el caso?', () => declinacion.abrir('articulo')),
      fila('decl-adjetivo', 'Adjetivos: -e, -en, -er', 'La terminación según lo que va antes', () => declinacion.abrir('adjetivo')),
      h('p', { id: 'declinacion-estado', class: 'dato', role: 'status' }), h('p', { id: 'genero-estado', class: 'dato', role: 'status' }),
      enlace('decl-mezcla', 'Mezcla de artículos y adjetivos (12)', () => declinacion.abrir('mezcla')), enlace('sprint-declinacion', 'Sprint de artículos y adjetivos (20)', () => declinacion.abrir('sprint')),
      enlace('genero-lista-btn', 'Lista de terminaciones', () => genero.abrir('terminaciones', { lista: true })), lecciones('genero')] },
    frases: { titulo: 'Frases', detalle: 'Orden de la oración y conectores', id: 'tema-frases', cuerpo: () => [
      fila('orden-clasificar', 'Clasificar: ¿verbo 2.º o al final?', 'Principal o subordinada', () => orden.abrir('clasificar')),
      fila('orden-mover', 'Mover inicio: la misma frase', 'El verbo siempre 2.º', () => orden.abrir('mover')),
      fila('moldes-conectores', 'Moldes: weil · denn · deshalb', 'Un marco, un hueco', () => moldes.abrir('conectores')),
      h('p', { id: 'orden-estado', class: 'dato', role: 'status' }), h('p', { id: 'moldes-estado', class: 'dato', role: 'status' }), h('p', { id: 'hablar-estado-moldes', class: 'dato', role: 'status' }),
      enlace('sprint-orden', 'Sprint de Orden (20)', () => orden.abrirSprint()), enlace('hablar-moldes', 'Decir frases de moldes en voz alta', () => hablar.abrir('moldes')), lecciones('orden')] },
  };
  const abrirTema = (t) => mostrar(`tema-${t}`, () => pintarInicio(t));
  function pintarInicio(tema = null) {
    const todo = !!win.__gruposAbiertos;   // las herramientas de auditoría (Chromium) ven todo a la vez
    const r = mazo.resumen();
    const enInicio = !tema || todo;
    raiz.append(
      h('header', { class: 'marca-app' }, h('span', { class: 'logo', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')), h('div', {}, h('h1', {}, tema && !todo ? TEMAS[tema].titulo : 'Deutschraum Gym'), h('p', { class: 'lema' }, tema && !todo ? TEMAS[tema].detalle : 'Alemán que te sale solo'))),
      h('div', { class: 'inicio-principal', hidden: !enInicio },
        sugerencia(),
        h('div', { class: 'temas', role: 'group', 'aria-label': 'Elegir qué practicar' }, Object.entries(TEMAS).map(([k, t]) => h('button', { type: 'button', class: 'tema-tile', id: t.id, onclick: () => abrirTema(k) }, h('span', { class: 'fila-titulo' }, t.titulo), h('span', { class: 'fila-detalle' }, t.detalle)))),
        h('div', { class: 'fila-discreta' },
          h('button', { type: 'button', class: 'discreto', id: 'abrir-mazo', onclick: () => mazoUI.abrir() }, 'Mazo ', h('span', { id: 'mazo-estado', role: 'status' }, r.paraRepasar ? `(${r.paraRepasar})` : '(vacío)')),
          h('button', { type: 'button', class: 'discreto', id: 'consulta-btn', onclick: () => consulta.abrir() }, 'Consulta'),
          h('button', { type: 'button', class: 'discreto', id: 'progreso-btn', onclick: () => progreso.pantalla() }, 'Mi progreso')),
        h('p', { id: 'consulta-estado', class: 'dato', role: 'status' }), h('p', { id: 'estado', class: 'dato', role: 'status', 'aria-live': 'polite' }),
        h('button', { id: 'instalar', type: 'button', class: 'secundario', hidden: true }, 'Instalar en el celular')),
      ...Object.entries(TEMAS).map(([k, t]) => h('section', { class: 'tema-pantalla', id: `tp-${k}`, 'aria-label': t.titulo, hidden: !(todo || tema === k) },
        tema === k && !todo ? boton('← Volver', () => inicio(), 'enlace', { id: 'tema-volver', 'aria-label': 'Volver al inicio' }) : null,
        h('div', { class: 'filas' }, t.cuerpo()))),
    );
  }
  function inicio({ empujar = true } = {}) { mostrar('inicio', () => pintarInicio(), { empujar }); }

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
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance de la serie', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': pos, 'aria-valuetext': `${pos} de ${total}` }, h('span', { style: `width:${Math.round((100 * pos) / total)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          h('p', { class: 'frase', lang: 'de' }, antes, h('span', { class: 'junto' }, hueco, despues.match(/^[.,!?;:]*/)[0]), despues.replace(/^[.,!?;:]*/, '')),
          h('p', { class: 'traduccion', lang: 'es' }, v.translation),
          h('p', { class: 'pista', lang: 'es' }, v.hint)),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); // el lector de pantalla lee la frase nueva
  }

  function responder(elegida, it, opciones, panel, hueco) {
    const correcta = elegida === it.answer;
    const r = sesion.answer(elegida); esperando = false;
    if (!correcta) app.alFallar(it, 'piezas');
    if (modo === 'sprint') racha = correcta ? racha + 1 : 0;
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    const barra = raiz.querySelector('#barra');
    const siguiente = boton(sesion.done() ? 'Ver resultado' : 'Siguiente', pintarEjercicio, 'primario', { id: 'siguiente' });
    barra.replaceChildren(siguiente);
    panel.replaceChildren();
    panel.classList.add(correcta ? 'acierto' : 'fallo');
    const tiempo = modo === 'sprint' && r.ms != null ? ` · ${segundos(r.ms)}` : '';
    if (correcta) {
      agregar(panel, h('p', { class: 'veredicto' }, `✓ Richtig${tiempo}`), h('p', {}, h('span', { lang: 'de', class: 'de' }, it.answer), ' = ', it.hint.replace(/^Pista: «|»$/g, '')), anatomia(h, it),
        modo === 'sprint' && r.ms != null ? h('p', { class: 'dato' }, r.ms <= motor.cfg.fastMs ? 'Rápido.' : `Correcta. La meta es contestar en menos de ${segundos(motor.cfg.fastMs)}; con práctica baja.`) : null);
    } else if (modo === 'sprint') {
      agregar(panel, h('p', { class: 'veredicto' }, `✗ No es esa${tiempo}`), h('div', { class: 'feedback' }, textoFeedback(it, elegida, ctx).split('\n').map((l) => h('p', {}, conAleman(h, l)))), anatomia(h, it));
    } else {
      const lineas = textoFeedback(it, elegida, ctx).split('\n'), decisivo = PASO_DECISIVO[diagnosticar(it, elegida).tipo];
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, lineas.map((l) => h('p', {}, conAleman(h, l)))),
        anatomia(h, it),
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
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const porcentaje = sm.answered ? Math.round((100 * sm.correct) / sm.answered) : 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Serie terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(sm.answered ? sm.correct / sm.answered : null).nivel === 'alto' && resumenSprint(sm.log, { fastMs: motor.cfg.fastMs }).mediaMs <= motor.cfg.fastMs ? confeti(h) : null,
        anillo(h, sm.answered ? sm.correct / sm.answered : 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(sm.answered ? sm.correct / sm.answered : null).texto),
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
  app.cargarOrden = cargarOrden || (() => Promise.reject(new Error('sin cargador de orden'))); app.cargarMoldes = cargarMoldes || (() => Promise.reject(new Error('sin cargador de moldes'))); app.cargarVerbos = cargarVerbos || (() => Promise.reject(new Error('sin cargador de verbos'))); app.semilla = semilla; app.alMostrar = (f) => alMostrarFns.push(f);
  app.cargarPasado = cargarPasado || (() => Promise.reject(new Error('sin cargador de pasado')));
  app.cargarDeclinacion = cargarDeclinacion || (() => Promise.reject(new Error('sin cargador de declinación')));
  app.cargarConsulta = cargarConsulta || (() => Promise.reject(new Error('sin cargador de consulta')));
  app.cargarCaso = cargarCaso || (() => Promise.reject(new Error('sin cargador de caso')));
  app.cargarHablar = cargarHablar || (() => Promise.reject(new Error('sin cargador de hablar')));
  app.voz = voz || vozDelNavegador(win);   // la voz del sistema (en las pruebas se inyecta una simulada)
  app.cargarGenero = cargarGenero || (() => Promise.reject(new Error('sin cargador de género')));
  app.mazo = mazo; app.alFallar = (it, tema) => { mazo.agregar(it, tema).catch(() => { /* un fallo al guardar el mazo no interrumpe la práctica */ }); };
  const sprint = crearSprint(app), progreso = crearProgreso(app), orden = crearOrden(app), moldes = crearMoldes(app), verbos = crearVerbos(app), genero = crearGenero(app), pasado = crearPasado(app); app.orden = orden; app.moldes = moldes; app.verbos = verbos; app.genero = genero; app.pasado = pasado;
  const mazoUI = crearMazoUI(app); app.mazoUI = mazoUI;
  const hablar = crearHablar(app); app.hablar = hablar;
  const caso = crearCaso(app); app.caso = caso;
  const declinacion = crearDeclinacion(app); app.declinacion = declinacion;
  const consulta = crearConsulta(app); app.consulta = consulta;

  Object.defineProperty(api, 'ultimoOrden', { get: () => app.ultimoOrden }); Object.defineProperty(api, 'ultimoMolde', { get: () => app.ultimoMolde });
  inicio({ empujar: false });
  if (win.__gruposAbiertos) win.__dg = api;   // sólo las herramientas de auditoría (Chromium): abren pantallas de lección sin botón
  return Object.assign(api, { inicio, leccion, practica, empezarSprint, storage, orden, moldes, verbos, genero, pasado, mazo, mazoUI, hablar, caso, declinacion, consulta });
}
