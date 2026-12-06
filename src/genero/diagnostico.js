// Diagnóstico del error en «Género» (DISEÑO P6). Puro: la plantilla se elige por TIPO de error (`meta.tipos[opción].t`).
import { renderFeedback } from '../contenido/esquemas.js';

/** Índice (0–2) del paso de la rutina de decisión que resuelve cada tipo de error. */
export const PASO_DECISIVO = { terminacion: 1, excepcion: 2, 'excepcion-otro': 2, 'sin-pista': 2 };
const PLANTILLA = { terminacion: 'fb-gen-terminacion', excepcion: 'fb-gen-excepcion', 'excepcion-otro': 'fb-gen-excepcion-otro', 'sin-pista': 'fb-gen-sin-pista' };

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
  const pista = `${m.fin} → «${item.answer}»${m.fiabilidad === 'media' ? ' (casi siempre)' : ''}.`;
  const valores = { elegida, sustantivo: m.sustantivo, fin: m.fin, normal: m.normal, es: item.translation, pregunta: ctx.decision.pasos[PASO_DECISIVO[tipo]], correcta: item.answer, pista };
  return renderFeedback(fb, valores);
}
