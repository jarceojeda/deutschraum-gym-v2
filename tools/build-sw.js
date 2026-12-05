// Genera sw.js con la lista de archivos a precachear y una versión por hash del contenido.
// Uso: node tools/build-sw.js <carpeta-del-sitio>   (escribe <carpeta>/sw.js)
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const aquí = dirname(fileURLToPath(import.meta.url));

export function listarArchivos(dir) {
  const salida = [];
  (function rec(d) {
    for (const n of readdirSync(d).sort()) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) rec(p);
      else salida.push(relative(dir, p).split(sep).join('/'));
    }
  })(dir);
  return salida.filter(f => f !== 'sw.js');
}

export function hashDe(dir, archivos) {
  const h = createHash('sha256');
  for (const f of archivos) { h.update(f + '\0'); h.update(readFileSync(join(dir, f))); h.update('\0'); }
  return h.digest('hex').slice(0, 10);
}

export function generarSW(dir) {
  const archivos = listarArchivos(dir);
  const assets = ['./', ...archivos.map(f => './' + f)];
  const plantilla = readFileSync(join(aquí, 'sw.template.js'), 'utf8');
  const sw = plantilla.replace('__CACHE__', 'dg2-' + hashDe(dir, archivos)).replace('__ASSETS__', JSON.stringify(assets));
  writeFileSync(join(dir, 'sw.js'), sw);
  return { cache: 'dg2-' + hashDe(dir, archivos), assets };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) { console.error('Uso: node tools/build-sw.js <carpeta>'); process.exit(1); }
  const r = generarSW(dir);
  console.log(`sw.js generado: ${r.cache}, ${r.assets.length} entradas`);
}
