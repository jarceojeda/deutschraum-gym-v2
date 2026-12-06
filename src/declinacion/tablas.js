// T9 · «Caso y adjetivos»: las FORMAS (artículo por caso y género, terminación del adjetivo) como datos para GENERAR y COMPROBAR ejercicios.
// No son una tabla para estudiar: ninguna pantalla las muestra. Sirven para que cada hueco tenga una sola respuesta válida y para nombrar el error de quien se equivoca.
// Genitiv queda fuera a propósito (subtarea aparte). Orden de los casos en cada fila: Nom, Akk, Dat.
export const CASOS = ['Nom', 'Akk', 'Dat'];
export const GENEROS = ['m', 'f', 'n', 'pl'];
export const NOMBRE_CASO = { Nom: 'Nominativ', Akk: 'Akkusativ', Dat: 'Dativ' };
export const GENERO_CORTO = { m: 'masculino', f: 'femenino', n: 'neutro', pl: 'plural' };
export const NOMBRE_GENERO = { m: 'masculino (der)', f: 'femenino (die)', n: 'neutro (das)', pl: 'plural (die)' };

const palabraEin = (raiz, plural) => ({
  m: [raiz, `${raiz}en`, `${raiz}em`], f: [`${raiz}e`, `${raiz}e`, `${raiz}er`], n: [raiz, raiz, `${raiz}em`],
  ...(plural ? { pl: [`${raiz}e`, `${raiz}e`, `${raiz}en`] } : {}),
});
/** Artículos: «der» (definido) y las palabras tipo «ein» (ein sólo en singular). */
export const ARTICULOS = {
  der: { m: ['der', 'den', 'dem'], f: ['die', 'die', 'der'], n: ['das', 'das', 'dem'], pl: ['die', 'die', 'den'] },
  ein: palabraEin('ein', false), kein: palabraEin('kein', true), mein: palabraEin('mein', true), dein: palabraEin('dein', true),
};

/** Terminación del adjetivo según lo que hay antes: weak = tras der/die/das · mixed = tras ein/kein/mein · strong = sin artículo. */
export const TERMINACIONES = {
  weak: { m: ['e', 'en', 'en'], f: ['e', 'e', 'en'], n: ['e', 'e', 'en'], pl: ['en', 'en', 'en'] },
  mixed: { m: ['er', 'en', 'en'], f: ['e', 'e', 'en'], n: ['es', 'es', 'en'], pl: ['en', 'en', 'en'] },
  strong: { m: ['er', 'en', 'em'], f: ['e', 'e', 'er'], n: ['es', 'es', 'em'], pl: ['e', 'e', 'en'] },
};
export const GRUPOS = ['weak', 'mixed', 'strong'];
export const GRUPO_TXT = {
  weak: { tras: 'tras der, die, das' },
  mixed: { tras: 'tras ein, kein, mein' },
  strong: { tras: 'sin artículo' },
};
/** Contracciones que ya llevan el artículo definido dentro. */
export const CONTRACCIONES = { im: 'dem', am: 'dem', zum: 'dem', zur: 'der', vom: 'dem', beim: 'dem', ins: 'das', ans: 'das' };

/** Qué función decide el caso. `via` es el verbo o la preposición de las listas de T8b (Caso). */
export const FUNCIONES = {
  suj: { caso: 'Nom', via: null }, akk: { caso: 'Akk', via: 'verbo' }, pakk: { caso: 'Akk', via: 'prep' }, wohin: { caso: 'Akk', via: 'prep' },
  dverbo: { caso: 'Dat', via: 'verbo' }, pdat: { caso: 'Dat', via: 'prep' }, wo: { caso: 'Dat', via: 'prep' },
};
export const DOS_VIAS = ['in', 'an', 'auf', 'neben', 'hinter', 'vor', 'über', 'unter', 'zwischen'];
export function motivo(fun, via) {
  const m = {
    suj: () => 'es el sujeto: de quien o de qué se habla (Nominativ)',
    akk: () => `«${via}» lleva el objeto en Akkusativ (¿wen? / ¿was?)`,
    pakk: () => `«${via}» siempre lleva Akkusativ`,
    wohin: () => `con «${via}» dices hacia dónde va algo (¿wohin?): Akkusativ`,
    dverbo: () => `«${via}» lleva Dativ (¿wem?)`,
    pdat: () => `«${via}» siempre lleva Dativ`,
    wo: () => `con «${via}» dices dónde está o pasa algo (¿wo?): Dativ`,
  }[fun];
  if (!m) throw new Error(`función desconocida: ${fun}`);
  return m();
}
export const grupoDeDeterminante = (det) => (ARTICULOS.der.m.concat(ARTICULOS.der.f, ARTICULOS.der.n, ARTICULOS.der.pl, Object.keys(CONTRACCIONES)).includes(det) ? 'weak'
  : ['ein', 'kein', 'mein', 'dein'].some((r) => Object.values(ARTICULOS[r]).some((fila) => fila.includes(det))) ? 'mixed' : 'strong');
