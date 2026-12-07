// Capa mínima sobre IndexedDB: un almacén clave→valor para el progreso.
// Nunca se usa localStorage para progreso (ver CLAUDE.md).
export const NOMBRE_DB = 'deutschraum-gym';
export const VERSION_DB = 1;
export const ALMACEN = 'kv';

function promesa(req) {
  return new Promise((ok, fallo) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fallo(req.error);
  });
}

function terminada(tx) {
  return new Promise((ok, fallo) => {
    tx.oncomplete = () => ok();
    tx.onerror = () => fallo(tx.error);
    tx.onabort = () => fallo(tx.error || new Error('transacción cancelada'));
  });
}

/** Abre (o crea) la base. `idb` permite inyectar fake-indexeddb en las pruebas. */
export function abrirDB({ idb = globalThis.indexedDB, nombre = NOMBRE_DB } = {}) {
  if (!idb) return Promise.reject(new Error('IndexedDB no está disponible'));
  return new Promise((ok, fallo) => {
    const req = idb.open(nombre, VERSION_DB);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(ALMACEN)) req.result.createObjectStore(ALMACEN);
    };
    req.onsuccess = () => ok(crearAlmacen(req.result));
    req.onerror = () => fallo(req.error);
    req.onblocked = () => fallo(new Error('la base está bloqueada por otra pestaña'));
  });
}

function crearAlmacen(db) {
  const rw = () => db.transaction(ALMACEN, 'readwrite');
  const ro = () => db.transaction(ALMACEN, 'readonly');
  return {
    db,
    async get(clave) { return promesa(ro().objectStore(ALMACEN).get(clave)); },
    async set(clave, valor) {
      const tx = rw(); tx.objectStore(ALMACEN).put(valor, clave); await terminada(tx);
    },
    async delete(clave) {
      const tx = rw(); tx.objectStore(ALMACEN).delete(clave); await terminada(tx);
    },
    async keys() { return promesa(ro().objectStore(ALMACEN).getAllKeys()); },
    /** Todo el contenido como objeto {clave: valor}. */
    async todo() {
      const tx = ro(), s = tx.objectStore(ALMACEN);
      const [claves, valores] = await Promise.all([promesa(s.getAllKeys()), promesa(s.getAll())]);
      return Object.fromEntries(claves.map((k, i) => [k, valores[i]]));
    },
    async clear() { const tx = rw(); tx.objectStore(ALMACEN).clear(); await terminada(tx); },
    /** Escribe varias claves en UNA transacción: o quedan todas o ninguna. pares: [[clave, valor|null(borrar)], …] */
    async ponerVarios(pares) {
      const tx = rw(), s = tx.objectStore(ALMACEN);
      for (const [k, v] of pares) { if (v == null) s.delete(k); else s.put(v, k); }
      await terminada(tx);
    },
    /** Sustituye TODO el contenido en una sola transacción (o no cambia nada). */
    async reemplazar(datos) {
      const tx = rw(), s = tx.objectStore(ALMACEN);
      s.clear();
      for (const [k, v] of Object.entries(datos)) s.put(v, k);
      await terminada(tx);
    },
    close() { db.close(); },
  };
}
