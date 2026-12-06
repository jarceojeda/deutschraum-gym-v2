// Arnés de las pruebas de pantalla: monta la app REAL (interfaz + motor + contenido de content/) en jsdom con un almacén en memoria.
// `w.localStorage` es ese almacén: así las pruebas inspeccionan lo que la app guardó (progreso en «dg.progress», ajustes en «dg.ui»).
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { cargarContenido, montar } from '../src/arranque.js';
import { RAIZ } from './helpers.js';

const ORDEN = ['util', 'fmt', 'rules', 'retention', 'tablas', 'sufijos', 'voice', 'palabras', 'variants', 'inputs', 'pwa', 'app'];
const CODIGO = ORDEN.map((n) => fs.readFileSync(path.join(RAIZ, 'src', 'ui', `dgui-${n}.js`), 'utf8')).join('\n');
const CONTENIDO = await cargarContenido(async (ruta) => JSON.parse(fs.readFileSync(path.join(RAIZ, ruta), 'utf8')));
const abiertas = [];

// Como window.localStorage: getItem/setItem/removeItem y también length/key (algunas pruebas copian todo el almacén).
function almacenEnMemoria() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); },
    key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; },
  };
}

/** Abre una ventana con la app montada. `before(w)` prepara el almacén (w.localStorage) o la ventana antes de montar. */
export function abrirApp({ seed = 11, autoMs = 1400, ajustes = null, before = null } = {}) {
  const almacen = almacenEnMemoria();
  if (ajustes) almacen.setItem('dg.ui', JSON.stringify(ajustes));
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { runScripts: 'outside-only', url: 'http://localhost/', pretendToBeVisual: true });
  const w = dom.window;
  Object.defineProperty(w, 'localStorage', { value: almacen, configurable: true });
  if (before) before(w);
  w.eval(CODIGO);
  montar({ win: w, raiz: w.document.getElementById('app'), almacen, contenido: structuredClone(CONTENIDO), semilla: seed, autoMs });
  abiertas.push(dom);
  return dom;
}

export function cerrarTodas() { abiertas.splice(0).forEach((d) => { try { d.window.close(); } catch { /* ya cerrada */ } }); }
