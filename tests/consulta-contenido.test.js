// T10 · B/C: la Consulta única reúne TODAS las lecciones, sin jerga ni etiquetas de origen, en NFC, con el esquema de lección (≤ 30 s).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validarArchivo, validarLeccion, MAX_PALABRAS_LECCION } from '../src/contenido/esquemas.js';
import { armar } from '../src/consulta/indice.js';
import { TEMAS_PUBLICOS } from '../tools/build-site.js';
import { CONTENIDO, leerDoc } from './helpers.js';

const indice = leerDoc('consulta/indice.json');
const docs = indice.archivos.map((a) => ({ a, d: leerDoc(a) }));
const lecciones = docs.flatMap(({ d }) => d.items);
const mapa = armar(indice, lecciones);
// Lo que NO debe verse jamás: jerga heredada y etiquetas de origen (los códigos viven sólo en los datos).
const PROHIBIDO = /MEMORY|Satzklammer|\btrigger\b|BAU ES UM|\bGA-\d|\bA[12]-\d\d|\bB1-\d\d|Das Leben|Grammatik aktiv|\bclase \d|según el libro|el libro dice|Klett|Hueber|Hueber/i;
const textos = (l) => [l.texto, l.analogia_es, ...(l.ejemplos || []).flatMap((e) => [e.de, e.es]), ...(l.contraste || []).flatMap((e) => [e.de, e.es])].filter(Boolean);

test('el índice de la consulta es coherente: cada lección existe, en un solo grupo, y ninguna queda fuera', () => {
  assert.deepEqual(mapa.faltan, [], 'ids del índice sin lección');
  assert.deepEqual(mapa.dobles, [], 'lecciones en dos grupos');
  assert.deepEqual(mapa.repetidas, [], 'ids de lección repetidos');
  assert.deepEqual(mapa.sinGrupo, [], 'lecciones que no aparecen en la consulta');
  for (const g of indice.grupos) { assert.ok(g.titulo && g.detalle && g.lecciones.length, g.id); for (const l of g.lecciones) assert.ok(l.titulo.length >= 6 && l.titulo.length <= 45, `título de ${l.id}`); }
});
test('todo tema público con ejercicios tiene su lección en la consulta', () => {
  const temas = TEMAS_PUBLICOS.filter((t) => t !== 'consulta');
  for (const t of temas) {
    const f = path.join(CONTENIDO, t, 'leccion.json'); assert.ok(fs.existsSync(f), `${t} no tiene leccion.json`);
    assert.ok(indice.archivos.includes(`${t}/leccion.json`), `${t}/leccion.json no está en la consulta`);
  }
});
test('todas las lecciones validan (≤ 4 frases, ≤ 90 palabras ≈ 30 s, ejemplos con traducción) y están en NFC', () => {
  for (const { a, d } of docs) {
    assert.deepEqual(validarArchivo(d), [], a);
    for (const l of d.items) {
      assert.deepEqual(validarLeccion(l), [], l.id);
      const t = textos(l).join('\n'); assert.equal(t, t.normalize('NFC'), `${l.id} no está en NFC`);
      const n = (l.texto + ' ' + (l.analogia_es || '')).split(/\s+/).filter(Boolean).length; assert.ok(n <= MAX_PALABRAS_LECCION, `${l.id}: ${n} palabras`);
    }
  }
});
test('sin jerga heredada ni etiquetas de origen en ninguna lección, ni en el feedback y las rutinas de Preposiciones y Orden', () => {
  for (const l of lecciones) for (const t of textos(l)) assert.ok(!PROHIBIDO.test(t), `${l.id}: «${t.slice(0, 60)}»`);
  for (const tema of ['preposiciones', 'orden']) for (const f of ['feedback', 'decision']) for (const it of leerDoc(`${tema}/${f}.json`).items) {
    const t = JSON.stringify(it); assert.ok(!PROHIBIDO.test(t), `${tema}/${f} ${it.id}`);
  }
});
test('el alemán de los ejemplos va siempre con traducción en español y no se mezcla con español de España', () => {
  const ESPANA = /\b(vosotros|vosotras|coche|ordenador|móvil|billete|zumo|gafas|piso)\b/i;
  for (const l of lecciones) {
    for (const e of [...l.ejemplos, ...(l.contraste || [])]) { assert.ok(e.de.trim() && e.es.trim(), l.id); assert.ok(!ESPANA.test(e.es), `${l.id}: «${e.es}»`); }
    for (const t of [l.texto, l.analogia_es].filter(Boolean)) assert.ok(!ESPANA.test(t), `${l.id}: español de España en el texto`);
  }
});
