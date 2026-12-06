// Comprobación REAL de la PWA en Chromium: sirve _site/ por http en localhost (en la raíz y en una subruta, como GitHub Pages),
// registra el service worker, verifica caché, instalabilidad y que la app arranca y conserva el progreso SIN RED.
// Uso: node tools/check-pwa.js   (usa Playwright ya instalado; no es dependencia del proyecto)
import { cargarPlaywright, construirSitio, servir } from './navegador.js';

const { chromium } = cargarPlaywright();
construirSitio();

let fallos = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✖ ') + m); if (!c) fallos++; };

const b = await chromium.launch({ args: ['--no-sandbox'] });
for (const prefijo of ['/', '/deutschraum-gym-v2/']) {
  console.log('\n== servido en ' + prefijo);
  const { srv, port } = await servir(prefijo), base = `http://127.0.0.1:${port}${prefijo}`;
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(base); await p.waitForSelector('body[data-sw]');
  ok(await p.textContent('h1') === 'Deutschraum Gym', 'muestra el inicio de la app');
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { scope: r.scope, activo: !!r.active }; });
  ok(sw.activo && sw.scope === base, 'service worker activo con alcance ' + sw.scope);
  const cache = await p.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return { ks, urls: (await c.keys()).map(r => new URL(r.url).pathname) }; });
  ok(cache.ks.length === 1 && /^dg2-/.test(cache.ks[0]), 'una caché versionada: ' + cache.ks.join());
  ok(['index.html', 'manifest.webmanifest', 'src/app.js', 'src/ui/piezas.js', 'src/storage/db.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'].every(f => cache.urls.some(u => u.endsWith('/' + f))), `app precacheada (${cache.urls.length} archivos)`);
  ok(['piezas', 'ejercicios', 'feedback', 'decision', 'leccion', 'usos'].every(f => cache.urls.some(u => u.endsWith(`/content/preposiciones/${f}.json`))), 'el tema «preposiciones» está en el precache');
  const cdp = await ctx.newCDPSession(p); const inst = await cdp.send('Page.getInstallabilityErrors').catch(() => ({ installabilityErrors: ['no disponible'] }));
  ok(inst.installabilityErrors.length === 0, 'instalable según Chromium: ' + (inst.installabilityErrors.map(e => e.errorId || e).join() || 'sin errores'));
  // práctica REAL con IndexedDB real: lección → 3 respuestas (1 fallo) → el motor escribió en IndexedDB
  await p.click('#practicar'); await p.click('#a-practicar');
  for (let i = 0; i < 3; i++) {
    const opts = await p.$$eval('button.opcion', bs => bs.map(b => b.dataset.opcion));
    await p.click(`[data-opcion="${opts[i === 0 ? 0 : 1]}"]`); await p.waitForSelector('#siguiente'); await p.click('#siguiente');
  }
  const leer = () => p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('motor:dg.piezas'); g.onsuccess = () => r(g.result ? JSON.parse(g.result).stats : null); }; }));
  await p.waitForTimeout(300);
  const s1 = await leer();
  ok(s1 && s1.answered === 3, 'el motor guardó en IndexedDB (Chromium real): ' + JSON.stringify(s1));
  await ctx.setOffline(true);
  await p.reload(); await p.waitForSelector('body[data-listo="1"]');
  ok(await p.textContent('h1') === 'Deutschraum Gym', 'recarga SIN RED: la app arranca desde la caché');
  ok(/Llevas 3 respuestas/.test(await p.textContent('#progreso')), 'el progreso en IndexedDB persiste sin red: ' + await p.textContent('#progreso'));
  await p.click('#practicar');   // ya vio la lección: va directo a practicar
  await p.waitForSelector('button.opcion');
  const op = await p.$eval('button.opcion', b => b.dataset.opcion); await p.click(`[data-opcion="${op}"]`); await p.waitForSelector('#siguiente');
  ok(true, 'SIN RED se practica una serie: los ejercicios salen de la caché (carga por tema)');
  // T3: un Sprint completo SIN RED, con tiempos guardados en IndexedDB (Chromium real) y visibles en «Mi progreso»
  await p.click('button.enlace'); await p.waitForSelector('#sprint');
  await p.click('#sprint'); await p.click('#empezar-sprint');
  for (let i = 0; i < 20; i++) { await p.waitForSelector('button.opcion'); await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#sprint-media');
  ok(/^\d+,\d s$/.test(await p.textContent('#sprint-media')), 'SIN RED: un Sprint de 20 termina y muestra el tiempo medio: ' + await p.textContent('#sprint-media'));
  const hist = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('sprint:historial'); g.onsuccess = () => r(g.result); }; }));
  ok(Array.isArray(hist) && hist.length === 1 && hist[0].n === 20, 'el historial del Sprint quedó en IndexedDB');
  await p.click('#ver-progreso'); await p.waitForSelector('#tiempos');
  ok(/\d,\d s/.test(await p.textContent('[data-tema="todas"] dd')), 'Mi progreso muestra el tiempo medio por tema');
  // T4: Orden de la oración SIN RED: el tema se descarga bajo demanda desde la caché; Clasificar y Mover inicio escriben tiempos en IndexedDB
  ok(['ejercicios-clasificar', 'ejercicios-mover', 'feedback', 'decision', 'leccion'].every(f => cache.urls.some(u => u.endsWith(`/content/orden/${f}.json`))), 'el tema «orden» está en el precache');
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  await p.click('#orden-clasificar'); await p.click('#a-practicar-orden');
  for (let i = 0; i < 40; i++) { await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break; await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una serie de Clasificar termina: ' + await p.textContent('#resultado'));
  await p.click('#inicio'); await p.click('#orden-mover');
  for (let i = 0; i < 40 && !(await p.$('#resultado')); i++) { await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break; await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#resultado'); ok(/a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una serie de Mover inicio (3 frases) termina');
  const ord = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const tx = q.result.transaction('kv'), t = tx.objectStore('kv'), a = t.get('motor:dg.orden-clasificar'), b = t.get('motor:dg.orden-mover'); tx.oncomplete = () => r([a.result, b.result].map((x) => { const j = JSON.parse(x); return { n: j.stats.answered, conTiempo: Object.values(j.items).filter((i) => i.lt && i.lt.n > 0).length }; })); }; }));
  ok(ord[0].n >= 10 && ord[0].conTiempo > 0 && ord[1].n >= 6 && ord[1].conTiempo > 0, 'los tiempos de Orden quedaron en IndexedDB (Chromium real): ' + JSON.stringify(ord));
  // T5: Moldes SIN RED: el tema está en el precache, una ruta de «dónde y adónde» termina y los tiempos quedan en IndexedDB
  ok(['marcos', 'ejercicios-donde', 'ejercicios-conectores', 'feedback', 'decision', 'leccion'].every(f => cache.urls.some(u => u.endsWith(`/content/moldes/${f}.json`))), 'el tema «moldes» está en el precache');
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  await p.click('#moldes-donde'); await p.click('#a-practicar-moldes');
  for (let i = 0; i < 250; i++) { await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break; await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#resultado'); ok(/de 28 a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una ruta de Moldes (28 preguntas) termina: ' + await p.textContent('#resultado'));
  const mol = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('motor:dg.moldes-donde'); g.onsuccess = () => { const j = JSON.parse(g.result); r({ n: j.stats.answered, conTiempo: Object.values(j.items).filter((i) => i.lt && i.lt.n > 0).length }); }; }; }));
  ok(mol.n >= 28 && mol.conTiempo > 0, 'los tiempos de Moldes quedaron en IndexedDB (Chromium real): ' + JSON.stringify(mol));
  // T5a: Verbos con Dativ SIN RED: el tema está en el precache, una serie de 10 termina y queda guardada en IndexedDB
  ok(['ejercicios', 'feedback', 'decision', 'leccion'].every(f => cache.urls.some(u => u.endsWith(`/content/verbos-dativ/${f}.json`))), 'el tema «verbos-dativ» está en el precache');
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  await p.click('#verbos-dativ'); await p.click('#a-practicar-verbos');
  for (let i = 0; i < 60; i++) { await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break; await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una serie de Verbos con Dativ termina: ' + await p.textContent('#resultado'));
  await p.waitForTimeout(300);
  const ver = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('motor:dg.verbos-dativ'); g.onsuccess = () => r(g.result ? JSON.parse(g.result).stats.answered : 0); }; }));
  ok(ver >= 10, 'el progreso de Verbos con Dativ quedó en IndexedDB (Chromium real): ' + ver);
  // T5b: Sprint de Orden SIN RED: 20 elecciones (10 + 10) con tiempos y su historial propio en IndexedDB
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  await p.click('#sprint-orden'); await p.click('#empezar-sprint-orden');
  for (let i = 0; i < 20; i++) { await p.waitForSelector('button.opcion'); await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#sprint-media'); ok(/^\d+,\d s$/.test(await p.textContent('#sprint-media')), 'SIN RED: un Sprint de Orden de 20 termina: ' + await p.textContent('#sprint-media'));
  const histO = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('sprint-orden:historial'); g.onsuccess = () => r(g.result); }; }));
  ok(Array.isArray(histO) && histO.length === 1 && histO[0].n === 20, 'el historial del Sprint de Orden quedó en IndexedDB');
  // T6: Género y Mi mazo SIN RED: el tema está en el precache, una ruta de terminaciones termina, lo fallado entra al mazo y todo queda en IndexedDB
  ok(['terminaciones', 'sustantivos', 'ejercicios', 'feedback', 'decision', 'leccion'].every(f => cache.urls.some(u => u.endsWith(`/content/genero/${f}.json`))), 'el tema «genero» está en el precache');
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  await p.click('#genero-terminaciones'); await p.waitForSelector('#a-practicar-genero, button.opcion');
  if (await p.$('#a-practicar-genero')) await p.click('#a-practicar-genero');
  let falloG = false;
  for (let i = 0; i < 90; i++) {
    await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break;
    const ops = await p.$$eval('button.opcion', bs => bs.map(b => b.dataset.opcion));
    await p.click(`[data-opcion="${ops[i % ops.length]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo')) { falloG = true; ok(/\S/.test(await p.textContent('.panel.fallo')), 'SIN RED: el fallo de Género muestra su diagnóstico'); }
    await p.click('#siguiente');
  }
  await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una ruta de Género termina: ' + await p.textContent('#resultado'));
  await p.waitForTimeout(300);
  const gen = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('motor:dg.genero'); g.onsuccess = () => r(g.result ? JSON.parse(g.result).stats.answered : 0); }; }));
  ok(falloG && gen >= 10, 'el progreso de Género quedó en IndexedDB (Chromium real): ' + gen);
  await p.goto(base); await p.waitForSelector('#abrir-mazo'); await p.click('#abrir-mazo'); await p.waitForSelector('#lista-mazo');
  ok(await p.$$eval('#lista-mazo li', l => l.length) > 0, 'SIN RED: lo que falló en Género está en «Mi mazo»');
  await p.click('[data-abrir]'); await p.waitForSelector('#nota-texto'); await p.fill('#nota-texto', 'Die Wohnung ist klein, aber schön.'); await p.click('#guardar-nota');
  await p.waitForFunction(() => document.getElementById('nota-estado').textContent.length > 0); await p.waitForTimeout(300);
  const nota = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const tx = q.result.transaction('kv'), t = tx.objectStore('kv'), ks = t.getAllKeys(); ks.onsuccess = () => { const k = ks.result.filter(x => /^mazo:/.test(x)); r(k); }; }; }));
  ok(nota.includes('mazo:items') && nota.includes('mazo:notas'), 'el mazo y la frase propia quedaron en IndexedDB (no en localStorage): ' + nota.join());
  ok(await p.evaluate(() => !Object.keys(localStorage).some(k => /mazo|genero|dg\./i.test(k))), 'nada del progreso va a localStorage');
  await p.click('#volver-mazo'); await p.waitForSelector('#repasar-mazo, #repasar-igual'); await p.click('#repasar-mazo, #repasar-igual');
  for (let i = 0; i < 40; i++) { await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break; await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: un repaso del mazo termina');
  // T7: Pasado SIN RED: sólo viajan datos.json y los textos (los ejercicios se generan en el navegador); una serie y un verbo conjugado terminan,
  // la ficha sale, lo fallado entra al mazo y todo queda en IndexedDB (nada en localStorage)
  ok(['datos', 'marcos', 'moldes', 'feedback', 'decision', 'leccion'].every(f => cache.urls.some(u => u.endsWith(`/content/pasado/${f}.json`))), 'el tema «pasado» está en el precache');
  ok(!cache.urls.some(u => /\/content\/pasado\/(ejercicios|conjugar)\.json$/.test(u)), 'los ejercicios de Pasado no viajan: se generan en el navegador desde datos.json');
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  await p.click('#pasado-practicar'); await p.waitForSelector('#a-practicar-pasado, button.opcion');
  if (await p.$('#a-practicar-pasado')) await p.click('#a-practicar-pasado');
  let falloP = false;
  for (let i = 0; i < 60; i++) {
    await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break;
    const ops = await p.$$eval('button.opcion', bs => bs.map(b => b.dataset.opcion));
    await p.click(`[data-opcion="${ops[i === 0 ? 1 : 0]}"]`); await p.waitForSelector('#siguiente');
    if (await p.$('.panel.fallo')) { falloP = true; ok(/\S/.test(await p.textContent('.feedback')), 'SIN RED: el fallo de Pasado muestra su diagnóstico'); }
    await p.click('#siguiente');
  }
  await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una serie de Pasado termina: ' + await p.textContent('#resultado'));
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]'); await p.click('#pasado-conjugar');
  await p.waitForSelector('#a-practicar-pasado, #conjugar-sugerido'); if (await p.$('#a-practicar-pasado')) await p.click('#a-practicar-pasado');
  await p.waitForSelector('[data-verbo="fahren"]'); await p.click('[data-verbo="fahren"]');
  for (let i = 0; i < 80; i++) { await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break; await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#ficha-verbo'); ok(await p.$$eval('#ficha-verbo tbody tr', t => t.length) === 6, 'SIN RED: conjugar un verbo termina con su ficha de 6 personas');
  await p.waitForTimeout(300);
  const pas = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const t = q.result.transaction('kv').objectStore('kv'), a = t.get('motor:dg.pasado'), c = t.get('motor:dg.pasado-conjugar'); c.onsuccess = () => { a.onsuccess; r([a.result ? JSON.parse(a.result).stats.answered : 0, c.result ? JSON.parse(c.result).stats.answered : 0]); }; }; }));
  ok(falloP && pas[0] >= 10 && pas[1] >= 12, 'el progreso de Pasado (piezas y conjugar) quedó en IndexedDB (Chromium real): ' + pas.join(' y '));
  ok(await p.evaluate(() => !Object.keys(localStorage).some(k => /pasado|dg\./i.test(k))), 'nada del progreso de Pasado va a localStorage');
  await p.goto(base); await p.waitForSelector('#abrir-mazo'); await p.click('#abrir-mazo'); await p.waitForSelector('#lista-mazo');
  ok(await p.$$eval('#lista-mazo li', l => l.some(x => /Pasado/.test(x.textContent))), 'SIN RED: lo que falló en Pasado está en «Mi mazo»');
  ok(errs.length === 0, 'sin errores de página' + (errs.length ? ': ' + errs[0] : ''));
  await ctx.close(); srv.close();
}
await b.close();
console.log(fallos ? `\n${fallos} comprobaciones fallidas` : '\nPWA OK');
process.exit(fallos ? 1 : 0);
