// Tabla ORIGINAL de piezas de preposiciones (T2). La lee tools/gen-piezas.js; no se carga en la app.
// Una pieza por línea:  prep | caso | género | sustantivo | español de la pieza | frase con ___ | traducción de la frase | distractores… | nivel
//  · género: m f n pl (artículo definido) · m:ein, f:mein, pl:kein… (otro determinante) · «=» pieza literal (prep + texto tal cual).
//  · el sustantivo va ya en la forma que lleva en la pieza (dativo plural: «Kindern»).
//  · distractor: «prep» (caso fijo de esa prep) · «prep:Dat|Akk» (preposiciones de dos vías) · pieza completa (si lleva espacio).
//  · nivel: A1 | A2 | B1 (por defecto A1).
// La frase debe quedar completa al sustituir ___ por la pieza. La traducción fija el sentido: sólo UNA opción encaja.

export const PREP_CASO = {
  aus: 'Dat', außer: 'Dat', bei: 'Dat', mit: 'Dat', nach: 'Dat', seit: 'Dat', von: 'Dat', zu: 'Dat', gegenüber: 'Dat',
  durch: 'Akk', für: 'Akk', gegen: 'Akk', ohne: 'Akk', um: 'Akk', bis: 'Akk',
};
export const DOS_VIAS = ['an', 'auf', 'hinter', 'in', 'neben', 'über', 'unter', 'vor', 'zwischen'];

// Para qué sirve cada preposición (una línea; se usa en la explicación: «“von” indica…»).
export const USOS = {
  aus: 'indica salir de dentro de un sitio, o venir de un país o ciudad («aus dem Haus», «aus der Schweiz»); con personas se usa «von»',
  außer: 'significa excepto',
  bei: 'indica estar en casa o en el lugar de alguien, o durante algo («beim Arzt», «beim Essen»); ir hacia allí es «zu»',
  mit: 'indica compañía, medio de transporte o instrumento («mit dem Bus»)',
  nach: 'indica después de algo, o el destino con ciudades y «nach Hause» («nach der Arbeit», «nach Hamburg»)',
  seit: 'indica desde cuándo dura algo («seit einem Jahr»)',
  von: 'indica de quién viene o es algo, o desde qué punto («vom Bahnhof», «von meiner Mutter»); para países y ciudades se usa «aus»',
  zu: 'indica destino (una persona o un lugar) u ocasión («zum Arzt», «zum Geburtstag»); «zu Hause» es en casa',
  gegenüber: 'significa enfrente de',
  durch: 'indica pasar a través de algo («durch den Park»)',
  für: 'indica para quién o para qué, y también «por» al agradecer («für meinen Bruder», «Danke für die Hilfe»)',
  gegen: 'indica choque, oposición o remedio («gegen die Wand», «gegen die Erkältung»)',
  ohne: 'significa sin',
  um: 'indica alrededor de algo o a la vuelta de él («um die Ecke», «um den Tisch»)',
  bis: 'indica hasta dónde («bis zum Bahnhof»); el Dativ lo pone «zu», no «bis»',
  an: 'indica junto a un borde o una pared («am Fenster», «an der Wand»)',
  auf: 'indica encima de una superficie («auf dem Tisch»)',
  hinter: 'indica detrás de algo («hinter dem Haus»)',
  in: 'indica dentro de un espacio («im Kino»)',
  neben: 'indica al lado de algo («neben der Tür»)',
  über: 'indica por encima de algo o cruzar («über die Straße»)',
  unter: 'indica debajo de algo («unter dem Tisch»)',
  vor: 'indica delante de algo o antes en el tiempo («vor dem Haus», «vor dem Essen»)',
  zwischen: 'indica entre dos o más cosas («zwischen den Stühlen»)',
};

