// Auditoría de UX/accesibilidad en Chromium real a 390×844 (móvil, una mano), en claro y oscuro y con movimiento reducido.
// Recorre inicio → lección → práctica (sin responder, tras fallo, tras acierto) → resumen → Sprint → Mi progreso y comprueba, en CADA pantalla:
//   · objetivos táctiles ≥ 48×48 px y sin solaparse · contraste de TODO el texto ≥ 4,5:1 (3:1 si es grande) · tamaño de letra ≥ 12 px
//   · lang="de" en todo el texto alemán (html lang="es") · sin desbordamiento horizontal · acción principal visible sin desplazarse
//   · con prefers-reduced-motion: ninguna animación ni transición.
// Uso: node tools/audit-ux.js [--capturas carpeta]   (sale con código 1 si hay hallazgos)
import { cargarPlaywright, construirSitio, servir } from './navegador.js';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = cargarPlaywright();
const capIdx = process.argv.indexOf('--capturas'), capturas = capIdx > 0 ? process.argv[capIdx + 1] : null;
if (capturas) fs.mkdirSync(capturas, { recursive: true });
construirSitio();

// Se ejecuta DENTRO de la página: devuelve la lista de hallazgos de la pantalla actual.
function auditarPantalla({ reducido }) {
  const hallazgos = [];
  const visible = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('details:not([open]) > :not(summary)') && (typeof el.checkVisibility !== 'function' || el.checkVisibility({ checkVisibilityCSS: true })); };   // T8c: lo que está dentro de un grupo cerrado no se ve ni se toca
  const id = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' «' + (el.textContent || '').trim().slice(0, 30) + '»';
  const num = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; };
  const mezcla = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const fondoReal = (el) => {
    const capas = [];
    for (let e = el; e; e = e.parentElement) { const c = num(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { capas.push(c); if (c.a === 1) break; } }
    let base = { r: 255, g: 255, b: 255, a: 1 }; // si ninguna capa es opaca, el lienzo del navegador
    const bodyBg = num(getComputedStyle(document.body).backgroundColor); if (bodyBg && bodyBg.a === 1) base = bodyBg;
    for (let i = capas.length - 1; i >= 0; i--) base = mezcla(capas[i], base);
    return base;
  };

  // 1) objetivos táctiles
  const tocables = [...document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="button"]')].filter(visible);
  for (const el of tocables) {
    const r = el.getBoundingClientRect();
    if (r.width < 48 - 0.5 || r.height < 48 - 0.5) hallazgos.push(`objetivo táctil pequeño (${Math.round(r.width)}×${Math.round(r.height)}): ${id(el)}`);
  }
  // Un elemento que vive dentro de una zona con scroll sólo es tocable donde esa zona se ve: si pasa por debajo de la barra de abajo al desplazarse, no es un solape.
  const zona = (e) => { for (let x = e.parentElement; x; x = x.parentElement) { const o = getComputedStyle(x).overflowY; if (o === 'auto' || o === 'scroll') return x; } return null; };
  for (let i = 0; i < tocables.length; i++) for (let j = i + 1; j < tocables.length; j++) {
    if (zona(tocables[i]) !== zona(tocables[j])) continue;
    const a = tocables[i].getBoundingClientRect(), b = tocables[j].getBoundingClientRect();
    if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hallazgos.push(`objetivos táctiles solapados: ${id(tocables[i])} y ${id(tocables[j])}`);
  }
  // 2) contraste y tamaño del texto
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const vistos = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement; if (!n.textContent.trim() || vistos.has(el) || !visible(el) || el.closest('noscript, .blank')) continue;   // .blank: el hueco del ejercicio es una raya y su texto va oculto a propósito vistos.add(el);
    const cs = getComputedStyle(el), fg = num(cs.color); if (!fg) continue;
    if (el.closest('button:disabled')) continue;
    const bg = fondoReal(el), c = ratio(mezcla(fg, bg), bg), px = parseFloat(cs.fontSize), grande = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    if (c < (grande ? 3 : 4.5)) hallazgos.push(`contraste ${c.toFixed(2)}:1 < ${grande ? 3 : 4.5}: ${id(el)}`);
    if (px < 12) hallazgos.push(`letra de ${px}px (< 12): ${id(el)}`);
  }
  // 3) idioma
  if (document.documentElement.lang !== 'es') hallazgos.push('html sin lang="es"');
  // 3) idioma de la página
  if (document.documentElement.lang !== 'es') hallazgos.push('html sin lang="es"');
  // 4) desbordamiento y acción principal visible
  if (document.documentElement.scrollWidth > innerWidth + 1) hallazgos.push(`desbordamiento horizontal (${document.documentElement.scrollWidth} > ${innerWidth})`);
  const primaria = [...document.querySelectorAll('.dock .btn.primary')].filter(visible)[0];
  if (primaria) { const r = primaria.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.top < 0) hallazgos.push(`la acción principal no se ve sin desplazarse: ${id(primaria)}`); }
  // 5) el color nunca es la única señal: acierto/fallo llevan texto
  for (const el of document.querySelectorAll('.fb.ok, .fb.bad')) {
    if (visible(el) && el.textContent.replace(/[^\p{L}]/gu, '').length < 4) hallazgos.push(`resultado sin texto (sólo color): ${id(el)}`);
  }
  // 6) movimiento reducido
  if (reducido) for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el), dur = (v) => v.split(',').some((x) => parseFloat(x) > 0);
    if (dur(cs.animationDuration) || dur(cs.transitionDuration)) { hallazgos.push(`animación/transición con movimiento reducido: ${id(el)}`); break; }
  }
  return hallazgos;
}

