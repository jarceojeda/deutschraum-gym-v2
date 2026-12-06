// Validadores de los esquemas de contenido de DISENO §4 (chunk, frame, orden, decision, leccion, feedback).
// Cada validador recibe UN ítem y devuelve una lista de errores {code, id, campo?, msg}; vacía = válido.
// `validarArchivo` valida la envoltura {kind, version, tema, items} y cada ítem. Detalle en docs/ESQUEMAS.md.

export const NIVELES = ['A1', 'A2', 'B1'];
export const CASOS = ['Nom', 'Akk', 'Dat', 'Gen'];
export const GENEROS = ['m', 'f', 'n', 'pl'];
export const JERGA_PROHIBIDA = ['MEMORY', 'Satzklammer', 'trigger'];
export const MAX_PALABRAS_LECCION = 90; // ≈ 30 s de lectura (texto + analogía)
export const MAX_FRASES_LECCION = 4;
export const CONJUNCIONES_SUB = [
  'weil', 'dass', 'ob', 'wenn', 'obwohl', 'obgleich', 'damit', 'bevor', 'nachdem', 'falls', 'sobald', 'sooft',
  'sodass', 'indem', 'ehe', 'solange', 'seitdem',
];
// También son preposiciones («seit Montag», «bis Freitag», «während des Films», «als Lehrer»): sólo cuentan como
// conjunción si les sigue un sujeto pronominal («als ich jung war»).
export const CONJUNCIONES_AMBIGUAS = ['als', 'bis', 'seit', 'während'];
export const SUJETOS = ['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'man'];
// Conectores que unen dos frases principales: no mandan el verbo al final ni cuentan como primera posición.
export const COORDINANTES = ['und', 'aber', 'denn', 'oder', 'sondern'];
// Modo Moldes (T5): una serie son 8–12 huecos con el mismo marco; cada hueco lleva ≥ 2 distractores con su tipo de error.
export const MOLDE_MIN_HUECOS = 8;
export const MOLDE_MAX_HUECOS = 12;
export const MOLDE_MIN_DISTRACTORES = 2;

const RE_ID = /^[a-z0-9][a-z0-9_.:-]*$/;
const err = (code, id, msg, campo) => ({ code, id: id ?? null, ...(campo ? { campo } : {}), msg });
const esTexto = (v) => typeof v === 'string';
const palabras = (s) => s.replace(/[.!?,;:]/g, ' ').split(/\s+/).filter(Boolean);
const nfc = (s) => s.normalize('NFC');
const lineas = (s) => s.split('\n').length;

// Recorre todas las cadenas de un valor (para NFC y jerga).
function* cadenas(v) {
  if (typeof v === 'string') yield v;
  else if (Array.isArray(v)) for (const x of v) yield* cadenas(x);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* cadenas(x);
}

// ---------- comprobaciones comunes ----------
function comunes(it, errs) {
  if (!it || typeof it !== 'object' || Array.isArray(it)) { errs.push(err('item-invalido', null, 'el ítem no es un objeto')); return false; }
  if (!esTexto(it.id) || !it.id) errs.push(err('campo-faltante', null, 'falta id', 'id'));
  else if (!RE_ID.test(it.id)) errs.push(err('id-invalido', it.id, 'el id sólo admite a-z, 0-9, _ . : -', 'id'));
  for (const s of cadenas(it)) if (s !== nfc(s)) { errs.push(err('no-nfc', it.id, 'texto fuera de NFC (diéresis en riesgo)')); break; }
  return true;
}
function requerido(it, campo, tipo, errs) {
  const v = it[campo];
  if (v === undefined || v === null) { errs.push(err('campo-faltante', it.id, `falta «${campo}»`, campo)); return false; }
  if (tipo === 'texto') {
    if (!esTexto(v)) { errs.push(err('tipo-invalido', it.id, `«${campo}» debe ser texto`, campo)); return false; }
    if (!v.trim()) { errs.push(err('campo-vacio', it.id, `«${campo}» está vacío`, campo)); return false; }
  } else if (tipo === 'array' && !Array.isArray(v)) { errs.push(err('tipo-invalido', it.id, `«${campo}» debe ser una lista`, campo)); return false; }
  return true;
}
function enumerado(it, campo, valores, errs, obligatorio = true) {
  if (it[campo] === undefined && !obligatorio) return;
  if (it[campo] === undefined) { errs.push(err('campo-faltante', it.id, `falta «${campo}»`, campo)); return; }
  if (!valores.includes(it[campo])) errs.push(err('valor-invalido', it.id, `«${campo}» debe ser uno de ${valores.join(', ')}`, campo));
}
function sinJerga(it, textos, errs) {
  for (const t of textos) {
    if (!esTexto(t)) continue;
    const j = JERGA_PROHIBIDA.find((w) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, 'iu').test(t));
    if (j) { errs.push(err('jerga', it.id, `jerga heredada: «${j}»`)); return; }
  }
}
function ejemplosDeEs(it, campo, errs, { min = 1, max = 99 } = {}) {
  const l = it[campo];
  if (!Array.isArray(l) || l.length < min) { errs.push(err('sin-ejemplos', it.id, `«${campo}» necesita al menos ${min} ejemplo(s) {de, es}`, campo)); return; }
  if (l.length > max) errs.push(err('demasiados-ejemplos', it.id, `«${campo}» admite como máximo ${max}`, campo));
  for (const e of l) {
    if (!e || !esTexto(e.de) || !e.de.trim() || !esTexto(e.es) || !e.es.trim()) { errs.push(err('campo-faltante', it.id, `cada ejemplo necesita «de» y «es»`, campo)); return; }
  }
}
function tagsOk(it, errs) {
  if (it.tags === undefined) { errs.push(err('campo-faltante', it.id, 'falta «tags»', 'tags')); return; }
  if (!Array.isArray(it.tags) || it.tags.some((t) => !esTexto(t) || !t)) { errs.push(err('tipo-invalido', it.id, '«tags» debe ser una lista de textos', 'tags')); return; }
  if (new Set(it.tags).size !== it.tags.length) errs.push(err('tags-repetidos', it.id, '«tags» tiene repetidos', 'tags'));
}

