// Ensambla el sitio publicable en _site/ (sólo lo que debe servirse) y genera sw.js.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generarSW } from './build-sw.js';

const raíz = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PUBLICO = ['index.html', 'manifest.webmanifest', 'icons', 'src'];
// Temas de content/ que viajan en el sitio (la app los pide por tema con fetch; el service worker los precachea).
// El resto de content/ (13.575 ejercicios de la v1, ≈ 8 MB) aún no lo usa ninguna pantalla: se añade cuando toque su modo.
export const TEMAS_PUBLICOS = ['preposiciones', 'orden', 'moldes', 'verbos-dativ', 'genero', 'pasado', 'hablar', 'caso', 'declinacion', 'consulta'];

export function construir(destino = join(raíz, '_site')) {
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  for (const p of PUBLICO) cpSync(join(raíz, p), join(destino, p), { recursive: true });
  // las frases-*.json de Orden son la fuente de tools/gen-orden.js: la app sólo usa los ejercicios ya generados
  // Pasado: ejercicios.json y conjugar.json (1 MB) no viajan; el navegador los genera desde datos.json con src/pasado/generar.js
  for (const t of TEMAS_PUBLICOS) cpSync(join(raíz, 'content', t), join(destino, 'content', t), { recursive: true, filter: (o) => !/[\\/]frases-[^\\/]*\.json$/.test(o) && !/[\\/]pasado[\\/](ejercicios|conjugar|participios)\.json$/.test(o) });
  return { destino, ...generarSW(destino) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = construir(process.argv[2]);
  console.log(`Sitio en ${r.destino}: ${r.cache}, ${r.assets.length} entradas`);
}
