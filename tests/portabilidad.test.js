// El motor y los validadores se ejecutan en el navegador: nada de APIs de Node ni de localStorage en src/.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './helpers.js';

const lista = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? lista(path.join(d, x.name)) : [path.join(d, x.name)]));

test('src/ no usa require, process, Buffer, módulos de Node ni localStorage', () => {
  for (const f of lista(path.join(RAIZ, 'src')).filter((x) => x.endsWith('.js'))) {
    const t = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    assert.ok(!/\b(require\(|process\.|Buffer\b|__dirname|module\.exports)/.test(t), f + ': API de Node');
    assert.ok(!/from\s+['"]node:/.test(t), f + ': import de node:');
    assert.ok(!/localStorage/.test(t), f + ': el progreso va en IndexedDB, no en localStorage');
  }
});

test('los módulos del motor y de contenido se importan como módulos ES sin efectos en el entorno global', async () => {
  const antes = Object.keys(globalThis).sort().join();
  await import('../src/engine/index.js'); await import('../src/contenido/esquemas.js'); await import('../src/storage/index.js');
  assert.equal(Object.keys(globalThis).sort().join(), antes, 'el motor ya no cuelga nada de globalThis.DG');
  assert.equal(globalThis.DG, undefined);
});
