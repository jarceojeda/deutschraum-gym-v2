// Comprobación REAL de la PWA en Chromium: sirve _site/ por http en localhost (en la raíz y en una subruta, como GitHub Pages),
// registra el service worker, verifica caché, instalabilidad y que la app arranca y conserva el progreso SIN RED.
// Uso: node tools/check-pwa.js   (usa Playwright ya instalado; no es dependencia del proyecto)
import http from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, createReadStream } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { construir } from './build-site.js';

const require = createRequire(import.meta.url);
function cargarPlaywright() {
  try { return require('playwright'); } catch { /* prueba la instalación global */ }
  return require(join(execSync('npm root -g').toString().trim(), 'playwright'));
}
const { chromium } = cargarPlaywright();
const sitio = join(dirname(fileURLToPath(import.meta.url)), '..', '_site');
construir(sitio);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
function servir(prefijo) {
  return new Promise(res => {
    const srv = http.createServer((req, rs) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (!p.startsWith(prefijo)) { rs.writeHead(404); return rs.end('no'); }
      p = p.slice(prefijo.length); if (p === '' || p.endsWith('/')) p += 'index.html';
      const f = join(sitio, p);
      if (!f.startsWith(sitio) || !existsSync(f)) { rs.writeHead(404); return rs.end('no'); }
      rs.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      createReadStream(f).pipe(rs);
    }).listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port }));
  });
}
let fallos = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✖ ') + m); if (!c) fallos++; };

const b = await chromium.launch({ args: ['--no-sandbox'] });
for (const prefijo of ['/', '/deutschraum-gym-v2/']) {
  console.log('\n== servido en ' + prefijo);
  const { srv, port } = await servir(prefijo), base = `http://127.0.0.1:${port}${prefijo}`;
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(base); await p.waitForSelector('body[data-listo]');
  ok(await p.textContent('h1') === 'Hallo!', 'muestra la pantalla «Hallo!»');
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { scope: r.scope, activo: !!r.active }; });
  ok(sw.activo && sw.scope === base, 'service worker activo con alcance ' + sw.scope);
  const cache = await p.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return { ks, urls: (await c.keys()).map(r => new URL(r.url).pathname) }; });
  ok(cache.ks.length === 1 && /^dg2-/.test(cache.ks[0]), 'una caché versionada: ' + cache.ks.join());
  ok(['index.html', 'manifest.webmanifest', 'src/app.js', 'src/storage/db.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'].every(f => cache.urls.some(u => u.endsWith('/' + f))), `app precacheada (${cache.urls.length} archivos)`);
  const cdp = await ctx.newCDPSession(p); const inst = await cdp.send('Page.getInstallabilityErrors').catch(() => ({ installabilityErrors: ['no disponible'] }));
  ok(inst.installabilityErrors.length === 0, 'instalable según Chromium: ' + (inst.installabilityErrors.map(e => e.errorId || e).join() || 'sin errores'));
  const v1 = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('visitas'); g.onsuccess = () => r(g.result); }; }));
  await ctx.setOffline(true);
  await p.reload(); await p.waitForSelector('body[data-listo]');
  ok(await p.textContent('h1') === 'Hallo!', 'recarga SIN RED: la app arranca desde la caché');
  const v2 = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('visitas'); g.onsuccess = () => r(g.result); }; }));
  ok(v1 >= 1 && v2 === v1 + 1, `el progreso en IndexedDB persiste sin red (visitas ${v1} → ${v2})`);
  ok(errs.length === 0, 'sin errores de página' + (errs.length ? ': ' + errs[0] : ''));
  await ctx.close(); srv.close();
}
await b.close();
console.log(fallos ? `\n${fallos} comprobaciones fallidas` : '\nPWA OK');
process.exit(fallos ? 1 : 0);
