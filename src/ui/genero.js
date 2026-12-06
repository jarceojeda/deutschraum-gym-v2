// Modo «Género» (T6): elegir der / die / das. Tres botones grandes SIEMPRE en el mismo sitio, cada uno con color + forma + palabra.
// Dos rutas: «Terminaciones» (un bloque por terminación de la lista cerrada —el molde «-ung → die»— y luego mezcladas) y «Sustantivos»
// (excepciones y palabras sin pista: se aprende la pieza entera). Lo que se falla pasa al mazo personal. Motor aparte: dg.genero.
// Pantallas: genero-leccion (la 1.ª vez, reabrible) → genero-practica → genero-resumen; genero-lista = la lista cerrada con sus reglas y excepciones.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../genero/diagnostico.js';
import { armarRuta, elegirGrupo } from '../moldes/ruta.js';
import { conAleman, agregar } from './dom.js';
import { anillo, confeti, chipArticulo } from './visual.js';
import { GENERO, mensajeResultado } from '../piezas/formato.js';
import { resumenSprint, segundos } from '../piezas/sprint.js';
import { unirResumenes } from './orden.js';

export const FAST_MS = 4000, TAM_BLOQUE = 5, TAM_MEZCLA = 10, TAM_SUSTANTIVOS = 10;
const CLAVE = 'dg.genero', CLAVE_LECCION = 'genero:leccion-vista';
/** Siempre en este orden y en este sitio: el cuerpo aprende dónde está cada botón. */
export const ARTICULOS = [['der', GENERO.m], ['die', GENERO.f], ['das', GENERO.n]];

