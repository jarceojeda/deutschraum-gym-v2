// Generador de «Pasado» (T7), puro: de los datos originales (tools/pasado-datos.js) saca las piezas (`participio`), los marcos (`frame`) y los ejercicios del motor.
// Cada ejercicio lleva `meta.tipos[opción]` = el TIPO de error de esa opción equivocada (de ahí sale el feedback diagnóstico) y `meta.rutina` (qué rutina de decisión se muestra).
const ascii = (t) => t.replace(/ö/g, 'oe').replace(/ä/g, 'ae').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const unir = (...p) => p.filter((x) => x !== '' && x != null).join(' ');
const AUX_DUDOSO = new Set(['fahren', 'fliegen', 'laufen', 'reisen', 'wandern']);
const MOTIVO = { sein: 'algo cambia en ti: tu lugar o tu estado (llegas, te levantas, te duermes); y sein, bleiben y passieren, que se aprenden así', haben: 'haces una actividad, o hay objeto, o es reflexivo: haben es lo normal (también si hay movimiento sin ir a ningún sitio: ich habe getanzt)' };
/** Qué cambia en ti (verbos con sein) y con qué verbo de actividad se compara. Idea: pensar en el resultado («¿dónde o cómo estoy ahora?»), no sólo en la acción. */
const CAMBIO = {
  fahren: 'te trasladas a otro lugar', gehen: 'te desplazas a otro lugar', kommen: 'llegas a un lugar', fliegen: 'te trasladas por el aire', bleiben: 'no cambia nada, pero es una excepción que se aprende',
  werden: 'pasas a ser otra cosa', passieren: 'algo ocurre: verbo fijo con sein', laufen: 'te desplazas corriendo', aufstehen: 'pasas de sentado o acostado a de pie', einsteigen: 'pasas de fuera a dentro',
  aussteigen: 'pasas de dentro a fuera', ankommen: 'llegas: tu lugar cambió', abfahren: 'sales: tu lugar cambia', umziehen: 'cambias de casa: tu lugar cambia', reisen: 'te desplazas de un lugar a otro',
  aufwachen: 'pasas de dormido a despierto', einschlafen: 'pasas de despierto a dormido', fallen: 'pasas de arriba a abajo', wandern: 'te desplazas a pie', zurückkommen: 'vuelves: tu lugar cambia',
};
const CONTRASTE = {
  ankommen: 'warten (esperar) es una actividad: hat gewartet', warten: 'ankommen (llegar) cambia tu lugar: ist angekommen', einschlafen: 'schlafen (dormir) es un estado: hat geschlafen', schlafen: 'einschlafen (dormirse) cambia tu estado: ist eingeschlafen',
  aufstehen: 'sitzen (estar sentado) es un estado: hat gesessen', aufwachen: 'schlafen (estar dormido) es un estado: hat geschlafen',
};

/** Los 6 presentes (ich, du, er/sie/es, wir, ihr, sie/Sie) y, si el verbo es irregular, la forma «regular» que NO es (para du y er). */
export function presente(v, { IRREGULARES, PRESENTE_COMPLETO }) {
  const base = v.sep ? v.lema.slice(v.sep.length) : v.lema, cola = v.sep ? ` ${v.sep}` : '';
  if (PRESENTE_COMPLETO[base]) return { formas: PRESENTE_COMPLETO[base].map((f) => f + cola), regular: {}, base };
  const stem = base.slice(0, -2), e = /[dt]$/.test(stem), irr = IRREGULARES[base];
  const duReg = stem + (/[sßxz]$/.test(stem) ? 't' : e ? 'est' : 'st'), erReg = stem + (e ? 'et' : 't');
  const formas = [stem + 'e', irr ? irr[0] : duReg, irr ? irr[1] : erReg, base, stem + (e ? 'et' : 't'), base].map((f) => f + cola);
  return { formas, regular: irr ? { 1: duReg + cola, 2: erReg + cola } : {}, base, irr };
}

/** Un ejercicio del motor con la estructura común. */
function ejercicio({ id, nivel, skill, prompt, answer, options, hint = '', translation, explanation, tag, meta }) {
  return {
    id, module: 'verben', level: nivel, type: 'cloze', skill, pool: 'pasado', prompt, answer, accept: [answer], options, hint, translation, needs_translation: true,
    explanation, conceptIds: [], errorTag: tag, source: 'v2:pasado', meta,
    // conjugar: el motor agrupa por verbo y tiempo (`lemma`): una unidad con 6 personas, como Verben en la v1
    ...(meta.clase && meta.clase.startsWith('conj-') ? { lemma: meta.lema } : {}),
  };
}

