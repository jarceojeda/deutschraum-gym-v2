import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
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

test('T2/T4/T5: los temas «preposiciones», «orden», «moldes», «verbos-dativ», «genero», «pasado» y «declinacion» viajan en el sitio y en el precache; el resto de content/ no (ni las frases fuente de Orden)', () => {
  const r = construir(join(temp(), 'site2'));
  for (const f of ['piezas', 'ejercicios', 'feedback', 'decision', 'leccion', 'usos']) assert.ok(r.assets.includes(`./content/preposiciones/${f}.json`), f);
  for (const f of ['ejercicios-clasificar', 'ejercicios-mover', 'feedback', 'decision', 'leccion']) assert.ok(r.assets.includes(`./content/orden/${f}.json`), f);
  for (const f of ['marcos', 'ejercicios-donde', 'ejercicios-conectores', 'feedback', 'decision', 'leccion']) assert.ok(r.assets.includes(`./content/moldes/${f}.json`), f);
  for (const f of ['ejercicios', 'feedback', 'decision', 'leccion']) assert.ok(r.assets.includes(`./content/verbos-dativ/${f}.json`), f);
  for (const f of ['ejercicios', 'terminaciones', 'feedback', 'decision', 'leccion']) assert.ok(r.assets.includes(`./content/genero/${f}.json`), `genero/${f}`);   // T6
  for (const f of ['datos', 'marcos', 'moldes', 'feedback', 'decision', 'leccion']) assert.ok(r.assets.includes(`./content/pasado/${f}.json`), `pasado/${f}`);   // T7
  for (const f of ['ejercicios', 'conjugar', 'participios']) assert.ok(!r.assets.includes(`./content/pasado/${f}.json`), `pasado/${f} se genera en el navegador, no viaja`);
  assert.ok(r.assets.includes('./content/hablar/leccion.json'), 'hablar/leccion');
  assert.ok(r.assets.includes('./content/caso/leccion.json'), 'caso/leccion');   // T8
  for (const f of ['ejercicios', 'feedback', 'decision', 'leccion']) assert.ok(r.assets.includes(`./content/declinacion/${f}.json`), `declinacion/${f}`);   // T9
  assert.ok(r.assets.includes('./content/consulta/indice.json') && r.assets.includes('./src/ui/consulta.js') && r.assets.includes('./src/consulta/indice.js'), 'consulta (T10)');
  assert.ok(!r.assets.some(a => /content\/(tablas|deklination)\//.test(a)), 'la tabla de la v1 no se publica');
  assert.ok(!r.assets.some(a => /frases-/.test(a)), 'las frases fuente no se publican');
  assert.ok(!r.assets.some(a => a.startsWith('./content/') && !a.startsWith('./content/preposiciones/') && !a.startsWith('./content/orden/') && !a.startsWith('./content/moldes/') && !a.startsWith('./content/verbos-dativ/') && !a.startsWith('./content/genero/') && !a.startsWith('./content/pasado/') && !a.startsWith('./content/hablar/') && !a.startsWith('./content/caso/') && !a.startsWith('./content/declinacion/') && !a.startsWith('./content/consulta/')), 'sólo los temas públicos');
  for (const f of ['./src/orden/generar.js', './src/orden/diagnostico.js', './src/ui/orden.js', './src/moldes/ruta.js', './src/moldes/diagnostico.js', './src/ui/moldes.js', './src/ui/verbos.js', './src/verbos/diagnostico.js', './src/ui/genero.js', './src/genero/diagnostico.js', './src/ui/mazo.js', './src/mazo/mazo.js', './src/ui/pasado.js', './src/pasado/generar.js', './src/pasado/diagnostico.js', './src/ui/hablar.js', './src/hablar/voz.js', './src/hablar/ruta.js', './src/hablar/registro.js', './src/pasado/ruta.js', './src/ui/caso.js', './src/caso/ruta.js', './src/ui/declinacion.js', './src/declinacion/ruta.js', './src/declinacion/diagnostico.js', './src/declinacion/tablas.js']) assert.ok(r.assets.includes(f), f);
  for (const f of ['./src/piezas/diagnostico.js', './src/contenido/esquemas.js', './src/engine/engine.js', './src/storage/motor.js']) assert.ok(r.assets.includes(f), f);
  const bytes = r.assets.filter(a => a !== './').reduce((s, a) => s + readFileSync(join(r.destino, a)).length, 0);
  assert.ok(bytes < 6e6, 'el sitio sigue cabiendo en el presupuesto de 6 MB: ' + bytes);
});

test('T2: todo el código y los textos de la interfaz están en NFC y el progreso nunca usa localStorage', () => {
  const lista = (d) => readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? lista(join(d, x.name)) : [join(d, x.name)]);
  for (const f of [...lista('src').filter(x => !x.startsWith('src/engine')), 'index.html', 'tools/piezas-datos.js', 'tools/gen-piezas.js']) {
    const t = leer(f); assert.equal(t, t.normalize('NFC'), f);
    if (/^src\/(ui|piezas|app)/.test(f)) assert.doesNotMatch(t.replace(/\/\/.*$/gm, ''), /localStorage|sessionStorage/, f);
  }
});
