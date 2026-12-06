// Esquemas de contenido de DISENO §4: cada validador acepta lo correcto y rechaza cada error con su código.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validarChunk, validarFrame, validarOrden, validarDecision, validarLeccion, validarFeedback,
  renderFeedback, validarArchivo, VALIDADORES, JERGA_PROHIBIDA,
} from '../src/contenido/esquemas.js';

const codigos = (errs) => errs.map((e) => e.code).sort();
const sin = (obj, ...claves) => { const o = { ...obj }; claves.forEach((k) => delete o[k]); return o; };

// ---------- chunk ----------
const CHUNK = { id: 'prep-mit-dem-bus', de: 'mit dem Bus', es: 'en autobús', prep: 'mit', caso: 'Dat', genero: 'm', nivel: 'A1', tags: ['dativ', 'transporte'] };
test('chunk válido', () => { assert.deepEqual(validarChunk(CHUNK), []); });
test('chunk: genero es opcional', () => { assert.deepEqual(validarChunk(sin(CHUNK, 'genero')), []); });
test('chunk: contracción (zum Arzt) se acepta si la pieza empieza por ella', () => {
  assert.deepEqual(validarChunk({ ...CHUNK, id: 'prep-zum-arzt', de: 'zum Arzt', es: 'al médico', prep: 'zum', genero: 'm' }), []);
});
test('chunk: errores', () => {
  assert.deepEqual(codigos(validarChunk(sin(CHUNK, 'es'))), ['campo-faltante']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, caso: 'Nom' })), ['valor-invalido']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, nivel: 'C2' })), ['valor-invalido']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, genero: 'x' })), ['valor-invalido']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, de: 'dem Bus', prep: 'mit' })), ['pieza-sin-prep']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, de: 'mit dem ___' })), ['hueco-en-pieza']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, de: 'mit dem Bus.' })), ['pieza-con-puntuacion']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, id: 'Mit Dem Bus' })), ['id-invalido']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, tags: 'dativ' })), ['tipo-invalido']);
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, tags: ['a', 'a'] })), ['tags-repetidos']);
});
test('chunk: texto en NFD se rechaza (una diéresis perdida es un error)', () => {
  const de = 'für dich'.normalize('NFD');
  assert.notEqual(de, 'für dich');
  assert.deepEqual(codigos(validarChunk({ ...CHUNK, id: 'prep-fuer-dich', de, prep: 'für', caso: 'Akk' })), ['no-nfc']);
  assert.deepEqual(validarChunk({ ...CHUNK, id: 'prep-fuer-dich', de: 'für dich', prep: 'für', caso: 'Akk' }), []);
});

// ---------- frame (molde) ----------
const FRAME = {
  id: 'molde-mit', plantilla: 'Ich fahre mit ___', nivel: 'A1', caso: 'Dat',
  huecos: [{ respuesta: 'dem Bus', es: 'Voy en autobús' }, { respuesta: 'dem Zug', es: 'Voy en tren', distractores: ['den Zug'] }],
  nota: 'Con «mit» siempre dativo: mit dem Bus, mit der Bahn, mit dem Kind, mit den Kindern.',
};
test('frame válido', () => { assert.deepEqual(validarFrame(FRAME), []); });
test('frame: errores', () => {
  assert.deepEqual(codigos(validarFrame({ ...FRAME, plantilla: 'Ich fahre mit' })), ['plantilla-hueco-invalido']);
  assert.deepEqual(codigos(validarFrame({ ...FRAME, plantilla: 'Ich ___ mit ___' })), ['plantilla-hueco-invalido']);
  assert.deepEqual(codigos(validarFrame({ ...FRAME, huecos: [FRAME.huecos[0]] })), ['pocos-huecos']);
  assert.deepEqual(codigos(validarFrame({ ...FRAME, huecos: [FRAME.huecos[0], { ...FRAME.huecos[0] }] })), ['hueco-repetido']);
  assert.deepEqual(codigos(validarFrame({ ...FRAME, huecos: [FRAME.huecos[0], { respuesta: 'dem Zug', es: 'x', distractores: ['dem Zug'] }] })), ['distractor-es-respuesta']);
  assert.deepEqual(codigos(validarFrame({ ...FRAME, huecos: [FRAME.huecos[0], { respuesta: 'dem Zug' }] })), ['campo-faltante']);
  assert.deepEqual(codigos(validarFrame(sin(FRAME, 'nota'))), ['campo-faltante']);
  assert.deepEqual(codigos(validarFrame({ ...FRAME, nota: 'a\nb\nc\nd' })), ['mas-de-3-lineas']);
});

