// Datos ORIGINALES de «Género» (T6): lista cerrada de 14 terminaciones fiables + sus excepciones + sustantivos sin pista (pieza entera).
// Fuente de content/genero/ (`npm run gen-genero`). Síntesis (sin citarlas): la regla de cada terminación sale de la gramática (pistas para el género
// nominal), el orden de práctica y el aviso de «fiabilidad» salen de la competencia (casi siempre ≠ siempre), las palabras se eligieron del vocabulario
// de los capítulos A1–B1 (casa, familia, ciudad, trabajo) y la analogía con -dad / -ción está escrita con palabras propias. Español de Chile.

// Cada terminación: [id, fin, género, fiabilidad, grupo, nivel, regla, [sustantivos…], [excepciones…]]
//   sustantivo = [palabra, es, nivel]            excepción = [género, palabra, es]
const T = (id, fin, genero, fiabilidad, grupo, nivel, regla, nombres, excepciones = []) => ({ id, fin, genero, fiabilidad, grupo, nivel, regla, nombres, excepciones });

export const TERMINACIONES = [
  T('ung', '-ung', 'f', 'alta', 'A', 'A1', 'Lo que termina en -ung es femenino: «die Wohnung». Sin excepciones de uso común.', [
    ['Wohnung', 'departamento', 'A1'], ['Zeitung', 'diario', 'A1'], ['Rechnung', 'cuenta', 'A1'], ['Einladung', 'invitación', 'A1'], ['Übung', 'ejercicio', 'A1'],
    ['Prüfung', 'examen', 'A2'], ['Meinung', 'opinión', 'A2'], ['Heizung', 'calefacción', 'A2'], ['Verspätung', 'atraso', 'A2'], ['Erkältung', 'resfrío', 'A1']]),
  T('chen', '-chen', 'n', 'alta', 'A', 'A1', 'Los diminutivos en -chen son neutros: «das Mädchen». Ojo: «Kuchen» no es un diminutivo.', [
    ['Mädchen', 'niña', 'A1'], ['Brötchen', 'panecillo', 'A1'], ['Hähnchen', 'pollo', 'A1'], ['Märchen', 'cuento de hadas', 'A2'], ['Kaninchen', 'conejo', 'A2'],
    ['Plätzchen', 'galleta', 'A2'], ['Päckchen', 'paquetito', 'A2'], ['Häuschen', 'casita', 'A2']],
  [['m', 'Kuchen', 'torta'], ['m', 'Drachen', 'dragón']]),
  T('ismus', '-ismus', 'm', 'alta', 'A', 'B1', 'Los «-ismos» son masculinos: «der Tourismus». El plural es -ismen.', [
    ['Tourismus', 'turismo', 'B1'], ['Optimismus', 'optimismo', 'B1'], ['Pessimismus', 'pesimismo', 'B1'], ['Journalismus', 'periodismo', 'B1'], ['Sozialismus', 'socialismo', 'B1'],
    ['Kapitalismus', 'capitalismo', 'B1'], ['Rassismus', 'racismo', 'B1'], ['Realismus', 'realismo', 'B1']]),

  T('heit', '-heit', 'f', 'alta', 'B', 'A1', 'Lo que termina en -heit es femenino: «die Gesundheit». Es como el español «-dad» (la libertad).', [
    ['Gesundheit', 'salud', 'A1'], ['Krankheit', 'enfermedad', 'A1'], ['Freiheit', 'libertad', 'A2'], ['Wahrheit', 'verdad', 'A2'], ['Sicherheit', 'seguridad', 'A2'],
    ['Kindheit', 'infancia', 'A2'], ['Mehrheit', 'mayoría', 'A2'], ['Gelegenheit', 'oportunidad', 'A2']]),
  T('ment', '-ment', 'n', 'alta', 'B', 'A2', 'Las palabras en -ment son neutras: «das Dokument». Ojo: «Moment» y «Zement» son masculinas.', [
    ['Instrument', 'instrumento', 'A2'], ['Dokument', 'documento', 'A2'], ['Experiment', 'experimento', 'B1'], ['Medikament', 'medicamento', 'A2'], ['Argument', 'argumento', 'B1'],
    ['Element', 'elemento', 'B1'], ['Parlament', 'parlamento', 'B1'], ['Engagement', 'compromiso', 'B1']],
  [['m', 'Moment', 'momento'], ['m', 'Zement', 'cemento']]),
  T('ling', '-ling', 'm', 'alta', 'B', 'A2', 'Casi todas las palabras en -ling son masculinas: «der Frühling», «der Lehrling».', [
    ['Frühling', 'primavera', 'A1'], ['Schmetterling', 'mariposa', 'A2'], ['Lehrling', 'aprendiz', 'A2'], ['Liebling', 'favorito', 'A2'], ['Flüchtling', 'refugiado', 'B1'],
    ['Zwilling', 'gemelo', 'A2'], ['Neuling', 'novato', 'B1'], ['Säugling', 'lactante', 'B1']]),

  T('keit', '-keit', 'f', 'alta', 'C', 'A2', 'Lo que termina en -keit es femenino: «die Möglichkeit». Igual que -heit, es como el español «-dad».', [
    ['Möglichkeit', 'posibilidad', 'A2'], ['Schwierigkeit', 'dificultad', 'A2'], ['Sehenswürdigkeit', 'atracción turística', 'A2'], ['Pünktlichkeit', 'puntualidad', 'A2'],
    ['Freundlichkeit', 'amabilidad', 'A2'], ['Geschwindigkeit', 'velocidad', 'A2'], ['Persönlichkeit', 'personalidad', 'B1'], ['Fähigkeit', 'capacidad', 'B1']]),
  T('um', '-um', 'n', 'alta', 'C', 'A1', 'Las palabras latinas en -um son neutras: «das Museum». Ojo: «der Irrtum» y «der Reichtum» (-tum) son masculinos, y «Baum», «Traum» y «Raum» también.', [
    ['Museum', 'museo', 'A1'], ['Zentrum', 'centro', 'A1'], ['Studium', 'estudios', 'A1'], ['Datum', 'fecha', 'A1'], ['Publikum', 'público', 'A2'],
    ['Praktikum', 'práctica profesional', 'A2'], ['Stipendium', 'beca', 'B1'], ['Gymnasium', 'liceo', 'B1']],
  [['m', 'Irrtum', 'error'], ['m', 'Reichtum', 'riqueza'], ['m', 'Baum', 'árbol'], ['m', 'Traum', 'sueño'], ['m', 'Raum', 'espacio']]),
  T('ist', '-ist', 'm', 'alta', 'C', 'A2', 'Las personas en -ist son masculinas: «der Tourist»; la mujer es «die Touristin». Ojo: «Frist» es femenina.', [
    ['Tourist', 'turista', 'A1'], ['Polizist', 'policía', 'A1'], ['Journalist', 'periodista', 'A2'], ['Pianist', 'pianista', 'A2'], ['Optimist', 'optimista', 'A2'],
    ['Spezialist', 'especialista', 'B1'], ['Komponist', 'compositor', 'B1'], ['Aktivist', 'activista', 'B1']],
  [['f', 'Frist', 'plazo']]),

  T('schaft', '-schaft', 'f', 'alta', 'D', 'A2', 'Lo que termina en -schaft es femenino: «die Freundschaft». Sin excepciones de uso común.', [
    ['Freundschaft', 'amistad', 'A2'], ['Nachbarschaft', 'vecindario', 'A2'], ['Wohngemeinschaft', 'departamento compartido', 'A2'], ['Mannschaft', 'equipo', 'B1'],
    ['Landschaft', 'paisaje', 'B1'], ['Gesellschaft', 'sociedad', 'B1'], ['Wirtschaft', 'economía', 'B1'], ['Mitgliedschaft', 'membresía', 'B1']]),
  T('lein', '-lein', 'n', 'alta', 'D', 'B1', 'Los diminutivos en -lein son neutros: «das Büchlein». Es la forma de los cuentos; en la calle se oye más -chen.', [
    ['Büchlein', 'librito', 'B1'], ['Kindlein', 'niñito', 'B1'], ['Männlein', 'hombrecito', 'B1'], ['Äuglein', 'ojito', 'B1'], ['Vöglein', 'pajarito', 'B1'], ['Fräulein', 'señorita (anticuado)', 'B1']]),
  T('tion', '-tion', 'f', 'alta', 'D', 'A2', 'Las palabras en -tion son femeninas: «die Information». Es el español «-ción» (la información).', [
    ['Station', 'estación', 'A1'], ['Information', 'información', 'A1'], ['Situation', 'situación', 'A2'], ['Tradition', 'tradición', 'A2'], ['Reklamation', 'reclamo', 'A2'],
    ['Generation', 'generación', 'B1'], ['Präsentation', 'presentación', 'B1'], ['Organisation', 'organización', 'B1']]),

  T('in', '-in', 'f', 'alta', 'E', 'A1', '-in para una mujer es femenino: «die Lehrerin» (la profesora). Ojo: «Kamin», «Vitamin», «Termin», «Wein», «Bein» y «Schwein» no son mujeres.', [
    ['Lehrerin', 'profesora', 'A1'], ['Ärztin', 'doctora', 'A1'], ['Freundin', 'amiga', 'A1'], ['Kollegin', 'colega', 'A1'], ['Nachbarin', 'vecina', 'A2'],
    ['Verkäuferin', 'vendedora', 'A1'], ['Studentin', 'estudiante', 'A1'], ['Köchin', 'cocinera', 'A1'], ['Chefin', 'jefa', 'A1'], ['Sängerin', 'cantante', 'A2']],
  [['m', 'Kamin', 'chimenea'], ['n', 'Vitamin', 'vitamina'], ['m', 'Termin', 'cita'], ['m', 'Wein', 'vino'], ['n', 'Bein', 'pierna'], ['n', 'Schwein', 'cerdo']]),
  T('er', '-er', 'm', 'media', 'E', 'A1', 'Casi siempre es masculino si es quien hace algo o un aparato: «der Lehrer», «der Computer». Las excepciones son muchas: hay que mirarlas.', [
    ['Lehrer', 'profesor', 'A1'], ['Verkäufer', 'vendedor', 'A1'], ['Fahrer', 'conductor', 'A1'], ['Mechaniker', 'mecánico', 'A1'], ['Kellner', 'garzón', 'A1'],
    ['Computer', 'computador', 'A1'], ['Drucker', 'impresora (máquina)', 'A1'], ['Kalender', 'calendario', 'A1'], ['Bäcker', 'panadero', 'A1']],
  [['f', 'Mutter', 'madre'], ['f', 'Schwester', 'hermana'], ['f', 'Tochter', 'hija'], ['f', 'Butter', 'mantequilla'], ['f', 'Nummer', 'número'],
   ['n', 'Zimmer', 'pieza'], ['n', 'Fenster', 'ventana'], ['n', 'Wasser', 'agua'], ['n', 'Wetter', 'tiempo (clima)'], ['n', 'Theater', 'teatro'], ['n', 'Bier', 'cerveza'], ['n', 'Messer', 'cuchillo'], ['n', 'Fieber', 'fiebre']]),
];

