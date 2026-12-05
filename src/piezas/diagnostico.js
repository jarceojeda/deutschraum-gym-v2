// Diagnóstico del error del modo Piezas (DISENO P6). Puro: sin DOM ni red.
// Cada ejercicio trae en `meta.tipos` qué clase de error es cada opción equivocada (la escribe tools/gen-piezas.js):
//   prep = otra preposición · forma = artículo/caso equivocado · wo-wohin = el otro caso de una preposición de dos vías.
import { renderFeedback } from '../contenido/esquemas.js';

const CASO = { Dat: 'Dativ', Akk: 'Akkusativ' };
const GENERO = { m: 'masculino', f: 'femenino', n: 'neutro', pl: 'plural' };
const SENTIDO = { Dat: 'dónde estás (Dativ)', Akk: 'adónde vas (Akkusativ)' };
const OTRO = { Dat: 'Akk', Akk: 'Dat' };

/** Índice (0–2) del paso de la rutina de decisión que resuelve cada tipo de error. */
export const PASO_DECISIVO = { prep: 0, 'wo-wohin': 1, forma: 2 };

/** → {tipo, base} para una opción equivocada; lanza si la opción no es del ejercicio. */
export function diagnosticar(item, elegida) {
  const t = item.meta && item.meta.tipos && item.meta.tipos[elegida];
  if (!t) throw new Error(`opción desconocida «${elegida}» para ${item.id}`);
  return { tipo: t.t, base: t.base };
}

/** Texto del feedback (≤ 3 líneas) para una opción equivocada. `ctx` = {feedback[], decision, usos}. */
export function textoFeedback(item, elegida, ctx) {
  const { tipo, base } = diagnosticar(item, elegida);
  const fb = ctx.feedback.find((f) => f.tipo === tipo);
  if (!fb) throw new Error(`sin plantilla de feedback para el tipo «${tipo}»`);
  const m = item.meta, pasos = ctx.decision.pasos;
  const comunes = { elegida, correcta: item.answer };
  let valores;
  if (tipo === 'prep') {
    valores = { ...comunes, prep_elegida: base, uso_elegida: ctx.usos[base], pregunta: pasos[0], prep_correcta: m.base, uso_correcta: ctx.usos[m.base] };
  } else if (tipo === 'forma') {
    valores = { ...comunes, prep: m.base, caso_txt: CASO[m.caso], sustantivo: m.sustantivo, genero_txt: GENERO[m.genero], pregunta: pasos[2] };
  } else {
    valores = { ...comunes, sentido_elegida: SENTIDO[OTRO[m.caso]], sentido_correcta: SENTIDO[m.caso], pregunta: '¿Estás en el sitio (Dativ) o te mueves hacia él (Akkusativ)?' };
  }
  return renderFeedback(fb, valores);
}
