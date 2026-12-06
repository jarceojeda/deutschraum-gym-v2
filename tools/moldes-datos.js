// Datos ORIGINALES de los moldes (T5). Fuente de content/moldes/: `npm run gen-moldes` los convierte en marcos, ejercicios, feedback, rutina y lecciones.
// Síntesis de las fuentes (sin citarlas): la regla y el caso salen de la gramática (preposiciones de dos vías; weil / denn / deshalb),
// el patrón y la evidencia de las competencias (wo → Dativ, wohin → Akkusativ; conector + verbo en 2.ª posición), las voces de la casa (A1-09)
// y de la rutina; las preguntas que decidieron («¿wo?», «¿wohin?», «¿qué hace el conector con el verbo?») están reescritas con palabras propias.
// Español de Chile.

// ---------- 1) Dónde / adónde: el marco lleva verbo + preposición y el hueco es «artículo + sustantivo» ----------
// g = género (m f n pl). pl: `de` es el plural y `dat` el plural en Dativ (siempre con -n final).
const N = (de, g, es, dat) => ({ clave: de.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/é/g, 'e'), de, g, es, ...(dat ? { dat } : {}) });

const deEl = (np) => (np.startsWith('el ') ? 'del ' + np.slice(3) : 'de ' + np);   // «de el sofá» → «del sofá»
const aEl = (np) => (np.startsWith('el ') ? 'al ' + np.slice(3) : 'a ' + np);   // «a el parque» → «al parque»

