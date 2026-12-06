# DISEÑO · Deutschraum Gym v2

## 1. Para quién y qué problema
Jorge: hispanohablante, objetivo B1. Aprendió inglés y algo de francés «aprendiendo estructuras y repitiendo». Con el alemán no ha podido: no tiene las estructuras **automatizadas**. Sus errores, por orden de dolor:
1. **Preposiciones** (a/in/zu/am/ins/zum/zur…): sabe la regla pero no sale solo.
2. **Orden de la oración**: verbo en 2.ª posición (`Heute arbeite ich…`) y verbo al final en subordinadas; no identifica si es subordinada.
3. **Caso** (den/dem/der/des) y terminaciones del adjetivo.
4. **Género** (`der Vater`, `das Geld`).
5. **Perfekt** para hablar (piensa en español: «ayer estuve…»); no existe el gerundio alemán.
Verbos en presente: bien. Pasado y futuro: aún no.
**Diagnóstico:** conoce las reglas (saber declarativo) pero no están **automatizadas** (saber procedimental). Leer más explicaciones no lo arregla; lo arregla practicar mucho, rápido y variado unidades pequeñas.

## 2. Principios (todo diseño se juzga contra esto)
- **P1 Automatización = acierto + velocidad.** Se mide el tiempo de respuesta. «Dominado» = acierta y es rápido en ≥ 3 días distintos.
- **P2 La unidad es la pieza, no la regla.** `mit dem Bus`, `zum Arzt`, `ins Kino`, `weil ich müde bin`. Se aprende la pieza entera, con artículo y todo.
- **P3 Listas cerradas.** Preposiciones de Dativ (aus, außer, bei, mit, nach, seit, von, zu, gegenüber), de Akkusativ (durch, für, gegen, ohne, um, bis, entlang), las 9 de dos vías, ~15 verbos con Dativ (el resto: Akkusativ). Son pocas y se pueden saber de memoria.
- **P4 Moldes.** Un marco fijo con un hueco que varía (`Ich fahre mit ___`), en series de 8–12. Luego se intercalan marcos que se confunden (wo/wohin; principal/subordinada).
- **P5 Rutina de decisión en 2–3 preguntas**, visible al fallar: ¿qué función? ¿qué preposición/verbo manda? ¿qué género?; para el orden: ¿es principal o subordinada? ¿qué va primero?
- **P6 Feedback que diagnostica TU error** (≤ 3 líneas): qué elegiste → por qué no (la pregunta que decide) → la forma correcta → un contraste. Si fallas, la misma pieza vuelve a aparecer enseguida y luego más tarde.
- **P7 Explicación justo a tiempo**: una minilección de ≤ 30 s la primera vez que se abre un tema; español llano, ejemplo alemán con traducción, analogía con el español si ayuda. Sin jerga.
- **P8 Producir, no sólo reconocer**: modo Hablar (decir la frase en voz alta con TTS como modelo y autoevaluarse) y modo Escribir.
- **P9 Mazo personal**: lo que fallas (sustantivos, piezas) forma un mazo propio, con una imagen o frase que Jorge puede escribir.
- **P10 Sesiones según contexto**: tren = 2–5 min, toques; casa = largas, teclado/voz, más variedad.
- **P11 Honestidad**: la app nunca dice «dominado» sin evidencia; el panel de progreso muestra datos reales.

## 3. Modos de práctica
| Modo | Qué entrena | Cómo |
|---|---|---|
| **Piezas** | preposición+artículo+sustantivo | elegir la pieza correcta para un hueco; listas cerradas por caso |
| **Sprint** | velocidad | 20 elecciones cronometradas; se muestra tiempo medio y racha |
| **Moldes** | marcos fijos | serie de 8–12 con el mismo marco; luego intercalado |
| **Orden · Clasificar** | principal vs subordinada | ¿verbo en 2.ª o al final? con la palabra clave resaltada |
| **Orden · Mover inicio** | V2 | misma frase con 5 inicios distintos; el verbo se resalta |
| **Orden · Construir** | frase completa | fichas (ya existía en la v1) |
| **Hablar** | producción | oír el modelo, decirlo, autoevaluarse |
| **Mazo personal** | lo que fallas | repaso espaciado de tus errores y sustantivos |
| **Lección** | comprensión | minilección ≤ 30 s, una vez por tema, reabrible |

## 4. Contenido: formatos
Un archivo JSON por tema bajo `content/<tema>/` (se carga bajo demanda). Esquemas (se definen con pruebas en T1):
- `chunk`: `{id, de, es, prep, caso, genero?, nivel, tags[]}`
- `frame` (molde): `{id, plantilla:"Ich fahre mit ___", huecos:[…], respuesta por hueco, caso, nota}`
- `orden`: `{id, frase, tipo:"principal|subordinada", inicios:[…], verbo_pos}`
- `decision`: `{id, tema, pasos:[…3 preguntas…], ejemplos[]}`
- `leccion`: `{id, tema, texto(≤4 frases), ejemplos[{de,es}], contraste?, analogia_es?}`
- `feedback`: plantillas parametrizadas por tipo de error (no texto por ejercicio).
Todo texto en NFC. Cada archivo con `version`.