function reglaParticipio(v) {
  const p = v.part;
  switch (v.forma) {
    case 'regular': return `ge- + raíz + -t (${p})`;
    case 'fuerte': return `ge-…-en, se aprende con el verbo (${p})`;
    case 'mixto': return `ge-…-t con otra vocal (${p})`;
    case 'separable': return `ge- entre el prefijo y la raíz (${v.sep}·ge·${p.slice(v.sep.length + 2)})`;
    default: return `sin ge- (${p})`;
  }
}
const sujetoDe = (v) => v.suj || 'ich';
/** Tipo de error del participio equivocado de un verbo (`v.mal`): ge- que falta (separables sin ge), ge- que sobra (inseparables) o forma/terminación. */
const tipoMal = (v) => {
  if (v.forma === 'separable') return v.mal.startsWith(`${v.sep}ge`) ? { t: 'participio', cual: 'forma' } : { t: 'ge', cual: 'falta' };
  if (v.forma === 'inseparable') return { t: 'ge', cual: 'sobra' };
  return { t: 'participio', cual: 'forma' };
};
const auxForma = (v, otro = false) => {
  const sein = (v.aux === 'sein') !== otro, ich = sujetoDe(v) === 'ich';
  return sein ? (ich ? 'bin' : 'ist') : (ich ? 'habe' : 'hat');
};
const auxPersonaMal = (v) => (v.aux === 'sein' ? (sujetoDe(v) === 'ich' ? 'bist' : 'sind') : (sujetoDe(v) === 'ich' ? 'hast' : 'haben'));

