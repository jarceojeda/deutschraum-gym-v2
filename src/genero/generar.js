// Generador de «Género» (T6), puro: de los datos originales saca las terminaciones, los sustantivos y los ejercicios del motor.
const ascii = (t) => t.replace(/ö/g, 'oe').replace(/ä/g, 'ae').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/Ö/g, 'oe').replace(/Ä/g, 'ae').replace(/Ü/g, 'ue').toLowerCase();
export const ARTICULO = { m: 'der', f: 'die', n: 'das' };
export const OPCIONES = ['der', 'die', 'das'];

/** → {terminaciones:[terminacion…], sustantivos:[sustantivo…], ejercicios:[item…]} */
export function generar({ TERMINACIONES, GRUPOS, SIN_PISTA }) {
  const terminaciones = [], sustantivos = [], ejercicios = [];
  const grupoDe = new Map(GRUPOS.flatMap((g) => g.fines.map((f) => [f, g.id])));
  const ej = (s, extra) => {
    const art = ARTICULO[s.genero];
    ejercicios.push({
      id: s.id, module: 'artikel', level: s.nivel, type: 'cloze', skill: 'genero', pool: 'genero',
      prompt: `___ ${s.sustantivo}`, lemma: s.sustantivo, answer: art, accept: [art], options: [...OPCIONES],
      hint: `Pista: «${s.es}»`, translation: s.es, needs_translation: true,
      explanation: extra.explicacion, conceptIds: [], errorTag: `genero:${s.tipo === 'sin-pista' ? 'sin-pista' : s.fin.slice(1)}`, source: 'v2:genero',
      meta: { chunk: s.id, sustantivo: s.sustantivo, genero: s.genero, tipo: s.tipo, ...(s.fin ? { fin: s.fin, terminacion: s.fin.slice(1) } : {}), ...extra.meta,
        tipos: Object.fromEntries(OPCIONES.filter((o) => o !== art).map((o) => [o, { t: extra.tipo(o) }])) },
    });
  };
  for (const t of TERMINACIONES) {
    const art = ARTICULO[t.genero], g = grupoDe.get(t.id);
    if (!g) throw new Error(`la terminación ${t.id} no está en ningún grupo`);
    const mk = (n, genero, tipo) => ({ id: `ge-${tipo === 'terminacion' ? 't' : 'e'}-${t.id}-${ascii(n[0])}`, de: `${ARTICULO[genero]} ${n[0]}`, articulo: ARTICULO[genero], sustantivo: n[0], genero, es: n[1], tipo, fin: t.fin, nivel: n[2], tags: [tipo, t.id] });
    const dePropias = t.nombres.map((n) => mk(n, t.genero, 'terminacion'));
    const exc = t.excepciones.map(([genero, sust, es]) => mk([sust, es, 'A2'], genero, 'excepcion'));
    terminaciones.push({
      id: t.id, fin: t.fin, articulo: art, genero: t.genero, fiabilidad: t.fiabilidad, grupo: g, nivel: t.nivel, regla: t.regla,
      excepciones: exc.map((s) => ({ de: s.de, es: s.es })), ejemplos: dePropias.slice(0, 3).map((s) => ({ de: s.de, es: s.es })),
    });
    for (const s of dePropias) {
      sustantivos.push(s);
      ej(s, { tipo: () => 'terminacion', explicacion: `«${s.de}» (${s.es}): ${t.fin} → ${art}.`, meta: { grupo: g, fiabilidad: t.fiabilidad } });
    }
    for (const s of exc) {
      sustantivos.push(s);
      ej(s, { tipo: (o) => (o === art ? 'excepcion' : 'excepcion-otro'), explicacion: `«${s.de}» (${s.es}) es una excepción: termina en ${t.fin}, pero lleva «${s.articulo}».`, meta: { grupo: g, normal: art } });
    }
  }
  for (const [genero, sust, es, nivel] of SIN_PISTA) {
    const s = { id: `ge-s-${ascii(sust)}`, de: `${ARTICULO[genero]} ${sust}`, articulo: ARTICULO[genero], sustantivo: sust, genero, es, tipo: 'sin-pista', nivel, tags: ['sin-pista'] };
    sustantivos.push(s);
    ej(s, { tipo: () => 'sin-pista', explicacion: `«${s.de}» (${es}): el final no da pista; apréndela entera, con su artículo.`, meta: {} });
  }
  return { terminaciones, sustantivos, ejercicios };
}