## 5. Arquitectura
- PWA estática, módulos ES vanilla, sin build al inicio. Carga por tema; `sw.js` precachea una lista generada por script (versionada por hash).
- **Motor** (`src/engine/`) portado de la v1 (repaso espaciado, rampa, sesiones, pruebas). Extensiones: **latencia** por respuesta, **sesiones por ids** y **ítems de usuario** (ya existían en la v1: `addItems/removeItems`, `kind:'ids'`, `keepIds`).
- Progreso en IndexedDB con exportar/importar JSON y checksum.
- Publicación: GitHub Pages desde GitHub Actions (el repo es público). Sin Cloudflare/Netlify por ahora.
- CI: `ci.yml` corre `npm test` y las auditorías de contenido; sin tokens.

## 6. Qué NO se hace (por ahora)
APK/Capacitor, reconocimiento de voz automático, cuentas/backend, gamificación elaborada. Se evalúan después del piloto.

## 7. Cómo sabremos que funciona
Tras el piloto (T3): Jorge lo usa 1–2 semanas. Señales: tiempo medio de respuesta baja en las piezas de preposiciones; fallos repetidos bajan; Jorge dice que le «sale solo». Si no, se ajusta el diseño antes de construir más.

## 8. Propuesta (SIN implementar · T11-D): «Mezcla de temas» y «enfoque transversal»
Idea de Jorge: practicar **mezclando** (un verbo, un sustantivo, una preposición…) y por **enfoque** («hoy sólo Dativ» = verbos + preposiciones + artículos de Dativ juntos; «sólo sustantivos»; «sólo verbos»). Hoy no se puede: cada tema tiene su motor y su pantalla. Lo único que ya junta temas es el Mazo (`src/mazo/mazo.js`, 7 temas) y las mezclas de Caso y de Caso y adjetivos, que mezclan dentro de un mismo motor.
- **Qué motor o ruta.** No hay motor nuevo y no se toca `src/engine/`. Una **ruta transversal** pura (`src/transversal/ruta.js`, como `src/caso/ruta.js`) recibe un enfoque y devuelve ids etiquetados `{motor, id}`. La pantalla juega cada ítem con el `pintar/responder` de su propio modo (como ya hace el Mazo) y cada respuesta se anota en **el motor de su tema**, así el progreso, el mazo, «dominado» y la calibración no cambian. Requisito previo: que cada modo exponga `elegir(filtro, n)` y `jugarUno(id)` (es la deuda anotada en T5a y T9). Fase 1: los cuatro modos de «elegir una opción» (Piezas, Verbos, Caso y adjetivos, Género); fase 2: Pasado, Orden y Moldes.
- **Los enfoques son datos**, no código: `content/transversal/enfoques.json` con `{id, titulo, detalle, selectores:[{motor, filtro}]}` y una prueba de esquema. Ejemplos. **Dativ**: verbos con Dativ (`verbos-dativ`) + preposiciones con `caso: Dat` (Piezas) + artículos y adjetivos con caso Dativ (`meta.caso` de Caso y adjetivos). **Sustantivos**: Género + artículos + adjetivos. **Verbos**: Dativ/Akkusativ + pasado (la parte de elegir). **Mezcla de todo**: un selector por tema. Los campos que hacen falta ya existen (`caso` en las piezas, `meta.caso` en la declinación, el lema en los verbos).
- **Cómo se arma la serie.** 12 ítems; el reparto es parejo entre los temas del enfoque, empezando por lo menos practicado y alternando temas (nunca tres seguidos del mismo). Una serie de enfoque sólo cuenta como «mezclada» cuando cada tema tiene sus intentos mínimos (igual que en Caso y adjetivos).
- **Velocidad por tema.** Cada respuesta ya guarda su latencia en su motor. La serie además guarda `{tema, ms, ok}` y el resumen muestra el **tiempo medio por tema**, no uno solo mezclado. «Rápido» se juzga con el umbral de cada motor (hoy 4, 5 y 8 s), nunca con uno común. Un **Sprint transversal** de 20 tendría su historial propio (`transversal:historial` en IndexedDB, dentro de la copia de seguridad). «Mi progreso» no cambia: ya es por tema.
- **Inicio sin pasar de 4 elecciones por pantalla.** Hoy el inicio es «Siguiente recomendado» + 4 temas + 3 discretas (8 entradas; la auditoría exige ≤ 8). Propuesta: «Siguiente recomendado» puede recomendar un enfoque, y se suma **una sola entrada nueva, «Mezclar»**, que abre una pantalla con **exactamente 4 elecciones**: *Todo mezclado · Sólo Dativ · Sólo sustantivos · Sólo verbos* (más «← Volver»). Eso lleva el inicio a 9 entradas: **decide Jorge** si sube el máximo de 8 a 9 (no lo hago yo) o si «Mezclar» reemplaza a otra entrada.
- **Pruebas que haría falta escribir primero:** ruta pura (reparto, alternancia, filtros por caso), esquema de enfoques, e2e (una serie de «Dativ» toca tres motores y cada uno registra su latencia), y la auditoría de UX (≤ 4 elecciones por pantalla, ≥ 48 px, 390×844).
- **Riesgos:** (1) calibración distinta por tema (por eso el umbral por tema); (2) ítems «sin empezar» de un tema desplazando a los ya vistos; (3) duplicar el Mazo (el Mazo repasa lo fallado; la mezcla practica lo nuevo y lo viejo, y lo fallado entra al Mazo igual que hoy); (4) sin la deuda de unificar los modos, la fase 1 es más grande de lo que parece.