export function crearGenero(app) {
  const { h, raiz, doc, boton, mostrar, almacen, ahora } = app;
  let datos = null, porId = null, storage = null, motor = null, sesion = null, vista = false, esperando = false;
  let ruta = 'terminaciones', etapas = [], etapa = 0, hechas = [];

  async function preparar() {
    if (datos) return;
    const d = await app.cargarGenero();
    storage = await crearAlmacenMotor(almacen); vista = !!(await almacen.get(CLAVE_LECCION));
    porId = new Map(d.ejercicios.map((e) => [e.id, e])); datos = d;
  }
  const motorDe = () => motor || (motor = createEngine({ data: datos.ejercicios, storage, key: CLAVE, clock: { now: ahora }, config: { fastMs: FAST_MS }, rng: app.semilla == null ? Rng.create() : Rng.create(app.semilla) }));
  const termDe = (id) => datos.terminaciones.find((t) => t.id === id);
  const idsTerminacion = () => { const por = new Map(); for (const e of datos.ejercicios) if (e.meta.tipo === 'terminacion') { if (!por.has(e.meta.terminacion)) por.set(e.meta.terminacion, []); por.get(e.meta.terminacion).push(e.id); } return por; };
  const idsSustantivos = () => datos.ejercicios.filter((e) => e.meta.tipo !== 'terminacion').map((e) => e.id);
  const grupos = () => { const g = new Map(); for (const t of datos.terminaciones) { if (!g.has(t.grupo)) g.set(t.grupo, { grupo: t.grupo, marcos: [] }); g.get(t.grupo).marcos.push(t.id); } return [...g.values()]; };

  async function abrir(r, { soloLeccion = false, lista = false } = {}) {
    try { await preparar(); } catch { const e = raiz.querySelector('#genero-estado'); if (e) e.textContent = 'No pude cargar el género. Conéctate una vez para descargarlo.'; return; }
    ruta = r || ruta;
    if (lista) listaTerminaciones(); else if (soloLeccion || !vista) leccion({ primera: !soloLeccion }); else empezar();
  }
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };
  app.alMostrar((nombre) => { if (sesion && nombre !== 'genero-practica') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  // ---------- lección (≤ 30 s) ----------
  function leccion({ primera }) {
    const L = datos.leccion;
    mostrar('genero-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'El género se lee en el final')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))),
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton('Ver la lista de terminaciones', () => listaTerminaciones(), 'secundario', { id: 'ver-lista' }), boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          vista = true; almacen.set(CLAVE_LECCION, true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          empezar();
        }, 'primario', { id: 'a-practicar-genero' })),
      );
    });
  }

  // ---------- la lista cerrada: terminación → artículo, con su regla y sus excepciones ----------
  function listaTerminaciones() {
    mostrar('genero-lista', () => {
      const orden = { der: 0, die: 1, das: 2 };
      const ts = [...datos.terminaciones].sort((a, b) => orden[a.articulo] - orden[b.articulo]);
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Terminaciones fiables')),
        h('p', { class: 'dato' }, 'Una lista cerrada: son pocas y se pueden saber de memoria. Cada una dice qué artículo lleva y qué excepciones tiene.'),
        h('ul', { class: 'terminaciones', id: 'lista-terminaciones' }, ts.map((t) => {
          const g = GENERO[t.genero];
          return h('li', { class: 'terminacion', 'data-terminacion': t.id },
            h('p', { class: 'cab-term' }, h('span', { class: `chip ${g.cls}` }, h('span', { class: 'forma', 'aria-hidden': 'true' }, g.forma), h('span', { lang: 'de' }, t.articulo), h('span', { class: 'dato-chip' }, `(${g.nombre})`)), ' ', h('b', { lang: 'de', class: 'de' }, t.fin),
              t.fiabilidad === 'media' ? h('span', { class: 'dato' }, ' · casi siempre') : null),
            h('p', {}, conAleman(h, t.regla)),
            t.excepciones.length ? h('p', { class: 'dato' }, 'Excepciones: ', t.excepciones.map((e, i) => [i ? ', ' : '', h('span', { lang: 'de', class: 'de' }, e.de), ` (${e.es})`])) : h('p', { class: 'dato' }, 'Sin excepciones de uso común.'));
        })),
        h('div', { class: 'barra' }, boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
      );
    });
  }

  // ---------- práctica ----------
  function empezar() {
    const mot = motorDe(), estado = mot.state().items;
    hechas = []; etapa = 0;
    if (ruta === 'terminaciones') {
      const por = idsTerminacion();
      etapas = armarRuta(elegirGrupo(grupos(), por, estado), por, estado, { tamBloque: TAM_BLOQUE, tamMezcla: TAM_MEZCLA, mezclar: (l) => mot.rng.shuffle(l) });
    } else etapas = [{ tipo: 'sustantivos', ids: idsSustantivos(), n: TAM_SUSTANTIVOS }];
    if (!abrirEtapa()) { app.inicio(); return; }
    mostrar('genero-practica', pintar);
  }
  function abrirEtapa() {
    const e = etapas[etapa], n = e.n || e.ids.length;
    sesion = motorDe().startSession({ modules: ['artikel'], kind: 'ids', ids: e.ids, size: n, mode: 'touch' });
    return !!sesion.length();
  }
  const bloques = () => etapas.filter((e) => e.tipo === 'bloque').length;
  const tam = (e) => Math.min(e.n || e.ids.length, e.ids.length);
  const antes = () => etapas.slice(0, etapa).reduce((s, e) => s + tam(e), 0);
  const totalRuta = () => etapas.reduce((s, e) => s + tam(e), 0);

  function pintar() {
    if (!sesion) return;   // doble toque mientras se cambia de etapa
    if (sesion.done()) { cerrarEtapa(); return; }
    const v = sesion.view(), it = porId.get(v.id), e = etapas[etapa], total = sesion.length(), pos = sesion.position() + 1;
    esperando = true; raiz.replaceChildren();
    const fraccion = (antes() + pos) / totalRuta();
    const etiqueta = e.tipo === 'bloque' ? `Terminación ${etapa + 1} de ${bloques()} · ${pos} / ${total}` : e.tipo === 'mezcla' ? `Terminaciones mezcladas · ${pos} / ${total}` : `Sustantivos · ${pos} / ${total}`;
    const rotulo = e.tipo === 'bloque' ? `Todas terminan en «${termDe(e.marco).fin}»: ¿qué artículo lleva?` : e.tipo === 'mezcla' ? 'Ahora mezcladas: mira cómo termina cada palabra' : 'Mira el final; si no te da pista, recuerda la pieza entera';
    const [pre, post] = v.prompt.split('___');
    const hueco = h('span', { class: 'hueco', role: 'img', 'aria-label': 'hueco' }, '___');
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const opciones = h('div', { class: 'opciones tres', role: 'group', 'aria-label': 'Elige el artículo' },
      ARTICULOS.map(([art, g]) => boton([h('span', { class: 'forma', 'aria-hidden': 'true' }, g.forma), h('span', { class: 'art' }, art)], () => responder(art, it, panel, hueco), `opcion ${g.cls}`, { lang: 'de', 'data-opcion': art, 'aria-label': `${art}, ${g.nombre}` })));
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance de la práctica', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          h('p', { class: 'dato rotulo', id: 'genero-rotulo' }, rotulo),
          h('p', { class: 'frase', lang: 'de' }, pre, h('span', { class: 'junto' }, hueco, post)),
          h('p', { class: 'traduccion', lang: 'es' }, v.translation)),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }

  function responder(elegida, it, panel, hueco) {
    const correcta = elegida === it.answer, r = sesion.answer(elegida); esperando = false;
    if (!correcta && app.alFallar) app.alFallar(it, 'genero');
    const ultima = sesion.done() && etapa === etapas.length - 1;
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    raiz.querySelector('#barra').replaceChildren(boton(ultima ? 'Ver resultado' : sesion.done() ? 'Siguiente terminación' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    if (correcta) agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), h('p', { class: 'anatomia' }, chipArticulo(h, it)), h('p', {}, conAleman(h, it.explanation)));
    else {
      const decisivo = PASO_DECISIVO[diagnosticar(it, elegida).tipo];
      agregar(panel,
        h('p', { class: 'veredicto' }, '✗ No es ese'),
        h('div', { class: 'feedback' }, textoFeedback(it, elegida, datos).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        h('p', { class: 'anatomia' }, chipArticulo(h, it)),
        h('div', { class: 'rutina' }, h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, datos.decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))),
        r.retryScheduled ? h('p', { class: 'dato' }, 'Esta palabra volverá a salir en unos momentos.') : null,
        h('p', { class: 'dato' }, 'Quedó en tu mazo personal.'));
    }
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function cerrarEtapa() {
    hechas.push(sesion.finish()); sesion = null; esperando = false;
    if (etapa < etapas.length - 1) { etapa++; if (abrirEtapa()) { pintar(); return; } }
    resumen();
  }

  // ---------- resumen ----------
  function resumen() {
    const sm = unirResumenes(hechas), r = resumenSprint(sm.log, { fastMs: FAST_MS });
    const p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'genero-resumen'; raiz.dataset.pantalla = 'genero-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    app.ultimoGenero = { ruta, ...sm, mediaMs: r.mediaMs };
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Práctica terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= FAST_MS ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        r.mediaMs != null ? h('p', { class: 'dato', id: 'genero-media' }, `Tiempo medio: ${segundos(r.mediaMs)}`) : null,
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'),
          h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, chipArticulo(h, e), ' — ', h('span', { class: 'es' }, e.translation)))),
          h('p', { class: 'dato' }, 'Estas palabras ya están en tu mazo personal, con repaso espaciado.')) : h('p', {}, 'Ninguna palabra fallada en esta práctica.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      h('div', { class: 'barra' }, boton('Otra práctica', empezar, 'primario', { id: 'otra' }),
        falladas.length ? boton('Ir a mi mazo', () => app.mazoUI.abrir(), 'secundario', { id: 'ir-mazo' }) : null,
        boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  /** Para «Mi progreso»: tiempos y dominio de las dos rutas (carga el contenido si hace falta; falla si nunca se descargó y no hay red). */
  async function progreso() {
    await preparar();
    const m = motorDe(), term = datos.ejercicios.filter((e) => e.meta.tipo === 'terminacion').map((e) => e.id);
    return [
      { id: 'terminaciones', nombre: 'Terminaciones (-ung → die…)', fastMs: FAST_MS, ...m.latencia(term) },
      { id: 'sustantivos', nombre: 'Sustantivos y excepciones', fastMs: FAST_MS, ...m.latencia(idsSustantivos()) },
    ];
  }
  return { abrir, motorDe, progreso, get listo() { return !!datos; } };
}
