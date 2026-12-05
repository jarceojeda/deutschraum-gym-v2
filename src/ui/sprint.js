// Pantallas del modo Sprint (T3): «listo» y resumen. La práctica en sí (pintar/responder) la comparte con Piezas en piezas.js.
import { anillo, confeti } from './visual.js';
import { mensajeResultado } from '../piezas/formato.js';
import { TAM_SPRINT, resumenSprint, segundos, guardarSprint, leerHistorial, mejorMedia, comparar } from '../piezas/sprint.js';

export function crearSprint(app) {
  const { h, raiz, boton, mostrar, inicio } = app;

  function listo() {
    mostrar('sprint-listo', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Sprint')),
        h('section', { class: 'tarjeta' },
          h('p', {}, `${TAM_SPRINT} elecciones, una tras otra. Se mide cuánto demoras desde que ves la frase hasta que tocas tu respuesta.`),
          h('p', {}, 'Contesta lo más rápido que puedas, pero sin adivinar: la meta es acertar y que te salga solo. Ver la explicación después no cuenta como tiempo.'),
          h('p', { class: 'dato' }, 'Dura pocos minutos. Si sales a la mitad, ese Sprint no se guarda.'),
        ),
        h('div', { class: 'barra' }, boton('Empezar el Sprint', app.empezarSprint, 'primario', { id: 'empezar-sprint' })),
      );
    });
  }

  /** Cierra el Sprint, lo guarda en el historial y muestra tiempo medio, racha y comparación. */
  async function resumen(sm) {
    const r = resumenSprint(sm.log, { fastMs: app.motor.cfg.fastMs });
    let previo = [], saveError = !!sm.saveError;
    try { previo = await leerHistorial(app.almacen); await guardarSprint(app.almacen, r, app.ahora); } catch { saveError = true; }
    const comp = comparar(r, previo), mejor = mejorMedia(previo);
    const limite = segundos(app.motor.cfg.fastMs);
    raiz.replaceChildren(); app.pantalla = 'sprint-resumen'; raiz.dataset.pantalla = 'sprint-resumen'; delete raiz.dataset.item;
    if (app.doc.scrollingElement) app.doc.scrollingElement.scrollTop = 0;
    app.ultimoSprint = r;
    const porId = app.porId, pieza = (l) => porId.get(l.id);
    const linea = (e, extra) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.answer), ' — ', h('span', { class: 'es' }, e.hint.replace(/^Pista: «|»$/g, '')), extra ? h('span', { class: 'dato' }, ` (${extra})`) : null);
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Sprint terminado')),
      h('section', { class: 'tarjeta resultado' },
        r.n && r.aciertos / r.n >= 0.9 && r.mediaMs != null && r.mediaMs <= app.motor.cfg.fastMs ? confeti(h) : null,
        anillo(h, r.n ? r.aciertos / r.n : 0, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'gran', id: 'sprint-aciertos' }, `${r.aciertos} de ${r.n} correctas`),
        h('p', { class: 'mensaje' }, mensajeResultado(r.n ? r.aciertos / r.n : null).texto),
        h('dl', { class: 'cifras' },
          h('div', {}, h('dt', {}, 'Tiempo medio'), h('dd', { id: 'sprint-media' }, segundos(r.mediaMs))),
          h('div', {}, h('dt', {}, 'Racha más larga'), h('dd', { id: 'sprint-racha' }, `${r.racha} seguidas`)),
          h('div', {}, h('dt', {}, `Correctas en menos de ${limite}`), h('dd', { id: 'sprint-rapidas' }, `${r.rapidas} de ${r.n}`))),
        comp ? h('p', { id: 'sprint-comparacion' }, comp.difMs === 0 ? 'Igual de rápido que tu Sprint anterior.' : comp.difMs < 0 ? `${segundos(-comp.difMs)} más rápido que tu Sprint anterior (${segundos(comp.anteriorMs)}).` : `Esta vez demoraste ${segundos(comp.difMs)} más que en tu Sprint anterior (${segundos(comp.anteriorMs)}). Es normal que varíe.`)
          : h('p', { class: 'dato', id: 'sprint-comparacion' }, 'Es tu primer Sprint: queda como punto de partida.'),
        mejor != null ? h('p', { class: 'dato' }, `Tu mejor tiempo medio con 90 % o más de aciertos: ${segundos(mejor)}.`) : null,
        r.falladas.length ? h('div', {}, h('h2', {}, 'Para repasar'), h('ul', { class: 'ejemplos' }, r.falladas.map((l) => linea(pieza(l))))) : h('p', {}, 'No fallaste ninguna.'),
        r.lentas.length ? h('div', {}, h('h2', {}, `Correctas que puedes afinar (más de ${limite})`), h('ul', { class: 'ejemplos' }, r.lentas.slice(0, 5).map((l) => linea(pieza(l), segundos(l.ms))))) : null,
        saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Haz una copia de seguridad desde «Mi progreso».') : null,
      ),
      h('div', { class: 'barra' }, boton('Otro Sprint', listo, 'primario', { id: 'otro-sprint' }), boton('Mi progreso', () => app.progreso(), 'secundario', { id: 'ver-progreso' }), boton('Inicio', () => inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
    return r;
  }
  return { listo, resumen };
}
