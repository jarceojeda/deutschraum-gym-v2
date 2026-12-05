import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { generarSW, listarArchivos, hashDe } from '../tools/build-sw.js';
import { construir } from '../tools/build-site.js';

const temp = () => mkdtempSync(join(tmpdir(), 'dg2-'));
const leer = p => readFileSync(p, 'utf8');

test('manifest: instalable (standalone, iconos existentes, rutas relativas)', () => {
  const m = JSON.parse(leer('manifest.webmanifest'));
  assert.equal(m.display, 'standalone'); assert.equal(m.start_url, './'); assert.equal(m.scope, './');
  assert.ok(m.icons.some(i => i.sizes === '192x192') && m.icons.some(i => i.sizes === '512x512'));
  assert.ok(m.icons.some(i => i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(existsSync(i.src), i.src);
});

test('index.html: lang, viewport, manifest y sin rutas absolutas', () => {
  const h = leer('index.html');
  assert.match(h, /<html lang="es">/); assert.match(h, /name="viewport"/); assert.match(h, /rel="manifest"/);
  assert.doesNotMatch(h, /(?:src|href)="\//);
  assert.match(h, /lang="de"/);
});

test('texto del proyecto en NFC', () => {
  for (const f of ['index.html', 'src/app.js', 'src/estilo.css', 'manifest.webmanifest']) {
    const t = leer(f); assert.equal(t, t.normalize('NFC'), f);
  }
});

test('sw: el hash es estable y cambia si cambia un archivo', () => {
  const d = temp(); writeFileSync(join(d, 'index.html'), 'a'); mkdirSync(join(d, 'src')); writeFileSync(join(d, 'src', 'x.js'), 'b');
  const h1 = hashDe(d, listarArchivos(d)), h2 = hashDe(d, listarArchivos(d));
  assert.equal(h1, h2);
  writeFileSync(join(d, 'src', 'x.js'), 'c');
  assert.notEqual(hashDe(d, listarArchivos(d)), h1);
});

test('sw: precachea todo (incl. subcarpetas), sin marcadores sin sustituir', () => {
  const d = temp(); writeFileSync(join(d, 'index.html'), 'a'); mkdirSync(join(d, 'src')); writeFileSync(join(d, 'src', 'x.js'), 'b');
  const r = generarSW(d); const sw = leer(join(d, 'sw.js'));
  assert.deepEqual(r.assets, ['./', './index.html', './src/x.js']);
  assert.ok(sw.includes(`'${r.cache}'`)); assert.doesNotMatch(sw, /__[A-Z]+__/);
  assert.doesNotMatch(sw, /sw\.js"/);
});

test('sitio completo: todo lo referenciado por index.html y el manifest está precacheado', () => {
  const r = construir(join(temp(), 'site'));
  const necesarios = ['./index.html', './manifest.webmanifest', './src/app.js', './src/estilo.css', './src/storage/db.js',
    './src/storage/backup.js', './src/storage/index.js', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
  for (const n of necesarios) assert.ok(r.assets.includes(n), n);
  assert.ok(!r.assets.some(a => /node_modules|tests|docs/.test(a)));
  assert.ok(existsSync(join(r.destino, 'sw.js')));
});