// ---------- chunk: {id, de, es, prep | verbo+lema, caso, genero?, nivel, tags[]} ----------
// T5a: la pieza empieza por la preposición (`prep`) o, en los verbos con Dativ, por el verbo conjugado (`verbo`, con su infinitivo en `lema`).
export function validarChunk(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  const okDe = requerido(it, 'de', 'texto', errs), okEs = requerido(it, 'es', 'texto', errs);
  const conVerbo = it.verbo !== undefined && it.verbo !== null, conPrep = it.prep !== undefined && it.prep !== null;
  if (conVerbo && conPrep) errs.push(err('prep-y-verbo', it.id, 'una pieza empieza por «prep» o por «verbo», no por las dos', 'verbo'));
  const okPrep = conVerbo ? false : requerido(it, 'prep', 'texto', errs), okVerbo = conVerbo && !conPrep ? requerido(it, 'verbo', 'texto', errs) : false;
  if (conVerbo) requerido(it, 'lema', 'texto', errs);
  enumerado(it, 'caso', ['Akk', 'Dat', 'Gen'], errs); enumerado(it, 'genero', GENEROS, errs, false); enumerado(it, 'nivel', NIVELES, errs);
  tagsOk(it, errs);
  if (okDe) {
    if (it.de.includes('___')) errs.push(err('hueco-en-pieza', it.id, 'la pieza es completa, sin hueco', 'de'));
    if (/[.!?,;:]$/.test(it.de.trim())) errs.push(err('pieza-con-puntuacion', it.id, 'la pieza no lleva puntuación final', 'de'));
    if (okPrep && nfc(it.de).split(/\s+/)[0].toLowerCase() !== nfc(it.prep).toLowerCase()) errs.push(err('pieza-sin-prep', it.id, `la pieza debe empezar por la preposición «${it.prep}»`, 'de'));
    if (okVerbo && nfc(it.de).split(/\s+/)[0].toLowerCase() !== nfc(it.verbo).toLowerCase()) errs.push(err('pieza-sin-verbo', it.id, `la pieza debe empezar por el verbo «${it.verbo}»`, 'de'));
  }
  void okEs;
  return errs;
}

