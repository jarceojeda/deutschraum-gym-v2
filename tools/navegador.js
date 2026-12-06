// Ayudas compartidas por tools/check-pwa.js, tools/audit-ux.js y tools/capturas.js: Playwright (no es dependencia del proyecto) y un servidor estático para _site/.
import http from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, createReadStream } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { construir } from './build-site.js';

const require = createRequire(import.meta.url);
export function cargarPlaywright() {
  try { return require('playwright'); } catch { /* prueba la instalación global */ }
  return require(join(execSync('npm root -g').toString().trim(), 'playwright'));
}
export const SITIO = join(dirname(fileURLToPath(import.meta.url)), '..', '_site');
export const construirSitio = () => construir(SITIO);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
/** Sirve _site/ bajo `prefijo` ('/' o '/deutschraum-gym-v2/', como GitHub Pages). */
export function servir(prefijo) {
  return new Promise((res) => {
    const srv = http.createServer((req, rs) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (!p.startsWith(prefijo)) { rs.writeHead(404); return rs.end('no'); }
      p = p.slice(prefijo.length); if (p === '' || p.endsWith('/')) p += 'index.html';
      const f = join(SITIO, p);
      if (!f.startsWith(SITIO) || !existsSync(f)) { rs.writeHead(404); return rs.end('no'); }
      rs.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      createReadStream(f).pipe(rs);
    }).listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port }));
  });
}
