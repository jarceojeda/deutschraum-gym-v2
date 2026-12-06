// Datos ORIGINALES de «Caso y adjetivos» (T9): léxico, frases de artículo y frases de adjetivo. Fuente de content/declinacion/ (`npm run gen-declinacion`).
// Síntesis (sin citarlas): el temario (artículo por caso y terminación del adjetivo según lo que lo precede) sale de la gramática y de la competencia de declinación;
// las preguntas «¿qué función? → ¿qué género? → ¿qué forma?» y «¿qué hay antes del adjetivo?» están reescritas con palabras propias; los sustantivos son voces del vocabulario
// de los primeros capítulos (casa, trabajo, ciudad, comida). Español de Chile. Las frases son originales: no se copió ninguna de los libros ni de los apuntes.
// Cada frase se comprueba al generar (src/declinacion/generar.js): si la forma, el género, el caso o el sustantivo no calzan, la generación falla.

// {art, sg, pl, pldat, es}  ·  soloNom: sólo se usa en singular Nominativ (los sustantivos «débiles» cambian en los otros casos y no se practican aquí).
export const LEXICO = [
  { art: 'der', sg: 'Mann', pl: 'Männer', pldat: 'Männern', es: 'hombre' }, { art: 'der', sg: 'Bruder', pl: 'Brüder', pldat: 'Brüdern', es: 'hermano' },
  { art: 'der', sg: 'Hund', pl: 'Hunde', pldat: 'Hunden', es: 'perro' }, { art: 'der', sg: 'Tisch', pl: 'Tische', pldat: 'Tischen', es: 'mesa' },
  { art: 'der', sg: 'Zug', pl: 'Züge', pldat: 'Zügen', es: 'tren' }, { art: 'der', sg: 'Chef', pl: 'Chefs', pldat: 'Chefs', es: 'jefe' },
  { art: 'der', sg: 'Lehrer', pl: 'Lehrer', pldat: 'Lehrern', es: 'profesor' }, { art: 'der', sg: 'Schlüssel', pl: 'Schlüssel', pldat: 'Schlüsseln', es: 'llave' },
  { art: 'der', sg: 'Bus', pl: 'Busse', pldat: 'Bussen', es: 'bus' }, { art: 'der', sg: 'Freund', pl: 'Freunde', pldat: 'Freunden', es: 'amigo' },
  { art: 'der', sg: 'Park', pl: 'Parks', pldat: 'Parks', es: 'parque' }, { art: 'der', sg: 'Nachbar', pl: 'Nachbarn', pldat: 'Nachbarn', es: 'vecino', soloNom: true },
  { art: 'der', sg: 'Tee', pl: 'Tees', pldat: 'Tees', es: 'té' }, { art: 'der', sg: 'Kaffee', pl: 'Kaffees', pldat: 'Kaffees', es: 'café' }, { art: 'der', sg: 'Käse', pl: 'Käse', pldat: 'Käse', es: 'queso' },
  { art: 'die', sg: 'Frau', pl: 'Frauen', pldat: 'Frauen', es: 'mujer' }, { art: 'die', sg: 'Lehrerin', pl: 'Lehrerinnen', pldat: 'Lehrerinnen', es: 'profesora' },
  { art: 'die', sg: 'Schwester', pl: 'Schwestern', pldat: 'Schwestern', es: 'hermana' }, { art: 'die', sg: 'Freundin', pl: 'Freundinnen', pldat: 'Freundinnen', es: 'amiga' },
  { art: 'die', sg: 'Katze', pl: 'Katzen', pldat: 'Katzen', es: 'gata' }, { art: 'die', sg: 'Tür', pl: 'Türen', pldat: 'Türen', es: 'puerta' },
  { art: 'die', sg: 'Suppe', pl: 'Suppen', pldat: 'Suppen', es: 'sopa' }, { art: 'die', sg: 'Tasche', pl: 'Taschen', pldat: 'Taschen', es: 'cartera' },
  { art: 'die', sg: 'Zeitung', pl: 'Zeitungen', pldat: 'Zeitungen', es: 'diario' }, { art: 'die', sg: 'Stadt', pl: 'Städte', pldat: 'Städten', es: 'ciudad' },
  { art: 'die', sg: 'Wohnung', pl: 'Wohnungen', pldat: 'Wohnungen', es: 'departamento' }, { art: 'die', sg: 'Tante', pl: 'Tanten', pldat: 'Tanten', es: 'tía' },
  { art: 'die', sg: 'Milch', pl: null, pldat: null, es: 'leche' }, { art: 'die', sg: 'Butter', pl: null, pldat: null, es: 'mantequilla' }, { art: 'die', sg: 'Luft', pl: null, pldat: null, es: 'aire' },
  { art: 'das', sg: 'Büro', pl: 'Büros', pldat: 'Büros', es: 'oficina' }, { art: 'das', sg: 'Auto', pl: 'Autos', pldat: 'Autos', es: 'auto' },
  { art: 'das', sg: 'Kind', pl: 'Kinder', pldat: 'Kindern', es: 'niño' }, { art: 'das', sg: 'Fenster', pl: 'Fenster', pldat: 'Fenstern', es: 'ventana' },
  { art: 'das', sg: 'Buch', pl: 'Bücher', pldat: 'Büchern', es: 'libro' }, { art: 'das', sg: 'Bett', pl: 'Betten', pldat: 'Betten', es: 'cama' },
  { art: 'das', sg: 'Hemd', pl: 'Hemden', pldat: 'Hemden', es: 'camisa' }, { art: 'das', sg: 'Geschenk', pl: 'Geschenke', pldat: 'Geschenken', es: 'regalo' },
  { art: 'das', sg: 'Brot', pl: 'Brote', pldat: 'Broten', es: 'pan' }, { art: 'das', sg: 'Jahr', pl: 'Jahre', pldat: 'Jahren', es: 'año' },
  { art: 'das', sg: 'Haus', pl: 'Häuser', pldat: 'Häusern', es: 'casa' }, { art: 'das', sg: 'Wasser', pl: null, pldat: null, es: 'agua' },
  { art: 'pl', sg: null, pl: 'Eltern', pldat: 'Eltern', es: 'padres' },
];

