// Paso 9 del roadmap (R10 · C-B05, G-B05): una línea que diagnostica el error ELEGIDO, con el tipo que ya traen los datos (meta.tipos).
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import Items from '../src/engine/items.js';
import { leerDoc } from './helpers.js';
import { abrirApp, cerrarTodas } from './ui-arnes.js';

afterEach(cerrarTodas);
const click = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));

test('motor: normalizeItem conserva meta (sólo lectura) para el diagnóstico', () => {
  const raw = leerDoc('preposiciones/ejercicios.json').items;
  const store = Items.createStore(raw);
  const it = store.byId['pz-aus-der-schweiz'];
  assert.ok(it.meta && it.meta.tipos, 'meta.tipos llega al ítem');
  assert.equal(it.meta.caso, 'Dat');
});

function fallar(id, opcion) {
  const w = abrirApp({ ajustes: { auto: false } }).window, d = w.document;
  w.DGUI.app.start({ kind: 'ids', ids: [id] });
  click(d.querySelector(`[data-opt="${opcion}"]`));
  const diag = d.querySelector('.fb-diag');
  return diag ? diag.textContent : null;
}

test('pieza, error de caso: nombra el caso y la forma correcta', () => {
  const t = fallar('pz-aus-der-schweiz', 'aus die Schweiz');
  assert.match(t, /Dativ/); assert.match(t, /aus der Schweiz/);
});

test('pieza, otra preposición: lo dice sin hablar de caso', () => {
  const t = fallar('pz-aus-der-schweiz', 'von der Schweiz');
  assert.match(t, /«von»/); assert.match(t, /«aus»/); assert.doesNotMatch(t, /Dativ|Akkusativ/);
});

test('helfen: «helfe meinen Bruder» → «helfen» pide Dativ; «besuche meinem Bruder» → otro verbo', () => {
  assert.match(fallar('vd-helfen-1', 'helfe meinen Bruder'), /«helfen» pide Dativ: meinem Bruder/);
  assert.match(fallar('vd-helfen-1', 'besuche meinem Bruder'), /«besuche»/);
});

test('pasado: Präteritum correcto donde se pide Perfekt se dice así, no como alemán incorrecto', () => {
  assert.match(fallar('pas-pieza-fahren', 'fuhr ich nach Leipzig'), /Präteritum correcto.*Perfekt/);
});

test('sin tipo conocido no se inventa causa (no hay línea)', () => {
  const w = abrirApp({ ajustes: { auto: false } }).window, d = w.document;
  w.DGUI.app.start({ kind: 'ids', ids: ['prep-031'] });
  click(d.querySelector('[data-opt="zum"]'));
  assert.equal(d.querySelector('.fb-diag'), null);
});

test('todas las plantillas: ≤ 160 caracteres y sin «undefined»/«null» en los 2.388 ítems con tipos', async () => {
  globalThis.DGUI = globalThis.DGUI || {}; globalThis.DGUI.util = globalThis.DGUI.util || {};
  await import('../src/ui/dgui-rules.js');
  const RU = globalThis.DGUI.rules;
  const fs = await import('node:fs'), path = await import('node:path'), { RAIZ } = await import('./helpers.js');
  const idx = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/index.json'), 'utf8'));
  let n = 0;
  for (const a of idx.archivos) if (a.kind === 'items') for (const raw of JSON.parse(fs.readFileSync(path.join(RAIZ, 'content', a.archivo), 'utf8')).items) {
    if (!raw.meta || !raw.meta.tipos) continue;
    for (const op of Object.keys(raw.meta.tipos)) {
      const t = RU.diagnostico(raw, op); if (t == null) continue; n++;
      assert.ok(t.length <= 160, `${raw.id}/${op}: ${t.length} caracteres`);
      assert.doesNotMatch(t, /undefined|null|NaN|\$\{/, `${raw.id}/${op}: ${t}`);
    }
  }
  assert.ok(n > 3000, `sólo ${n} líneas`);
});

test('revisión: las líneas no confirman el error ni culpan a lo que no es', () => {
  assert.doesNotMatch(fallar('mol-in-wo-park', 'der Park'), /\(der\)/);                       // no confirma «der»
  assert.match(fallar('pasado-sep-01', 'im Supermarkt geeingekauft'), /en medio.*no geeingekauft/);
  assert.match(fallar('vd-helfen-1', 'besuche meinem Bruder'), /«besuche» pide Akkusativ, no Dativ/);
  assert.match(fallar('decl-adj-003', '-en'), /Después de «die», femenino.*-e/);               // f Nom = Akk: no culpa al caso
  assert.match(fallar('pas-part-passieren', 'gepassiert'), /-ieren no llevan ge-/);
});
