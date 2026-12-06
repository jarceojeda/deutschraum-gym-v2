// Datos ORIGINALES de «Verbos con Dativ» (T5a): lista cerrada de 15 verbos, 2 piezas por verbo. Fuente de content/verbos-dativ/ (`npm run gen-verbos-dativ`).
// Síntesis (sin citarlas): la lista y la regla salen de la gramática (verbos que piden Dativ frente a los de Akkusativ), el patrón y la evidencia de la
// competencia («no traducir mecánicamente el «a» del español como Dativ») y las voces de la casa y de la rutina; la pregunta «¿Wem?» está reescrita con palabras propias.
// Español de Chile.

// [lema, lemaEs, nivel]
export const VERBOS = [
  ['helfen', 'ayudar', 'A1'], ['danken', 'agradecer', 'A1'], ['gefallen', 'gustar', 'A1'], ['gehören', 'pertenecer', 'A1'], ['schmecken', 'gustar (comida)', 'A1'],
  ['antworten', 'responder', 'A2'], ['gratulieren', 'felicitar', 'A2'], ['passen', 'calzar / venir bien', 'A2'], ['fehlen', 'faltar', 'A2'], ['stehen', 'sentar bien (ropa)', 'A2'],
  ['folgen', 'seguir', 'A2'], ['glauben', 'creerle (a alguien)', 'A2'], ['begegnen', 'toparse con', 'A2'], ['raten', 'aconsejar', 'A2'], ['schaden', 'dañar', 'A2'],
];

// {lema, verbo (conjugado), prompt con ___, dat (persona/cosa en Dativ), akk (misma en Akkusativ), mal (forma que no existe), akkV (verbo de Akkusativ de la misma persona), es, g (género de dat)}
const E = (lema, verbo, prompt, dat, akk, mal, akkV, es, g) => ({ lema, verbo, prompt, dat, akk, mal, akkV, es, g });
export const PIEZAS = [
  E('helfen', 'helfe', 'Ich ___ am Wochenende.', 'meinem Bruder', 'meinen Bruder', 'mein Bruder', 'besuche', 'Ayudo a mi hermano el fin de semana.', 'm'),
  E('helfen', 'hilft', 'Meine Nachbarin ___ immer.', 'mir', 'mich', 'ich', 'besucht', 'Mi vecina siempre me ayuda.', 'pron'),
  E('danken', 'danke', 'Ich ___ sehr.', 'meiner Lehrerin', 'meine Lehrerin', 'meinem Lehrerin', 'frage', 'Le agradezco mucho a mi profesora.', 'f'),
  E('danken', 'danken', 'Wir ___ heute.', 'den Gästen', 'die Gäste', 'dem Gästen', 'besuchen', 'Hoy les agradecemos a los invitados.', 'pl'),
  E('gefallen', 'gefällt', 'Das Hemd ___.', 'meinem Vater', 'meinen Vater', 'mein Vater', 'braucht', 'A mi papá le gusta la camisa.', 'm'),
  E('gefallen', 'gefällt', 'Die Wohnung ___.', 'dir', 'dich', 'du', 'sucht', 'Te gusta el departamento.', 'pron'),
  E('gehören', 'gehört', 'Das Fahrrad ___.', 'meiner Tante', 'meine Tante', 'meinem Tante', 'braucht', 'La bicicleta es de mi tía.', 'f'),
  E('gehören', 'gehören', 'Die Schlüssel ___.', 'dem Hausmeister', 'den Hausmeister', 'der Hausmeister', 'suchen', 'Las llaves son del conserje.', 'm'),
  E('schmecken', 'schmeckt', 'Die Suppe ___.', 'meiner Mutter', 'meine Mutter', 'meinem Mutter', 'braucht', 'A mi mamá le gusta la sopa.', 'f'),
  E('schmecken', 'schmeckt', 'Das Essen ___.', 'den Kindern', 'die Kinder', 'dem Kindern', 'braucht', 'A los niños les gusta la comida.', 'pl'),
  E('antworten', 'antworte', 'Ich ___ sofort.', 'dem Chef', 'den Chef', 'der Chef', 'frage', 'Le respondo al jefe de inmediato.', 'm'),
  E('antworten', 'antwortet', 'Er ___ nicht.', 'mir', 'mich', 'ich', 'sieht', 'Él no me responde.', 'pron'),
  E('gratulieren', 'gratulieren', 'Wir ___ heute.', 'unserer Kollegin', 'unsere Kollegin', 'unserem Kollegin', 'besuchen', 'Hoy felicitamos a nuestra colega.', 'f'),
  E('gratulieren', 'gratuliere', 'Ich ___ herzlich.', 'dir', 'dich', 'du', 'sehe', 'Te felicito de corazón.', 'pron'),
  E('passen', 'passt', 'Der Zeitplan ___ gut.', 'meinem Sohn', 'meinen Sohn', 'mein Sohn', 'sucht', 'El horario le acomoda a mi hijo.', 'm'),
  E('passen', 'passt', 'Der Termin ___.', 'mir', 'mich', 'ich', 'braucht', 'La cita me viene bien.', 'pron'),
  E('fehlen', 'fehlt', 'Mein Bruder ___ sehr.', 'mir', 'mich', 'ich', 'sieht', 'Mi hermano me hace mucha falta.', 'pron'),
  E('fehlen', 'fehlt', '___ ein Stift.', 'Dem Lehrer', 'Den Lehrer', 'Der Lehrer', 'sucht', 'Al profesor le falta un lápiz.', 'm'),
  E('stehen', 'steht', 'Die Jacke ___ sehr gut.', 'dir', 'dich', 'du', 'braucht', 'La chaqueta te queda muy bien.', 'pron'),
  E('stehen', 'steht', 'Dieses Kleid ___ besonders gut.', 'meiner Schwester', 'meine Schwester', 'meinem Schwester', 'braucht', 'Este vestido le queda especialmente bien a mi hermana.', 'f'),
  E('folgen', 'folgt', 'Der Hund ___ überallhin.', 'meiner Oma', 'meine Oma', 'meinem Oma', 'sieht', 'El perro sigue a mi abuela a todas partes.', 'f'),
  E('folgen', 'folge', 'Ich ___ überallhin.', 'dir', 'dich', 'du', 'suche', 'Te sigo a todas partes.', 'pron'),
  E('glauben', 'glaube', 'Ich ___ nicht.', 'meinem Freund', 'meinen Freund', 'mein Freund', 'besuche', 'No le creo a mi amigo.', 'm'),
  E('glauben', 'glaubt', 'Er ___ immer.', 'seiner Frau', 'seine Frau', 'seinem Frau', 'liebt', 'Él siempre le cree a su esposa.', 'f'),
  E('begegnen', 'begegne', 'Ich ___ oft.', 'meiner Nachbarin', 'meine Nachbarin', 'meinem Nachbarin', 'besuche', 'Me topo seguido con mi vecina.', 'f'),
  E('begegnen', 'begegnen', 'Wir ___ im Zug.', 'einer Kollegin', 'eine Kollegin', 'einem Kollegin', 'besuchen', 'Nos topamos con una colega en el tren.', 'f'),
  E('raten', 'rät', 'Der Arzt ___, mehr Wasser zu trinken.', 'mir', 'mich', 'ich', 'sieht', 'El médico me aconseja tomar más agua.', 'pron'),
  E('raten', 'rate', 'Ich ___, früher zu schlafen.', 'meiner Tochter', 'meine Tochter', 'meinem Tochter', 'frage', 'Le aconsejo a mi hija que duerma más temprano.', 'f'),
  E('schaden', 'schadet', 'Rauchen ___.', 'der Gesundheit', 'die Gesundheit', 'dem Gesundheit', 'braucht', 'Fumar daña la salud.', 'f'),
  E('schaden', 'schadet', 'Zu viel Zucker ___.', 'den Zähnen', 'die Zähne', 'dem Zähnen', 'braucht', 'Demasiado azúcar daña los dientes.', 'pl'),
];

