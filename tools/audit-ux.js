// Auditoría de UX/accesibilidad en Chromium real a 390×844 (móvil, una mano), en claro y oscuro y con movimiento reducido.
// Recorre (T4: Orden; T8: Hablar con voz simulada, sin voz alemana y sin soporte de voz) inicio → lección → práctica (sin responder, tras fallo, tras acierto) → resumen → Sprint → Mi progreso y comprueba, en CADA pantalla:
//   · objetivos táctiles ≥ 48×48 px y sin solaparse · contraste de TODO el texto ≥ 4,5:1 (3:1 si es grande) · tamaño de letra ≥ 14 px
//   · lang="de" en todo el texto alemán (html lang="es") · sin desbordamiento horizontal · acción principal visible sin desplazarse
//   · con prefers-reduced-motion: ninguna animación ni transición.
// Uso: node tools/audit-ux.js [--capturas carpeta]   (sale con código 1 si hay hallazgos)
import { cargarPlaywright, construirSitio, servir, vozSimulada } from './navegador.js';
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
  for (let i = 0; i < tocables.length; i++) for (let j = i + 1; j < tocables.length; j++) {
    const a = tocables[i].getBoundingClientRect(), b = tocables[j].getBoundingClientRect();
    if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hallazgos.push(`objetivos táctiles solapados: ${id(tocables[i])} y ${id(tocables[j])}`);
  }
  // 2) contraste y tamaño del texto
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const vistos = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement; if (!n.textContent.trim() || vistos.has(el) || !visible(el) || el.closest('noscript')) continue; vistos.add(el);
    const cs = getComputedStyle(el), fg = num(cs.color); if (!fg) continue;
    if (el.closest('button:disabled')) continue;
    const bg = fondoReal(el), c = ratio(mezcla(fg, bg), bg), px = parseFloat(cs.fontSize), grande = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    if (c < (grande ? 3 : 4.5)) hallazgos.push(`contraste ${c.toFixed(2)}:1 < ${grande ? 3 : 4.5}: ${id(el)}`);
    if (px < 14) hallazgos.push(`letra de ${px}px (< 14): ${id(el)}`);
  }
  // 3) idioma
  if (document.documentElement.lang !== 'es') hallazgos.push('html sin lang="es"');
  for (const el of document.querySelectorAll('.de, .frase, button.opcion:not([lang="es"]), .hueco.ok, .hueco.mal')) {
    if (visible(el) && !el.closest('[lang="de"]')) hallazgos.push(`texto alemán sin lang="de": ${id(el)}`);
  }
  // 4) desbordamiento y acción principal visible
  if (document.documentElement.scrollWidth > innerWidth + 1) hallazgos.push(`desbordamiento horizontal (${document.documentElement.scrollWidth} > ${innerWidth})`);
  const primaria = [...document.querySelectorAll('button.primario')].filter(visible)[0];
  if (primaria) { const r = primaria.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.top < 0) hallazgos.push(`la acción principal no se ve sin desplazarse: ${id(primaria)} (bottom ${Math.round(r.bottom)} > ${innerHeight})`); }
  // 5b) T11: el color nunca es la única señal. Los chips llevan texto (y la forma o la letra); lo marcado como acierto/fallo lleva símbolo, texto o un borde distinto, no sólo otro color.
  for (const el of document.querySelectorAll('.chip')) {
    if (!visible(el)) continue;
    const t = [...el.querySelectorAll('span, b')].filter((x) => x.getAttribute('aria-hidden') !== 'true' || x.matches('.letra')).map((x) => x.textContent).join('').trim() || el.textContent.trim();
    if (t.replace(/[^\p{L}]/gu, '').length < 1) hallazgos.push(`chip sin texto (sólo color): ${id(el)}`);
    if (el.classList.contains('caso') && !el.querySelector('.letra b')?.textContent.trim()) hallazgos.push(`chip de caso sin letra: ${id(el)}`);
  }
  for (const el of document.querySelectorAll('.ok, .mal, .acierto, .fallo, .correcta, .incorrecta')) {
    if (!visible(el) || el.matches('.hueco')) continue;   // el hueco muestra la forma correcta en acierto y en fallo; lo que dice «fallaste» es el panel (abajo)
    if (el.matches('.panel')) { if (el.textContent.replace(/[^\p{L}]/gu, '').length < 8) hallazgos.push(`panel de resultado sin texto (sólo color): ${id(el)}`); continue; }
    const marca = /[✔✓✖✗×✘]/.test(el.textContent) || ['::before', '::after'].some((q) => { const c = getComputedStyle(el, q).content; return c && c !== 'none' && c !== 'normal'; }) || el.querySelector('svg, .icono, .forma');
    const cs = getComputedStyle(el), borde = cs.borderStyle !== 'none' && parseFloat(cs.borderWidth) >= 2 || cs.textDecorationLine !== 'none' || cs.outlineStyle !== 'none';
    if (!marca && !borde) hallazgos.push(`estado ok/mal sólo por color: ${id(el)}`);
  }
  // 5) movimiento reducido
  if (reducido) for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el), dur = (v) => v.split(',').some((x) => parseFloat(x) > 0);
    if (dur(cs.animationDuration) || dur(cs.transitionDuration)) { hallazgos.push(`animación/transición con movimiento reducido: ${id(el)}`); break; }
  }
  return hallazgos;
}