// ---------- frame (molde): {id, plantilla, huecos[{respuesta, es, distractores?}], caso, nota, nivel} ----------
export function validarFrame(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  if (requerido(it, 'plantilla', 'texto', errs) && (it.plantilla.match(/___/g) || []).length !== 1) errs.push(err('plantilla-hueco-invalido', it.id, 'la plantilla lleva exactamente un hueco «___»', 'plantilla'));
  enumerado(it, 'caso', [...CASOS, 'mixto'], errs); enumerado(it, 'nivel', NIVELES, errs);
  if (requerido(it, 'nota', 'texto', errs)) {
    if (lineas(it.nota) > 3) errs.push(err('mas-de-3-lineas', it.id, 'la nota ocupa más de 3 líneas', 'nota'));
    sinJerga(it, [it.nota], errs);
  }
  if (requerido(it, 'huecos', 'array', errs)) {
    if (it.huecos.length < 2) errs.push(err('pocos-huecos', it.id, 'un molde necesita al menos 2 huecos distintos', 'huecos'));
    const vistos = new Set();
    for (const h of it.huecos) {
      if (!h || !esTexto(h.respuesta) || !h.respuesta.trim() || !esTexto(h.es) || !h.es.trim()) { errs.push(err('campo-faltante', it.id, 'cada hueco necesita «respuesta» y «es»', 'huecos')); continue; }
      if (vistos.has(h.respuesta)) errs.push(err('hueco-repetido', it.id, `hueco repetido: «${h.respuesta}»`, 'huecos')); vistos.add(h.respuesta);
      if (h.distractores !== undefined && (!Array.isArray(h.distractores) || h.distractores.some((d) => !esTexto(d)))) errs.push(err('tipo-invalido', it.id, '«distractores» debe ser una lista de textos', 'huecos'));
      else if ((h.distractores || []).includes(h.respuesta)) errs.push(err('distractor-es-respuesta', it.id, `el distractor repite la respuesta «${h.respuesta}»`, 'huecos'));
      // T5: `tipos[i]` dice qué clase de error es `distractores[i]` (el feedback se elige por tipo, no por ejercicio).
      if (h.tipos !== undefined) {
        if (!Array.isArray(h.tipos) || !Array.isArray(h.distractores) || h.tipos.length !== h.distractores.length) errs.push(err('tipos-desalineados', it.id, '«tipos» debe tener un tipo por cada distractor, en el mismo orden', 'huecos'));
        else for (const t of h.tipos) if (!esTexto(t) || !RE_ID.test(t)) { errs.push(err('id-invalido', it.id, `tipo de error inválido: «${t}»`, 'huecos')); break; }
      }
    }
  }
  // T5: `grupo` reúne los marcos que se confunden entre sí (se intercalan); `pregunta` es la que decide.
  if (it.grupo !== undefined && (!esTexto(it.grupo) || !RE_ID.test(it.grupo))) errs.push(err('id-invalido', it.id, '«grupo» sólo admite a-z, 0-9, _ . : -', 'grupo'));
  if (it.pregunta !== undefined) {
    if (!esTexto(it.pregunta) || !it.pregunta.trim().startsWith('¿') || !it.pregunta.trim().endsWith('?')) errs.push(err('paso-no-es-pregunta', it.id, '«pregunta» debe ser una pregunta ¿…?', 'pregunta'));
    else sinJerga(it, [it.pregunta], errs);
  }
  return errs;
}

// ---------- molde: un frame listo para el modo Moldes (serie de 8–12 con el mismo marco) ----------
export function validarMolde(it) {
  const errs = validarFrame(it);
  if (!it || typeof it !== 'object' || Array.isArray(it)) return errs;
  if (it.grupo === undefined) errs.push(err('molde-sin-grupo', it.id, 'un molde necesita «grupo» (los marcos que se confunden)', 'grupo'));
  if (it.pregunta === undefined) errs.push(err('molde-sin-pregunta', it.id, 'un molde necesita «pregunta» (la que decide)', 'pregunta'));
  if (Array.isArray(it.huecos)) {
    const n = it.huecos.length;
    if (n < MOLDE_MIN_HUECOS || n > MOLDE_MAX_HUECOS) errs.push(err('molde-serie-fuera-de-rango', it.id, `una serie lleva entre ${MOLDE_MIN_HUECOS} y ${MOLDE_MAX_HUECOS} huecos (hay ${n})`, 'huecos'));
    for (const h of it.huecos) {
      if (!h || typeof h !== 'object') continue;
      const d = Array.isArray(h.distractores) ? h.distractores : [];
      if (d.length < MOLDE_MIN_DISTRACTORES) errs.push(err('molde-pocos-distractores', it.id, `cada hueco necesita al menos ${MOLDE_MIN_DISTRACTORES} distractores («${h.respuesta}»)`, 'huecos'));
      if (new Set(d).size !== d.length) errs.push(err('distractores-repetidos', it.id, `distractores repetidos en «${h.respuesta}»`, 'huecos'));
      if (h.tipos === undefined && d.length) errs.push(err('tipos-desalineados', it.id, `falta «tipos» en «${h.respuesta}»`, 'huecos'));
    }
  }
  return errs;
}

/** Valida una lista de moldes juntos: ids y plantillas únicos, y cada grupo con ≥ 2 marcos (si no, no hay nada que intercalar). */
export function validarMoldes(items) {
  const errs = [], ids = new Set(), plantillas = new Set(), grupos = new Map();
  for (const it of items) {
    errs.push(...validarMolde(it));
    if (ids.has(it.id)) errs.push(err('id-repetido', it.id, 'id repetido')); ids.add(it.id);
    if (plantillas.has(it.plantilla)) errs.push(err('plantilla-repetida', it.id, `la plantilla «${it.plantilla}» ya existe`, 'plantilla')); plantillas.add(it.plantilla);
    if (it.grupo) grupos.set(it.grupo, (grupos.get(it.grupo) || 0) + 1);
  }
  for (const [g, n] of grupos) if (n < 2) errs.push(err('grupo-con-un-solo-marco', null, `el grupo «${g}» tiene un solo marco: no hay con qué intercalarlo`, 'grupo'));
  return errs;
}

