// Diagnóstico del error en Moldes (DISENO P6). Puro: la plantilla se elige por TIPO de error, no por ejercicio.
// `meta.tipos[opción]` dice qué clase de error es cada opción equivocada (lo escribe src/moldes/generar.js).
import { renderFeedback } from '../contenido/esquemas.js';
import * as Pasado from '../pasado/diagnostico.js';   // T7: el tercer uso («pasado») tiene sus propios tipos de error y plantillas

const CASO = { Dat: 'Dativ', Akk: 'Akkusativ' };
const GENERO = { m: 'masculino', f: 'femenino', n: 'neutro', pl: 'plural' };
const SITUACION = { wo: 'dice dónde está algo (¿wo?)', wohin: 'lleva algo a un lugar nuevo (¿wohin?)' };
const ERROR_ORDEN = {
  'verbo-segundo': 'dejaste el verbo en segundo lugar (se oye en la calle, pero aquí vale la forma escrita)',
  'verbo-final': 'mandaste el verbo al final',
  inversion: 'pusiste el verbo antes del sujeto',
  'sin-inversion': 'pusiste el sujeto antes del verbo',
};
const PLANTILLA = { caso: 'fb-mol-caso', forma: 'fb-mol-forma', orden: 'fb-mol-orden' };

/** Índice (0–2) del paso de la rutina de decisión que resuelve cada tipo de error. */
export const PASO_DECISIVO = { caso: 0, forma: 2, 'verbo-segundo': 1, 'verbo-final': 1, inversion: 1, 'sin-inversion': 1 };

/** → {tipo, clase} para una opción equivocada; `tipo` es el de la opción, `clase` la plantilla (caso | forma | orden). */
export function diagnosticar(item, elegida) {
  if (item.meta && item.meta.uso === 'pasado') { const d = Pasado.diagnosticar(item, elegida); return { tipo: d.tipo, clase: d.tipo, cual: d.cual, paso: Pasado.pasoDecisivo(item, elegida) }; }
  const t = item.meta && item.meta.tipos && item.meta.tipos[elegida];
  if (!t) throw new Error(`opción desconocida «${elegida}» para ${item.id}`);
  return { tipo: t.t, clase: item.meta.uso === 'conectores' ? 'orden' : t.t, caso: t.caso };
}

/** Texto del feedback (≤ 3 líneas). `ctx` = {feedback[], decision} con la rutina del uso del ejercicio. */
export function textoFeedback(item, elegida, ctx) {
  if (item.meta && item.meta.uso === 'pasado') return Pasado.textoFeedback(item, elegida, ctx);
  const { tipo, clase, caso: casoElegido } = diagnosticar(item, elegida), m = item.meta;
  const fb = ctx.feedback.find((f) => f.id === PLANTILLA[clase]);
  if (!fb) throw new Error(`sin plantilla de feedback para «${clase}»`);
  // en conectores la pregunta es la del marco (sobre ESE conector); en dónde/adónde, el paso de la rutina que decide
  const pregunta = clase === 'orden' ? m.pregunta : ctx.decision.pasos[PASO_DECISIVO[tipo]], comunes = { elegida, correcta: item.answer, pregunta };
  const valores = ({
    caso: () => ({ ...comunes, caso_elegido: CASO[casoElegido], situacion: SITUACION[m.situacion], caso_correcto: CASO[m.caso] }),
    forma: () => ({ ...comunes, sustantivo: m.sustantivo, genero_txt: GENERO[m.genero], caso_txt: CASO[m.caso], articulo: m.articulo, extra: m.extra }),
    orden: () => ({ ...comunes, error_txt: ERROR_ORDEN[tipo], conector: m.conector, efecto: m.efecto }),
  })[clase];
  return renderFeedback(fb, valores());
}
