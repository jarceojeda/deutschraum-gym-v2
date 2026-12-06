// T6 · El género se distingue por color Y por forma/texto, y cada pareja texto/fondo cumple ≥ 4,5:1 en claro y oscuro (se calcula desde los tokens de estilo.css).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GENERO } from '../src/piezas/formato.js';

const css = fs.readFileSync('src/estilo.css', 'utf8');
const bloque = (re) => { const m = css.match(re); assert.ok(m, 'no encontré el bloque'); return m[1]; };
const tokens = (txt) => Object.fromEntries([...txt.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const CLARO = tokens(bloque(/:root\s*\{([\s\S]*?)\n\}/)), OSCURO = { ...CLARO, ...tokens(bloque(/prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([\s\S]*?)\n\s*\}\n\}/)) };
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const razon = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('cada género: texto fuerte sobre fondo suave ≥ 4,5:1 en claro y en oscuro (der, die, das y plural)', () => {
  for (const [nombre, T] of [['claro', CLARO], ['oscuro', OSCURO]]) for (const g of ['m', 'f', 'n', 'pl']) {
    const r = razon(T[`--g-${g}-fg`], T[`--g-${g}-bg`]);
    assert.ok(r >= 4.5, `${nombre} ${g}: ${r.toFixed(2)}:1`);
  }
});

test('el color nunca es la única señal: cada género tiene forma y palabra distintas', () => {
  const formas = Object.values(GENERO).map((g) => g.forma);
  assert.equal(new Set(formas).size, 4);
  for (const g of Object.values(GENERO)) assert.ok(g.forma && g.palabra && g.nombre);
  assert.deepEqual(['m', 'f', 'n'].map((k) => GENERO[k].palabra), ['der', 'die', 'das']);
  // der, die y das se distinguen también entre sí por color (no se parecen entre sí en claro ni en oscuro)
  for (const T of [CLARO, OSCURO]) { const bg = ['m', 'f', 'n'].map((g) => T[`--g-${g}-bg`]); assert.equal(new Set(bg).size, 3); }
});

test('el color de tema de Género y del mazo lleva su texto a ≥ 4,5:1 en claro y en oscuro', () => {
  for (const [nombre, T] of [['claro', CLARO], ['oscuro', OSCURO]]) for (const t of ['--t-genero', '--t-mazo']) {
    const r = razon(T['--t-texto'], T[t]); assert.ok(r >= 4.5, `${nombre} ${t}: ${r.toFixed(2)}:1`);
  }
});
