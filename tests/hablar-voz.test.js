// T8 · voz del sistema: elegir voz alemana, velocidad normal/lenta y avisos claros (sin soporte, sin voz alemana, errores). Sin reconocimiento de voz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearVoz, elegirVoz, VELOCIDAD } from '../src/hablar/voz.js';
import { crearSintesis } from './voz-simulada.js';

test('elegirVoz: prefiere de-DE local; acepta de_AT y mayúsculas; ignora lo que no es alemán', () => {
  const v = (name, lang, localService) => ({ name, lang, localService });
  assert.equal(elegirVoz([v('en', 'en-US', true), v('red', 'de-DE', false), v('local', 'de-AT', true)]).name, 'local');
  assert.equal(elegirVoz([v('a', 'de-AT', true), v('b', 'de-DE', true)]).name, 'b');
  assert.equal(elegirVoz([v('x', 'DE_de', true)]).name, 'x');
  assert.equal(elegirVoz([v('en', 'en-US', true), v('fr', 'fr-FR', true)]), null);
  assert.equal(elegirVoz([]), null); assert.equal(elegirVoz(undefined), null);
});

test('con voz alemana: oye en alemán, normal y lenta, y cancela lo anterior', async () => {
  const { synth, Utterance } = crearSintesis();
  const voz = crearVoz({ synth, Utterance }); const e = await voz.preparar();
  assert.equal(e.codigo, 'ok'); assert.equal(e.aviso, null);
  assert.deepEqual(await voz.oir('Ich komme aus der Schweiz.'), { ok: true });
  assert.deepEqual(await voz.oir('Ich komme aus der Schweiz.', { lenta: true }), { ok: true });
  assert.equal(synth.dichas[0].lang, 'de-DE'); assert.equal(synth.dichas[0].voz, 'Voz DE');
  assert.equal(synth.dichas[0].rate, VELOCIDAD.normal); assert.equal(synth.dichas[1].rate, VELOCIDAD.lenta);
  assert.ok(VELOCIDAD.lenta < VELOCIDAD.normal && VELOCIDAD.lenta >= 0.4);
  assert.ok(synth.cancelaciones >= 2, 'cada «Oír» corta lo anterior');
});

test('las voces que llegan tarde (voiceschanged) se esperan', async () => {
  const { synth, Utterance } = crearSintesis({ cargaTarde: true });
  const voz = crearVoz({ synth, Utterance, espera: 200 }); const p = voz.preparar();
  setTimeout(() => synth.cargar(), 10); assert.equal((await p).codigo, 'ok');
});

test('sin voz alemana: aviso claro en español, «Oír» no rompe y devuelve el motivo', async () => {
  const { synth, Utterance } = crearSintesis({ voces: [{ name: 'English', lang: 'en-US', localService: true }] });
  const voz = crearVoz({ synth, Utterance, espera: 20 }); const e = await voz.preparar();
  assert.equal(e.codigo, 'sin-aleman'); assert.match(e.aviso, /alemán/); assert.match(e.aviso, /puedes seguir/i);
  assert.deepEqual(await voz.oir('Hallo'), { ok: false, motivo: 'sin-aleman' }); assert.equal(synth.dichas.length, 0);
});

test('sin soporte (sin speechSynthesis o sin Utterance): aviso y nada se rompe', async () => {
  for (const args of [{}, { synth: null, Utterance: null }, { synth: crearSintesis().synth }]) {
    const voz = crearVoz(args); const e = await voz.preparar();
    assert.equal(e.codigo, 'sin-soporte'); assert.match(e.aviso, /no puede hablar|no tiene voz|sin voz/i);
    assert.deepEqual(await voz.oir('Hallo'), { ok: false, motivo: 'sin-soporte' }); voz.parar();
  }
});

test('error de síntesis (p. ej. voz de red sin conexión) y silencio del sistema: devuelve motivo, no lanza', async () => {
  let s = crearSintesis({ error: 'network' }); let voz = crearVoz({ synth: s.synth, Utterance: s.Utterance });
  await voz.preparar(); assert.deepEqual(await voz.oir('Hallo'), { ok: false, motivo: 'error' });
  s = crearSintesis({ silencio: true }); voz = crearVoz({ synth: s.synth, Utterance: s.Utterance, tope: 30 });
  await voz.preparar(); assert.deepEqual(await voz.oir('Hallo'), { ok: false, motivo: 'sin-respuesta' });
});

test('un speak que lanza, o un texto vacío, tampoco rompe', async () => {
  const s = crearSintesis(); s.synth.speak = () => { throw new Error('boom'); };
  const voz = crearVoz({ synth: s.synth, Utterance: s.Utterance }); await voz.preparar();
  assert.deepEqual(await voz.oir('Hallo'), { ok: false, motivo: 'error' });
  assert.deepEqual(await crearVoz({ synth: crearSintesis().synth, Utterance: crearSintesis().Utterance }).oir('  '), { ok: false, motivo: 'vacio' });
});
