// Ensambla el sitio publicable en _site/ (sólo lo que debe servirse) y genera sw.js.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generarSW } from './build-sw.js';

const raíz = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PUBLICO = ['index.html', 'manifest.webmanifest', 'icons', 'src'];

export function construir(destino = join(raíz, '_site')) {
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  for (const p of PUBLICO) cpSync(join(raíz, p), join(destino, p), { recursive: true });
  return { destino, ...generarSW(destino) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = construir(process.argv[2]);
  console.log(`Sitio en ${r.destino}: ${r.cache}, ${r.assets.length} entradas`);
}
