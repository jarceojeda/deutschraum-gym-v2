// Capturas del estado FINAL (tras las animaciones) para mirar el diseño a ojo: node tools/capturas.js <carpeta>
import { cargarPlaywright, construirSitio, servir } from './navegador.js';
import fs from 'node:fs'; import path from 'node:path';
const carpeta = process.argv[2] || 'capturas'; fs.mkdirSync(carpeta, { recursive: true });
const { chromium } = cargarPlaywright(); construirSitio();
const b = await chromium.launch({ args: ['--no-sandbox'] }); const { srv, port } = await servir('/');
for (const esquema of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: esquema, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${port}/`); await p.waitForSelector('body[data-listo="1"]');
  const foto = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: path.join(carpeta, `${esquema}-${n}.png`) }); };
  await foto('inicio');
  await p.click('#practicar'); await p.click('#a-practicar'); await p.waitForSelector('button.opcion');
  // un fallo (opción distinta de la correcta, vía hint de datos) y un acierto
  let mal = false, bien = false;
  for (let i = 0; i < 40; i++) {
    const op = await p.$('button.opcion'); await op.click(); await p.waitForSelector('#siguiente');
    const fallo = await p.$('.panel.fallo');
    if (fallo && !mal) { mal = true; await foto('fallo'); } else if (!fallo && !bien) { bien = true; await foto('acierto'); }
    await p.click('#siguiente'); if (await p.$('#resultado')) break;
  }
  await p.waitForSelector('#resultado'); await foto('resumen');
  await p.click('#inicio'); await p.click('#progreso-btn'); await p.waitForSelector('#dominadas'); await foto('progreso');
  await ctx.close();
}
srv.close(); await b.close(); console.log('capturas en', carpeta);