// [frase con {forma}, traducción, género (m|f|n|pl), función, vía]. Funciones: suj · akk (verbo con Akkusativ) · pakk (preposición de Akkusativ) · wohin (dos vías, con movimiento)
//   · dverbo (verbo con Dativ) · pdat (preposición de Dativ) · wo (dos vías, sin movimiento). La vía es el verbo (infinitivo) o la preposición de las listas de «Caso».
export const ARTICULO = [
  // Nominativ (sujeto)
  ['Hier wohnt {der} Lehrer.', 'Aquí vive el profesor.', 'm', 'suj'], ['Morgen kommt {ein} Freund zu Besuch.', 'Mañana viene un amigo de visita.', 'm', 'suj'],
  ['Am Bahnhof wartet {mein} Bruder.', 'Mi hermano espera en la estación.', 'm', 'suj'], ['Heute ist {der} Bus voll.', 'Hoy el bus va lleno.', 'm', 'suj'],
  ['Dort steht {kein} Tisch.', 'Ahí no hay ninguna mesa.', 'm', 'suj'], ['Jetzt kommt {der} Chef.', 'Ahora llega el jefe.', 'm', 'suj'],
  ['Jetzt kommt {die} Lehrerin.', 'Ahora llega la profesora.', 'f', 'suj'], ['Heute wartet {meine} Schwester am Bahnhof.', 'Hoy mi hermana espera en la estación.', 'f', 'suj'],
  ['Dort liegt {eine} Zeitung.', 'Ahí hay un diario.', 'f', 'suj'], ['Heute ist {die} Suppe heiß.', 'Hoy la sopa está caliente.', 'f', 'suj'],
  ['Leider ist {keine} Tür offen.', 'Lamentablemente ninguna puerta está abierta.', 'f', 'suj'], ['Jetzt schläft {die} Katze.', 'Ahora la gata duerme.', 'f', 'suj'],
  ['Heute ist {das} Büro zu.', 'Hoy la oficina está cerrada.', 'n', 'suj'], ['Dort steht {ein} Auto.', 'Ahí hay un auto estacionado.', 'n', 'suj'],
  ['Jetzt schläft {das} Kind.', 'Ahora el niño duerme.', 'n', 'suj'], ['Leider ist {kein} Fenster offen.', 'Lamentablemente ninguna ventana está abierta.', 'n', 'suj'],
  ['Hier liegt {mein} Buch.', 'Aquí está mi libro.', 'n', 'suj'], ['Morgen kommt {das} Geschenk an.', 'Mañana llega el regalo.', 'n', 'suj'],
  ['Heute kommen {die} Kinder früher.', 'Hoy los niños llegan más temprano.', 'pl', 'suj'], ['Dort warten {meine} Freunde.', 'Ahí esperan mis amigos.', 'pl', 'suj'],
  ['Hier sind {keine} Taschen.', 'Aquí no hay carteras.', 'pl', 'suj'], ['Gleich kommen {die} Nachbarn.', 'Enseguida llegan los vecinos.', 'pl', 'suj'],
  ['Im Büro stehen {die} Tische.', 'En la oficina están las mesas.', 'pl', 'suj'], ['Am Wochenende kommen {meine} Schwestern.', 'El fin de semana vienen mis hermanas.', 'pl', 'suj'],
  // Akkusativ
  ['Ich sehe {den} Hund im Park.', 'Veo al perro en el parque.', 'm', 'akk', 'sehen'], ['Am Sonntag besuche ich {meinen} Bruder.', 'El domingo visito a mi hermano.', 'm', 'akk', 'besuchen'],
  ['Ich brauche {einen} Schlüssel.', 'Necesito una llave.', 'm', 'akk', 'brauchen'], ['Sie sucht {den} Chef.', 'Ella busca al jefe.', 'm', 'akk', 'suchen'],
  ['Ich nehme {den} Bus.', 'Tomo el bus.', 'm', 'akk', 'nehmen'], ['Heute kaufe ich {einen} Tisch.', 'Hoy compro una mesa.', 'm', 'akk', 'kaufen'],
  ['Das Geschenk ist für {den} Lehrer.', 'El regalo es para el profesor.', 'm', 'pakk', 'für'], ['Wir fahren ohne {den} Chef.', 'Viajamos sin el jefe.', 'm', 'pakk', 'ohne'],
  ['Wir gehen durch {den} Park.', 'Caminamos por el parque.', 'm', 'pakk', 'durch'], ['Ich stelle die Tasche auf {den} Tisch.', 'Pongo la cartera sobre la mesa.', 'm', 'wohin', 'auf'],
  ['Wir sitzen um {den} Tisch.', 'Estamos sentados alrededor de la mesa.', 'm', 'pakk', 'um'],
  ['Ich sehe {die} Lehrerin im Café.', 'Veo a la profesora en el café.', 'f', 'akk', 'sehen'], ['Sie kauft {eine} Tasche.', 'Ella compra una cartera.', 'f', 'akk', 'kaufen'],
  ['Heute besuche ich {meine} Schwester.', 'Hoy visito a mi hermana.', 'f', 'akk', 'besuchen'], ['Ich suche {meine} Zeitung.', 'Busco mi diario.', 'f', 'akk', 'suchen'],
  ['Wir brauchen {eine} Wohnung.', 'Necesitamos un departamento.', 'f', 'akk', 'brauchen'], ['Das Buch ist für {die} Freundin.', 'El libro es para la amiga.', 'f', 'pakk', 'für'],
  ['Er läuft gegen {die} Tür.', 'Choca contra la puerta.', 'f', 'pakk', 'gegen'], ['Morgen fahre ich in {die} Stadt.', 'Mañana voy a la ciudad.', 'f', 'wohin', 'in'],
  ['Ich lese {das} Buch.', 'Leo el libro.', 'n', 'akk', 'lesen'], ['Sie kauft {ein} Auto.', 'Ella compra un auto.', 'n', 'akk', 'kaufen'],
  ['Ich suche {mein} Hemd.', 'Busco mi camisa.', 'n', 'akk', 'suchen'], ['Wir brauchen {ein} Bett.', 'Necesitamos una cama.', 'n', 'akk', 'brauchen'],
  ['Ich sehe {das} Kind im Garten.', 'Veo al niño en el jardín.', 'n', 'akk', 'sehen'], ['Das Buch ist für {das} Kind.', 'El libro es para el niño.', 'n', 'pakk', 'für'],
  ['Er legt das Buch auf {das} Bett.', 'Deja el libro sobre la cama.', 'n', 'wohin', 'auf'], ['Ich esse {das} Brot.', 'Como el pan.', 'n', 'akk', 'essen'],
  ['Ich sehe {die} Kinder im Park.', 'Veo a los niños en el parque.', 'pl', 'akk', 'sehen'], ['Wir brauchen {keine} Autos.', 'No necesitamos autos.', 'pl', 'akk', 'brauchen'],
  ['Ich kenne {die} Nachbarn.', 'Conozco a los vecinos.', 'pl', 'akk', 'kennen'], ['Er sucht {meine} Schlüssel.', 'Busca mis llaves.', 'pl', 'akk', 'suchen'],
  ['Das Geschenk ist für {die} Kinder.', 'El regalo es para los niños.', 'pl', 'pakk', 'für'], ['Ich lese {die} Bücher.', 'Leo los libros.', 'pl', 'akk', 'lesen'],
  ['Wir fahren ohne {die} Kinder.', 'Viajamos sin los niños.', 'pl', 'pakk', 'ohne'], ['Ich nehme {die} Taschen.', 'Llevo las carteras.', 'pl', 'akk', 'nehmen'],
  // Dativ
  ['Ich helfe {meinem} Bruder.', 'Ayudo a mi hermano.', 'm', 'dverbo', 'helfen'], ['Wir danken {dem} Lehrer.', 'Le agradecemos al profesor.', 'm', 'dverbo', 'danken'],
  ['Das Auto gehört {einem} Freund.', 'El auto es de un amigo.', 'm', 'dverbo', 'gehören'], ['Ich antworte {dem} Chef.', 'Le respondo al jefe.', 'm', 'dverbo', 'antworten'],
  ['Ich fahre mit {dem} Bus.', 'Voy en bus.', 'm', 'pdat', 'mit'], ['Ich wohne bei {meinem} Bruder.', 'Vivo donde mi hermano.', 'm', 'pdat', 'bei'],
  ['Das Buch liegt auf {dem} Tisch.', 'El libro está sobre la mesa.', 'm', 'wo', 'auf'], ['Das Geschenk ist von {einem} Freund.', 'El regalo es de un amigo.', 'm', 'pdat', 'von'],
  ['Wir folgen {dem} Hund.', 'Seguimos al perro.', 'm', 'dverbo', 'folgen'],
  ['Ich helfe {meiner} Schwester.', 'Ayudo a mi hermana.', 'f', 'dverbo', 'helfen'], ['Wir gratulieren {der} Lehrerin.', 'Felicitamos a la profesora.', 'f', 'dverbo', 'gratulieren'],
  ['Das Fahrrad gehört {meiner} Tante.', 'La bicicleta es de mi tía.', 'f', 'dverbo', 'gehören'], ['Ich fahre mit {meiner} Freundin nach Hause.', 'Voy a casa con mi amiga.', 'f', 'pdat', 'mit'],
  ['Wir wohnen bei {einer} Freundin.', 'Vivimos donde una amiga.', 'f', 'pdat', 'bei'], ['Die Katze schläft auf {der} Zeitung.', 'La gata duerme sobre el diario.', 'f', 'wo', 'auf'],
  ['Er kommt aus {der} Stadt.', 'Él viene de la ciudad.', 'f', 'pdat', 'aus'], ['Das Hemd passt {der} Frau.', 'La camisa le queda bien a la señora.', 'f', 'dverbo', 'passen'],
  ['Ich helfe {dem} Kind.', 'Ayudo al niño.', 'n', 'dverbo', 'helfen'], ['Das Buch gefällt {dem} Kind.', 'Al niño le gusta el libro.', 'n', 'dverbo', 'gefallen'],
  ['Ich spiele mit {dem} Kind.', 'Juego con el niño.', 'n', 'pdat', 'mit'], ['Ich wohne seit {einem} Jahr in Leipzig.', 'Vivo en Leipzig desde hace un año.', 'n', 'pdat', 'seit'],
  ['Das Buch liegt auf {dem} Bett.', 'El libro está sobre la cama.', 'n', 'wo', 'auf'], ['Wir folgen {dem} Auto.', 'Seguimos al auto.', 'n', 'dverbo', 'folgen'],
  ['Ich komme aus {dem} Büro.', 'Vengo de la oficina.', 'n', 'pdat', 'aus'], ['Sie sitzt neben {dem} Fenster.', 'Ella está sentada junto a la ventana.', 'n', 'wo', 'neben'],
  ['Ich helfe {den} Kindern.', 'Ayudo a los niños.', 'pl', 'dverbo', 'helfen'], ['Wir danken {den} Nachbarn.', 'Les agradecemos a los vecinos.', 'pl', 'dverbo', 'danken'],
  ['Das Essen schmeckt {den} Kindern.', 'A los niños les gusta la comida.', 'pl', 'dverbo', 'schmecken'], ['Am Wochenende fahre ich mit {meinen} Freunden.', 'El fin de semana voy con mis amigos.', 'pl', 'pdat', 'mit'],
  ['Ich wohne bei {meinen} Eltern.', 'Vivo donde mis padres.', 'pl', 'pdat', 'bei'], ['Die Bücher gehören {den} Kindern.', 'Los libros son de los niños.', 'pl', 'dverbo', 'gehören'],
  ['Wir gratulieren {meinen} Eltern.', 'Felicitamos a mis padres.', 'pl', 'dverbo', 'gratulieren'], ['Die Autos stehen vor {den} Häusern.', 'Los autos están frente a las casas.', 'pl', 'wo', 'vor'],
];