// ---------- orden ----------
const ORDEN = { id: 'orden-heute-arbeite', frase: 'Ich arbeite heute im Büro.', tipo: 'principal', inicios: ['Ich', 'Heute', 'Im Büro'], verbo_pos: 2, nivel: 'A1' };
test('orden principal válido', () => { assert.deepEqual(validarOrden(ORDEN), []); });
test('orden subordinada válida (verbo al final, conjunción al inicio)', () => {
  assert.deepEqual(validarOrden({ id: 'orden-weil-muede', frase: 'weil ich müde bin', tipo: 'subordinada', inicios: [], verbo_pos: 4, nivel: 'A1' }), []);
});
test('orden: errores', () => {
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, tipo: 'oracion' })), ['valor-invalido']);
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, inicios: ['Ich', 'Heute'] })), ['inicios-fuera-de-rango']);
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, inicios: ['Ich', 'Heute', 'Morgen'] })), ['inicio-no-esta-en-frase']);
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, inicios: ['Heute', 'Ich', 'Im Büro'] })), ['primer-inicio-no-abre-la-frase']);
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, inicios: ['Ich', 'Ich', 'Heute'] })), ['inicios-repetidos']);
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, verbo_pos: 1 })), ['verbo-pos-invalido']);
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, verbo_pos: 9 })), ['verbo-pos-invalido']);
  assert.deepEqual(codigos(validarOrden({ id: 'o', frase: 'ich bin müde', tipo: 'subordinada', inicios: [], verbo_pos: 3, nivel: 'A1' })), ['subordinada-sin-conjuncion']);
  assert.deepEqual(codigos(validarOrden({ id: 'o', frase: 'weil ich müde bin', tipo: 'subordinada', inicios: [], verbo_pos: 2, nivel: 'A1' })), ['verbo-pos-invalido']);
  assert.deepEqual(codigos(validarOrden({ ...ORDEN, frase: 'Ich arbeite heute im Büro' })), ['frase-sin-punto-final']);
});

test('orden: «als/bis/seit/während» sólo valen como conjunción con sujeto; preguntas no son subordinadas', () => {
  const o = (frase, verbo_pos) => ({ id: 'o', frase, tipo: 'subordinada', inicios: [], verbo_pos, nivel: 'B1' });
  assert.deepEqual(validarOrden(o('als ich jung war', 4)), []);
  assert.deepEqual(validarOrden(o('bis er kommt', 3)), []);
  assert.deepEqual(codigos(validarOrden(o('bis Freitag', 2))), ['subordinada-sin-conjuncion']);
  assert.deepEqual(codigos(validarOrden(o('während des Films', 3))), ['subordinada-sin-conjuncion']);
  assert.deepEqual(codigos(validarOrden(o('wo er wohnt', 3))), ['subordinada-sin-conjuncion']);
});

// ---------- decision ----------
const DECISION = {
  id: 'decision-prep-caso', tema: 'preposiciones',
  pasos: ['¿Qué función tiene la palabra: lugar, destino, medio?', '¿Qué preposición manda?', '¿Qué género tiene el sustantivo?'],
  ejemplos: [{ de: 'Ich fahre mit dem Bus.', es: 'Voy en autobús.' }],
};
test('decision válida', () => { assert.deepEqual(validarDecision(DECISION), []); });
test('decision: errores', () => {
  assert.deepEqual(codigos(validarDecision({ ...DECISION, pasos: ['¿Una sola?'] })), ['pasos-fuera-de-rango']);
  assert.deepEqual(codigos(validarDecision({ ...DECISION, pasos: ['a', 'b', 'c', 'd'] })), ['pasos-fuera-de-rango', 'paso-no-es-pregunta', 'paso-no-es-pregunta', 'paso-no-es-pregunta', 'paso-no-es-pregunta'].sort());
  assert.deepEqual(codigos(validarDecision({ ...DECISION, pasos: ['Qué función', '¿Qué preposición?'] })), ['paso-no-es-pregunta']);
  assert.deepEqual(codigos(validarDecision({ ...DECISION, ejemplos: [] })), ['sin-ejemplos']);
  assert.deepEqual(codigos(validarDecision({ ...DECISION, ejemplos: [{ de: 'Ich fahre mit dem Bus.' }] })), ['campo-faltante']);
});