export const LINEAS = `
aus|Dat|f|Schweiz|de Suiza|Ich komme ___.|Soy de Suiza.|von|nach|A1
aus|Dat|n|Haus|de la casa|Die Kinder laufen schnell ___.|Los niños salen corriendo de la casa.|zu|bei|A1
aus|Dat|f|Küche|de la cocina|Es duftet ___.|Huele bien: viene de la cocina.|durch|für|A1
aus|Dat|f|Flasche|de la botella|Er trinkt das Wasser direkt ___.|Él bebe el agua directamente de la botella.|mit|um|A1
aus|Dat|n|Glas|del vaso|Sie trinkt Saft ___.|Ella bebe jugo del vaso.|gegen|für|A1
aus|Dat|f|Stadt|de la ciudad|Mein Freund kommt ___.|Mi amigo es de la ciudad.|bei|durch|A1
außer|Dat|m|Chef|excepto el jefe|Alle sind schon da, ___.|Ya llegaron todos, excepto el jefe.|mit|seit|B1
außer|Dat|m:mein|Bruder|excepto mi hermano|Meine ganze Familie wohnt hier, ___.|Toda mi familia vive aquí, excepto mi hermano.|gegen|bei|B1
außer|Dat|f|Nachbarin|excepto la vecina|Alle sind gekommen, ___.|Todos vinieron, excepto la vecina.|mit|seit|B1
außer|Dat|pl|Kindern|excepto los niños|Alle essen Fisch, ___.|Todos comen pescado, excepto los niños.|für|durch|B1
bei|Dat|m|Arzt|en la consulta del médico|Ich bin heute ___.|Hoy estoy en la consulta del médico.|zu|nach|A1
bei|Dat|f:mein|Oma|en casa de mi abuela|Wir übernachten ___.|Dormimos en casa de mi abuela.|zu|von|A1
bei|Dat|f|Arbeit|en el trabajo|Er hat sich ___ verletzt.|Se hizo daño en el trabajo.|mit|nach|A2
bei|Dat|n|Essen|durante la comida|Wir sprechen nicht ___ über die Arbeit.|No hablamos del trabajo durante la comida.|nach|zu|A2
bei|Dat|m|Bäcker|en la panadería|Ich kaufe Brötchen ___.|Compro pan en la panadería.|zu|von|A1
bei|Dat|f|Bank|en el banco|Sie arbeitet ___.|Ella trabaja en el banco.|zu|aus|A1
bei|Dat|f:unser|Tante|en casa de nuestra tía|Wir sind am Wochenende ___.|El fin de semana estamos en casa de nuestra tía.|zu|nach|A1
bei|Dat|m|Friseur|en la peluquería|Mein Bruder ist gerade ___.|Mi hermano está ahora en la peluquería.|zu|aus|A1
mit|Dat|m|Bus|en micro|Ich fahre ___ zur Arbeit.|Voy al trabajo en micro.|nach|ohne|A1
mit|Dat|f|Bahn|en tren|Wir fahren ___ nach Hamburg.|Viajamos a Hamburgo en tren.|bei|aus|A1
mit|Dat|n|Auto|en auto|Meine Eltern kommen ___ zu uns.|Mis papás vienen a vernos en auto.|aus|von|A1
mit|Dat|n|Fahrrad|en bicicleta|Er fährt jeden Tag ___ zur Schule.|Él va cada día al colegio en bicicleta.|bei|seit|A1
mit|Dat|n|Flugzeug|en avión|Wir fliegen ___ nach Madrid.|Volamos a Madrid en avión.|aus|nach|A1
mit|Dat|n|Taxi|en taxi|Ich fahre ___ zum Flughafen.|Voy al aeropuerto en taxi.|von|bei|A1
mit|Dat|m|Zug|en tren|Sie reist ___ durch Deutschland.|Ella viaja en tren por Alemania.|aus|seit|A1
mit|Dat|f|U-Bahn|en metro|Ich fahre ___ ins Zentrum.|Voy al centro en metro.|bei|von|A1
mit|Dat|m|Löffel|con la cuchara|Das Kind isst die Suppe ___.|El niño toma la sopa con la cuchara.|von|aus|A1
mit|Dat|f|Gabel|con el tenedor|Er isst den Salat ___.|Él come la ensalada con el tenedor.|bei|von|A1
mit|Dat|n|Messer|con el cuchillo|Sie schneidet das Brot ___.|Ella corta el pan con el cuchillo.|bei|nach|A1
mit|Dat|f|Hand|con la mano|Er schreibt ___.|Él escribe con la mano.|bei|von|A1
mit|Dat|f|Karte|con tarjeta|Ich bezahle immer ___.|Siempre pago con tarjeta.|seit|von|A1
mit|Dat|m:mein|Bruder|con mi hermano|Ich spiele am Samstag Fußball ___.|El sábado juego al fútbol con mi hermano.|bei|von|A1
mit|Dat|f:mein|Freundin|con mi amiga|Ich gehe heute Abend ___ ins Kino.|Esta noche voy al cine con mi amiga.|zu|von|A1
mit|Dat|pl|Kollegen|con los colegas|Ich esse mittags ___.|Al mediodía como con los colegas.|von|aus|A1
mit|Dat|m|Hund|con el perro|Sie geht jeden Morgen ___ spazieren.|Ella pasea cada mañana con el perro.|bei|nach|A1
mit|Dat|f|Familie|con la familia|Wir feiern Weihnachten ___.|Celebramos la Navidad con la familia.|von|bei|A1
mit|Dat|m|Kugelschreiber|con el bolígrafo|Bitte schreiben Sie ___.|Por favor, escriba con el bolígrafo.|aus|von|A1
mit|Dat|m:ein|Freund|con un amigo|Ich war gestern ___ im Café.|Ayer estuve en el café con un amigo.|nach|zu|A1
mit|Dat|n|Handy|con el celular|Er macht Fotos ___.|Él hace fotos con el celular.|von|bei|A1
mit|Dat|f|Schere|con las tijeras|Das Mädchen schneidet das Papier ___.|La niña corta el papel con las tijeras.|bei|von|A1
nach|Dat|=|Hause|a casa|Ich gehe jetzt ___.|Ahora me voy a casa.|zu Hause|bei Hause|von Hause|A1
nach|Dat|n|Essen|después de comer|Wir gehen ___ spazieren.|Después de comer damos un paseo.|bei|aus|A1
nach|Dat|f|Arbeit|después del trabajo|Ich treffe dich ___.|Quedo contigo después del trabajo.|bei|aus|A1
nach|Dat|f|Schule|después del colegio|Die Kinder spielen ___ im Park.|Los niños juegan en el parque después del colegio.|bei|zu|A1
nach|Dat|m|Unterricht|después de la clase|Ich lerne noch eine Stunde ___.|Estudio una hora más después de la clase.|von|aus|A1
nach|Dat|n|Frühstück|después del desayuno|Ich putze mir ___ die Zähne.|Me lavo los dientes después del desayuno.|vor:Dat|bei|A1
nach|Dat|m|Film|después de la película|Wir trinken ___ noch etwas.|Después de la película tomamos algo.|vor:Dat|seit|A1
seit|Dat|m:ein|Jahr|desde hace un año|Ich lerne ___ Deutsch.|Aprendo alemán desde hace un año.|nach|vor:Dat|A2
seit|Dat|=|zwei Wochen|desde hace dos semanas|Er wohnt ___ in Köln.|Él vive en Colonia desde hace dos semanas.|nach zwei Wochen|vor zwei Wochen|bei zwei Wochen|A2
seit|Dat|m|Sommer|desde el verano|Sie arbeitet ___ in dieser Firma.|Ella trabaja en esta empresa desde el verano.|nach|vor:Dat|A2
seit|Dat|f|Hochzeit|desde la boda|Er raucht nicht mehr ___.|Él no fuma desde la boda.|nach|vor:Dat|A2
seit|Dat|f:ein|Stunde|desde hace una hora|Ich warte schon ___ auf den Bus.|Ya llevo una hora esperando la micro.|nach|vor:Dat|A2
seit|Dat|m:mein|Umzug|desde mi mudanza|Ich habe viel Stress ___.|Tengo mucho estrés desde mi mudanza.|nach|vor:Dat|B1
von|Dat|m|Bahnhof|de la estación|Ich rufe dich ___ an.|Te llamo desde la estación.|zu|nach|A1
von|Dat|f:mein|Mutter|de mi madre|Dieses Geschenk habe ich ___ bekommen.|Este regalo lo recibí de mi madre.|mit|zu|A1
von|Dat|f|Arbeit|del trabajo|Ich komme gerade ___.|Acabo de llegar del trabajo.|zu|nach|A1
von|Dat|m|Chef|del jefe|Ich habe einen Brief ___ bekommen.|Recibí una carta del jefe.|für|gegen|A1
von|Dat|pl|Kindern|de los niños|Das Bild ist ___.|El dibujo es de los niños.|für|gegen|A1
von|Dat|m|Arzt|del médico|Ich komme gerade ___.|Acabo de venir del médico.|zu|nach|A1
von|Dat|m:ein|Freund|de un amigo|Die Idee stammt ___.|La idea viene de un amigo.|bei|nach|A2
zu|Dat|m|Arzt|al médico|Ich gehe morgen ___.|Mañana voy al médico.|bei|nach|A1
zu|Dat|f|Arbeit|al trabajo|Er geht jeden Tag zu Fuß ___.|Él va cada día al trabajo a pie.|bei|von|A1
zu|Dat|m|Bahnhof|a la estación|Wir fahren ___.|Vamos a la estación.|bei|von|A1
zu|Dat|f|Schule|al colegio|Die Kinder gehen ___.|Los niños van al colegio.|bei|von|A1
zu|Dat|m|Supermarkt|al supermercado|Ich gehe schnell ___.|Voy un momento al supermercado.|bei|aus|A1
zu|Dat|f|Bank|al banco|Sie geht ___.|Ella va al banco.|bei|von|A1
zu|Dat|f:mein|Tante|a casa de mi tía|Wir fahren am Sonntag ___.|El domingo vamos a casa de mi tía.|bei|von|A1
zu|Dat|n|Essen|a comer|Ich lade dich ___ ein.|Te invito a comer.|bei|nach|A1
zu|Dat|m|Geburtstag|para tu cumpleaños|Ich schenke dir ___ ein Buch.|Te regalo un libro para tu cumpleaños.|mit|seit|A1
zu|Dat|f|Party|a la fiesta|Kommst du auch ___?|¿Tú también vienes a la fiesta?|bei|von|A1
zu|Dat|=|Hause|en casa|Ich bin heute den ganzen Tag ___.|Hoy estoy todo el día en casa.|nach Hause|bei Hause|aus Hause|A1
zu|Dat|m|Friseur|a la peluquería|Ich muss morgen ___.|Mañana tengo que ir a la peluquería.|bei|von|A1
zu|Dat|f|Apotheke|a la farmacia|Er geht schnell ___.|Él va rápido a la farmacia.|bei|aus|A1
gegenüber|Dat|m|Bahnhof|enfrente de la estación|Das Hotel liegt ___.|El hotel está enfrente de la estación.|in:Dat|aus|B1
gegenüber|Dat|f|Schule|enfrente del colegio|Es gibt einen Supermarkt ___.|Hay un supermercado enfrente del colegio.|in:Dat|aus|B1
gegenüber|Dat|n|Rathaus|enfrente de la municipalidad|Das Café ist ___.|El café está enfrente del municipalidad.|in:Dat|aus|B1
durch|Akk|m|Park|por el parque|Wir gehen ___ nach Hause.|Volvemos a casa por el parque.|um|ohne|A2
durch|Akk|f|Stadt|por la ciudad|Der Bus fährt ___.|La micro recorre la ciudad.|mit|aus|A2
durch|Akk|n|Fenster|por la ventana|Die Sonne scheint ___.|El sol entra por la ventana.|gegen|ohne|A2
durch|Akk|m|Tunnel|por el túnel|Der Zug fährt ___.|El tren pasa por el túnel.|um|ohne|A2
durch|Akk|f|Tür|por la puerta|Er kommt ___.|Él entra por la puerta.|um|ohne|A2
durch|Akk|m|Wald|por el bosque|Wir wandern ___.|Caminamos por el bosque.|um|gegen|A2
für|Akk|m:mein|Bruder|para mi hermano|Ich kaufe ein Geschenk ___.|Compro un regalo para mi hermano.|ohne|gegen|A1
für|Akk|f|Familie|para la familia|Er kocht ___.|Él cocina para la familia.|mit|gegen|A1
für|Akk|n|Kind|para el niño|Das Spielzeug ist ___.|El juguete es para el niño.|ohne|gegen|A1
für|Akk|m|Urlaub|para las vacaciones|Wir sparen Geld ___.|Ahorramos dinero para las vacaciones.|ohne|gegen|A1
für|Akk|f|Prüfung|para el examen|Ich lerne viel ___.|Estudio mucho para el examen.|ohne|gegen|A1
für|Akk|f:mein|Mutter|para mi madre|Die Blumen sind ___.|Las flores son para mi madre.|ohne|gegen|A1
für|Akk|n|Abendessen|para la cena|Ich kaufe Gemüse ___.|Compro verdura para la cena.|ohne|gegen|A1
für|Akk|m:ein|Freund|para un amigo|Ich suche ein Buch ___.|Busco un libro para un amigo.|ohne|gegen|A1
gegen|Akk|m|Baum|contra el árbol|Das Auto fährt ___.|El auto choca contra el árbol.|durch|um|A2
gegen|Akk|f|Wand|contra la pared|Er wirft den Ball ___.|Él lanza la pelota contra la pared.|durch|um|A2
gegen|Akk|f|Erkältung|contra el resfriado|Ich nehme Tabletten ___.|Tomo pastillas contra el resfriado.|durch|ohne|A2
gegen|Akk|m|Lärm|contra el ruido|Wir protestieren ___.|Protestamos contra el ruido.|für|ohne|B1
gegen|Akk|m|Wind|contra el viento|Sie fährt mit dem Rad ___.|Ella va en bici contra el viento.|für|ohne|A2
ohne|Akk|m|Schlüssel|sin la llave|Ich komme nicht ___ ins Haus.|No puedo entrar en casa sin la llave.|für|gegen|A1
ohne|Akk|n|Handy|sin el celular|Ich gehe nie ___ aus dem Haus.|Nunca salgo de casa sin el celular.|für|gegen|A1
ohne|Akk|f:dein|Hilfe|sin tu ayuda|Ich schaffe das nicht ___.|No lo consigo sin tu ayuda.|für|gegen|A2
ohne|Akk|m:ein|Ausweis|sin carnet|Man kommt nicht ___ in den Club.|No se entra al club sin carnet.|für|gegen|A1
ohne|Akk|pl|Kinder|sin los niños|Wir fahren dieses Mal ___ in den Urlaub.|Esta vez nos vamos de vacaciones sin los niños.|mit|gegen|A1
ohne|Akk|m|Mantel|sin el abrigo|Es ist kalt, aber er geht ___ aus dem Haus.|Hace frío, pero él sale de casa sin el abrigo.|für|gegen|A1
um|Akk|f|Ecke|a la vuelta de la esquina|Das Café ist gleich ___.|El café está justo a la vuelta de la esquina.|durch|gegen|A1
um|Akk|m|Tisch|alrededor de la mesa|Die Kinder sitzen ___.|Los niños están sentados alrededor de la mesa.|durch|gegen|A1
um|Akk|n|Haus|alrededor de la casa|Der Hund läuft ___.|El perro corre alrededor de la casa.|durch|gegen|A2
um|Akk|m|Park|alrededor del parque|Wir joggen ___.|Corremos alrededor del parque.|durch|gegen|A2
um|Akk|f|Stadt|alrededor de la ciudad|Die Straße führt ___.|La carretera rodea la ciudad.|durch|gegen|A2
bis|Dat|=|zum Bahnhof|hasta la estación|Ich begleite dich ___.|Te acompaño hasta la estación.|nach dem Bahnhof|vor dem Bahnhof|vom Bahnhof|B1
bis|Dat|=|zur Kreuzung|hasta el cruce|Gehen Sie geradeaus ___.|Siga recto hasta el cruce.|nach der Kreuzung|vor der Kreuzung|von der Kreuzung|B1
bis|Dat|=|zum Ende|hasta el final|Wir bleiben ___ des Films.|Nos quedamos hasta el final de la película.|nach dem Ende|vor dem Ende|vom Ende|B1
bis|Dat|=|zur Ampel|hasta el semáforo|Fahren Sie noch ___.|Siga todavía hasta el semáforo.|nach der Ampel|vor der Ampel|von der Ampel|B1
in|Dat|n|Kino|en el cine|Wir sind heute Abend ___.|Esta noche estamos en el cine.|hinter:Dat|unter:Dat|A1
in|Akk|n|Kino|al cine|Wir gehen heute Abend ___.|Esta noche vamos al cine.|hinter:Akk|unter:Akk|A1
in|Dat|f|Schule|en el colegio|Die Kinder sind ___.|Los niños están en el colegio.|hinter:Dat|unter:Dat|A1
in|Akk|f|Bibliothek|a la biblioteca|Ich gehe heute ___, um zu lernen.|Hoy voy a la biblioteca a estudiar.|hinter:Akk|unter:Akk|A1
in|Dat|m|Park|en el parque|Wir spielen ___ Fußball.|Jugamos al fútbol en el parque.|hinter:Dat|unter:Dat|A1
in|Akk|m|Park|al parque|Wir gehen ___.|Vamos al parque.|hinter:Akk|unter:Akk|A1
in|Dat|f|Küche|en la cocina|Mama kocht ___.|Mamá cocina en la cocina.|hinter:Dat|unter:Dat|A1
in|Akk|f|Küche|a la cocina|Komm bitte ___.|Ven a la cocina, por favor.|hinter:Akk|unter:Akk|A1
in|Dat|n|Büro|en la oficina|Er arbeitet heute ___.|Hoy trabaja en la oficina.|hinter:Dat|unter:Dat|A1
in|Akk|n|Büro|a la oficina|Er fährt jeden Tag ___.|Él va cada día a la oficina.|hinter:Akk|unter:Akk|A1
in|Dat|f|Stadt|en la ciudad|Wir wohnen ___.|Vivimos en la ciudad.|hinter:Dat|unter:Dat|A1
in|Akk|f|Stadt|a la ciudad|Wir fahren am Samstag ___.|El sábado vamos a la ciudad.|hinter:Akk|unter:Akk|A1
in|Dat|m|Zug|en el tren|Ich sitze ___ und lese.|Estoy sentado en el tren y leo.|hinter:Dat|unter:Dat|A1
in|Akk|m|Zug|al tren|Wir steigen gleich ___ ein.|Enseguida subimos al tren.|hinter:Akk|unter:Akk|A1
an|Dat|n|Fenster|junto a la ventana|Er sitzt ___.|Él está sentado junto a la ventana.|über:Dat|unter:Dat|A1
an|Akk|n|Fenster|a la ventana|Er geht ___ und schaut hinaus.|Él se acerca a la ventana y mira fuera.|über:Akk|unter:Akk|A1
an|Dat|n|Meer|junto al mar|Wir sind im Urlaub ___.|Estamos de vacaciones junto al mar.|über:Dat|unter:Dat|A1
an|Akk|n|Meer|al mar|Wir fahren im Sommer ___.|En verano vamos al mar.|über:Akk|unter:Akk|A1
an|Dat|m|Tisch|a la mesa|Wir sitzen ___ und essen.|Estamos sentados a la mesa y comemos.|über:Dat|unter:Dat|A1
an|Akk|m|Tisch|a la mesa|Komm bitte ___, das Essen ist fertig.|Ven a la mesa, por favor, la comida está lista.|über:Akk|unter:Akk|A1
an|Dat|f|Wand|en la pared|Das Bild hängt ___.|El cuadro cuelga en la pared.|über:Dat|unter:Dat|A1
an|Akk|f|Wand|en la pared|Ich hänge das Bild ___.|Cuelgo el cuadro en la pared.|über:Akk|unter:Akk|A1
an|Dat|m|Strand|en la playa|Die Kinder spielen ___.|Los niños juegan en la playa.|über:Dat|unter:Dat|A1
an|Akk|m|Strand|a la playa|Wir gehen heute ___.|Hoy vamos a la playa.|über:Akk|unter:Akk|A1
an|Dat|f|Bushaltestelle|en la parada de micro|Ich warte ___.|Espero en la parada de micro.|über:Dat|unter:Dat|A2
auf|Dat|m|Tisch|encima de la mesa|Das Buch liegt ___.|El libro está sobre la mesa.|unter:Dat|vor:Dat|A1
auf|Akk|m|Tisch|encima de la mesa|Ich lege das Buch ___.|Pongo el libro sobre la mesa.|unter:Akk|vor:Akk|A1
auf|Dat|m|Balkon|en el balcón|Sie sitzt ___.|Ella está sentada en el balcón.|hinter:Dat|vor:Dat|A1
auf|Akk|m|Balkon|al balcón|Er geht ___ und raucht.|Él sale al balcón y fuma.|hinter:Akk|vor:Akk|A1
auf|Dat|f|Straße|en la calle|Die Kinder spielen ___.|Los niños juegan en la calle.|unter:Dat|vor:Dat|A1
auf|Akk|f|Straße|a la calle|Die Kinder laufen ___.|Los niños salen corriendo a la calle.|unter:Akk|vor:Akk|A1
auf|Dat|m|Markt|en el mercado|Ich kaufe Obst ___.|Compro fruta en el mercado.|unter:Dat|vor:Dat|A1
auf|Akk|m|Markt|al mercado|Wir gehen am Samstag ___.|El sábado vamos al mercado.|unter:Akk|vor:Akk|A1
auf|Dat|n|Sofa|en el sofá|Die Katze schläft ___.|El gato duerme en el sofá.|unter:Dat|vor:Dat|A1
auf|Akk|n|Sofa|al sofá|Der Hund springt ___.|El perro salta al sofá.|unter:Akk|vor:Akk|A1
auf|Dat|n|Dach|en el techo|Ein Vogel sitzt ___.|Un pájaro está en el techo.|unter:Dat|vor:Dat|A2
auf|Akk|n|Dach|al techo|Er klettert ___.|Él trepa al techo.|unter:Akk|vor:Akk|A2
über|Dat|n|Sofa|encima del sofá|Das Bild hängt ___.|El cuadro cuelga encima del sofá.|unter:Dat|hinter:Dat|A2
über|Dat|m|Tisch|encima de la mesa|Die Lampe hängt ___.|La lámpara cuelga encima de la mesa.|unter:Dat|hinter:Dat|A2
über|Dat|f|Tür|encima de la puerta|Die Uhr hängt ___.|El reloj cuelga encima de la puerta.|unter:Dat|hinter:Dat|A2
über|Akk|n|Sofa|sobre el sofá|Er legt eine Decke ___.|Él pone una frazada sobre el sofá.|unter:Akk|hinter:Akk|A2
über|Akk|f|Straße|cruzando la calle|Wir gehen ___.|Cruzamos la calle.|unter:Akk|hinter:Akk|A2
über|Akk|f|Brücke|por el puente|Wir laufen ___ ans andere Ufer.|Cruzamos el puente hasta la otra orilla.|unter:Akk|hinter:Akk|A2
über|Akk|m|Platz|por la plaza|Sie geht ___ zum Café.|Ella cruza la plaza hacia el café.|unter:Akk|hinter:Akk|A2
unter|Dat|m|Tisch|debajo de la mesa|Der Hund schläft ___.|El perro duerme debajo de la mesa.|über:Dat|auf:Dat|A2
unter|Akk|m|Tisch|debajo de la mesa|Der Hund kriecht ___.|El perro se mete debajo de la mesa.|über:Akk|auf:Akk|A2
unter|Dat|n|Bett|debajo de la cama|Die Schuhe stehen ___.|Los zapatos están debajo de la cama.|über:Dat|auf:Dat|A2
unter|Akk|n|Bett|debajo de la cama|Ich stelle die Schuhe ___.|Pongo los zapatos debajo de la cama.|über:Akk|auf:Akk|A2
unter|Dat|f|Brücke|bajo el puente|Es ist kühl ___.|Hace fresco bajo el puente.|über:Dat|auf:Dat|A2
unter|Dat|m|Baum|bajo el árbol|Wir sitzen ___ und essen Eis.|Estamos sentados bajo el árbol y tomamos helado.|über:Dat|auf:Dat|A2
unter|Akk|m|Baum|bajo el árbol|Wir setzen uns ___.|Nos sentamos bajo el árbol.|über:Akk|auf:Akk|A2
vor|Dat|n|Haus|delante de la casa|Das Auto steht ___.|El auto está delante de la casa.|hinter:Dat|in:Dat|A1
vor|Akk|n|Haus|delante de la casa|Ich stelle das Fahrrad ___.|Pongo la bicicleta delante de la casa.|hinter:Akk|in:Akk|A1
vor|Dat|f|Tür|delante de la puerta|Er wartet ___.|Él espera delante de la puerta.|hinter:Dat|in:Dat|A1
vor|Akk|f|Tür|delante de la puerta|Ich stelle den Müll ___.|Dejo la basura delante de la puerta.|hinter:Akk|in:Akk|A1
vor|Dat|m|Bahnhof|delante de la estación|Wir treffen uns ___.|Quedamos delante de la estación.|hinter:Dat|in:Dat|A1
vor|Akk|m|Eingang|delante de la entrada|Ich stelle das Fahrrad ___.|Pongo la bicicleta delante de la entrada.|hinter:Akk|unter:Akk|A1
vor|Dat|n|Essen|antes de comer|Ich wasche mir ___ die Hände.|Me lavo las manos antes de comer.|nach|hinter:Dat|A1|solo-dat
vor|Dat|m|Unterricht|antes de la clase|Wir trinken noch einen Kaffee ___.|Tomamos todavía un café antes de la clase.|nach|hinter:Dat|A1|solo-dat
hinter|Dat|n|Haus|detrás de la casa|Der Garten ist ___.|El jardín está detrás de la casa.|vor:Dat|über:Dat|A2
hinter|Akk|n|Haus|detrás de la casa|Ich stelle das Fahrrad ___.|Pongo la bicicleta detrás de la casa.|vor:Akk|über:Akk|A2
hinter|Dat|f|Tür|detrás de la puerta|Der Mantel hängt ___.|El abrigo cuelga detrás de la puerta.|vor:Dat|über:Dat|A2
hinter|Akk|f|Tür|detrás de la puerta|Er hängt den Mantel ___.|Él cuelga el abrigo detrás de la puerta.|vor:Akk|über:Akk|A2
hinter|Dat|n|Sofa|detrás del sofá|Die Lampe steht ___.|La lámpara está detrás del sofá.|vor:Dat|über:Dat|A2
hinter|Akk|n|Sofa|detrás del sofá|Er stellt die Lampe ___.|Él pone la lámpara detrás del sofá.|vor:Akk|über:Akk|A2
hinter|Dat|m|Schrank|detrás del armario|Die Tasche liegt ___.|La cartera está detrás del armario.|vor:Dat|über:Dat|A2
hinter|Akk|m|Schrank|detrás del armario|Ich schiebe den Tisch ___.|Empujo la mesa detrás del armario.|vor:Akk|über:Akk|A2
neben|Dat|m|Bahnhof|al lado de la estación|Das Hotel ist ___.|El hotel está al lado de la estación.|vor:Dat|hinter:Dat|A2
neben|Dat|m|Supermarkt|al lado del supermercado|Die Apotheke ist ___.|La farmacia está al lado del supermercado.|vor:Dat|hinter:Dat|A2
neben|Dat|f|Tür|al lado de la puerta|Die Lampe steht ___.|La lámpara está al lado de la puerta.|vor:Dat|hinter:Dat|A2
neben|Akk|n|Sofa|al lado del sofá|Ich stelle die Lampe ___.|Pongo la lámpara al lado del sofá.|vor:Akk|hinter:Akk|A2
neben|Akk|f|Tür|al lado de la puerta|Er stellt den Stuhl ___.|Él pone la silla al lado de la puerta.|vor:Akk|hinter:Akk|A2
neben|Akk|m|Schrank|al lado del armario|Ich stelle den Tisch ___.|Pongo la mesa al lado del armario.|vor:Akk|hinter:Akk|A2
neben|Dat|n|Kino|al lado del cine|Es gibt ein Café ___.|Hay un café al lado del cine.|vor:Dat|hinter:Dat|A2
zwischen|Dat|pl|Stühlen|entre las sillas|Der Tisch steht ___.|La mesa está entre las sillas.|vor:Dat|hinter:Dat|A2
zwischen|Akk|pl|Stühle|entre las sillas|Ich stelle den Tisch ___.|Pongo la mesa entre las sillas.|vor:Akk|hinter:Akk|A2
zwischen|Dat|pl|Büchern|entre los libros|Der Brief liegt ___.|La carta está entre los libros.|vor:Dat|hinter:Dat|A2
zwischen|Akk|pl|Bücher|entre los libros|Er legt den Brief ___.|Él pone la carta entre los libros.|vor:Akk|hinter:Akk|A2
zwischen|Dat|pl|Häusern|entre las casas|Das Auto steht ___.|El auto está entre las casas.|vor:Dat|hinter:Dat|A2
zwischen|Akk|pl|Häuser|entre las casas|Er stellt das Auto ___.|Él pone el auto entre las casas.|vor:Akk|hinter:Akk|A2
mit|Dat|m:mein|Vater|con mi padre|Ich telefoniere jeden Sonntag ___.|Hablo por teléfono con mi padre cada domingo.|für|gegen|A1
mit|Dat|m|Computer|con el computador|Ich arbeite den ganzen Tag ___.|Trabajo todo el día con el computador.|von|bei|A1
mit|Dat|n|Schiff|en barco|Wir fahren ___ nach Mallorca.|Vamos a Mallorca en barco.|aus|bei|A1
von|Dat|f|Schule|del colegio|Die Kinder kommen gerade ___ nach Hause.|Los niños vuelven ahora del colegio a casa.|zu|bei|A1
zu|Dat|m:ein|Freund|a casa de un amigo|Ich fahre am Wochenende ___.|El fin de semana voy a casa de un amigo.|bei|von|A1
zu|Dat|pl|Großeltern|a casa de los abuelos|Die Kinder fahren in den Ferien ___.|Los niños van en vacaciones a casa de los abuelos.|bei|von|A1
bei|Dat|pl|Großeltern|en casa de los abuelos|Die Kinder sind in den Ferien ___.|Los niños están en vacaciones en casa de los abuelos.|zu|von|A1
nach|Dat|f|Party|después de la fiesta|Wir gehen ___ noch tanzen.|Después de la fiesta aún vamos a bailar.|vor:Dat|bei|A1
für|Akk|f|Hilfe|por la ayuda|Danke ___!|¡Gracias por la ayuda!|ohne|gegen|A1
für|Akk|n|Geschenk|por el regalo|Danke ___!|¡Gracias por el regalo!|ohne|gegen|A1
für|Akk|m|Geburtstag|para el cumpleaños|Ich kaufe einen Kuchen ___.|Compro una torta para el cumpleaños.|ohne|gegen|A1
gegen|Akk|m|Hunger|contra el hambre|Ich esse einen Apfel ___.|Como una manzana contra el hambre.|für|ohne|A2
ohne|Akk|f|Tasche|sin la cartera|Sie geht ___ einkaufen.|Ella va de compras sin la cartera.|für|gegen|A1
ohne|Akk|n|Fahrrad|sin la bicicleta|Ich komme heute ___ zur Arbeit.|Hoy llego al trabajo sin la bicicleta.|für|gegen|A1
ohne|Akk|f:mein|Brille|sin mis lentes|Ich kann ___ nichts lesen.|Sin mis lentes no puedo leer nada.|für|gegen|A2
durch|Akk|f|Straße|por la calle|Wir laufen ___.|Caminamos por la calle.|um|ohne|A2
durch|Akk|n|Dorf|por el pueblo|Der Fluss fließt ___.|El río atraviesa el pueblo.|gegen|ohne|A2
um|Akk|m|See|alrededor del lago|Wir wandern ___.|Caminamos alrededor del lago.|durch|gegen|A2
in|Dat|f|Bäckerei|en la panadería|Ich kaufe Brot ___.|Compro pan en la panadería.|hinter:Dat|unter:Dat|A1
in|Akk|f|Bäckerei|a la panadería|Ich gehe schnell ___.|Voy un momento a la panadería.|hinter:Akk|unter:Akk|A1
auf|Dat|f|Wiese|en el prado|Die Kühe stehen ___.|Las vacas están en el prado.|unter:Dat|hinter:Dat|A1
auf|Akk|f|Wiese|al prado|Die Kinder laufen ___.|Los niños corren al prado.|unter:Akk|hinter:Akk|A1
vor|Akk|n|Kino|delante del cine|Ich stelle das Auto ___.|Dejo el auto delante del cine.|hinter:Akk|unter:Akk|A2
vor|Dat|n|Kino|delante del cine|Das Auto steht ___.|El auto está delante del cine.|hinter:Dat|unter:Dat|A2
`.trim().split('\n');
