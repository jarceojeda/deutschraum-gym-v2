// T7 · El color de tema de Pasado lleva su texto a ≥ 4,5:1 en claro y en oscuro (se calcula desde los tokens de estilo.css),
// y el estado de acierto/fallo nunca depende sólo del color (lleva «✓ Richtig» / «✗ No es esa»).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync('src/estilo.css', 'utf8');
const bloque = (re) => { const m = css.match(re); assert.ok(m, 'no encontré el bloque'); return m[1]; };
const tokens = (txt) => Object.fromEntries([...txt.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const CLARO = tokens(bloque(/:root\s*\{([\s\S]*?)\n\}/)), OSCURO = { ...CLARO, ...tokens(bloque(/prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([\s\S]*?)\n\s*\}\n\}/)) };
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const razon = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('el color de tema de Pasado lleva su texto a ≥ 4,5:1 en claro y en oscuro', () => {
  for (const [nombre, T] of [['claro', CLARO], ['oscuro', OSCURO]]) {
    assert.ok(T['--t-pasado'], nombre + ': falta --t-pasado');
    const r = razon(T['--t-texto'], T['--t-pasado']); assert.ok(r >= 4.5, `${nombre} --t-pasado: ${r.toFixed(2)}:1`);
  }
});

test('Pasado tiene un color propio, distinto del de los otros temas', () => {
  for (const T of [CLARO, OSCURO]) {
    const otros = ['--t-piezas', '--t-sprint', '--t-progreso', '--t-orden', '--t-moldes', '--t-genero', '--t-mazo'].map((k) => T[k]);
    assert.ok(!otros.includes(T['--t-pasado']));
  }
});

test('la pantalla de práctica dice acierto/fallo con texto y símbolo, no sólo con color', () => {
  const src = fs.readFileSync('src/ui/pasado.js', 'utf8');
  assert.match(src, /✓ Richtig/); assert.match(src, /✗ No es esa/);
});
