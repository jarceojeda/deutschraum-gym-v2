// Registro de la autoevaluación de Hablar (T8). Es lo que la persona DICE de sí misma: no se mide la voz ni el tiempo (P11: sin evidencia medida nunca hay «dominado»).
// Vive en IndexedDB (clave `hablar:registro`), así que entra en la copia de seguridad. Por frase: días distintos con «solo», veces «con esfuerzo» y «no me salió».
export const CLAVE = 'hablar:registro';
export const MAX_DIAS = 30;
const NIVELES = ['solo', 'esfuerzo', 'no'];
const dia = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export async function crearRegistro({ almacen, ahora = () => Date.now() }) {
  let datos = (await almacen.get(CLAVE)) || {}, cola = Promise.resolve();
  const guardar = () => { const p = cola.then(() => almacen.set(CLAVE, datos)); cola = p.catch(() => {}); return p; };
  function anotar(id, nivel) {
    if (!NIVELES.includes(nivel)) throw new Error(`nivel desconocido: ${nivel}`);
    const t = ahora(), r = datos[id] ? { ...datos[id], solo: [...datos[id].solo] } : { solo: [], esf: 0, no: 0, n: 0, ult: 0 };
    r.n++; r.ult = t;
    if (nivel === 'solo') { const d = dia(t); if (!r.solo.includes(d)) { r.solo.push(d); if (r.solo.length > MAX_DIAS) r.solo.splice(0, r.solo.length - MAX_DIAS); } r.veces = (r.veces || 0) + 1; }
    else if (nivel === 'esfuerzo') r.esf++; else r.no++;
    datos = { ...datos, [id]: r };
    return guardar();
  }
  /** Totales de un grupo de frases (los ids que se pasan). */
  function resumen(ids) {
    const o = { solo: 0, esfuerzo: 0, no: 0, intentos: 0, frases: 0, diasSolo: 0 }, dias = new Set();
    for (const id of ids) {
      const r = datos[id]; if (!r) continue;
      o.frases++; o.solo += r.veces || r.solo.length; o.esfuerzo += r.esf; o.no += r.no; o.intentos += r.n; r.solo.forEach((d) => dias.add(d));
    }
    o.diasSolo = dias.size; return o;
  }
  return { anotar, resumen, todo: () => datos, por: (id) => datos[id] || null };
}