export const ADJETIVO = [
  // Tras der/die/das (weak)
  ['Dort wartet der nett{e} Lehrer.', 'Ahí espera el profesor simpático.', 'm', 'suj'], ['Hier wohnt der alt{e} Nachbar.', 'Aquí vive el vecino mayor.', 'm', 'suj'],
  ['Die nett{e} Lehrerin kommt gleich.', 'La profesora simpática llega enseguida.', 'f', 'suj'], ['Heute ist die neu{e} Wohnung leer.', 'Hoy el departamento nuevo está vacío.', 'f', 'suj'],
  ['Das klein{e} Kind schläft.', 'El niño pequeño duerme.', 'n', 'suj'], ['Jetzt ist das neu{e} Büro offen.', 'Ahora la oficina nueva está abierta.', 'n', 'suj'],
  ['Die klein{en} Kinder schlafen.', 'Los niños pequeños duermen.', 'pl', 'suj'], ['Die neu{en} Nachbarn sind nett.', 'Los vecinos nuevos son simpáticos.', 'pl', 'suj'],
  ['Ich sehe den alt{en} Mann.', 'Veo al hombre mayor.', 'm', 'akk', 'sehen'], ['Ich kaufe den neu{en} Tisch.', 'Compro la mesa nueva.', 'm', 'akk', 'kaufen'],
  ['Ich besuche die nett{e} Lehrerin.', 'Visito a la profesora simpática.', 'f', 'akk', 'besuchen'], ['Wir kaufen die neu{e} Zeitung.', 'Compramos el diario nuevo.', 'f', 'akk', 'kaufen'],
  ['Ich lese das neu{e} Buch.', 'Leo el libro nuevo.', 'n', 'akk', 'lesen'], ['Ich suche das klein{e} Kind.', 'Busco al niño pequeño.', 'n', 'akk', 'suchen'],
  ['Ich kenne die nett{en} Nachbarn.', 'Conozco a los vecinos simpáticos.', 'pl', 'akk', 'kennen'], ['Wir brauchen die neu{en} Schlüssel.', 'Necesitamos las llaves nuevas.', 'pl', 'akk', 'brauchen'],
  ['Ich helfe dem alt{en} Mann.', 'Ayudo al hombre mayor.', 'm', 'dverbo', 'helfen'], ['Ich fahre mit dem neu{en} Bus.', 'Voy en el bus nuevo.', 'm', 'pdat', 'mit'],
  ['Wir danken der nett{en} Lehrerin.', 'Le agradecemos a la profesora simpática.', 'f', 'dverbo', 'danken'], ['Ich wohne bei der alt{en} Frau.', 'Vivo donde la señora mayor.', 'f', 'pdat', 'bei'],
  ['Ich helfe dem klein{en} Kind.', 'Ayudo al niño pequeño.', 'n', 'dverbo', 'helfen'], ['Wir arbeiten im neu{en} Büro.', 'Trabajamos en la oficina nueva.', 'n', 'wo', 'in'],
  ['Ich helfe den klein{en} Kindern.', 'Ayudo a los niños pequeños.', 'pl', 'dverbo', 'helfen'], ['Wir sprechen mit den nett{en} Nachbarn.', 'Hablamos con los vecinos simpáticos.', 'pl', 'pdat', 'mit'],
  // Tras ein/kein/mein (mixed)
  ['Dort wartet mein alt{er} Freund.', 'Ahí espera mi viejo amigo.', 'm', 'suj'], ['Hier wohnt ein nett{er} Nachbar.', 'Aquí vive un vecino simpático.', 'm', 'suj'],
  ['Dort kommt eine nett{e} Lehrerin.', 'Ahí viene una profesora simpática.', 'f', 'suj'], ['Das ist meine neu{e} Wohnung.', 'Este es mi departamento nuevo.', 'f', 'suj'],
  ['Das ist ein klein{es} Haus.', 'Esta es una casa pequeña.', 'n', 'suj'], ['Hier liegt mein neu{es} Buch.', 'Aquí está mi libro nuevo.', 'n', 'suj'],
  ['Das sind meine alt{en} Freunde.', 'Estos son mis viejos amigos.', 'pl', 'suj'], ['Dort wohnen keine nett{en} Nachbarn.', 'Ahí no viven vecinos simpáticos.', 'pl', 'suj'],
  ['Ich sehe einen alt{en} Mann.', 'Veo a un hombre mayor.', 'm', 'akk', 'sehen'], ['Ich suche meinen neu{en} Schlüssel.', 'Busco mi llave nueva.', 'm', 'akk', 'suchen'],
  ['Ich kaufe eine neu{e} Tasche.', 'Compro una cartera nueva.', 'f', 'akk', 'kaufen'], ['Ich besuche meine klug{e} Lehrerin.', 'Visito a mi profesora inteligente.', 'f', 'akk', 'besuchen'],
  ['Ich lese ein neu{es} Buch.', 'Leo un libro nuevo.', 'n', 'akk', 'lesen'], ['Wir haben ein klein{es} Auto.', 'Tenemos un auto pequeño.', 'n', 'akk', 'haben'],
  ['Ich sehe meine alt{en} Freunde.', 'Veo a mis viejos amigos.', 'pl', 'akk', 'sehen'], ['Wir brauchen keine neu{en} Taschen.', 'No necesitamos carteras nuevas.', 'pl', 'akk', 'brauchen'],
  ['Ich helfe einem alt{en} Mann.', 'Ayudo a un hombre mayor.', 'm', 'dverbo', 'helfen'], ['Ich wohne bei meinem nett{en} Bruder.', 'Vivo donde mi hermano simpático.', 'm', 'pdat', 'bei'],
  ['Ich danke meiner nett{en} Lehrerin.', 'Le agradezco a mi profesora simpática.', 'f', 'dverbo', 'danken'], ['Ich fahre mit einer nett{en} Freundin.', 'Viajo con una amiga simpática.', 'f', 'pdat', 'mit'],
  ['Ich helfe einem klein{en} Kind.', 'Ayudo a un niño pequeño.', 'n', 'dverbo', 'helfen'], ['Wir sitzen in meinem neu{en} Büro.', 'Estamos sentados en mi oficina nueva.', 'n', 'wo', 'in'],
  ['Ich spiele mit meinen klein{en} Kindern.', 'Juego con mis niños pequeños.', 'pl', 'pdat', 'mit'], ['Ich fahre mit meinen nett{en} Freunden.', 'Viajo con mis amigos simpáticos.', 'pl', 'pdat', 'mit'],
  // Sin artículo (strong)
  ['Gut{er} Kaffee schmeckt am Morgen.', 'El buen café sabe rico en la mañana.', 'm', 'suj'], ['Dort steht heiß{er} Tee.', 'Ahí hay té caliente.', 'm', 'suj'],
  ['Kalt{e} Suppe schmeckt nicht.', 'La sopa fría no sabe bien.', 'f', 'suj'], ['Frisch{e} Luft tut gut.', 'El aire fresco hace bien.', 'f', 'suj'],
  ['Frisch{es} Brot schmeckt gut.', 'El pan fresco sabe rico.', 'n', 'suj'], ['Kalt{es} Wasser ist gesund.', 'El agua fría es sana.', 'n', 'suj'],
  ['Gut{e} Freunde sind wichtig.', 'Los buenos amigos son importantes.', 'pl', 'suj'], ['Klein{e} Kinder schlafen viel.', 'Los niños pequeños duermen mucho.', 'pl', 'suj'],
  ['Ich nehme kalt{en} Tee.', 'Tomo té frío.', 'm', 'akk', 'nehmen'], ['Ich nehme heiß{en} Kaffee.', 'Tomo café caliente.', 'm', 'akk', 'nehmen'],
  ['Ich esse heiß{e} Suppe.', 'Como sopa caliente.', 'f', 'akk', 'essen'], ['Wir brauchen frisch{e} Luft.', 'Necesitamos aire fresco.', 'f', 'akk', 'brauchen'],
  ['Ich nehme kalt{es} Wasser.', 'Tomo agua fría.', 'n', 'akk', 'nehmen'], ['Ich esse frisch{es} Brot.', 'Como pan fresco.', 'n', 'akk', 'essen'],
  ['Ich suche nett{e} Nachbarn.', 'Busco vecinos simpáticos.', 'pl', 'akk', 'suchen'], ['Wir brauchen groß{e} Taschen.', 'Necesitamos carteras grandes.', 'pl', 'akk', 'brauchen'],
  ['Wir sitzen bei gut{em} Kaffee zusammen.', 'Nos sentamos juntos con un buen café.', 'm', 'pdat', 'bei'], ['Brot mit frisch{em} Käse schmeckt gut.', 'El pan con queso fresco sabe rico.', 'm', 'pdat', 'mit'],
  ['Ich esse Brot mit frisch{er} Butter.', 'Como pan con mantequilla fresca.', 'f', 'pdat', 'mit'], ['Wir trinken Kaffee mit kalt{er} Milch.', 'Tomamos café con leche fría.', 'f', 'pdat', 'mit'],
  ['Ich esse Suppe mit frisch{em} Brot.', 'Como sopa con pan fresco.', 'n', 'pdat', 'mit'], ['Ich esse Käse mit frisch{em} Brot.', 'Como queso con pan fresco.', 'n', 'pdat', 'mit'],
  ['Ich spreche mit nett{en} Eltern.', 'Hablo con padres simpáticos.', 'pl', 'pdat', 'mit'], ['Sie spielt mit klein{en} Kindern.', 'Ella juega con niños pequeños.', 'pl', 'pdat', 'mit'],
];

