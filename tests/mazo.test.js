// T6 · Mazo personal (DISEÑO P9): lo que fallas forma un mazo propio con repaso espaciado y una frase tuya por tarjeta.
// DECISIÓN: se REUTILIZA el motor (clave dg.mazo: repaso espaciado, tiempos, «dominada» sólo con evidencia); aparte sólo van las tarjetas
// (`mazo:items`), tus frases (`mazo:notas`) y de dónde vino cada una (`mazo:origen`). Todo en IndexedDB, así entra solo en la copia de seguridad.
// Pruebas escritas ANTES que src/mazo/mazo.js y vistas fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { IDBFactory } from 'fake-indexeddb';
import { abrirDB } from '../src/storage/index.js';
import { exportar, importar } from '../src/storage/backup.js';
import { crearMazo, seleccionarRepaso, TAM_REPASO, MAX_NOTA } from '../src/mazo/mazo.js';
import { leerDoc } from './helpers.js';

const genero = leerDoc('genero/ejercicios.json').items, piezas = leerDoc('preposiciones/ejercicios.json').items;
const WOHNUNG = genero.find((e) => e.id === 'ge-t-ung-wohnung'), BUS = piezas[0];
const T0 = new Date(2026, 0, 10, 12).getTime(), DIA = 86400000;
const reloj = () => { let t = T0; return { now: () => t, advance: (ms) => { t += ms; } }; };

async function nuevo(idb = new IDBFactory(), clock = reloj()) {
  const almacen = await abrirDB({ idb }), mazo = await crearMazo({ almacen, ahora: clock.now, semilla: 5 });
  return { idb, almacen, mazo, clock };
}
/** Responde una tarjeta (una sesión de un solo ítem) tardando `ms`. */
function responder(mazo, clock, id, correcto, ms = 1500) {
  const s = mazo.motor().startSession({ modules: mazo.modulos(), kind: 'ids', ids: [id], size: 1, mode: 'touch', retries: false });
  const v = s.view(), it = mazo.tarjeta(id).item; clock.advance(ms);
  s.answer(correcto ? it.answer : it.options.find((o) => o !== it.answer)); s.finish();
  return v;
}

test('un mazo vacío no rompe nada: 0 tarjetas, nada que repasar y sin motor', async () => {
  const { mazo } = await nuevo();
  assert.deepEqual(mazo.resumen(), { total: 0, paraRepasar: 0, dominadas: 0, conDatos: 0, rapidas: 0, mediaMs: null });
  assert.equal(mazo.motor(), null); assert.deepEqual(mazo.paraRepasar(), []);
});

test('agregar guarda la tarjeta con su origen, no la duplica y cuenta cada fallo', async () => {
  const { mazo } = await nuevo();
  assert.equal((await mazo.agregar(WOHNUNG, 'genero')).nuevo, true);
  assert.equal((await mazo.agregar(WOHNUNG, 'genero')).nuevo, false);
  await mazo.agregar(BUS, 'piezas');
  assert.equal(mazo.resumen().total, 2);
  assert.equal(mazo.tarjeta(WOHNUNG.id).origen.tema, 'genero'); assert.equal(mazo.tarjeta(WOHNUNG.id).origen.fallos, 2);
  assert.equal(mazo.tarjeta(BUS.id).origen.tema, 'piezas');
  assert.deepEqual(mazo.modulos().sort(), ['artikel', 'praepositionen']);
});

test('rechaza lo que no es una tarjeta de elegir (sin id, sin opciones o con tema desconocido)', async () => {
  const { mazo } = await nuevo();
  await assert.rejects(() => mazo.agregar({ ...WOHNUNG, id: undefined }, 'genero'));
  await assert.rejects(() => mazo.agregar({ ...WOHNUNG, options: [] }, 'genero'));
  await assert.rejects(() => mazo.agregar(WOHNUNG, 'tema-raro'));
  assert.equal(mazo.resumen().total, 0);
});

