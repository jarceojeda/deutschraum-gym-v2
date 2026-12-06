// Capturas del estado FINAL (tras las animaciones) para mirar el diseño a ojo: node tools/capturas.js <carpeta>
// Inicio, pregunta, tras un fallo, Consulta (lecciones) y Ajustes, en claro y oscuro, a 360 y 393 px de ancho.
import { cargarPlaywright, construirSitio, servir } from './navegador.js';
import fs from 'node:fs'; import path from 'node:path';
const carpeta = process.argv[2] || 'capturas'; fs.mkdirSync(carpeta, { recursive: true });
const { chromium } = cargarPlaywright(); construirSitio();
const b = await chromium.launch({ args: ['--no-sandbox'] }); const { srv, port } = await servir('/'); const base = `http://127.0.0.1:${port}/`;
for (const ancho of [360, 393]) for (const esquema of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 800 }, deviceScaleFactor: 2, colorScheme: esquema, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await ctx.newPage(); await p.goto(base); await p.waitForSelector('body[data-listo="1"]');
  const foto = async (n) => { await p.waitForTimeout(600); await p.screenshot({ path: path.join(carpeta, `${ancho}-${esquema}-${n}.png`) }); };
  await foto('inicio');
  await p.click('#mix'); await p.waitForSelector('.dock'); await foto('pregunta');
  await p.click('.dock .btn.ghost'); await p.waitForSelector('#next'); await foto('tras-fallo');
  await p.goto(base); await p.waitForSelector('#consulta'); await p.click('#consulta'); await p.waitForSelector('.lec-grupo'); await p.click('.lec-grupo summary'); await foto('consulta');
  await p.goto(base); await p.waitForSelector('[aria-label="Ajustes"]'); await p.click('[aria-label="Ajustes"]'); await foto('ajustes');
  await ctx.close();
}
srv.close(); await b.close(); console.log('capturas en', carpeta);