// ---------- leccion ----------
const LECCION = {
  id: 'leccion-mit', tema: 'preposiciones',
  texto: 'Después de «mit» siempre va el dativo. Piensa en la pieza entera: «mit dem Bus», no «mit» y «Bus» por separado.',
  ejemplos: [{ de: 'Ich fahre mit dem Bus.', es: 'Voy en autobús.' }],
  contraste: [{ de: 'Ich gehe ins Kino.', es: 'Voy al cine (destino).' }, { de: 'Ich bin im Kino.', es: 'Estoy en el cine (lugar).' }],
  analogia_es: 'Piensa en «mit dem» como una sola pieza.',
};
test('leccion válida (y contraste/analogía son opcionales)', () => {
  assert.deepEqual(validarLeccion(LECCION), []);
  assert.deepEqual(validarLeccion(sin(LECCION, 'contraste', 'analogia_es')), []);
});
test('leccion: errores', () => {
  assert.deepEqual(codigos(validarLeccion({ ...LECCION, texto: 'Uno. Dos. Tres. Cuatro. Cinco.' })), ['texto-largo']);
  assert.deepEqual(codigos(validarLeccion({ ...LECCION, texto: 'palabra '.repeat(100) + '.' })), ['texto-largo']);
  assert.deepEqual(codigos(validarLeccion({ ...LECCION, ejemplos: [] })), ['sin-ejemplos']);
  assert.deepEqual(codigos(validarLeccion({ ...LECCION, contraste: [LECCION.contraste[0]] })), ['contraste-incompleto']);
  assert.deepEqual(codigos(validarLeccion({ ...LECCION, analogia_es: '' })), ['campo-vacio']);
});
test('leccion: sin jerga heredada', () => {
  for (const j of JERGA_PROHIBIDA) {
    assert.deepEqual(codigos(validarLeccion({ ...LECCION, texto: `Esto es un ${j} importante.` })), ['jerga'], j);
  }
  assert.ok(JERGA_PROHIBIDA.includes('Satzklammer') && JERGA_PROHIBIDA.includes('MEMORY') && JERGA_PROHIBIDA.includes('trigger'));
});

// ---------- feedback ----------
const FEEDBACK = {
  id: 'fb-prep-caso', tipo: 'prep-caso-equivocado',
  plantilla: 'Elegiste «{elegida}»: {porque}.\nLa pregunta que decide: {pregunta}\nCorrecto: «{correcta}».',
  parametros: ['elegida', 'porque', 'pregunta', 'correcta'],
};
test('feedback válido y render', () => {
  assert.deepEqual(validarFeedback(FEEDBACK), []);
  const t = renderFeedback(FEEDBACK, { elegida: 'mit den Bus', porque: 'después de «mit» va dativo', pregunta: '¿qué preposición manda?', correcta: 'mit dem Bus' });
  assert.equal(t, 'Elegiste «mit den Bus»: después de «mit» va dativo.\nLa pregunta que decide: ¿qué preposición manda?\nCorrecto: «mit dem Bus».');
});
test('feedback: render exige todos los parámetros', () => {
  assert.throws(() => renderFeedback(FEEDBACK, { elegida: 'x' }), /porque/);
});
test('feedback: errores', () => {
  assert.deepEqual(codigos(validarFeedback({ ...FEEDBACK, parametros: ['elegida', 'pregunta', 'correcta'] })), ['parametro-no-declarado']);
  assert.deepEqual(codigos(validarFeedback({ ...FEEDBACK, parametros: [...FEEDBACK.parametros, 'sobra'] })), ['parametro-sin-usar']);
  assert.deepEqual(codigos(validarFeedback({ ...FEEDBACK, plantilla: 'Elegiste «{elegida}». Correcto: «{correcta}».', parametros: ['elegida', 'correcta'] })), ['falta-pregunta']);
  assert.deepEqual(codigos(validarFeedback({ ...FEEDBACK, plantilla: 'Mal. La pregunta: {pregunta}. Correcto: {correcta}.', parametros: ['pregunta', 'correcta'] })), ['falta-elegida']);
  assert.deepEqual(codigos(validarFeedback({ ...FEEDBACK, plantilla: 'Elegiste {elegida}. {pregunta}', parametros: ['elegida', 'pregunta'] })), ['falta-correcta']);
  assert.deepEqual(codigos(validarFeedback({ ...FEEDBACK, plantilla: FEEDBACK.plantilla + '\nuna\ncuatro' })), ['mas-de-3-lineas']);
  assert.deepEqual(codigos(validarFeedback({ ...FEEDBACK, tipo: 'Prep Caso' })), ['id-invalido']);
});