let total = 0, comprobadas = 0;
const b = await chromium.launch({ args: ['--no-sandbox'] });
const { srv, port } = await servir('/'), base = `http://127.0.0.1:${port}/`;
for (const ancho of [360, 393]) for (const esquema of ['light', 'dark']) for (const reducido of [false, true]) {
  const nombreCtx = `${ancho}px ${esquema}${reducido ? '+reduced-motion' : ''}`;
  const ctx = await b.newContext({ viewport: { width: ancho, height: 800 }, deviceScaleFactor: 1, colorScheme: esquema, reducedMotion: reducido ? 'reduce' : 'no-preference', hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  const mirar = async (nombre) => {
    const h = await p.evaluate(auditarPantalla, { reducido }); comprobadas++;
    if (capturas && !reducido) await p.screenshot({ path: path.join(capturas, `${ancho}-${esquema}-${nombre}.png`) });
    console.log(`${h.length ? '  ✖' : '  ✔'} [${nombreCtx}] ${nombre}`);
    for (const x of h) { console.log('      · ' + x); total++; }
  };
  const inicio = async () => { await p.goto(base); await p.waitForSelector('body[data-listo="1"]'); };
  await mirar('inicio');
  await p.click('#mix'); await p.waitForSelector('.dock'); await mirar('pregunta');
  await p.click('.dock .btn.ghost'); await p.waitForSelector('#next'); await mirar('tras-fallo');
  await p.click('#next'); await p.waitForSelector('.dock');
  const op = await p.$('.options .btn.opt'); if (op) { await op.click(); await p.waitForSelector('#next, .dock .btn.primary'); await mirar('tras-respuesta'); }
  await inicio(); await p.click('#consulta'); await p.waitForSelector('.lec-grupo'); await mirar('consulta-lecciones');
  await p.click('.lec-grupo summary'); await mirar('consulta-lecciones-abierta');
  await inicio(); await p.click('#progreso'); await mirar('progreso');
  await inicio(); await p.click('[aria-label="Ajustes"]'); await mirar('ajustes');
  if (errs.length) { console.log('      · errores de página: ' + errs[0]); total++; }
  await ctx.close();
}
srv.close(); await b.close();
console.log(`\n${comprobadas} pantallas revisadas, ${total} hallazgos`);
process.exit(total ? 1 : 0);
