// Componentes visuales (T3b): chips de género y caso, íconos, anillo de resultado y confeti de formas.
// Todo con h() de dom.js. El color nunca va solo: forma + palabra (género) o letra + nombre (caso).
import { generoDe, casoDe, articuloDe, CASO } from '../piezas/formato.js';

const ICONOS = {
  piezas: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><circle cx="17" cy="7" r="4"/><path d="M3 21l4-8 4 8z"/><path d="M14 17l3-3 3 3-3 3z"/>',
  sprint: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  moldes: '<path d="M4 8V5h16v3"/><path d="M4 19v-3h16v3"/><rect x="8" y="10" width="8" height="4" rx="1" stroke-dasharray="2 2"/>',
  orden: '<rect x="3" y="4" width="7" height="6" rx="1.5"/><path d="M14 7h7M3 17h7M14 17h7"/>',
  progreso: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  genero: '<rect x="2.5" y="3" width="7" height="7" rx="1"/><circle cx="17" cy="6.5" r="3.5"/><path d="M12 21l4.5-8 4.5 8z"/>',
  pasado: '<path d="M3 12a9 9 0 109-9"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/>',
  oir: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>',
  hablar: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  mazo: '<rect x="6" y="3" width="14" height="14" rx="2"/><path d="M3 8v11a2 2 0 002 2h11"/><path d="M10 8h6M10 12h4"/>',
};
export function icono(h, nombre) {
  const el = h('span', { class: 'icono', 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 24 24" focusable="false">${ICONOS[nombre] || ''}</svg>`;
  return el;
}

export function chipCaso(h, c) {
  const k = typeof c === 'string' ? CASO[c] : c; if (!k) return null;
  return h('span', { class: `chip caso ${k.cls}` }, h('span', { class: 'letra', 'aria-hidden': 'true' }, h('b', {}, k.letra)), h('span', { lang: 'de' }, k.nombre));
}

/** Chip de género con la forma, el artículo y el sustantivo: «■ der Bus». */
export function chipArticulo(h, ej) {
  const g = generoDe(ej), a = articuloDe(ej); if (!g || !a) return null;
  return h('span', { class: `chip ${g.cls}`, title: g.nombre }, h('span', { class: 'forma', 'aria-hidden': 'true' }, g.forma), h('span', { lang: 'de' }, a.texto), h('span', { class: 'dato-chip' }, `(${g.nombre})`));
}

/** «mit + [D Dativ] → [■ der Bus (masculino)]»: la pieza descompuesta con color, forma y texto. */
export function anatomia(h, ej) {
  const caso = chipCaso(h, casoDe(ej)), art = chipArticulo(h, ej); if (!caso) return null;
  return h('p', { class: 'anatomia' }, h('span', { lang: 'de', class: 'de' }, ej.meta.base), h('span', { class: 'mas', 'aria-hidden': 'true' }, '+'), caso, art ? [h('span', { class: 'mas', 'aria-hidden': 'true' }, '→'), art] : null);
}

/** Anillo con el porcentaje (0–1). El número va en HTML, no dentro del SVG. */
export function anillo(h, p, etiqueta) {
  const R = 45, LON = 2 * Math.PI * R, pct = Math.round(Math.max(0, Math.min(1, p)) * 100);
  const doc = h('span').ownerDocument, ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true');
  for (const [cls, extra] of [['pista-anillo', null], ['valor', `${(LON * pct / 100).toFixed(1)} 1000`]]) {
    const c = doc.createElementNS(ns, 'circle'); c.setAttribute('cx', '50'); c.setAttribute('cy', '50'); c.setAttribute('r', String(R)); c.setAttribute('class', cls);
    if (extra) c.setAttribute('stroke-dasharray', extra); svg.append(c);
  }
  return h('div', { class: 'anillo', role: 'img', 'aria-label': etiqueta || `${pct} %` }, svg, h('span', { class: 'num', 'aria-hidden': 'true' }, `${pct} %`));
}

/** Confeti de formas (■ ● ▲ ◆) hecho con CSS: sin texto, oculto con movimiento reducido. */
export function confeti(h) {
  const cols = ['--g-m-fg', '--g-f-fg', '--g-n-fg', '--g-pl-fg', '--c-akk', '--c-dat'];
  return h('div', { class: 'confeti', 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, i) => {
    const el = h('i'); el.style.setProperty('--x', `${4 + ((i * 37) % 92)}%`); el.style.setProperty('--d', `${((i * 53) % 70) / 100}s`); el.style.setProperty('--c', `var(${cols[i % cols.length]})`); return el;
  }));
}