// ---------- archivos ----------
const doc = (kind, items, extra = {}) => ({ kind, version: 1, tema: 'preposiciones', items, ...extra });
test('archivo: cada kind se valida con su esquema', () => {
  assert.deepEqual(validarArchivo(doc('chunk', [CHUNK])), []);
  assert.deepEqual(validarArchivo(doc('frame', [FRAME])), []);
  assert.deepEqual(validarArchivo(doc('orden', [ORDEN])), []);
  assert.deepEqual(validarArchivo(doc('decision', [DECISION])), []);
  assert.deepEqual(validarArchivo(doc('leccion', [LECCION])), []);
  assert.deepEqual(validarArchivo(doc('feedback', [FEEDBACK])), []);
  assert.deepEqual(Object.keys(VALIDADORES).sort(), ['chunk', 'decision', 'feedback', 'frame', 'leccion', 'orden', 'participio', 'sustantivo', 'terminacion']);
});
test('archivo: errores de envoltura', () => {
  assert.deepEqual(codigos(validarArchivo(sin(doc('chunk', [CHUNK]), 'version'))), ['version-invalida']);
  assert.deepEqual(codigos(validarArchivo({ ...doc('chunk', [CHUNK]), version: 0 })), ['version-invalida']);
  assert.deepEqual(codigos(validarArchivo({ ...doc('chunk', [CHUNK]), kind: 'nada' })), ['kind-desconocido']);
  assert.deepEqual(codigos(validarArchivo(sin(doc('chunk', [CHUNK]), 'tema'))), ['campo-faltante']);
  assert.deepEqual(codigos(validarArchivo(doc('chunk', [CHUNK, CHUNK]))), ['id-repetido']);
  assert.deepEqual(codigos(validarArchivo(doc('chunk', []))), ['archivo-vacio']);
  assert.deepEqual(codigos(validarArchivo(doc('chunk', [{ ...CHUNK, caso: 'x' }]))), ['valor-invalido']);
});
test('archivo: los errores llevan el id del ítem y el archivo no se lee si no es objeto', () => {
  const e = validarArchivo(doc('chunk', [{ ...CHUNK, caso: 'x' }]));
  assert.equal(e[0].id, CHUNK.id);
  assert.deepEqual(codigos(validarArchivo(null)), ['archivo-invalido']);
});