export const DONDE = [
  {
    grupo: 'donde-in', nivel: 'A1', objeto: null,
    wo: { id: 'mol-in-wo', plantilla: 'Ich bin in ___.', es: (np) => `Estoy en ${np}.`, nota: '«bin» dice dónde estás: ¿wo? → Dativ (dem, der, dem, den + -n en plural).' },
    wohin: { id: 'mol-in-wohin', plantilla: 'Ich gehe in ___.', es: (np) => `Voy ${aEl(np)}.`, nota: '«gehe» dice hacia dónde vas: ¿wohin? → Akkusativ (den, die, das, die).' },
    sustantivos: [
      N('Park', 'm', 'el parque'), N('Garten', 'm', 'el jardín'), N('Supermarkt', 'm', 'el supermercado'),
      N('Stadt', 'f', 'la ciudad'), N('Küche', 'f', 'la cocina'), N('Bibliothek', 'f', 'la biblioteca'),
      N('Büro', 'n', 'la oficina'), N('Café', 'n', 'el café'), N('Restaurant', 'n', 'el restaurante'),
      N('Berge', 'pl', 'las montañas', 'Bergen'),
    ],
  },
  {
    grupo: 'donde-auf', nivel: 'A1',
    wo: { id: 'mol-auf-wo', plantilla: 'Das Buch liegt auf ___.', es: (np) => `El libro está sobre ${np}.`, nota: '«liegt» dice dónde está el libro: ¿wo? → Dativ.' },
    wohin: { id: 'mol-auf-wohin', plantilla: 'Ich lege das Buch auf ___.', es: (np) => `Pongo el libro sobre ${np}.`, nota: '«lege» lleva el libro a un lugar nuevo: ¿wohin? → Akkusativ.' },
    sustantivos: [
      N('Tisch', 'm', 'la mesa'), N('Boden', 'm', 'el suelo'), N('Teppich', 'm', 'la alfombra'),
      N('Bett', 'n', 'la cama'), N('Sofa', 'n', 'el sofá'), N('Fensterbrett', 'n', 'el alféizar'),
      N('Kommode', 'f', 'la cómoda'), N('Waschmaschine', 'f', 'la lavadora'), N('Bank', 'f', 'el banco'),
      N('Regale', 'pl', 'los estantes', 'Regalen'),
    ],
  },
  {
    grupo: 'donde-an', nivel: 'A2',
    wo: { id: 'mol-an-wo', plantilla: 'Die Lichterkette hängt an ___.', es: (np) => `La guirnalda de luces está colgada en ${np}.`, nota: '«hängt» dice dónde está la guirnalda: ¿wo? → Dativ.' },
    wohin: { id: 'mol-an-wohin', plantilla: 'Ich hänge die Lichterkette an ___.', es: (np) => `Cuelgo la guirnalda de luces en ${np}.`, nota: '«hänge … an» la lleva a un lugar nuevo: ¿wohin? → Akkusativ.' },
    sustantivos: [
      N('Wand', 'f', 'la pared'), N('Decke', 'f', 'el techo'), N('Tür', 'f', 'la puerta'),
      N('Fenster', 'n', 'la ventana'), N('Geländer', 'n', 'la baranda'), N('Bett', 'n', 'la cama'),
      N('Haken', 'm', 'el gancho'), N('Zaun', 'm', 'la cerca'), N('Spiegel', 'm', 'el espejo'),
      N('Balkone', 'pl', 'los balcones', 'Balkonen'),
    ],
  },
  // T8b: el resto de las de dos vías (neben, hinter, vor, über, unter). «zwischen» queda fuera: su hueco lleva DOS sustantivos («zwischen dem Sofa und dem Sessel»).
  {
    grupo: 'donde-neben', nivel: 'A2',
    wo: { id: 'mol-neben-wo', plantilla: 'Die Pflanze steht neben ___.', es: (np) => `La planta está al lado ${deEl(np)}.`, nota: '«steht» dice dónde está la planta: ¿wo? → Dativ.' },
    wohin: { id: 'mol-neben-wohin', plantilla: 'Ich stelle die Pflanze neben ___.', es: (np) => `Pongo la planta al lado ${deEl(np)}.`, nota: '«stelle» la lleva a un lugar nuevo: ¿wohin? → Akkusativ.' },
    sustantivos: [
      N('Sofa', 'n', 'el sofá'), N('Tisch', 'm', 'la mesa'), N('Schrank', 'm', 'el armario'), N('Tür', 'f', 'la puerta'), N('Lampe', 'f', 'la lámpara'),
      N('Fenster', 'n', 'la ventana'), N('Fernseher', 'm', 'el televisor'), N('Kommode', 'f', 'la cómoda'), N('Bett', 'n', 'la cama'), N('Stühle', 'pl', 'las sillas', 'Stühlen'),
    ],
  },
  {
    grupo: 'donde-hinter', nivel: 'A2',
    wo: { id: 'mol-hinter-wo', plantilla: 'Der Ball liegt hinter ___.', es: (np) => `La pelota está detrás ${deEl(np)}.`, nota: '«liegt» dice dónde está la pelota: ¿wo? → Dativ.' },
    wohin: { id: 'mol-hinter-wohin', plantilla: 'Ich werfe den Ball hinter ___.', es: (np) => `Tiro la pelota detrás ${deEl(np)}.`, nota: '«werfe» la manda a un lugar nuevo: ¿wohin? → Akkusativ.' },
    sustantivos: [
      N('Haus', 'n', 'la casa'), N('Schrank', 'm', 'el armario'), N('Tür', 'f', 'la puerta'), N('Baum', 'm', 'el árbol'), N('Garage', 'f', 'el garaje'),
      N('Sofa', 'n', 'el sofá'), N('Vorhang', 'm', 'la cortina'), N('Mauer', 'f', 'el muro'), N('Auto', 'n', 'el auto'), N('Büsche', 'pl', 'los arbustos', 'Büschen'),
    ],
  },
  {
    grupo: 'donde-vor', nivel: 'A2',
    wo: { id: 'mol-vor-wo', plantilla: 'Das Fahrrad steht vor ___.', es: (np) => `La bicicleta está delante ${deEl(np)}.`, nota: '«steht» dice dónde está la bicicleta: ¿wo? → Dativ.' },
    wohin: { id: 'mol-vor-wohin', plantilla: 'Ich stelle das Fahrrad vor ___.', es: (np) => `Pongo la bicicleta delante ${deEl(np)}.`, nota: '«stelle» la lleva a un lugar nuevo: ¿wohin? → Akkusativ.' },
    sustantivos: [
      N('Haus', 'n', 'la casa'), N('Tür', 'f', 'la puerta'), N('Bahnhof', 'm', 'la estación'), N('Garage', 'f', 'el garaje'), N('Supermarkt', 'm', 'el supermercado'),
      N('Schule', 'f', 'el colegio'), N('Kino', 'n', 'el cine'), N('Hotel', 'n', 'el hotel'), N('Museum', 'n', 'el museo'), N('Geschäfte', 'pl', 'las tiendas', 'Geschäften'),
    ],
  },
  {
    grupo: 'donde-ueber', nivel: 'A2',
    wo: { id: 'mol-ueber-wo', plantilla: 'Die Lampe hängt über ___.', es: (np) => `La lámpara cuelga sobre ${np}.`, nota: '«hängt» dice dónde está la lámpara: ¿wo? → Dativ.' },
    wohin: { id: 'mol-ueber-wohin', plantilla: 'Ich hänge die Lampe über ___.', es: (np) => `Cuelgo la lámpara sobre ${np}.`, nota: '«hänge» la lleva a un lugar nuevo: ¿wohin? → Akkusativ.' },
    sustantivos: [
      N('Tisch', 'm', 'la mesa'), N('Bett', 'n', 'la cama'), N('Sofa', 'n', 'el sofá'), N('Tür', 'f', 'la puerta'), N('Waschbecken', 'n', 'el lavamanos'),
      N('Kommode', 'f', 'la cómoda'), N('Spiegel', 'm', 'el espejo'), N('Schreibtisch', 'm', 'el escritorio'), N('Treppe', 'f', 'la escalera'), N('Tische', 'pl', 'las mesas', 'Tischen'),
    ],
  },
  {
    grupo: 'donde-unter', nivel: 'A2',
    wo: { id: 'mol-unter-wo', plantilla: 'Der Schuh liegt unter ___.', es: (np) => `El zapato está debajo ${deEl(np)}.`, nota: '«liegt» dice dónde está el zapato: ¿wo? → Dativ.' },
    wohin: { id: 'mol-unter-wohin', plantilla: 'Ich schiebe den Schuh unter ___.', es: (np) => `Empujo el zapato debajo ${deEl(np)}.`, nota: '«schiebe» lo lleva a un lugar nuevo: ¿wohin? → Akkusativ.' },
    sustantivos: [
      N('Bett', 'n', 'la cama'), N('Tisch', 'm', 'la mesa'), N('Sofa', 'n', 'el sofá'), N('Schrank', 'm', 'el armario'), N('Stuhl', 'm', 'la silla'),
      N('Kommode', 'f', 'la cómoda'), N('Heizung', 'f', 'la calefacción'), N('Treppe', 'f', 'la escalera'), N('Auto', 'n', 'el auto'), N('Schränke', 'pl', 'los armarios', 'Schränken'),
    ],
  },
];
export const PREGUNTAS_DONDE = {
  wo: '¿Ya está ahí, sin cambiar de lugar (¿wo? → Dativ)?',
  wohin: '¿Se mueve a un lugar nuevo (¿wohin? → Akkusativ)?',
};

