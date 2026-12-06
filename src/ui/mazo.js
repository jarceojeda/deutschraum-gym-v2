// Pantallas del mazo personal (T6 · DISEÑO P9): resumen y lista de tarjetas, repaso espaciado y la frase o imagen que Jorge escribe por tarjeta.
// La lógica (qué toca, qué está dominado, qué se guarda) vive en src/mazo/mazo.js; aquí sólo se pinta.
// Pantallas: mazo (resumen + lista) → mazo-practica (series de hasta 10) → mazo-resumen; mazo-tarjeta = una tarjeta con su frase.
import { TAM_REPASO, MAX_NOTA, TEMAS } from '../mazo/mazo.js';
import { textoFeedback as textoGenero, diagnosticar as diagGenero, PASO_DECISIVO as PASO_GENERO } from '../genero/diagnostico.js';
import { conAleman, agregar } from './dom.js';
import { anillo, confeti, icono } from './visual.js';
import { ARTICULOS } from './genero.js';
import { mensajeResultado } from '../piezas/formato.js';
import { resumenSprint, segundos } from '../piezas/sprint.js';
import { unirResumenes } from './orden.js';

export function crearMazoUI(app) {
  const { h, raiz, doc, boton, mostrar } = app, mazo = app.mazo;
  let sesion = null, esperando = false, hechas = [], gen = null;
  app.alMostrar((nombre) => { if (sesion && nombre !== 'mazo-practica') { sesion.finish(); sesion = null; } });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && esperando && sesion) sesion.skipTiming(); });

  const frase = (it) => it.prompt.replace('___', it.answer);
  const chipTema = (c) => h('span', { class: 'chip tema-mazo' }, TEMAS[c.origen ? c.origen.tema : 'piezas']);

  /** La frase o imagen que Jorge escribe para recordar una tarjeta. */
  function editorNota(id, { alGuardar } = {}) {
    const estado = h('p', { class: 'dato', role: 'status', 'aria-live': 'polite', id: 'nota-estado' });
    const area = h('textarea', { id: 'nota-texto', rows: 3, maxlength: MAX_NOTA, class: 'nota-area', 'aria-describedby': 'nota-ayuda' });
    area.value = mazo.nota(id);
    return h('div', { class: 'nota-editor' },
      h('label', { for: 'nota-texto' }, 'Tu frase o imagen para recordarlo'),
      h('p', { class: 'dato', id: 'nota-ayuda' }, 'Escribe una frase con la palabra, o describe la imagen que te ayuda a verla (máx. 280 letras).'),
      area,
      boton('Guardar mi frase', async () => {
        try { await mazo.guardarNota(id, area.value); area.value = mazo.nota(id); estado.textContent = mazo.nota(id) ? 'Guardada.' : 'Quedó vacía.'; if (alGuardar) alGuardar(); }
        catch { estado.textContent = 'No pude guardarla. Inténtalo de nuevo.'; }
      }, 'secundario', { id: 'guardar-nota' }),
      estado);
  }

  // ---------- resumen y lista ----------
  function abrir() {
    mostrar('mazo', () => {
      const r = mazo.resumen(), tarjetas = mazo.tarjetas(), tam = Math.min(r.paraRepasar, TAM_REPASO);
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Mi mazo personal')),
        r.total === 0
          ? h('section', { class: 'tarjeta tema mazo' }, h('p', { id: 'mazo-vacio' }, 'Tu mazo está vacío. Lo que falles en Piezas, Género, Verbos, Caso y adjetivos, Pasado, Moldes o Hablar aparece aquí solo, con repaso espaciado y un lugar para tu propia frase.'))
          : h('section', { class: 'tarjeta tema mazo', 'aria-labelledby': 'm-res' },
            h('h2', { id: 'm-res' }, icono(h, 'mazo'), `${r.total} ${r.total === 1 ? 'tarjeta' : 'tarjetas'}`),
            h('p', { class: 'gran', id: 'mazo-repasar' }, r.paraRepasar ? `${r.paraRepasar} para repasar ahora` : 'Nada toca ahora'),
            h('p', { class: 'dato' }, r.paraRepasar ? 'Una tarjeta fallada vuelve a la hora; las acertadas se van alejando.' : 'Lo que falles vuelve en una hora; lo que aciertas se aleja de a poco.'),
            r.mediaMs != null ? h('p', { class: 'dato', id: 'mazo-media' }, `Tiempo medio: ${segundos(r.mediaMs)} · ${r.rapidas} de ${r.conDatos} rápidas`) : null,
            h('p', { class: 'dato', id: 'mazo-dominadas' }, `Dominadas: ${r.dominadas} de ${r.total}. Cuenta como dominada la que aciertas rápido (menos de ${segundos(mazo.fastMs)}) en 3 días distintos.`),
            tam ? boton(`Repasar ahora (${tam})`, () => empezar(false), 'primario', { id: 'repasar-mazo' }) : boton(`Repasar igual (${Math.min(r.total, TAM_REPASO)})`, () => empezar(true), 'primario', { id: 'repasar-igual' })),
        r.total ? h('section', { 'aria-labelledby': 'm-lista' },
          h('h2', { id: 'm-lista' }, 'Mis tarjetas'),
          h('ul', { class: 'ejemplos tarjetas-mazo', id: 'lista-mazo' }, tarjetas.map((c) => h('li', { 'data-tarjeta': c.item.id },
            chipTema(c), ' ', h('span', { lang: 'de', class: 'de' }, frase(c.item)), ' — ', h('span', { class: 'es' }, c.item.translation),
            c.nota ? h('p', { class: 'nota-propia' }, `Tu frase: ${c.nota}`) : null,
            boton(c.nota ? 'Ver o cambiar mi frase' : 'Escribir mi frase', () => tarjeta(c.item.id), 'secundario', { 'data-abrir': c.item.id, 'aria-label': `${c.nota ? 'Ver o cambiar' : 'Escribir'} mi frase de ${frase(c.item)}` }))))) : null,
        h('div', { class: 'barra libre' }, boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
      );
    });
  }

  function tarjeta(id) {
    const c = mazo.tarjeta(id); if (!c) { abrir(); return; }
    mostrar('mazo-tarjeta', () => {
      const barra = h('div', { class: 'barra', id: 'barra' });
      const normal = () => barra.replaceChildren(boton('Volver al mazo', () => abrir(), 'primario', { id: 'volver-mazo' }), boton('Quitar del mazo', pedirQuitar, 'secundario', { id: 'quitar' }));
      const pedirQuitar = () => barra.replaceChildren(h('p', { class: 'aviso', role: 'alert' }, 'Se borran la tarjeta, tu frase y su progreso.'),
        boton('Sí, quitar', async () => { await mazo.quitar(id); abrir(); }, 'primario', { id: 'confirmar-quitar' }), boton('Cancelar', normal, 'secundario', { id: 'cancelar-quitar' }));
      normal();
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Mazo', () => abrir(), 'enlace', { 'aria-label': 'Volver al mazo' }), h('h1', {}, 'Tarjeta')),
        h('div', { class: 'frase-tarjeta' }, chipTema(c), h('p', { class: 'frase', lang: 'de' }, frase(c.item)), h('p', { class: 'traduccion', lang: 'es' }, c.item.translation),
          c.origen ? h('p', { class: 'dato' }, `La fallaste ${c.origen.fallos} ${c.origen.fallos === 1 ? 'vez' : 'veces'}.`) : null),
        editorNota(id),
        barra);
    });
  }

  // ---------- repaso ----------
  async function empezar(igual) {
    const ids = igual ? mazo.tarjetas().map((c) => c.item.id) : mazo.paraRepasar(TAM_REPASO);
    if (!ids.length) { abrir(); return; }
    if (!gen && mazo.tarjetas().some((c) => c.item.source === 'v2:genero')) { try { gen = await app.cargarGenero(); } catch { /* sin contenido de Género: se usa la explicación de la tarjeta */ } }
    hechas = [];
    sesion = mazo.motor().startSession({ modules: mazo.modulos(), kind: 'ids', ids, size: Math.min(ids.length, TAM_REPASO), mode: 'touch' });
    if (!sesion.length()) { sesion = null; abrir(); return; }
    mostrar('mazo-practica', pintar);
  }

  function pintar() {
    if (!sesion) return;
    if (sesion.done()) { resumen(); return; }
    const v = sesion.view(), c = mazo.tarjeta(v.id), it = c.item, total = sesion.length(), pos = sesion.position() + 1, fraccion = pos / total;
    esperando = true; raiz.replaceChildren();
    const etiqueta = `Mi mazo · ${pos} / ${total}`;
    const [pre, post] = v.prompt.split('___');
    const hueco = h('span', { class: 'hueco', role: 'img', 'aria-label': 'hueco' }, '___');
    const panel = h('div', { class: 'panel', 'aria-live': 'polite', 'data-foco': '' });
    const esGenero = it.source === 'v2:genero';
    const opciones = esGenero
      ? h('div', { class: 'opciones tres', role: 'group', 'aria-label': 'Elige el artículo' }, ARTICULOS.map(([art, g]) => boton([h('span', { class: 'forma', 'aria-hidden': 'true' }, g.forma), h('span', { class: 'art' }, art)], () => responder(art, c, panel, hueco), `opcion ${g.cls}`, { lang: 'de', 'data-opcion': art, 'aria-label': `${art}, ${g.nombre}` })))
      : h('div', { class: 'opciones', role: 'group', 'aria-label': 'Elige lo que cabe en el hueco' }, v.options.map((o) => boton(o, () => responder(o, c, panel, hueco), 'opcion', { lang: 'de', 'data-opcion': o })));
    raiz.append(
      h('header', { class: 'cabecera practica-cab' }, boton('✕ Salir', salir, 'enlace', { 'aria-label': 'Salir del repaso' }),
        h('p', { class: 'progreso', id: 'avance' }, etiqueta, v.retry ? h('span', { class: 'repaso' }, ' · otra vez') : null)),
      h('div', { class: 'avance-barra', role: 'progressbar', 'aria-label': 'Avance del repaso', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraccion * 100), 'aria-valuetext': etiqueta }, h('span', { style: `width:${Math.round(fraccion * 100)}%` })),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'frase-tarjeta' },
          h('p', { class: 'dato rotulo', id: 'mazo-rotulo' }, `De tu mazo · ${TEMAS[c.origen ? c.origen.tema : 'piezas']}`),
          h('p', { class: 'frase', lang: 'de' }, pre, h('span', { class: 'junto' }, hueco, post.match(/^[.,!?;:]*/)[0]), post.replace(/^[.,!?;:]*/, '')),
          h('p', { class: 'traduccion', lang: 'es' }, v.translation),
          v.hint && !esGenero ? h('p', { class: 'pista', lang: 'es' }, v.hint) : null),
        panel),
      h('div', { class: 'barra', id: 'barra' }, opciones),
    );
    raiz.dataset.item = v.id;
    const f = raiz.querySelector('.frase'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }
  const salir = () => { if (sesion) { sesion.finish(); sesion = null; } app.inicio(); };

  function responder(elegida, c, panel, hueco) {
    const it = c.item, correcta = elegida === it.answer, r = sesion.answer(elegida); esperando = false;
    hueco.textContent = it.answer; hueco.classList.add(correcta ? 'ok' : 'mal'); hueco.setAttribute('lang', 'de'); hueco.removeAttribute('role'); hueco.removeAttribute('aria-label');
    raiz.querySelector('#barra').replaceChildren(boton(sesion.done() ? 'Ver resultado' : 'Siguiente', pintar, 'primario', { id: 'siguiente' }));
    panel.replaceChildren(); panel.classList.add(correcta ? 'acierto' : 'fallo');
    if (correcta) agregar(panel, h('p', { class: 'veredicto' }, '✓ Richtig'), h('p', {}, conAleman(h, it.explanation)));
    else if (gen && it.source === 'v2:genero') {
      const decisivo = PASO_GENERO[diagGenero(it, elegida).tipo];
      agregar(panel, h('p', { class: 'veredicto' }, '✗ No es ese'),
        h('div', { class: 'feedback' }, textoGenero(it, elegida, gen).split('\n').map((l) => h('p', {}, conAleman(h, l)))),
        h('div', { class: 'rutina' }, h('h2', {}, 'Tu rutina de 3 preguntas'),
          h('ol', {}, gen.decision.pasos.map((p, i) => h('li', { class: i === decisivo ? 'decisivo' : null }, p, i === decisivo ? h('span', { class: 'marca' }, ' ← la que decidía aquí') : null)))));
    } else agregar(panel, h('p', { class: 'veredicto' }, '✗ No es esa'), h('p', {}, 'Correcto: ', h('span', { lang: 'de', class: 'de' }, it.answer), '.'), h('p', {}, conAleman(h, it.explanation)));
    if (!correcta && r.retryScheduled) agregar(panel, h('p', { class: 'dato' }, 'Esta tarjeta volverá a salir en unos momentos.'));
    agregar(panel, mazo.nota(it.id) ? h('p', { class: 'nota-propia' }, `Tu frase: ${mazo.nota(it.id)}`) : null, editorNota(it.id));
    if (r.saveError) panel.append(h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo. Puedes seguir, pero revisa el espacio del teléfono.'));
    panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); panel.scrollIntoView?.({ block: 'nearest' });
  }

  function resumen() {
    hechas.push(sesion.finish()); sesion = null; esperando = false;
    const sm = unirResumenes(hechas), r = resumenSprint(sm.log, { fastMs: mazo.fastMs }), p = sm.answered ? sm.correct / sm.answered : null, porcentaje = Math.round(100 * (p || 0));
    raiz.replaceChildren(); app.pantalla = 'mazo-resumen'; raiz.dataset.pantalla = 'mazo-resumen'; delete raiz.dataset.item;
    if (doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
    const falladas = [...new Set(sm.failed)].map((id) => mazo.tarjeta(id)).filter(Boolean), res = mazo.resumen();
    app.ultimoMazo = { ...sm, mediaMs: r.mediaMs };
    raiz.append(
      h('header', { class: 'cabecera' }, h('h1', { 'data-foco': '' }, 'Repaso terminado')),
      h('section', { class: 'tarjeta resultado' },
        mensajeResultado(p).nivel === 'alto' && r.mediaMs != null && r.mediaMs <= mazo.fastMs ? confeti(h) : null,
        anillo(h, p || 0, `${porcentaje} % a la primera`),
        h('p', { class: 'gran', id: 'resultado' }, `${sm.correct} de ${sm.answered} a la primera (${porcentaje} %)`),
        h('p', { class: 'mensaje' }, mensajeResultado(p).texto),
        r.mediaMs != null ? h('p', { class: 'dato', id: 'mazo-media' }, `Tiempo medio: ${segundos(r.mediaMs)}`) : null,
        h('p', { class: 'dato', id: 'mazo-dominadas' }, `Dominadas: ${res.dominadas} de ${res.total} (acierto rápido en 3 días distintos).`),
        falladas.length ? h('div', {}, h('h2', {}, 'Siguen difíciles'), h('ul', { class: 'ejemplos' }, falladas.map((c) => h('li', {}, h('span', { lang: 'de', class: 'de' }, frase(c.item)), ' — ', h('span', { class: 'es' }, c.item.translation))))) : h('p', {}, 'Ninguna tarjeta fallada en este repaso.'),
        sm.saveError ? h('p', { class: 'aviso', role: 'alert' }, 'No pude guardar tu progreso en este dispositivo.') : null),
      h('div', { class: 'barra' }, boton('Ver mi mazo', () => abrir(), 'primario', { id: 'ver-mazo' }), boton('Inicio', () => app.inicio(), 'secundario', { id: 'inicio' })),
    );
    const t = raiz.querySelector('h1'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  }

  return { abrir, tarjeta, empezar };
}