// Grupos de práctica: las terminaciones que se confunden entre sí (distinto género dentro del grupo). Un bloque por terminación y luego mezcla.
export const GRUPOS = [
  { id: 'A', fines: ['ung', 'chen', 'ismus'] }, { id: 'B', fines: ['heit', 'ment', 'ling'] }, { id: 'C', fines: ['keit', 'um', 'ist'] },
  { id: 'D', fines: ['schaft', 'lein', 'tion'] }, { id: 'E', fines: ['in', 'er'] },
];

// Sin pista: no terminan en ninguna de la lista. Se aprenden como pieza entera con su artículo. [género, palabra, es, nivel]
export const SIN_PISTA = [
  ['m', 'Bus', 'bus', 'A1'], ['m', 'Tisch', 'mesa', 'A1'], ['m', 'Stuhl', 'silla', 'A1'], ['m', 'Bahnhof', 'estación de trenes', 'A1'], ['m', 'Park', 'parque', 'A1'],
  ['m', 'Zug', 'tren', 'A1'], ['m', 'Hund', 'perro', 'A1'], ['m', 'Käse', 'queso', 'A1'], ['m', 'Apfel', 'manzana', 'A1'], ['m', 'Garten', 'jardín', 'A1'],
  ['m', 'Fluss', 'río', 'A2'], ['m', 'Regen', 'lluvia', 'A1'], ['m', 'Schlüssel', 'llave', 'A1'], ['m', 'Kaffee', 'café', 'A1'], ['m', 'Sport', 'deporte', 'A1'],
  ['f', 'Tür', 'puerta', 'A1'], ['f', 'Stadt', 'ciudad', 'A1'], ['f', 'Straße', 'calle', 'A1'], ['f', 'Küche', 'cocina', 'A1'], ['f', 'Katze', 'gato', 'A1'],
  ['f', 'Tasche', 'bolso', 'A1'], ['f', 'Uhr', 'reloj', 'A1'], ['f', 'Woche', 'semana', 'A1'], ['f', 'Zeit', 'tiempo', 'A1'], ['f', 'Milch', 'leche', 'A1'],
  ['f', 'Jacke', 'chaqueta', 'A1'], ['f', 'Lampe', 'lámpara', 'A1'], ['f', 'Blume', 'flor', 'A1'], ['f', 'Schule', 'colegio', 'A1'], ['f', 'Hand', 'mano', 'A1'],
  ['f', 'Reise', 'viaje', 'A2'], ['f', 'Arbeit', 'trabajo', 'A1'], ['f', 'Familie', 'familia', 'A1'],
  ['n', 'Haus', 'casa', 'A1'], ['n', 'Auto', 'auto', 'A1'], ['n', 'Kind', 'niño', 'A1'], ['n', 'Buch', 'libro', 'A1'], ['n', 'Brot', 'pan', 'A1'],
  ['n', 'Bild', 'cuadro', 'A1'], ['n', 'Geld', 'plata', 'A1'], ['n', 'Handy', 'celular', 'A1'], ['n', 'Hotel', 'hotel', 'A1'], ['n', 'Kino', 'cine', 'A1'],
  ['n', 'Bett', 'cama', 'A1'], ['n', 'Obst', 'fruta', 'A1'], ['n', 'Jahr', 'año', 'A1'], ['n', 'Fleisch', 'carne', 'A1'], ['n', 'Kleid', 'vestido', 'A1'],
  ['n', 'Wort', 'palabra', 'A1'], ['n', 'Land', 'país', 'A1'],
];