// ---------- 2) Conectores: weil / denn / deshalb ----------
// Cada causa se da como {sub, v, rest}: de ahí salen las tres formas (sub v rest = verbo 2.º; v sub rest = verbo antes del sujeto; sub rest v = verbo al final).
// `final` sólo cuando la forma no se arma sola (ninguno de estos casos lo necesita: no hay verbos separables).
const C = (sub, v, rest, es) => ({ sub, v, rest, es });
export const CONECTORES = [
  {
    grupo: 'conectores-fiesta', nivel: 'A2',
    weil: { id: 'mol-weil-fiesta', plantilla: 'Ich komme nicht zur Party, weil ___.' },
    denn: { id: 'mol-denn-fiesta', plantilla: 'Ich komme nicht zur Party, denn ___.' },
    deshalb: { id: 'mol-deshalb-fiesta', plantilla: 'Ich bin krank. Deshalb ___.' },
    esMarco: { weil: 'No voy a la fiesta porque ', denn: 'No voy a la fiesta, porque ', deshalb: 'Estoy enfermo. Por eso ' },
    causas: [
      C('ich', 'bin', 'krank', 'estoy enfermo'),
      C('ich', 'muss', 'arbeiten', 'tengo que trabajar'),
      C('ich', 'habe', 'keine Zeit', 'no tengo tiempo'),
      C('mein Bus', 'fährt', 'nicht', 'mi bus no pasa'),
      C('ich', 'bin', 'müde', 'estoy cansado'),
      C('ich', 'muss', 'morgen früh aufstehen', 'mañana tengo que levantarme temprano'),
      C('ich', 'habe', 'kein Geld', 'no tengo plata'),
      C('meine Schwester', 'kommt', 'zu Besuch', 'mi hermana viene de visita'),
      C('ich', 'muss', 'noch lernen', 'todavía tengo que estudiar'),
      C('mein Handy', 'funktioniert', 'nicht', 'mi celular no funciona'),
    ],
    // consecuencias de «Ich bin krank.» (verbo + sujeto + resto)
    consecuencias: [
      C('ich', 'bleibe', 'zu Hause', 'me quedo en casa'),
      C('ich', 'gehe', 'zum Arzt', 'voy al médico'),
      C('ich', 'komme', 'nicht zur Party', 'no voy a la fiesta'),
      C('ich', 'arbeite', 'heute nicht', 'hoy no trabajo'),
      C('ich', 'trinke', 'einen Tee', 'tomo un té'),
      C('ich', 'schlafe', 'lange', 'duermo hasta tarde'),
      C('ich', 'koche', 'nur eine Suppe', 'cocino sólo una sopa'),
      C('ich', 'fahre', 'nicht ins Büro', 'no voy a la oficina'),
      C('ich', 'bleibe', 'im Bett', 'me quedo en la cama'),
      C('ich', 'nehme', 'eine Tablette', 'tomo una pastilla'),
    ],
  },
  {
    grupo: 'conectores-lluvia', nivel: 'A2',
    weil: { id: 'mol-weil-bus', plantilla: 'Ich nehme den Bus, weil ___.' },
    denn: { id: 'mol-denn-bus', plantilla: 'Ich nehme den Bus, denn ___.' },
    deshalb: { id: 'mol-deshalb-bus', plantilla: 'Es regnet stark. Deshalb ___.' },
    esMarco: { weil: 'Tomo el bus porque ', denn: 'Tomo el bus, porque ', deshalb: 'Llueve mucho. Por eso ' },
    causas: [
      C('es', 'regnet', 'heute so stark', 'hoy llueve muchísimo'),
      C('mein Fahrrad', 'ist', 'kaputt', 'mi bicicleta está rota'),
      C('ich', 'bin', 'spät dran', 'voy atrasado'),
      C('der Weg', 'ist', 'so weit', 'el camino es muy largo'),
      C('ich', 'habe', 'viel Gepäck', 'llevo mucho equipaje'),
      C('es', 'ist', 'draußen sehr kalt', 'afuera hace mucho frío'),
      C('ich', 'bin', 'müde', 'estoy cansado'),
      C('der Zug', 'hat', 'Verspätung', 'el tren viene atrasado'),
      C('ich', 'mag', 'die U-Bahn nicht', 'no me gusta el metro'),
      C('ich', 'will', 'nicht laufen', 'no quiero caminar'),
    ],
    consecuencias: [
      C('ich', 'nehme', 'den Bus', 'tomo el bus'),
      C('ich', 'bleibe', 'zu Hause', 'me quedo en casa'),
      C('ich', 'fahre', 'nicht mit dem Rad', 'no voy en bicicleta'),
      C('ich', 'gehe', 'nicht spazieren', 'no salgo a caminar'),
      C('ich', 'trinke', 'einen Kaffee', 'tomo un café'),
      C('ich', 'lese', 'ein Buch', 'leo un libro'),
      C('ich', 'koche', 'eine Suppe', 'cocino una sopa'),
      C('ich', 'kaufe', 'einen Regenschirm', 'compro un paraguas'),
      C('ich', 'bestelle', 'ein Taxi', 'pido un taxi'),
      C('ich', 'warte', 'im Café', 'espero en el café'),
    ],
  },
];
export const NOTAS_CONECTORES = {
  weil: '«weil» manda el verbo al final de su frase. En el habla coloquial se oye «weil ich bin…»; aquí se practica la regla estándar: verbo al final.',
  denn: '«denn» une dos frases completas y no cambia nada: sujeto + verbo, como siempre. Lleva coma delante.',
  deshalb: '«deshalb» (por eso) ocupa el primer lugar de la frase: el verbo va justo después y el sujeto detrás.',
};
export const PREGUNTAS_CONECTORES = {
  weil: '¿Qué hace «weil» con el verbo de su frase?',
  denn: '¿Qué hace «denn» con el verbo de su frase?',
  deshalb: '¿Quién ocupa el primer lugar, el sujeto o «deshalb»?',
};
export const EFECTOS = {
  weil: 'manda el verbo al final de su frase',
  denn: 'no cambia nada: sujeto + verbo, como en una frase suelta',
  deshalb: 'ocupa el primer lugar, así que el verbo va justo después y el sujeto detrás',
};