// ---------- Feedback por TIPO de error (plantillas; nunca texto por ejercicio). ≤ 3 líneas: qué elegiste → por qué no / la pregunta que decide → la forma correcta ----------
const fb = (id, tipo, plantilla) => ({ id, tipo, plantilla, parametros: [...new Set([...plantilla.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))] });
export const FEEDBACK = [
  fb('fb-decl-art-caso', 'caso', 'Elegiste «{elegida}», la forma de {caso_elegido}; aquí {motivo}.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}'),
  fb('fb-decl-art-genero', 'genero', 'Elegiste «{elegida}», que va con {genero_elegido}; «{sustantivo}» es {genero_correcto}.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}'),
  fb('fb-decl-adj-grupo', 'grupo', 'Elegiste «{elegida}», que con este caso y género se usa {grupo_elegido}; aquí el adjetivo va {grupo_correcto}.\n{pregunta}\nCorrecto: «{correcta}» ({palabra}) — {traduccion}'),
  fb('fb-decl-adj-caso', 'caso', 'Elegiste «{elegida}», la terminación de {caso_elegido}; aquí {motivo}.\n{pregunta}\nCorrecto: «{correcta}» ({palabra}) — {traduccion}'),
  fb('fb-decl-adj-genero', 'genero', 'Elegiste «{elegida}», la terminación que va con {genero_elegido}; «{sustantivo}» es {genero_correcto}.\n{pregunta}\nCorrecto: «{correcta}» ({palabra}) — {traduccion}'),
  fb('fb-decl-adj-terminacion', 'terminacion', '«{elegida}» no cabe aquí: {situacion}, esa terminación no sale.\n{pregunta}\nCorrecto: «{correcta}» ({palabra}) — {traduccion}'),
];