export const DECISION = {
  id: 'dec-verbos-dativ', tema: 'verbos-dativ',
  pasos: [
    '¿El verbo está en la lista de Dativ (helfen, danken, gefallen, gehören, antworten, gratulieren, passen, schmecken, fehlen…)?',
    '¿Puedo preguntar «¿Wem?» (¿a quién?) por la persona?',
    '¿Qué género tiene la persona o cosa: der, die, das o plural?',
  ],
  ejemplos: [{ de: 'Ich helfe meinem Bruder.', es: 'Ayudo a mi hermano.' }, { de: 'Ich besuche meinen Bruder.', es: 'Visito a mi hermano.' }],
};
export const LECCION = {
  id: 'lec-verbos-dativ', tema: 'verbos-dativ',
  texto: 'Unos pocos verbos piden Dativ y se aprenden como lista: helfen, danken, gefallen, gehören, antworten, gratulieren, passen, schmecken, fehlen. Pregunta «¿Wem?» (¿a quién?). Con una persona, casi todos los demás (besuchen, fragen, sehen) llevan Akkusativ.',
  ejemplos: [
    { de: 'Ich helfe meinem Bruder.', es: 'Ayudo a mi hermano (¿wem? → Dativ).' },
    { de: 'Die Wohnung gefällt mir.', es: 'Me gusta el departamento.' },
    { de: 'Der Schlüssel gehört meiner Tante.', es: 'La llave es de mi tía.' },
  ],
  contraste: [
    { de: 'Ich helfe meinem Bruder.', es: 'Dativ: helfen está en la lista.' },
    { de: 'Ich besuche meinen Bruder.', es: 'Akkusativ: besuchen no está en la lista.' },
  ],
  analogia_es: 'En español “ayudo a mi hermano” y “visito a mi hermano” llevan la misma “a”; en alemán decide el verbo, no la “a”.',
};
export const FEEDBACK = [
  { id: 'fb-ver-caso', tipo: 'caso', parametros: ['elegida', 'lema', 'pregunta', 'correcta'],
    plantilla: 'Elegiste «{elegida}», que lleva Akkusativ; «{lema}» es de los verbos con Dativ.\n{pregunta}\nCorrecto: «{correcta}».' },
  { id: 'fb-ver-verbo', tipo: 'verbo', parametros: ['elegida', 'verbo_elegido', 'lema', 'pregunta', 'correcta'],
    plantilla: 'Elegiste «{elegida}», pero «{verbo_elegido}» lleva Akkusativ y aquí la persona va en Dativ: hace falta «{lema}», de la lista.\n{pregunta}\nCorrecto: «{correcta}».' },
  { id: 'fb-ver-forma', tipo: 'forma', parametros: ['elegida', 'lema', 'dat', 'pregunta', 'correcta'],
    plantilla: '«{elegida}» no es la forma de Dativ: con «{lema}» la persona va en Dativ y eso es «{dat}».\n{pregunta}\nCorrecto: «{correcta}».' },
];