test('persiste en IndexedDB: al reabrir están las tarjetas, las frases y el progreso (y nada va a localStorage)', async () => {
  const { idb, almacen, mazo, clock } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero'); await mazo.guardarNota(WOHNUNG.id, 'die Wohnung de mi tía en Leipzig');
  responder(mazo, clock, WOHNUNG.id, false); await mazo.vaciar();
  almacen.close();
  const otra = await crearMazo({ almacen: await abrirDB({ idb }), ahora: clock.now, semilla: 5 });
  assert.equal(otra.resumen().total, 1); assert.equal(otra.nota(WOHNUNG.id), 'die Wohnung de mi tía en Leipzig');
  assert.equal(otra.motor().state().items[WOHNUNG.id].f, 1, 'el progreso del motor sobrevive');
  const fuente = ['src/mazo/mazo.js', 'src/ui/mazo.js'].filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  assert.ok(!/localStorage|sessionStorage/.test(fuente));
});

test('agregar una tarjeta cuando el motor ya existe la suma sin perder el progreso de las otras', async () => {
  const { mazo, clock } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero'); responder(mazo, clock, WOHNUNG.id, true);
  await mazo.agregar(BUS, 'piezas');
  assert.equal(mazo.motor().state().items[WOHNUNG.id].a, 1);
  responder(mazo, clock, BUS.id, false); assert.equal(mazo.motor().state().items[BUS.id].f, 1);
});

test('repaso espaciado: tras un fallo vuelve en ≥ 1 h; acertada a la primera se aleja de días; una nueva siempre toca', async () => {
  const { mazo, clock } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero'); await mazo.agregar(BUS, 'piezas');
  assert.deepEqual(mazo.paraRepasar().sort(), [BUS.id, WOHNUNG.id].sort(), 'nuevas: tocan');
  responder(mazo, clock, WOHNUNG.id, false); responder(mazo, clock, BUS.id, true);
  assert.deepEqual(mazo.paraRepasar(), [], 'recién respondidas: nada toca todavía');
  clock.advance(3600000 + 1000);
  assert.deepEqual(mazo.paraRepasar(), [WOHNUNG.id], 'la fallada vuelve a la hora; la acertada aún no');
  clock.advance(3 * DIA);
  assert.deepEqual(mazo.paraRepasar().sort(), [BUS.id, WOHNUNG.id].sort(), 'a los días vuelven las dos');
  assert.equal(mazo.resumen().paraRepasar, 2);
});

test('seleccionarRepaso: primero lo aprendiendo que venció, luego lo más atrasado, luego lo nuevo; nunca más del tamaño pedido', () => {
  const ahora = T0, unidades = {
    a: { s: 'r', d: ahora - 10 * DIA, i: 5 }, b: { s: 'r', d: ahora - 1 * DIA, i: 5 }, c: { s: 'l', d: ahora - 1000, i: 0 },
    d: { s: 'r', d: ahora + 5 * DIA, i: 5 }, e: { s: 'l', d: ahora + 1000, i: 0 },
  };
  assert.deepEqual(seleccionarRepaso(['a', 'b', 'c', 'd', 'e', 'nueva'], unidades, ahora, 10), ['c', 'a', 'b', 'nueva']);
  assert.deepEqual(seleccionarRepaso(['a', 'b', 'c', 'nueva'], unidades, ahora, 2), ['c', 'a']);
  assert.equal(TAM_REPASO, 10);
});

test('«dominada» sólo con evidencia: acierto rápido en 3 días distintos (un solo día o un acierto lento no bastan)', async () => {
  const { mazo, clock } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero');
  for (let i = 0; i < 4; i++) responder(mazo, clock, WOHNUNG.id, true, 1200);
  assert.equal(mazo.resumen().dominadas, 0, '4 aciertos rápidos el MISMO día no cuentan');
  clock.advance(DIA); responder(mazo, clock, WOHNUNG.id, true, 9000);
  clock.advance(DIA); responder(mazo, clock, WOHNUNG.id, true, 1200);
  assert.equal(mazo.resumen().dominadas, 0, 'el acierto lento no suma día: sólo 2 días rápidos');
  clock.advance(DIA); responder(mazo, clock, WOHNUNG.id, true, 1200);
  assert.equal(mazo.resumen().dominadas, 1); assert.ok(mazo.resumen().mediaMs > 0);
  clock.advance(DIA); responder(mazo, clock, WOHNUNG.id, false);
  assert.equal(mazo.resumen().dominadas, 0, 'si el último intento falla, vuelve a no estar dominada');
});

