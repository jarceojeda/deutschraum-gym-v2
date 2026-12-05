// Diagnóstico del error en Clasificar y Mover inicio (DISENO P6). Puro: la plantilla se elige por TIPO de error, no por ejercicio.
// `meta.tipos[opción]` dice qué clase de error es cada opción equivocada (lo escribe src/orden/generar.js).
import { renderFeedback } from '../contenido/esquemas.js';

/** Índice (0–2) del paso de la rutina de decisión que resuelve cada tipo de error. */
export const PASO_DECISIVO = { 'sub-como-principal': 0, coordinante: 0, 'principal-como-sub': 1, 'verbo-final': 1, 'sin-inversion': 2 };
const PLANTILLA = { 'sub-como-principal': 'fb-ord-sub', 'principal-como-sub': 'fb-ord-principal', coordinante: 'fb-ord-conector', 'sin-inversion': 'fb-mov-sin-inversion', 'verbo-final': 'fb-mov-verbo-final' };

export function diagnosticar(item, elegida) {
  const t = item.meta && item.meta.tipos && item.meta.tipos[elegida];
  if (!t) throw new Error(`opción desconocida «${elegida}» para ${item.id}`);
  return { tipo: t.t };
}

/** Texto del feedback (≤ 3 líneas). `ctx` = {feedback[], decision}. */
export function textoFeedback(item, elegida, ctx) {
  const { tipo } = diagnosticar(item, elegida), m = item.meta;
  const fb = ctx.feedback.find((f) => f.id === PLANTILLA[tipo]);
  if (!fb) throw new Error(`sin plantilla de feedback para el tipo «${tipo}»`);
  const pasos = ctx.decision.pasos, comunes = { elegida, correcta: item.answer, pregunta: pasos[PASO_DECISIVO[tipo]] };
  const valores = ({
    'sub-como-principal': () => ({ ...comunes, clave: m.clave, texto: item.prompt, verbo: m.verbo }),
    'principal-como-sub': () => ({ ...comunes, primero: m.primero, verbo: m.verbo }),
    coordinante: () => ({ ...comunes, clave: m.clave, primero: m.primero, verbo: m.verbo }),
    'sin-inversion': () => ({ ...comunes, sujeto: m.sujeto, primero: m.inicio, verbo: m.correcta.verbo }),
    'verbo-final': () => ({ ...comunes, verbo: m.correcta.verbo }),
  })[tipo];
  return renderFeedback(fb, valores());
}
