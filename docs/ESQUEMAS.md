# ESQUEMAS DE CONTENIDO · Deutschraum Gym v2

Concreta `DISENO.md` §4. Los validadores viven en `src/contenido/esquemas.js` y sus pruebas en `tests/esquemas.test.js`; `tests/contenido.test.js` valida todo `content/` en cada `npm test`.

## Estructura de `content/`
```
content/index.json                 manifiesto (lo genera tools/migrar-v1.js; lo lee el cargador por tema)
content/<tema>/<archivo>.json      {kind, version, tema, origen?, items|datos}
```
- `index.json`: `archivos[{archivo, tema, kind, n, nucleo, defecto}]`. `nucleo: true` = el mazo que carga el motor por defecto (verben, artikel, deklination, praepositionen, konnektoren). `mas-alla-b1` es opcional y está apagado.
- Cada archivo lleva `version` (entero ≥ 1; se sube si cambia el esquema de ese archivo) y está en **NFC**.
- `kind: "items"` = ejercicios del motor (esquema de la v1, validado por `DG.items.validate`). `conceptos`, `lecciones-v1` y `referencia` = material de consulta de la v1 (envoltura `{kind, version, tema, datos}`).
- Los `kind` nuevos (`chunk`, `frame`, `orden`, `decision`, `leccion`, `feedback`, `terminacion`, `sustantivo`, `participio`) usan `{kind, version, tema, items[]}` y los validan los validadores de abajo.

## Reglas comunes
`id`: sólo `a-z 0-9 _ . : -`, único dentro del archivo. Todo texto en NFC (un texto en NFD es error `no-nfc`). `nivel`: `A1|A2|B1`. Los textos en español no pueden contener jerga heredada (`MEMORY`, `Satzklammer`, `trigger`; código `jerga`). Los errores son `{code, id, campo?, msg}`.

## `chunk` — la pieza
`{id, de, es, prep | (verbo + lema), caso, genero?, nivel, tags[]}`
- `de`: la pieza completa («mit dem Bus»), sin hueco ni puntuación final, y **empieza por `prep`** (la contracción cuenta: «zum Arzt» → `prep: "zum"`).
- **Añadido en T5a (prueba escrita antes, `tests/chunk-verbo.test.js`):** una pieza puede empezar por el **verbo** en vez de la preposición: lleva `verbo` (conjugado, como aparece en `de`) y `lema` (infinitivo) y **no** `prep` («helfe meinem Bruder» → `verbo: "helfe"`, `lema: "helfen"`). Códigos nuevos: `prep-y-verbo` (las dos cosas), `pieza-sin-verbo`, `campo-faltante` (sin `lema`).
- `caso`: `Akk|Dat|Gen` — el caso del sintagma dentro de la pieza (en «ins Kino» es `Akk`; en «im Kino», `Dat`).
- `genero` opcional: `m|f|n|pl`. `tags`: lista de textos sin repetir.

## `frame` — el molde
`{id, plantilla, huecos[{respuesta, es, distractores?, tipos?}], caso, nota, nivel, grupo?, pregunta?}`
- `plantilla` con **un solo** `___`. `huecos` ≥ 2; sin respuestas repetidas; un distractor nunca repite su respuesta.
- `caso`: `Nom|Akk|Dat|Gen|mixto`. `nota`: ≤ 3 líneas.
- **Campos añadidos en T5 (prueba escrita antes, `tests/moldes-esquema.test.js`)**, opcionales en `validarFrame`: `tipos` (un tipo de error por cada distractor, mismo orden y largo; el feedback se elige por tipo), `grupo` (id: los marcos del mismo grupo se confunden entre sí y se intercalan) y `pregunta` (`¿…?`: la que decide).
- `validarMolde(it)` = `validarFrame` + lo que exige el modo Moldes: `grupo` y `pregunta`, **serie de 8–12 huecos**, ≥ 2 distractores por hueco, con `tipos` y sin repetidos. `validarMoldes(lista)` además pide ids y plantillas únicos y **≥ 2 marcos por grupo**.
- `content/moldes/` = `marcos.json` (`kind: frame`) + `ejercicios-donde.json` / `ejercicios-conectores.json` (`kind: items`, del módulo `praepositionen` / `konnektoren` del motor) + `feedback.json`, `decision.json` (una rutina por uso) y `leccion.json` (una lección por uso). Los genera `tools/gen-moldes.js` (`npm run gen-moldes`) desde `tools/moldes-datos.js`; hay una prueba de reproducibilidad. Cada hueco = un ejercicio con el mismo marco y 3 opciones; `meta.tipos[opción]` guía el diagnóstico (`src/moldes/diagnostico.js`).

