// Entrada del navegador: abre IndexedDB, monta la interfaz y registra el service worker.
import './ui/dgui-util.js';
import './ui/dgui-fmt.js';
import './ui/dgui-rules.js';
import './ui/dgui-retention.js';
import './ui/dgui-tablas.js';
import './ui/dgui-sufijos.js';
import './ui/dgui-voice.js';
import './ui/dgui-palabras.js';
import './ui/dgui-variants.js';
import './ui/dgui-inputs.js';
import './ui/dgui-pwa.js';
import './ui/dgui-app.js';
import { abrirDB, crearAlmacenMotor } from './storage/index.js';
import { cargarContenido, montar } from './arranque.js';

const raiz = document.getElementById('app');
const leer = (ruta) => fetch(ruta).then((r) => { if (!r.ok) throw new Error(ruta + ': ' + r.status); return r.json(); });

function aviso(texto) {
  const p = document.createElement('p'); p.className = 'notice warn'; p.setAttribute('role', 'alert'); p.textContent = texto;
  raiz.replaceChildren(p);
}

(async () => {
  let almacen;
  try { almacen = await crearAlmacenMotor(await abrirDB(), { prefijo: 'dg:' }); } catch { aviso('No pude abrir el almacenamiento del navegador: el progreso no se guardaría. Prueba fuera del modo privado.'); return; }
  try { montar({ win: window, raiz, almacen, contenido: await cargarContenido(leer) }); } catch { aviso('No pude cargar los ejercicios. Conéctate una vez para descargarlos.'); return; }
  document.body.dataset.listo = '1';
})();
