// API de voz simulada para las pruebas (no es una prueba): imita speechSynthesis y SpeechSynthesisUtterance del navegador.
export function crearSintesis({ voces = [{ name: 'Voz DE', lang: 'de-DE', localService: true }], error = null, silencio = false, cargaTarde = false } = {}) {
  const oyentes = {}, dichas = [];
  let lista = cargaTarde ? [] : voces;
  const synth = {
    dichas, cancelaciones: 0, speaking: false,
    getVoices: () => lista,
    addEventListener: (t, f) => { (oyentes[t] ||= []).push(f); },
    removeEventListener: (t, f) => { oyentes[t] = (oyentes[t] || []).filter((x) => x !== f); },
    cancel() { synth.cancelaciones++; if (synth._u && synth._u.onerror) { const u = synth._u; synth._u = null; u.onerror({ error: 'interrupted' }); } },
    speak(u) {
      synth._u = u; dichas.push({ texto: u.text, lang: u.lang, rate: u.rate, voz: u.voice && u.voice.name });
      if (silencio) return;   // nunca responde: prueba el tope de espera
      setTimeout(() => { if (synth._u !== u) return; synth._u = null; if (error) u.onerror && u.onerror({ error }); else u.onend && u.onend({}); }, 1);
    },
    cargar() { lista = voces; (oyentes.voiceschanged || []).forEach((f) => f({})); },
  };
  class Utterance { constructor(text) { this.text = text; } }
  return { synth, Utterance };
}