// ---------- orden: {id, frase, tipo, inicios[], verbo_pos, nivel} ----------
export function validarOrden(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  const okFrase = requerido(it, 'frase', 'texto', errs);
  enumerado(it, 'tipo', ['principal', 'subordinada'], errs); enumerado(it, 'nivel', NIVELES, errs);
  const okInicios = requerido(it, 'inicios', 'array', errs);
  if (!okFrase) return errs;
  const pal = palabras(it.frase), n = pal.length, principal = it.tipo === 'principal', sub = it.tipo === 'subordinada';
  if (principal && !/[.!?]$/.test(it.frase.trim())) errs.push(err('frase-sin-punto-final', it.id, 'una oración principal termina en . ? o !', 'frase'));
  const w0 = pal[0]?.toLowerCase(), w1 = pal[1]?.toLowerCase();
  if (sub && !(CONJUNCIONES_SUB.includes(w0) || (CONJUNCIONES_AMBIGUAS.includes(w0) && SUJETOS.includes(w1)))) errs.push(err('subordinada-sin-conjuncion', it.id, 'la subordinada empieza por conjunción (weil, dass, ob…)', 'frase'));
  if (okInicios) {
    const min = principal ? 3 : 0;
    if (it.inicios.length < min || it.inicios.length > 5) errs.push(err('inicios-fuera-de-rango', it.id, `«inicios» debe tener entre ${min} y 5 elementos`, 'inicios'));
    const minus = it.inicios.map((x) => (esTexto(x) ? x.toLowerCase() : ''));
    if (new Set(minus).size !== minus.length) errs.push(err('inicios-repetidos', it.id, '«inicios» tiene repetidos', 'inicios'));
    const f = ` ${palabras(it.frase.toLowerCase()).join(' ')} `;
    for (const x of it.inicios) {
      if (!esTexto(x) || !x.trim()) { errs.push(err('campo-vacio', it.id, 'inicio vacío', 'inicios')); continue; }
      if (!f.includes(` ${palabras(x.toLowerCase()).join(' ')} `)) errs.push(err('inicio-no-esta-en-frase', it.id, `«${x}» no aparece en la frase`, 'inicios'));
    }
    const primero = it.inicios[0];
    if (esTexto(primero) && primero.trim() && !f.startsWith(` ${palabras(primero.toLowerCase()).join(' ')} `)) errs.push(err('primer-inicio-no-abre-la-frase', it.id, 'el primer inicio debe ser el comienzo de «frase»', 'inicios'));
  }
  if (!Number.isInteger(it.verbo_pos)) errs.push(err('verbo-pos-invalido', it.id, '«verbo_pos» debe ser un entero (posición 1-based del verbo conjugado)', 'verbo_pos'));
  else if (principal) {
    const esperado = okInicios && esTexto(it.inicios[0]) && it.inicios[0].trim() ? palabras(it.inicios[0]).length + 1 : 2;
    if (it.verbo_pos < 2 || it.verbo_pos > n || it.verbo_pos !== esperado) errs.push(err('verbo-pos-invalido', it.id, `en una principal el verbo va justo tras el primer inicio (posición ${esperado})`, 'verbo_pos'));
  } else if (sub && it.verbo_pos !== n) errs.push(err('verbo-pos-invalido', it.id, `en una subordinada el verbo va al final (posición ${n})`, 'verbo_pos'));
  if (it.es !== undefined && (!esTexto(it.es) || !it.es.trim())) errs.push(err('campo-vacio', it.id, '«es» (la traducción) está vacía (quítala si no hay)', 'es'));
  validarClave(it, pal, errs);
  validarVariantes(it, pal, errs);
  return errs;
}

// T4: `clave` es la palabra que se resalta. En una subordinada es su primera palabra; en una principal, un conector que une dos frases
// (und, aber, denn, oder, sondern) y entonces `verbo_clave_pos` dice dónde está el verbo de la parte que empieza con ese conector,
// contando desde la palabra siguiente a la clave (1 = la primera palabra tras la clave).
function validarClave(it, pal, errs) {
  const tieneVC = it.verbo_clave_pos !== undefined;
  if (it.clave === undefined) { if (tieneVC) errs.push(err('verbo-clave-pos-invalido', it.id, '«verbo_clave_pos» sólo va junto a «clave»', 'verbo_clave_pos')); return; }
  if (!esTexto(it.clave) || !it.clave.trim()) { errs.push(err('clave-invalida', it.id, '«clave» debe ser una palabra', 'clave')); return; }
  const k = it.clave.toLowerCase(), minus = pal.map((x) => x.toLowerCase());
  if (it.tipo === 'subordinada') {
    if (minus[0] !== k) errs.push(err('clave-invalida', it.id, 'en una subordinada la «clave» es su primera palabra', 'clave'));
    if (tieneVC) errs.push(err('verbo-clave-pos-invalido', it.id, '«verbo_clave_pos» sólo sirve con un conector en una principal', 'verbo_clave_pos'));
    return;
  }
  const i = minus.indexOf(k);
  if (!COORDINANTES.includes(k) || i < 1) { errs.push(err('clave-invalida', it.id, `en una principal la «clave» es un conector (${COORDINANTES.join(', ')}) que aparece después del comienzo de la frase`, 'clave')); return; }
  const tras = pal.length - i - 1;
  if (!Number.isInteger(it.verbo_clave_pos) || it.verbo_clave_pos < 2 || it.verbo_clave_pos > tras) errs.push(err('verbo-clave-pos-invalido', it.id, `«verbo_clave_pos» debe ser un entero entre 2 y ${Math.max(tras, 2)} (palabras tras «${it.clave}»)`, 'verbo_clave_pos'));
}

