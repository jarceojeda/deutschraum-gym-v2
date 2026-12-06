// Ensambla el sitio publicable en _site/ (sólo lo que debe servirse) y genera sw.js.
import { cpSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generarSW } from './build-sw.js';

const raíz = join(dirname(fileURLToPath(import.meta.url)), '..');
// De src/ viaja lo que la app carga; los generadores y validadores (src/contenido, src/*/generar.js) sólo corren en Node.
export const PUBLICO = ['index.html', 'manifest.webmanifest', 'icons', 'src/app.js', 'src/arranque.js', 'src/estilo.css', 'src/engine', 'src/storage', 'src/ui', 'src/consulta'];
// De content/ viaja sólo lo que la app lee: lo que lista index.json con estos `kind` (ejercicios, conceptos, reglas, tablas de ayuda y lecciones de consulta).
// El resto (frases, marcos, lecciones sueltas…) son material de los generadores `npm run gen-*`.
export const KINDS_PUBLICOS = ['items', 'conceptos', 'lecciones-v1', 'referencia', 'consulta-indice', 'leccion'];

export function construir(destino = join(raíz, '_site')) {
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  for (const p of PUBLICO) { mkdirSync(dirname(join(destino, p)), { recursive: true }); cpSync(join(raíz, p), join(destino, p), { recursive: true }); }
  const indice = JSON.parse(readFileSync(join(raíz, 'content', 'index.json'), 'utf8'));
  mkdirSync(join(destino, 'content'), { recursive: true });
  cpSync(join(raíz, 'content', 'index.json'), join(destino, 'content', 'index.json'));
  for (const e of indice.archivos) {
    if (!KINDS_PUBLICOS.includes(e.kind)) continue;
    mkdirSync(join(destino, 'content', dirname(e.archivo)), { recursive: true });
    cpSync(join(raíz, 'content', e.archivo), join(destino, 'content', e.archivo));
  }
  return { destino, ...generarSW(destino) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = construir(process.argv[2]);
  console.log(`Sitio en ${r.destino}: ${r.cache}, ${r.assets.length} entradas`);
}
