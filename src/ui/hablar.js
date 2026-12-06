// Modo «Hablar» (T8 · DISEÑO P8): oír el modelo, decirlo en voz alta y autoevaluarse. Sin reconocimiento de voz: no se graba ni se guarda audio; lo que la persona dice de sí misma es lo que vale.
// Reutiliza las frases de Piezas, Moldes y Pasado (con el hueco ya lleno). Cada serie son 8 frases (2–5 min). Dos formas:
//  · Con voz: oyes el modelo, la dices, y tocas «me salió solo», «con esfuerzo» o «no me salió». Alimenta el motor (dg.hablar-<origen>) SIN tiempos: nunca hay «dominado» por Hablar (P11).
//  · En silencio (tren sin poder hablar fuerte): oyes y la repites en la mente; sólo «no me salió» deja rastro.
// Lo que no te sale entra al mazo personal (app.alFallar, tema «Hablar»). Pantallas: hablar-leccion (la 1.ª vez, reabrible) → hablar-listo → hablar-practica → hablar-resumen.
import { createEngine, rng as Rng } from '../engine/index.js';
import { crearAlmacenMotor } from '../storage/motor.js';
import { frase, itemsHablar, respuestaMotor, elegirSilencio, TAM_SERIE } from '../hablar/ruta.js';
import { crearRegistro } from '../hablar/registro.js';
import { conAleman, agregar } from './dom.js';
import { icono, anillo, confeti } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';

const NOMBRES = { piezas: 'Piezas', moldes: 'Moldes', pasado: 'Pasado' };
const CLAVE_LECCION = 'hablar:leccion-vista';
const AVISO_ERROR = 'No pude reproducir la voz ahora (puede que necesite conexión). Sigue sin el audio: lee la frase y dila tú.';