// T4: `variantes[i]` es la misma frase empezando con `inicios[i]` (la primera es `frase`). El verbo conjugado queda justo tras el inicio y,
// en las demás, el sujeto (el primer inicio) va pegado al verbo y todavía queda algo después. Todas llevan las mismas palabras.
function validarVariantes(it, pal, errs) {
  if (it.variantes === undefined) return;
  if (it.tipo === 'subordinada') { errs.push(err('variantes-en-subordinada', it.id, 'las subordinadas no llevan «variantes»', 'variantes')); return; }
  if (!Array.isArray(it.variantes) || !Array.isArray(it.inicios) || it.variantes.length !== it.inicios.length || it.variantes.some((v) => !esTexto(v))) { errs.push(err('variantes-longitud', it.id, '«variantes» debe tener un texto por cada inicio, en el mismo orden', 'variantes')); return; }
  const bolsa = (ws) => ws.map((x) => x.toLowerCase()).sort().join(' '), esperada = bolsa(pal), verbo = pal[it.verbo_pos - 1]?.toLowerCase();
  const sujeto = palabras(it.inicios[0] || '').map((x) => x.toLowerCase());
  const fin = (t) => (t.trim().match(/[.!?]$/) || [''])[0], finBase = fin(it.frase);
  it.variantes.forEach((v, i) => {
    if (i === 0) { if (v !== it.frase) errs.push(err('variante-primera-distinta', it.id, 'la primera variante debe ser exactamente «frase»', 'variantes')); return; }
    const w = palabras(v), ini = palabras(it.inicios[i]).map((x) => x.toLowerCase());
    if (w.slice(0, ini.length).map((x) => x.toLowerCase()).join(' ') !== ini.join(' ')) { errs.push(err('variante-no-empieza-con-inicio', it.id, `la variante ${i + 1} debe empezar con «${it.inicios[i]}»`, 'variantes')); return; }
    if (bolsa(w) !== esperada) { errs.push(err('variante-otras-palabras', it.id, `la variante ${i + 1} no tiene las mismas palabras que «frase»`, 'variantes')); return; }
    if (fin(v) !== finBase) { errs.push(err('variante-otra-puntuacion', it.id, `la variante ${i + 1} termina distinto que «frase»`, 'variantes')); return; }
    if (w[ini.length]?.toLowerCase() !== verbo) { errs.push(err('variante-verbo-no-segundo', it.id, `en la variante ${i + 1} el verbo «${verbo}» debe ir justo tras el inicio`, 'variantes')); return; }
    const tras = w.slice(ini.length + 1).map((x) => x.toLowerCase());
    if (tras.slice(0, sujeto.length).join(' ') !== sujeto.join(' ')) { errs.push(err('variante-sujeto-no-sigue-al-verbo', it.id, `en la variante ${i + 1} el sujeto «${it.inicios[0]}» debe ir pegado al verbo`, 'variantes')); return; }
    if (tras.length <= sujeto.length) errs.push(err('variante-sin-resto', it.id, `la variante ${i + 1} no tiene nada después del sujeto`, 'variantes'));
  });
}

// ---------- decision: {id, tema, pasos[2–3 preguntas], ejemplos[{de, es}]} ----------
export function validarDecision(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  requerido(it, 'tema', 'texto', errs);
  if (requerido(it, 'pasos', 'array', errs)) {
    if (it.pasos.length < 2 || it.pasos.length > 3) errs.push(err('pasos-fuera-de-rango', it.id, 'una rutina de decisión tiene 2–3 preguntas', 'pasos'));
    for (const p of it.pasos) if (!esTexto(p) || !p.trim().startsWith('¿') || !p.trim().endsWith('?')) errs.push(err('paso-no-es-pregunta', it.id, `«${p}» debe ser una pregunta ¿…?`, 'pasos'));
    sinJerga(it, it.pasos, errs);
  }
  ejemplosDeEs(it, 'ejemplos', errs);
  return errs;
}

