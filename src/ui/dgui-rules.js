/* dgui-rules.js — explicación de una línea y contenido del panel «ver regla».
 * IMPORTANTE: data/concepts.json sólo trae TÍTULOS de concepto (sin texto de regla). El panel se arma con lo que hay:
 * títulos, `explanation` del ítem (sólo Deklination la trae), tabla de la unidad (verbos) y ejemplos del mismo concepto. */
(function (g) {
  'use strict';
  var R = {};
  var PERSON = { ich: 'ich', du: 'du', er_sie_es: 'er/sie/es', wir: 'wir', ihr: 'ihr', sie_Sie: 'sie/Sie' };
  var PERSON_ORDER = ['ich', 'du', 'er_sie_es', 'wir', 'ihr', 'sie_Sie'];
  var SKILL = { praesens: 'Präsens', praeteritum: 'Präteritum', 'partizip-ii': 'Partizip II', hilfsverb: 'haben / sein', plusquamperfekt: 'Plusquamperfekt', futur: 'Futur I', imperativ: 'Imperativ', konjunktiv2: 'Konjunktiv II', passiv: 'Passiv (Präsens)', 'passiv-praeteritum': 'Passiv (Präteritum)', genero: 'Género', plural: 'Plural', indefinido: 'Artículo indefinido' };
  var TAG = { 'verb:praesens': 'Präsens', 'verb:praeteritum': 'Präteritum', 'verb:partizip': 'Partizip II', 'verb:aux': 'haben / sein', 'artikel:genero': 'Género (der/die/das)', 'artikel:plural': 'Plural', 'artikel:indefinido': 'Artículo indefinido' };
  var CASE = { nominative: 'Nominativ', accusative: 'Akkusativ', dative: 'Dativ', genitive: 'Genitiv' };
  var SUB = { possessive_article: 'posesivo', possessive_pronoun: 'posesivo', predicate_noun: 'predicado', two_way_preposition: 'Wechselpräposition', article: 'artículo', adjective: 'adjetivo',
    personal_pronoun: 'pronombre', dative_plural: 'plural', preposition: 'preposición', noun: 'sustantivo', mixed: 'mixto' };
  R.tagLabel = function (tag) {
    if (TAG[tag]) return TAG[tag];
    var p = String(tag || '').split(':');
    if (p[0] === 'case') return (CASE[p[1]] || p[1]) + (p[2] ? ' · ' + (SUB[p[2]] || p[2].replace(/_/g, ' ')) : '');
    if (p[0] === 'transform') return 'Transformación de caso';
    if (p[0] === 'vocab') return 'Vocabulario · ' + (SKILL_WS[p[1]] || p[1]);
    if (p[0] === 'satzbau') return 'Orden de frase · ' + (SKILL_WS[p[1]] || p[1]);
    if (p[0] === 'preposition') return 'Preposición · ' + p[1];
    if (p[0] === 'wechsel') return 'Wechselpräposition · ' + p[1];
    if (p[0] === 'contraction') return 'Contracción · ' + p[1];
    if (p[0] === 'verb-prep') return 'Verbo + preposición · ' + p[1];
    if (p[0] === 'konnektor') return 'Conector · ' + String(p[1]).replace(/-/g, ' ');
    if (p[0] === 'particle') return 'Partícula · ' + p[1];
    if (p[0] === 'adverb') return 'Adverbio · ' + p[1];
    return String(tag || '').replace(/[:_-]/g, ' ');
  };
  var SKILL_PK = { 'praep-wahl': 'Preposición correcta', 'wechsel-wo': 'Wo? · Dativ', 'wechsel-wohin': 'Wohin? · Akkusativ', kontraktion: 'Contracción', 'wechsel-pair': 'Wo? ↔ Wohin?',
    'praep-artikel': 'Preposición + artículo', 'praep-zeit': 'Preposición de tiempo', 'verb-praeposition': 'Verbo + preposición', 'verb-praeposition-artikel': 'Verbo + prep. + artículo',
    'konnektor-wahl': 'Elige el conector', 'weil-vorn': 'weil al inicio', 'wenn-vorn': 'wenn al inicio', 'obwohl-vorn': 'obwohl al inicio', 'transform-weil': 'Une con weil', 'transform-deshalb': 'Une con deshalb',
    'als-wenn-ob': 'als / wenn / ob', 'aber-sondern': 'aber / sondern', 'adverb-konnektor': 'Adverbio conector', doppelkonnektor: 'Conector doble', 'nebensatz-b1': 'Nebensatz', partikel: 'Partícula modal', 'adverb-gradpartikel': 'Partícula de grado' };
  var SKILL_WS = { 'nebensatz-weil': 'Nebensatz · weil', 'nebensatz-wenn': 'Nebensatz · wenn', 'nebensatz-obwohl': 'Nebensatz · obwohl', 'nebensatz-damit': 'Nebensatz · damit', 'nebensatz-nachdem': 'Nebensatz · nachdem', perfekt: 'Perfekt', modal: 'Modalverb', trennbar: 'Verbo separable', objekte: 'Dativ y Akkusativ', zuinf: 'Infinitiv con zu', indfrage: 'Pregunta indirecta', relativ: 'Relativsatz', passiv: 'Passiv', konj2: 'Konjunktiv II', vergleich: 'Comparación', 'mis-frases': 'Mi frase', pronunciacion: 'Pronunciación', 'es-de': 'ES → DE', 'de-es': 'DE → ES', contexto: 'En contexto', produccion: 'Escribir la palabra',
    aussagesatz: 'Frase afirmativa', 'w-frage': 'W-Frage', 'ja-nein-frage': 'Pregunta sí / no', umformen: 'Transformar la frase', tekamolo: 'TeKaMoLo', trampa: '¿Cuál es correcta?' };
  var SKILL_DEK = { relativpronomen: 'Pronombre relativo', komparativ: 'Komparativ', superlativ: 'Superlativ', 'kasus-article': 'Artículo y caso', 'kasus-possessive_article': 'Posesivo', 'kasus-possessive_pronoun': 'Posesivo', 'kasus-adjective': 'Adjetivo', 'kasus-personal_pronoun': 'Pronombre personal',
    'kasus-predicate_noun': 'Nominativ', 'kasus-dative_plural': 'Dativ plural', 'kasus-two_way_preposition': 'Wechselpräposition', 'dativ-plural': 'Dativ plural', 'genitiv-noun': 'Genitiv',
    'genitiv-article': 'Genitiv', 'genitiv-prep': 'Genitiv + Präp.', 'adjektivendung-weak': 'Adjektivendung', 'adjektivendung-mixed': 'Adjektivendung', 'adjektivendung-strong': 'Adjektivendung',
    'n-deklination': 'N-Deklination', transform: 'Transformación', indefinitpronomen: 'Pronombre indefinido', personalpronomen: 'Pronombre personal' };
  R.skillLabel = function (s) { return SKILL[s] || SKILL_DEK[s] || SKILL_PK[s] || SKILL_WS[s] || String(s || '').replace(/[-_]+/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }); };

  // Cápsula que corresponde a un ítem. En VERBOS sólo vale la regla de SU tiempo (nunca la del Präsens en un Präteritum): sin ella, hueco.
  var VERB_PREF = { praesens: ['cs:t3', 'md:verben-praesens'], praeteritum: ['md:verben-praeteritum'], 'partizip-ii': ['md:verben-partizip'], hilfsverb: ['cs:t5', 'md:verben-partizip'], plusquamperfekt: ['md:verben-plusquamperfekt'], futur: ['md:verben-futur'], imperativ: ['md:verben-imperativ'], konjunktiv2: ['md:verben-konjunktiv2'], passiv: ['md:verben-passiv'], 'passiv-praeteritum': ['md:verben-passiv-praeteritum'] };
  /* Conectores: el conector del ítem decide qué regla es suya (las subordinadas usan «el verbo va al final», no la de aber/denn/und). */
  var SUBORD = { solange: 1, falls: 1, sobald: 1, da: 1, sodass: 1, ehe: 1, indem: 1, weil: 1, wenn: 1, obwohl: 1, dass: 1, damit: 1, nachdem: 1, bevor: 1, bis: 1, seit: 1, 'während': 1, als: 1 };
  var COORD = { denn: 1, aber: 1, und: 1, sondern: 1, oder: 1 };
  var ADVERB = { deshalb: 1, trotzdem: 1, 'außerdem': 1, sonst: 1, dann: 1 };
  R.conectorDe = function (item) {
    var m = item.meta, sk = item.skill || '', c = '';
    if (sk === 'molde' && m && m.conector) c = m.conector;
    else if (sk === 'clasificar') c = (m && m.clave) || '';
    else if (/^transform-/.test(sk)) c = sk.slice(10);
    else if (sk === 'konnektor-wahl' || sk === 'aber-sondern' || sk === 'adverb-konnektor') c = item.answer;
    else if (sk === 'als-wenn-ob') c = 'als';
    else if (sk === 'nebensatz-b1') { var mm = /^Ordena: (\S+)/.exec(item.prompt || ''); c = mm ? mm[1] : ''; }
    else if (/^nebensatz-/.test(sk)) c = sk.slice(10);
    else c = sk.replace(/-vorn$/, '');
    return String(c || '').toLowerCase();
  };
  function capsulaConector(item) {
    if (item.module !== 'konnektoren' && item.module !== 'satzbau') return null;
    var c = R.conectorDe(item);
    if (item.skill === 'clasificar' && c === 'ob') return 'a2:nebensaetze';   // sólo se pregunta dónde va el verbo
    return SUBORD[c] ? 'a2:nebensaetze' : COORD[c] ? 'a2:konnektoren' : ADVERB[c] ? 'b1:konnektoren' : c === 'ob' ? 'b1:indirekte-fragen' : null;
  }
  R.pickCapsule = function (item, reglas) {
    var ids = item.conceptIds || [], i;
    var cc = capsulaConector(item); if (cc && reglas[cc]) return Object.assign({ id: cc }, reglas[cc]);
    if (item.module === 'verben') {
      var pref = VERB_PREF[item.skill] || [];
      for (i = 0; i < pref.length; i++) if (ids.indexOf(pref[i]) >= 0 && reglas[pref[i]]) return Object.assign({ id: pref[i] }, reglas[pref[i]]);
      return null;
    }
    var caso = R.casoDe(item);
    for (i = 0; i < ids.length; i++) {
      var e = reglas[ids[i]], id = ids[i];
      if (e && e.alias) { id = e.alias; e = reglas[id]; }          // concepto de un solo ítem → cápsula de su tipo
      if (!e) continue;
      // Nunca una regla que contradiga el caso del ítem (C-B01): «… piden Dativ» en un ítem de Akkusativ se cambia por la de su caso;
      // «GENITIV M/N» en un Genitiv femenino o plural, por la general.
      var cc = R.casoCapsula(id, e);
      if (caso && cc && cc !== caso) { var alt = CAPS_CASO[caso]; if (alt && reglas[alt]) return Object.assign({ id: alt }, reglas[alt]); continue; }
      if (/M\/N/.test(e.titulo || '') && caso === 'Gen' && /^(der|einer|keiner|meiner|deiner|seiner|ihrer|unserer|eurer)$/i.test(String(item.answer || ''))) {
        if (reglas[CAPS_CASO.Gen]) return Object.assign({ id: CAPS_CASO.Gen }, reglas[CAPS_CASO.Gen]); continue;
      }
      return Object.assign({ id: id }, e);
    }
    return null;
  };
  // Listas cerradas (DISEÑO P3) y la cápsula general de cada caso.
  var PREP_CASO = { aus: 'Dat', 'außer': 'Dat', bei: 'Dat', beim: 'Dat', mit: 'Dat', nach: 'Dat', seit: 'Dat', von: 'Dat', vom: 'Dat', zu: 'Dat', zum: 'Dat', zur: 'Dat', 'gegenüber': 'Dat',
    durch: 'Akk', 'für': 'Akk', gegen: 'Akk', ohne: 'Akk', um: 'Akk', bis: 'Akk', entlang: 'Akk',
    wegen: 'Gen', trotz: 'Gen', 'während': 'Gen', statt: 'Gen', anstatt: 'Gen', innerhalb: 'Gen', 'außerhalb': 'Gen' };
  var CAPS_CASO = { Akk: 'a2:praeposition-acc', Dat: 'a2:praeposition-dat', Gen: 'b1:genitiv-praepositionen' };
  // Caso del ítem: lo que dice su explicación/pista («für + Akkusativ») o, si no lo dice, la preposición de lista cerrada que rige el hueco.
  R.casoDe = function (item) {
    var t = (item.explanation || '') + ' ' + (item.hint || '');
    var k = [/\bAkk(usativ)?\b|acusativo/i.test(t) && 'Akk', /\bDat(iv)?\b|dativo/i.test(t) && 'Dat', /\bGen(itiv)?\b|genitivo/i.test(t) && 'Gen'].filter(Boolean);
    if (k.length === 1) return k[0];
    if (k.length > 1) return null;
    var first = String(item.answer || '').split(/\s+/)[0].toLowerCase();
    if (PREP_CASO[first]) return PREP_CASO[first];
    var m = /([A-Za-zÄÖÜäöüß]+)\s+_{2,}/.exec(String(item.prompt || ''));
    return m && PREP_CASO[m[1].toLowerCase()] ? PREP_CASO[m[1].toLowerCase()] : null;
  };
  // Caso que promete una cápsula por su título (sólo si nombra UNO y no es de dos vías).
  R.casoCapsula = function (id, e) {
    var t = (e && e.titulo) || '';
    if (/Wo\?|Wohin\?/.test(t)) return null;
    var k = [/Akkusativ|acusativo/i.test(t) && 'Akk', /Dativ|dativo/i.test(t) && 'Dat', /Genitiv|genitivo/i.test(t) && 'Gen'].filter(Boolean);
    return k.length === 1 ? k[0] : null;
  };

  /* Diagnóstico de UNA línea según el distractor elegido (R10 · C-B05, G-B05). Sólo usa lo que trae el ítem (meta.tipos y meta):
     si el tipo no se conoce, devuelve null (no se inventa la causa). */
  var CASO_N = { Nom: 'Nominativ', Akk: 'Akkusativ', Dat: 'Dativ', Gen: 'Genitiv' };
  var GEN_N = { m: 'masculino (der)', f: 'femenino (die)', n: 'neutro (das)', pl: 'plural (die)' };
  var GEN_S = { m: 'masculino', f: 'femenino', n: 'neutro', pl: 'plural' };
  var UML = { 'ä': 'a', 'ö': 'o', 'ü': 'u' };
  function ultima(x) { var w = String(x || '').trim().split(/\s+/); return w[w.length - 1] || ''; }
  function sinArt(x) { return String(x || '').replace(/^(der|die|das)\s+/, ''); }
  function motivoCorto(mo) {           // «es el sujeto: de quien… (Nominativ)» → «es el sujeto (de quien…)»
    mo = String(mo || '').replace(/\s*\((Nominativ|Akkusativ|Dativ|Genitiv)\)\s*$/, '');
    var i = mo.indexOf(': '); return i > 0 ? mo.slice(0, i) + ' (' + mo.slice(i + 2) + ')' : mo;
  }
  R.diagnostico = function (item, elegido) {
    var m = item && item.meta, tp = m && m.tipos && elegido != null ? m.tipos[elegido] : null;
    if (!tp) return null;
    var a = String(item.answer == null ? '' : item.answer), t = tp.t, sk = item.skill, caso = CASO_N[m.caso] || '';
    if (sk === 'piezas') {
      if (t === 'prep') return '«' + tp.base + '» no va aquí: con este sentido se dice «' + m.base + '» → ' + a + '.';
      if (t === 'forma') return '«' + m.base + '» pide ' + caso + ': ' + a + '.';
      if (t === 'wo-wohin') return m.caso === 'Dat' ? 'Dónde está o pasa algo → Dativ: ' + a + '. «' + elegido + '» sería hacia dónde va.' : 'Hacia dónde va algo → Akkusativ: ' + a + '. «' + elegido + '» sería dónde está.';
    }
    if (sk === 'molde') {
      if (t === 'caso') return (m.situacion === 'wohin' ? 'Hacia dónde va → Akkusativ: ' : 'Dónde está → Dativ: ') + a + '.';
      if (t === 'forma') return m.sustantivo && GEN_S[m.genero] ? m.sustantivo + ' es ' + GEN_S[m.genero] + ' y aquí va en ' + (m.situacion === 'wohin' ? 'Akkusativ' : CASO_N[m.caso] || 'Dativ') + ': ' + a + '.' : null;
      if (m.conector && m.efecto) return '«' + m.conector + '» ' + m.efecto + ': ' + a + '.';
    }
    if (sk === 'verbo-dativ' || sk === 'verbo-akkusativ') {
      var obj = m.dat || m.objeto;
      if (t === 'caso' || t === 'forma') return '«' + m.lema + '» pide ' + caso + ': ' + obj + '.';
      // Los verbos distractores salen del otro grupo: el elegido pide el otro caso.
      if (t === 'verbo') return '«' + tp.verbo_elegido + '» pide ' + (m.caso === 'Dat' ? 'Akkusativ' : 'Dativ') + ', no ' + caso + '. Con ' + obj + ' va «' + m.verbo + '»' + (m.verbo !== m.lema ? ' (' + m.lema + ')' : '') + ': ' + a + '.';
    }
    if (sk === 'decl-articulo') {
      if (t === 'caso') return 'Aquí va ' + caso + (m.motivo ? ' porque ' + motivoCorto(m.motivo) : '') + (m.sustantivo ? ': ' + a + ' ' + sinArt(m.sustantivo) : '') + '.';
      if (t === 'genero') return m.sustantivo && GEN_N[m.genero] ? sinArt(m.sustantivo) + ' es ' + GEN_N[m.genero] + ': ' + a + ' ' + sinArt(m.sustantivo) + '.' : null;
      return null;
    }
    if (sk === 'decl-adjetivo') {
      var tras = m.determinante ? 'Después de «' + m.determinante + '»' : 'Sin artículo';
      var gen = GEN_S[m.genero] || '', ej = m.palabra ? ' (' + m.palabra + ')' : '';
      var igual = (m.genero === 'f' || m.genero === 'n' || m.genero === 'pl') && (m.caso === 'Nom' || m.caso === 'Akk');
      if (t === 'caso' && !igual) return 'Aquí va ' + caso + (m.motivo ? ' porque ' + motivoCorto(m.motivo) : '') + ': ' + (m.palabra || a) + '.';
      if (t === 'caso' || t === 'grupo' || t === 'terminacion' || t === 'genero') {
        if (!gen) return null;
        if (t === 'genero') return sinArt(m.sustantivo) + ' es ' + gen + ': ' + tras.charAt(0).toLowerCase() + tras.slice(1) + ' y en ' + caso + ', el adjetivo termina en ' + a + ej + '.';
        return tras + ', ' + (gen === 'plural' ? 'en plural' : gen) + ' y ' + caso + ', el adjetivo termina en ' + a + ej + '.';
      }
      return null;
    }
    if (sk === 'mover') {
      if (t === 'sin-inversion') return 'Si la frase empieza con otra cosa, el verbo conjugado sigue 2.º y el sujeto va después de él.';
      if (t === 'verbo-final') return 'En una oración principal el verbo conjugado no va al final: va 2.º.';
    }
    if (sk === 'clasificar') {
      if (t === 'sub-como-principal') return m.clave ? '«' + m.clave + '» lleva el verbo conjugado al final de su frase.' : null;
      if (t === 'principal-como-sub') return 'Ninguna palabra lleva el verbo al final: en una oración principal va 2.º.';
      if (t === 'coordinante') return m.clave ? '«' + m.clave + '» no cambia el orden: el verbo conjugado va 2.º.' : null;
    }
    if (/^pasado-/.test(sk)) {
      var pa = ultima(a), pe = ultima(elegido), lema = m.lema || '';
      if (t === 'auxiliar') return lema && m.aux ? '«' + lema + '» va con ' + m.aux + (m.aux_correcto ? ' (' + m.aux_correcto + ')' : '') + '.' : null;
      if (t === 'persona') return m.sujeto ? 'Mira el sujeto «' + m.sujeto + '»: ' + a + '.' : null;
      if (t === 'tiempo') return 'Es Präteritum correcto, pero este ejercicio pide Perfekt: ' + a + '.';
      if (t === 'ge') {
        var sep = pa.indexOf('ge') > 0;   // eingekauft, angerufen: el ge- va en medio
        if (tp.cual === 'sobra') return /ieren$/.test(lema) ? 'Los verbos en -ieren no llevan ge-: ' + pa + '.' : 'Este participio no lleva ge-: ' + a + '.';
        if (tp.cual === 'lugar' || (sep && pe.indexOf('ge') === 0)) return 'El ge- va en medio, entre la partícula y el verbo: ' + pa + ' (no ' + pe + ').';
        return sep ? 'En verbos con partícula, el ge- va en medio: ' + pa + '.' : 'Este participio lleva ge-: ' + a + '.';
      }
      if (t === 'participio') {
        if (lema && pe === lema) return '«' + lema + '» es el infinitivo; el participio es ' + pa + '.';
        if (/t$/.test(pe) && /en$/.test(pa)) return '«' + lema + '» es irregular: su participio termina en -en, no en -t: ' + pa + '.';
        if (/en$/.test(pe) && /t$/.test(pa)) return '«' + lema + '» es regular: su participio termina en -t: ' + pa + '.';
        return 'El participio de «' + lema + '» es ' + pa + '.';
      }
      if (t === 'mezcla') return '«' + elegido + '» mezcla presente y pasado: va sólo ' + a + '.';
      if (t === 'presente') return '«' + elegido + '» es presente; en pasado va: ' + a + '.';
      if (t === 'vocal') { var u = (a.match(/[äöü]/) || [])[0]; var au = /äu/.test(a); return u ? 'Con du y er/sie/es la vocal cambia (' + (au ? 'au → äu' : UML[u] + ' → ' + u) + '): ' + a + '.' : 'Ojo con la vocal: ' + a + '.'; }
      if (t === 'gerundio') return /\bgerade\b/.test(item.prompt || '') ? 'En alemán no hay gerundio: con «gerade» se usa el presente: ' + a + '.' : 'En alemán no hay gerundio: se usa el presente: ' + a + '.';
      if (t === 'ahora') return 'Pasa ahora, no en el pasado: ' + a + '.';
      if (t === 'orden') return 'El participio va al final de la frase: ' + a + '.';
    }
    return null;   // género: ya lo explica la pista de sufijo; otros tipos sin plantilla
  };

  /* Pistas en dos niveles (docs/PLAN-PISTAS.md). Sólo usan lo que trae el ítem; sin datos suficientes → null (nunca se inventa la causa).
     Nivel 1 = la pregunta que decide (no contiene la respuesta). Nivel 2 = la regla aplicada a esta frase (sí la deja a la vista).
     Un ítem puede traer `pista1` / `pista2` en el JSON y entonces esas mandan. */
  function verboDe(item) { var m = /^«([^»]+)»/.exec(String(item.explanation || '')); return m ? m[1] : ''; }
  var DOS_VIAS = { an: 1, auf: 1, hinter: 1, 'in': 1, neben: 1, 'über': 1, unter: 1, vor: 1, zwischen: 1 };
  // Primer sustantivo (con mayúscula) que sigue al hueco: «Ich komme ___ Montag.» → Montag. Sin datos → null.
  function sustDespues(item) {
    var t = String(item.prompt || '').split(/_{2,}/)[1]; if (t == null) return null;
    var w = t.match(/[A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+/g); return w ? w[0] : null;
  }
  function tagPart(item, i) { return String(item.errorTag || '').split(':')[i] || ''; }
  // Formas declinadas → forma de diccionario (para no delatar el caso con la terminación) y sustantivos que sólo se usan en plural.
  var NOMBRE_BASE = { Busses: 'Bus', Wetters: 'Wetter', Regens: 'Regen', Monaten: 'Monate', 'Büchern': 'Bücher' };
  var NOMBRE_PLURAL = { 'Bücher': 1, Kinder: 1, Frauen: 1, Ferien: 1, Monate: 1 };
  function conNombre(base, con, sin) {
    var n = sustDespues(base); if (!n) return sin;
    n = NOMBRE_BASE[n] || n;
    if (NOMBRE_PLURAL[n]) con = con.replace('de qué género es %', 'si % es singular o plural').replace('el género de %', 'si % es singular o plural');
    return con.replace('%', '«' + n + '»');
  }
  var CASO_L = { Dat: 'Dativ', Akk: 'Akkusativ', Gen: 'Genitiv', Nom: 'Nominativ' };
  // Nivel 1 de las preposiciones, los verbos con Dativ/Akkusativ y las piezas: la pregunta que decide, con lo que trae el ítem.
  function preguntaPrep(item, m) {
    switch (item.skill) {
      case 'piezas':
        if (!m || !m.base || !m.sustantivo) return null;
        if (m.base === 'bis' && /^bis z/.test(item.answer || '')) return '¿Hasta dónde llega? Fíjate en «' + m.sustantivo + '».';
        if (/^(nach|zu) Hause$/.test(item.answer || '')) return '¿Dice hacia dónde vas o dónde estás?';
        return (DOS_VIAS[m.base] ? '¿La acción dice dónde está algo o hacia dónde va?' : '¿Qué preposición y qué caso pide este sentido?') +
          (!m.genero ? '' : m.genero === 'pl' ? ' Mira que el sustantivo es plural.' : ' Mira el género de «' + m.sustantivo + '».');
      case 'wechsel-wo': case 'wechsel-wohin':
        return conNombre(item, '¿El verbo dice dónde está algo o hacia dónde va? ¿Y el género de %?', '¿El verbo dice dónde está algo o hacia dónde va?');
      case 'praep-wahl': return conNombre(item, '¿Qué relación hay con %: lugar, tiempo, medio, compañía, destino…?', '¿Qué relación expresa la frase: lugar, tiempo, medio, compañía, destino…?');
      case 'kontraktion': return conNombre(item, '¿Qué preposición y qué artículo de % se juntan en una sola palabra?', '¿Qué preposición y qué artículo se juntan en una sola palabra?');
      case 'praep-artikel': { var pr = tagPart(item, 1); if (!pr) return null; return conNombre(item, '¿Qué caso pide «' + pr + '» y de qué género es %?', '¿Qué caso pide «' + pr + '»?'); }
      case 'praep-zeit': return conNombre(item, '¿Qué tipo de tiempo es %: día, mes, hora, duración, límite o inicio?', '¿Qué tipo de tiempo expresa la frase: día, mes, hora, duración, límite o inicio?');
      case 'verb-praeposition': { var vm = /^(.+) \+ ___$/.exec(item.hint || ''), v = vm ? vm[1] : tagPart(item, 1); return v ? '¿Con qué preposición se usa «' + v + '»? Se aprende junto con el verbo.' : null; }
      case 'verb-praeposition-artikel': { var am = /^(.+) \+ (Dativ|Akkusativ)$/.exec(item.hint || ''); if (!am) return null; return conNombre(item, '¿Qué caso pide «' + am[1] + '» y de qué género es %?', '¿Qué caso pide «' + am[1] + '»?'); }
      case 'verbo-dativ': case 'verbo-akkusativ':
        return m && m.lema ? '¿«' + m.lema + '» actúa directo sobre alguien o algo (wen/was) o se dirige a alguien (wem)?' : null;
    }
    return null;
  }
  function reglaPrep(item, m) {
    if (item.skill === 'piezas' && /^(nach|zu) Hause$/.test(item.answer || '')) return 'Expresiones fijas: «nach Hause» = hacia casa; «zu Hause» = en casa.';
    if (item.skill === 'piezas' && m && m.base === 'bis' && /^bis z/.test(item.answer || '')) return '«bis» va con «zu» + Dativ (se une: zum, zur): ' + item.answer + '.';
    if (item.skill === 'piezas' && m && m.base && m.caso && !GEN_S[m.genero]) return '«' + m.base + '» pide ' + CASO_L[m.caso] + ': ' + item.answer + '.';
    if (item.skill === 'piezas' && m && m.base && m.sustantivo && m.caso && GEN_S[m.genero]) {
      var via = DOS_VIAS[m.base] ? ' (' + (m.caso === 'Dat' ? 'dónde está' : 'hacia dónde va') + ')' : '';
      return '«' + m.base + '» pide ' + CASO_L[m.caso] + via + '; «' + m.sustantivo + '» es ' + GEN_S[m.genero] + ': ' + item.answer + '.';
    }
    if ((item.skill === 'wechsel-wo' || item.skill === 'wechsel-wohin') && sustDespues(item) && item.answer)
      return (item.skill === 'wechsel-wo' ? 'Dónde está algo → Dativ: ' : 'Hacia dónde va algo → Akkusativ: ') + item.answer + ' ' + sustDespues(item) + '.';
    if (item.skill === 'praep-zeit' && item.hint && /_{2,}/.test(item.prompt || '') && item.answer) { var fr = String(item.prompt).replace(/_{2,}/, item.answer); return item.hint.replace(/\.$/, '') + ': ' + fr.charAt(0).toUpperCase() + fr.slice(1); }
    if (item.skill === 'verbo-dativ' && m && m.lema && m.dat) return '«' + m.lema + '» pide Dativ (¿wem?): ' + m.dat + '.';
    if (item.skill === 'verbo-akkusativ' && m && m.lema && m.objeto) return '«' + m.lema + '» lleva Akkusativ (¿wen? ¿was?): ' + m.objeto + '.';
    return null;
  }
  // Texto que sigue al hueco («___ ich krank bin.» → «ich krank bin»), acortado para que quepa en una línea.
  function clausulaTrasHueco(item) {
    var t = String(item.prompt || '').split(/_{2,}/)[1]; if (t == null) return null;
    t = t.split(',')[0].replace(/[.?!\s]+$/, '').trim();   // una sola frase, con su verbo a la vista
    return t && t.length <= 38 ? t : null;
  }
  function primerasPalabras(t, n) { return String(t || '').replace(/[.?!]+\s*$/, '').split(/\s+/).slice(0, n).join(' '); }
  function conectorQ(c) { return '«' + c + '»'; }
  // Nivel 1 de conectores y orden de la frase (paso 3 del plan de pistas).
  function preguntaOrden(item, m) {
    var sk = item.skill, c = R.conectorDe(item), q;
    if (item.module === 'konnektoren' && sk === 'molde' && m && m.uso === 'conectores') return m.pregunta || null;
    switch (sk) {
      case 'konnektor-wahl': q = clausulaTrasHueco(item); return q ? 'Mira «' + q + '»: ¿qué relación expresa y dónde va su verbo?' : '¿Qué relación expresa la frase y dónde va el verbo después del hueco?';
      case 'als-wenn-ob': return '¿Es un hecho único del pasado, algo que se repite, una condición o una pregunta sí/no?';
      case 'aber-sondern': return '¿Se contrastan, se suman, se elige entre ellas o la 2.ª corrige una negación?';
      case 'adverb-konnektor': return '¿Qué relación hay entre las dos frases: consecuencia, contraste, adición u otra?';
      case 'doppelkonnektor': return '¿Qué une el par: suma, negación doble, alternativa o concesión?';
      case 'transform-weil': return 'Une con «weil»: ¿dónde va el verbo conjugado de la parte con «weil»?';
      case 'transform-deshalb': return 'Une con «deshalb»: ¿qué va justo después, el verbo o el sujeto?';
      case 'denn': return 'Tras «denn», ¿cambia el orden de la frase?';
      case 'deshalb': case 'trotzdem': return 'Si «' + sk + '» abre la frase, ¿qué va justo después: el verbo o el sujeto?';
      case 'weil-vorn': case 'wenn-vorn': case 'obwohl-vorn': return 'Si la frase con «' + c + '» va primero, ¿qué va justo después de la coma?';
      case 'weil': case 'wenn': case 'obwohl': case 'dass': case 'ob': case 'damit': case 'nebensatz-b1':
        return c ? 'En la frase con ' + conectorQ(c) + ', ¿dónde va el verbo conjugado?' : null;
      case 'nebensatz-weil': case 'nebensatz-wenn': case 'nebensatz-obwohl': case 'nebensatz-damit': return 'En la frase con ' + conectorQ(c) + ', ¿dónde va el verbo conjugado?';
      case 'nebensatz-nachdem': return 'Con «nachdem», ¿qué tiempo va y dónde queda el verbo conjugado?';
      case 'clasificar':
        if (!m) return null;
        if (m.tipo === 'principal') return '¿Dónde va el verbo? ¿Hay algo como weil, dass o wenn que lo mande al final?';
        if (m.tipo === 'subordinada' && m.clave) return '¿Dónde va el verbo? Mira «' + m.clave + '»: ¿qué hace con el verbo de su frase?';
        if (m.tipo === 'conector' && m.clave) return '¿Dónde va el verbo después de «' + m.clave + '»? ¿Cambia el orden de la frase?';
        return null;
      case 'mover':
        return m && m.inicio ? 'Empieza con «' + m.inicio + '»: ¿qué va 2.º, el verbo o el sujeto?' : null;
    }
    return null;
  }
  function fraseCompleta(item) {   // «___ ich krank bin, …» + «Weil» → frase con el hueco lleno (dos huecos: «sowohl … als auch»)
    var a = String(item.answer || ''), p = String(item.prompt || ''), partes = a.indexOf(' … ') > 0 ? a.split(' … ') : [a], k = 0;
    var f = p.replace(/_{2,}/g, function () { return partes[Math.min(k++, partes.length - 1)]; });
    return f.charAt(0).toUpperCase() + f.slice(1);
  }
  function reglaOrden(item, m) {
    var sk = item.skill, c = R.conectorDe(item), a = String(item.answer || '');
    var sub = function (cc) { var r = new RegExp('(?:^|, )(' + cc + '\\b[^,.?!]*)', 'i').exec(a); return r ? r[1] : null; };
    if (sk === 'clasificar' && m && m.verbo) {
      if (m.tipo === 'principal') return 'Sin conector que lo mande al final, el verbo «' + m.verbo + '» va en 2.ª posición, después de «' + m.primero + '».';
      if (m.tipo === 'subordinada') return '«' + m.clave + '» manda el verbo conjugado («' + m.verbo + '») al final de su frase.';
      if (m.tipo === 'conector') return '«' + m.clave + '» no cambia el orden: el verbo «' + m.verbo + '» sigue en 2.ª posición.';
    }
    if (sk === 'mover' && m && m.correcta && m.sujeto) return 'Cambia lo que abre la frase, no el verbo: «' + m.correcta.primero + '» + «' + m.correcta.verbo + '» + «' + m.sujeto + '».';
    if (/^(weil|wenn|obwohl|dass|ob|damit|nebensatz-b1)$/.test(sk) && sub(c)) return '«' + c + '» manda el verbo conjugado al final de su frase: «' + sub(c) + '».';
    if (sk === 'denn' && sub('denn')) return '«denn» no cambia el orden: sujeto + verbo, como en una frase suelta: «' + sub('denn') + '».';
    if (/-vorn$/.test(sk)) { var cl = a.split(', ')[1]; return cl ? 'Con «' + c + '» al inicio, el verbo de la principal va justo tras la coma: «' + primerasPalabras(cl, 3) + '…».' : null; }
    if (sk === 'deshalb' || sk === 'trotzdem' || sk === 'transform-deshalb') { sk = sk === 'transform-deshalb' ? 'deshalb' : sk; var q = /[.!?]\s+(\S.*)$/.exec(a); return q ? '«' + sk + '» ocupa el primer lugar, así que el verbo va justo después: «' + primerasPalabras(q[1], 3) + '…».' : null; }
    if (/^nebensatz-(weil|wenn|obwohl|damit|nachdem)$/.test(sk) && item.hint) {
      var ps = item.hint.split(' · ');   // «regla · empieza por la subordinada: …» → dos frases cortas
      return ps[0].replace(/\.$/, '') + (ps[1] ? '. Si abre la frase, el verbo de la principal va tras la coma' : '') + '.';
    }
    return null;
  }

  // Nivel 1 de la declinación (paso 4 del plan de pistas): pregunta qué decide el caso y el género; nunca nombra el caso ni la forma correcta.
  var SIN_ART = /^(der|die|das)\s+/;
  function sustSolo(t) { return String(t || '').replace(SIN_ART, '').trim(); }
  function parPrompt(item) { var q = /\(([^)]*)\)\s*\.?$/.exec(String(item.prompt || '')); return q ? q[1] : ''; }
  function nombreBase(item) { var q = /\((?:der|die|das) ([^:),]+)/.exec(String(item.prompt || '') + ' ' + String(item.hint || '')); return q ? q[1].trim() : ''; }
  function noEsRespuesta(item, w) { var a = [item.answer].concat(item.accept || []).map(function (x) { return String(x).toLowerCase(); }); return !!w && a.indexOf(String(w).toLowerCase()) < 0; }
  function generoQ(m, base) {
    if (!m || !m.genero) return '';
    if (m.genero === 'pl') return ' Ojo: es plural.';
    var n = sustSolo(m.sustantivo || base);
    return n ? ' ¿Y el género de «' + n + '»?' : '';
  }
  var P_ACC = /^(für|durch|gegen|ohne|um|entlang|wider)$/i, P_DAT = /^(mit|bei|von|aus|zu|nach|seit)$/i, P_2 = /^(in|an|auf|neben|unter|vor|hinter|über|zwischen)$/i;
  function prepAntesDeclinacion(p) { var q = /(?:^|\s)(\S+)\s+(?:\S+\s+)?_{2,}/.exec(String(p || '')); if (!q) return ''; var a = q[1].toLowerCase(); return (P_ACC.test(a) || P_DAT.test(a) || P_2.test(a)) ? a : ''; }
  function preguntaDecl(item, m) {
    var sk = item.skill, tag = String(item.errorTag || '').split(':');
    if (sk === 'decl-articulo' && m && m.fun) {
      var g = generoQ(m);
      switch (m.fun) {
        case 'suj': return '¿De quién o de qué se habla en esta frase?' + g;
        case 'akk': case 'dverbo': { if (!m.via) return null; var qv = '¿«' + m.via + '» pide objeto directo (¿wen? ¿was?) o «a quién» (¿wem?)?'; return (qv + g).length <= 90 ? qv + g : qv; }
        case 'pakk': case 'pdat': return m.via ? '¿Qué caso pide «' + m.via + '»?' + g : null;
        case 'wo': case 'wohin': return '¿El verbo dice dónde está algo o hacia dónde va?' + g;
      }
      return null;
    }
    if (sk === 'decl-adjetivo' && m && m.grupo) {
      var na = m.genero === 'pl' ? '' : sustSolo(m.sustantivo), ini = m.grupo === 'strong' ? '¿Hay artículo antes del adjetivo?' : '¿Qué palabra va antes del adjetivo?';
      return ini + (m.genero === 'pl' ? ' ¿Qué caso tiene? Mira que es plural.' : na ? ' ¿Qué caso y género tiene «' + na + '»?' : ' ¿Qué caso tiene?');
    }
    if (/^adjektivendung-/.test(sk)) return '¿Qué hay antes del adjetivo: der/die/das, ein/kein o nada? ¿Y qué caso y género?';
    if (sk === 'genitiv-noun') { var n1 = nombreBase(item); return n1 && noEsRespuesta(item, n1) ? '¿De qué género es «' + n1 + '»? Decide si el sustantivo cambia en Genitiv.' : '¿De qué género es el sustantivo? Decide si cambia en Genitiv.'; }
    if (sk === 'genitiv-article') { var n2 = nombreBase(item); return n2 && noEsRespuesta(item, n2) ? '¿De qué género es «' + n2 + '»? Decide qué artículo va en Genitiv.' : null; }
    if (sk === 'genitiv-prep') { var q = /\(([^\s:)]+):/.exec(item.prompt || ''); return q ? '¿Qué caso pide «' + q[1] + '»? Mira también el género del sustantivo.' : null; }
    if (sk === 'n-deklination') {
      var n3 = nombreBase(item);
      return n3 && noEsRespuesta(item, n3) ? '¿Es «' + n3 + '» el sujeto? Si no, ¿qué terminación lleva un masculino débil?' : '¿Es el sujeto? Si no, ¿qué terminación lleva un masculino débil?';
    }
    if (sk === 'dativ-plural') {
      var n4 = nombreBase(item);
      return n4 && noEsRespuesta(item, n4) ? '¿Cómo termina ya «' + n4 + '»? ¿Hay que añadir algo?' : '¿Cómo termina ya el plural? ¿Hay que añadir algo?';
    }
    if (/^kasus-/.test(sk)) {
      var tipo = tag[2], par = parPrompt(item), a = String(item.answer || '');
      if (tag[1] === 'mixed') {
        if (tipo === 'two_way_preposition') return '¿Qué preposición y qué artículo se juntan en una sola palabra?';
        var n5 = nombreBase(item);
        if (n5) return noEsRespuesta(item, n5) ? '¿Cambia «' + n5 + '» aquí? Mira qué papel tiene en la frase.' : '¿Cambia este sustantivo aquí? Mira qué papel tiene en la frase.';
        if (/^so \/ wie$/.test(a)) return '¿Qué dos palabras unen una comparación de igualdad?';
        if (/superlativ/.test(par)) return '¿Hay un sustantivo después del hueco? Decide cómo se forma el superlativo.';
        if (/\bals\b/.test(item.prompt || '')) return '¿Hay un «als» después? Entonces el adjetivo se compara.';
        return '¿La palabra va sola, después del verbo? ¿Se declina aquí?';
      }
      var pp = prepAntesDeclinacion(item.prompt);
      if (pp && tag[1] !== 'genitive' && (tipo === 'article' || tipo === 'possessive_article' || tipo === 'adjective')) return P_2.test(pp) ? '¿«' + pp + '» dice dónde está algo o hacia dónde va?' : '¿Qué caso pide «' + pp + '»? Cada preposición pide siempre el mismo.';
      if (tag[1] === 'genitive') { var pg = /^(Wegen|Trotz|Während|Statt|Außerhalb|Innerhalb)\b/.exec(item.prompt || ''); if (pg) return '¿Qué caso pide «' + pg[1].toLowerCase() + '»?'; var pv = /beschuldigt|bewusst/.exec(item.prompt || ''); if (pv) return '¿Qué caso pide «' + pv[0] + '»?'; }
      if (tag[1] === 'nominative' && /^(Completa: )?Das ist\b/.test(item.prompt || '')) return '¿Qué verbo hay? Tras «sein», ¿qué caso va?';
      if (/^(für|durch|gegen|ohne|um|entlang|wider|mit|bei|von|aus|zu|nach|seit|laut)$/i.test(a)) return '¿Qué preposición va aquí? Cada una pide siempre el mismo caso.';
      if (/^(\w+) \+ (\w+)$/.test(par)) return '¿Qué preposición y qué artículo se juntan en una sola palabra?';
      switch (tipo) {
        case 'article': case 'possessive_article':
          return tag[1] === 'genitive' ? '¿Una cosa «de» otra, o de quién es? Mira el sustantivo que sigue.' : '¿Qué papel tiene el sustantivo: sujeto, objeto directo o a quién se dirige?';
        case 'personal_pronoun': return '¿El pronombre es sujeto, objeto directo o a quién va dirigido? Mira el verbo.';
        case 'possessive_pronoun': return '¿Qué cosa reemplaza el posesivo? ¿De qué género es y qué papel tiene?';
        case 'adjective': return '¿Qué palabra va antes del hueco? ¿Qué caso pide el sustantivo?';
        case 'predicate_noun': return '¿El sustantivo describe al sujeto o recibe la acción? Mira el verbo.';
        case 'dative_plural': { var n6 = nombreBase(item); return n6 && noEsRespuesta(item, n6) ? '¿Cómo termina ya «' + n6 + '»? Tras «den», el plural necesita una marca.' : null; }
        case 'two_way_preposition': return '¿El verbo dice dónde está algo o hacia dónde va?';
      }
    }
    return null;
  }
  var DECL = /^(decl-articulo|decl-adjetivo|adjektivendung-(weak|mixed|strong)|kasus-.+|genitiv-(noun|article|prep)|n-deklination|dativ-plural)$/;
  function reglaDecl(item) {
    if (!DECL.test(item.skill) || !item.explanation) return null;
    // La preposición de dos casos no decide: lo dice el verbo.
    return item.explanation.replace(/^Con «\w+» dices (dónde está o pasa algo \(¿wo\?\)|hacia dónde va algo \(¿wohin\?\))/, function (_, x) { return 'Si el verbo dice ' + x; });
  }

  /* Verbos y pasado (paso 5 del plan de pistas). Los ítems de «verben» sólo traen lema, persona (en el enunciado) y respuesta:
     el nivel 1 pregunta qué decide (vocal, terminación, prefijo, auxiliar…) sin decir la forma; el nivel 2 aplica la regla a esa forma. */
  var PERSONA_V = { 'ich': 'ich', 'du': 'du', 'er / sie / es': 'er', 'wir': 'wir', 'ihr': 'ihr', 'sie / Sie': 'sie' };
  var TERM_V = { ich: '-e', du: '-st', er: '-t', wir: '-en', ihr: '-t', sie: '-en' };
  var IRREG_V = /^(sein|haben|werden|wissen|dürfen|können|mögen|möchten|müssen|sollen|wollen)$/;
  var MIXTO_V = /(denken|kennen|nennen|rennen|bringen|wissen|senden|wenden)$/;
  var MODAL_V = /^(dürfen|können|mögen|müssen|sollen|wollen)$/;
  var SEIN_FIJO = /^(sein|bleiben|werden|passieren|geschehen)$/;
  function personaV(item) { var t = String(item.prompt || '').split(' · ')[2]; return t ? (PERSONA_V[t] || '') : ''; }
  function nucleo(item) {          // «abfahren» + «fahre ab» → «fahren»; «sich verspäten» → «verspäten»
    var l = String(item.lemma || '').replace(/^sich /, ''), a = String(item.answer || '').split(' ');
    if (a.length > 1) { var pt = a[a.length - 1]; if (l.indexOf(pt) === 0) return l.slice(pt.length); }
    return l;
  }
  function raiz(v) { return v.replace(/e?n$/, ''); }
  function primeraForma(item) { return String(item.answer || '').split(' ')[0]; }
  function corto(q, alt) { return q.length <= 90 ? q : alt; }
  function viejaPista(item) { return String(item.hint || '').replace(/^Pista:\s*/, '').trim(); }
  function sinPunto(t) { return String(t).replace(/[.\s]+$/, ''); }
  // ¿El lema ya empieza con ge- (gewinnen, gefallen, gehören…)? Entonces el participio no añade otro ge-.
  function yaConGe(l, a) { return /^ge/.test(l) && /^ge/.test(a) && a.charAt(2) !== 'g'; }
  function cambiaVocal(item, p) { var v = nucleo(item); return (p === 'du' || p === 'er') && !IRREG_V.test(v) && primeraForma(item).toLowerCase().indexOf(raiz(v).toLowerCase()) !== 0; }
  function preguntaVerbo(item) {
    var sk = item.skill, l = item.lemma, p = personaV(item), v = nucleo(item), st = raiz(v), a = String(item.answer || '');
    switch (sk) {
      case 'praesens':
        if (!l || !p) return null;
        if (IRREG_V.test(v) && (p === 'wir' || p === 'sie') && a.toLowerCase() === l.toLowerCase()) return '¿Qué terminación lleva «' + p + '»? ¿Coincide con el infinitivo?';
        if (IRREG_V.test(v)) return '¿«' + l + '» es muy irregular? Piensa cómo es con «' + p + '».';
        if (cambiaVocal(item, p)) return '¿«' + l + '» cambia la vocal con «' + p + '»? Mira también la terminación.';
        if ((p === 'du' || p === 'er') && /[dt]$/.test(st)) return '¿«' + l + '» termina en -t o -d? Eso cambia la terminación de «' + p + '».';
        if (p === 'du' && /[sßzx]$/.test(st)) return '¿«' + l + '» ya termina en -s, -ß, -z o -x? Mira la terminación de «du».';
        if (p === 'du' || p === 'er') return '¿«' + l + '» cambia la vocal con «' + p + '»? Mira también la terminación.';
        return '¿Qué terminación lleva «' + p + '» en presente?';
      case 'praeteritum':
        if (!l || !p) return null;
        return corto('¿«' + l + '» es regular (-te), fuerte o cambia la vocal pero lleva -te? ¿Y con «' + p + '»?', '¿«' + l + '» es regular, fuerte o mixto en Präteritum?');
      case 'partizip-ii': {
        if (!l) return null;
        if (yaConGe(l, a)) return '¿Empieza «' + l + '» ya con «ge-»? Entonces, ¿se añade otro?';
        if (/ieren$/.test(l) && /iert$/.test(a)) return '¿Cómo termina «' + l + '»? ¿Lleva «ge-» ese tipo de verbo?';
        if (!/^ge/.test(a) && !sepGe(l, a)) return corto('¿Lleva «ge-» «' + l + '»? Fíjate en su prefijo (be-, er-, ver-…) o en si acaba en -ieren.', '¿Lleva «ge-» este verbo? Mira su prefijo.');
        if (!/^ge/.test(a)) return '¿Tiene «' + l + '» un prefijo que se separa? Entonces, ¿dónde va «ge-»?';
        return corto('¿«' + l + '» es regular (-t), fuerte (-en) o con otra vocal y -t? ¿Y «ge-»?', '¿«' + l + '» es regular, fuerte o mixto?');
      }
      case 'hilfsverb':
        if (!l) return null;
        if (item.hint) return '¿Algo cambia en ti (lugar o estado) o haces una actividad?';
        return corto('¿En «' + l + '» algo cambia en ti (llegas, te duermes…) o haces una actividad?', '¿En «' + l + '» algo cambia en ti o haces una actividad?');
      case 'konjunktiv2':
        if (!l || !p) return null;
        return corto('¿«' + l + '» tiene forma propia en Konjunktiv II? Si no, ¿qué auxiliar va con «' + p + '»?', '¿«' + l + '» tiene forma propia en Konjunktiv II?');
      case 'plusquamperfekt': return l ? corto('¿«' + l + '» va con haben o con sein? Ese auxiliar va en Präteritum + participio.', '¿«' + l + '» va con haben o con sein en Perfekt?') : null;
      case 'futur': return p ? '¿Cómo es el auxiliar del futuro con «' + p + '»? El verbo queda en infinitivo.' : null;
      case 'passiv': return l && p ? '¿Cómo es el auxiliar del Passiv con «' + p + '»? Después va el participio.' : null;
      case 'passiv-praeteritum': return p ? '¿Cómo es el auxiliar del Passiv en pasado con «' + p + '»? Luego, el participio.' : null;
      case 'imperativ': {
        var pi = String(item.prompt || '').split(' · ')[2];
        if (!l || !pi) return null;
        if (pi === 'du') return '¿Cambia la vocal de «' + l + '» en el imperativo de «du»? ¿Lleva terminación?';
        if (pi === 'ihr') return '¿Con qué forma del presente coincide el imperativo de «ihr»?';
        return '¿Qué va primero con «Sie»: el verbo o el pronombre?';
      }
    }
    return null;
  }
  // Participio con prefijo separable: «aufräumen → aufgeräumt» (ge- en medio). «vergessen» (ver- no se separa) no cuenta.
  function sepGe(l, a) { return !/^(be|emp|ent|er|ge|miss|ver|zer)/.test(l) && /^(?!ge)[a-zäöüß]+ge[a-zäöüß]+/.test(a); }
  function reglaVerbo(item) {
    var sk = item.skill, l = item.lemma, p = personaV(item), v = nucleo(item), st = raiz(v), a = String(item.answer || ''), f = primeraForma(item), A = '«' + a + '»';
    switch (sk) {
      case 'praesens':
        if (!l || !p) return null;
        if (IRREG_V.test(v) && (p === 'wir' || p === 'sie') && a.toLowerCase() === l.toLowerCase()) return 'Con «' + p + '» coincide con el infinitivo: ' + A + '.';
        if (IRREG_V.test(v)) return '«' + l + '» es irregular y se aprende de memoria: con «' + p + '», ' + A + '.';
        if (cambiaVocal(item, p)) return '«' + l + '» cambia la vocal con du y er: ' + A + '.';
        if ((p === 'du' || p === 'er') && /[dt]$/.test(st)) return '«' + l + '» acaba en -t/-d: con «' + p + '» se añade una -e para poder pronunciarlo: ' + A + '.';
        if (p === 'du' && /[sßzx]$/.test(st)) return '«' + l + '» ya acaba en sonido s (-s, -ß, -z, -x): con «du» sólo se añade -t: ' + A + '.';
        if (p === 'ihr' && /[dt]$/.test(st)) return '«' + l + '» acaba en -t/-d: con «ihr» se añade -et: ' + A + '.';
        return 'Con «' + p + '» el presente lleva ' + TERM_V[p] + ' (la vocal no cambia): ' + A + '.';
      case 'praeteritum': {
        if (!l || !p) return null; var fl = f.toLowerCase();
        if (MIXTO_V.test(l) || MODAL_V.test(v)) return '«' + l + '» es mixto: cambia la vocal pero lleva -te: ' + A + '.';
        if (v === 'haben') return '«haben» es regular, pero pierde la -b-: ' + A + '.';
        if (fl.indexOf(st.toLowerCase() + 'te') === 0 || fl.indexOf(st.toLowerCase() + 'ete') === 0) {
          var PT = { ich: '-te', du: '-test', er: '-te', sie: '-ten', wir: '-ten', ihr: '-tet' }, et = fl.indexOf(st.toLowerCase() + 'ete') === 0, te = PT[SJ(p)];
          return te ? 'Verbo regular: raíz + ' + (et ? '-e + ' : '') + te + ' (con «' + p + '»): ' + A + '.' : 'Verbo regular: raíz + -te + la terminación de «' + p + '»: ' + A + '.';
        }
        return '«' + l + '» es fuerte: cambia la vocal de la raíz y no lleva -te: ' + A + '.';
      }
      case 'partizip-ii': {
        if (!l) return null;
        if (yaConGe(l, a)) return '«' + l + '» ya empieza con «ge-»: no se añade otro: ' + A + '.';
        if (/ieren$/.test(l) && /iert$/.test(a)) return 'Los verbos en -ieren no llevan «ge-»: ' + A + '.';
        if (!/^ge/.test(a) && !sepGe(l, a)) return 'Con prefijo inseparable (be-, er-, ver-…) no se añade «ge-»: ' + A + '.';
        if (!/^ge/.test(a)) return 'Con prefijo separable, «ge-» va entre el prefijo y el verbo: ' + A + '.';
        if (MIXTO_V.test(l) || MODAL_V.test(l)) return '«' + l + '» es mixto: cambia la vocal y termina en -t: ' + A + '.';
        if (/t$/.test(a) && a.toLowerCase().indexOf('ge' + raiz(l.replace(/^sich /, '')).toLowerCase()) === 0) return '«' + l + '» es regular: ge- + raíz + -t: ' + A + '.';
        if (/t$/.test(a)) return '«' + l + '» es mixto: cambia la vocal y termina en -t: ' + A + '.';
        return '«' + l + '» es fuerte: ge- + raíz (a menudo con otra vocal) + -en: ' + A + '.';
      }
      case 'hilfsverb':
        if (!l) return null;
        if (item.hint) return item.hint.length <= 160 ? item.hint : item.hint.replace(/ Valen las dos\.$/, '').slice(0, 160);
        var trio = item.meta && item.meta.participio ? ' Apréndelo en bloque: ' + l + ' – ' + (a === 'sein' ? 'ist ' : 'hat ') + item.meta.participio + '.' : '';
        if (a === 'sein') return SEIN_FIJO.test(l) ? '«' + l + '» es una excepción que se aprende: va con «sein».' + trio : '«' + l + '»: algo cambia en ti (lugar o estado) → «sein». El español usaría «haber».' + trio;
        return '«' + l + '»: haces una actividad (o lleva objeto, o es reflexivo): «haben».' + trio;
      case 'konjunktiv2':
        if (!l || !p) return null;
        return /^würd/.test(a) ? '«würde» + infinitivo; con «' + p + '» queda «' + a.split(' ')[0] + '»: ' + A + '.' : '«' + l + '» tiene forma propia en Konjunktiv II: ' + A + '.';
      case 'plusquamperfekt': return l ? 'Auxiliar en Präteritum (hatte/war) + participio: ' + A + '.' : null;
      case 'futur': return p ? '«werden» (conjugado) + infinitivo al final: ' + A + '.' : null;
      case 'passiv': return p ? '«werden» (conjugado) + participio II: ' + A + '.' : null;
      case 'passiv-praeteritum': return p ? 'Präteritum de «werden» (wurde…) + participio II: ' + A + '.' : null;
      case 'imperativ': {
        var pi = String(item.prompt || '').split(' · ')[2], b = f.replace(/^[A-ZÄÖÜ]/, function (c) { return c.toLowerCase(); }), nuc = nucleo({ lemma: l, answer: a.toLowerCase(), skill: 'praesens' });
        if (pi === 'du') {
          if (/^(sein|werden)$/.test(l)) return '«' + l + '» es irregular en el imperativo: ' + A + '.';
          return !IRREG_V.test(nuc) && b.indexOf(raiz(nuc).toLowerCase()) !== 0 ? 'Con «du» va la raíz sin «du» ni -st; la e que cambia a i/ie en presente cambia también aquí: ' + A + '.' : 'Con «du» va la raíz del verbo, sin «du» ni -st: ' + A + '.';
        }
        if (pi === 'ihr') return 'Con «ihr» el imperativo es la forma del presente, sin «ihr»: ' + A + '.';
        if (pi === 'sie / Sie') return l === 'sein' ? '«sein» es irregular: ' + A + '.' : a.split(' ').length > 2 ? 'Con «Sie» va el infinitivo y después «Sie»; el prefijo separable va al final: ' + A + '.' : 'Con «Sie» va el infinitivo y después «Sie»: ' + A + '.';
      }
    }
    return null;
  }
  // Pasado: ítems con `meta` (conjugar, pieza, auxiliar, participio, siete, gerundio, molde).
  function recorta(t, max) {
    if (t.length <= max) return t;
    var partes = t.split(/(?<=[.!?])\s+/), r = '';
    for (var i = 0; i < partes.length; i++) { if ((r ? r + ' ' : '') .length + partes[i].length > max) break; r = (r ? r + ' ' : '') + partes[i]; }
    return r || t.slice(0, max);
  }
  function SJ(x) { return x === 'er/sie/es' ? 'er' : x === 'sie (plural)' ? 'sie' : x; }
  function preguntaPasado(item, m) {
    if (!m) return null; var sk = item.skill, vp = viejaPista(item), lema = m.lema;
    if (sk === 'pasado-molde') return m.marco === 'pasado-habe' || m.marco === 'pasado-bin' ? '¿Qué va en 2.ª posición y qué se queda para el final?' : (m.pregunta || null);
    if (sk === 'pasado-gerundio') return '¿Qué tiempo del verbo expresa «ahora mismo» en alemán?';
    if (!vp || !lema) return null;
    var vq = sinPunto(vp);
    if (sk === 'pasado-conjugar-presente') return corto(vq + '. ' + (SJ(m.sujeto) === 'du' || SJ(m.sujeto) === 'er' ? '¿Cambia la vocal con «' + SJ(m.sujeto) + '»?' : '¿Qué terminación lleva «' + SJ(m.sujeto) + '»?'), vq + '. ¿Y la terminación?');
    if (sk === 'pasado-conjugar-perfekt' || sk === 'pasado-auxiliar' || sk === 'pasado-pieza') return corto(vq + '. ¿Algo cambia en ti (lugar o estado) o haces una actividad?', vq + '. ¿Haben o sein?');
    if (sk === 'pasado-participio') return corto(vq + '. ' + (yaConGe(lema, item.answer) ? '¿Se añade otro «ge-»?' : m.forma === 'separable' ? '¿Dónde va «ge-» en «' + lema + '»?' : m.forma === 'inseparable' ? '¿Lleva «ge-» un verbo con este prefijo?' : '¿Regular, fuerte o con cambio de vocal y -t?'), vq + '. ¿Y «ge-»?');
    if (sk === 'pasado-conjugar-preteritum' || sk === 'pasado-siete') return corto(vq + '. ¿Qué terminación lleva «' + SJ(m.sujeto) + '» en Präteritum?', vq + '. ¿Y la terminación?');
    return null;
  }
  function reglaPasado(item) {
    if (!/^pasado-/.test(item.skill) || !item.explanation) return null;
    var m = item.meta || {}, pal = String(item.answer || '').split(' ').pop(), lema = m.lema, A = '«' + item.answer + '»';
    if (item.skill === 'pasado-molde' && m.marco) {
      var au = /\b(habe|bin)\b/.exec(item.prompt || '');
      if (m.marco === 'pasado-sep') return 'Prefijo separable: «ge-» va entre el prefijo y la raíz: «' + pal + '».';
      if (m.marco === 'pasado-insep') return 'Prefijo inseparable (be-, ver-, er-, -ieren…): sin «ge-»: «' + pal + '».';
      if (au) return au[1].charAt(0).toUpperCase() + au[1].slice(1) + ' va en 2.ª posición y el participio, al final: ' + au[1] + ' … ' + pal + '.';
    }
    if ((item.skill === 'pasado-participio' || item.skill === 'pasado-pieza' || item.skill === 'pasado-conjugar-perfekt') && lema && yaConGe(lema, pal)) return '«' + lema + '» ya empieza con «ge-»: no se añade otro. El participio es «' + pal + '».';
    if (item.skill === 'pasado-conjugar-presente') {
      if (!lema || !SJ(m.sujeto)) return null;
      if (IRREG_V.test(lema)) return '«' + lema + '» es irregular: con «' + SJ(m.sujeto) + '», ' + A + '.';
      return recorta(m.cambio ? 'Con «' + SJ(m.sujeto) + '» el presente lleva ' + TERM_V[SJ(m.sujeto)] + ': ' + A + '. La vocal cambia con du y er: ' + m.cambio + '.' : 'Con «' + SJ(m.sujeto) + '» el presente lleva ' + TERM_V[SJ(m.sujeto)] + ': ' + A + '.', 160);
    }
    if (item.skill === 'pasado-conjugar-perfekt' && m.aux_correcto && SJ(m.sujeto)) {
      var ptc = pal;
      return 'Con «' + SJ(m.sujeto) + '»: «' + m.aux_correcto + '» + participio «' + ptc + '» (' + (m.aux === 'sein' ? 'sein: algo cambia en ti' : 'haben: una actividad') + ').';
    }
    if ((item.skill === 'pasado-conjugar-preteritum' || item.skill === 'pasado-siete') && SJ(m.sujeto)) {
      var resto = item.explanation.replace(/^«[^»]+» = [^.]+\.\s*/, '').replace(/^«[^»]+» = [^—]+— [^.]+\.\s*/, '');
      return recorta('Con «' + SJ(m.sujeto) + '» se dice ' + A.replace(/«[^ ]+ /, '«') + '. ' + resto, 160);
    }
    if (item.skill === 'pasado-participio') { var rp = item.explanation.replace(/^«[^»]+» = [^.]+\.\s*/, '').replace(/^(«[^»]+»): [^;]*;\s*/, '$1: '); if (rp) return recorta(rp, 160); }
    var regla = /^(pasado-pieza|pasado-auxiliar|pasado-participio|pasado-siete|pasado-gerundio)$/.test(item.skill) ? item.explanation.replace(/^«[^»]+» = [^.]+\.\s*/, '') : '';
    return recorta(regla || item.explanation, 160);
  }

  /* Artículos (paso 6 del plan de pistas): género, plural e indefinido. Sólo se afirma una regla si coincide con la respuesta del ítem. */
  var GEN_REGLAS = [   // [terminación, artículo, nota]
    ['ung', 'die'], ['heit', 'die'], ['keit', 'die'], ['schaft', 'die'], ['ion', 'die'], ['tät', 'die'], ['ie', 'die'], ['ik', 'die'], ['ur', 'die'], ['in', 'die'], ['anz', 'die'], ['enz', 'die'], ['ei', 'die'],
    ['ling', 'der'], ['ismus', 'der'], ['ment', 'das'], ['ant', 'der'], ['ent', 'der'], ['ist', 'der'], ['or', 'der'], ['us', 'der'],
    ['chen', 'das'], ['lein', 'das'], ['um', 'das'], ['e', 'die']
  ];
  var DER_FIJO = /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)$/;
  var DEBIL = ['e', 'ie', 'ur', 'in', 'ei', 'or', 'us', 'ent', 'ant', 'um', 'ik'];   // terminaciones con excepciones frecuentes: se dicen como «lo más común», no como regla
  function reglaGenero(lema, art) {   // → { fin, art } sólo si la regla existe Y coincide con el artículo del ítem
    if (DER_FIJO.test(lema)) return art === 'der' ? { fin: 'día de la semana o mes', art: 'der', fijo: true } : null;
    var l = lema.toLowerCase();
    for (var i = 0; i < GEN_REGLAS.length; i++) { var r = GEN_REGLAS[i]; if (l.length > r[0].length + 2 && l.slice(-r[0].length) === r[0]) return r[1] === art ? { fin: '-' + r[0], art: art, debil: DEBIL.indexOf(r[0]) >= 0 } : null; }
    return null;
  }
  function umlautFuera(t) { return t.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U'); }
  function preguntaArticulo(item) {
    var l = item.lemma, sk = item.skill; if (!l) return null;
    if (sk === 'genero') {
      var vp = String(item.hint || '').replace(/^Pista:\s*/, '').replace(/[«»]/g, '').trim(), g = vp ? '«' + vp + '». ' : '', q = '¿Cómo termina «' + l + '»? ¿Esa terminación da el género o hay que memorizarlo?';
      if ((g + q).length <= 90) return g + q; return q.length <= 90 ? q : '¿Cómo termina la palabra? ¿Esa terminación da el género o se memoriza?';
    }
    if (sk === 'plural') { var ar = /^(der|die|das) /.exec(item.prompt || ''); return ar ? corto('«' + ar[1] + ' ' + l + '»: ¿su plural añade -n, -e, -er, -s o no cambia? ¿Lleva Umlaut?', '«' + ar[1] + ' ' + l + '»: ¿cómo se forma su plural?') : null; }
    if (sk === 'indefinido') { var m = /^(der|die|das) (\S+)/.exec(item.hint || ''); return m ? corto('«' + m[2] + '»: ¿masculino, femenino o neutro? Sólo el femenino cambia.', '¿Masculino, femenino o neutro? Sólo el femenino cambia.') : null; }   // no se muestra el «der/die/das»: eso ya sería la respuesta
    return null;
  }
  function reglaArticulo(item) {
    var l = item.lemma, sk = item.skill, a = String(item.answer || ''); if (!l) return null;
    if (sk === 'genero') {
      if (item.explanation && item.explanation.length <= 160) return item.explanation;
      var r = reglaGenero(l, a);
      if (!r) return 'No hay una terminación que lo diga: «' + l + '» se aprende con su artículo: ' + a + ' ' + l + '.';
      if (r.fijo) return 'Los días de la semana y los meses son «der»: der ' + l + '.';
      if (r.debil) return 'Con -' + r.fin.slice(1) + ' lo más común es «' + a + '», pero hay excepciones: ' + a + ' ' + l + '.';
      return 'Terminación ' + r.fin + ' → ' + a + ': ' + a + ' ' + l + '.';
    }
    if (sk === 'plural') {
      var ar = /^(der|die|das) /.exec(item.prompt || ''), A = '«' + l + '» → «' + a + '»', b = umlautFuera(a), lu = umlautFuera(l);
      if (a === l) return A + ': en -er, -el, -en el plural no añade nada (algunas sólo ponen Umlaut: Bruder → Brüder).';
      if (/in$/.test(l) && a === l + 'nen') return A + ': las palabras en -in duplican la n (-innen).';
      if (a === l + 's') return A + ': -s, típico de palabras extranjeras o acabadas en vocal (Auto → Autos).';
      if (a === l + 'n' || a === l + 'en') return A + ': ' + (ar && ar[1] === 'die' ? 'las femeninas suelen hacer el plural con -n o -en, pero no todas (Stadt → Städte).' : 'los masculinos débiles (Name, Kunde) añaden -n o -en.');
      if (/(um|a|o)$/.test(l) && b === lu.replace(/(um|a|o)$/, '') + 'en') return A + ': en palabras de origen latino o griego (-um, -a, -o) el final cambia a -en.';
      if (a === l + 'se') return A + ': la -s final se duplica y se añade -e (Bus → Busse).';
      if (a === l + 'e') return A + ': se añade -e.';
      if (b === lu + 'e' || b === lu + 'er') return A + ': cambia la vocal (a, o, u → ä, ö, ü) y se añade ' + (b === lu + 'e' ? '-e' : '-er') + '.';
      if (a === l + 'er') return A + ': se añade -er.';
      if (b === lu) return A + ': sólo cambia la vocal (a, o, u → ä, ö, ü).';
      return A + '.';
    }
    if (sk === 'indefinido') {
      var m = /^(der|die|das) (\S+)/.exec(item.hint || ''); if (!m) return null;
      return '«' + m[1] + ' ' + m[2] + '» es ' + (m[1] === 'der' ? 'masculino' : m[1] === 'die' ? 'femenino' : 'neutro') + ': el indefinido es «' + a + '» (' + a + ' ' + m[2] + ').';
    }
    return null;
  }

  /* Ampliación (PLAN-AMPLIACION, paso 4): habilidades que aún no tenían pistas. Nivel 1 = la pregunta que decide; nivel 2 = la regla aplicada. */
  var SATZ_N1 = {
    'aussagesatz': '¿Qué pieza abre la frase? ¿Qué verbo conjugado va justo después, en 2.ª posición?',
    'w-frage': '¿Qué palabra pregunta? ¿Qué va justo después: el verbo o el sujeto?',
    'ja-nein-frage': '¿Se contesta con sí o no? ¿Qué va entonces en 1.ª posición?',
    'tekamolo': '¿Qué piezas hay: cuándo, por qué, cómo y dónde? ¿En qué orden van?',
    'perfekt': '¿Qué auxiliar va en 2.ª posición? ¿Qué forma del verbo queda al final?',
    'modal': '¿Qué modal va en 2.ª posición? ¿Dónde queda el otro verbo?',
    'trennbar': '¿El verbo es separable? ¿Dónde queda su prefijo?',
    'zuinf': '¿Qué verbo va con «zu»? ¿Dónde va el infinitivo?',
    'indfrage': '¿Es «ob» o una palabra W? ¿Dónde queda el verbo conjugado?',
    'relativ': '¿A quién se refiere el relativo? ¿Dónde va el verbo de esa subordinada?',
    'passiv': '¿Qué auxiliar va en 2.ª posición? ¿Qué forma del verbo queda al final?',
    'konj2': '¿Qué forma lleva la condición? ¿Y la consecuencia: würde + infinitivo?',
    'objekte': '¿Hay un pronombre? ¿Qué va primero: la persona o la cosa?',
    'vergleich': '¿Se compara con «als» o se dice el más…? ¿Cómo cambia el adjetivo?',
    'umformen': '¿Qué pieza pasa al primer lugar? ¿Qué va justo después?'
  };
  var SATZ_N2 = {
    'aussagesatz': 'En una oración enunciativa el verbo conjugado va en 2.ª posición (la 2.ª pieza, no siempre la 2.ª palabra).',
    'tekamolo': 'Orden neutro: Wann (cuándo) → Warum (por qué) → Wie (cómo) → Wo/Wohin (dónde).',
    'umformen': 'Si abre otra pieza, el verbo sigue en 2.ª posición y el sujeto pasa detrás.',
    'konj2': 'Condición con «wenn» + forma propia (hätte, wäre); consecuencia con «würde» + infinitivo.',
    'objekte': 'Con dos sustantivos va primero el Dativ; con un pronombre, el pronombre va antes.',
    'vergleich': 'Comparativo: adjetivo + -er + «als». Superlativo: «am» + adjetivo + -sten.'
  };
  function primeraPal(f) { return String(f || '').split(/\s+/)[0].replace(/[,.?!]$/, ''); }
  function umlautQuita(t) { return t.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u'); }
  function preguntaMas(item) {
    var m = item.module, sk = item.skill, a = String(item.answer || '');
    if (m === 'satzbau') return SATZ_N1[sk] || null;
    if (m === 'deklination') {
      if (sk === 'komparativ') return '¿Qué adjetivo se compara? ¿Añade -er, cambia la vocal o tiene forma propia?';
      if (sk === 'superlativ') return '¿Qué adjetivo? ¿Lleva -sten o -esten, cambia la vocal o tiene forma propia?';
      if (sk === 'relativpronomen') return '¿A qué palabra se refiere el relativo? ¿Qué función cumple en su frase?';
      if (sk === 'transform') { var t = /^([^→]+)→\s*([^·:]+)/.exec(item.prompt || ''); return t ? '¿Qué cambia al pasar de «' + t[1].trim() + '» a «' + t[2].trim() + '»?' : '¿Qué cambia: el artículo, el adjetivo o el sustantivo?'; }
      if (sk === 'indefinitpronomen') return '¿Habla de una persona concreta o de la gente en general?';
      if (sk === 'personalpronomen') return '¿Qué verbo hay y qué caso pide la persona?';
    }
    if (m === 'konnektoren') {
      if (sk === 'partikel') return '¿Qué matiz da esta palabrita: suaviza, pide acuerdo o muestra sorpresa?';
      if (sk === 'adverb-gradpartikel') return '¿Qué hace la palabra: pide con cortesía, limita o marca el tiempo?';
    }
    if (m === 'praepositionen' && sk === 'wechsel-pair') return '¿Hay movimiento hacia el lugar o sólo se está en él? Eso decide el caso.';
    return null;
  }
  function reglaMas(item) {
    var m = item.module, sk = item.skill, a = String(item.answer || ''), e = item.explanation || '';
    if (m === 'satzbau') {
      if (sk === 'w-frage') return 'La palabra W abre la frase («' + primeraPal(a) + '») y el verbo conjugado va justo detrás.';
      if (sk === 'ja-nein-frage') return 'Sin palabra W, el verbo conjugado abre la frase: «' + primeraPal(a) + '…».';
      if (SATZ_N2[sk]) return SATZ_N2[sk];
      var h = String(item.hint || '').trim(); return h && h.length <= 160 ? h.charAt(0).toUpperCase() + h.slice(1) + (/[.?!]$/.test(h) ? '' : '.') : null;
    }
    if (m === 'deklination') {
      var b = String(item.hint || '').trim();
      if (sk === 'komparativ' && b) return b + ' → ' + a + ': ' + (a === b + 'er' ? 'se añade -er' : a === b + 'r' ? 'termina en -e: sólo se añade -r' : umlautQuita(a) === b + 'er' || umlautQuita(a) === umlautQuita(b) + 'er' ? 'cambia la vocal (a, o, u → ä, ö, ü) y se añade -er' : /er$/.test(a) && umlautQuita(a).slice(0, 2) === b.slice(0, 2) ? 'se añade -er y el adjetivo se acorta' : 'forma propia: se aprende') + ' (+ als).';
      if (sk === 'superlativ' && b) return 'am ' + a + ': ' + (a === b + 'sten' ? 'se añade -sten' : a === b + 'esten' ? 'se añade -esten (la raíz termina en -t, -d, -s o -z)' : (umlautQuita(a) === b + 'ten' && /ß$/.test(b)) || a === b + 'ten' ? 'la raíz termina en -ß: se añade sólo -ten' + (a === b + 'ten' ? '' : ' y cambia la vocal (o → ö)') : umlautQuita(a) === b + 'sten' || umlautQuita(a) === b + 'esten' ? 'cambia la vocal (a, o, u → ä, ö, ü) y se añade -(e)sten' : 'forma propia: se aprende') + '.';
      if (sk === 'relativpronomen') return e && e.length <= 160 ? e : null;
      if (sk === 'transform') {
        var d = /:\s*(.+)$/.exec(item.prompt || ''); if (!d) return null;
        var ws = d[1].trim().replace(/[.?!]$/, '').split(/\s+/), wa = a.replace(/[.?!]$/, '').split(/\s+/);
        var quit = ws.filter(function (x) { return wa.indexOf(x) < 0; }), pon = wa.filter(function (x) { return ws.indexOf(x) < 0; });
        if (!quit.length && !pon.length) return null;
        return (quit.length && pon.length ? 'Se cambia «' + quit.join(' ') + '» por «' + pon.join(' ') + '»' : pon.length ? 'Se añade «' + pon.join(' ') + '»' : 'Se quita «' + quit.join(' ') + '»') + ': «' + a + '».';
      }
      if (sk === 'indefinitpronomen' || sk === 'personalpronomen') return e && e.length <= 160 ? e : null;
    }
    if (m === 'konnektoren' && (sk === 'partikel' || sk === 'adverb-gradpartikel')) return e && e.length <= 160 ? e.charAt(0).toUpperCase() + e.slice(1) : null;
    if (m === 'praepositionen' && sk === 'wechsel-pair' && item.wo && item.wohin) return '¿Wohin? → Akkusativ («' + item.wohin.answer + '»). ¿Wo? → Dativ («' + item.wo.answer + '»).';
    return null;
  }
  var CON_EXPLICACION = { 'wechsel-wo': 1, 'wechsel-wohin': 1, 'praep-wahl': 1, kontraktion: 1, 'praep-artikel': 1, 'praep-zeit': 1, 'verb-praeposition': 1, 'verb-praeposition-artikel': 1, 'konnektor-wahl': 1, 'als-wenn-ob': 1, 'aber-sondern': 1, 'adverb-konnektor': 1, doppelkonnektor: 1, 'transform-weil': 1, 'transform-deshalb': 1 };
  R.pregunta = function (item) {
    if (!item) return null;
    if (item.pista1) return item.pista1;
    var m = item.meta;
    if (item.skill === 'molde' && m && m.uso === 'donde' && (m.situacion === 'wo' || m.situacion === 'wohin')) {
      var v = verboDe(item);
      if (!v) return null;
      v = v.split(' …')[0];   // «hänge … an» → «hänge»
      return '¿«' + v + '» dice que algo está en un lugar o que se mueve a otro?';
    }
    return preguntaPrep(item, m) || preguntaOrden(item, m) || preguntaDecl(item, m) || (item.module === 'verben' ? preguntaVerbo(item) : null) || (/^pasado-/.test(item.skill) ? preguntaPasado(item, m) : null) || (item.module === 'artikel' ? preguntaArticulo(item) : null) || preguntaMas(item);
  };
  R.reglaAplicada = function (item) {
    if (!item) return null;
    if (item.pista2) return item.pista2;
    var m = item.meta;
    if (item.skill === 'molde' && m && m.uso === 'donde' && verboDe(item) && item.explanation) return item.explanation;
    if (item.skill === 'molde' && m && m.uso === 'conectores' && item.explanation) return item.explanation;
    var r = reglaPrep(item, m) || reglaOrden(item, m) || reglaDecl(item) || (item.module === 'verben' ? reglaVerbo(item) : null) || reglaPasado(item) || (item.module === 'artikel' ? reglaArticulo(item) : null) || reglaMas(item); if (r) return r;
    if (item.module === 'konnektoren' && CON_EXPLICACION[item.skill] && item.explanation && /^(konnektor-wahl|als-wenn-ob|aber-sondern|adverb-konnektor|doppelkonnektor)$/.test(item.skill)) {
      var ej = item.explanation.replace(/\.$/, '') + ': «' + fraseCompleta(item) + '».';
      return ej.length <= 160 ? ej : item.explanation;
    }
    if ((CON_EXPLICACION[item.skill] || item.pista1) && item.explanation) return item.explanation;
    return null;
  };
  // «Ver primera letra» (Wortschatz, modo Escribir). El artículo no se regala: es justo lo que se aprende. Pronunciación no aplica.
  R.primeraLetra = function (item) {
    if (!item || item.module !== 'wortschatz' || item.skill === 'pronunciacion' || item.type === 'order') return null;
    var w = String(item.answer || '').trim().replace(/^(der|die|das)\s+(?=\S)/i, '');
    return w ? Array.from(w)[0] : null;
  };
  // ¿Ya se practicó algo de este tema? (tema = lo que va antes de «:» en errorTag, p. ej. «molde»). `tags` = engine.state().tags
  R.temaVisto = function (tags, item) {
    var pre = String((item && item.errorTag) || '').split(':')[0]; if (!pre) return false;
    return Object.keys(tags || {}).some(function (k) { return k.split(':')[0] === pre && tags[k] && tags[k].n > 0; });
  };

  R.create = function (store, concepts, reglas) {
    reglas = reglas || {};
    var cmap = Object.create(null); (concepts || []).forEach(function (c) { cmap[c.id] = c; });
    var byConcept = null;
    function conceptIndex() {            // concepto → ítems del mismo módulo (perezoso: sólo si se abre un panel)
      if (byConcept) return byConcept; byConcept = Object.create(null);
      store.all.forEach(function (it) { (it.conceptIds || []).forEach(function (c) { var k = it.module + '|' + c; (byConcept[k] = byConcept[k] || []).push(it); }); });
      return byConcept;
    }
    // Algunos títulos de concepts.json son códigos internos («a1 v5»): no se muestran.
    function goodTitle(t) { return !!t && t.length >= 8 && /[a-zäöüß]{4,}/i.test(t) && !/^[a-z]\d+(\s+[a-z]?\d+)*$/i.test(t.trim()); }
    function titles(item) { return (item.conceptIds || []).map(function (id) { return cmap[id] && cmap[id].title; }).filter(goodTitle); }

    // Una línea: `explanation` del dato; si no hay (Verben/Artikel), una línea derivada de lo que sí tiene el ítem.
    function oneLine(item) {
      if (item.explanation) return item.explanation;
      if (item.type === 'minimal-pair') return 'Wo? → ' + item.wo.case + ': ' + item.wo.answer + ' · Wohin? → ' + item.wohin.case + ': ' + item.wohin.answer;
      if ((item.module === 'praepositionen' || item.module === 'konnektoren') && item.translation) return '«' + item.translation + '»';
      var t = titles(item)[0];
      if (item.module === 'verben') {
        var who = item.person ? PERSON[item.person] + ' · ' : '';
        return (t ? t + '. ' : '') + who + item.lemma + ' → ' + item.answer;
      }
      if (item.module === 'artikel') return (item.hint ? item.hint + ': ' : '') + (item.skill === 'plural' ? 'Plural: die ' : '') + item.answer + (t ? '. ' + t : '');
      return t || '';
    }

    function panel(item) {
      var out = { title: R.skillLabel(item.skill) || 'Regla', concepts: titles(item), explanation: item.explanation || '', table: null, examples: [], derived: !item.explanation };
      if (item.module === 'verben' && item.person) {
        var sib = (store.units[item.unit] || []).filter(function (x) { return x.person; });
        out.table = { caption: item.lemma + ' · ' + R.skillLabel(item.skill), rows: PERSON_ORDER.map(function (p) { var m = sib.filter(function (x) { return x.person === p; })[0]; return m ? { k: PERSON[p], v: m.answer, hit: m.id === item.id } : null; }).filter(Boolean) };
      }
      var first = (item.conceptIds || [])[0];
      if (first) {
        var same = function (x) { return x.id !== item.id && x.skill === item.skill; };
        var pool = (conceptIndex()[item.module + '|' + first] || []).filter(same);
        if (!pool.length) pool = (store.bySkillId[item.skillId] || []).filter(same);   // concepto sin otros ítems: misma habilidad
        var step = Math.max(1, Math.floor(pool.length / 4)), ex = [];
        for (var i = 0; i < pool.length && ex.length < 4; i += step) ex.push({ prompt: pool[i].prompt, answer: pool[i].answer });
        out.examples = ex;
      }
      return out;
    }
    // Cápsula de regla (ui/reglas.json, por concept id). Sin entrada → null: el hueco queda vacío, no se inventa.
    function capsule(item) { return R.pickCapsule(item, reglas); }
    return { oneLine: oneLine, panel: panel, titles: titles, capsule: capsule };
  };
  g.DGUI = g.DGUI || {}; g.DGUI.rules = R;
})(typeof globalThis !== 'undefined' ? globalThis : this);