test('la frase o imagen de cada tarjeta: se guarda, se recorta a 280 caracteres, vacía la borra y sólo existe para tarjetas del mazo', async () => {
  const { mazo } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero');
  assert.equal(mazo.nota(WOHNUNG.id), '');
  await mazo.guardarNota(WOHNUNG.id, '  Mi departamento nuevo  '); assert.equal(mazo.nota(WOHNUNG.id), 'Mi departamento nuevo');
  await mazo.guardarNota(WOHNUNG.id, 'x'.repeat(500)); assert.equal(mazo.nota(WOHNUNG.id).length, MAX_NOTA);
  await mazo.guardarNota(WOHNUNG.id, '   '); assert.equal(mazo.nota(WOHNUNG.id), '');
  await assert.rejects(() => mazo.guardarNota('no-existe', 'hola'));
  assert.equal(mazo.nota('no-existe'), '');
  await mazo.guardarNota(WOHNUNG.id, 'Ärger mit der Wohnung'.normalize('NFD')); assert.equal(mazo.nota(WOHNUNG.id), 'Ärger mit der Wohnung'.normalize('NFC'), 'NFC siempre');
});

test('quitar una tarjeta borra también su frase y su progreso', async () => {
  const { mazo, clock } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero'); await mazo.agregar(BUS, 'piezas'); await mazo.guardarNota(WOHNUNG.id, 'hola');
  responder(mazo, clock, WOHNUNG.id, false);
  await mazo.quitar(WOHNUNG.id);
  assert.equal(mazo.resumen().total, 1); assert.equal(mazo.tarjeta(WOHNUNG.id), null); assert.equal(mazo.nota(WOHNUNG.id), '');
  assert.equal(mazo.motor().state().items[WOHNUNG.id], undefined);
});

test('copia de seguridad: exportar → teléfono nuevo → importar recupera tarjetas, frases, origen y progreso del mazo', async () => {
  const { almacen, mazo, clock } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero'); await mazo.agregar(BUS, 'piezas'); await mazo.guardarNota(WOHNUNG.id, 'die Wohnung: mi depa');
  responder(mazo, clock, WOHNUNG.id, false); responder(mazo, clock, BUS.id, true, 1000);
  await mazo.vaciar();
  const antes = JSON.parse(JSON.stringify(mazo.motor().state())), texto = await exportar(almacen);
  assert.ok(JSON.parse(texto).datos['mazo:items'] && JSON.parse(texto).datos['mazo:notas'] && JSON.parse(texto).datos['motor:dg.mazo'], 'el mazo viaja en la copia');

  const idb2 = new IDBFactory(), a2 = await abrirDB({ idb: idb2 });
  await importar(a2, texto);
  const m2 = await crearMazo({ almacen: a2, ahora: clock.now, semilla: 5 });
  assert.equal(m2.resumen().total, 2); assert.equal(m2.nota(WOHNUNG.id), 'die Wohnung: mi depa');
  assert.equal(m2.tarjeta(WOHNUNG.id).origen.tema, 'genero'); assert.equal(m2.tarjeta(WOHNUNG.id).origen.fallos, 1);
  assert.deepEqual(m2.motor().state().items, antes.items); assert.deepEqual(m2.motor().state().units, antes.units);
  assert.deepEqual(m2.paraRepasar(), mazo.paraRepasar());
});

test('una copia dañada no toca el mazo existente', async () => {
  const { almacen, mazo } = await nuevo();
  await mazo.agregar(WOHNUNG, 'genero'); await mazo.vaciar();
  const texto = await exportar(almacen), rota = texto.replace('"die Wohnung"', '"die Wohnungen"').replace('mazo:items', 'mazo:itemz');
  await assert.rejects(() => importar(almacen, rota));
  assert.equal((await almacen.get('mazo:items')).length, 1);
});

test('cada tarjeta se repasa por separado aunque dos compartan `lemma` (el motor agrupa por lemma: el mazo lo evita)', async () => {
  const { mazo, clock } = await nuevo();
  const gemela = { ...WOHNUNG, id: 'ge-t-ung-wohnung-bis', prompt: '___ Wohnung' };
  assert.ok(WOHNUNG.lemma, 'el ejercicio de género lleva lemma');
  await mazo.agregar(WOHNUNG, 'genero'); await mazo.agregar(gemela, 'genero');
  responder(mazo, clock, WOHNUNG.id, true);
  assert.deepEqual(mazo.paraRepasar(), [gemela.id], 'acertar una no aleja a la otra');
  assert.equal(mazo.tarjeta(WOHNUNG.id).item.lemma, undefined);
});