// ---------- leccion: {id, tema, texto, ejemplos[{de, es}], contraste?, analogia_es?} ----------
export function validarLeccion(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  requerido(it, 'tema', 'texto', errs);
  let total = 0;
  if (requerido(it, 'texto', 'texto', errs)) {
    const frases = it.texto.split(/[.!?…]+(?:\s+|$)/).filter((x) => x.trim()).length;
    total += palabras(it.texto).length;
    if (frases > MAX_FRASES_LECCION) errs.push(err('texto-largo', it.id, `el texto tiene ${frases} frases (máximo ${MAX_FRASES_LECCION})`, 'texto'));
  }
  if (it.analogia_es !== undefined) {
    if (!esTexto(it.analogia_es) || !it.analogia_es.trim()) errs.push(err('campo-vacio', it.id, '«analogia_es» está vacía (quítala si no hay)', 'analogia_es'));
    else total += palabras(it.analogia_es).length;
  }
  if (total > MAX_PALABRAS_LECCION && !errs.some((e) => e.code === 'texto-largo')) errs.push(err('texto-largo', it.id, `${total} palabras: no cabe en ~30 s (máximo ${MAX_PALABRAS_LECCION})`, 'texto'));
  ejemplosDeEs(it, 'ejemplos', errs, { min: 1, max: 4 });
  if (it.contraste !== undefined) {
    const c = it.contraste;
    if (!Array.isArray(c) || c.length !== 2 || c.some((x) => !x || !esTexto(x.de) || !x.de.trim() || !esTexto(x.es) || !x.es.trim())) errs.push(err('contraste-incompleto', it.id, '«contraste» son exactamente 2 ejemplos {de, es}', 'contraste'));
  }
  sinJerga(it, [it.texto, it.analogia_es, ...(it.ejemplos || []).map((e) => e && e.es), ...((Array.isArray(it.contraste) ? it.contraste : []).map((e) => e && e.es))], errs);
  return errs;
}

// ---------- feedback: {id, tipo, plantilla, parametros[]} ----------
const RE_PARAM = /\{(\w+)\}/g;
export function validarFeedback(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  if (requerido(it, 'tipo', 'texto', errs) && !RE_ID.test(it.tipo)) errs.push(err('id-invalido', it.id, 'el «tipo» de error sólo admite a-z, 0-9, _ . : -', 'tipo'));
  const okPl = requerido(it, 'plantilla', 'texto', errs), okPa = requerido(it, 'parametros', 'array', errs);
  if (!okPl) return errs;
  if (lineas(it.plantilla) > 3) errs.push(err('mas-de-3-lineas', it.id, 'el feedback ocupa más de 3 líneas', 'plantilla'));
  sinJerga(it, [it.plantilla], errs);
  const usados = new Set([...it.plantilla.matchAll(RE_PARAM)].map((m) => m[1]));
  if (okPa) {
    for (const u of usados) if (!it.parametros.includes(u)) errs.push(err('parametro-no-declarado', it.id, `{${u}} no está en «parametros»`, 'parametros'));
    for (const d of it.parametros) if (!usados.has(d)) errs.push(err('parametro-sin-usar', it.id, `«${d}» se declara pero no se usa`, 'parametros'));
  }
  // DISENO P6: qué elegiste → la pregunta que decide → la forma correcta.
  for (const [p, code] of [['elegida', 'falta-elegida'], ['pregunta', 'falta-pregunta'], ['correcta', 'falta-correcta']]) {
    if (!usados.has(p)) errs.push(err(code, it.id, `la plantilla debe usar {${p}}`, 'plantilla'));
  }
  return errs;
}

/** Rellena una plantilla de feedback. Lanza si falta algún parámetro (así un hueco nunca llega a la pantalla). */
export function renderFeedback(fb, valores) {
  return fb.plantilla.replace(RE_PARAM, (_, p) => {
    if (valores == null || valores[p] === undefined || valores[p] === null) throw new Error(`falta el parámetro «${p}» del feedback ${fb.id}`);
    return String(valores[p]).normalize('NFC');
  });
}

// ---------- terminacion (T6): {id, fin, articulo, genero, fiabilidad, grupo, regla, excepciones[{de, es}], ejemplos[{de, es}], nivel} ----------
// Una terminación de la lista cerrada («-ung → die»). `excepciones` termina igual y lleva OTRO artículo (puede ir vacía). Detalle en docs/ESQUEMAS.md.
export const ARTICULOS = { m: 'der', f: 'die', n: 'das' };
export const FIABILIDADES = ['alta', 'media'];
export const MIN_EJEMPLOS_TERMINACION = 3;
const terminaCon = (de, fin) => nfc(de).trim().toLowerCase().endsWith(nfc(fin).replace(/^-/, '').toLowerCase());
const primeraPalabra = (de) => nfc(de).trim().split(/\s+/)[0].toLowerCase();

