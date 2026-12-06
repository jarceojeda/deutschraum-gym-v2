// Datos ORIGINALES de «Pasado» (T7): Perfekt para hablar. Fuente de content/pasado/ (`npm run gen-pasado`).
// Síntesis (sin citarlas): la forma del Perfekt y la lista de verbos con sein salen de la gramática (movimiento o cambio de estado),
// el patrón y la evidencia de las competencias (el auxiliar concuerda y el participio no se conjuga; distinguir gehen/kommen/bleiben de arbeiten/telefonieren;
// no convertir la preferencia de registro en prohibición absoluta; evitar ge- en inseparables), las voces de casa, viaje y rutina de los capítulos, y la pregunta
// «¿me muevo o cambio de estado?» reescrita con palabras propias. Español de Chile.

export const PERSONAS = [
  { pron: 'ich', es: 'yo', aux: ['habe', 'bin'] }, { pron: 'du', es: 'tú', aux: ['hast', 'bist'] }, { pron: 'er/sie/es', es: 'él / ella', aux: ['hat', 'ist'] },
  { pron: 'wir', es: 'nosotros', aux: ['haben', 'sind'] }, { pron: 'ihr', es: 'ustedes', aux: ['habt', 'seid'] }, { pron: 'sie (plural)', es: 'ellos / ellas', aux: ['haben', 'sind'] },
];

