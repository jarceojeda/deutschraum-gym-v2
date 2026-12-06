// Arranque: abre IndexedDB, carga el tema de preposiciones (bajo demanda) y monta el modo Piezas.
import { abrirDB } from './storage/index.js';
import { cargarPreposiciones, cargarOrden, cargarMoldes, cargarVerbos, cargarGenero, cargarPasado, cargarHablar, cargarCaso, cargarDeclinacion, cargarConsulta } from './ui/contenido.js';
import { montarPiezas } from './ui/piezas.js';

const raiz = document.getElementById('app');

async function registrarSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return 'Sin modo sin conexión en este contexto.';
  await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  return 'Lista para usar sin conexión.';
}

function aviso(texto) {
  raiz.replaceChildren();
  const p = document.createElement('p'); p.className = 'aviso'; p.setAttribute('role', 'alert'); p.textContent = texto; raiz.append(p);
}

let instalacion = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); instalacion = e;
  const b = document.getElementById('instalar');
  if (b) { b.hidden = false; b.onclick = async () => { instalacion.prompt(); await instalacion.userChoice; instalacion = null; b.hidden = true; }; }
});

(async () => {
  let almacen, datos;
  try { almacen = await abrirDB(); } catch { aviso('No pude abrir el almacenamiento del navegador: el progreso no se guardaría. Prueba fuera del modo privado.'); document.body.dataset.listo = 'error'; return; }
  try { datos = await cargarPreposiciones(); } catch { aviso('No pude cargar los ejercicios. Conéctate una vez para descargarlos.'); document.body.dataset.listo = 'error'; return; }
  await montarPiezas({ raiz, datos, almacen, cargarOrden, cargarMoldes, cargarVerbos, cargarGenero, cargarPasado, cargarHablar, cargarCaso, cargarDeclinacion, cargarConsulta });
  document.body.dataset.listo = '1';
  const estado = document.getElementById('estado');
  try { const t = await registrarSW(); if (estado) estado.textContent = t; } catch { if (estado) estado.textContent = 'No pude activar el modo sin conexión.'; }
  document.body.dataset.sw = '1';
})();