export const DECISION_DONDE = {
  id: 'dec-moldes-donde', tema: 'moldes-donde',
  pasos: [
    '¿Qué dice el verbo: dónde está algo (¿wo?) o hacia dónde lo llevo (¿wohin?)?',
    '¿Qué caso toca: Dativ si es «wo» y Akkusativ si es «wohin»?',
    '¿Qué género tiene el sustantivo: der, die, das o plural?',
  ],
  ejemplos: [{ de: 'Ich bin in der Küche.', es: 'Estoy en la cocina.' }, { de: 'Ich gehe in die Küche.', es: 'Voy a la cocina.' }],
};
export const DECISION_CONECTORES = {
  id: 'dec-moldes-conectores', tema: 'moldes-conectores',
  pasos: [
    '¿Qué conector hay: weil, denn o deshalb?',
    '¿Dónde queda el verbo: al final (weil), en su sitio (denn) o justo detrás de deshalb?',
    '¿Cuál es el sujeto y cuál el verbo conjugado, y en qué orden quedan?',
  ],
  ejemplos: [{ de: 'Ich bleibe zu Hause, weil ich müde bin.', es: 'Me quedo en casa porque estoy cansado.' }, { de: 'Ich bin müde. Deshalb bleibe ich zu Hause.', es: 'Estoy cansado. Por eso me quedo en casa.' }],
};