// [lema, es, aux, forma, participio, nivel, inicio, complemento, es (frase), Präteritum (ich), participio equivocado, extra]
// extra: {sep: partícula separable, suj: sujeto si no es «ich», sinFrase: sin ejercicios de frase, noConj: no se conjuga, mal2: 2.º distractor si el infinitivo = participio}
const V = (lema, es, aux, forma, part, nivel, t, comp, esFrase, pret, mal, extra = {}) => ({ lema, es, aux, forma, part, nivel, t, comp, esFrase, pret, mal, ...extra });
export const VERBOS = [
  // ---- con sein: movimiento o cambio de estado ----
  V('fahren', 'ir o viajar (en vehículo)', 'sein', 'fuerte', 'gefahren', 'A1', 'Gestern', 'nach Leipzig', 'Ayer viajé a Leipzig.', 'fuhr', 'gefahrt'),
  V('gehen', 'ir (a pie)', 'sein', 'fuerte', 'gegangen', 'A1', 'Gestern', 'ins Büro', 'Ayer fui a la oficina.', 'ging', 'gegeht'),
  V('kommen', 'venir o llegar', 'sein', 'fuerte', 'gekommen', 'A1', 'Gestern', 'spät nach Hause', 'Ayer llegué tarde a la casa.', 'kam', 'gekommt'),
  V('fliegen', 'volar', 'sein', 'fuerte', 'geflogen', 'A1', 'Letzten Sommer', 'nach Spanien', 'El verano pasado volé a España.', 'flog', 'gefliegt'),
  V('bleiben', 'quedarse', 'sein', 'fuerte', 'geblieben', 'A1', 'Gestern', 'zu Hause', 'Ayer me quedé en la casa.', 'blieb', 'gebleibt'),
  V('werden', 'ponerse o volverse', 'sein', 'fuerte', 'geworden', 'A2', 'Gestern', 'plötzlich krank', 'Ayer me enfermé de repente.', 'wurde', 'gewerdet'),
  V('sein', 'ser o estar', 'sein', 'fuerte', 'gewesen', 'A1', '', '', '', 'war', 'gesein', { sinFrase: true, noConj: true }),
  V('passieren', 'ocurrir', 'sein', 'inseparable', 'passiert', 'A2', 'Gestern', '', 'Ayer ocurrió un accidente.', 'passierte', 'gepassiert', { suj: 'ein Unfall', noConj: true }),
  V('laufen', 'correr o caminar rápido', 'sein', 'fuerte', 'gelaufen', 'A2', 'Gestern', 'zum Bahnhof', 'Ayer corrí a la estación.', 'lief', 'gelauft'),
  V('aufstehen', 'levantarse', 'sein', 'separable', 'aufgestanden', 'A1', 'Gestern', 'früh', 'Ayer me levanté temprano.', 'stand', 'aufgesteht', { sep: 'auf' }),
  V('einsteigen', 'subirse', 'sein', 'separable', 'eingestiegen', 'A1', 'Gestern', 'in den Zug', 'Ayer me subí al tren.', 'stieg', 'eingesteigt', { sep: 'ein' }),
  V('aussteigen', 'bajarse', 'sein', 'separable', 'ausgestiegen', 'A1', 'In Leipzig', 'aus dem Zug', 'En Leipzig me bajé del tren.', 'stieg', 'ausgesteigt', { sep: 'aus' }),
  V('ankommen', 'llegar', 'sein', 'separable', 'angekommen', 'A1', 'Gestern', 'um acht Uhr', 'Ayer llegué a las ocho.', 'kam', 'angekommt', { sep: 'an' }),
  V('abfahren', 'salir (un transporte)', 'sein', 'separable', 'abgefahren', 'A2', 'Gestern', 'pünktlich', 'Ayer el tren salió puntual.', 'fuhr', 'abgefahrt', { sep: 'ab', suj: 'der Zug' }),
  V('umziehen', 'mudarse', 'sein', 'separable', 'umgezogen', 'A2', 'Letztes Jahr', 'nach Berlin', 'El año pasado me mudé a Berlín.', 'zog', 'umgezieht', { sep: 'um' }),
  V('reisen', 'viajar', 'sein', 'regular', 'gereist', 'A2', 'Im Sommer', 'durch Italien', 'En verano viajé por Italia.', 'reiste', 'gereisen'),
  V('aufwachen', 'despertarse', 'sein', 'separable', 'aufgewacht', 'A2', 'Gestern', 'sehr früh', 'Ayer me desperté muy temprano.', 'wachte', 'aufgewachen', { sep: 'auf' }),
  V('einschlafen', 'quedarse dormido', 'sein', 'separable', 'eingeschlafen', 'A2', 'Gestern', 'im Zug', 'Ayer me quedé dormido en el tren.', 'schlief', 'eingeschlaft', { sep: 'ein' }),
  V('fallen', 'caerse', 'sein', 'fuerte', 'gefallen', 'A2', 'Gestern', 'auf der Treppe', 'Ayer me caí en la escalera.', 'fiel', 'gefallt'),
  V('wandern', 'hacer trekking', 'sein', 'regular', 'gewandert', 'A2', 'Am Wochenende', 'in den Bergen', 'El fin de semana hice trekking en las montañas.', 'wanderte', 'gewanderen'),
  V('zurückkommen', 'volver', 'sein', 'separable', 'zurückgekommen', 'A2', 'Gestern', 'nach Hause', 'Ayer volví a la casa.', 'kam', 'zurückgekommt', { sep: 'zurück' }),
  // ---- con haben (por defecto) · regulares: ge-…-t ----
  V('kaufen', 'comprar', 'haben', 'regular', 'gekauft', 'A1', 'Gestern', 'einen Kaffee', 'Ayer compré un café.', 'kaufte', 'gekaufen'),
  V('machen', 'hacer', 'haben', 'regular', 'gemacht', 'A1', 'Am Wochenende', 'einen Ausflug', 'El fin de semana hice una excursión.', 'machte', 'gemachen'),
  V('arbeiten', 'trabajar', 'haben', 'regular', 'gearbeitet', 'A1', 'Gestern', 'bis acht Uhr', 'Ayer trabajé hasta las ocho.', 'arbeitete', 'gearbeiten'),
  V('lernen', 'aprender', 'haben', 'regular', 'gelernt', 'A1', 'Heute Morgen', 'neue Wörter', 'Hoy en la mañana aprendí palabras nuevas.', 'lernte', 'gelernen'),
  V('spielen', 'jugar', 'haben', 'regular', 'gespielt', 'A1', 'Am Samstag', 'Fußball', 'El sábado jugué fútbol.', 'spielte', 'gespielen'),
  V('kochen', 'cocinar', 'haben', 'regular', 'gekocht', 'A1', 'Gestern', 'eine Suppe', 'Ayer cociné una sopa.', 'kochte', 'gekochen'),
  V('wohnen', 'vivir (residir)', 'haben', 'regular', 'gewohnt', 'A1', 'Zwei Jahre lang', 'in Berlin', 'Durante dos años viví en Berlín.', 'wohnte', 'gewohnen'),
  V('hören', 'escuchar', 'haben', 'regular', 'gehört', 'A1', 'Im Zug', 'Musik', 'En el tren escuché música.', 'hörte', 'hört'),
  V('suchen', 'buscar', 'haben', 'regular', 'gesucht', 'A1', 'Gestern', 'meine Brille', 'Ayer busqué mis lentes.', 'suchte', 'gesuchen'),
  V('warten', 'esperar', 'haben', 'regular', 'gewartet', 'A1', 'Am Bahnhof', 'zehn Minuten', 'En la estación esperé diez minutos.', 'wartete', 'gewarten'),
  V('putzen', 'limpiar', 'haben', 'regular', 'geputzt', 'A1', 'Am Samstag', 'die Wohnung', 'El sábado limpié el departamento.', 'putzte', 'geputzen'),
  V('fragen', 'preguntar', 'haben', 'regular', 'gefragt', 'A1', 'Gestern', 'den Lehrer', 'Ayer le pregunté al profesor.', 'fragte', 'gefragen'),
  // ---- con haben · fuertes: ge-…-en (se aprenden con el verbo) ----
  V('sehen', 'ver', 'haben', 'fuerte', 'gesehen', 'A1', 'Gestern', 'einen Film', 'Ayer vi una película.', 'sah', 'geseht'),
  V('essen', 'comer', 'haben', 'fuerte', 'gegessen', 'A1', 'Heute', 'eine Pizza', 'Hoy comí una pizza.', 'aß', 'gegesst'),
  V('trinken', 'tomar o beber', 'haben', 'fuerte', 'getrunken', 'A1', 'Am Abend', 'einen Tee', 'En la noche tomé un té.', 'trank', 'getrinkt'),
  V('schreiben', 'escribir', 'haben', 'fuerte', 'geschrieben', 'A1', 'Gestern', 'eine E-Mail', 'Ayer escribí un correo.', 'schrieb', 'geschreibt'),
  V('lesen', 'leer', 'haben', 'fuerte', 'gelesen', 'A1', 'Im Bus', 'ein Buch', 'En el bus leí un libro.', 'las', 'gelest'),
  V('nehmen', 'tomar (agarrar)', 'haben', 'fuerte', 'genommen', 'A1', 'Heute', 'den Bus', 'Hoy tomé el bus.', 'nahm', 'genehmt'),
  V('geben', 'dar', 'haben', 'fuerte', 'gegeben', 'A2', 'Gestern', 'meinem Bruder ein Buch', 'Ayer le di un libro a mi hermano.', 'gab', 'gegebt'),
  V('schlafen', 'dormir', 'haben', 'fuerte', 'geschlafen', 'A1', 'Gestern', 'schlecht', 'Ayer dormí mal.', 'schlief', 'geschlaft'),
  V('sprechen', 'hablar', 'haben', 'fuerte', 'gesprochen', 'A1', 'Heute', 'mit meiner Chefin', 'Hoy hablé con mi jefa.', 'sprach', 'gesprecht'),
  V('finden', 'encontrar', 'haben', 'fuerte', 'gefunden', 'A1', 'Gestern', 'meinen Schlüssel', 'Ayer encontré mis llaves.', 'fand', 'gefindet'),
  V('helfen', 'ayudar', 'haben', 'fuerte', 'geholfen', 'A1', 'Gestern', 'meinem Bruder', 'Ayer ayudé a mi hermano.', 'half', 'gehelft'),
  V('treffen', 'juntarse con', 'haben', 'fuerte', 'getroffen', 'A1', 'Am Samstag', 'meine Freunde', 'El sábado me junté con mis amigos.', 'traf', 'getrefft'),
  V('singen', 'cantar', 'haben', 'fuerte', 'gesungen', 'A2', 'Am Abend', 'ein Lied', 'En la noche canté una canción.', 'sang', 'gesingt'),
  // ---- con haben · separables: el ge- va entre el prefijo y la raíz ----
  V('einkaufen', 'hacer las compras', 'haben', 'separable', 'eingekauft', 'A1', 'Am Wochenende', 'im Supermarkt', 'El fin de semana hice las compras en el supermercado.', 'kaufte', 'einkauft', { sep: 'ein' }),
  V('anrufen', 'llamar por teléfono', 'haben', 'separable', 'angerufen', 'A1', 'Am Wochenende', 'meine Mutter', 'El fin de semana llamé a mi mamá.', 'rief', 'anruft', { sep: 'an' }),
  V('aufräumen', 'ordenar', 'haben', 'separable', 'aufgeräumt', 'A1', 'Am Wochenende', 'mein Zimmer', 'El fin de semana ordené mi pieza.', 'räumte', 'aufräumt', { sep: 'auf' }),
  V('abholen', 'ir a buscar', 'haben', 'separable', 'abgeholt', 'A1', 'Am Wochenende', 'meine Schwester', 'El fin de semana fui a buscar a mi hermana.', 'holte', 'abholt', { sep: 'ab' }),
  V('fernsehen', 'ver tele', 'haben', 'separable', 'ferngesehen', 'A1', 'Am Wochenende', 'zwei Stunden', 'El fin de semana vi tele dos horas.', 'sah', 'fernseht', { sep: 'fern' }),
  V('einladen', 'invitar', 'haben', 'separable', 'eingeladen', 'A1', 'Am Wochenende', 'meine Freunde', 'El fin de semana invité a mis amigos.', 'lud', 'einladt', { sep: 'ein' }),
  V('anfangen', 'empezar', 'haben', 'separable', 'angefangen', 'A2', 'Am Wochenende', 'den Kurs', 'El fin de semana empecé el curso.', 'fing', 'anfangt', { sep: 'an' }),
  V('aufmachen', 'abrir', 'haben', 'separable', 'aufgemacht', 'A1', 'Am Wochenende', 'den Brief', 'El fin de semana abrí la carta.', 'machte', 'aufmacht', { sep: 'auf' }),
  V('mitbringen', 'traer (consigo)', 'haben', 'separable', 'mitgebracht', 'A1', 'Am Wochenende', 'einen Kuchen', 'El fin de semana traje una torta.', 'brachte', 'mitbringt', { sep: 'mit' }),
  // ---- con haben · inseparables: sin ge- ----
  V('besuchen', 'visitar', 'haben', 'inseparable', 'besucht', 'A1', 'Letzte Woche', 'meine Oma', 'La semana pasada visité a mi abuela.', 'besuchte', 'gebesucht'),
  V('verstehen', 'entender', 'haben', 'inseparable', 'verstanden', 'A1', 'Letzte Woche', 'den Lehrer nicht', 'La semana pasada no entendí al profesor.', 'verstand', 'geverstanden'),
  V('bezahlen', 'pagar', 'haben', 'inseparable', 'bezahlt', 'A1', 'Letzte Woche', 'die Rechnung', 'La semana pasada pagué la cuenta.', 'bezahlte', 'gebezahlt'),
  V('vergessen', 'olvidar', 'haben', 'inseparable', 'vergessen', 'A1', 'Letzte Woche', 'meinen Regenschirm', 'La semana pasada olvidé mi paraguas.', 'vergaß', 'gevergessen', { mal2: 'vergesst' }),
  V('bekommen', 'recibir', 'haben', 'inseparable', 'bekommen', 'A1', 'Letzte Woche', 'einen Brief', 'La semana pasada recibí una carta.', 'bekam', 'gebekommen', { mal2: 'bekommt' }),
  V('erzählen', 'contar', 'haben', 'inseparable', 'erzählt', 'A1', 'Letzte Woche', 'eine Geschichte', 'La semana pasada conté una historia.', 'erzählte', 'geerzählt'),
  V('verkaufen', 'vender', 'haben', 'inseparable', 'verkauft', 'A1', 'Letzte Woche', 'mein Fahrrad', 'La semana pasada vendí mi bicicleta.', 'verkaufte', 'geverkauft'),
  V('bestellen', 'pedir (en un local)', 'haben', 'inseparable', 'bestellt', 'A1', 'Letzte Woche', 'einen Salat', 'La semana pasada pedí una ensalada.', 'bestellte', 'gebestellt'),
  V('telefonieren', 'hablar por teléfono', 'haben', 'inseparable', 'telefoniert', 'A1', 'Letzte Woche', 'mit meiner Schwester', 'La semana pasada hablé por teléfono con mi hermana.', 'telefonierte', 'getelefoniert'),
  V('gewinnen', 'ganar', 'haben', 'inseparable', 'gewonnen', 'A2', 'Letzte Woche', 'das Spiel', 'La semana pasada gané el partido.', 'gewann', 'gegewonnen'),
  // ---- con haben · mixtos: ge-…-t con cambio de vocal ----
  V('bringen', 'traer o llevar', 'haben', 'mixto', 'gebracht', 'A2', 'Gestern', 'meiner Mutter Blumen', 'Ayer le llevé flores a mi mamá.', 'brachte', 'gebringt'),
  V('denken', 'pensar', 'haben', 'mixto', 'gedacht', 'A2', 'Gestern', 'an dich', 'Ayer pensé en ti.', 'dachte', 'gedenkt'),
];

