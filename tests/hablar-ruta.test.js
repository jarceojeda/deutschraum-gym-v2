// T8 · qué se dice, cómo se autoevalúa y qué queda registrado. Reutiliza las frases de Piezas, Moldes y Pasado sin duplicar contenido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { frase, itemsHablar, respuestaMotor, elegirSilencio, NIVELES, TAM_SERIE } from '../src/hablar/ruta.js';
import { crearRegistro, MAX_DIAS } from '../src/hablar/registro.js';
import { cargarPreposiciones, cargarMoldes, cargarPasado } from '../src/ui/contenido.js';
import { leerDoc } from './helpers.js';
import { TEMAS } from '../src/mazo/mazo.js';
import { validarArchivo } from '../src/contenido/esquemas.js';

const leer = async (ruta) => leerDoc(ruta.replace('content/', ''));
const piezas = (await cargarPreposiciones({ cargar: leer })).ejercicios, moldes = await cargarMoldes({ cargar: leer }), pasado = await cargarPasado({ cargar: leer });
const fuentes = { piezas, moldes: { donde: moldes.donde, conectores: moldes.conectores }, pasado: { ejercicios: pasado.ejercicios, moldes: moldes.pasado } };

test('frase: el hueco va lleno, en NFC, sin «___» ni espacios dobles', () => {
  assert.equal(frase({ prompt: 'Ich komme ___.', answer: 'aus der Schweiz' }), 'Ich komme aus der Schweiz.');
  assert.equal(frase({ prompt: 'Ich bin ___.', answer: 'Müller' }), 'Ich bin Müller.');
});

test('itemsHablar: las tres entradas reutilizan los ejercicios existentes (mismos ids), todos con frase completa y traducción', () => {
  for (const origen of ['piezas', 'moldes', 'pasado']) {
    const its = itemsHablar(origen, fuentes); assert.ok(its.length >= 60, `${origen}: ${its.length}`);
    for (const it of its) {
      assert.equal(it.type, 'cloze'); const f = frase(it);
      assert.ok(!f.includes('___') && f === f.normalize('NFC') && !/\s{2,}/.test(f), it.id);
      assert.ok(it.translation && it.translation.trim(), it.id + ' sin traducción');
    }
    assert.equal(new Set(its.map((i) => i.id)).size, its.length, 'ids únicos');
  }
  const ids = new Set([...piezas, ...moldes.donde, ...moldes.conectores, ...pasado.ejercicios, ...moldes.pasado].map((i) => i.id));
  for (const o of ['piezas', 'moldes', 'pasado']) for (const it of itemsHablar(o, fuentes)) assert.ok(ids.has(it.id), 'el contenido no se duplica: ' + it.id);
  assert.deepEqual(itemsHablar('piezas', fuentes).map((i) => i.id), piezas.map((i) => i.id));
  assert.ok(itemsHablar('moldes', fuentes).length === moldes.donde.length + moldes.conectores.length);
  assert.throws(() => itemsHablar('xyz', fuentes), /origen/);
});

test('respuestaMotor: «solo» y «esfuerzo» entregan la respuesta correcta; «no» una opción equivocada que existe', () => {
  assert.deepEqual(NIVELES, ['solo', 'esfuerzo', 'no']);
  for (const it of itemsHablar('piezas', fuentes).slice(0, 20)) {
    assert.equal(respuestaMotor(it, 'solo'), it.answer); assert.equal(respuestaMotor(it, 'esfuerzo'), it.answer);
    const mala = respuestaMotor(it, 'no'); assert.ok(it.options.includes(mala) && mala !== it.answer && !(it.accept || []).includes(mala));
  }
  assert.throws(() => respuestaMotor(piezas[0], 'tal vez'), /nivel/);
});

test('elegirSilencio: TAM_SERIE frases distintas, primero las que costaron o nunca se dijeron; mismo resultado con la misma semilla', () => {
  const its = itemsHablar('piezas', fuentes), reg = { [its[0].id]: { no: 2, solo: [], esf: 0, n: 2 }, [its[1].id]: { no: 0, solo: ['2026-01-01'], esf: 0, n: 1 } };
  const a = elegirSilencio(its, reg, 7), b = elegirSilencio(its, reg, 7);
  assert.equal(a.length, TAM_SERIE); assert.deepEqual(a.map((i) => i.id), b.map((i) => i.id)); assert.equal(new Set(a.map((i) => i.id)).size, TAM_SERIE);
  assert.equal(a[0].id, its[0].id, 'la que no te salió va primero'); assert.ok(!a.slice(0, 3).some((i) => i.id === its[1].id), 'la que ya te salió sola no va a la cabeza');
  assert.equal(elegirSilencio(its.slice(0, 3), {}, 1).length, 3);
});

test('registro: cuenta cada nivel, los días distintos de «solo», sobrevive a reabrir y NUNCA habla de «dominado»', async () => {
  const idb = new IDBFactory(); let t = Date.parse('2026-03-01T10:00:00'); const almacen = await abrirDB({ idb });
  let r = await crearRegistro({ almacen, ahora: () => t });
  await r.anotar('a', 'solo'); await r.anotar('a', 'solo'); t += 86400000; await r.anotar('a', 'solo'); await r.anotar('a', 'esfuerzo'); await r.anotar('b', 'no');
  const s = r.resumen(['a', 'b', 'c']);
  assert.deepEqual({ solo: s.solo, esfuerzo: s.esfuerzo, no: s.no, intentos: s.intentos, diasSolo: s.diasSolo, frases: s.frases }, { solo: 3, esfuerzo: 1, no: 1, intentos: 5, diasSolo: 2, frases: 2 });
  assert.ok(!/domin/i.test(JSON.stringify(s)), 'sin evidencia medida no hay «dominado» (P11)');
  r = await crearRegistro({ almacen, ahora: () => t }); assert.equal(r.resumen(['a']).solo, 3, 'persiste en IndexedDB');
  assert.deepEqual(Object.keys(await almacen.get('hablar:registro')).sort(), ['a', 'b']);
  assert.throws(() => r.anotar('a', 'tal vez'), /nivel/);
  for (let i = 0; i < MAX_DIAS + 5; i++) { t += 86400000; await r.anotar('z', 'solo'); }
  assert.ok((await almacen.get('hablar:registro')).z.solo.length <= MAX_DIAS, 'la lista de días no crece sin fin');
});

test('mazo: «Hablar» es un tema propio y la lección nueva valida con el esquema', () => {
  assert.equal(TEMAS.hablar, 'Hablar');
  assert.deepEqual(validarArchivo(leerDoc('hablar/leccion.json')), []);
});
