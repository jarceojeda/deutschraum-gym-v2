/* dgui-fmt.js — color + forma para género (der ● die ◆ das ⬢, plural ▲) y caso (N/A/D/G con letra).
 * Nunca solo color: cada insignia lleva forma o letra y la palabra escrita. El caso sólo se pinta cuando ya se conoce
 * (tras responder) para no filtrar la respuesta. El color de género de der/die/das sale del SUSTANTIVO (léxico F.LEX, armado con
 * los ejercicios de Género): sólo se pinta si el artículo coincide con el género del sustantivo que sigue («der Tisch»).
 * «an der Wand», «Die Kinder», «mit der ich…» van sin color (C-B02): nunca se deduce el género de la forma escrita. */
(function (g) {
  'use strict';
  var U = g.DGUI.util, h = U.h, F = {};
  F.GENDER = { der: { cls: 'g-der', shape: '●', label: 'masculino' }, die: { cls: 'g-die', shape: '◆', label: 'femenino' }, das: { cls: 'g-das', shape: '⬢', label: 'neutro' } };
  F.PLURAL = { cls: 'g-pl', shape: '▲', label: 'plural' };
  F.CASE = {
    nominative: { cls: 'c-nom', letter: 'N', label: 'nominativo' }, accusative: { cls: 'c-acc', letter: 'A', label: 'acusativo' },
    dative: { cls: 'c-dat', letter: 'D', label: 'dativo' }, genitive: { cls: 'c-gen', letter: 'G', label: 'genitivo' }
  };
  var CASE_FORMS = /^(den|dem|des|einen|einem|einer|eines|keinen|keinem|keiner|keines|meinen|meinem|meiner|meines|deinen|deinem|seinen|seinem|ihren|ihrem|unseren|unserem|euren|eurem|ihn|ihm|ihnen|mich|mir|dich|dir|uns|euch)$/i;
  F.caseOf = function (item) { var m = /^(?:case|adjective:[a-z]+):(nominative|accusative|dative|genitive)/.exec(item && item.errorTag || ''); return m ? m[1] : null; };
  F.genderBadge = function (word, showText) {
    var gdr = F.GENDER[String(word).toLowerCase()]; if (!gdr) return null;
    return h('span.art.' + gdr.cls, { title: gdr.label }, h('span.shape', { 'aria-hidden': 'true' }, gdr.shape), showText === false ? null : h('span.word', word));
  };
  F.genderClass = function (word) { var x = F.GENDER[String(word).toLowerCase()]; return x ? x.cls : ''; };
  F.pluralBadge = function (text) { return h('span.art.' + F.PLURAL.cls, h('span.shape', { 'aria-hidden': 'true' }, F.PLURAL.shape), h('span.word', text || 'Plural')); };
  F.caseBadge = function (caseKey, withLabel) {
    var c = F.CASE[caseKey]; if (!c) return null;
    return h('span.cbadge.' + c.cls, h('span.cl', { 'aria-hidden': 'true' }, c.letter), withLabel === false ? null : h('span.ct', c.label));
  };
  // Texto → nodos: der/die/das con insignia de género; con {case}, formas marcadas (den, dem, einen…) con color de caso.
  // Idioma del texto de un ejercicio (para lang="de"/"es": el lector de pantalla usa la voz correcta). Sólo para lo que es CLARAMENTE de un idioma.
  // part: 'prompt' | 'options'. Devuelve 'de', 'es' o null (mixto / desconocido: se hereda el lang de la página).
  F.langOf = function (item, part) {
    if (!item) return null; var sk = item.skill, p = String(item.prompt || '');
    if (item.module === 'wortschatz') {
      if (sk === 'es-de') return part === 'options' ? 'de' : 'es';
      if (sk === 'de-es') return part === 'options' ? 'es' : 'de';
      if (sk === 'produccion' || sk === 'pronunciacion') return part === 'options' ? (sk === 'pronunciacion' ? 'es' : null) : 'es';
      if (sk === 'contexto') return part === 'options' ? 'de' : 'de';
    }
    if (sk === 'trampa') return part === 'options' ? 'de' : 'es';
    if (part === 'prompt' && (/^[¿¡]/.test(p) || /^(Ordena|Completa|Elige|Transforma|Convierte|Escribe)\b/i.test(p) || item.type === 'order' || item.type === 'transform')) return null;
    if (item.module === 'verben' || item.module === 'artikel' || item.module === 'deklination' || item.module === 'praepositionen' || item.module === 'konnektoren' || item.module === 'satzbau') return 'de';
    return null;
  };
  F.LEX = Object.create(null);
  F.setLexicon = function (map) { F.LEX = Object.create(null); Object.keys(map || {}).forEach(function (k) { F.LEX[k] = map[k]; }); };
  // ¿El artículo der/die/das es el del género del sustantivo? (sustantivo desconocido o plural: no se sabe → false)
  F.fits = function (art, noun) { return !!noun && F.LEX[noun] === String(art).toLowerCase(); };
  var WORD = /^([^\wäöüÄÖÜß]*)([\wäöüÄÖÜß]+)([^\wäöüÄÖÜß]*)$/;
  // Sustantivo que acompaña al artículo en la posición i: salta hasta 2 adjetivos («der kleine Tisch»); se corta en puntuación.
  function nounAfter(toks, i) {
    var m0 = WORD.exec(toks[i]); if (m0 && m0[3]) return null;
    for (var j = i + 1, adj = 0; j < toks.length; j++) {
      if (!toks[j].trim()) continue;
      var m = WORD.exec(toks[j]); if (!m || m[1]) return null;
      if (/^[A-ZÄÖÜ]/.test(m[2])) return m[2];
      if (adj < 2 && /^[a-zäöüß]+(e|en|er|es|em)$/.test(m[2]) && !m[3] && !F.GENDER[m[2]]) { adj++; continue; }
      return null;
    }
    return undefined;   // no hay nada después (respuesta suelta)
  }
  F.rich = function (text, o) {
    o = o || {}; var out = [], toks = String(text == null ? '' : text).split(/(\s+)/), marked = false;
    toks.forEach(function (t, ti) {
      var m = WORD.exec(t);
      if (!m) { out.push(t); return; }
      var core = m[2], b = null;
      if (F.GENDER[core.toLowerCase()]) { var nn = nounAfter(toks, ti); if (nn === undefined) nn = o.noun || null; if (F.fits(core, nn)) b = F.genderBadge(core); }
      if (o.case && CASE_FORMS.test(core)) { b = h('span.ctok.' + F.CASE[o.case].cls, core, h('sup', { 'aria-hidden': 'true' }, F.CASE[o.case].letter)); marked = true; }
      if (b) out.push(m[1], b, m[3]); else out.push(t);
    });
    var words = toks.filter(function (t) { return t.trim(); });
    if (o.case && !marked && words.length === 1 && F.CASE[o.case] && !F.GENDER[words[0].toLowerCase()]) {
      return [h('span.ctok.' + F.CASE[o.case].cls, words[0], h('sup', { 'aria-hidden': 'true' }, F.CASE[o.case].letter))];
    }
    return out;
  };
  // **negrita** → <strong>; nada más (el texto viene de ui/reglas.json, nunca se inserta como HTML).
  F.md = function (text) {
    return String(text == null ? '' : text).split('**').map(function (seg, i) { return i % 2 ? h('strong', seg) : seg; });
  };
  g.DGUI.fmt = F;
})(typeof globalThis !== 'undefined' ? globalThis : this);
