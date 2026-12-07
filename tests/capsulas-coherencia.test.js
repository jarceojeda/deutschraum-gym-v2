// Paso 3 del roadmap (R03 · C-B01 L1–L2): la cápsula que se ve ANTES de responder no puede nombrar otro caso que el del ítem.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './helpers.js';

globalThis.DGUI = globalThis.DGUI || {}; globalThis.DGUI.util = globalThis.DGUI.util || {};
await import('../src/ui/dgui-rules.js');
const RU = globalThis.DGUI.rules;
const reglas = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/lecciones-v1/reglas.json'), 'utf8')).datos.reglas;
const idx = JSON.parse(fs.readFileSync(path.join(RAIZ, 'content/index.json'), 'utf8'));
const items = [];
for (const a of idx.archivos) if (a.kind === 'items') items.push(...JSON.parse(fs.readFileSync(path.join(RAIZ, 'content', a.archivo), 'utf8')).items);

// Caso que declara el propio ítem (explicación o pista): «für + Akkusativ», «mit + Dat», «während + Genitiv».
function casoItem(it) {
  const t = (it.explanation || '') + ' ' + (it.hint || '');
  const k = [/\bAkk(usativ)?\b|acusativo/i.test(t) && 'Akk', /\bDat(iv)?\b|dativo/i.test(t) && 'Dat', /\bGen(itiv)?\b|genitivo/i.test(t) && 'Gen'].filter(Boolean);
  return k.length === 1 ? k[0] : null;   // dos casos (dos vías) o ninguno: no se juzga
}
// Caso que «promete» la cápsula por su título: sólo cuando nombra UN caso.
function casoCapsula(c) {
  const t = c.titulo || '';
  const k = [/Akkusativ|acusativo/i.test(t) && 'Akk', /Dativ|dativo/i.test(t) && 'Dat', /Genitiv|genitivo/i.test(t) && 'Gen'].filter(Boolean);
  if (/Wo\?|Wohin\?/.test(t)) return null;
  return k.length === 1 ? k[0] : null;
}

test('ninguna cápsula nombra un caso distinto del de su ítem', () => {
  const malos = [];
  for (const it of items) {
    if (it.module === 'verben') continue;
    const ci = casoItem(it); if (!ci) continue;
    const cap = RU.pickCapsule(it, reglas); if (!cap) continue;
    const cc = casoCapsula(cap);
    if (cc && cc !== ci) malos.push(`${it.id}: ítem ${ci}, cápsula «${cap.titulo}»`);
  }
  assert.deepEqual(malos.slice(0, 10), [], `${malos.length} incoherentes`);
});

test('Genitiv femenino o plural no muestra la regla «GENITIV M/N»', () => {
  const malos = items.filter((it) => /genitiv/i.test(it.skill || '') && /^(der|einer|keiner|meiner|deiner|seiner|ihrer|unserer|eurer)$/i.test(it.answer))
    .filter((it) => { const c = RU.pickCapsule(it, reglas); return c && /M\/N/.test(c.titulo); }).map((it) => it.id);
  assert.deepEqual(malos, []);
});

test('ejemplo de la auditoría: «ohne ___ Schlüssel» muestra la regla de Akkusativ', () => {
  const it = items.find((x) => x.module === 'praepositionen' && /\bohne\b/.test(x.prompt + ' ' + x.answer) && casoItem(x) === 'Akk');
  assert.ok(it, 'hay un ítem con ohne');
  assert.match(RU.pickCapsule(it, reglas).titulo, /Akkusativ/);
});
