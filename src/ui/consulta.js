// Consulta (T10 · F4): una sola pantalla con TODAS las lecciones, agrupadas, abrible en cualquier momento y sin red.
// Reemplaza a la consulta heredada (lecciones-v1); las lecciones se leen desde los mismos archivos que usa cada práctica.
import { armar } from '../consulta/indice.js';
import { conAleman } from './dom.js';

export function crearConsulta(app) {
  const { h, raiz, boton, mostrar } = app;
  let mapa = null;

  async function preparar() {
    if (mapa) return;
    const d = await app.cargarConsulta();
    mapa = armar(d.indice, d.lecciones);
  }
  async function abrir({ leccion: id, grupo } = {}) {
    try { await preparar(); } catch { const e = raiz.querySelector('#consulta-estado'); if (e) e.textContent = 'No pude cargar la consulta. Conéctate una vez para descargarla.'; return; }
    if (id) { const g = mapa.grupos.find((x) => x.lecciones.some((l) => l.id === id)); if (g) return ver(g.lecciones.find((l) => l.id === id), g); }
    lista({ abrir: grupo });
  }
  // `abrir`: id o ids de grupos que salen desplegados (p. ej. «Lecciones de este tema»).
  function lista({ abrir: grupos } = {}) {
    const ab = new Set([grupos].flat().filter(Boolean));
    mostrar('consulta', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Volver', () => app.inicio(), 'enlace', { id: 'consulta-volver', 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Consulta')),
        h('p', { class: 'dato' }, `${mapa.total} lecciones de 30 s, sin conexión. Toca un tema.`),
        ...mapa.grupos.map((g) => h('details', { class: 'grupo', id: `c-${g.id}`, open: ab.has(g.id) || !!app.win.__gruposAbiertos },
          h('summary', {}, h('span', { class: 'grupo-titulo' }, g.titulo), h('span', { class: 'grupo-detalle' }, g.detalle)),
          h('div', { class: 'grupo-cuerpo' }, g.lecciones.map((l) => boton(l.titulo, () => ver(l, g), 'secundario', { id: `consulta-${l.id}`, class: 'consulta-fila' }))))),
      );
    });
  }
  function ver(l, g) {
    const L = l.leccion;
    mostrar('consulta-leccion', () => {
      raiz.append(
        h('header', { class: 'cabecera' }, boton('← Consulta', () => lista(), 'enlace', { id: 'consulta-atras', 'aria-label': 'Volver a la consulta' }), h('h1', {}, l.titulo)),
        h('article', { class: 'leccion', id: 'consulta-articulo' },
          h('p', {}, conAleman(h, L.texto)),
          h('ul', { class: 'ejemplos' }, L.ejemplos.map((e) => h('li', {}, h('span', { lang: 'de', class: 'de' }, e.de), ' — ', h('span', { class: 'es' }, e.es)))),
          L.contraste ? h('div', { class: 'contraste', role: 'group', 'aria-label': 'Contraste' }, L.contraste.map((e) => h('p', {}, h('span', { lang: 'de', class: 'de' }, e.de), h('br'), h('span', { class: 'es' }, e.es)))) : null,
          L.analogia_es ? h('p', { class: 'analogia' }, conAleman(h, L.analogia_es)) : null),
        h('div', { class: 'barra' }, boton('← Consulta', () => lista(), 'primario', { id: 'consulta-volver-lista' })));
    });
  }
  return { abrir, lista, get mapa() { return mapa; } };
}