export const LECCION = {
  id: 'lec-genero', tema: 'genero',
  texto: 'El género se lee en el final: -ung, -heit, -keit, -schaft, -tion y -in (mujeres) llevan «die»; -chen, -lein, -ment y -um, «das»; -ismus, -ling, -ist y -er (quien hace algo), «der». Si no termina así, aprende la pieza entera, con su artículo.',
  ejemplos: [
    { de: 'die Wohnung', es: 'el departamento (-ung → die)' },
    { de: 'das Mädchen', es: 'la niña (-chen → das)' },
    { de: 'der Tourismus', es: 'el turismo (-ismus → der)' },
  ],
  contraste: [
    { de: 'die Lehrerin', es: 'la profesora: -in, una mujer → die.' },
    { de: 'der Lehrer', es: 'el profesor: -er, quien hace algo → der (pero ojo: die Mutter).' },
  ],
  analogia_es: 'Ya lo haces en español: todo lo que acaba en «-dad» o «-ción» es femenino (la libertad, la información). En alemán son -heit y -tion.',
};

export const DECISION = {
  id: 'dec-genero', tema: 'genero',
  pasos: [
    '¿Cómo termina la palabra?',
    '¿Esa terminación está en la lista (die: -ung, -heit, -keit, -schaft, -tion, -in · das: -chen, -lein, -ment, -um · der: -ismus, -ling, -ist, -er)?',
    '¿Es una excepción conocida o no hay pista, y entonces recuerdo la pieza entera con su artículo?',
  ],
  ejemplos: [
    { de: 'die Wohnung', es: 'El departamento: termina en -ung → die.' },
    { de: 'der Bus', es: 'El bus: no hay pista en el final → recuerda la pieza «der Bus».' },
  ],
};

