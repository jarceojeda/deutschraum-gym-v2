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
  const abiertos = new Set();   // grupos del inicio que están abiertos (se recuerdan mientras la app está abierta)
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

  const resumenMazo = () => { const r = mazo.resumen(); return r.total ? `${r.total} ${r.total === 1 ? 'tarjeta' : 'tarjetas'}, ${r.paraRepasar} para repasar ahora.` : 'Aún está vacío: lo que falles aparecerá aquí solo.'; };

  // ---------- inicio ----------
  // Un grupo plegable del inicio (<details>): el título es un botón de ≥ 48 px; abierto se recuerda mientras la app está abierta.
  const grupo = (id, titulo, detalle, ...hijos) => {
    const d = h('details', { class: 'grupo', id: `g-${id}`, open: abiertos.has(id) || !!win.__gruposAbiertos }, h('summary', {}, h('span', { class: 'grupo-titulo' }, titulo), h('span', { class: 'grupo-detalle' }, detalle)), h('div', { class: 'grupo-cuerpo' }, hijos));
    d.addEventListener('toggle', () => { if (d.open) abiertos.add(id); else abiertos.delete(id); });
    return d;
  };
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
  function inicio({ empujar = true } = {}) {
    mostrar('inicio', () => {
      const st = motor.state().stats;
      raiz.append(
        h('header', { class: 'marca-app' }, h('span', { class: 'logo', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')), h('div', {}, h('h1', {}, 'Deutschraum Gym'), h('p', { class: 'lema' }, 'Alemán que te sale solo'))),
        sugerencia(),
        h('div', { class: 'entradas' },
          h('details', { class: 'grupo grupo-mayor', id: 'g-practicar', open: abiertos.has('practicar') || !!win.__gruposAbiertos },
            h('summary', {}, h('span', { class: 'grupo-titulo' }, 'Practicar por tema'), h('span', { class: 'grupo-detalle' }, 'Preposiciones, orden, género, pasado, hablar…')),
            h('div', { class: 'grupo-cuerpo' },
          grupo('preps', 'Preposiciones y casos', 'Piezas · Caso (Dativ / Akkusativ)',
          h('section', { class: 'tarjeta tema piezas', 'aria-labelledby': 't-piezas' },
            h('h2', { id: 't-piezas' }, icono(h, 'piezas'), 'Piezas · Preposiciones'),
            h('p', {}, 'Elige la pieza que cabe en el hueco: ', h('span', { lang: 'de', class: 'de' }, 'mit dem Bus'), ', ', h('span', { lang: 'de', class: 'de' }, 'zum Arzt'), ', ', h('span', { lang: 'de', class: 'de' }, 'ins Kino'), '…'),
            h('p', { class: 'dato', id: 'progreso', role: 'status' }, st.answered ? `Llevas ${st.answered} respuestas, ${st.correct} acertadas.` : 'Aún no has practicado. Una serie dura 2–3 minutos.'),
            boton(leccionVista ? `Practicar ${TAM_SERIE} piezas` : 'Empezar (primero, la lección de 30 s)', () => (leccionVista ? practica() : leccion({ primera: true })), 'primario', { id: 'practicar' }),
            boton('Ver la lección (30 s)', () => leccion({ primera: false }), 'secundario', { id: 'ver-leccion' }),
          ),
          h('section', { class: 'tarjeta tema verbos caso', 'aria-labelledby': 't-verbos' },
            h('h2', { id: 't-verbos' }, icono(h, 'moldes'), 'Caso · Dativ o Akkusativ'),
            h('p', {}, '¿Wem? (¿a quién?) → Dativ. ¿Wen? / ¿Was? (¿a quién? ¿qué?) → Akkusativ. Verbos y preposiciones que se aprenden como lista: ', h('span', { lang: 'de', class: 'de' }, 'helfen + mir'), ', ', h('span', { lang: 'de', class: 'de' }, 'mit + dem'), ', ', h('span', { lang: 'de', class: 'de' }, 'für + den'), '.'),
            boton('Verbos: Dativ o Akkusativ', () => verbos.abrir(), 'primario', { id: 'verbos-dativ' }),
            boton('Preposiciones con Dativ', () => caso.abrir('dativ'), 'primario', { id: 'caso-dativ' }),
            boton('Preposiciones con Akkusativ', () => caso.abrir('akkusativ'), 'primario', { id: 'caso-akkusativ' }),
            boton('Dativ y Akkusativ mezclados', () => caso.abrir('mezcla'), 'primario', { id: 'caso-mezcla' }),
            boton('Dos vías: ¿hay movimiento? (in · an · auf)', () => moldes.abrir('donde'), 'primario', { id: 'caso-dos-vias' }),
            boton('Lección: verbos (30 s)', () => verbos.abrir({ soloLeccion: true }), 'secundario', { id: 'verbos-leccion-btn' }),
            boton('Lección: preposiciones (30 s)', () => caso.abrir('dativ', { soloLeccion: true }), 'secundario', { id: 'caso-leccion-btn' }),
            h('p', { id: 'verbos-estado', class: 'dato', role: 'status' }),
            h('p', { id: 'caso-estado', class: 'dato', role: 'status' }),
          ),
          h('section', { class: 'tarjeta tema declinacion', 'aria-labelledby': 't-declinacion' },
            h('h2', { id: 't-declinacion' }, icono(h, 'moldes'), 'Caso y adjetivos'),
            h('p', {}, '¿', h('span', { lang: 'de', class: 'de' }, 'der'), ', ', h('span', { lang: 'de', class: 'de' }, 'den'), ' o ', h('span', { lang: 'de', class: 'de' }, 'dem'), '? Primero decides el caso, luego el género: ', h('span', { lang: 'de', class: 'de' }, 'mit dem alten Bus'), '.'),
            boton('Artículos: der, den, dem', () => declinacion.abrir('articulo'), 'primario', { id: 'decl-articulo' }),
            boton('Adjetivos: -e, -en, -er', () => declinacion.abrir('adjetivo'), 'primario', { id: 'decl-adjetivo' }),
            boton('Mezcla (12)', () => declinacion.abrir('mezcla'), 'primario', { id: 'decl-mezcla' }),
            boton('Sprint de 20', () => declinacion.abrir('sprint'), 'primario', { id: 'sprint-declinacion' }),
            boton('Lección: artículos (30 s)', () => declinacion.abrir('articulo', { soloLeccion: true }), 'secundario', { id: 'decl-leccion-articulo' }),
            boton('Lección: adjetivos (30 s)', () => declinacion.abrir('adjetivo', { soloLeccion: true }), 'secundario', { id: 'decl-leccion-adjetivo' }),
            h('p', { id: 'declinacion-estado', class: 'dato', role: 'status' }),
          ),
          ),
          grupo('orden', 'Orden de la oración', 'Verbo 2.º o al final',
          h('section', { class: 'tarjeta tema orden', 'aria-labelledby': 't-orden' },
            h('h2', { id: 't-orden' }, icono(h, 'orden'), 'Orden de la oración'),
            h('p', {}, '¿El verbo va 2.º o al final? ', h('span', { lang: 'de', class: 'de' }, 'Heute fahre ich…'), ' / ', h('span', { lang: 'de', class: 'de' }, 'weil ich müde bin'), '.'),
            boton('Clasificar: ¿2.º o al final?', () => orden.abrir('clasificar'), 'primario', { id: 'orden-clasificar' }),
            boton('Mover inicio: la misma frase', () => orden.abrir('mover'), 'primario', { id: 'orden-mover' }),
            boton('Sprint de Orden (20)', () => orden.abrirSprint(), 'primario', { id: 'sprint-orden' }),
            boton('Ver la lección (30 s)', () => orden.abrir('clasificar', { soloLeccion: true }), 'secundario', { id: 'orden-leccion' }),
            h('p', { id: 'orden-estado', class: 'dato', role: 'status' }),
          ),
          ),
          grupo('moldes', 'Moldes', 'Un marco fijo, un hueco',
          h('section', { class: 'tarjeta tema moldes', 'aria-labelledby': 't-moldes' },
            h('h2', { id: 't-moldes' }, icono(h, 'moldes'), 'Moldes · el marco no cambia'),
            h('p', {}, 'Un marco fijo y un hueco que varía: ', h('span', { lang: 'de', class: 'de' }, 'Ich gehe in ___'), ', ', h('span', { lang: 'de', class: 'de' }, 'weil ___'), '. Primero series del mismo marco, luego mezclados.'),
            boton('Dónde y adónde (in · auf · an)', () => moldes.abrir('donde'), 'primario', { id: 'moldes-donde' }),
            boton('weil · denn · deshalb', () => moldes.abrir('conectores'), 'primario', { id: 'moldes-conectores' }),
            boton('Lección: dónde y adónde (30 s)', () => moldes.abrir('donde', { soloLeccion: true }), 'secundario', { id: 'moldes-leccion-donde' }),
            boton('Lección: weil · denn · deshalb (30 s)', () => moldes.abrir('conectores', { soloLeccion: true }), 'secundario', { id: 'moldes-leccion-conectores' }),
            h('p', { id: 'moldes-estado', class: 'dato', role: 'status' }),
          ),
          ),
          grupo('genero', 'Género', 'der, die, das',
          h('section', { class: 'tarjeta tema genero', 'aria-labelledby': 't-genero' },
            h('h2', { id: 't-genero' }, icono(h, 'genero'), 'Género · der, die, das'),
            h('p', {}, 'El género se lee en el final: ', h('span', { lang: 'de', class: 'de' }, '-ung → die'), ', ', h('span', { lang: 'de', class: 'de' }, '-chen → das'), ', ', h('span', { lang: 'de', class: 'de' }, '-ismus → der'), '.'),
            boton('Terminaciones: -ung → die', () => genero.abrir('terminaciones'), 'primario', { id: 'genero-terminaciones' }),
            boton('Sustantivos y excepciones', () => genero.abrir('sustantivos'), 'primario', { id: 'genero-sustantivos' }),
            boton('Ver la lección (30 s)', () => genero.abrir('terminaciones', { soloLeccion: true }), 'secundario', { id: 'genero-leccion-btn' }),
            boton('Lista de terminaciones', () => genero.abrir('terminaciones', { lista: true }), 'secundario', { id: 'genero-lista-btn' }),
            h('p', { id: 'genero-estado', class: 'dato', role: 'status' }),
          ),
          ),
          grupo('pasado', 'Pasado', 'Perfekt para hablar',
          h('section', { class: 'tarjeta tema pasado', 'aria-labelledby': 't-pasado' },
            h('h2', { id: 't-pasado' }, icono(h, 'pasado'), 'Pasado · Perfekt para hablar'),
            h('p', {}, 'Al hablar, el pasado es habe/bin + participio: ', h('span', { lang: 'de', class: 'de' }, 'ich habe gekauft'), ', ', h('span', { lang: 'de', class: 'de' }, 'ich bin gefahren'), '. Y no hay gerundio: ', h('span', { lang: 'de', class: 'de' }, 'ich arbeite gerade'), '.'),
            boton(`Practicar pasado (${TAM_SERIE})`, () => pasado.abrir('serie'), 'primario', { id: 'pasado-practicar' }),
            boton('Conjugar un verbo completo', () => pasado.abrir('conjugar'), 'primario', { id: 'pasado-conjugar' }),
            boton('Moldes: habe/bin … participio', () => moldes.abrir('pasado'), 'primario', { id: 'moldes-pasado' }),
            boton('Sprint de Pasado (20)', () => pasado.abrir('sprint'), 'primario', { id: 'sprint-pasado' }),
            boton('Ver la lección (30 s)', () => pasado.abrir('serie', { soloLeccion: true }), 'secundario', { id: 'pasado-leccion-btn' }),
            boton('Lección de moldes (30 s)', () => moldes.abrir('pasado', { soloLeccion: true }), 'secundario', { id: 'moldes-leccion-pasado' }),
            h('p', { id: 'pasado-estado', class: 'dato', role: 'status' }),
          ),
          ),
          grupo('hablar', 'Hablar', 'Oír la frase y decirla en voz alta',
          h('section', { class: 'tarjeta tema hablar', 'aria-labelledby': 't-hablar' },
            h('h2', { id: 't-hablar' }, icono(h, 'hablar'), 'Hablar · oír y decir'),
            h('p', {}, 'Escucha el modelo, dilo en voz alta y dile a la app cómo te salió. No graba tu voz.'),
            boton('Hablar con piezas', () => hablar.abrir('piezas'), 'primario', { id: 'hablar-piezas' }),
            boton('Hablar con moldes', () => hablar.abrir('moldes'), 'primario', { id: 'hablar-moldes' }),
            boton('Hablar con pasado', () => hablar.abrir('pasado'), 'primario', { id: 'hablar-pasado' }),
            h('p', { id: 'hablar-estado-piezas', class: 'dato', role: 'status' }),
            h('p', { id: 'hablar-estado-moldes', class: 'dato', role: 'status' }),
            h('p', { id: 'hablar-estado-pasado', class: 'dato', role: 'status' }),
          ),
          ))),
          h('button', { type: 'button', class: 'entrada', id: 'abrir-mazo', onclick: () => mazoUI.abrir() }, h('span', { class: 'grupo-titulo' }, icono(h, 'mazo'), 'Mi mazo personal'), h('span', { class: 'grupo-detalle', id: 'mazo-estado', role: 'status' }, resumenMazo())),
          h('button', { type: 'button', class: 'entrada', id: 'consulta-btn', onclick: () => consulta.abrir() }, h('span', { class: 'grupo-titulo' }, 'Consulta'), h('span', { class: 'grupo-detalle' }, 'Todas las lecciones de 30 s, sin conexión')),
          h('details', { class: 'grupo grupo-mayor', id: 'g-mas', open: abiertos.has('mas') || !!win.__gruposAbiertos },
            h('summary', {}, h('span', { class: 'grupo-titulo' }, 'Más'), h('span', { class: 'grupo-detalle' }, 'Sprint · Mi progreso y copia de seguridad')),
            h('div', { class: 'grupo-cuerpo' },
          h('section', { class: 'tarjeta tema sprint', 'aria-labelledby': 't-sprint' },
            h('h2', { id: 't-sprint' }, icono(h, 'sprint'), 'Sprint · velocidad'),
            h('p', {}, `${TAM_SPRINT} elecciones cronometradas: mide si ya te salen solas.`),
            boton(`Sprint de ${TAM_SPRINT}`, () => sprint.listo(), 'primario', { id: 'sprint' }),
          ),
          h('section', { class: 'tarjeta tema progreso', 'aria-labelledby': 't-prog' },
            h('h2', { id: 't-prog' }, icono(h, 'progreso'), 'Mi progreso'),
            h('p', {}, 'Tu tiempo medio, las piezas que ya te salen solas y tu copia de seguridad.'),
            boton('Ver mi progreso', () => progreso.pantalla(), 'secundario', { id: 'progreso-btn' }),
          )))),
        h('p', { id: 'consulta-estado', class: 'dato', role: 'status' }),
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
  return Object.assign(api, { inicio, leccion, practica, empezarSprint, storage, orden, moldes, verbos, genero, pasado, mazo, mazoUI, hablar, caso, declinacion, consulta });
}