let total = 0, comprobadas = 0;
const b = await chromium.launch({ args: ['--no-sandbox'] });
const { srv, port } = await servir('/'), base = `http://127.0.0.1:${port}/`;
for (const esquema of ['light', 'dark']) for (const reducido of [false, true]) {
  const nombreCtx = `${esquema}${reducido ? '+reduced-motion' : ''}`;
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: esquema, reducedMotion: reducido ? 'reduce' : 'no-preference', hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(vozSimulada);   // T8: voz del sistema SIMULADA (con voz alemana; «#sin-aleman» y «#sin-soporte» para los casos sin voz)
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  const mirar = async (nombre) => {
    const h = await p.evaluate(auditarPantalla, { reducido }); comprobadas++;
    if (capturas && !reducido) await p.screenshot({ path: path.join(capturas, `${esquema}-${nombre}.png`) });
    console.log(`${h.length ? '  ✖' : '  ✔'} [${nombreCtx}] ${nombre}${h.length ? '' : ''}`);
    for (const x of h) { console.log('      · ' + x); total++; }
  };
  // «Siguiente» debe poder pulsarse con el dedo: si otro elemento lo tapa, se informa (con datos) en vez de colgarse 30 s.
  const siguiente = async (donde) => {
    const r = await p.evaluate(() => { const b = document.getElementById('siguiente'), s = b.getBoundingClientRect(), e = document.elementFromPoint(s.x + s.width / 2, s.y + s.height / 2);
      return { ok: e === b || b.contains(e), tapa: e && `${e.tagName}.${e.className}`, y: Math.round(s.y), alto: Math.round(s.height), vista: innerHeight, scroll: document.scrollingElement.scrollTop, total: document.scrollingElement.scrollHeight }; });
    if (!r.ok) { console.log(`      · [${nombreCtx}] ${donde}: «Siguiente» tapado por ${r.tapa} (${JSON.stringify(r)})`); total++; }
    await p.evaluate(() => document.getElementById('siguiente').click());
  };
  await mirar('inicio-plegado');   // T8c: como lo ve Jorge al abrir: «Siguiente recomendado» + grupos cerrados
  // T10 · A (viaje de Jorge): «Empezar» + 4 temas + 3 discretas = ≤ 9 entradas, todas ≥ 48 px y dentro de la pantalla (390×844) sin desplazar.
  { const r = await p.evaluate(() => { const vis = [...document.querySelectorAll('#app button, #app summary, #app a[href]')].filter((e) => e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && e.getBoundingClientRect().height > 0);
      return { n: vis.length, ids: vis.map((e) => e.id), entradas: vis.map((e) => { const r = e.getBoundingClientRect(); return [e.id || e.textContent.trim().slice(0, 14), Math.round(r.height), Math.round(r.bottom)]; }), alto: innerHeight, alto_pagina: document.scrollingElement.scrollHeight }; });
    const esperado = ['siguiente-recomendado', 'tema-preposiciones', 'tema-verbos', 'tema-sustantivos', 'tema-frases', 'abrir-mazo', 'consulta-btn', 'progreso-btn'];
    if (JSON.stringify(r.ids.filter((x) => x !== 'instalar')) !== JSON.stringify(esperado) || r.entradas.some(([, alto, fondo]) => alto < 48 || fondo > r.alto) || r.alto_pagina > r.alto + 1) { console.log(`      · [${nombreCtx}] inicio: ${JSON.stringify(r)}`); total++; } }
  // cada tema es una pantalla con ≤ 5 filas de práctica (≥ 48 px, dentro de la pantalla) y «← Volver» pulsable
  for (const t of ['preposiciones', 'verbos', 'sustantivos', 'frases']) {
    await p.click(`#tema-${t}`); await p.waitForSelector('#tema-volver'); await mirar(`tema-${t}`);
    const r = await p.evaluate(() => { const vis = [...document.querySelectorAll('#app button')].filter((e) => e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && e.getBoundingClientRect().height > 0);
      return { filas: vis.filter((e) => e.classList.contains('fila')).map((e) => Math.round(e.getBoundingClientRect().height)), n: vis.length, volver: Math.round(document.querySelector('#tema-volver').getBoundingClientRect().height) }; });
    if (r.filas.length < 3 || r.filas.length > 5 || r.filas.some((h) => h < 48) || r.volver < 48 || r.n > 12) { console.log(`      · [${nombreCtx}] tema ${t}: ${JSON.stringify(r)}`); total++; }
    { const tocable = await p.evaluate(() => { const b = document.querySelector('#tema-volver'), s = b.getBoundingClientRect(), e = document.elementFromPoint(s.x + s.width / 2, s.y + s.height / 2); return e === b || b.contains(e); });
      if (!tocable) { console.log(`      · [${nombreCtx}] tema ${t}: «← Volver» tapado por otro elemento`); total++; } }   // T11: «volver» siempre pulsable
    await p.click('#tema-volver'); await p.waitForSelector('#siguiente-recomendado');
  }
  await ctx.addInitScript(() => { window.__gruposAbiertos = true; });   // el resto del recorrido necesita los botones a la vista
  await p.goto(p.url()); await p.waitForSelector('body[data-listo="1"]'); await mirar('inicio');
  await p.click('#abrir-mazo'); await p.waitForSelector('#mazo-vacio'); await mirar('mazo-vacio'); await p.click('#inicio'); await p.waitForSelector('#practicar');
  await p.click('#practicar'); await p.waitForSelector('#a-practicar'); await mirar('leccion');
  await p.click('#a-practicar'); await p.waitForSelector('button.opcion'); await mirar('practica-pregunta');
  // fallo: se pulsa cualquier opción; si fue la correcta, se pulsa otra en el siguiente ejercicio hasta ver el panel de fallo
  let vistoFallo = false, vistoAcierto = false;
  for (let i = 0; i < 10 && !(vistoFallo && vistoAcierto); i++) {
    const opciones = await p.$$eval('button.opcion', (bs) => bs.map((x) => x.dataset.opcion));
    if (!opciones.length) break;
    await p.click(`[data-opcion="${opciones[0]}"]`); await p.waitForSelector('#siguiente');
    const fallo = await p.$('.panel.fallo');
    if (fallo && !vistoFallo) { vistoFallo = true; await mirar('practica-fallo'); }
    else if (!fallo && !vistoAcierto) { vistoAcierto = true; await mirar('practica-acierto'); }
    await p.click('#siguiente');
  }
  // completar la serie para ver el resumen
  for (let i = 0; i < 30 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'practica'; i++) {
    const op = await p.$('button.opcion'); if (op) { await op.click(); await p.waitForSelector('#siguiente'); }
    await p.click('#siguiente');
  }
  await p.waitForSelector('#resultado'); await mirar('resumen');
  // T3: Sprint (listo → pregunta → tras acierto/fallo → resumen), Mi progreso y la confirmación de restaurar una copia
  await p.click('#inicio'); await p.waitForSelector('#sprint');
  await p.click('#sprint'); await p.waitForSelector('#empezar-sprint'); await mirar('sprint-listo');
  await p.click('#empezar-sprint'); await p.waitForSelector('button.opcion'); await mirar('sprint-pregunta');
  let sFallo = false, sAcierto = false;
  for (let i = 0; i < 40 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'sprint'; i++) {
    const op = await p.$('button.opcion'); if (!op) break;
    await op.click(); await p.waitForSelector('#siguiente');
    const fallo = await p.$('.panel.fallo');
    if (fallo && !sFallo) { sFallo = true; await mirar('sprint-fallo'); } else if (!fallo && !sAcierto) { sAcierto = true; await mirar('sprint-acierto'); }
    await p.click('#siguiente');
  }
  await p.waitForSelector('#sprint-aciertos'); await mirar('sprint-resumen');
  await p.click('#ver-progreso'); await p.waitForSelector('#dominadas'); await mirar('progreso');
  await p.setInputFiles('#archivo-copia', { name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await p.waitForSelector('#confirmar-restaurar'); await mirar('progreso-confirmar-restaurar');
  // T4: Orden de la oración — lección, Clasificar (pregunta, acierto, fallo), resumen y Mover inicio (pregunta, fallo, acierto, resumen)
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]'); await p.waitForSelector('#orden-clasificar');
  await mirar('inicio-con-orden');
  await p.click('#orden-clasificar'); await p.waitForSelector('#a-practicar-orden'); await mirar('orden-leccion');
  await p.click('#a-practicar-orden'); await p.waitForSelector('button.opcion'); await mirar('orden-clasificar-pregunta');
  let oFallo = false, oAcierto = false;
  // Si una serie sale perfecta (en CI pasa a veces), se repite con otra fase de botones hasta ver un fallo: lo que se audita es la pantalla de fallo, no la suerte
  for (let ronda = 0; ronda < 4 && !oFallo; ronda++) {
    if (ronda) { await p.click('#otra'); await p.waitForSelector('button.opcion'); }
    for (let i = 0; i < 40 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'orden-clasificar'; i++) {
      const botones = await p.$$eval('button.opcion', (bs) => bs.map((x) => x.dataset.opcion)); if (!botones.length) break;
      await p.click(`[data-opcion="${botones[((i >> 1) + ronda) % botones.length]}"]`); await p.waitForSelector('#siguiente');
      const fallo = await p.$('.panel.fallo');
      if (fallo && !oFallo) { oFallo = true; await mirar('orden-clasificar-fallo'); } else if (!fallo && !oAcierto) { oAcierto = true; await mirar('orden-clasificar-acierto'); }
      await p.click('#siguiente');
    }
    await p.waitForSelector('#resultado'); if (!ronda) await mirar('orden-resumen');
  }
  await p.click('#inicio'); await p.waitForSelector('#orden-mover'); await p.click('#orden-mover'); await p.waitForSelector('button.opcion'); await mirar('orden-mover-pregunta');
  let mFallo = false, mAcierto = false;
  for (let i = 0; i < 40 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'orden-mover'; i++) {
    const botones = await p.$$eval('button.opcion', (bs) => bs.map((x) => x.dataset.opcion)); if (!botones.length) break;
    await p.click(`[data-opcion="${botones[(i >> 1) % botones.length]}"]`); await p.waitForSelector('#siguiente');
    const fallo = await p.$('.panel.fallo');
    if (fallo && !mFallo) { mFallo = true; await mirar('orden-mover-fallo'); } else if (!fallo && !mAcierto) { mAcierto = true; await mirar('orden-mover-acierto'); }
    await p.click('#siguiente');
  }
  await p.waitForSelector('#resultado'); await mirar('orden-mover-resumen');
  // T5: Moldes — lección, pregunta (bloque), acierto, fallo, mezcla y resumen de «dónde y adónde»; y un fallo de conectores
  await p.click('#inicio'); await p.waitForSelector('#caso-dos-vias'); await mirar('inicio-con-moldes');
  await p.click('#caso-dos-vias'); await p.waitForSelector('#a-practicar-moldes'); await mirar('moldes-leccion');
  await p.click('#a-practicar-moldes'); await p.waitForSelector('button.opcion'); await mirar('moldes-pregunta');
  let moFallo = false, moAcierto = false, moMezcla = false;
  for (let i = 0; i < 250 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'moldes-practica'; i++) {
    const botones = await p.$$eval('button.opcion', (bs) => bs.map((x) => x.dataset.opcion)); if (!botones.length) break;
    await p.click(`[data-opcion="${botones[i % 3]}"]`); await p.waitForSelector('#siguiente');
    const fallo = await p.$('.panel.fallo');
    if (fallo && !moFallo) { moFallo = true; await mirar('moldes-fallo'); } else if (!fallo && !moAcierto) { moAcierto = true; await mirar('moldes-acierto'); }
    if (!moMezcla && /mezclados/.test(await p.textContent('#avance'))) { moMezcla = true; await mirar('moldes-mezcla'); }
    await p.click('#siguiente');
  }
  await p.waitForSelector('#resultado'); await mirar('moldes-resumen');
  await p.click('#inicio'); await p.waitForSelector('#moldes-conectores'); await p.click('#moldes-conectores'); await p.waitForSelector('#a-practicar-moldes'); await mirar('moldes-leccion-conectores');
  await p.click('#a-practicar-moldes'); await p.waitForSelector('button.opcion');
  let cFallo = false;
  for (let i = 0; i < 40 && !cFallo; i++) {
    const botones = await p.$$eval('button.opcion', (bs) => bs.map((x) => x.dataset.opcion)); if (!botones.length) break;
    await p.click(`[data-opcion="${botones[i % 3]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo')) { cFallo = true; await mirar('moldes-conectores-fallo'); }
    else await p.click('#siguiente');
  }
  // T5a: Verbos con Dativ (lección, pregunta, fallo con la rutina, resumen)
  await p.goto(p.url()); await p.waitForSelector('#verbos-dativ'); await mirar('inicio-con-verbos');
  await p.click('#verbos-dativ'); await p.waitForSelector('#a-practicar-verbos'); await mirar('verbos-leccion');
  await p.click('#a-practicar-verbos'); await p.waitForSelector('button.opcion'); await mirar('verbos-pregunta');
  let vFallo = false;
  for (let i = 0; i < 80 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'verbos-practica'; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    await p.click(`[data-opcion="${bs[i === 0 ? 1 : 0]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo') && !vFallo) { vFallo = true; await mirar('verbos-fallo'); }
    await siguiente('verbos');
  }
  await p.waitForSelector('#resultado'); await mirar('verbos-resumen');
  if (!vFallo) { console.log('  ✖ no se pudo provocar un fallo en Verbos con Dativ'); total++; }
  // T8b: Caso — preposiciones con Dativ / Akkusativ (lección, pregunta, fallo con la rutina, resumen) y mezcla
  await p.goto(p.url()); await p.waitForSelector('#caso-dativ'); await mirar('inicio-con-caso');
  await p.click('#caso-dativ'); await p.waitForSelector('#a-practicar-caso'); await mirar('caso-leccion');
  await p.click('#a-practicar-caso'); await p.waitForSelector('button.opcion'); await mirar('caso-pregunta');
  let csFallo = false;
  for (let i = 0; i < 80 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'caso-practica'; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    await p.click(`[data-opcion="${bs[(i + (csFallo ? 0 : 1)) % bs.length]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo') && !csFallo) { csFallo = true; await mirar('caso-fallo'); }
    await siguiente('caso');
  }
  await p.waitForSelector('#resultado'); await mirar('caso-resumen');
  if (!csFallo) { console.log('  ✖ no se pudo provocar un fallo en Caso'); total++; }
  await p.click('#inicio'); await p.waitForSelector('#caso-mezcla'); await p.click('#caso-mezcla'); await p.waitForSelector('button.opcion'); await mirar('caso-mezcla-pregunta');
  await p.click('[aria-label="Salir de la serie"]'); await p.waitForSelector('#caso-dos-vias'); await p.click('#caso-dos-vias'); await p.waitForSelector('#a-practicar-moldes, button.opcion'); await mirar('caso-dos-vias-moldes');
  // T6: Género (lección, lista, pregunta, fallo con la rutina, mezcla, resumen, sustantivos) y Mi mazo (vacío, lista, tarjeta con editor, repaso, resumen)
  await p.goto(p.url()); await p.waitForSelector('#genero-terminaciones'); await mirar('inicio-con-genero');
  await p.evaluate(() => window.__dg.genero.abrir('terminaciones', { soloLeccion: true })); await p.waitForSelector('#a-practicar-genero'); await mirar('genero-leccion');
  await p.click('#ver-lista'); await p.waitForSelector('#lista-terminaciones'); await mirar('genero-lista');
  await p.goto(p.url()); await p.waitForSelector('#genero-terminaciones'); await p.click('#genero-terminaciones');
  await p.waitForSelector('#a-practicar-genero, button.opcion'); if (await p.$('#a-practicar-genero')) await p.click('#a-practicar-genero');
  await p.waitForSelector('button.opcion'); await mirar('genero-pregunta');
  let gFallo = false, gMezcla = false;
  for (let i = 0; i < 80 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'genero-practica'; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    if (!gMezcla && i >= 60) { gMezcla = true; await mirar('genero-mezcla'); }
    await p.click(`[data-opcion="${bs[(i + (gFallo ? 0 : 1)) % bs.length]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo') && !gFallo) { gFallo = true; await mirar('genero-fallo'); }
    await siguiente('genero');
  }
  await p.waitForSelector('#resultado'); await mirar('genero-resumen');
  if (!gFallo) { console.log('  ✖ no se pudo provocar un fallo en Género'); total++; }
  await p.goto(p.url()); await p.waitForSelector('#genero-sustantivos'); await p.click('#genero-sustantivos'); await p.waitForSelector('button.opcion'); await mirar('genero-sustantivos-pregunta');
  for (let i = 0; i < 40 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'genero-practica'; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    await p.click(`[data-opcion="${bs[i % bs.length]}"]`); await p.waitForSelector('#siguiente'); await siguiente('genero-sustantivos');
  }
  await p.waitForSelector('#resultado');
  await p.goto(p.url()); await p.waitForSelector('#abrir-mazo'); await p.click('#abrir-mazo'); await p.waitForSelector('#lista-mazo'); await mirar('mazo-lista');
  await p.click('[data-abrir]'); await p.waitForSelector('#nota-texto'); await mirar('mazo-tarjeta');
  await p.fill('#nota-texto', 'Die Wohnung ist klein, aber schön.'); await p.click('#guardar-nota'); await p.waitForFunction(() => document.getElementById('nota-estado').textContent.length > 0); await mirar('mazo-tarjeta-guardada');
  await p.click('#quitar'); await p.waitForSelector('#confirmar-quitar'); await mirar('mazo-quitar-confirmar'); await p.click('#cancelar-quitar');
  await p.click('#volver-mazo'); await p.waitForSelector('#lista-mazo'); await p.click('#repasar-mazo, #repasar-igual'); await p.waitForSelector('button.opcion'); await mirar('mazo-repaso');
  for (let i = 0; i < 40 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'mazo-practica'; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    await p.click(`[data-opcion="${bs[i % bs.length]}"]`); await p.waitForSelector('#siguiente'); await siguiente('mazo');
  }
  await p.waitForSelector('#resultado'); await mirar('mazo-resumen');
  await p.goto(p.url()); await p.waitForSelector('#progreso-btn'); await p.click('#progreso-btn'); await p.waitForSelector('#genero-progreso'); await mirar('progreso-genero-y-mazo');
  // T7: Pasado (lección, pregunta, fallo con la rutina, resumen), conjugar (elegir verbo, pregunta, resumen con la ficha), moldes de pasado, Sprint y progreso
  await p.goto(p.url()); await p.waitForSelector('#pasado-practicar'); await mirar('inicio-con-pasado');
  await p.evaluate(() => window.__dg.pasado.abrir('serie', { soloLeccion: true })); await p.waitForSelector('#a-practicar-pasado'); await mirar('pasado-leccion');
  await p.goto(p.url()); await p.waitForSelector('#pasado-practicar'); await p.click('#pasado-practicar');
  await p.waitForSelector('#a-practicar-pasado, button.opcion'); if (await p.$('#a-practicar-pasado')) await p.click('#a-practicar-pasado');
  await p.waitForSelector('button.opcion'); await mirar('pasado-pregunta');
  let paFallo = false;
  for (let i = 0; i < 40 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'pasado-practica'; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    await p.click(`[data-opcion="${bs[i === 0 ? 1 : 0]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo') && !paFallo) { paFallo = true; await mirar('pasado-fallo'); }
    await siguiente('pasado');
  }
  await p.waitForSelector('#resultado'); await mirar('pasado-resumen');
  if (!paFallo) { console.log('  ✖ no se pudo provocar un fallo en Pasado'); total++; }
  await p.goto(p.url()); await p.waitForSelector('#pasado-conjugar'); await p.click('#pasado-conjugar'); await p.waitForSelector('#a-practicar-pasado, #conjugar-sugerido'); if (await p.$('#a-practicar-pasado')) { await mirar('pasado-conjugar-leccion'); await p.click('#a-practicar-pasado'); }
  await p.waitForSelector('#conjugar-sugerido'); await mirar('pasado-elegir-verbo');
  await p.click('[data-verbo="fahren"]'); await p.waitForSelector('button.opcion'); await mirar('pasado-conjugar-pregunta');
  for (let i = 0; i < 80 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'pasado-practica'; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    await p.click(`[data-opcion="${bs[0]}"]`); await p.waitForSelector('#siguiente'); await siguiente('pasado');
  }
  await p.waitForSelector('#ficha-verbo'); await mirar('pasado-conjugar-resumen-ficha');
  await p.goto(p.url()); await p.waitForSelector('#moldes-pasado'); await p.click('#moldes-pasado'); await p.waitForSelector('#a-practicar-moldes, button.opcion');
  if (await p.$('#a-practicar-moldes')) { await mirar('moldes-pasado-leccion'); await p.click('#a-practicar-moldes'); }
  await p.waitForSelector('button.opcion'); await mirar('moldes-pasado-pregunta');
  { const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion)); await p.click(`[data-opcion="${bs[0]}"]`); await p.waitForSelector('#siguiente'); await mirar('moldes-pasado-respuesta'); }
  await p.goto(p.url()); await p.waitForSelector('#sprint-pasado'); await p.click('#sprint-pasado'); await p.waitForSelector('#empezar-sprint-pasado, #a-practicar-pasado');
  if (await p.$('#a-practicar-pasado')) await p.click('#a-practicar-pasado');
  await p.waitForSelector('#empezar-sprint-pasado'); await mirar('sprint-pasado-listo'); await p.click('#empezar-sprint-pasado'); await p.waitForSelector('button.opcion');
  for (let i = 0; i < 20; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    await p.click(`[data-opcion="${bs[i === 3 ? 1 : 0]}"]`); await p.waitForSelector('#siguiente'); await siguiente('sprint-pasado');
  }
  await p.waitForSelector('#sprint-media'); await mirar('sprint-pasado-resumen');
  await p.goto(p.url()); await p.waitForSelector('#progreso-btn'); await p.click('#progreso-btn'); await p.waitForSelector('#pasado-progreso'); await mirar('progreso-pasado');
  // T9: Caso y adjetivos (lección, pregunta, fallo con diagnóstico y rutina, resumen, adjetivos, mezcla, Sprint, progreso). Las respuestas se leen del propio contenido para provocar un fallo seguro.
  const respD = await p.evaluate(async () => Object.fromEntries((await (await fetch('content/declinacion/ejercicios.json')).json()).items.map(e => [e.id, e.answer])));
  let dFallo = false;
  const jugarD = async (donde, { fallarEn = 1, foto } = {}) => {
    let fotoHecha = false;
    for (let i = 0; i < 30 && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'declinacion-practica'; i++) {
      await p.waitForSelector('button.opcion, #resultado, #sprint-media'); if (await p.$('#resultado, #sprint-media')) break;   // el resumen del Sprint espera al historial
      const { id, ops } = await p.evaluate(() => ({ id: document.getElementById('app').dataset.item, ops: [...document.querySelectorAll('button.opcion')].map((b) => b.dataset.opcion) }));
      await p.click(`[data-opcion="${i === fallarEn ? ops.find((o) => o !== respD[id]) : respD[id]}"]`); await p.waitForSelector('#siguiente');
      if (await p.$('.panel.fallo')) { if (foto && !fotoHecha) { fotoHecha = true; await mirar(foto); } dFallo = true; }
      await siguiente(donde);
    }
  };
  await p.goto(p.url()); await p.waitForSelector('#decl-articulo'); await mirar('inicio-con-declinacion');
  await p.evaluate(() => window.__dg.declinacion.abrir('adjetivo', { soloLeccion: true })); await p.waitForSelector('#a-practicar-declinacion'); await mirar('declinacion-leccion-adjetivo');
  await p.goto(p.url()); await p.waitForSelector('#decl-articulo'); await p.evaluate(() => window.__dg.declinacion.abrir('articulo', { soloLeccion: true })); await p.waitForSelector('#a-practicar-declinacion'); await mirar('declinacion-leccion-articulo'); await p.click('#a-practicar-declinacion');
  await p.waitForSelector('button.opcion'); await mirar('declinacion-pregunta-articulo');
  await jugarD('declinacion', { foto: 'declinacion-fallo-articulo' }); await p.waitForSelector('#resultado'); await mirar('declinacion-resumen');
  await p.goto(p.url()); await p.waitForSelector('#decl-adjetivo'); await p.click('#decl-adjetivo'); await p.waitForSelector('#a-practicar-declinacion, button.opcion'); if (await p.$('#a-practicar-declinacion')) await p.click('#a-practicar-declinacion');
  await p.waitForSelector('button.opcion'); await mirar('declinacion-pregunta-adjetivo'); await jugarD('declinacion-adjetivo', { foto: 'declinacion-fallo-adjetivo' }); await p.waitForSelector('#resultado');
  await p.goto(p.url()); await p.waitForSelector('#decl-mezcla'); await p.click('#decl-mezcla'); await p.waitForSelector('button.opcion'); await mirar('declinacion-pregunta-mezcla'); await jugarD('declinacion-mezcla', { fallarEn: 2 }); await p.waitForSelector('#resultado');
  await p.goto(p.url()); await p.waitForSelector('#sprint-declinacion'); await p.click('#sprint-declinacion'); await p.waitForSelector('#empezar-sprint-declinacion'); await mirar('sprint-declinacion-listo');
  await p.click('#empezar-sprint-declinacion'); await p.waitForSelector('button.opcion'); await mirar('sprint-declinacion-pregunta'); await jugarD('sprint-declinacion', { fallarEn: 3 });
  await p.waitForSelector('#sprint-media'); await mirar('sprint-declinacion-resumen');
  await p.goto(p.url()); await p.waitForSelector('#progreso-btn'); await p.click('#progreso-btn'); await p.waitForSelector('#declinacion-progreso'); await mirar('progreso-declinacion');
  if (!dFallo) { console.log('  ✖ no se pudo provocar un fallo en Caso y adjetivos'); total++; }
  // T5b: Sprint de Orden (listo, pregunta de cada tramo, fallo y resumen con comparación)
  await p.goto(p.url()); await p.waitForSelector('#sprint-orden'); await p.click('#sprint-orden'); await p.waitForSelector('#empezar-sprint-orden'); await mirar('sprint-orden-listo');
  await p.click('#empezar-sprint-orden'); await p.waitForSelector('button.opcion'); await mirar('sprint-orden-clasificar');
  let soFallo = false, soMover = false;
  for (let i = 0; i < 20; i++) {
    await p.waitForSelector('button.opcion'); const bs = await p.$$eval('button.opcion', (x) => x.map((y) => y.dataset.opcion));
    if (i === 10 && !soMover) { soMover = true; await mirar('sprint-orden-mover'); }
    await p.click(`[data-opcion="${bs[i === 3 ? 1 : 0]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo') && !soFallo) { soFallo = true; await mirar('sprint-orden-fallo'); }
    await siguiente('sprint-orden');
  }
  await p.waitForSelector('#sprint-media'); await mirar('sprint-orden-resumen');
  if (!soFallo) { console.log('  ✖ no se pudo provocar un fallo en el Sprint de Orden'); total++; }
  // T8: Hablar (Piezas): lección, listo, pregunta, oír, «no me salió» (con Siguiente), resumen, modo en silencio y progreso; luego sin voz alemana y sin soporte de voz
  const alcanzable = async (sel) => { const r = await p.evaluate((q) => { const b = document.querySelector(q), s = b.getBoundingClientRect(), e = document.elementFromPoint(s.x + s.width / 2, s.y + s.height / 2); return { ok: e === b || b.contains(e), dentro: s.bottom <= innerHeight + 1 && s.top >= 0 }; }, sel);
    if (!r.ok || !r.dentro) { console.log(`      · [${nombreCtx}] Hablar: ${sel} no se puede tocar sin desplazarse (${JSON.stringify(r)})`); total++; } };
  const jugarHablar = async (boton, tope = 14) => { for (let i = 0; i < tope && (await p.evaluate(() => document.getElementById('app').dataset.pantalla)) === 'hablar-practica'; i++) { await p.click(boton); await p.waitForTimeout(15); } };
  await p.goto(p.url()); await p.waitForSelector('#hablar-piezas'); await mirar('inicio-con-hablar');
  await p.click('#hablar-piezas'); await p.waitForSelector('#a-practicar-hablar'); await mirar('hablar-leccion'); await p.click('#a-practicar-hablar');
  await p.waitForSelector('#hablar-empezar'); await mirar('hablar-listo'); await p.click('#hablar-empezar'); await p.waitForSelector('#nivel-solo'); await mirar('hablar-pregunta');
  await alcanzable('#nivel-solo'); await alcanzable('#nivel-esfuerzo'); await alcanzable('#nivel-no'); await alcanzable('#oir');
  await p.click('#oir'); await p.waitForFunction(() => (window.__dichas || []).length === 1); await p.click('#oir-lenta'); await p.waitForFunction(() => (window.__dichas || []).length === 2);
  { const d = await p.evaluate(() => window.__dichas); if (!(d[1][1] < d[0][1]) || /___/.test(d[0][0])) { console.log('      · Hablar: «Oír despacio» no es más lento o la frase salió con hueco: ' + JSON.stringify(d)); total++; } }
  await p.click('#nivel-no'); await p.waitForSelector('#siguiente'); await mirar('hablar-no-me-salio'); await siguiente('hablar');
  await p.click('#nivel-esfuerzo'); await jugarHablar('#nivel-solo');
  await p.waitForSelector('#resultado'); await mirar('hablar-resumen');
  await p.goto(p.url()); await p.waitForSelector('#hablar-piezas'); await p.click('#hablar-piezas'); await p.waitForSelector('#hablar-silencio'); await p.click('#hablar-silencio');
  await p.waitForSelector('#nivel-repeti'); await mirar('hablar-silencio-pregunta'); await alcanzable('#nivel-repeti'); await alcanzable('#nivel-no'); await jugarHablar('#nivel-repeti');
  await p.waitForSelector('#resultado'); await mirar('hablar-silencio-resumen');
  await p.click('#inicio'); await p.waitForSelector('#progreso-btn'); await p.click('#progreso-btn'); await p.waitForSelector('#hablar-progreso'); await mirar('progreso-hablar');
  for (const caso of ['#sin-aleman', '#sin-soporte']) {
    await p.goto(base + caso); await p.reload(); await p.waitForSelector('#hablar-moldes'); await p.click('#hablar-moldes'); await p.waitForSelector('#hablar-empezar, #a-practicar-hablar');
    if (await p.$('#a-practicar-hablar')) await p.click('#a-practicar-hablar');
    await p.waitForSelector('#voz-aviso'); await mirar(`hablar-listo${caso.replace('#', '-')}`); await p.click('#hablar-empezar'); await p.waitForSelector('#nivel-solo');
    if (!(await p.$eval('#oir', (b) => b.disabled)) || !(await p.$('#voz-aviso'))) { console.log(`      · [${nombreCtx}] Hablar ${caso}: «Oír» debería estar desactivado y con aviso visible`); total++; }
    await mirar(`hablar-pregunta${caso.replace('#', '-')}`); await alcanzable('#nivel-solo'); await jugarHablar('#nivel-solo');
    await p.waitForSelector('#resultado'); await mirar(`hablar-resumen${caso.replace('#', '-')}`);
  }
  // T10 · B: Consulta única — lista agrupada, cada lección se abre (≥ 48 px, lang="de", «volver» siempre pulsable) y se vuelve al inicio
  await p.goto(p.url()); await p.waitForSelector('#consulta-btn'); await p.click('#consulta-btn'); await p.waitForSelector('#consulta-volver'); await mirar('consulta'); await alcanzable('#consulta-volver');
  { const ids = await p.$$eval('button.consulta-fila', (bs) => bs.map((b) => b.id)); let n = 0;
    for (const id of ids) {
      await p.click('#' + id); await p.waitForSelector('#consulta-articulo'); if (n++ % 4 === 0) await mirar('consulta-leccion'); await alcanzable('#consulta-volver-lista'); await alcanzable('#consulta-atras');
      if (!(await p.$('#consulta-articulo [lang="de"]'))) { console.log(`      · [${nombreCtx}] ${id}: la lección no marca el alemán con lang="de"`); total++; }
      await p.click('#consulta-atras'); await p.waitForSelector('#consulta-volver');
    }
    if (ids.length < 14) { console.log(`      · [${nombreCtx}] la consulta tiene sólo ${ids.length} lecciones`); total++; } }
  await p.click('#consulta-volver'); await p.waitForSelector('#siguiente-recomendado');
  if (!moFallo || !cFallo || !moMezcla) { console.log('  ✖ no se pudo ver un fallo/mezcla en Moldes'); total++; }
  if (!oFallo || !mFallo) { console.log('  ✖ no se pudo provocar un fallo en Orden'); total++; }
  if (!sFallo) { console.log('  ✖ no se pudo provocar un fallo en el Sprint'); total++; }
  if (!vistoFallo) { console.log('  ✖ no se pudo provocar un fallo para auditar el feedback'); total++; }
  if (errs.length) { console.log('  ✖ errores de consola/página: ' + errs[0]); total++; }
  { const ls = await p.evaluate(() => localStorage.length); if (ls) { console.log(`  ✖ [${nombreCtx}] localStorage tiene ${ls} claves: el progreso va en IndexedDB`); total++; } }   // T11
  await ctx.close();
}
srv.close(); await b.close();
console.log(total ? `\n${total} hallazgos en ${comprobadas} pantallas` : `\nAuditoría de UX sin hallazgos (${comprobadas} pantallas: claro/oscuro × con/sin movimiento reducido, 390×844)`);
process.exit(total ? 1 : 0);