// Presente irregular, por verbo base (el prefijo separable se quita antes): [forma de du, forma de er/sie/es, du «regular» que NO es]
export const IRREGULARES = {
  fahren: ['fährst', 'fährt'], laufen: ['läufst', 'läuft'], fallen: ['fällst', 'fällt'], schlafen: ['schläfst', 'schläft'], sehen: ['siehst', 'sieht'],
  essen: ['isst', 'isst'], nehmen: ['nimmst', 'nimmt'], geben: ['gibst', 'gibt'], lesen: ['liest', 'liest'], sprechen: ['sprichst', 'spricht'],
  helfen: ['hilfst', 'hilft'], treffen: ['triffst', 'trifft'], laden: ['lädst', 'lädt'], fangen: ['fängst', 'fängt'], vergessen: ['vergisst', 'vergisst'],
};
export const PRESENTE_COMPLETO = {   // verbos con las 6 formas propias
  werden: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'], wandern: ['wandere', 'wanderst', 'wandert', 'wandern', 'wandert', 'wandern'],
};

// Los 7 verbos que al hablar van en Präteritum (cerrada). [lema, es, ich…sie en Präteritum, ich…sie en presente]
export const SIETE = [
  { lema: 'sein', es: 'ser o estar', pret: ['war', 'warst', 'war', 'waren', 'wart', 'waren'], pres: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], nivel: 'A1' },
  { lema: 'haben', es: 'tener', pret: ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten'], pres: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], nivel: 'A1' },
  { lema: 'können', es: 'poder', pret: ['konnte', 'konntest', 'konnte', 'konnten', 'konntet', 'konnten'], pres: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], nivel: 'A2' },
  { lema: 'wollen', es: 'querer', pret: ['wollte', 'wolltest', 'wollte', 'wollten', 'wolltet', 'wollten'], pres: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'], nivel: 'A2' },
  { lema: 'müssen', es: 'tener que', pret: ['musste', 'musstest', 'musste', 'mussten', 'musstet', 'mussten'], pres: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], nivel: 'A2' },
  { lema: 'dürfen', es: 'poder (permiso)', pret: ['durfte', 'durftest', 'durfte', 'durften', 'durftet', 'durften'], pres: ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'], nivel: 'A2' },
  { lema: 'sollen', es: 'deber (un encargo)', pret: ['sollte', 'solltest', 'sollte', 'sollten', 'solltet', 'sollten'], pres: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'], nivel: 'A2' },
];
// Frases de los 7 (2 por verbo): [lema, inicio, sujeto (índice de PERSONAS), resto, es]. El hueco es el verbo en Präteritum.
export const FRASES_SIETE = [
  ['sein', 'Gestern', 0, 'müde.', 'Ayer estaba cansado.'], ['sein', 'Letzten Samstag', 3, 'im Kino.', 'El sábado pasado estuvimos en el cine.'],
  ['haben', 'Gestern', 0, 'keine Zeit.', 'Ayer no tuve tiempo.'], ['haben', 'Letzten Montag', 3, 'viel Arbeit.', 'El lunes pasado tuvimos mucho trabajo.'],
  ['können', 'Gestern', 0, 'nicht kommen.', 'Ayer no pude venir.'], ['können', 'Letzten Sonntag', 3, 'lange schlafen.', 'El domingo pasado pudimos dormir hasta tarde.'],
  ['wollen', 'Gestern', 0, 'ins Kino gehen.', 'Ayer quería ir al cine.'], ['wollen', 'Letzten Samstag', 3, 'früh nach Hause gehen.', 'El sábado pasado queríamos irnos temprano a la casa.'],
  ['müssen', 'Gestern', 0, 'lange arbeiten.', 'Ayer tuve que trabajar mucho.'], ['müssen', 'Letzten Montag', 3, 'früh aufstehen.', 'El lunes pasado tuvimos que levantarnos temprano.'],
  ['dürfen', 'Als Kind', 0, 'nicht lange fernsehen.', 'De niño no podía ver tele mucho rato.'], ['dürfen', 'Früher', 3, 'abends nicht draußen spielen.', 'Antes no podíamos jugar afuera en la noche.'],
  ['sollen', 'Gestern', 0, 'meine Mutter anrufen.', 'Ayer debía llamar a mi mamá.'], ['sollen', 'Letzte Woche', 3, 'früher kommen.', 'La semana pasada debíamos llegar más temprano.'],
];

// Gerundio: «estoy comiendo» NO existe en alemán → presente (+ gerade). [prompt con ___, es, respuesta (presente), calco con «sein + -end», pasado (Präteritum), persona equivocada, sujeto]
export const GERUNDIO = [
  ['Ich ___ gerade einen Kaffee.', 'Ahora estoy tomando un café.', 'trinke', 'bin trinkend', 'trank', 'trinkst', 'ich'],
  ['Ich ___ gerade an einem Bericht.', 'Estoy trabajando en un informe ahora mismo.', 'arbeite', 'bin arbeitend', 'arbeitete', 'arbeitest', 'ich'],
  ['Wir ___ gerade zu Mittag.', 'Estamos almorzando ahora.', 'essen', 'sind essend', 'aßen', 'esst', 'wir'],
  ['Er ___ gerade Fußball.', 'Él está jugando fútbol ahora.', 'spielt', 'ist spielend', 'spielte', 'spielen', 'er'],
  ['Ich ___ gerade die Wohnung.', 'Estoy limpiando el departamento ahora.', 'putze', 'bin putzend', 'putzte', 'putzt', 'ich'],
  ['Meine Schwester ___ gerade eine E-Mail.', 'Mi hermana está escribiendo un correo ahora.', 'schreibt', 'ist schreibend', 'schrieb', 'schreibe', 'meine Schwester'],
  ['Ich ___ gerade nach Hause.', 'Voy de camino a la casa ahora.', 'fahre', 'bin fahrend', 'fuhr', 'fährst', 'ich'],
  ['Wir ___ gerade einen Film.', 'Estamos viendo una película ahora.', 'sehen', 'sind sehend', 'sahen', 'seht', 'wir'],
  ['Ich ___ gerade Suppe.', 'Estoy cocinando sopa ahora mismo.', 'koche', 'bin kochend', 'kochte', 'kochst', 'ich'],
  ['Was ___ du gerade?', '¿Qué estás haciendo ahora?', 'machst', 'bist machend', 'machtest', 'macht', 'du'],
  ['Ich ___ jetzt Deutsch.', 'Ahora estoy aprendiendo alemán.', 'lerne', 'bin lernend', 'lernte', 'lernst', 'ich'],
  ['Der Bus ___ gerade.', 'El bus está llegando ahora.', 'kommt', 'ist kommend', 'kam', 'kommen', 'der Bus'],
  ['Ich ___ gerade meine Mutter an.', 'Estoy llamando a mi mamá ahora.', 'rufe', 'bin rufend', 'rief', 'rufst', 'ich'],
  ['Meine Eltern ___ gerade im Garten.', 'Mis papás están trabajando en el jardín ahora.', 'arbeiten', 'sind arbeitend', 'arbeiteten', 'arbeitet', 'meine Eltern'],
];

// Moldes (marco fijo con el auxiliar puesto; el hueco es «complemento + participio»). Dos grupos que se confunden entre sí.
export const MARCOS = [
  { id: 'pasado-habe', grupo: 'pasado-klammer', plantilla: 'Gestern habe ich ___.', aux: 'haben', formas: ['regular', 'fuerte', 'mixto'], suj: 'ich',
    nota: 'Habe va en 2.ª posición y el participio, al último lugar: habe … gekauft.', pregunta: '¿Dónde va el participio: al final de la frase?' },
  { id: 'pasado-bin', grupo: 'pasado-klammer', plantilla: 'Gestern bin ich ___.', aux: 'sein', formas: ['regular', 'fuerte', 'separable'], suj: 'ich',
    nota: 'Bin va en 2.ª posición y el participio, al último lugar: bin … gefahren.', pregunta: '¿Dónde va el participio: al final de la frase?' },
  { id: 'pasado-sep', grupo: 'pasado-ge', plantilla: 'Am Wochenende habe ich ___.', aux: 'haben', formas: ['separable'], suj: 'ich',
    nota: 'Con separables el ge- va entre el prefijo y la raíz: an·ge·rufen.', pregunta: '¿Lleva ge- el participio y dónde va?' },
  { id: 'pasado-insep', grupo: 'pasado-ge', plantilla: 'Letzte Woche habe ich ___.', aux: 'haben', formas: ['inseparable'], suj: 'ich',
    nota: 'Con inseparables (be-, ver-, er-, -ieren…) no hay ge-: besucht.', pregunta: '¿Lleva ge- el participio y dónde va?' },
];

export const DECISIONES = [
  { id: 'dec-pasado', tema: 'pasado', pasos: [
    '¿Es uno de los 7 (war, hatte, konnte, wollte, musste, durfte, sollte) o va con Perfekt?',
    '¿Me muevo o cambio de estado (bin) o no (habe)?',
    '¿Lleva ge- el participio y cómo termina?' ],
  ejemplos: [{ de: 'Gestern bin ich nach Leipzig gefahren.', es: 'Ayer viajé a Leipzig.' }, { de: 'Gestern habe ich einen Kaffee gekauft.', es: 'Ayer compré un café.' }] },
  { id: 'dec-conjugar', tema: 'pasado', pasos: [
    '¿Quién es el sujeto (ich, du, er/sie/es, wir, ihr, sie en plural)?',
    '¿Es presente o pasado, y el verbo cambia la vocal con du y er?',
    '¿Qué auxiliar lleva (haben o sein) y el participio queda igual para todas las personas?' ],
  ejemplos: [{ de: 'Du fährst. Du bist gefahren.', es: 'Tú viajas. Tú viajaste.' }, { de: 'Wir haben gekauft.', es: 'Compramos.' }] },
  { id: 'dec-gerundio', tema: 'pasado', pasos: [
    '¿Pasa ahora mismo o ya terminó?',
    '¿Puedo decirlo con el presente (+ gerade) y la forma de este sujeto?' ],
  ejemplos: [{ de: 'Ich arbeite gerade.', es: 'Estoy trabajando (ahora mismo).' }, { de: 'Gestern habe ich gearbeitet.', es: 'Ayer trabajé.' }] },
  { id: 'dec-moldes-pasado', tema: 'pasado', pasos: [
    '¿Qué auxiliar trae el marco (habe o bin)?',
    '¿Dónde va el participio: al final de la frase?',
    '¿Lleva ge- el participio y dónde va?' ],
  ejemplos: [{ de: 'Gestern habe ich Kaffee gekauft.', es: 'Ayer compré café.' }, { de: 'Gestern bin ich nach Hause gegangen.', es: 'Ayer me fui a la casa.' }] },
];

export const LECCIONES = [
  { id: 'lec-pasado', tema: 'pasado',
    texto: 'Al hablar, el pasado se dice con Perfekt (el pasado con habe/bin): habe o bin en 2.ª posición y el participio al final. ¿Te mueves o cambias de estado? Entonces casi siempre bin; si no, habe (sein, bleiben y passieren también llevan bin: se aprenden así). Siete verbos van solos en Präteritum (war, hatte, konnte, wollte, musste, durfte, sollte) y el gerundio no existe: «estoy trabajando» es ich arbeite gerade.',
    ejemplos: [
      { de: 'Gestern habe ich einen Kaffee gekauft.', es: 'Ayer compré un café.' },
      { de: 'Gestern bin ich nach Leipzig gefahren.', es: 'Ayer viajé a Leipzig.' },
      { de: 'Gestern war ich müde.', es: 'Ayer estaba cansado.' },
      { de: 'Ich arbeite gerade.', es: 'Estoy trabajando ahora mismo.' }],
    contraste: [{ de: 'Ich bin gefahren.', es: 'Me muevo: bin.' }, { de: 'Ich habe gekauft.', es: 'No me muevo: habe.' }],
    analogia_es: 'En español “compré” y “fui” son una sola palabra; en alemán son dos piezas: auxiliar + participio.' },
  { id: 'lec-conjugar', tema: 'pasado',
    texto: 'En pasado el auxiliar cambia con la persona y el participio queda quieto: ich habe gekauft, du hast gekauft, wir haben gekauft. Con sein: ich bin, du bist, er ist, wir sind, ihr seid. En presente, fíjate si du y er cambian la vocal (fahren: du fährst).',
    ejemplos: [
      { de: 'Ich habe gekauft, du hast gekauft.', es: 'Compré, compraste.' },
      { de: 'Wir sind gefahren, ihr seid gefahren.', es: 'Viajamos, viajaron.' },
      { de: 'Du fährst, er fährt.', es: 'Tú viajas, él viaja.' }],
    contraste: [{ de: 'Ich habe gekauft.', es: 'Yo compré.' }, { de: 'Wir haben gekauft.', es: 'Nosotros compramos: sólo cambia habe.' }] },
  { id: 'lec-moldes-pasado', tema: 'pasado',
    texto: 'En estos marcos el auxiliar ya viene puesto y sólo eliges lo que cabe en el hueco. El participio va siempre al final de la frase. Con separables el ge- va dentro (an·ge·rufen) y con inseparables no hay ge- (besucht).',
    ejemplos: [
      { de: 'Gestern habe ich Kaffee gekauft.', es: 'Ayer compré café.' },
      { de: 'Am Wochenende habe ich meine Mutter angerufen.', es: 'El fin de semana llamé a mi mamá.' },
      { de: 'Letzte Woche habe ich meine Oma besucht.', es: 'La semana pasada visité a mi abuela.' }],
    contraste: [{ de: 'angerufen', es: 'Separable: ge- dentro (an·ge·rufen).' }, { de: 'besucht', es: 'Inseparable: sin ge-.' }] },
];

// Plantillas de feedback por TIPO de error (≤ 3 líneas): qué elegiste → la pregunta que decide → la forma correcta.
export const FEEDBACK = [
  { id: 'fb-pas-auxiliar', tipo: 'auxiliar', parametros: ['elegida', 'lema', 'aux_correcto', 'motivo', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}», pero con «{lema}» el auxiliar es «{aux_correcto}»: {motivo}.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-persona', tipo: 'persona', parametros: ['elegida', 'sujeto', 'explica', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}», que es de otra persona: con «{sujeto}» {explica}.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-participio', tipo: 'participio', parametros: ['elegida', 'error_txt', 'lema', 'regla_part', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}»: {error_txt}. Con «{lema}»: {regla_part}.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-tiempo', tipo: 'tiempo', parametros: ['elegida', 'lema', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}» (Präteritum). Al hablar, el pasado de «{lema}» se dice con Perfekt; al hablar se prefiere el Perfekt; el Präteritum va solo con los 7 verbos cortos.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-mezcla', tipo: 'mezcla', parametros: ['elegida', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}»: mezclaste habe/bin con el Präteritum. Los 7 verbos cortos (war, hatte, konnte…) van solos, sin auxiliar.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-presente', tipo: 'presente', parametros: ['elegida', 'pregunta', 'correcta', 'traduccion'],
    plantilla: '«{elegida}» está en presente, pero aquí hablas del pasado.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-gerundio', tipo: 'gerundio', parametros: ['elegida', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}»: en alemán no existe el gerundio (-ando, -iendo). «Estoy trabajando» se dice con el presente: ich arbeite gerade.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-ahora', tipo: 'ahora', parametros: ['elegida', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}», que cuenta algo ya terminado; aquí lo estás haciendo ahora mismo.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-vocal', tipo: 'vocal', parametros: ['elegida', 'lema', 'cambio', 'pregunta', 'correcta', 'traduccion'],
    plantilla: '«{elegida}» no tiene el cambio propio de este verbo: con «{lema}», {cambio}.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
  { id: 'fb-pas-orden', tipo: 'orden', parametros: ['elegida', 'pregunta', 'correcta', 'traduccion'],
    plantilla: 'Elegiste «{elegida}»: el participio no quedó al final. Habe/bin va en 2.ª posición y el participio, en el último lugar.\n{pregunta}\nCorrecto: «{correcta}» — {traduccion}' },
];
