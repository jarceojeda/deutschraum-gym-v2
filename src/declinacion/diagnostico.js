// Diagnóstico del error en «Caso y adjetivos» (DISEÑO P6). Puro: la plantilla se elige por TIPO de error (`meta.tipos[opción].t`), nunca por ejercicio.
// `meta.uso` = articulo | adjetivo (cada uno con su rutina de 3 preguntas en content/declinacion/decision.json).
import { renderFeedback } from '../contenido/esquemas.js';
import { NOMBRE_CASO, NOMBRE_GENERO, GRUPO_TXT } from './tablas.js';

/** Índice (0–2) del paso de la rutina que resuelve cada tipo de error. */
export const PASOS = { articulo: { caso: 0, genero: 1 }, adjetivo: { grupo: 0, caso: 1, genero: 1, terminacion: 2 } };
const PLANTILLA = {
  articulo: { caso: 'fb-decl-art-caso', genero: 'fb-decl-art-genero' },
  adjetivo: { grupo: 'fb-decl-adj-grupo', caso: 'fb-decl-adj-caso', genero: 'fb-decl-adj-genero', terminacion: 'fb-decl-adj-terminacion' },
};

export function diagnosticar(item, elegida) {
  const t = item.meta && item.meta.tipos && item.meta.tipos[elegida];
  if (!t) throw new Error(`opción desconocida «${elegida}» para ${item.id}`);
  return { tipo: t.t, cual: t.cual };
}

/** Índice del paso de la rutina que decide en este error. */
export function pasoDecisivo(item, elegida) {
  const { tipo } = diagnosticar(item, elegida), p = PASOS[item.meta.uso] && PASOS[item.meta.uso][tipo];
  if (p === undefined) throw new Error(`sin paso decisivo para «${tipo}» en «${item.meta.uso}»`);
  return p;
}

/** Texto del feedback (≤ 3 líneas). `ctx` = {feedback[], decision} con la rutina del ejercicio. */
export function textoFeedback(item, elegida, ctx) {
  const { tipo, cual } = diagnosticar(item, elegida), m = item.meta;
  const fb = ctx.feedback.find((f) => f.id === PLANTILLA[m.uso][tipo]);
  if (!fb) throw new Error(`sin plantilla de feedback para «${m.uso}» / «${tipo}»`);
  const comunes = { elegida, correcta: item.answer, pregunta: ctx.decision.pasos[pasoDecisivo(item, elegida)], traduccion: item.translation };
  const extra = m.uso === 'articulo' ? ({
    caso: () => ({ caso_elegido: cual, motivo: m.motivo }),
    genero: () => ({ genero_elegido: cual, sustantivo: m.sustantivo, genero_correcto: NOMBRE_GENERO[m.genero] }),
  })[tipo]() : ({
    grupo: () => ({ grupo_elegido: cual, grupo_correcto: GRUPO_TXT[m.grupo].tras, palabra: m.palabra }),
    caso: () => ({ caso_elegido: cual, motivo: m.motivo, palabra: m.palabra }),
    genero: () => ({ genero_elegido: cual, sustantivo: m.sustantivo, genero_correcto: NOMBRE_GENERO[m.genero], palabra: m.palabra }),
    terminacion: () => ({ situacion: `${GRUPO_TXT[m.grupo].tras}, con ${NOMBRE_CASO[m.caso]} y ${NOMBRE_GENERO[m.genero]}`, palabra: m.palabra }),
  })[tipo]();
  return renderFeedback(fb, { ...comunes, ...extra });
}
