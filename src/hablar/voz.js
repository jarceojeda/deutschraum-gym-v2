// Voz del sistema (T8 · DISEÑO P8): oír el modelo con la Web Speech API. Sin reconocimiento de voz: aquí sólo se HABLA, nunca se escucha ni se graba.
// Todo es inyectable (`synth`, `Utterance`) para probarlo con una API simulada. Si no hay soporte o no hay voz alemana, `oir` devuelve el motivo y nada se rompe.
export const VELOCIDAD = { normal: 0.95, lenta: 0.6 };
const AVISOS = {
  'sin-soporte': 'Este navegador no puede hablar en voz alta, así que no podrás oír el modelo. Puedes seguir: lee la frase y dila tú.',
  'sin-aleman': 'Tu celular no tiene una voz en alemán instalada. Agrégala en Ajustes, en «Texto a voz» (síntesis de voz), y vuelve a abrir la app. Mientras tanto puedes seguir: lee la frase y dila tú.',
};

const esAleman = (v) => /^de([-_]|$)/i.test(v && v.lang || '');
/** La mejor voz alemana: de-DE antes que de-AT/de-CH, y local (funciona sin red) antes que de red. */
export function elegirVoz(voces) {
  const de = Array.from(voces || []).filter(esAleman); if (!de.length) return null;
  const punto = (v) => (v.localService ? 2 : 0) + (/^de[-_]de$/i.test(v.lang) ? 1 : 0);
  return de.reduce((m, v) => (punto(v) > punto(m) ? v : m));
}

export function crearVoz({ synth = null, Utterance = null, espera = 1500, tope = 20000 } = {}) {
  const soporte = !!(synth && Utterance && typeof synth.speak === 'function' && typeof synth.getVoices === 'function');
  let voz = null, estado = soporte ? { codigo: 'sin-aleman', voz: null, aviso: AVISOS['sin-aleman'] } : { codigo: 'sin-soporte', voz: null, aviso: AVISOS['sin-soporte'] };
  const refrescar = () => {
    if (!soporte) return estado;
    let v = null; try { v = elegirVoz(synth.getVoices()); } catch { /* sin lista de voces */ }
    voz = v; estado = v ? { codigo: 'ok', voz: v.name, aviso: null } : { codigo: 'sin-aleman', voz: null, aviso: AVISOS['sin-aleman'] };
    return estado;
  };
  /** Las voces suelen llegar tarde: se espera `voiceschanged` hasta `espera` ms. */
  function preparar() {
    if (!soporte) return Promise.resolve(estado);
    if (refrescar().codigo === 'ok') return Promise.resolve(estado);
    return new Promise((res) => {
      let listo = false; const fin = () => { if (listo) return; listo = true; clearTimeout(t); try { synth.removeEventListener('voiceschanged', alCambiar); } catch { /* nada */ } res(refrescar()); };
      const alCambiar = () => { if (refrescar().codigo === 'ok') fin(); };
      const t = setTimeout(fin, espera);
      try { synth.addEventListener('voiceschanged', alCambiar); } catch { fin(); }
    });
  }
  function parar() { if (soporte) { try { synth.cancel(); } catch { /* nada */ } } }
  /** Dice el texto en alemán. Siempre resuelve: {ok:true} o {ok:false, motivo}. */
  function oir(texto, { lenta = false } = {}) {
    if (!soporte) return Promise.resolve({ ok: false, motivo: 'sin-soporte' });
    if (!voz && refrescar().codigo !== 'ok') return Promise.resolve({ ok: false, motivo: 'sin-aleman' });
    const t = String(texto == null ? '' : texto).normalize('NFC').trim(); if (!t) return Promise.resolve({ ok: false, motivo: 'vacio' });
    return new Promise((res) => {
      let hecho = false; const fin = (r) => { if (hecho) return; hecho = true; clearTimeout(reloj); res(r); };
      const reloj = setTimeout(() => fin({ ok: false, motivo: 'sin-respuesta' }), tope);
      try {
        parar();
        const u = new Utterance(t); u.lang = voz.lang || 'de-DE'; u.voice = voz; u.rate = lenta ? VELOCIDAD.lenta : VELOCIDAD.normal; u.pitch = 1; u.volume = 1;
        u.onend = () => fin({ ok: true });
        u.onerror = (e) => fin(e && /interrupted|canceled|cancelled/i.test(e.error || '') ? { ok: false, motivo: 'interrumpido' } : { ok: false, motivo: 'error' });
        synth.speak(u);
      } catch { fin({ ok: false, motivo: 'error' }); }
    });
  }
  return { preparar, oir, parar, estado: () => estado, get soporte() { return soporte; } };
}

/** La voz del navegador real (en las pruebas se inyecta otra). */
export const vozDelNavegador = (win, opciones = {}) => crearVoz({ synth: win && win.speechSynthesis, Utterance: win && win.SpeechSynthesisUtterance, ...opciones });
