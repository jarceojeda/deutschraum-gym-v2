// Un solo escritor (R05 · G-B03). El motor guarda su estado COMPLETO: con dos pestañas abiertas, la última que guarda
// borraría lo de la otra. Con Web Locks, sólo la instancia que tiene el candado escribe:
// - tomarEscritura(): la primera instancia lo toma; si otra ya lo tiene, devuelve {ok:false} (la app muestra «Usar aquí»).
// - tomarEscritura({robar:true}): «Usar aquí». La otra instancia pierde el candado (alPerder), deja de guardar, termina sus
//   escrituras pendientes y avisa «soltado» por BroadcastChannel; recién entonces se resuelve, para leer el estado ya completo.
// Sin navigator.locks (navegador viejo, pruebas en jsdom) todo sigue como antes: {ok:true, sinCandado:true}.
export const CANDADO = 'dg-progreso';

export function tomarEscritura({ locks = globalThis.navigator && globalThis.navigator.locks, canal = null, robar = false, esperaMs = 1500, alPerder = null } = {}) {
  if (!locks || typeof locks.request !== 'function') return Promise.resolve({ ok: true, sinCandado: true });
  return new Promise((resolver) => {
    let soltar; const retenido = new Promise((r) => { soltar = r; });
    const listo = (res) => {
      if (!res.ok || !robar || !canal) { resolver(res); return; }
      // Robado: esperar a que la otra instancia diga que ya escribió todo (o un tope, si estaba cerrada o congelada).
      let hecho = false; const fin = () => { if (hecho) return; hecho = true; canal.removeEventListener('message', oir); resolver(res); };
      const oir = (e) => { if (e && e.data === 'soltado') fin(); };
      canal.addEventListener('message', oir); setTimeout(fin, esperaMs);
    };
    locks.request(CANDADO, robar ? { steal: true } : { ifAvailable: true }, (lock) => {
      if (!lock) { listo({ ok: false }); return undefined; }
      listo({ ok: true, soltar: () => soltar() });
      return retenido;                         // el candado se mantiene mientras la pestaña viva
    }).catch((e) => { if (e && e.name === 'AbortError' && alPerder) alPerder(); });
  });
}

/** Lo que hace la instancia que perdió el candado: no escribir más, vaciar la cola y avisar a la nueva. */
export async function soltarEscritura(almacen, canal) {
  almacen.bloquear();
  try { await almacen.vaciar(); } finally { if (canal) canal.postMessage('soltado'); }
}