// ---------- Rutinas de decisión (2–3 preguntas, visibles al fallar) ----------
export const DECISION = [
  {
    id: 'dec-decl-articulo', tema: 'declinacion',
    pasos: [
      '¿Qué función tiene: sujeto, objeto o preposición de Akkusativ (für, durch, gegen, ohne, um), o Dativ (¿wem?, mit, bei, von, zu…)?',
      '¿Qué género y número tiene el sustantivo: der, die, das o plural?',
      '¿Qué forma da ese caso con ese género (masculino: der → den → dem)?',
    ],
    ejemplos: [{ de: 'Ich sehe den Hund.', es: 'Veo al perro.' }, { de: 'Ich helfe dem Hund.', es: 'Ayudo al perro.' }],
  },
  {
    id: 'dec-decl-adjetivo', tema: 'declinacion',
    pasos: [
      '¿Qué hay antes del adjetivo: der, die, das; ein, kein, mein; o nada?',
      '¿Qué caso y qué género tiene la frase?',
      '¿Qué terminación falta: -e, -en, -er, -es o -em?',
    ],
    ejemplos: [{ de: 'der alte Mann', es: 'el hombre mayor' }, { de: 'ein alter Mann', es: 'un hombre mayor' }, { de: 'kalter Tee', es: 'té frío' }],
  },
];

