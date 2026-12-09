// Plan de pistas, paso 4 (Declinación): los bancos migrados de la v1 (content/deklination/deklination.json) traían
// pistas en inglés («dative plural») y explicaciones genéricas o de gestión («Fuera del alcance A1», «Compara la terminación…»).
// Aquí se reescriben con español de Chile y con la regla aplicada a la frase. Idempotente; `migrar-v1.js` lo aplica tras las correcciones.
const CASO = { nominative: 'Nominativ', accusative: 'Akkusativ', dative: 'Dativ', genitive: 'Genitiv' };
const GENERO = { masculine: 'masculino', feminine: 'femenino', neuter: 'neutro', plural: 'plural' };
const INGLES = new RegExp('\\b(' + [...Object.keys(CASO), ...Object.keys(GENERO)].join('|') + ')\\b', 'g');
const GENERICA = /^(Compara la terminación|Fuera del alcance|Repaso comparativo|El genitivo no se examina|Declinación completa del adjetivo|Las preposiciones de dos casos más)/;

export function esp(t) { return String(t).replace(INGLES, (w) => CASO[w] || GENERO[w]); }
const base = (hint) => { const m = /\((?:der|die|das) ([^:)]+)/.exec(hint || ''); return m ? m[1].trim() : ''; };
const parentesis = (p) => { const m = /\(([^)]*)\)\s*\.?$/.exec(p || ''); return m ? m[1] : ''; };
const DETERMINANTE = /^(d(er|ie|as|en|em|es)|ein(e|en|em|er|es)?|kein\w*|mein\w*|dein\w*|sein\w*|ihr\w*|unser\w*|eur\w*|dies\w*)$/i;
const antesDelHueco = (p) => { const m = /(\S+)\s+_{2,}/.exec(p || ''); return m ? m[1].replace(/^Completa:$/, '') : ''; };