export function crearHablar(app) {
  const { h, raiz, doc, boton, mostrar, almacen, ahora } = app;
  const voz = app.voz;
  let fuentes = {}, storage = null, registro = null, leccionDatos = null, leccionVista = null, sesion = null, esperando = false;
  let origen = 'piezas', items = [], porId = new Map(), silencio = false, cola = [], pos = 0, hechas = [], intento = 0;
  const motores = {};
  const vozLista = voz.preparar().catch(() => voz.estado());

  async function preparar(o) {
    if (!storage) storage = await crearAlmacenMotor(almacen);
    if (!registro) registro = await crearRegistro({ almacen, ahora });
    if (leccionVista === null) leccionVista = !!(await almacen.get(CLAVE_LECCION));
    if (!leccionDatos) { try { leccionDatos = (await app.cargarHablar()).leccion; } catch { leccionDatos = false; } }   // sin la lección se practica igual
    if (!fuentes.piezas) fuentes.piezas = app.datos.ejercicios;
    if (o === 'moldes' && !fuentes.moldes) { const m = await app.cargarMoldes(); fuentes.moldes = { donde: m.donde, conectores: m.conectores }; }
    if (o === 'pasado' && !fuentes.pasado) { const [p, m] = await Promise.all([app.cargarPasado(), app.cargarMoldes()]); fuentes.pasado = { ejercicios: p.ejercicios, moldes: m.pasado }; }
    items = itemsHablar(o, fuentes); porId = new Map(items.map((e) => [e.id, e]));
    await vozLista;
  }
  const motorDe = (o) => motores[o] || (motores[o] = createEngine({
    data: items, storage, key: `dg.hablar-${o}`, clock: { now: ahora }, rng: app.semilla == null ? Rng.create() : Rng.create(app.semilla),
  }));

  async function abrir(o, { soloLeccion = false } = {}) {
    origen = o;
    try { await preparar(o); } catch { const e = raiz.querySelector(`#hablar-estado-${o}`); if (e) e.textContent = 'No pude cargar las frases. Conéctate una vez para descargarlas.'; return; }
    if (soloLeccion || (!leccionVista && leccionDatos)) { leccion({ primera: !soloLeccion }); return; }
    listo();
  }
  const salir = () => { cerrarSesion(); voz.parar(); app.inicio(); };
  function cerrarSesion() { if (sesion) { sesion.finish(); sesion = null; } esperando = false; }
  app.alMostrar((nombre) => { if (nombre !== 'hablar-practica') { cerrarSesion(); voz.parar(); } });

  const avisoVoz = () => { const e = voz.estado(); return e.aviso ? h('p', { class: 'aviso', role: 'status', id: 'voz-aviso' }, e.aviso) : null; };

  // ---------- lección (≤ 30 s) ----------
  function leccion({ primera }) {
    const L = leccionDatos.find((x) => x.id === 'lec-hablar');
    mostrar('hablar-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Decirlo en voz alta')),
        h('article', { class: 'leccion' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))),
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton(primera ? 'Entendido, a practicar' : 'Practicar ahora', () => {
          leccionVista = true; almacen.set(CLAVE_LECCION, true).catch(() => { /* sin guardar: la lección se vuelve a ofrecer */ });
          listo();
        }, 'primario', { id: 'a-practicar-hablar' })),
      );
    });
  }

  // ---------- elegir cómo practicar ----------
  function listo() {
    mostrar('hablar-listo', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, `Hablar · ${NOMBRES[origen]}`)),
        h('section', { class: 'tarjeta' },
          h('p', {}, `${TAM_SERIE} frases: oyes el modelo, la dices en voz alta y marcas cómo te salió. Dura 2–5 minutos.`),
          h('p', { class: 'dato' }, 'No se graba nada: sólo tú sabes cómo te sonó.'),
          avisoVoz()),
        h('div', { class: 'barra' },
          boton('Empezar a hablar', () => empezar(false), 'primario', { id: 'hablar-empezar' }),
          boton('En silencio: oigo y repito en la mente', () => empezar(true), 'secundario', { id: 'hablar-silencio' }),
          boton('Ver la lección (30 s)', () => { if (leccionDatos) leccion({ primera: false }); }, 'secundario', { id: 'hablar-leccion-btn', hidden: leccionDatos ? null : true })));
    });
  }

  function empezar(enSilencio) {
    silencio = enSilencio; hechas = []; intento++;
    if (silencio) { cola = elegirSilencio(items, registro.todo(), app.semilla == null ? undefined : app.semilla + intento); pos = 0; sesion = null; }
    else {
      sesion = motorDe(origen).startSession({ modules: [...new Set(items.map((e) => e.module))], size: TAM_SERIE, mode: 'touch' });
      if (!sesion.length()) { sesion = null; app.inicio(); return; }
    }
    mostrar('hablar-practica', pintar);
  }

  // ---------- una frase ----------
  const terminado = () => (silencio ? pos >= cola.length : sesion.done());
  function pintar() {
    if (terminado()) { resumen(); return; }
    let it, retry = false, total, n;
    if (silencio) { it = cola[pos]; total = cola.length; n = pos + 1; }
    else { const v = sesion.view(); sesion.skipTiming(); it = porId.get(v.id); retry = !!v.retry; total = sesion.length(); n = sesion.position() + 1; }
    esperando = true; raiz.replaceChildren();
    const etiqueta = `Hablar · ${n} / ${total}`, fraccion = n / total, estado = h('p', { class: 'dato', id: 'voz-estado', role: 'status', 'aria-live': 'polite' });
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const hay = voz.estado().codigo === 'ok';
    const oir = async (lenta) => {
      estado.textContent = lenta ? 'Oyendo, despacio…' : 'Oyendo…';
      const r = await voz.oir(frase(it), { lenta });
      estado.textContent = r.ok || r.motivo === 'interrumpido' ? '' : (r.motivo === 'error' || r.motivo === 'sin-respuesta' ? AVISO_ERROR : (voz.estado().aviso || AVISO_ERROR));
    };
    const barra = h('div', { class: 'barra', id: 'barra' });
    const niveles = silencio
      ? [boton([h('span', { class: 'forma', 'aria-hidden': 'true' }, '✓'), ' La repetí en la mente'], () => marcar(it, 'repeti', panel, barra), 'opcion nivel-solo', { id: 'nivel-repeti' }),
        boton([h('span', { class: 'forma', 'aria-hidden': 'true' }, '✗'), ' No me salió'], () => marcar(it, 'no', panel, barra), 'opcion nivel-no', { id: 'nivel-no' })]
      : [boton([h('span', { class: 'forma', 'aria-hidden': 'true' }, '✓'), ' Me salió solo'], () => marcar(it, 'solo', panel, barra), 'opcion nivel-solo', { id: 'nivel-solo' }),
        boton([h('span', { class: 'forma', 'aria-hidden': 'true' }, '◐'), ' Con esfuerzo'], () => marcar(it, 'esfuerzo', panel, barra), 'opcion nivel-esfuerzo', { id: 'nivel-esfuerzo' }),
        boton([h('span', { class: 'forma', 'aria-hidden': 'true' }, '✗'), ' No me salió'], () => marcar(it, 'no', panel, barra), 'opcion nivel-no', { id: 'nivel-no' })];
    barra.append(h('div', { class: 'opciones autoeval', role: 'group', 'aria-label': silencio ? 'Cuando la hayas repetido' : 'Cuando la hayas dicho, ¿cómo te salió?' }, niveles));
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': 'Salir de la serie' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, silencio ? h('span', { class: 'repaso' }, ' · en silencio') : null, retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance de la práctica', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          h('p', { class: 'dato rotulo' }, silencio ? 'Oye la frase y repítela en la mente' : 'Dila en voz alta'),
          h('p', { class: 'frase', id: 'hablar-frase', lang: 'de' }, frase(it)),
          h('p', { class: 'traduccion', lang: 'es' }, it.translation)),
        h('div', { class: 'opciones dos voz-botones', role: 'group', 'aria-label': 'Oír el modelo' },
          boton([icono(h, 'oir'), ' Oír'], () => oir(false), 'secundario', { id: 'oir', disabled: hay ? null : true }),
          boton([icono(h, 'oir'), ' Oír despacio'], () => oir(true), 'secundario', { id: 'oir-lenta', disabled: hay ? null : true })),
        hay ? null : avisoVoz(), estado, panel),
      barra);
    raiz.dataset.item = it.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }

  /** Registra lo que dijo la persona de sí misma y sigue. «No me salió» muestra el modelo y va al mazo. */
  function marcar(it, nivel, panel, barra) {
    esperando = false; voz.parar();
    let saveError = null;
    hechas.push({ id: it.id, nivel });
    if (nivel !== 'repeti') {
      registro.anotar(it.id, nivel).catch(() => { /* el registro no frena la práctica */ });
      if (nivel === 'no' && app.alFallar) app.alFallar(it, 'hablar');
      if (!silencio) { const r = sesion.answer(respuestaMotor(it, nivel)); if (r.saveError) saveError = r.saveError; }
      else if (nivel === 'no') { const s = motorDe(origen).startSession({ kind: 'ids', ids: [it.id], size: 1, mode: 'touch', retries: false }); if (s.length()) { const r = s.answer(respuestaMotor(it, 'no')); if (r.saveError) saveError = r.saveError; s.finish(); } }
    }
    if (silencio) pos++;
    if (nivel !== 'no') { pintar(); return; }   // «solo», «con esfuerzo» y «la repetí»: a la siguiente sin ruido
    panel.replaceChildren(); panel.classList.add('fallo');
    agregar(panel, h('p', { class: 'veredicto' }, '✗ Esta va a tu mazo'),
      h('p', {}, 'Es normal que algunas frases cuesten: ', h('span', { lang: 'de', class: 'de' }, frase(it)), '.'), h('p', {}, conAleman(h, it.explanation)),
      silencio ? null : h('p', { class: 'dato' }, 'Esta frase volverá a salir en unos momentos.'),
      saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.') : null);
    barra.replaceChildren(boton(terminado() ? 'Ver resultado' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  // ---------- resumen ----------
  function resumen() {
    if (sesion) { sesion.finish(); sesion = null; }
    esperando = false; raiz.replaceChildren(); app.pantalla = 'hablar-resumen'; raiz.dataset.pantalla = 'hablar-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const cuenta = (n) => hechas.filter((x) => x.nivel === n).length, solo = cuenta('solo'), esf = cuenta('esfuerzo'), no = cuenta('no'), repeti = cuenta('repeti');
    const dichas = hechas.length, falladas = [...new Set(hechas.filter((x) => x.nivel === 'no').map((x) => x.id))].map((id) => porId.get(id)).filter(Boolean);
    const tot = registro.resumen(items.map((e) => e.id));
    app.ultimoHablar = { origen, silencio, solo, esfuerzo: esf, no, repeti, dichas };
    const p = silencio ? (dichas ? (dichas - no) / dichas : 0) : (dichas ? solo / dichas : 0);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Serie terminada')),
      h('section', { class: 'tarjeta resultado' },
        !silencio && solo === dichas && dichas ? confeti(h) : null,
        anillo(h, p, silencio ? `${dichas - no} de ${dichas} sin problema` : `${solo} de ${dichas} te salieron solas`),
        silencio
          ? h('p', { class: 'gran', id: 'resultado' }, `${repeti} repetidas, ${no} que no te salieron`)
          : h('p', { class: 'gran', id: 'resultado' }, `${solo} solas, ${esf} con esfuerzo, ${no} que no te salieron`),
        h('p', { class: 'mensaje' }, silencio ? 'Oír y repetir en la mente también cuenta, pero no lo anotamos como práctica hablada.' : mensajeResultado(dichas ? (solo + esf) / dichas : null).texto),
        h('p', { class: 'dato', id: 'hablar-total' }, tot.intentos ? `Hasta hoy, en ${NOMBRES[origen]}: te salió sola ${tot.solo} ${tot.solo === 1 ? 'vez' : 'veces'}, en ${tot.diasSolo} ${tot.diasSolo === 1 ? 'día distinto' : 'días distintos'}. Es lo que tú marcas: la app no mide la voz.` : 'Aún no hay marcas guardadas.'),
        falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, falladas.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, frase(e)), ' — ', h('span', { class: 'es' }, e.translation)))), h('p', { class: 'dato' }, 'Estas frases ya están en tu mazo personal, con repaso espaciado.')) : h('p', {}, 'Ninguna frase quedó pendiente.')),
      h('div', { class: 'barra' }, boton('Otra serie', () => empezar(silencio), 'primario', { id: 'otra' }), falladas.length ? boton('Ir a mi mazo', () => app.mazoUI.abrir(), 'secundario', { id: 'ir-mazo' }) : null, boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })));
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  /** Para «Mi progreso»: lo que la persona marcó (sin tiempos, sin «dominado»). */
  async function progreso() {
    if (!registro) registro = await crearRegistro({ almacen, ahora });
    return registro.resumen(Object.keys(registro.todo()));
  }
  return { abrir, progreso, get listo() { return !!registro; } };
}
