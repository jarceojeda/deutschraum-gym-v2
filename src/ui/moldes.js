// Modo «Moldes» (T5): un marco fijo con un hueco que varía. Series de 8 con el MISMO marco y, al final, el intercalado de los marcos que se confunden
// (wo/wohin; weil/denn/deshalb). Dos usos, cada uno con su progreso (dg.moldes-donde / dg.moldes-conectores) y su minilección de ≤ 30 s.
// Pantallas: moldes-leccion (la 1.ª vez por uso, reabrible) → moldes-practica (bloques + mezcla) → moldes-resumen.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { textoFeedback, diagnosticar, PASO_DECISIVO } from '../moldes/diagnostico.js';
import { armarRuta, elegirGrupo } from '../moldes/ruta.js';
import { conAleman, agregar } from './dom.js';
import { anillo, confeti } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';
import { resumenSprint, segundos } from '../piezas/sprint.js';
import { unirResumenes } from './orden.js';

export const USOS = {
  donde: { clave: 'dg.moldes-donde', modulo: 'praepositionen', fastMs: 4000, nombre: 'Dónde y adónde', titulo: '¿Dónde? ¿Adónde?', leccion: 'lec-moldes-donde', decision: 'dec-moldes-donde' },
  pasado: { clave: 'dg.moldes-pasado', modulo: 'verben', fastMs: 6000, nombre: 'Pasado: habe/bin … participio', titulo: 'El participio va al final', leccion: 'lec-moldes-pasado', decision: 'dec-moldes-pasado' },   // el hueco lleva complemento + participio: hay que leer 4 opciones largas
  conectores: { clave: 'dg.moldes-conectores', modulo: 'konnektoren', fastMs: 6000, nombre: 'weil · denn · deshalb', titulo: 'El conector manda el verbo', leccion: 'lec-moldes-conectores', decision: 'dec-moldes-conectores' },   // hay que leer 3 cláusulas: más tiempo para «rápido»
};
const CLAVE_LECCION = (uso) => `moldes:leccion-vista:${uso}`;

