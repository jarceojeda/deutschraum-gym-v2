// Datos ORIGINALES de «Verbos: Dativ o Akkusativ» (T5a, ampliado en T8b): la lista cerrada de 15 verbos con Dativ y 15 verbos muy frecuentes con Akkusativ, 2 piezas por verbo. Fuente de content/verbos-dativ/ (`npm run gen-verbos-dativ`).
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
    '¿El verbo está en la lista de Dativ (helfen, danken, gefallen, gehören, antworten, gratulieren, passen, schmecken, fehlen, stehen, folgen, glauben, begegnen, raten, schaden) o es de los de uso diario que llevan Akkusativ (besuchen, kaufen, sehen…)?',
    '¿Calza «¿Wem?» (¿a quién?), que es Dativ, o «¿Wen?» / «¿Was?» (¿a quién? ¿qué?), que es Akkusativ?',
    '¿Qué género tiene la persona o cosa: der, die, das o plural?',
  ],
  ejemplos: [{ de: 'Ich helfe meinem Bruder.', es: 'Ayudo a mi hermano.' }, { de: 'Ich besuche meinen Bruder.', es: 'Visito a mi hermano.' }],
};
export const LECCION = {
  id: 'lec-verbos-dativ', tema: 'verbos-dativ',
  texto: 'Estos verbos piden Dativ y se aprenden como lista: helfen, danken, gefallen, gehören, antworten, gratulieren, passen, schmecken, fehlen, stehen, folgen, glauben, begegnen, raten, schaden. Con los de uso diario que practicas aquí (besuchen, kaufen, sehen, brauchen…), la persona o cosa va en Akkusativ. Pregunta «¿Wem?» (¿a quién?) para el Dativ y «¿Wen?» o «¿Was?» (¿a quién? ¿qué?) para el Akkusativ.',
  ejemplos: [
    { de: 'Ich helfe meinem Bruder.', es: 'Ayudo a mi hermano (¿wem? → Dativ).' },
    { de: 'Ich besuche meinen Bruder.', es: 'Visito a mi hermano (¿wen? → Akkusativ).' },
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
  { id: 'fb-ver-akk-caso', tipo: 'caso', parametros: ['elegida', 'lema', 'pregunta', 'correcta'],
    plantilla: 'Elegiste «{elegida}», que lleva Dativ; «{lema}» no está en la lista de Dativ, así que lleva Akkusativ.\n{pregunta}\nCorrecto: «{correcta}».' },
  { id: 'fb-ver-akk-verbo', tipo: 'verbo', parametros: ['elegida', 'verbo_elegido', 'lema', 'pregunta', 'correcta'],
    plantilla: 'Elegiste «{elegida}», pero «{verbo_elegido}» es un verbo con Dativ y aquí la persona va en Akkusativ: hace falta «{lema}».\n{pregunta}\nCorrecto: «{correcta}».' },
  { id: 'fb-ver-akk-forma', tipo: 'forma', parametros: ['elegida', 'lema', 'objeto', 'pregunta', 'correcta'],
    plantilla: '«{elegida}» no es la forma de Akkusativ: con «{lema}» la persona o la cosa va en Akkusativ y eso es «{objeto}».\n{pregunta}\nCorrecto: «{correcta}».' },
];

// ---------- T8b: verbos muy frecuentes con Akkusativ (lista abierta: «todo lo demás»). Mismas 2 piezas por verbo; la persona o cosa va en Akkusativ ----------
export const AKK_VERBOS = [
  ['besuchen', 'visitar', 'A1'], ['kaufen', 'comprar', 'A1'], ['sehen', 'ver', 'A1'], ['brauchen', 'necesitar', 'A1'], ['suchen', 'buscar', 'A1'],
  ['fragen', 'preguntar (a alguien)', 'A1'], ['lieben', 'querer / amar', 'A1'], ['finden', 'encontrar', 'A1'], ['nehmen', 'tomar', 'A1'], ['lesen', 'leer', 'A1'],
  ['hören', 'escuchar', 'A1'], ['essen', 'comer', 'A1'], ['kennen', 'conocer (a alguien)', 'A1'], ['treffen', 'juntarse con', 'A2'], ['haben', 'tener', 'A1'],
];
// {lema, verbo, prompt, akk (la forma correcta), dat (la misma persona o cosa en Dativ: el error de caso), mal (forma que no existe), datV (verbo de Dativ de la misma persona), es, g}
const A = (lema, verbo, prompt, akk, dat, mal, datV, es, g) => ({ lema, verbo, prompt, akk, dat, mal, datV, es, g });
export const AKK_PIEZAS = [
  A('besuchen', 'besuche', 'Ich ___ am Wochenende.', 'meinen Bruder', 'meinem Bruder', 'mein Bruder', 'helfe', 'Visito a mi hermano el fin de semana.', 'm'),
  A('besuchen', 'besuchen', 'Wir ___ morgen.', 'unsere Tante', 'unserer Tante', 'unserem Tante', 'danken', 'Mañana visitamos a nuestra tía.', 'f'),
  A('kaufen', 'kaufe', 'Ich ___ heute.', 'einen Kaffee', 'einem Kaffee', 'ein Kaffee', 'danke', 'Hoy compro un café.', 'm'),
  A('kaufen', 'kauft', 'Sie ___ am Bahnhof.', 'eine Fahrkarte', 'einer Fahrkarte', 'einem Fahrkarte', 'antwortet', 'Ella compra un pasaje en la estación.', 'f'),
  A('sehen', 'sehe', 'Ich ___ im Park.', 'den Hund', 'dem Hund', 'der Hund', 'gratuliere', 'Veo al perro en el parque.', 'm'),
  A('sehen', 'sieht', 'Er ___ im Zug.', 'seinen Chef', 'seinem Chef', 'sein Chef', 'antwortet', 'Él ve a su jefe en el tren.', 'm'),
  A('brauchen', 'brauche', 'Ich ___.', 'einen Termin', 'einem Termin', 'ein Termin', 'helfe', 'Necesito una cita.', 'm'),
  A('brauchen', 'brauchen', 'Wir ___ für die Party.', 'mehr Stühle', 'mehr Stühlen', 'mehr Stuhl', 'helfen', 'Necesitamos más sillas para la fiesta.', 'pl'),
  A('suchen', 'suche', 'Ich ___ seit einer Stunde.', 'meinen Schlüssel', 'meinem Schlüssel', 'mein Schlüssel', 'folge', 'Llevo una hora buscando mi llave.', 'm'),
  A('suchen', 'sucht', 'Sie ___ im Internet.', 'eine Wohnung', 'einer Wohnung', 'einem Wohnung', 'antwortet', 'Ella busca un departamento en internet.', 'f'),
  A('fragen', 'frage', 'Ich ___ gleich.', 'den Lehrer', 'dem Lehrer', 'der Lehrer', 'antworte', 'Ahora le pregunto al profesor.', 'm'),
  A('fragen', 'fragen', 'Wir ___ morgen.', 'unseren Chef', 'unserem Chef', 'unser Chef', 'danken', 'Mañana le preguntamos a nuestro jefe.', 'm'),
  A('lieben', 'liebt', 'Er ___ sehr.', 'seine Tochter', 'seiner Tochter', 'seinem Tochter', 'gehört', 'Él quiere mucho a su hija.', 'f'),
  A('lieben', 'liebe', 'Ich ___ von Herzen.', 'meine Eltern', 'meinen Eltern', 'meinem Eltern', 'gratuliere', 'Quiero a mis padres con todo el corazón.', 'pl'),
  A('finden', 'finde', 'Ich ___ sehr nett.', 'deinen Freund', 'deinem Freund', 'dein Freund', 'danke', 'Encuentro muy simpático a tu amigo.', 'm'),
  A('finden', 'finden', 'Wir ___ heute.', 'eine Lösung', 'einer Lösung', 'einem Lösung', 'folgen', 'Hoy encontramos una solución.', 'f'),
  A('nehmen', 'nehme', 'Ich ___ jeden Tag.', 'den Bus', 'dem Bus', 'der Bus', 'glaube', 'Tomo el bus todos los días.', 'm'),
  A('nehmen', 'nimmt', 'Er ___ heute.', 'die U-Bahn', 'der U-Bahn', 'dem U-Bahn', 'folgt', 'Hoy toma el metro.', 'f'),
  A('lesen', 'lese', 'Ich ___ am Abend.', 'einen Roman', 'einem Roman', 'ein Roman', 'passe', 'En la noche leo una novela.', 'm'),
  A('lesen', 'liest', 'Er ___ im Zug.', 'die Zeitung', 'der Zeitung', 'dem Zeitung', 'folgt', 'Él lee el diario en el tren.', 'f'),
  A('hören', 'höre', 'Ich ___ jeden Morgen.', 'den Podcast', 'dem Podcast', 'der Podcast', 'antworte', 'Escucho el podcast todas las mañanas.', 'm'),
  A('hören', 'hört', 'Sie ___ am Abend.', 'die Musik', 'der Musik', 'dem Musik', 'gefällt', 'Ella escucha música en la noche.', 'f'),
  A('essen', 'esse', 'Ich ___ zum Frühstück.', 'einen Apfel', 'einem Apfel', 'ein Apfel', 'danke', 'En el desayuno como una manzana.', 'm'),
  A('essen', 'essen', 'Wir ___ heute Abend.', 'die Suppe', 'der Suppe', 'dem Suppe', 'danken', 'Esta noche comemos la sopa.', 'f'),
  A('kennen', 'kenne', 'Ich ___ gut.', 'den Besitzer', 'dem Besitzer', 'der Besitzer', 'helfe', 'Conozco bien al dueño.', 'm'),
  A('kennen', 'kennen', 'Wir ___ seit Jahren.', 'deine Schwester', 'deiner Schwester', 'deinem Schwester', 'folgen', 'Conocemos a tu hermana desde hace años.', 'f'),
  A('treffen', 'treffe', 'Ich ___ morgen.', 'meinen Freund', 'meinem Freund', 'mein Freund', 'helfe', 'Mañana me junto con mi amigo.', 'm'),
  A('treffen', 'treffen', 'Wir ___ am Bahnhof.', 'unsere Kollegin', 'unserer Kollegin', 'unserem Kollegin', 'danken', 'Nos juntamos con nuestra colega en la estación.', 'f'),
  A('haben', 'habe', 'Ich ___ im Garten.', 'einen Hund', 'einem Hund', 'ein Hund', 'gratuliere', 'Tengo un perro en el jardín.', 'm'),
  A('haben', 'hat', 'Sie ___ in der Stadt.', 'einen Bruder', 'einem Bruder', 'ein Bruder', 'antwortet', 'Ella tiene un hermano en la ciudad.', 'm'),
];
