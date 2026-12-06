import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { generarSW, listarArchivos, hashDe } from '../tools/build-sw.js';
import { construir, KINDS_PUBLICOS } from '../tools/build-site.js';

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
    './src/storage/index.js', './src/arranque.js', './src/ui/dgui-app.js', './content/index.json', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
  for (const n of necesarios) assert.ok(r.assets.includes(n), n);
  assert.ok(!r.assets.some(a => /node_modules|tests|docs/.test(a)));
  assert.ok(existsSync(join(r.destino, 'sw.js')));
});

test('viajan los ejercicios, lecciones y ayudas que la app lee; el material de los generadores no', () => {
  const r = construir(join(temp(), 'site2'));
  const indice = JSON.parse(leer('content/index.json')).archivos;
  const publico = (e) => KINDS_PUBLICOS.includes(e.kind);
  for (const e of indice.filter(publico)) assert.ok(r.assets.includes(`./content/${e.archivo}`), e.archivo);
  for (const e of indice.filter((x) => !publico(x))) assert.ok(!r.assets.includes(`./content/${e.archivo}`), `${e.archivo} es material de un generador: no viaja`);
  assert.ok(r.assets.includes('./content/consulta/indice.json') && r.assets.includes('./src/consulta/indice.js'), 'consulta');
  for (const f of ['./src/engine/engine.js', './src/storage/motor.js']) assert.ok(r.assets.includes(f), f);
  assert.ok(!r.assets.some((a) => /generar\.js|contenido\/esquemas/.test(a)), 'los generadores sólo corren en Node');
  const bytes = r.assets.filter(a => a !== './').reduce((s, a) => s + readFileSync(join(r.destino, a)).length, 0);
  assert.ok(bytes < 12e6, 'el sitio sigue siendo razonable para el teléfono: ' + bytes);
});

test('T2: todo el código y los textos de la interfaz están en NFC y el progreso nunca usa localStorage', () => {
  const lista = (d) => readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? lista(join(d, x.name)) : [join(d, x.name)]);
  for (const f of [...lista('src').filter(x => !x.startsWith('src/engine')), 'index.html']) {
    const t = leer(f); assert.equal(t, t.normalize('NFC'), f);
    if (/^src\/(ui|app|arranque)/.test(f)) assert.doesNotMatch(t.replace(/\/\/.*$/gm, ''), /localStorage|sessionStorage/, f);
  }
});