export function crearMoldes(app) {
  const { h, raiz, doc, boton, mostrar, almacen, ahora } = app;
  let datos = null, porId = null, storage = null, sesion = null, uso = 'donde', etapas = [], etapa = 0, hechas = [], esperando = false;
  const vistas = {}, motores = {};

  async function preparar() {
    if (datos) return;
    const d = await app.cargarMoldes();
    storage = await crearAlmacenMotor(almacen);
    for (const u of Object.keys(USOS)) vistas[u] = !!(await almacen.get(CLAVE_LECCION(u)));
    porId = new Map([...d.donde, ...d.conectores, ...d.pasado].map((e) => [e.id, e])); datos = d;
  }
  const motorDe = (u) => motores[u] || (motores[u] = createEngine({
    data: datos[u], storage, key: USOS[u].clave, clock: { now: ahora }, config: { fastMs: USOS[u].fastMs },
    rng: app.semilla == null ? Rng.create() : Rng.create(app.semilla),
  }));
  const marcosDe = (u) => datos.marcos.filter((m) => m.grupo.startsWith(`${u}-`));
  const idsPorMarco = (u) => { const por = new Map(); for (const e of datos[u]) { if (!por.has(e.meta.marco)) por.set(e.meta.marco, []); por.get(e.meta.marco).push(e.id); } return por; };
  const gruposDe = (u) => { const g = new Map(); for (const m of marcosDe(u)) { if (!g.has(m.grupo)) g.set(m.grupo, { grupo: m.grupo, marcos: [] }); g.get(m.grupo).marcos.push(m.id); } return [...g.values()]; };

  async function abrir(u, { soloLeccion = false } = {}) {
    uso = u;
    try { await preparar(); } catch { const e = raiz.querySelector(uso === 'pasado' ? '#pasado-estado' : uso === 'donde' ? '#caso-estado' : '#moldes-estado'); if (e) e.textContent = 'No pude cargar los moldes. Conéctate una vez para descargarlos.'; return; }
    if (soloLeccion || !vistas[uso]) leccion({ primera: !soloLeccion }); else empezar();
  }
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };
  app.alMostrar((nombre) => { if (sesion && nombre !== 'moldes-practica') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  // ---------- lección (≤ 30 s) ----------
  function leccion({ primera }) {
    const L = datos.leccion.find((x) => x.id === USOS[uso].leccion);
    mostrar('moldes-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, USOS[uso].titulo)),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))),
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          vistas[uso] = true; almacen.set(CLAVE_LECCION(uso), true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          empezar();
        }, 'primario', { id: 'a-practicar-moldes' })),
      );
    });
  }

  // ---------- práctica: bloques (mismo marco) y mezcla ----------
  function empezar() {
    const mot = motorDe(uso), por = idsPorMarco(uso), estado = mot.state().items;
    etapas = armarRuta(elegirGrupo(gruposDe(uso), por, estado), por, estado);
    etapa = 0; hechas = [];
    if (!abrirEtapa()) { app.inicio(); return; }
    mostrar('moldes-practica', pintar);
  }
  function abrirEtapa() {
    const e = etapas[etapa];
    sesion = motorDe(uso).startSession({ modules: [USOS[uso].modulo], kind: 'ids', ids: e.ids, size: e.ids.length, mode: 'touch' });
    return !!sesion.length();
  }
  const bloques = () => etapas.filter((e) => e.tipo === 'bloque').length;
  const antes = () => etapas.slice(0, etapa).reduce((s, e) => s + e.ids.length, 0);
  const totalRuta = () => etapas.reduce((s, e) => s + e.ids.length, 0);

  function pintar() {
    if (!sesion) return;   // doble toque mientras se cambia de etapa
    if (sesion.done()) { cerrarEtapa(); return; }
    const v = sesion.view(), it = porId.get(v.id), e = etapas[etapa], total = sesion.length(), pos = sesion.position() + 1;
    esperando = true; raiz.replaceChildren();
    const fraccion = (antes() + pos) / totalRuta();
    const etiqueta = e.tipo === 'bloque' ? `Molde ${etapa + 1} de ${bloques()} · ${pos} / ${total}` : `Moldes mezclados · ${pos} / ${total}`;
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
          h('p', { class: 'dato rotulo', id: 'molde-rotulo' }, e.tipo === 'bloque' ? 'El molde no cambia: sólo el hueco' : 'Ahora mezclados: lee el molde antes de elegir'),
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
    if (!correcta && app.alFallar) app.alFallar(it, 'moldes');
    const ultima = sesion.done() && etapa === etapas.length - 1;
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    raiz.querySelector('#barra').replaceChildren(boton(ultima ? 'Ver resultado' : sesion.done() ? 'Siguiente molde' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    const decision = datos.decision.find((d) => d.id === USOS[uso].decision);
    if (correcta) agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), h('p', {}, conAleman(h, it.explanation)));
    else {
      const dg = diagnosticar(it, elegida), decisivo = dg.paso !== undefined ? dg.paso : PASO_DECISIVO[dg.tipo];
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

  function cerrarEtapa() {
    hechas.push(sesion.finish()); sesion = null; esperando = false;
    if (etapa < etapas.length - 1) { etapa++; if (abrirEtapa()) { pintar(); return; } }
    resumen();
  }

  // ---------- resumen ----------
  function resumen() {
    const sm = unirResumenes(hechas), r = resumenSprint(sm.log, { fastMs: USOS[uso].fastMs });
    const p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'moldes-resumen'; raiz.dataset.pantalla = 'moldes-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => porId.get(id)).filter(Boolean);
    app.ultimoMolde = { uso, ...sm, mediaMs: r.mediaMs };
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Práctica terminada')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= USOS[uso].fastMs ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        r.mediaMs != null ? h('p', { class: 'dato', id: 'moldes-media' }, `Tiempo medio: ${segundos(r.mediaMs)}`) : null,
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.prompt.replace('___', e.answer)), ' — ', h('span', { class: 'es' }, e.translation))))) : h('p', {}, 'Ningún hueco fallado en esta práctica.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      h('div', { class: 'barra' }, boton('Otra práctica', empezar, 'primario', { id: 'otra' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  /** Para «Mi progreso»: tiempos y dominio de cada uso (carga el contenido si hace falta; falla si nunca se descargó y no hay red). */
  async function progreso() {
    await preparar();
    return Object.keys(USOS).map((u) => ({ id: u, nombre: USOS[u].nombre, fastMs: USOS[u].fastMs, ...motorDe(u).latencia(datos[u].map((e) => e.id)) }));
  }
  return { abrir, motorDe, progreso, get listo() { return !!datos; } };
}
