// Comprobación REAL de la PWA en Chromium: sirve _site/ por http en localhost (en la raíz y en una subruta, como GitHub Pages),
// registra el service worker, verifica caché, instalabilidad y que la app arranca y conserva el progreso SIN RED.
// Uso: node tools/check-pwa.js   (usa Playwright ya instalado; no es dependencia del proyecto)
import { cargarPlaywright, construirSitio, servir, vozSimulada, SITIO } from './navegador.js';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = cargarPlaywright();
construirSitio();

let fallos = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✖ ') + m); if (!c) fallos++; };

const b = await chromium.launch({ args: ['--no-sandbox'] });
for (const prefijo of ['/', '/deutschraum-gym-v2/']) {
  console.log('\n== servido en ' + prefijo);
  const { srv, port } = await servir(prefijo), base = `http://127.0.0.1:${port}${prefijo}`;
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
  await ctx.addInitScript(vozSimulada);   // T8: voz del sistema simulada (con voz alemana; «#sin-aleman» y «#sin-soporte» sin ella)
  await ctx.addInitScript(() => { window.__gruposAbiertos = true; });   // T8c: el inicio trae los grupos plegados; aquí se abren para pulsar los botones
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
  // T10 · B: la Consulta SIN RED: el índice y TODAS las lecciones salen de la caché; cada lección se abre y se vuelve
  await p.click('#consulta-btn'); await p.waitForSelector('#consulta-volver');
  { const ids = await p.$$eval('button.consulta-fila', (bs) => bs.map((b) => b.id)); let abiertas = 0;
    for (const id of ids) { await p.click('#' + id); await p.waitForSelector('#consulta-articulo'); if ((await p.textContent('#consulta-articulo p')).length > 40 && await p.$('#consulta-articulo [lang="de"]')) abiertas++; await p.click('#consulta-atras'); await p.waitForSelector('#consulta-volver'); }
    ok(ids.length >= 14 && abiertas === ids.length, `SIN RED: la Consulta abre sus ${ids.length} lecciones (${abiertas} con texto y alemán marcado)`); }
  ok(cache.urls.some(u => u.endsWith('/content/consulta/indice.json')), 'la caché trae el índice de la Consulta');
  await p.click('#consulta-volver'); await p.waitForSelector('#sprint');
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
  await p.click('#caso-dos-vias'); await p.click('#a-practicar-moldes');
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
  // T8b: Caso SIN RED (lección, 10 piezas de preposiciones con Dativ, resumen) y mezcla
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  await p.click('#caso-dativ'); await p.click('#a-practicar-caso');
  for (let i = 0; i < 80; i++) { await p.waitForSelector('button.opcion, #resultado'); if (await p.$('#resultado')) break; await p.click('button.opcion'); await p.waitForSelector('#siguiente'); await p.click('#siguiente'); }
  await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una serie de Caso (Dativ) termina: ' + await p.textContent('#resultado'));
  await p.click('#inicio'); await p.click('#caso-mezcla'); await p.waitForSelector('button.opcion'); ok(/1 \/ 12/.test(await p.textContent('#avance')), 'SIN RED: la mezcla trae 12 huecos');
  ok(await p.evaluate(() => !!document.querySelector('#caso-rotulo')), 'Caso muestra su rótulo');
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]'); ok(await p.evaluate(() => !!document.querySelector('#siguiente-recomendado') && document.querySelectorAll('.tema-tile').length === 4 && !!document.querySelector('#consulta-btn')), 'el inicio trae «Siguiente recomendado», los 4 temas (Preposiciones, Verbos, Sustantivos, Frases) y «Consulta»');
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
  // T9: Caso y adjetivos SIN RED: el tema y su código están en el precache (y la tabla de la v1 no); una serie de artículos, una de adjetivos y el Sprint terminan;
  // un fallo muestra su diagnóstico con la rutina; lo fallado entra al mazo con su tema; el progreso queda en IndexedDB y nada va a localStorage.
  ok(['ejercicios', 'feedback', 'decision', 'leccion'].every(f => cache.urls.some(u => u.endsWith(`/content/declinacion/${f}.json`))) && ['src/ui/declinacion.js', 'src/declinacion/ruta.js', 'src/declinacion/diagnostico.js', 'src/declinacion/tablas.js'].every(f => cache.urls.some(u => u.endsWith('/' + f))), 'Caso y adjetivos (contenido y código) está en el precache');
  ok(!cache.urls.some(u => /\/content\/(tablas|deklination)\//.test(u)), 'la tabla de la v1 no viaja en el sitio');
  const respD = await p.evaluate(async () => Object.fromEntries((await (await fetch('content/declinacion/ejercicios.json')).json()).items.map(e => [e.id, e.answer])));
  ok(Object.keys(respD).length >= 160, 'SIN RED: los ejercicios de Caso y adjetivos se leen del caché (' + Object.keys(respD).length + ')');
  let falloD = false;
  const jugarD = async (tope) => {
    for (let i = 0; i < tope; i++) {
      await p.waitForSelector('button.opcion, #resultado, #sprint-aciertos'); if (await p.$('#resultado, #sprint-aciertos')) break;
      const { id, ops } = await p.evaluate(() => ({ id: document.getElementById('app').dataset.item, ops: [...document.querySelectorAll('button.opcion')].map(b => b.dataset.opcion) }));
      await p.click(`[data-opcion="${i === 1 && !falloD ? ops.find(o => o !== respD[id]) : respD[id]}"]`); await p.waitForSelector('#siguiente');
      if (await p.$('.panel.fallo')) { falloD = true; ok(/\S/.test(await p.textContent('.feedback')) && await p.$$eval('.rutina li', l => l.length === 3) && await p.$('.rutina li.decisivo') !== null, 'SIN RED: el fallo de Caso y adjetivos muestra su diagnóstico y la rutina con el paso que decidía'); }
      await p.click('#siguiente');
    }
  };
  await p.goto(base); await p.waitForSelector('body[data-listo="1"]'); await p.click('#decl-articulo'); await p.waitForSelector('#a-practicar-declinacion, button.opcion');
  if (await p.$('#a-practicar-declinacion')) await p.click('#a-practicar-declinacion');
  await jugarD(12); await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una serie de artículos termina: ' + await p.textContent('#resultado'));
  await p.goto(base); await p.waitForSelector('#decl-adjetivo'); await p.click('#decl-adjetivo'); await p.waitForSelector('#a-practicar-declinacion, button.opcion');
  if (await p.$('#a-practicar-declinacion')) await p.click('#a-practicar-declinacion');
  await jugarD(12); await p.waitForSelector('#resultado'); ok(/de \d+ a la primera/.test(await p.textContent('#resultado')), 'SIN RED: una serie de adjetivos termina');
  await p.goto(base); await p.waitForSelector('#sprint-declinacion'); await p.click('#sprint-declinacion'); await p.waitForSelector('#empezar-sprint-declinacion'); await p.click('#empezar-sprint-declinacion');
  await jugarD(25); await p.waitForSelector('#sprint-aciertos'); ok(/de 20 correctas/.test(await p.textContent('#sprint-aciertos')), 'SIN RED: el Sprint de Caso y adjetivos termina: ' + await p.textContent('#sprint-aciertos'));
  await p.waitForTimeout(300);
  const dec = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const t = q.result.transaction('kv').objectStore('kv'), a = t.get('motor:dg.declinacion'), c = t.get('sprint-declinacion:historial'); c.onsuccess = () => { a.onsuccess; r([a.result ? JSON.parse(a.result).stats.answered : 0, c.result ? c.result.length : 0]); }; }; }));
  ok(falloD && dec[0] >= 40 && dec[1] === 1, 'el progreso y el Sprint de Caso y adjetivos quedaron en IndexedDB (Chromium real): ' + dec.join(' y '));
  ok(await p.evaluate(() => !Object.keys(localStorage).some(k => /declinacion|dg\./i.test(k))), 'nada del progreso de Caso y adjetivos va a localStorage');
  await p.goto(base); await p.waitForSelector('#abrir-mazo'); await p.click('#abrir-mazo'); await p.waitForSelector('#lista-mazo');
  ok(await p.$$eval('#lista-mazo li', l => l.some(x => /Caso y adjetivos/.test(x.textContent))), 'SIN RED: lo que falló en Caso y adjetivos está en «Mi mazo»');
  await p.goto(base); await p.waitForSelector('#progreso-btn'); await p.click('#progreso-btn'); await p.waitForSelector('#declinacion-progreso');
  ok(await p.$$eval('#declinacion-progreso [data-modo-declinacion]', l => l.length === 2), 'SIN RED: «Mi progreso» muestra artículos y adjetivos');
  // T8: Hablar SIN RED: la lección y el código están en el precache; Piezas, Moldes y Pasado se juegan con la voz simulada; el registro y lo fallado quedan en IndexedDB;
  // y sin voz alemana / sin soporte de voz la serie se hace igual (con aviso). Nada de esto toca localStorage.
  ok(cache.urls.some(u => u.endsWith('/content/caso/leccion.json')) && ['src/caso/ruta.js', 'src/ui/caso.js', 'src/inicio/recomendar.js'].every(f => cache.urls.some(u => u.endsWith('/' + f))), 'Caso e inicio ordenado (lección y código) están en el precache');
  ok(cache.urls.some(u => u.endsWith('/content/hablar/leccion.json')) && ['voz', 'ruta', 'registro'].every(f => cache.urls.some(u => u.endsWith(`/src/hablar/${f}.js`))) && cache.urls.some(u => u.endsWith('/src/ui/hablar.js')), 'Hablar (lección y código) está en el precache');
  const serieHablar = async (nivel, tope = 14) => { for (let i = 0; i < tope && !(await p.$('#resultado')); i++) { await p.waitForSelector('#nivel-solo, #nivel-repeti, #resultado'); if (await p.$('#resultado')) break; await p.click(i === 1 && nivel === '#nivel-solo' ? '#nivel-no' : nivel); if (await p.$('#siguiente')) await p.click('#siguiente'); } await p.waitForSelector('#resultado'); };
  for (const [id, nombre] of [['#hablar-piezas', 'Piezas'], ['#hablar-moldes', 'Moldes'], ['#hablar-pasado', 'Pasado']]) {
    await p.goto(base); await p.waitForSelector('body[data-listo="1"]'); await p.click(id);
    await p.waitForSelector('#a-practicar-hablar, #hablar-empezar'); if (await p.$('#a-practicar-hablar')) await p.click('#a-practicar-hablar');
    await p.click('#hablar-empezar'); await p.waitForSelector('#oir'); await p.click('#oir'); await p.waitForFunction(() => (window.__dichas || []).length >= 1);
    ok(!(await p.evaluate(() => window.__dichas.at(-1)[0])).includes('___'), `SIN RED: Hablar ${nombre} dice la frase completa con la voz del sistema`);
    await serieHablar('#nivel-solo'); ok(/\d+ solas, \d+ con esfuerzo, \d+ que no te salieron/.test(await p.textContent('#resultado')), `SIN RED: una serie de Hablar ${nombre} termina: ` + await p.textContent('#resultado'));
  }
  await p.waitForTimeout(300);
  const hab = await p.evaluate(() => new Promise(r => { const q = indexedDB.open('deutschraum-gym'); q.onsuccess = () => { const t = q.result.transaction('kv').objectStore('kv'), ks = t.getAllKeys(); ks.onsuccess = () => { const g = t.get('hablar:registro'); g.onsuccess = () => r({ claves: ks.result.filter(k => /hablar/.test(k)), n: Object.keys(g.result || {}).length }); }; }; }));
  ok(hab.n >= 15 && hab.claves.includes('motor:dg.hablar-piezas') && hab.claves.includes('hablar:registro'), 'el progreso de Hablar quedó en IndexedDB (Chromium real): ' + JSON.stringify(hab));
  await p.goto(base); await p.waitForSelector('#hablar-piezas'); await p.click('#hablar-piezas'); await p.waitForSelector('#hablar-silencio'); await p.click('#hablar-silencio');
  await serieHablar('#nivel-repeti'); ok(/repetidas/.test(await p.textContent('#resultado')), 'SIN RED: el modo en silencio termina');
  await p.goto(base); await p.waitForSelector('#abrir-mazo'); await p.click('#abrir-mazo'); await p.waitForSelector('#lista-mazo');
  ok(await p.$$eval('#lista-mazo li', l => l.some(x => /Hablar/.test(x.textContent))), 'SIN RED: lo que «no me salió» en Hablar está en «Mi mazo» con tema Hablar');
  for (const caso of ['#sin-aleman', '#sin-soporte']) {
    await p.goto(base + caso); await p.reload(); await p.waitForSelector('body[data-listo="1"]'); await p.click('#hablar-piezas'); await p.waitForSelector('#hablar-empezar');
    ok(await p.$('#voz-aviso') !== null, `SIN RED, ${caso.slice(1)}: aviso claro en español`); await p.click('#hablar-empezar'); await p.waitForSelector('#oir');
    ok(await p.$eval('#oir', b => b.disabled), `SIN RED, ${caso.slice(1)}: «Oír» desactivado, la serie sigue disponible`); await serieHablar('#nivel-solo');
    ok(/solas/.test(await p.textContent('#resultado')), `SIN RED, ${caso.slice(1)}: la serie termina sin voz`);
  }
  ok(await p.evaluate(() => !Object.keys(localStorage).some(k => /hablar|dg\./i.test(k))), 'nada del progreso de Hablar va a localStorage');
  // T11 · el inicio REAL (grupos como los ve Jorge) SIN RED: «Siguiente recomendado», las 4 pantallas de tema, la Consulta y volver; todo content/ publicado está en la caché; localStorage vacío.
  const archivosSitio = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivosSitio(path.join(d, e.name)) : [path.join(d, e.name)]));
  { const cacheFinal = await p.evaluate(async () => { const c = await caches.open((await caches.keys())[0]); return (await c.keys()).map(r => new URL(r.url).pathname); });
    const esperados = archivosSitio(path.join(SITIO, 'content')).map(f => path.relative(SITIO, f).split(path.sep).join('/'));
    const faltan = esperados.filter(f => !cacheFinal.some(u => u.endsWith('/' + f)));
    ok(esperados.length >= 40 && faltan.length === 0, `el precache trae TODO content/ publicado (${esperados.length} archivos)` + (faltan.length ? ': faltan ' + faltan.slice(0, 3).join(', ') : '')); }
  await p.reload(); await p.waitForSelector('body[data-listo="1"]');
  await p.evaluate(() => { window.__gruposAbiertos = false; });
  await p.click('#consulta-btn'); await p.waitForSelector('#consulta-volver'); await p.click('#consulta-volver'); await p.waitForSelector('#siguiente-recomendado');   // repinta el inicio sin «abrirlo todo»
  { const r = await p.evaluate(() => [...document.querySelectorAll('#app button, #app summary, #app a[href]')].filter(e => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().height > 0).map(e => e.id));
    ok(r.filter(x => x !== 'instalar').length <= 8 && ['siguiente-recomendado', 'tema-preposiciones', 'tema-verbos', 'tema-sustantivos', 'tema-frases'].every(x => r.includes(x)), 'SIN RED: el inicio real muestra ≤ 8 entradas: ' + r.join(' ')); }
  for (const t of ['preposiciones', 'verbos', 'sustantivos', 'frases']) {
    await p.click(`#tema-${t}`); await p.waitForSelector('#tema-volver');
    const filas = await p.$$eval('#app button.fila', bs => bs.filter(b => b.checkVisibility({ visibilityProperty: true })).length);
    ok(filas >= 3 && filas <= 5, `SIN RED: el tema «${t}» abre con ${filas} filas (3–5)`);
    await p.click('#tema-volver'); await p.waitForSelector('#siguiente-recomendado');
  }
  await p.click('#siguiente-recomendado'); await p.waitForSelector('button.opcion, #a-practicar, #practicar-hecho, .practica, #app[data-pantalla]');
  ok(await p.evaluate(() => document.getElementById('app').dataset.pantalla !== 'inicio'), 'SIN RED: «Siguiente recomendado» abre una práctica o su lección');
  ok(await p.evaluate(() => localStorage.length === 0), 'localStorage está vacío (el progreso va a IndexedDB)');
  ok(errs.length === 0, 'sin errores de página' + (errs.length ? ': ' + errs[0] : ''));
  await ctx.close(); srv.close();
}
await b.close();
console.log(fallos ? `\n${fallos} comprobaciones fallidas` : '\nPWA OK');
process.exit(fallos ? 1 : 0);