/** → {piezas, marcos, ejercicios, conjugar, moldes}. */
export function generar(D) {
  const { VERBOS, PERSONAS, SIETE, FRASES_SIETE, GERUNDIO, MARCOS } = D;
  const piezas = [], ejercicios = [], conjugar = [], moldes = [], marcos = [];
  const porLema = new Map(VERBOS.map((v) => [v.lema, v]));

  for (const v of VERBOS) {
    const ich = v.aux === 'haben' ? 'habe' : 'bin';
    piezas.push({ id: `pp-${ascii(v.lema)}`, de: `${ich} ${v.part}`, es: v.es, lema: v.lema, aux: v.aux, participio: v.part, forma: v.forma, ...(v.sep ? { prefijo: v.sep } : {}), nivel: v.nivel, tags: [v.forma, v.aux] });
  }

  // ---------- frases (pieza, auxiliar, participio) ----------
  for (const v of VERBOS.filter((x) => !x.sinFrase)) {
    const id = ascii(v.lema), suj = sujetoDe(v), ax = auxForma(v), otro = auxForma(v, true), regla = reglaParticipio(v);
    const clausula = (a, p) => unir(a, suj, v.comp, p), completa = `${v.t} ${clausula(ax, v.part)}.`;
    const comunes = {
      lema: v.lema, aux: v.aux, forma: v.forma, sujeto: suj, aux_correcto: ax, motivo: MOTIVO[v.aux], regla_part: regla, rutina: 'pasado',
    };
    const cambio = CAMBIO[v.lema], contraste = CONTRASTE[v.lema], bloque = `${v.lema} – ${v.aux === 'sein' ? 'ist' : 'hat'} ${v.part}`;
    const expl = `«${completa}» = ${v.esFrase} «${v.lema}»: ${v.aux === 'sein' ? `${cambio ? cambio + ' → ' : 'algo cambia en ti → '}«sein» (el español usaría «haber»)` : 'haces una actividad → «haben»'}. Bloque: ${bloque}; participio ${regla}.${contraste ? ` Compara: ${contraste}.` : ''}`;
    const tag = `pasado:${v.lema}`;
    // 1) la pieza entera (auxiliar + participio): el hueco es toda la cláusula tras el inicio
    const ok = clausula(ax, v.part), malAux = clausula(otro, v.part), malPart = clausula(ax, v.mal), pret = unir(v.pret, suj, v.comp, v.sep);
    ejercicios.push(ejercicio({
      id: `pas-pieza-${id}`, nivel: v.nivel, skill: 'pasado-pieza', prompt: `${v.t} ___.`, answer: ok, options: [ok, malAux, malPart, pret], hint: `Pista: «${v.es}» · en Perfekt`, translation: v.esFrase, explanation: expl, tag,
      meta: { clase: 'pieza', ...comunes, tipos: { [malAux]: { t: 'auxiliar' }, [malPart]: tipoMal(v), [pret]: { t: 'tiempo' } } },
    }));
    // 2) sólo el auxiliar
    const persona = auxPersonaMal(v);
    ejercicios.push(ejercicio({
      id: `pas-aux-${id}`, nivel: v.nivel, skill: 'pasado-auxiliar', prompt: `${v.t} ___ ${unir(suj, v.comp, v.part)}.`, answer: ax, options: [ax, otro, persona], hint: `Pista: «${v.es}»`, translation: v.esFrase, explanation: expl, tag,
      meta: { clase: 'aux', ...comunes, tipos: { [otro]: { t: 'auxiliar' }, [persona]: { t: 'persona' } }, explica: 'el auxiliar cambia con la persona' },
    }));
    // 3) sólo el participio
    const tercero = v.lema !== v.part ? v.lema : v.mal2, cualTercero = v.lema !== v.part ? 'infinitivo' : 'forma';
    ejercicios.push(ejercicio({
      id: `pas-part-${id}`, nivel: v.nivel, skill: 'pasado-participio', prompt: `${v.t} ${unir(ax, suj, v.comp)} ___.`, answer: v.part, options: [v.part, v.mal, tercero], hint: `Pista: «${v.es}»`, translation: v.esFrase, explanation: expl, tag,
      meta: { clase: 'participio', ...comunes, tipos: { [v.mal]: tipoMal(v), [tercero]: { t: 'participio', cual: cualTercero } } },
    }));
  }

  // ---------- los 7 verbos cortos en Präteritum (frases) ----------
  const nSiete = {};
  for (const [lema, inicio, p, resto, es] of FRASES_SIETE) {
    const s = SIETE.find((x) => x.lema === lema), P = PERSONAS[p], n = (nSiete[lema] = (nSiete[lema] || 0) + 1);
    const ok = s.pret[p], aux = lema === 'sein' ? (p === 0 ? 'bin' : 'sind') : (p === 0 ? 'habe' : 'haben'), mezcla = `${aux} ${ok}`;
    const persona = s.pret[(p + 1) % 6] === ok ? s.pret[(p + 2) % 6] : s.pret[(p + 1) % 6], presente = s.pres[p];
    ejercicios.push(ejercicio({
      id: `pas-siete-${ascii(lema)}-${n}`, nivel: s.nivel, skill: 'pasado-siete', prompt: `${inicio} ___ ${P.pron} ${resto}`, answer: ok, options: [ok, mezcla, persona, presente], hint: `Pista: «${s.es}»`, translation: es,
      explanation: `«${inicio} ${ok} ${P.pron} ${resto}» = ${es} «${lema}» es de los 7 verbos cortos: al hablar va casi siempre en Präteritum, sin habe/bin.`, tag: `pasado:${lema}`,
      meta: { clase: 'siete', rutina: 'pasado', lema, sujeto: P.pron, explica: 'la terminación cambia', tipos: { [mezcla]: { t: 'mezcla' }, [persona]: { t: 'persona' }, [presente]: { t: 'presente' } }, pasoPersona: 0 },
    }));
  }

  // ---------- gerundio: ahora → presente (+ gerade) ----------
  GERUNDIO.forEach(([prompt, es, ok, calco, pasado, persona, sujeto], i) => {
    ejercicios.push(ejercicio({
      id: `pas-ger-${String(i + 1).padStart(2, '0')}`, nivel: 'A1', skill: 'pasado-gerundio', prompt, answer: ok, options: [ok, calco, pasado, persona], hint: 'Pista: ahora mismo, sin gerundio', translation: es,
      explanation: `«${prompt.replace('___', ok)}» = ${es} Ahora mismo se usa el presente (+ gerade); el gerundio (-ando, -iendo) no existe en alemán.`, tag: 'pasado:gerundio',
      meta: { clase: 'gerundio', rutina: 'gerundio', lema: ok, sujeto, explica: 'el verbo cambia con el sujeto', tipos: { [calco]: { t: 'gerundio' }, [pasado]: { t: 'ahora' }, [persona]: { t: 'persona' } } },
    }));
  });

  // ---------- conjugar el verbo completo: presente (6), Perfekt (6) y Präteritum de los 7 ----------
  for (const v of VERBOS.filter((x) => !x.noConj)) {
    const id = ascii(v.lema), pr = presente(v, D), sein = v.aux === 'sein', auxes = PERSONAS.map((P) => P.aux[sein ? 1 : 0]), regla = reglaParticipio(v);
    PERSONAS.forEach((P, i) => {
      // presente
      const ok = pr.formas[i], cand = [];
      if (pr.regular[i]) cand.push([pr.regular[i], { t: 'vocal' }]);
      for (let k = 1; k < 6; k++) cand.push([pr.formas[(i + k) % 6], { t: 'persona' }]);
      const d = new Map();
      for (const [f, t] of cand) if (f !== ok && !d.has(f) && d.size < 3) d.set(f, t);
      const cambio = pr.irr ? `du ${pr.formas[1]} y er ${pr.formas[2]}` : '';
      conjugar.push(ejercicio({
        id: `pas-conj-pres-${id}-${i + 1}`, nivel: v.nivel, skill: 'pasado-conjugar-presente', prompt: `${P.pron} ___`, answer: ok, options: [ok, ...d.keys()], hint: `Pista: «${v.es}» · ahora`, translation: `${v.es} — ${P.es}, ahora`,
        explanation: `«${P.pron} ${ok}» = ${v.es} — ${P.es}, ahora.${pr.irr ? ` Con du y er cambia: ${cambio}.` : ''}`, tag: `pasado:conj:${v.lema}`,
        meta: { clase: 'conj-pres', rutina: 'conjugar', lema: v.lema, glosa: v.es, grupo: v.aux, nivel: v.nivel, sujeto: P.pron, explica: 'la terminación cambia', cambio, tipos: Object.fromEntries([...d].map(([f, t]) => [f, t])) },
      }));
      // Perfekt: auxiliar concordado + participio que no cambia
      const pieza = `${auxes[i]} ${v.part}`, otroAux = `${P.aux[sein ? 0 : 1]} ${v.part}`;
      let j = 1; while (auxes[(i + j) % 6] === auxes[i]) j++;
      const persona = `${auxes[(i + j) % 6]} ${v.part}`, malPart = `${auxes[i]} ${v.mal}`;
      // sin complemento, «habe gefahren/geflogen/…» (y haben con reisen, wandern, laufen) también se oye bien: ahí el tercer distractor es otra persona, no el otro auxiliar
      let k = j + 1; while (auxes[(i + k) % 6] === auxes[i] || `${auxes[(i + k) % 6]} ${v.part}` === persona) k++;
      const dudoso = AUX_DUDOSO.has(v.lema), tercera = `${auxes[(i + k) % 6]} ${v.part}`;
      conjugar.push(ejercicio({
        id: `pas-conj-perf-${id}-${i + 1}`, nivel: v.nivel, skill: 'pasado-conjugar-perfekt', prompt: `${P.pron} ___`, answer: pieza, options: [pieza, persona, dudoso ? tercera : otroAux, malPart], hint: `Pista: «${v.es}» · pasado`, translation: `${v.es} — ${P.es}, pasado`,
        explanation: `«${P.pron} ${pieza}» = ${v.es} — ${P.es}, pasado. Cambia el auxiliar; el participio queda igual: ${regla}.`, tag: `pasado:conj:${v.lema}`,
        meta: {
          clase: 'conj-perfekt', rutina: 'conjugar', lema: v.lema, glosa: v.es, grupo: v.aux, nivel: v.nivel, sujeto: P.pron, aux: v.aux, aux_correcto: auxes[i], motivo: MOTIVO[v.aux], explica: 'cambia el auxiliar (el participio queda igual)', regla_part: regla,
          tipos: { [persona]: { t: 'persona' }, [dudoso ? tercera : otroAux]: { t: dudoso ? 'persona' : 'auxiliar' }, [malPart]: tipoMal(v) },
        },
      }));
    });
  }
  for (const s of SIETE) {
    PERSONAS.forEach((P, i) => {
      const ok = s.pret[i], d = new Map();
      for (let k = 1; k < 6; k++) { const f = s.pret[(i + k) % 6]; if (f !== ok && !d.has(f) && d.size < 2) d.set(f, { t: 'persona' }); }
      d.set(s.pres[i], { t: 'presente' });
      conjugar.push(ejercicio({
        id: `pas-conj-pret-${ascii(s.lema)}-${i + 1}`, nivel: s.nivel, skill: 'pasado-conjugar-preteritum', prompt: `${P.pron} ___`, answer: ok, options: [ok, ...d.keys()], hint: `Pista: «${s.es}» · pasado, sin habe/bin`, translation: `${s.es} — ${P.es}, pasado`,
        explanation: `«${P.pron} ${ok}» = ${s.es} — ${P.es}, pasado. «${s.lema}» es de los 7 verbos cortos: al hablar va casi siempre en Präteritum.`, tag: `pasado:conj:${s.lema}`,
        meta: { clase: 'conj-pret', rutina: 'conjugar', lema: s.lema, glosa: s.es, grupo: 'siete', nivel: s.nivel, sujeto: P.pron, explica: 'la terminación cambia', tipos: Object.fromEntries(d) },
      }));
    });
  }

  // ---------- moldes: el auxiliar viene puesto en el marco; el hueco es «complemento + participio» ----------
  const ELEGIDOS = {
    'pasado-habe': ['kaufen', 'kochen', 'schreiben', 'sehen', 'finden', 'helfen', 'bringen', 'denken', 'suchen', 'fragen'],
    'pasado-bin': ['fahren', 'gehen', 'kommen', 'bleiben', 'laufen', 'aufstehen', 'einsteigen', 'ankommen', 'aufwachen', 'einschlafen'],
    'pasado-sep': ['einkaufen', 'anrufen', 'aufräumen', 'abholen', 'fernsehen', 'einladen', 'anfangen', 'aufmachen', 'mitbringen'],
    'pasado-insep': ['besuchen', 'verstehen', 'bezahlen', 'vergessen', 'bekommen', 'erzählen', 'verkaufen', 'bestellen', 'telefonieren', 'gewinnen'],
  };
  for (const M of MARCOS) {
    const huecos = [], inicio = M.plantilla.split(' ').slice(0, M.plantilla.startsWith('Am') || M.plantilla.startsWith('Letzte') ? 2 : 1).join(' ');
    ELEGIDOS[M.id].forEach((lema, k) => {
      const v = porLema.get(lema); if (!v) throw new Error(`molde ${M.id}: verbo desconocido ${lema}`);
      if (!M.formas.includes(v.forma) || v.aux !== M.aux || sujetoDe(v) !== 'ich' || v.t !== inicio) throw new Error(`molde ${M.id}: «${lema}» no encaja (forma ${v.forma}, aux ${v.aux}, inicio ${v.t})`);
      const ok = unir(v.comp, v.part), tipos = {}, opts = [];
      const poner = (txt, t) => { opts.push(txt); tipos[txt] = t; };
      if (M.id === 'pasado-sep') {
        poner(unir(v.comp, v.mal), tipoMal(v)); poner(unir(v.comp, `ge${v.part}`), { t: 'ge', cual: 'lugar' }); poner(unir(v.comp, v.lema), { t: 'participio', cual: 'infinitivo' });
      } else {
        poner(unir(v.comp, v.mal), tipoMal(v));
        if (v.lema !== v.part) poner(unir(v.comp, v.lema), { t: 'participio', cual: 'infinitivo' }); else poner(unir(v.comp, v.mal2), { t: 'participio', cual: 'forma' });
        poner(unir(v.part, v.comp), { t: 'orden' });
      }
      huecos.push({ respuesta: ok, es: v.esFrase, distractores: opts, tipos: opts.map((o) => tipos[o].t) });
      const regla = reglaParticipio(v);
      moldes.push(ejercicio({
        id: `${M.id}-${String(k + 1).padStart(2, '0')}`, nivel: v.nivel, skill: 'pasado-molde', prompt: M.plantilla, answer: ok, options: [ok, ...opts], hint: '', translation: v.esFrase, explanation: M.nota, tag: `molde:${M.id}`,
        meta: { clase: 'molde', uso: 'pasado', rutina: 'moldes-pasado', marco: M.id, grupo: M.grupo, pregunta: M.pregunta, lema: v.lema, regla_part: regla, tipos },
      }));
    });
    marcos.push({ id: M.id, plantilla: M.plantilla, huecos, caso: 'mixto', nota: M.nota, nivel: 'A2', grupo: M.grupo, pregunta: M.pregunta });
  }
  return { piezas, marcos, ejercicios, conjugar, moldes };
}