// ---------- orden (T4): traducción, palabra clave y variantes ----------
// `es` = traducción de la frase; `clave` = palabra que se resalta; `variantes[i]` = la misma frase empezando con `inicios[i]`.
const ORD4 = {
  id: 'or-t4', frase: 'Ich fahre morgen mit dem Bus.', es: 'Mañana voy en micro.', tipo: 'principal', nivel: 'A1', verbo_pos: 2,
  inicios: ['Ich', 'Morgen', 'Mit dem Bus'],
  variantes: ['Ich fahre morgen mit dem Bus.', 'Morgen fahre ich mit dem Bus.', 'Mit dem Bus fahre ich morgen.'],
};
const CON4 = {
  id: 'or-t4-con', frase: 'Ich bleibe heute zu Hause, denn ich bin krank.', es: 'Hoy me quedo en casa, porque estoy enfermo.', tipo: 'principal', nivel: 'A2', verbo_pos: 2,
  inicios: ['Ich', 'Heute', 'Zu Hause'], clave: 'denn', verbo_clave_pos: 2,
  variantes: ['Ich bleibe heute zu Hause, denn ich bin krank.', 'Heute bleibe ich zu Hause, denn ich bin krank.', 'Zu Hause bleibe ich heute, denn ich bin krank.'],
};
test('orden T4: principal con variantes, conector con clave y subordinada con clave y traducción son válidos', () => {
  assert.deepEqual(validarOrden(ORD4), []);
  assert.deepEqual(validarOrden(CON4), []);
  assert.deepEqual(validarOrden({ id: 'o', frase: 'weil ich müde bin', es: 'porque estoy cansado', clave: 'weil', tipo: 'subordinada', inicios: [], verbo_pos: 4, nivel: 'A1' }), []);
});
test('orden T4: «es», «clave» y «variantes» siguen siendo opcionales (los datos anteriores no se rompen)', () => {
  assert.deepEqual(validarOrden(sin(ORD4, 'es', 'variantes')), []);
});
test('orden T4: «es» no puede estar vacía', () => {
  assert.deepEqual(codigos(validarOrden({ ...ORD4, es: '  ' })), ['campo-vacio']);
});
test('orden T4: variantes — longitud, primera, inicio, mismas palabras, verbo 2.º y sujeto tras el verbo', () => {
  assert.deepEqual(codigos(validarOrden({ ...ORD4, variantes: ORD4.variantes.slice(0, 2) })), ['variantes-longitud']);
  assert.deepEqual(codigos(validarOrden({ ...ORD4, variantes: ['Ich fahre morgen mit dem Auto.', ...ORD4.variantes.slice(1)] })), ['variante-primera-distinta']);
  assert.deepEqual(codigos(validarOrden({ ...ORD4, variantes: [ORD4.variantes[0], 'Heute fahre ich mit dem Bus.', ORD4.variantes[2]] })), ['variante-no-empieza-con-inicio']);
  assert.deepEqual(codigos(validarOrden({ ...ORD4, variantes: [ORD4.variantes[0], 'Morgen fahre ich mit dem Auto.', ORD4.variantes[2]] })), ['variante-otras-palabras']);
  assert.deepEqual(codigos(validarOrden({ ...ORD4, variantes: [ORD4.variantes[0], 'Morgen ich fahre mit dem Bus.', ORD4.variantes[2]] })), ['variante-verbo-no-segundo']);
  assert.deepEqual(codigos(validarOrden({ ...ORD4, variantes: [ORD4.variantes[0], 'Morgen fahre mit dem Bus ich.', ORD4.variantes[2]] })), ['variante-sujeto-no-sigue-al-verbo']);
  assert.deepEqual(codigos(validarOrden({ ...ORD4, variantes: [ORD4.variantes[0], ORD4.variantes[1], 'Mit dem Bus fahre ich morgen?'] })), ['variante-otra-puntuacion']);
});
test('orden T4: una variante necesita algo después del sujeto (si no, «sin inversión» y «verbo final» serían iguales)', () => {
  const o = { ...ORD4, inicios: ['Ich', 'Morgen', 'Morgen mit dem Bus'], variantes: [ORD4.frase, ORD4.variantes[1], 'Morgen mit dem Bus fahre ich.'] };
  assert.deepEqual(codigos(validarOrden(o)), ['variante-sin-resto']);
});
test('orden T4: las subordinadas no llevan variantes', () => {
  assert.deepEqual(codigos(validarOrden({ id: 'o', frase: 'weil ich müde bin', tipo: 'subordinada', inicios: [], verbo_pos: 4, nivel: 'A1', variantes: [] })), ['variantes-en-subordinada']);
});
test('orden T4: clave — en subordinada es su primera palabra; en principal es un conector que une frases (und, aber, denn, oder, sondern)', () => {
  const sub = { id: 'o', frase: 'weil ich müde bin', tipo: 'subordinada', inicios: [], verbo_pos: 4, nivel: 'A1' };
  assert.deepEqual(codigos(validarOrden({ ...sub, clave: 'dass' })), ['clave-invalida']);
  assert.deepEqual(codigos(validarOrden({ ...CON4, clave: 'weil' })), ['clave-invalida']);
  assert.deepEqual(codigos(validarOrden({ ...CON4, clave: 'aber' })), ['clave-invalida']);   // no aparece en la frase
  assert.deepEqual(codigos(validarOrden({ ...ORD4, clave: 'denn' })), ['clave-invalida']);
});
test('orden T4: verbo_clave_pos — obligatorio con clave en principal, entero dentro de la parte tras la clave y sólo ahí', () => {
  assert.deepEqual(codigos(validarOrden(sin(CON4, 'verbo_clave_pos'))), ['verbo-clave-pos-invalido']);
  assert.deepEqual(codigos(validarOrden({ ...CON4, verbo_clave_pos: 1 })), ['verbo-clave-pos-invalido']);
  assert.deepEqual(codigos(validarOrden({ ...CON4, verbo_clave_pos: 9 })), ['verbo-clave-pos-invalido']);
  assert.deepEqual(codigos(validarOrden({ ...ORD4, verbo_clave_pos: 2 })), ['verbo-clave-pos-invalido']);
});
test('orden T4: un conector sin nada detrás no es válido', () => {
  assert.deepEqual(codigos(validarOrden({ ...CON4, frase: 'Ich bleibe heute zu Hause, denn.', inicios: ['Ich', 'Heute', 'Zu Hause'], variantes: undefined })), ['verbo-clave-pos-invalido']);
});
