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
