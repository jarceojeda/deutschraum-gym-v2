// Modo «Pasado» (T7): Perfekt para hablar. Tres usos con el mismo motor y la misma pantalla de práctica:
//  · Practicar (series de 10 mezcladas): la pieza auxiliar + participio, el auxiliar, el participio, los 7 verbos cortos y el gerundio (presente + gerade).
//  · Conjugar un verbo completo: presente y Perfekt (o Präteritum) de las 6 personas; al final, la ficha del verbo.
//  · Sprint de Pasado: 20 elecciones cronometradas y sin reintentos, con historial y comparación.
// Los Moldes de pasado viven en ui/moldes.js (tercer uso). Lo que se falla entra al mazo personal (app.alFallar).
// Pantallas: pasado-leccion (la 1.ª vez, reabrible) → pasado-practica → pasado-resumen; pasado-verbos (elegir verbo); pasado-sprint-listo → pasado-sprint-resumen.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, pasoDecisivo } from '../pasado/diagnostico.js';
import { verbosParaConjugar, elegirVerbo, fichaVerbo, TAM_SERIE, TAM_SPRINT, GRUPOS } from '../pasado/ruta.js';
import { conAleman, agregar } from './dom.js';
import { anillo, confeti } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';
import { resumenSprint, segundos, guardarSprint, leerHistorial, mejorMedia, comparar } from '../piezas/sprint.js';

export const FAST_FRASES = 5000, FAST_CONJUGAR = 4000;   // elección mía, sin datos (las opciones de frase son más largas)
export const CLAVE_HISTORIAL_PASADO = 'sprint-pasado:historial';
const CLAVES = { frases: 'dg.pasado', conjugar: 'dg.pasado-conjugar' };
const CLAVE_LECCION = (id) => `pasado:leccion-vista:${id}`;
const ROTULO = {
  pieza: 'Al hablar, el pasado es Perfekt: habe/bin + participio', aux: '¿Me muevo o cambio de estado? → bin; si no, habe', participio: '¿Lleva ge-? Mira el verbo',
  siete: 'Estos 7 verbos van solos en Präteritum', gerundio: '¿Ahora mismo? En alemán no hay gerundio',
  'conj-pres': 'Conjuga el presente', 'conj-perfekt': 'Conjuga el Perfekt: auxiliar + participio', 'conj-pret': 'Conjuga el Präteritum, sin habe/bin',
};