// ---------- Lecciones de ≤ 30 s (una por uso, la primera vez; reabribles) ----------
export const LECCION = [
  {
    id: 'lec-decl-articulo', tema: 'declinacion',
    texto: 'Para elegir der, den o dem, pregunta primero qué función tiene la palabra: sujeto (Nominativ); objeto directo o tras für, durch, gegen, ohne, um (Akkusativ); ¿a quién? (wem) o tras mit, bei, von, zu (Dativ). Después mira el género: der Bus, die Tasche, das Auto, die Kinder. El masculino es el que más cambia: der → den → dem.',
    ejemplos: [{ de: 'Der Lehrer kommt.', es: 'El profesor llega (sujeto: Nominativ).' }, { de: 'Ich sehe den Lehrer.', es: 'Veo al profesor (objeto directo: Akkusativ).' }, { de: 'Ich helfe dem Lehrer.', es: 'Ayudo al profesor (¿wem? → Dativ).' }],
    contraste: [{ de: 'Ich stelle das Buch auf den Tisch.', es: 'Pongo el libro sobre la mesa (hay movimiento: Akkusativ).' }, { de: 'Das Buch liegt auf dem Tisch.', es: 'El libro está sobre la mesa (no hay movimiento: Dativ).' }],
    analogia_es: 'En español «a» sirve para todo («veo a Pedro», «ayudo a Pedro»); en alemán decide el verbo o la preposición.',
  },
  {
    id: 'lec-decl-adjetivo', tema: 'declinacion',
    texto: 'Antes de poner la terminación, mira qué hay delante del adjetivo: der, die, das; ein, kein, mein; o nada. Después decide el caso y el género. El adjetivo marca lo que el artículo no marcó: tras der casi siempre sale -e o -en; tras ein se suman -er y -es; sin artículo aparecen también -em y -er.',
    ejemplos: [{ de: 'der alte Mann', es: 'el hombre mayor' }, { de: 'ein alter Mann', es: 'un hombre mayor' }, { de: 'kalter Tee', es: 'té frío' }],
    contraste: [{ de: 'Der alte Mann kommt.', es: 'El hombre mayor llega (tras der: -e).' }, { de: 'Ein alter Mann kommt.', es: 'Un hombre mayor llega (tras ein: -er).' }],
    analogia_es: 'En español el adjetivo cambia sólo por género y número («viejo», «vieja»); en alemán también cambia según el caso.',
  },
];
