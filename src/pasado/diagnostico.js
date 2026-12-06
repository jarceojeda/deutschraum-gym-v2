// Diagnóstico del error en «Pasado» (DISEÑO P6). Puro: la plantilla se elige por TIPO de error (`meta.tipos[opción].t`), nunca por ejercicio.
// `meta.rutina` dice qué rutina de decisión acompaña al ejercicio: pasado | conjugar | gerundio | moldes-pasado.
import { renderFeedback } from '../contenido/esquemas.js';

/** Índice (0–2) del paso de la rutina que resuelve cada tipo de error, por rutina. */
export const PASOS = {
  pasado: { tiempo: 0, mezcla: 0, presente: 0, auxiliar: 1, persona: 1, participio: 2, ge: 2 },
  conjugar: { persona: 0, vocal: 1, presente: 1, auxiliar: 2, participio: 2, ge: 2 },
  gerundio: { ahora: 0, gerundio: 1, persona: 1 },
  'moldes-pasado': { orden: 1, participio: 2, ge: 2 },
};
const PLANTILLA = {
  auxiliar: 'fb-pas-auxiliar', persona: 'fb-pas-persona', participio: 'fb-pas-participio', ge: 'fb-pas-participio', tiempo: 'fb-pas-tiempo', mezcla: 'fb-pas-mezcla',
  presente: 'fb-pas-presente', gerundio: 'fb-pas-gerundio', ahora: 'fb-pas-ahora', vocal: 'fb-pas-vocal', orden: 'fb-pas-orden',
};
const ERROR_PARTICIPIO = {
  forma: 'esa forma no existe', infinitivo: 'eso es el infinitivo, no el participio', falta: 'falta el ge-', sobra: 'sobra el ge-', lugar: 'el ge- no va delante del prefijo',
};

export function diagnosticar(item, elegida) {
  const t = item.meta && item.meta.tipos && item.meta.tipos[elegida];
  if (!t) throw new Error(`opción desconocida «${elegida}» para ${item.id}`);
  return { tipo: t.t, cual: t.cual };
}

/** Índice del paso de la rutina que decide en este error. */
export function pasoDecisivo(item, elegida) {
  const { tipo } = diagnosticar(item, elegida), m = item.meta;
  if (tipo === 'persona' && m.pasoPersona !== undefined) return m.pasoPersona;
  const p = PASOS[m.rutina] && PASOS[m.rutina][tipo];
  if (p === undefined) throw new Error(`sin paso decisivo para «${tipo}» en la rutina «${m.rutina}»`);
  return p;
}

/** Texto del feedback (≤ 3 líneas). `ctx` = {feedback[], decision} con la rutina del ejercicio. */
export function textoFeedback(item, elegida, ctx) {
  const { tipo, cual } = diagnosticar(item, elegida), m = item.meta;
  const fb = ctx.feedback.find((f) => f.id === PLANTILLA[tipo]);
  if (!fb) throw new Error(`sin plantilla de feedback para el tipo «${tipo}»`);
  const comunes = { elegida, correcta: item.answer, pregunta: ctx.decision.pasos[pasoDecisivo(item, elegida)], traduccion: item.translation };
  const extra = ({
    auxiliar: () => ({ lema: m.lema, aux_correcto: m.aux_correcto, motivo: m.motivo }),
    persona: () => ({ sujeto: m.sujeto, explica: m.explica }),
    participio: () => ({ error_txt: ERROR_PARTICIPIO[cual], lema: m.lema, regla_part: m.regla_part }),
    ge: () => ({ error_txt: ERROR_PARTICIPIO[cual], lema: m.lema, regla_part: m.regla_part }),
    tiempo: () => ({ lema: m.lema }),
    vocal: () => ({ lema: m.lema, cambio: m.cambio }),
  })[tipo];
  return renderFeedback(fb, { ...comunes, ...(extra ? extra() : {}) });
}