export function crearPasado(app) {
  const { h, raiz, doc, boton, mostrar, almacen, ahora } = app;
  let datos = null, porId = null, storage = null, sesion = null, modo = 'serie', verbo = null, lista = [], vistas = {}, esperando = false, racha = 0, hechas = null;
  const motores = {};

  async function preparar() {
    if (datos) return;
    const d = await app.cargarPasado();
    storage = await crearAlmacenMotor(almacen);
    for (const L of d.leccion) vistas[L.id] = !!(await almacen.get(CLAVE_LECCION(L.id)));
    porId = new Map([...d.ejercicios, ...d.conjugar].map((e) => [e.id, e])); lista = verbosParaConjugar(d.conjugar); datos = d;
  }
  const motorDe = (u) => motores[u] || (motores[u] = createEngine({
    data: u === 'frases' ? datos.ejercicios : datos.conjugar, storage, key: CLAVES[u], clock: { now: ahora }, config: { fastMs: u === 'frases' ? FAST_FRASES : FAST_CONJUGAR },
    rng: app.semilla == null ? Rng.create() : Rng.create(app.semilla),
  }));
  const fastDe = () => (modo === 'conjugar' ? FAST_CONJUGAR : FAST_FRASES);

  async function abrir(que, { soloLeccion = false } = {}) {
    modo = que;
    try { await preparar(); } catch { const e = raiz.querySelector('#pasado-estado'); if (e) e.textContent = 'No pude cargar el pasado. Conéctate una vez para descargarlo.'; return; }
    const id = que === 'conjugar' ? 'lec-conjugar' : 'lec-pasado';
    if (soloLeccion || !vistas[id]) { leccion(id, { primera: !soloLeccion, despues: que }); return; }
    siguiente(que);
  }
  const siguiente = (que) => { if (que === 'conjugar') elegirVerboPantalla(); else if (que === 'sprint') sprintListo(); else empezarSerie(); };
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };
  app.alMostrar((nombre) => { if (sesion && nombre !== 'pasado-practica') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  // ---------- lección (≤ 30 s) ----------
  function leccion(id, { primera, despues }) {
    const L = datos.leccion.find((x) => x.id === id);
    mostrar('pasado-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, id === 'lec-conjugar' ? 'Conjugar en pasado' : 'Pasado para hablar')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          L.contraste ? h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))) : null,
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          vistas[id] = true; almacen.set(CLAVE_LECCION(id), true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          siguiente(despues || 'serie');
        }, 'primario', { id: 'a-practicar-pasado' })),
      );
    });
  }

  // ---------- elegir el verbo que se conjuga ----------
  function elegirVerboPantalla() {
    const estado = motorDe('conjugar').state().items, sugerido = elegirVerbo(lista, estado);
    mostrar('pasado-verbos', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Conjugar un verbo')),
        h('section', { class: 'tarjeta' },
          h('p', {}, 'Presente y pasado de las 6 personas (ich, du, er, wir, ihr, sie), con el auxiliar y el participio. Una serie son 12 toques.'),
          boton(`Siguiente: ${sugerido.lema}`, () => empezarConjugar(sugerido), 'primario', { id: 'conjugar-sugerido', 'aria-label': `Conjugar ${sugerido.lema}, el verbo menos practicado` }),
          h('p', { class: 'dato' }, 'Es el verbo que menos has practicado. O elige otro:')),
        ...Object.entries(GRUPOS).map(([g, titulo]) => h('section', { class: 'tarjeta', 'aria-labelledby': `g-${g}` },
          h('h2', { id: `g-${g}` }, titulo),
          h('div', { class: 'opciones', role: 'group', 'aria-label': titulo }, lista.filter((v) => v.grupo === g).map((v) =>
            boton([h('span', { lang: 'de', class: 'de' }, v.lema), h('span', { class: 'dato' }, ` · ${v.glosa}`)], () => empezarConjugar(v), 'secundario', { 'data-verbo': v.lema }))))),
      );
    });
  }
  function empezarConjugar(v) {
    modo = 'conjugar'; verbo = v;
    sesion = motorDe('conjugar').startSession({ modules: ['verben'], kind: 'ids', ids: v.ids, size: v.ids.length, mode: 'touch' });
    if (!sesion.length()) { sesion = null; app.inicio(); return; }
    mostrar('pasado-practica', pintar);
  }

  // ---------- series mezcladas y Sprint ----------
  function empezarSerie() {
    modo = 'serie'; verbo = null;
    sesion = motorDe('frases').startSession({ modules: ['verben'], size: TAM_SERIE, mode: 'touch' });
    if (!sesion.length()) { sesion = null; app.inicio(); return; }
    mostrar('pasado-practica', pintar);
  }
  function sprintListo() {
    modo = 'sprint';
    mostrar('pasado-sprint-listo', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Sprint de Pasado')),
        h('section', { class: 'tarjeta' },
          h('p', {}, `${TAM_SPRINT} elecciones: la pieza de pasado, el auxiliar, el participio, los 7 cortos y el gerundio. Se mide cuánto demoras en cada una.`),
          h('p', {}, 'Contesta lo más rápido que puedas, pero sin adivinar: la meta es acertar y que te salga solo. Ver la explicación después no cuenta como tiempo.'),
          h('p', { class: 'dato' }, 'Si sales a la mitad, ese Sprint no se guarda.')),
        h('div', { class: 'barra' }, boton('Empezar el Sprint', empezarSprint, 'primario', { id: 'empezar-sprint-pasado' })));
    });
  }
  function empezarSprint() {
    modo = 'sprint'; verbo = null; racha = 0;
    sesion = motorDe('frases').startSession({ modules: ['verben'], size: TAM_SPRINT, mode: 'touch', retries: false });
    if (!sesion.length()) { sesion = null; app.inicio(); return; }
    mostrar('pasado-practica', pintar);
  }

  // ---------- pregunta ----------
  function pintar() {
    if (!sesion) return;
    if (sesion.done()) { cerrar(); return; }
    const v = sesion.view(), it = porId.get(v.id), total = sesion.length(), pos = sesion.position() + 1, fraccion = pos / total;
    esperando = true; raiz.replaceChildren();
    const nombre = modo === 'sprint' ? 'Sprint de Pasado' : modo === 'conjugar' ? verbo.lema : 'Pasado', etiqueta = `${nombre} · ${pos} / ${total}`;
    const [pre, post] = v.prompt.split('___');
    const hueco = h('span', { class: 'hueco', role: 'img', 'aria-label': 'hueco' }, '___');
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const opciones = h('div', { class: 'opciones', role: 'group', 'aria-label': 'Elige lo que cabe en el hueco' }, v.options.map((o) => boton(o, () => responder(o, it, panel, hueco), 'opcion', { lang: 'de', 'data-opcion': o })));
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance de la práctica', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          h('p', { class: 'dato rotulo', id: 'pasado-rotulo' }, ROTULO[it.meta.clase]),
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
    if (modo === 'sprint') racha = correcta ? racha + 1 : 0;
    if (!correcta && app.alFallar) app.alFallar(it, 'pasado');
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    raiz.querySelector('#barra').replaceChildren(boton(sesion.done() ? 'Ver resultado' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    if (correcta) {
      agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), h('p', {}, conAleman(h, it.explanation)),
        modo === 'sprint' && r.ms != null ? h('p', { class: 'dato' }, r.ms <= FAST_FRASES ? 'Rápido.' : `Correcta. La meta es contestar en menos de ${segundos(FAST_FRASES)}; con práctica baja.`) : null);
    } else {
      const decision = datos.decision.find((d) => d.id === `dec-${it.meta.rutina}`), decisivo = pasoDecisivo(it, elegida);
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es esa'),
        h('div', { class: 'feedback' }, textoFeedback(it, elegida, { feedback: datos.feedback, decision }).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        h('div', { class: 'rutina' }, h('h2', {}, `Tu rutina de ${decision.pasos.length} preguntas`),
          h('ol', {}, decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled && modo !== 'sprint' ? h('p', { class: 'dato' }, 'Este hueco volverá a salir en unos momentos.') : null);
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function cerrar() { hechas = sesion.finish(); sesion = null; esperando = false; if (modo === 'sprint') { app.sprintPasadoListo = resumenSprintPantalla(hechas); return; } resumen(hechas); }

  // ---------- resumen de una serie (y la ficha del verbo si se conjugó) ----------
  function resumen(sm) {
    const r = resumenSprint(sm.log, { fastMs: fastDe() }), p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'pasado-resumen'; raiz.dataset.pantalla = 'pasado-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    const ficha = modo === 'conjugar' && verbo ? fichaVerbo(datos.conjugar, verbo.lema) : null;
    app.ultimoPasado = { modo, ...sm, mediaMs: r.mediaMs };
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Práctica terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= fastDe() ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        r.mediaMs != null ? h('p', { class: 'dato', id: 'pasado-media' }, `Tiempo medio: ${segundos(r.mediaMs)}`) : null,
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.prompt.replace('___', e.answer)), ' — ', h('span', { class: 'es' }, e.translation)))), h('p', { class: 'dato' }, 'Estos huecos ya están en tu mazo personal, con repaso espaciado.')) : h('p', {}, 'Ningún hueco fallado en esta práctica.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      ...(ficha ? [tablaFicha(ficha)] : []),   // (raiz.append convierte null en el texto «null»)
      h('div', { class: 'barra' }, boton(modo === 'conjugar' ? 'Otro verbo' : 'Otra práctica', () => (modo === 'conjugar' ? elegirVerboPantalla() : empezarSerie()), 'primario', { id: 'otra' }), falladas.length ? boton('Ir a mi mazo', () => app.mazoUI.abrir(), 'secundario', { id: 'ir-mazo' }) : null, boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  function tablaFicha(f) {
    return h('section', { class: 'tarjeta', 'aria-labelledby': 'ficha-t', id: 'ficha-verbo' },
      h('h2', { id: 'ficha-t' }, 'La ficha de ', h('span', { lang: 'de', class: 'de' }, f.lema), h('span', { class: 'dato' }, ` · ${f.glosa}`)),
      h('table', { class: 'ficha' },
        h('caption', { class: 'dato' }, f.tipoPasado === 'Perfekt' ? 'Presente y Perfekt: cambia el auxiliar, el participio queda igual.' : 'Präteritum: va solo, sin habe/bin.'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Persona'), f.filas[0].presente != null ? h('th', { scope: 'col' }, 'Presente') : null, h('th', { scope: 'col' }, f.tipoPasado))),
        h('tbody', {}, f.filas.map((x) => h('tr', {}, h('th', { scope: 'row', lang: 'de' }, x.persona), x.presente != null ? h('td', { lang: 'de' }, x.presente) : null, h('td', { lang: 'de' }, x.pasado))))));
  }

  // ---------- resumen del Sprint (cronometrado, con historial) ----------
  async function resumenSprintPantalla(sm) {
    const r = resumenSprint(sm.log, { fastMs: FAST_FRASES });
    let previo = [], saveError = !!sm.saveError;
    try { previo = await leerHistorial(almacen, CLAVE_HISTORIAL_PASADO); await guardarSprint(almacen, r, ahora, { clave: CLAVE_HISTORIAL_PASADO }); } catch { saveError = true; }
    const comp = comparar(r, previo), mejor = mejorMedia(previo), limite = segundos(FAST_FRASES);
    raiz.replaceChildren(); app.pantalla = 'pasado-sprint-resumen'; raiz.dataset.pantalla = 'pasado-sprint-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    app.ultimoSprintPasado = r;
    const linea = (l, extra) => { const e = porId.get(l.id); return h('li', {}, h('span', { lang: 'de', class: 'de' }, e.prompt.replace('___', e.answer)), ' — ', h('span', { class: 'es' }, e.translation), extra ? h('span', { class: 'dato' }, ` (${extra})`) : null); };
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Sprint de Pasado terminado')),
      h('section', { class: 'tarjeta resultado' },
        r.n && r.aciertos / r.n >= 0.9 && r.mediaMs != null && r.mediaMs <= FAST_FRASES ? confeti(h) : null,
        anillo(h, r.n ? r.aciertos / r.n : 0, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'gran', id: 'sprint-aciertos' }, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'mensaje' }, mensajeResultado(r.n ? r.aciertos / r.n : null).texto),
        h('dl', { class: 'cifras' },
          h('div', {}, h('dt', {}, 'Tiempo medio'), h('dd', { id: 'sprint-media' }, segundos(r.mediaMs))),
          h('div', {}, h('dt', {}, 'Racha más larga'), h('dd', { id: 'sprint-racha' }, `${r.racha} seguidas`)),
          h('div', {}, h('dt', {}, `Correctas en menos de ${limite}`), h('dd', { id: 'sprint-rapidas' }, `${r.rapidas} de ${r.n}`))),
        comp ? h('p', { id: 'sprint-comparacion' }, comp.difMs === 0 ? 'Igual de rápido que tu Sprint de Pasado anterior.' : comp.difMs < 0 ? `${segundos(-comp.difMs)} más rápido que tu Sprint de Pasado anterior (${segundos(comp.anteriorMs)}).` : `Esta vez demoraste ${segundos(comp.difMs)} más que en tu Sprint de Pasado anterior (${segundos(comp.anteriorMs)}). Es normal que varíe.`)
          : h('p', { class: 'dato', id: 'sprint-comparacion' }, 'Es tu primer Sprint de Pasado: queda como punto de partida.'),
        mejor != null ? h('p', { class: 'dato' }, `Tu mejor tiempo medio con 90 % o más de aciertos: ${segundos(mejor)}.`) : null,
        r.falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, r.falladas.map((l) => linea(l)))) : h('p', {}, 'No fallaste ninguna.'),
        r.lentas.length ? h('div', {}, h('h2', {}, `Correctas que puedes afinar (más de ${limite})`), h('ul', { class: 'ejemplos' }, r.lentas.slice(0, 5).map((l) => linea(l, segundos(l.ms))))) : null,
        saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Haz una copia de seguridad desde «Mi progreso».') : null),
      h('div', { class: 'barra' }, boton('Otro Sprint', sprintListo, 'primario', { id: 'otro-sprint-pasado' }), boton('Mi progreso', () => app.progreso(), 'secundario', { id: 'ver-progreso' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
    return r;
  }

  /** Para «Mi progreso»: tiempos y dominio de cada uso (carga el contenido si hace falta). */
  async function progreso() {
    await preparar();
    return [
      { id: 'frases', nombre: 'Pasado · piezas, auxiliar y participio', fastMs: FAST_FRASES, ...motorDe('frases').latencia(datos.ejercicios.map((e) => e.id)) },
      { id: 'conjugar', nombre: 'Pasado · conjugar', fastMs: FAST_CONJUGAR, ...motorDe('conjugar').latencia(datos.conjugar.map((e) => e.id)) },
    ];
  }
  const historialSprint = () => leerHistorial(almacen, CLAVE_HISTORIAL_PASADO);
  return { abrir, motorDe, progreso, historialSprint, get listo() { return !!datos; } };
}