export function validarTerminacion(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  const okFin = requerido(it, 'fin', 'texto', errs);
  enumerado(it, 'genero', ['m', 'f', 'n'], errs); enumerado(it, 'fiabilidad', FIABILIDADES, errs); enumerado(it, 'nivel', NIVELES, errs);
  requerido(it, 'grupo', 'texto', errs);
  if (requerido(it, 'articulo', 'texto', errs) && ARTICULOS[it.genero] && it.articulo !== ARTICULOS[it.genero]) errs.push(err('articulo-no-concuerda', it.id, `«${it.articulo}» no es el artículo del género «${it.genero}»`, 'articulo'));
  if (okFin && !/^-\S+$/.test(it.fin)) errs.push(err('fin-sin-guion', it.id, 'la terminación se escribe con guion: «-ung»', 'fin'));
  if (requerido(it, 'regla', 'texto', errs)) {
    if (lineas(it.regla) > 3) errs.push(err('mas-de-3-lineas', it.id, 'la regla ocupa más de 3 líneas', 'regla'));
    sinJerga(it, [it.regla], errs);
  }
  if (requerido(it, 'excepciones', 'array', errs)) {
    ejemplosDeEs({ ...it, excepciones: it.excepciones.length ? it.excepciones : [{ de: '-', es: '-' }] }, 'excepciones', errs, { min: 1 });
    if (okFin && /^-\S+$/.test(it.fin)) for (const e of it.excepciones) {
      if (!e || !esTexto(e.de)) continue;
      if (!terminaCon(e.de, it.fin)) errs.push(err('excepcion-sin-terminacion', it.id, `la excepción «${e.de}» no termina en ${it.fin}`, 'excepciones'));
      else if (primeraPalabra(e.de) === it.articulo) errs.push(err('excepcion-igual', it.id, `«${e.de}» lleva el mismo artículo: no es una excepción`, 'excepciones'));
    }
  }
  ejemplosDeEs(it, 'ejemplos', errs, { min: MIN_EJEMPLOS_TERMINACION });
  if (okFin && /^-\S+$/.test(it.fin) && Array.isArray(it.ejemplos)) for (const e of it.ejemplos) {
    if (!e || !esTexto(e.de)) continue;
    if (!terminaCon(e.de, it.fin) || primeraPalabra(e.de) !== it.articulo) { errs.push(err('ejemplo-sin-terminacion', it.id, `el ejemplo «${e.de}» debe llevar «${it.articulo}» y terminar en ${it.fin}`, 'ejemplos')); break; }
  }
  sinJerga(it, [...(it.ejemplos || []).map((e) => e && e.es), ...(it.excepciones || []).map((e) => e && e.es)], errs);
  return errs;
}

// ---------- sustantivo (T6): {id, de, articulo, sustantivo, genero, es, tipo, fin?, nivel, tags[]} ----------
// `tipo`: terminacion (la terminación decide), excepcion (termina como una de la lista pero lleva otro artículo) o sin-pista (se aprende la pieza entera).
export const TIPOS_SUSTANTIVO = ['terminacion', 'excepcion', 'sin-pista'];
export function validarSustantivo(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  const okDe = requerido(it, 'de', 'texto', errs), okS = requerido(it, 'sustantivo', 'texto', errs);
  requerido(it, 'es', 'texto', errs); enumerado(it, 'genero', ['m', 'f', 'n'], errs); enumerado(it, 'tipo', TIPOS_SUSTANTIVO, errs); enumerado(it, 'nivel', NIVELES, errs); tagsOk(it, errs);
  if (requerido(it, 'articulo', 'texto', errs) && ARTICULOS[it.genero] && it.articulo !== ARTICULOS[it.genero]) errs.push(err('articulo-no-concuerda', it.id, `«${it.articulo}» no es el artículo del género «${it.genero}»`, 'articulo'));
  if (okDe && okS && nfc(it.de) !== nfc(`${it.articulo} ${it.sustantivo}`)) errs.push(err('de-no-cuadra', it.id, `«de» debe ser «${it.articulo} ${it.sustantivo}»`, 'de'));
  const conFin = it.fin !== undefined && it.fin !== null;
  if (it.tipo === 'sin-pista' && conFin) errs.push(err('sin-pista-con-fin', it.id, 'un sustantivo sin pista no declara terminación', 'fin'));
  if ((it.tipo === 'terminacion' || it.tipo === 'excepcion')) {
    if (!conFin) errs.push(err('tipo-requiere-fin', it.id, `el tipo «${it.tipo}» necesita «fin»`, 'fin'));
    else if (okS && esTexto(it.fin) && !terminaCon(it.sustantivo, it.fin)) errs.push(err('sustantivo-sin-terminacion', it.id, `«${it.sustantivo}» no termina en ${it.fin}`, 'fin'));
  }
  return errs;
}

