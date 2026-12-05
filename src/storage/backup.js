// Copia de seguridad exportable/importable con suma de comprobación (SHA-256).
export const FORMATO = 'deutschraum-gym-backup';
export const VERSION_FORMATO = 1;

export class ErrorCopia extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.name = 'ErrorCopia'; this.codigo = codigo; }
}

/** JSON con claves ordenadas: misma entrada → mismos bytes → mismo checksum. */
export function canonico(v) {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']';
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}';
}

export async function sha256(texto) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Devuelve el texto JSON de la copia de seguridad. */
export async function exportar(almacen, ahora = () => new Date()) {
  const datos = await almacen.todo();
  const copia = {
    formato: FORMATO,
    version: VERSION_FORMATO,
    fecha: ahora().toISOString(),
    datos,
    checksum: await sha256(canonico(datos)),
  };
  return JSON.stringify(copia, null, 2);
}

/** Valida y devuelve los datos de una copia; lanza ErrorCopia si algo no cuadra. */
export async function validarCopia(entrada) {
  let c = entrada;
  if (typeof entrada === 'string') {
    try { c = JSON.parse(entrada); } catch { throw new ErrorCopia('json', 'El archivo no es una copia válida (JSON roto).'); }
  }
  if (!c || typeof c !== 'object' || c.formato !== FORMATO) throw new ErrorCopia('formato', 'Este archivo no es una copia de Deutschraum Gym.');
  if (c.version !== VERSION_FORMATO) throw new ErrorCopia('version', 'La copia es de una versión que esta app no entiende.');
  if (!c.datos || typeof c.datos !== 'object' || Array.isArray(c.datos)) throw new ErrorCopia('datos', 'La copia no trae datos.');
  if (c.checksum !== await sha256(canonico(c.datos))) throw new ErrorCopia('checksum', 'La copia está dañada o fue modificada (la suma de comprobación no coincide).');
  return c.datos;
}

/** Importa reemplazando todo. Si la copia es inválida, no se toca nada. */
export async function importar(almacen, entrada) {
  const datos = await validarCopia(entrada);
  await almacen.reemplazar(datos);
  return Object.keys(datos).length;
}