## `orden` — frase para clasificar y mover el inicio
`{id, frase, tipo, inicios[], verbo_pos, nivel}`
- `tipo: principal` → la frase termina en `. ? !`; `inicios` tiene **3–5** elementos distintos, todos aparecen en la frase y el primero es su comienzo; `verbo_pos` (posición 1-based del verbo conjugado) = nº de palabras del primer inicio + 1 (normalmente 2).
- `tipo: principal` vale para declarativas (y preguntas con palabra interrogativa); preguntas de sí/no e imperativos no se modelan todavía (T4 decide).
- `tipo: subordinada` → `frase` es la cláusula y **empieza por conjunción** (weil, dass, ob…; «als, bis, seit, während» sólo si les sigue un sujeto: «als ich jung war»; las interrogativas indirectas se añaden cuando haga falta); `verbo_pos` = última palabra; `inicios` puede ir vacío (0–5).

**Campos opcionales añadidos en T4** (los datos anteriores siguen válidos):
- `es`: traducción de `frase` (no puede estar vacía si existe). El contenido de `content/orden/` la exige por prueba.
- `clave`: la palabra que se resalta. En una subordinada es su primera palabra; en una principal, un conector que une dos frases (`und, aber, denn, oder, sondern`) que aparece después del comienzo. Con conector, `verbo_clave_pos` (obligatorio) es la posición del verbo de la parte que empieza con él, contando desde la palabra siguiente a la clave (2 ≤ pos ≤ nº de palabras tras la clave).
- `variantes` (sólo principales): `variantes[i]` es la misma frase empezando con `inicios[i]`; la primera es `frase`. En cada una: mismas palabras, misma puntuación final, el verbo conjugado justo tras el inicio, el sujeto (= primer inicio) pegado al verbo y algo después. Alimenta «Mover inicio».
- `content/orden/` = `frases-principales|subordinadas|conectores.json` (fuente, `kind: orden`) → `tools/gen-orden.js` genera `ejercicios-clasificar.json` y `ejercicios-mover.json` (`kind: items`, módulo `satzbau` del motor). Lo publicado en el sitio son los ejercicios, no las frases fuente.

## `decision` — rutina de decisión (DISENO P5)
`{id, tema, pasos[2–3], ejemplos[{de, es}]}` — cada paso es una pregunta `¿…?`; ≥ 1 ejemplo con traducción.

## `leccion` — minilección (DISENO P7)
`{id, tema, texto, ejemplos[{de, es}], contraste?, analogia_es?}`
- `texto` ≤ 4 frases; `texto` + `analogia_es` ≤ 90 palabras (≈ 30 s). 1–4 ejemplos con traducción.
- `contraste`, si existe, son **exactamente 2** ejemplos `{de, es}`. `analogia_es`, si existe, no puede estar vacía.

## `feedback` — plantillas por tipo de error (DISENO P6)
`{id, tipo, plantilla, parametros[]}`
- La plantilla usa `{parametro}`; todo parámetro usado está declarado y todo declarado se usa.
- Debe usar siempre `{elegida}` (qué elegiste), `{pregunta}` (la que decide) y `{correcta}` (la forma correcta); ≤ 3 líneas.
- `renderFeedback(fb, valores)` rellena la plantilla y **lanza** si falta un parámetro (nunca llega un hueco `{x}` a la pantalla).

## `terminacion` — terminación fiable del género (T6)
`{id, fin, articulo, genero, fiabilidad, grupo, regla, excepciones[{de, es}], ejemplos[{de, es}], nivel}`
- `fin` lleva guion (`-ung`); `articulo` ∈ `der|die|das` y concuerda con `genero` ∈ `m|f|n`; `fiabilidad` ∈ `alta|media` (`media` = hay excepciones frecuentes, p. ej. `-er`).
- `regla` ≤ 3 líneas, sin jerga. `excepciones` es obligatorio (puede ir vacío): cada una termina igual pero lleva **otro** artículo. ≥ 3 `ejemplos` con artículo que terminan en `fin`.