// ---------- archivos ----------
// ---------- participio (T7): {id, de, es, lema, aux, participio, forma, prefijo?, nivel, tags[]} ----------
// La pieza de pasado: auxiliar + participio («habe gekauft», «bin gefahren»), en persona ich. `chunk` no sirve (exige caso y empieza por preposición o verbo con Dativ).
// El auxiliar sale de una LISTA CERRADA: los verbos de movimiento o de cambio de estado llevan sein; todos los demás, haben por defecto (DISENO P3).
export const VERBOS_SEIN = [
  'fahren', 'gehen', 'kommen', 'fliegen', 'bleiben', 'werden', 'sein', 'passieren', 'laufen', 'aufstehen', 'einsteigen', 'aussteigen',
  'ankommen', 'abfahren', 'umziehen', 'reisen', 'aufwachen', 'einschlafen', 'fallen', 'wandern', 'zurückkommen',
];
export const FORMAS_PARTICIPIO = ['regular', 'fuerte', 'mixto', 'separable', 'inseparable'];
const AUX_ICH = { haben: 'habe', sein: 'bin' };

export function validarParticipio(it) {
  const errs = []; if (!comunes(it, errs)) return errs;
  const okDe = requerido(it, 'de', 'texto', errs), okEs = requerido(it, 'es', 'texto', errs);
  const okLema = requerido(it, 'lema', 'texto', errs), okPart = requerido(it, 'participio', 'texto', errs);
  enumerado(it, 'aux', ['haben', 'sein'], errs); enumerado(it, 'forma', FORMAS_PARTICIPIO, errs); enumerado(it, 'nivel', NIVELES, errs);
  tagsOk(it, errs); void okEs;
  const auxOk = AUX_ICH[it.aux] !== undefined;
  if (okDe && okPart && (!auxOk || nfc(it.de) !== `${AUX_ICH[it.aux]} ${nfc(it.participio)}`)) errs.push(err('pieza-no-es-aux-participio', it.id, `la pieza debe ser «${auxOk ? AUX_ICH[it.aux] : 'habe/bin'} + participio», sin hueco ni puntuación`, 'de'));
  if (okLema && auxOk && (it.aux === 'sein') !== VERBOS_SEIN.includes(nfc(it.lema))) errs.push(err('aux-contra-lista', it.id, `«${it.lema}» ${it.aux === 'sein' ? 'no está' : 'está'} en la lista cerrada de verbos con sein`, 'aux'));
  if (okLema && okPart && FORMAS_PARTICIPIO.includes(it.forma)) {
    const l = nfc(it.lema), p = nfc(it.participio);
    if (it.forma === 'separable') {
      if (!requerido(it, 'prefijo', 'texto', errs)) { /* ya avisado */ }
      else if (!l.startsWith(nfc(it.prefijo)) || !p.startsWith(`${nfc(it.prefijo)}ge`)) errs.push(err('ge-incorrecto', it.id, 'un separable lleva ge- entre el prefijo y la raíz (ein·ge·kauft)', 'participio'));
    } else if (it.forma === 'inseparable') {
      if (p.startsWith('ge') && !l.startsWith('ge')) errs.push(err('ge-incorrecto', it.id, 'un inseparable no lleva ge-', 'participio'));
    } else if (!p.startsWith('ge')) errs.push(err('ge-incorrecto', it.id, 'regulares, fuertes y mixtos llevan ge- al principio', 'participio'));
    if (['regular', 'mixto'].includes(it.forma) && !p.endsWith('t')) errs.push(err('terminacion-incorrecta', it.id, 'regulares y mixtos terminan en -t', 'participio'));
    if (it.forma === 'fuerte' && !p.endsWith('en')) errs.push(err('terminacion-incorrecta', it.id, 'los fuertes terminan en -en', 'participio'));
  }
  return errs;
}

export const VALIDADORES = { chunk: validarChunk, frame: validarFrame, orden: validarOrden, decision: validarDecision, leccion: validarLeccion, feedback: validarFeedback, terminacion: validarTerminacion, sustantivo: validarSustantivo, participio: validarParticipio };

/** Valida un archivo de contenido nuevo: {kind, version, tema, items[]}. */
export function validarArchivo(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return [err('archivo-invalido', null, 'el archivo no es un objeto')];
  if (!Number.isInteger(doc.version) || doc.version < 1) return [err('version-invalida', null, '«version» debe ser un entero ≥ 1', 'version')];
  const v = VALIDADORES[doc.kind];
  if (!v) return [err('kind-desconocido', null, `«kind» desconocido: ${doc.kind}`, 'kind')];
  if (!esTexto(doc.tema) || !doc.tema.trim()) return [err('campo-faltante', null, 'falta «tema»', 'tema')];
  if (!Array.isArray(doc.items)) return [err('tipo-invalido', null, '«items» debe ser una lista', 'items')];
  if (!doc.items.length) return [err('archivo-vacio', null, 'el archivo no tiene ítems', 'items')];
  const errs = [], ids = new Set();
  for (const it of doc.items) {
    errs.push(...v(it));
    if (it && it.id) { if (ids.has(it.id)) errs.push(err('id-repetido', it.id, 'id repetido en el archivo')); ids.add(it.id); }
  }
  return errs;
}
