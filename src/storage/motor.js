// Adaptador entre el motor (que guarda de forma SÍNCRONA, como localStorage) e IndexedDB (asíncrona).
// Al crearlo se carga a memoria todo lo que hay bajo `prefijo`; las lecturas salen de la memoria y cada
// escritura se encadena a IndexedDB en orden. Si una escritura falla, el SIGUIENTE setItem lanza ese error:
// el motor lo recoge y lo devuelve como `saveError` (la interfaz avisa sin bloquear).
const PREFIJO = 'motor:';

export async function crearAlmacenMotor(almacen, { prefijo = PREFIJO } = {}) {
  const todo = await almacen.todo();
  const mem = new Map();
  for (const [k, v] of Object.entries(todo)) if (k.startsWith(prefijo)) mem.set(k.slice(prefijo.length), v);

  let cola = Promise.resolve();
  let pendiente = null; // último error de escritura aún no comunicado
  let bloqueado = false; // otra pestaña tomó el candado de escritura (escritor.js): aquí ya no se guarda

  const encolar = (op) => {
    cola = cola.then(op).catch((e) => { pendiente = e; });
  };
  const avisar = () => {
    if (bloqueado) { const e = new Error('Deutschraum se abrió en otra pestaña: aquí ya no se guarda.'); e.name = 'OtraPestana'; throw e; }
    if (pendiente) { const e = pendiente; pendiente = null; throw e; }
  };

  return {
    getItem(k) { return mem.has(k) ? mem.get(k) : null; },
    setItem(k, v) {
      avisar();
      const texto = String(v);
      mem.set(k, texto);
      encolar(() => almacen.set(prefijo + k, texto));
    },
    removeItem(k) {
      avisar();
      mem.delete(k);
      encolar(() => almacen.delete(prefijo + k));
    },
    /** Deja de escribir (otra instancia tiene el candado): cada setItem siguiente lanza y el motor lo devuelve como saveError. */
    bloquear() { bloqueado = true; },
    get bloqueado() { return bloqueado; },
    /** Espera a que todo lo escrito esté en IndexedDB (útil al cerrar y en pruebas). */
    async vaciar() { await cola; },
  };
}
