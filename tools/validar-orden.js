// Valida un archivo de frases de content/orden/ con el esquema `orden` y muestra un resumen: node tools/validar-orden.js <archivo.json>
import fs from 'node:fs';
import { validarArchivo } from '../src/contenido/esquemas.js';

const ruta = process.argv[2];
if (!ruta) { console.error('Uso: node tools/validar-orden.js <archivo.json>'); process.exit(2); }
const texto = fs.readFileSync(ruta, 'utf8');
let doc; try { doc = JSON.parse(texto); } catch (e) { console.error('JSON inválido: ' + e.message); process.exit(1); }
const errs = validarArchivo(doc);
if (texto !== texto.normalize('NFC')) errs.push({ code: 'no-nfc', msg: 'el archivo no está en NFC' });
const cuenta = (f) => doc.items.reduce((m, it) => ((m[f(it)] = (m[f(it)] || 0) + 1), m), {});
if (Array.isArray(doc.items)) {
  console.log(`${doc.items.length} ítems · niveles ${JSON.stringify(cuenta((i) => i.nivel))} · claves ${JSON.stringify(cuenta((i) => i.clave || '—'))}`);
  const sin = doc.items.filter((i) => !i.es).map((i) => i.id); if (sin.length) errs.push({ code: 'sin-traduccion', msg: 'falta «es» en: ' + sin.join(', ') });
}
for (const e of errs) console.log(`✖ ${e.code}${e.id ? ' [' + e.id + ']' : ''}: ${e.msg}`);
console.log(errs.length ? `${errs.length} errores` : 'OK: sin errores');
process.exit(errs.length ? 1 : 0);
