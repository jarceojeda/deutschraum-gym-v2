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
import { abrirDB, crearAlmacenMotor, tomarEscritura, soltarEscritura } from './storage/index.js';
import { cargarContenido, montar } from './arranque.js';

const raiz = document.getElementById('app');
const leer = (ruta) => fetch(ruta).then((r) => { if (!r.ok) throw new Error(ruta + ': ' + r.status); return r.json(); });

function aviso(texto) {
  const p = document.createElement('p'); p.className = 'notice warn'; p.setAttribute('role', 'alert'); p.textContent = texto;
  raiz.replaceChildren(p);
}

// Un solo escritor (R05): si la app ya está abierta en otra pestaña o ventana, ésta no guarda hasta que el usuario elija «Usar aquí».
const canal = 'BroadcastChannel' in window ? new BroadcastChannel('dg-escritor') : null;
let almacen = null;
function perdido() {
  if (almacen) soltarEscritura(almacen, canal); else if (canal) canal.postMessage('soltado');
  const caja = document.createElement('div'); caja.className = 'sheet-back'; caja.id = 'otra-pestana';
  caja.innerHTML = '<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="op-t"><div class="sheet-h"><h2 id="op-t">Se abrió en otra pestaña</h2></div>'
    + '<div class="sheet-b"><p class="r-expl">Deutschraum se está usando en otra pestaña o ventana. Aquí ya no se guarda nada, para no borrar lo que hagas allá.</p></div>'
    + '<div class="sheet-f"><button class="btn primary big" type="button" id="op-recargar">Recargar aquí</button></div></div>';
  document.body.appendChild(caja);
  caja.querySelector('#op-recargar').addEventListener('click', () => location.reload());
}
function ocupado() {
  return new Promise((listo) => {
    const s = document.createElement('section'); s.className = 'notice warn'; s.id = 'ocupado'; s.setAttribute('role', 'alert');
    s.innerHTML = '<p><strong>Deutschraum está abierto en otra pestaña o ventana.</strong></p><p>Para no perder progreso, sólo una puede guardar a la vez.</p>'
      + '<button class="btn primary big" type="button" id="usar-aqui">Usar aquí</button>';
    raiz.replaceChildren(s);
    s.querySelector('#usar-aqui').addEventListener('click', async () => {
      s.querySelector('#usar-aqui').disabled = true;
      listo(await tomarEscritura({ canal, robar: true, alPerder: perdido }));
    });
  });
}

(async () => {
  let candado = await tomarEscritura({ canal, alPerder: perdido });
  if (!candado.ok) candado = await ocupado();
  try { almacen = await crearAlmacenMotor(await abrirDB(), { prefijo: 'dg:' }); } catch { aviso('No pude abrir el almacenamiento del navegador: el progreso no se guardaría. Prueba fuera del modo privado.'); return; }
  try { montar({ win: window, raiz, almacen, contenido: await cargarContenido(leer) }); } catch { aviso('No pude cargar los ejercicios. Conéctate una vez para descargarlos.'); return; }
  document.body.dataset.listo = '1';
})();
