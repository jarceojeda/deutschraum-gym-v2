// Comprobación REAL de la PWA en Chromium: sirve _site/ por http en localhost (en la raíz y en una subruta, como GitHub Pages),
// registra el service worker, verifica caché e instalabilidad, juega una sesión y comprueba que SIN RED la app arranca,
// conserva el progreso (IndexedDB, nunca localStorage) y se puede seguir practicando.
// Uso: node tools/check-pwa.js   (usa Playwright ya instalado; no es dependencia del proyecto)
import { cargarPlaywright, construirSitio, servir, SITIO } from './navegador.js';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = cargarPlaywright();
construirSitio();

let fallos = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✖ ') + m); if (!c) fallos++; };
const archivos = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(path.join(d, e.name)) : [path.join(d, e.name)]));

/** Juega `n` ejercicios del Viaje combinado: la primera respuesta se da por «No sé» (queda como error), el resto por la primera opción. */
async function jugar(p, n) {
  let hechos = 0;
  while (hechos < n && !(await p.$('.dock .btn.secondary:not(#next)'))) {
    await p.waitForSelector('.dock .btn.ghost, #next');
    if (!(await p.$('#next'))) await p.click('.dock .btn.ghost');   // «No sé»: sirve en cualquier variante de ejercicio
    await p.click('#next'); hechos++;
  }
  return hechos;
}
const claves = (p) => p.evaluate(() => new Promise((res) => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').getAllKeys(); g.onsuccess = () => res(g.result); }; }));
const leer = (p, k) => p.evaluate((clave) => new Promise((res) => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get(clave); g.onsuccess = () => res(g.result); }; }), k);

const b = await chromium.launch({ args: ['--no-sandbox'] });
for (const prefijo of ['/', '/deutschraum-gym-v2/']) {
  console.log('\n== servido en ' + prefijo);
  const { srv, port } = await servir(prefijo), base = `http://127.0.0.1:${port}${prefijo}`;
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'allow' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  ok(await p.textContent('h1') === 'Practica unos minutos', 'muestra el inicio de la app');
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { scope: r.scope, activo: !!r.active }; });
  ok(sw.activo && sw.scope === base, 'service worker activo con alcance ' + sw.scope);
  await p.waitForFunction(() => navigator.serviceWorker.controller || true); await p.reload(); await p.waitForSelector('body[data-listo="1"]');
  const cache = await p.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return { ks, urls: (await c.keys()).map((r) => new URL(r.url).pathname) }; });
  ok(cache.ks.length === 1 && /^dg2-/.test(cache.ks[0]), 'una caché versionada: ' + cache.ks.join());
  const esperados = archivos(SITIO).map((f) => path.relative(SITIO, f).split(path.sep).join('/')).filter((f) => f !== 'sw.js');
  const faltan = esperados.filter((f) => f !== 'index.html' && !cache.urls.some((u) => u.endsWith('/' + f)));
  ok(esperados.length >= 40 && faltan.length === 0, `el precache trae TODO el sitio publicado (${esperados.length} archivos)` + (faltan.length ? ': faltan ' + faltan.slice(0, 3).join(', ') : ''));
  const cdp = await ctx.newCDPSession(p); const inst = await cdp.send('Page.getInstallabilityErrors').catch(() => ({ installabilityErrors: ['no disponible'] }));
  ok(inst.installabilityErrors.length === 0, 'instalable según Chromium: ' + (inst.installabilityErrors.map((e) => e.errorId || e).join() || 'sin errores'));

  // sesión REAL con IndexedDB real
  await p.click('#mix'); await p.waitForSelector('.dock');
  ok(await jugar(p, 5) === 5, 'se juegan 5 ejercicios del Viaje combinado');
  await p.waitForTimeout(400);
  const k1 = await claves(p), prog = k1.find((k) => /dg\.progress$/.test(k));
  const s1 = prog && await leer(p, prog);
  ok(!!prog && s1 && /errors/.test(typeof s1 === 'string' ? s1 : JSON.stringify(s1)), 'el progreso quedó en IndexedDB (Chromium real): ' + (prog || 'sin clave'));
  ok(await p.evaluate(() => localStorage.length === 0), 'localStorage está vacío (el progreso va a IndexedDB)');

  // SIN RED
  await ctx.setOffline(true);
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  ok(await p.textContent('h1') === 'Practica unos minutos', 'recarga SIN RED: la app arranca desde la caché');
  const s2 = await leer(p, prog);
  ok(JSON.stringify(s2) === JSON.stringify(s1), 'el progreso persiste sin red');
  await p.click('#mix'); await p.waitForSelector('.dock');
  ok(await jugar(p, 3) === 3, 'SIN RED se practica: los ejercicios y las lecciones salen de la caché');
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]'); await p.click('#consulta'); await p.waitForSelector('.erow, details');
  ok(await p.$$eval('.lec-grupo', (l) => l.length) > 0, 'SIN RED: la Consulta muestra las lecciones');
  ok(errs.length === 0, 'sin errores de página' + (errs.length ? ': ' + errs[0] : ''));

  // DOS PESTAÑAS (R05): la segunda no guarda hasta «Usar aquí»; entonces la primera se bloquea y no se pierde nada.
  const num = (v) => JSON.parse(typeof v === 'string' ? v : JSON.stringify(v)).stats.answered;
  const p2 = await ctx.newPage(); const errs2 = []; p2.on('pageerror', (e) => errs2.push(String(e)));
  await p2.goto(base); await p2.waitForSelector('#usar-aqui', { timeout: 8000 }).catch(() => null);
  ok(!!(await p2.$('#usar-aqui')), 'la segunda pestaña avisa «abierto en otra pestaña» y ofrece «Usar aquí»');
  const antes = num(await leer(p2, prog));
  await p2.click('#usar-aqui'); await p2.waitForSelector('body[data-listo="1"]');
  await p.waitForSelector('#otra-pestana', { timeout: 5000 }).catch(() => null);
  ok(!!(await p.$('#otra-pestana')), 'la primera pestaña se entera y deja de guardar');
  await p2.click('#mix'); await p2.waitForSelector('.dock');
  ok(await jugar(p2, 2) === 2, 'la segunda pestaña practica');
  await p2.waitForTimeout(400); await p2.reload(); await p2.waitForSelector('body[data-listo="1"]');
  ok(num(await leer(p2, prog)) === antes + 2, `tras recargar, los intentos cuentan una sola vez (${antes} + 2)`);
  ok(errs2.length === 0, 'segunda pestaña sin errores de página' + (errs2.length ? ': ' + errs2[0] : ''));
  await ctx.close(); srv.close();
}
await b.close();
console.log(fallos ? `\n${fallos} comprobaciones fallidas` : '\nPWA OK');
process.exit(fallos ? 1 : 0);