export const LECCION_DONDE = {
  id: 'lec-moldes-donde', tema: 'moldes-donde',
  texto: 'Con las de dos vías («in», «auf», «an», «vor», «über»…) el verbo te dice el caso: si cuenta dónde está algo (¿wo?), va Dativ; si lo lleva a un lugar nuevo (¿wohin?), va Akkusativ. El molde no cambia: sólo el hueco. Cambian el masculino («den/dem»), el neutro («das/dem») y el femenino («die/der»).',
  ejemplos: [
    { de: 'Ich bin in der Küche.', es: 'Estoy en la cocina (¿wo? → Dativ).' },
    { de: 'Ich gehe in die Küche.', es: 'Voy a la cocina (¿wohin? → Akkusativ).' },
    { de: 'Wir sind im Park.', es: 'Estamos en el parque (im = in dem).' },
  ],
  contraste: [
    { de: 'Das Buch liegt auf dem Tisch.', es: 'El libro está sobre la mesa.' },
    { de: 'Ich lege das Buch auf den Tisch.', es: 'Pongo el libro sobre la mesa.' },
  ],
  analogia_es: 'En español “estoy en la cocina” y “entro en la cocina” usan la misma palabra; el alemán lo marca en el artículo. En la calle dirías «im Park»; aquí practicas la forma completa, «in dem Park».',
};
export const LECCION_CONECTORES = {
  id: 'lec-moldes-conectores', tema: 'moldes-conectores',
  texto: 'Mira primero el conector: él decide dónde va el verbo. Con «weil» el verbo se va al final; con «denn» todo queda como en una frase suelta; con «deshalb» el verbo va justo después y el sujeto detrás.',
  ejemplos: [
    { de: 'Ich bleibe zu Hause, weil ich müde bin.', es: 'Me quedo en casa porque estoy cansado.' },
    { de: 'Ich bleibe zu Hause, denn ich bin müde.', es: 'Me quedo en casa, porque estoy cansado.' },
    { de: 'Ich bin müde. Deshalb bleibe ich zu Hause.', es: 'Estoy cansado. Por eso me quedo en casa.' },
  ],
  contraste: [
    { de: '…, weil ich müde bin.', es: 'Verbo al final.' },
    { de: '…, denn ich bin müde.', es: 'Verbo en su lugar, tras el sujeto.' },
  ],
  analogia_es: 'En español “porque” no cambia el orden; en alemán sólo «weil» manda el verbo al final.',
};

export const FEEDBACK = [
  { id: 'fb-mol-caso', tipo: 'caso', parametros: ['elegida', 'caso_elegido', 'situacion', 'caso_correcto', 'pregunta', 'correcta'],
    plantilla: 'Elegiste «{elegida}», que lleva {caso_elegido}; aquí el verbo {situacion} y eso pide {caso_correcto}.\n{pregunta}\nCorrecto: «{correcta}».' },
  { id: 'fb-mol-forma', tipo: 'forma', parametros: ['elegida', 'sustantivo', 'genero_txt', 'caso_txt', 'articulo', 'extra', 'pregunta', 'correcta'],
    plantilla: '«{elegida}» no cabe aquí: «{sustantivo}» es {genero_txt} y en {caso_txt} lleva «{articulo}»{extra}.\n{pregunta}\nCorrecto: «{correcta}».' },
  { id: 'fb-mol-orden', tipo: 'orden', parametros: ['elegida', 'error_txt', 'pregunta', 'correcta', 'conector', 'efecto'],
    plantilla: 'Elegiste «{elegida}»: {error_txt}.\n{pregunta}\nCorrecto: «{correcta}», porque «{conector}» {efecto}.' },
];