export const FEEDBACK = [
  { id: 'fb-gen-terminacion', tipo: 'terminacion', parametros: ['elegida', 'sustantivo', 'fin', 'pregunta', 'correcta', 'es', 'pista'],
    plantilla: 'Elegiste «{elegida}», pero «{sustantivo}» termina en «{fin}».\n{pregunta}\nCorrecto: «{correcta} {sustantivo}» ({es}). {pista}' },
  { id: 'fb-gen-excepcion', tipo: 'excepcion', parametros: ['elegida', 'sustantivo', 'fin', 'pregunta', 'correcta', 'es'],
    plantilla: 'Elegiste «{elegida}», lo normal con «{fin}»; pero «{sustantivo}» es una excepción.\n{pregunta}\nCorrecto: «{correcta} {sustantivo}» ({es}).' },
  { id: 'fb-gen-excepcion-otro', tipo: 'excepcion-otro', parametros: ['elegida', 'sustantivo', 'fin', 'normal', 'pregunta', 'correcta', 'es'],
    plantilla: 'Elegiste «{elegida}». «{sustantivo}» termina en «{fin}» (lo normal sería «{normal}»), pero es una excepción.\n{pregunta}\nCorrecto: «{correcta} {sustantivo}» ({es}).' },
  { id: 'fb-gen-sin-pista', tipo: 'sin-pista', parametros: ['elegida', 'sustantivo', 'pregunta', 'correcta', 'es'],
    plantilla: 'Elegiste «{elegida}». «{sustantivo}» no termina en ninguna de las terminaciones de la lista: el final no da pista.\n{pregunta}\nCorrecto: «{correcta} {sustantivo}» ({es}); apréndela entera, con su artículo.' },
];
