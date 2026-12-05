import { abrirDB } from './storage/index.js';

const estado = document.getElementById('estado');
const botonInstalar = document.getElementById('instalar');

async function probarAlmacen() {
  const a = await abrirDB();
  const n = ((await a.get('visitas')) || 0) + 1;
  await a.set('visitas', n);
  a.close();
  return n;
}

async function registrarSW() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return false;
  await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  return true;
}

let aviso = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; botonInstalar.hidden = false; });
botonInstalar.addEventListener('click', async () => { if (aviso) { aviso.prompt(); await aviso.userChoice; aviso = null; botonInstalar.hidden = true; } });

(async () => {
  const partes = [];
  try { partes.push(`Progreso guardado en este dispositivo (visita ${await probarAlmacen()}).`); }
  catch { partes.push('No pude abrir el almacenamiento: el progreso no se guardará.'); }
  try { partes.push((await registrarSW()) ? 'Lista para usar sin conexión.' : 'Sin modo sin conexión en este contexto.'); }
  catch { partes.push('No pude activar el modo sin conexión.'); }
  estado.textContent = partes.join(' ');
  document.body.dataset.listo = '1';
})();
