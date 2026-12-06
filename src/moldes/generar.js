// Generador de los moldes (T5), puro: de los datos originales (tools/moldes-datos.js) saca los marcos (`frame`) y los ejercicios del motor.
// Un marco = una plantilla fija con un hueco; cada hueco lleva sus distractores y el TIPO de cada error (de ahí sale el feedback diagnóstico).

const ART = { Nom: { m: 'der', f: 'die', n: 'das', pl: 'die' }, Akk: { m: 'den', f: 'die', n: 'das', pl: 'die' }, Dat: { m: 'dem', f: 'der', n: 'dem', pl: 'den' } };
// Tercer distractor de «dónde / adónde»: una forma que no existe en ese caso (artículo de otro género, o la -n de plural mal puesta).
const FALSO = { Akk: { m: 'der', f: 'den', n: 'den' }, Dat: { m: 'der', f: 'dem', n: 'der' } };
const OTRO = { Akk: 'Dat', Dat: 'Akk' };
const GENERO_TXT = { m: 'masculino', f: 'femenino', n: 'neutro', pl: 'plural' };

/** «den Park»: artículo + sustantivo en ese caso (en plural Dativ, el sustantivo lleva -n). */
export function forma(n, caso, art = ART[caso][n.g]) { return `${art} ${caso === 'Dat' && n.g === 'pl' ? n.dat : n.de}`; }
const sustantivoEn = (n, caso) => (caso === 'Dat' && n.g === 'pl' ? n.dat : n.de);
const dos = (i) => String(i + 1).padStart(2, '0');

function huecoDonde(n, caso) {
  // 1.er distractor: el otro caso (la confusión wo/wohin). 2.º: una forma que no existe (artículo de otro género; en plural, la -n mal puesta).
  const falso = n.g === 'pl' ? (caso === 'Dat' ? `den ${n.de}` : `die ${n.dat}`) : `${FALSO[caso][n.g]} ${n.de}`;
  return { respuesta: forma(n, caso), distractores: [forma(n, OTRO[caso]), falso], tipos: ['caso', 'forma'] };
}

/** → {marcos: [frame…], ejercicios: {donde: [item…], conectores: [item…]}} */
export function generar({ DONDE, CONECTORES, PREGUNTAS_DONDE, NOTAS_CONECTORES, PREGUNTAS_CONECTORES, EFECTOS }) {
  const marcos = [], donde = [], conectores = [];

  for (const g of DONDE) {
    for (const [situacion, caso] of [['wo', 'Dat'], ['wohin', 'Akk']]) {
      const m = g[situacion], huecos = [];
      for (const n of g.sustantivos) {
        const { respuesta, distractores, tipos } = huecoDonde(n, caso);
        const es = m.es(n.es);
        huecos.push({ respuesta, es, distractores, tipos });
        donde.push({
          id: `${m.id}-${n.clave}`, module: 'praepositionen', level: g.nivel, type: 'cloze', skill: 'molde', pool: 'moldes-donde',
          prompt: m.plantilla, answer: respuesta, accept: [respuesta], options: [respuesta, ...distractores],
          hint: '', translation: es, needs_translation: true, explanation: m.nota, conceptIds: [], errorTag: `molde:${m.id}`, source: 'v2:moldes',
          meta: {
            uso: 'donde', marco: m.id, grupo: g.grupo, situacion, caso, genero: n.g, sustantivo: sustantivoEn(n, caso), articulo: ART[caso][n.g],
            extra: caso === 'Dat' && n.g === 'pl' ? ' y el sustantivo termina en -n' : '',
            tipos: { [distractores[0]]: { t: 'caso', caso: OTRO[caso] }, [distractores[1]]: { t: 'forma' } },
          },
        });
      }
      marcos.push({ id: m.id, plantilla: m.plantilla, huecos, caso, nota: m.nota, nivel: g.nivel, grupo: g.grupo, pregunta: PREGUNTAS_DONDE[situacion] });
    }
  }

  const f = {   // las tres formas de una cláusula {sub, v, rest}
    v2: (c) => `${c.sub} ${c.v} ${c.rest}`,
    inversion: (c) => `${c.v} ${c.sub} ${c.rest}`,
    final: (c) => `${c.sub} ${c.rest} ${c.v}`,
  };
  const reglas = {   // conector → [lista de la que sale el hueco, forma correcta, [[forma equivocada, tipo]…]]
    weil: ['causas', 'final', [['v2', 'verbo-segundo'], ['inversion', 'inversion']]],
    denn: ['causas', 'v2', [['final', 'verbo-final'], ['inversion', 'inversion']]],
    deshalb: ['consecuencias', 'inversion', [['v2', 'sin-inversion'], ['final', 'verbo-final']]],
  };
  for (const g of CONECTORES) {
    for (const conector of ['weil', 'denn', 'deshalb']) {
      const m = g[conector], [lista, buena, malas] = reglas[conector], huecos = [], nota = NOTAS_CONECTORES[conector];
      g[lista].forEach((c, i) => {
        const respuesta = f[buena](c), distractores = malas.map(([k]) => f[k](c)), tipos = malas.map(([, t]) => t);
        const es = `${g.esMarco[conector]}${c.es}.`;
        huecos.push({ respuesta, es, distractores, tipos });
        conectores.push({
          id: `${m.id}-${dos(i)}`, module: 'konnektoren', level: g.nivel, type: 'cloze', skill: 'molde', pool: 'moldes-conectores',
          prompt: m.plantilla, answer: respuesta, accept: [respuesta], options: [respuesta, ...distractores],
          hint: '', translation: es, needs_translation: true, explanation: nota, conceptIds: [], errorTag: `molde:${m.id}`, source: 'v2:moldes',
          meta: { uso: 'conectores', marco: m.id, pregunta: PREGUNTAS_CONECTORES[conector], grupo: g.grupo, conector, efecto: EFECTOS[conector], tipos: Object.fromEntries(distractores.map((d, k) => [d, { t: tipos[k] }])) },
        });
      });
      marcos.push({ id: m.id, plantilla: m.plantilla, huecos, caso: 'mixto', nota, nivel: g.nivel, grupo: g.grupo, pregunta: PREGUNTAS_CONECTORES[conector] });
    }
  }
  return { marcos, ejercicios: { donde, conectores } };
}

export { GENERO_TXT };
