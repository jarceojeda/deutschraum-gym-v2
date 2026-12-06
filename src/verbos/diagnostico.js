// Diagnóstico del error en «Verbos con Dativ» (DISEÑO P6). Puro: la plantilla se elige por TIPO de error (`meta.tipos[opción].t`).
import { renderFeedback } from '../contenido/esquemas.js';

/** Índice (0–2) del paso de la rutina de decisión que resuelve cada tipo de error. */
export const PASO_DECISIVO = { verbo: 0, caso: 1, forma: 2 };
const PLANTILLA = { caso: 'fb-ver-caso', verbo: 'fb-ver-verbo', forma: 'fb-ver-forma' };
const PLANTILLA_AKK = { caso: 'fb-ver-akk-caso', verbo: 'fb-ver-akk-verbo', forma: 'fb-ver-akk-forma' };   // T8b: la respuesta correcta lleva Akkusativ

export function diagnosticar(item, elegida) {
  const t = item.meta && item.meta.tipos && item.meta.tipos[elegida];
  if (!t) throw new Error(`opción desconocida «${elegida}» para ${item.id}`);
  return { tipo: t.t, verbo_elegido: t.verbo_elegido };
}

/** Texto del feedback (≤ 3 líneas). `ctx` = {feedback[], decision}. */
export function textoFeedback(item, elegida, ctx) {
  const { tipo, verbo_elegido } = diagnosticar(item, elegida), m = item.meta;
  const akk = m.caso === 'Akk', fb = ctx.feedback.find((f) => f.id === (akk ? PLANTILLA_AKK : PLANTILLA)[tipo]);
  if (!fb) throw new Error(`sin plantilla de feedback para el tipo «${tipo}»`);
  const comunes = { elegida, correcta: item.answer, lema: m.lema, pregunta: ctx.decision.pasos[PASO_DECISIVO[tipo]] };
  return renderFeedback(fb, tipo === 'verbo' ? { ...comunes, verbo_elegido } : tipo === 'forma' ? (akk ? { ...comunes, objeto: m.objeto } : { ...comunes, dat: m.dat }) : comunes);
}