/** Explicación concreta para los `kasus-*` y N-Deklination de la v1, a partir de lo que trae el ítem. null → no se toca. */
export function explicacionKasus(it) {
  const tag = String(it.errorTag || '').split(':'), caso = tag[1], tipo = tag[2], a = it.answer, par = parentesis(it.prompt);
  if (!/^kasus-/.test(it.skill)) return null;
  if (!GENERICA.test(it.explanation || '')) return null;
  const A = '«' + a + '»';
  if (caso === 'mixed') {
    const n = base(it.prompt);
    if (tipo === 'two_way_preposition') { const mm = /^(\w+) \+ (\w+)$/.exec(par); return mm ? '«' + mm[1] + '» + «' + mm[2] + '» se juntan en una sola palabra: ' + A + '.' : null; }
    if (n) {
      if (n === 'Herz') return a === n ? '«Herz» es neutro y en Akkusativ no cambia: ' + A + '.' : '«Herz» es una excepción: en Dativ lleva -en: ' + A + '.';
      if (n === 'Deutsche') return '«Deutsche» se declina como un adjetivo: tras «einem» lleva -en: ' + A + '.';
      if (a === n) return '«' + n + '» no es de los masculinos débiles: no añade -n: ' + A + '.';
      if (/ns$/.test(a)) return 'Con genitivo, «' + n + '» (masculino débil) termina en -ns: ' + A + '.';
      return '«' + n + '» es un masculino débil: lleva -(e)n en todos los casos menos en el sujeto: ' + A + '.';
    }
    if (a === 'so / wie' || /\bso\b.*\bwie\b/.test(a)) return 'Para decir «igual de… que» se usa «so + adjetivo + wie»: ' + A + '.';
    if (/superlativ/.test(par)) return 'El superlativo (lo más…) usa «am + -sten» con un verbo, o «der/die/das + -ste» con un sustantivo: ' + A + '.';
    if (/\bals\b/.test(it.prompt)) return 'Con «als» se compara: el adjetivo añade -er (klein → kleiner): ' + A + '.';
    return 'Solo, después del verbo, el adjetivo no lleva terminación: ' + A + '.';
  }
  if (tipo === 'article' || tipo === 'possessive_article') {
    const c = /^(\w+) \+ (\w+)$/.exec(par);
    if (c) return '«' + c[1] + '» + «' + c[2] + '» se juntan en una sola palabra: ' + A + '.';
    const pal = a.toLowerCase();
    if (/^(für|durch|gegen|ohne|um|entlang|wider)$/.test(pal)) return '«' + pal + '» siempre lleva Akkusativ.';
    if (/^(mit|bei|von|aus|zu|nach|seit)$/.test(pal)) return '«' + pal + '» siempre lleva Dativ.';
    if (pal === 'laut') return '«laut» va con Genitiv: «des/der» + sustantivo.';
    if (caso === 'genitive') {
      const pr = /^(Wegen|Trotz|Während|Statt|Außerhalb|Innerhalb)\b/.exec(it.prompt);
      if (pr) return '«' + pr[1].toLowerCase() + '» lleva Genitiv: ' + A + '.';
      if (/beschuldigt|bewusst/.test(it.prompt)) return 'Con «' + (/beschuldigt/.test(it.prompt) ? 'beschuldigt' : 'bewusst') + '» el complemento va en Genitiv: ' + A + '.';
      return 'Marca de quién es algo (¿wessen?) → Genitiv: ' + A + '.';
    }
    if (caso === 'dative' && (/plural/.test(par) || /^die /.test(par))) return 'Dativ plural: el sustantivo termina en -n: ' + A + '.';
    if (caso === 'nominative') return 'Es el sujeto (quién hace o es la acción) → Nominativ: ' + A + '.';
    if (caso === 'accusative') return 'Es el objeto directo (¿wen? ¿was?) → Akkusativ: ' + A + '.';
    if (caso === 'dative') return 'Es a quien va dirigida la acción, o va tras una preposición de Dativ (¿wem?) → Dativ: ' + A + '.';
  }
  if (tipo === 'personal_pronoun') return caso === 'accusative' ? 'Aquí el pronombre es el objeto directo (¿wen?) → Akkusativ: ' + A + '.' : caso === 'dative' ? 'Aquí el pronombre es a quien va dirigida la acción (¿wem?) → Dativ: ' + A + '.' : null;
  if (tipo === 'possessive_pronoun') return 'El posesivo va solo, sin sustantivo, y toma la terminación del caso (' + CASO[caso === 'nominative' ? 'nominative' : caso] + '): ' + A + '.';
  if (tipo === 'adjective') {
    const prev = antesDelHueco(it.prompt);
    if (DETERMINANTE.test(prev)) return 'Tras «' + prev + '», con ' + CASO[caso] + ', el adjetivo toma esta terminación: ' + A + '.';
    return 'Sin artículo delante, el adjetivo marca el caso con su propia terminación (' + CASO[caso] + '): ' + A + '.';
  }
  if (tipo === 'predicate_noun') return 'Tras «werden» (igual que «sein» y «bleiben») el sustantivo queda en Nominativ: ' + A + '.';
  if (tipo === 'dative_plural') return 'Dativ plural: el sustantivo añade -n (Kinder → Kindern): ' + A + '.';
  if (tipo === 'two_way_preposition') return caso === 'accusative' ? 'Hacia dónde va algo → Akkusativ: ' + A + '.' : caso === 'dative' ? 'Dónde está algo → Dativ: ' + A + '.' : null;
  return null;
}

export function aplicarDeclinacion(items, nota = () => {}) {
  for (const it of items) {
    if (it.module !== 'deklination') continue;
    if (/^adjektivendung-/.test(it.skill)) {
      for (const k of ['hint', 'explanation']) {
        if (typeof it[k] !== 'string') continue;
        const t = esp(it[k]);
        if (t !== it[k]) { it[k] = t; nota('Pistas paso 4: adjektivendung en español'); }
      }
    }
    const e = explicacionKasus(it);
    if (e && e !== it.explanation) { it.explanation = e; nota('Pistas paso 4: explicación concreta (kasus)'); }
  }
  return items;
}