## `sustantivo` — sustantivo con artículo (T6)
`{id, de, articulo, sustantivo, genero, es, tipo, fin?, tags[], nivel}`
- `de` = `articulo` + `sustantivo`. `tipo` ∈ `terminacion` (la terminación decide), `excepcion` (termina como una regla pero lleva otro artículo) o `sin-pista` (se aprende la pieza entera).
- `fin` es obligatorio en `terminacion` y `excepcion` (y el sustantivo debe terminar así) y está **prohibido** en `sin-pista`.
- `content/genero/` se genera con `npm run gen-genero` (`tools/genero-datos.js` → `tools/gen-genero.js`); no se edita a mano.

## `participio` — pieza de pasado: auxiliar + participio (T7)
`{id, de, es, lema, aux, participio, forma, prefijo?, nivel, tags[]}`
- `de` es siempre «habe/bin + participio» (persona ich), sin puntuación ni hueco. `aux` ∈ `haben|sein` y debe concordar con la **lista cerrada** `VERBOS_SEIN` (`src/contenido/esquemas.js`): sein sólo si el verbo está en ella; el resto lleva haben por defecto.
- `forma` ∈ `regular` (ge-…-t), `fuerte` (ge-…-en), `mixto` (ge-…-t con cambio de vocal), `separable` (ge- entre el prefijo y la raíz; exige `prefijo`, que debe ser el comienzo del lema) o `inseparable` (sin ge-).
- Códigos propios: `pieza-no-es-aux-participio`, `aux-contra-lista`, `ge-incorrecto`, `terminacion-incorrecta`.
- `content/pasado/` se genera con `npm run gen-pasado` (`tools/pasado-datos.js` → `src/pasado/generar.js` → `tools/gen-pasado.js`); no se edita a mano. Archivos: `participios`, `marcos` (grupos `pasado-klammer` y `pasado-ge`), `moldes`, `ejercicios` (226) y `conjugar` (822) con `type:'cloze'` y `meta.tipos[opción] = {t, cual?}` para el diagnóstico por tipo de error, `feedback` (plantillas `fb-pas-*`), `decision` (`dec-pasado|conjugar|gerundio|moldes-pasado`), `leccion` y `datos.json` (`kind: datos-pasado`, los datos compactos).
- **Lo que viaja en el sitio:** `datos.json`, `marcos`, `moldes`, `feedback`, `decision` y `leccion`. `ejercicios.json`, `conjugar.json` (≈1 MB) y `participios.json` NO se publican: el navegador genera ejercicios y conjugación desde `datos.json` con el mismo `generar()` (`src/ui/contenido.js`), y una prueba comprueba que lo escrito en `content/pasado/` es exactamente lo que genera.

## Lo que estos esquemas NO comprueban
Que el alemán sea correcto, que haya una sola respuesta válida o que la explicación sea clara: eso lo revisa `revisor-contenido` (un modelo, no un hablante nativo) y, al final, Jorge.

## `content/declinacion/` — Caso y adjetivos (T9)
- Se genera con `npm run gen-declinacion` (`tools/declinacion-datos.js` → `src/declinacion/generar.js` → `tools/gen-declinacion.js`); no se edita a mano. Archivos: `ejercicios` (`kind: items`, módulo `deklination`; 92 de artículo y 72 de adjetivo), `feedback` (6 plantillas `fb-decl-*`), `decision` (`dec-decl-articulo`, `dec-decl-adjetivo`) y `leccion` (`lec-decl-articulo`, `lec-decl-adjetivo`). Todo viaja en el sitio.
- Cada ejercicio es un `cloze` con **una sola respuesta válida**; `meta` lleva `uso` (articulo|adjetivo), `bloque` (el caso, o el grupo weak|mixed|strong), `caso`, `genero`, `fun` + `via` (la función que decide el caso y el verbo o la preposición de las listas de T8b), `motivo` y `tipos[opción] = {t, cual}` con el tipo de error de cada distractor (`caso`, `genero`, `grupo` o `terminacion`).
- En los adjetivos la respuesta y las opciones llevan guion («-en»); el hueco va pegado a la raíz («alt___»).
- Las FORMAS (artículo por caso y género, terminación por grupo) viven en `src/declinacion/tablas.js` sólo para generar y comprobar: ninguna pantalla las muestra como tabla. `generar()` **falla** si una frase usa una forma, un género o un sustantivo que no calza.
