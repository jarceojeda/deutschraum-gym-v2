# ROADMAP DE MEJORAS · Deutschraum Gym v2 (diciembre 2026)

Une las dos auditorías del commit `bcfa654` en una sola lista y la convierte en pasos pequeños, cada uno con su prueba.
- **Auditoría de Claude:** `docs/AUDITORIA-INTEGRAL-2026-12.md` → se cita **C-Bxx** (C-B01…C-B15) y **C-E1/C-E2**.
- **Auditoría de ChatGPT:** `docs/auditoria-chatgpt/` → se cita **G-Bxx** (G-B01…G-B08).
- Las casillas `[ ]` de la sección 4 son la memoria de trabajo: se marcan al cerrar cada paso (prueba en rojo → cambio → `npm test` en verde → commit → push).

## 1. Resumen
- Desde `bcfa654` sólo entraron documentos (las dos auditorías): el código auditado es el actual. Aun así, cada hallazgo se volvió a comprobar con un `grep`, un script corto o leyendo la función (columna «Verificación»).
- **Coinciden** las dos en: dos definiciones de «dominado» (`progreso()` en `dgui-app.js` usa `s==='r' && r>=2`; `engine.dominado` usa días rápidos), una ayuda visible que contiene la respuesta cuenta igual que un acierto sin ayuda, feedback que ignora `meta.tipos`, y la regla «con tiempo, siempre Dativ».
- **Sólo ChatGPT** vio la integridad de datos (Escribir rompe pares y orden, dos pestañas, importación no atómica, audio con texto equivocado). **Sólo Claude** vio las cápsulas que contradicen el caso y los colores de género tomados de la forma del artículo.
- **Línea base (hoy, antes de tocar nada):** `npm test` = 484 pruebas, 482 aprobadas, 0 fallos, 2 «todo» de variedad, 1 min 39 s.
- **10 pasos** caben en esta conversación: 6 de integridad, 🧪 prueba de Jorge, 4 de evidencia honesta y feedback. Lo grande (unidades por estructura, transferencia en otra frase, «Entrenar un punto», atajos de formato, contenido nuevo, limpieza de jerga y español de España) va a «Después».

### Contradicción con DISEÑO (manda DISEÑO)
- `DISENO.md` P1: **«Dominado» = acierta y es rápido en ≥ 3 días distintos.** C-B03 propone «autónomo en ≥ 2 días» y G-B05 dice que «una respuesta lenta puede verificar». Las dos contradicen P1. **Decisión:** se unifica en la definición de DISEÑO y se le agrega la condición que piden las dos auditorías: **sin ayuda que revele la respuesta**. Si Jorge quiere cambiar P1, es decisión suya (se anota en «Después»).
- `CLAUDE.md` pide Sonnet medium; esta sesión la abrió Jorge con otro modelo. No cambia nada del trabajo; se anota.

## 2. Tabla de mejoras

Verificación: **C** = confirmado en el código/datos actuales; **Y** = ya corregido; **N** = no se reproduce. Prioridad: 1 integridad · 2 evidencia honesta · 3 transferencia, feedback y UX.

| ID | Mejora | Origen | ¿Coinciden? / decisión | Verificación (cómo) | Prio | Paso |
|---|---|---|---|---|---|---|
| R01 | Escribir no rompe pares Wo/Wohin, orden ni terminaciones | G-B01 | Sólo G. Se acepta. | **C**: `V.pick` devuelve `text` en modo write antes de mirar `pair`/`tiles`; el evaluador espera `{wo, wohin}` → un par bien escrito siempre es error (33 pares). 573 de 782 `order` dicen sólo «Ordena la frase» y en Escribir no se ven las fichas (`sb-289`). Las 72 claves de `decl-adjetivo` son `-er` (`decl-adj-068` no acepta `er`). | 1 | 1 |
| R02 | Claves y reglas de contenido que enseñan algo falso o califican mal | G-B02, C-B01 (L3), C-B15 | Coinciden en «con tiempo» (G I-P0, C §5.3). Se juntan. | **C**: `lec-piezas` «con tiempo, siempre Dativ»; `tr-001` «va siempre en 2.ª posición»; `tr-033` «Wohin? (movimiento) → Akkusativ»; `sb2-001` sólo acepta `Ich bleibe heute…`; `die Bank` sólo `Banken`; `pas-pieza-fahren` tiene `fuhr ich…` como distractor con pista «al hablar». | 1 | 2 |
| R03 | Cápsula de regla según el caso real del ítem | C-B01 (L1, L2) | Sólo C. Se acepta. | **C**: `pickCapsule` toma el primer `conceptId` con regla; ítems con ohne/für/durch/gegen/um muestran «Preposiciones frecuentes que piden Dativ» (`cs:t22`), p. ej. `gx-prep-wahl-001`. Genitiv con femenino muestra «GENITIV M/N». | 1 | 3 |
| R04 | Color de género sólo cuando el sustantivo lo confirma | C-B02 (L4), G-B02 (`rp-031`) | Coinciden. Se juntan. | **C**: `F.rich` pinta `der/die/das` por la palabra escrita (el comentario de `dgui-fmt.js` lo reconoce): `an der Wand`, `Die Kinder`, `mit der ich…` (`rp-031`) salen con color falso. | 1 | 4 |
| R05 | Dos pestañas no se pisan el progreso | G-B03 | Sólo G. Se acepta (un solo escritor). | **C**: `storage/motor.js` carga todo a memoria al abrir y `progress.save()` escribe el estado completo: la última pestaña que guarda borra lo de la otra. | 1 | 5 |
| R06 | Importación atómica (anexos incluidos) | G-B04 | Sólo G. Se acepta. | **C**: `applyImport` llama `restoreWords`/`restoreFrases` **antes** de `eng.importJSON`; con checksum malo las palabras ya quedaron. | 1 | 6 |
| R07 | Una sola definición de «dominado» y la ayuda visible no cuenta como autonomía | C-B03, G-B05 | **Coinciden** en el problema; discrepan en el umbral (ver §1: manda DISEÑO P1). | **C**: `progreso()` usa `us.s==='r' && us.r>=2`; `engine.dominado` usa `fd` (días rápidos); `SRS.gradeFor(…, false)`; `answer()` no recibe nada sobre ayudas. | 2 | 7 |
| R08 | Pistas que contienen la respuesta: a pedido | G-B05 (`prep-031`), C-B06 (2)(3) | Coinciden en que la pista no debe resolver. G: no ocultar la traducción si desambigua → **la traducción se queda**. | **C**: 109 ítems muestran antes de responder una pista con la respuesta (`prep-031` «zur = zu der», 24 `praep-zeit` como «über + Akk»). | 2 | 8 |
| R09 | Resumen y progreso con frases verdaderas | G-B07 («ayer no sabías»), C-B13 (parcial) | Coinciden en no afirmar sin evidencia (DISEÑO P11). | **C**: `summary()` dice «Hoy aprendiste N cosas que ayer no sabías»; progreso explica «Dominado = repasado con éxito 2 veces». | 2 | 7 |
| R10 | Feedback de una línea según el error elegido (`meta.tipos`) | C-B05, G-B05 (diagnóstico) | **Coinciden**. G: si no se sabe la causa, no inventarla → sólo con `meta.tipos`. | **C**: `normalizeItem` no copia `meta`; 2.388 ítems traen `meta.tipos`; la pantalla sólo usa `explanation`. | 3 | 9 |
| R11 | Texto alemán correcto para el audio | G-B02 (punto 3) | Sólo G. Se acepta. | **C**: `spokenText` rellena el hueco con `answer`: par → «Das Bild hängt Wand.»; terminación → «kalt-er Milch»; Clasificar → «En 2.ª posición». | 3 | 10 |
| R12 | Un hueco y una glosa en Género | G-B07 (`ge-t-ung-wohnung`) | Sólo G. Se acepta. | **C**: `promptNode` agrega `___` y el prompt ya trae `___` (194 ítems); la pista repite la traducción. | 3 | 10 |
| R13 | Emparejar: no avanzar solo si hay filas mal | G-B07 | Sólo G. | **C**: `autoOn = f.ok && …` ignora `extra.rows`. | 3 | 10 |
| R14 | Unidades por estructura (repaso con otra frase) | C-B04, G-B06 | Coinciden en el problema. | **C** (`items.js`: `unit = id` salvo verben/artikel con lema). | 3 | Después |
| R15 | Transferencia en otra frase reservada / familias piloto | G-B06, C-B03 (frases distintas) | Coinciden. | **C** (no existe). | 3 | Después |
| R16 | «Entrenar un punto» 8 → 8 → 12 | C-B07 | Sólo C (G pide no sumar pantallas por dificultad). | **C** (no existe). | 3 | Después |
| R17 | Quitar atajos de formato (Clasificar, Mover, distractores imposibles) | C-B08 | Sólo C. | **C** (por muestreo de la auditoría; no re-medido). | 3 | Después |
| R18 | Distractores de Piezas con choques del español; traducción a pedido | C-B06 (1)(4) | G advierte no ocultar la traducción que desambigua. | **C**. | 3 | Después |
| R19 | Integración (fichas con distractoras) y huecos de cobertura | C-B09, C-B10, G-B08 | Coinciden en negación y hora; G: sólo si la línea base lo pide. | **C** (no existe). | 3 | Después |
| R20 | Limpieza de texto visible (jerga, español de España, «dativo/acusativo») | C-B11, G §5 (naturalidad) | Coinciden en terminología. | **C**: «MEMORY», «trigger», «cheat sheet» en `reglas.json`; «coche», «móvil»… en ítems de la v1. | 3 | Después |
| R21 | Viaje combinado más acotado; «Mi progreso» por dificultad | C-B12, C-B13 | Sólo C. | **C**. | 3 | Después |
| R22 | Coherencia de DISEÑO y pulidos (lecciones largas, BIC, «solo» → «casi siempre») | C-B14, C-B15 | Sólo C. | **C** (parcial: «con tiempo» entra en R02). | 3 | Después |
| R23 | Experimentos: paso automático a construir; umbral de «rápido» con datos | C-E1, C-E2 | Sólo C. Necesitan 2 semanas de datos. | — | 3 | Después |
| — | «Muchas cápsulas se abren solas» como defecto en sí | C §1.3 | **No entra**: con R07 una cápsula visible ya cuenta como ayuda y se retira por dominio; quitarla del todo es C-B06 (1), «Después». | — | — | — |
| — | «Atajo por posición/longitud de la respuesta» | G §5 (dice que **no** lo hay) | No se reproduce (las opciones se barajan). Sale. | Inspección de `items.view`/`shuffle`. | — | — |

Ningún hallazgo resultó «ya corregido»: entre `bcfa654` y hoy no cambió el código (`git diff --stat bcfa654 HEAD` sólo muestra `docs/`).
Fuera de alcance en las dos (no se mete): reconocimiento de voz, conversación, TELC, pronunciación, cuentas o backend, telemetría remota, gamificación nueva, módulos nuevos.

## 3. Cuánto cabe y por qué así
Cada paso = prueba que falla + cambio acotado + `npm test` completo (≈ 2 min con simulaciones) + commit y push. Los pasos 1–6 son de bajo riesgo para las simulaciones (no tocan la calificación). El 7 sí toca el motor y la nota del repaso: va después del 🧪 para que Jorge pruebe primero lo que ya es fiable. Estimación: pasos 1–6 ≈ la mitad del trabajo; 7–10 la otra mitad. Si algo no alcanza, se corta desde el final (10, luego 9) y se anota aquí.

## 4. Pasos (en orden)

### Bloque A · Integridad (que el resultado sea fiable y no se pierda historial)

- [x] **Paso 1 · R01 · Escribir no rompe pares, orden ni terminaciones**
  - *Qué cambia:* `src/ui/dgui-variants.js` (`V.pick`: en Escribir, el par usa su control de dos mitades; el orden muestra las palabras desordenadas junto al campo de texto); `src/ui/dgui-inputs.js` (banco de palabras de sólo lectura en el campo de texto); `tools/gen-declinacion.js` + regenerar `content/declinacion/ejercicios.json` (cada terminación acepta `-er` y `er`; los IDs no cambian).
  - *Prueba que falla primero:* `tests/ui-escribir.test.js` (jsdom con `ui-arnes.js`): en modo Escribir, `gx-pair-001` con `an der`/`an die` → correcto; invertido → error sólo en la mitad que falla; `sb-289` muestra sus 8 palabras; `decl-adj-068` acepta `er` y `-er`, rechaza `en`.
  - *Hecho cuando:* la prueba pasa y `npm test` sigue verde; ningún par acertado entra a «Mis errores».
  - *Verificación:* jsdom con la interfaz real; regenerar con `npm run gen-declinacion` deja el archivo igual a lo commiteado.
  - *revisor-contenido:* no (no cambia texto, sólo la lista de respuestas aceptadas).

- [x] **Paso 2 · R02 · Claves y reglas que enseñan alemán correcto**
  - *Qué cambia:* `content/preposiciones/leccion.json` (o su generador): «con tiempo, casi siempre Dativ (am Montag, im Sommer); ojo: über das Wochenende»; `content/satzbau/trampas.json` (`tr-001`: «en una afirmación principal»; `tr-033`: «Wohin? (hacia dónde va algo) → Akkusativ»); `sb2-001` acepta `Heute bleibe ich zu Hause, weil ich krank bin.`; `die Bank` acepta `Banken` y `Bänke`; piezas de pasado: la pista pide «en Perfekt» (corregido en `tools/gen-pasado.js` y regenerado). Si hay generador, se corrige el generador; IDs iguales.
  - *Prueba que falla primero:* `tests/regresion-claves.test.js`: por cada clave cambiada, una alternativa válida que pasa y un error cercano que falla (`Heute ich bleibe…` falla; `Bänke` pasa; `Banke` falla); ningún texto visible con «siempre Dativ» junto a «tiempo», ni «movimiento) → Akkusativ», ni «siempre en 2.ª posición».
  - *Hecho cuando:* prueba en verde, generadores reproducibles, `npm test` verde.
  - *Verificación:* evaluador del motor en Node sobre los ítems reales.
  - *revisor-contenido:* **sí** (texto reescrito).

- [x] **Paso 3 · R03 · Cápsula según el caso real**
  - *Qué cambia:* `src/ui/dgui-rules.js` (`pickCapsule`: en Präpositionen, si la respuesta es una preposición de Akkusativ no se elige una cápsula «de Dativ», y al revés; en Genitiv con femenino/plural no se elige «GENITIV M/N»). Mapa explícito preposición → caso (listas cerradas de DISEÑO P3). No se cambian textos de cápsulas.
  - *Prueba que falla primero:* `tests/capsulas-coherencia.test.js`: recorre todos los ítems activos; falla si la cápsula elegida nombra un caso distinto del caso del ítem (hoy falla con los ítems de ohne/für/durch/gegen/um y los Genitiv femeninos).
  - *Hecho cuando:* 0 incoherencias; `npm test` verde; `ui-capsulas` sigue verde.
  - *Verificación:* script de la prueba sobre los 15.963 ítems.
  - *revisor-contenido:* no (sólo cambia qué cápsula existente se elige).

- [x] **Paso 4 · R04 · Color de género sólo con el sustantivo**
  - *Qué cambia:* `src/ui/dgui-fmt.js` (`F.rich` pinta `der/die/das` sólo si la palabra siguiente es un sustantivo de género conocido y coincide: `der`+masculino, `die`+femenino, `das`+neutro); `src/ui/dgui-app.js` / `src/arranque.js` construyen el léxico de géneros desde los ítems de Género (`lemma` + artículo). Lo demás, sin color de género (la insignia de caso tras responder se mantiene).
  - *Prueba que falla primero:* en `tests/ui-pantallas.test.js` o `tests/ui-genero-color.test.js`: `an der Wand` y `Die Kinder` y `mit der ich` sin `g-der`/`g-die`; `der Tisch` con `g-der`; `die Wohnung` con `g-die`.
  - *Hecho cuando:* prueba verde; `audit-ux` sin hallazgos nuevos.
  - *Verificación:* jsdom; captura en Chromium de `praepositionen` revisada.
  - *revisor-contenido:* no.

- [x] **Paso 5 · R05 · Una sola pestaña escribe**
  - *Qué cambia:* `src/storage/escritor.js` nuevo (Web Locks: la primera instancia toma el candado `dg-progreso`; la segunda ve «Deutschraum está abierto en otra pestaña o ventana» con **Usar aquí**, que toma el candado y vuelve a leer de IndexedDB); la instancia que pierde el candado deja de guardar y muestra «Se abrió en otra pestaña · Recargar»; `src/storage/motor.js` (modo bloqueado: `setItem` avisa como `saveError`); `src/app.js`. Sin `navigator.locks` (navegador viejo, jsdom) se sigue como hoy.
  - *Prueba que falla primero:* `tests/escritor.test.js` (Node, candados falsos): la segunda instancia no escribe; tras «Usar aquí» la primera queda bloqueada y la segunda relee el estado (el fallo de A y el de B quedan una sola vez). `tools/check-pwa.js`: dos páginas en Chromium real → la segunda muestra el aviso; tras «Usar aquí» y recargar, los dos intentos siguen.
  - *Hecho cuando:* prueba de Node y `check-pwa` en verde (raíz y subruta).
  - *Verificación:* Chromium real con IndexedDB real (offline incluido en `check-pwa`). **No** se puede verificar aquí: Pixel con la app instalada + una pestaña de Chrome a la vez.
  - *revisor-contenido:* no (textos de interfaz cortos; se revisan a ojo).

- [x] **Paso 6 · R06 · Importación atómica**
  - *Qué cambia:* `src/engine/progress.js` (`checkImport(text)` valida y migra sin aplicar; `importJSON` lo usa) → **cambio de motor con prueba primero**; `src/ui/dgui-app.js` (`applyImport`: valida motor + palabras + frases en memoria; si todo está bien, escribe progreso, palabras y frases en **una** transacción); `src/storage/motor.js` y `db.js` (`lote()`: varias claves en una transacción). Política: el progreso se **reemplaza**; palabras y frases se **fusionan** (sin duplicar por id ni por texto).
  - *Prueba que falla primero:* `tests/importar.test.js`: copia con checksum malo + palabra válida → no queda ninguna palabra nueva (hoy quedan); copia válida importada dos veces → sin duplicados; fallo de escritura simulado → tras recargar, estado, palabras y frases idénticos; copia antigua sin anexos → se importa.
  - *Hecho cuando:* prueba verde; `npm test` verde.
  - *Verificación:* Node con `fake-indexeddb`; `check-pwa` exporta/importa en Chromium si ya lo hace (si no, queda anotado).
  - *revisor-contenido:* no.

- [x] **🧪 Jorge prueba en el Pixel** — *Jorge decidió (2026-12-07) no detenerse aquí: «implementa los 10 pasos, no me hagas chequear yo». Lo que había que probar queda en la lista de `docs/ESTADO.md` para cuando use la app.* Lista original: Escribir con pares y orden; la regla que sale antes de responder en ohne/für; colores en `an der Wand`; abrir la app instalada y una pestaña a la vez; exportar e importar una copia. Se espera su respuesta antes del paso 7.

### Bloque B · Evidencia honesta

- [x] **Paso 7 · R07 + R09 · Una sola definición de «dominado» y la ayuda cuenta como ayuda**
  - *Qué cambia:* `src/engine/engine.js` (`answer(resp, {mode, ayuda, kind})`: con `ayuda` el acierto se califica 1 en el repaso (como «casi»), no suma días rápidos; para respuestas construidas —letras, fichas, texto— «rápido» es ≤ 8 s (la calibración de T5c), para elegir ≤ 4 s; `engine.dominado(id)` = último intento correcto + acierto sin ayuda y rápido en ≥ 3 días distintos (DISEÑO P1); `engine.unidadDominada(unit)`); `src/ui/dgui-app.js` (la pantalla informa `ayuda` = tabla completa visible, cápsula abierta antes de responder o pista con la respuesta; «Mi progreso» y el resumen usan **sólo** `engine.dominado`; «Hoy aprendiste… que ayer no sabías» → «Primera vez correcta: N»; el texto de progreso explica la definición real).
  - *Prueba que falla primero:* `tests/dominio.test.js` (motor, reloj controlado): dos aciertos seguidos con ayuda → no dominado y nota 1; tres días rápidos sin ayuda → dominado; un fallo después → deja de estarlo; respuesta construida en 6 s cuenta como rápida, elección en 6 s no; progreso antiguo (sin campos nuevos) carga. e2e: `prep-031` dos veces con la pista visible → «Mi progreso» muestra 0 dominados.
  - *Hecho cuando:* pruebas verdes **y simulaciones con `sim/thresholds.js` intactos**. Si una simulación cae, **parar y explicar**.
  - *Verificación:* Node + jsdom. Lo que se siente en el tren, sólo Jorge.
  - *revisor-contenido:* no (textos de interfaz; se revisan a ojo).

- [x] **Paso 8 · R08 · Pistas con la respuesta, a pedido**
  - *Qué cambia:* `src/ui/dgui-app.js` (`promptNode`: si la pista contiene la respuesta, en vez de mostrarla aparece «Ver pista»; tocarla la muestra y marca `ayuda`; después de responder la pista se ve en el feedback). La traducción **no** se oculta (G-B05: puede ser necesaria para decidir).
  - *Prueba que falla primero:* e2e jsdom: en `prep-031` no se ve «zur = zu der» antes de responder; tras «Ver pista» sí, y el acierto se registra como asistido; en un ítem cuya pista no contiene la respuesta, la pista se ve como hoy.
  - *Hecho cuando:* prueba verde; `audit-ux` sin hallazgos (botón ≥ 48 px).
  - *revisor-contenido:* no.

### Bloque C · Feedback y UX

- [x] **Paso 9 · R10 · Una línea que diagnostica el error elegido**
  - *Qué cambia:* `src/engine/items.js` (`normalizeItem` conserva `meta.tipos` como sólo lectura) → **cambio de motor con prueba primero**; `src/ui/dgui-app.js` (`feedback`: con `evaluation.distractor` y `meta.tipos`, una línea de plantilla por tipo —preposición, caso/forma, género, wo/wohin, terminación—; sin tipo conocido, nada nuevo: no se inventa la causa).
  - *Prueba que falla primero:* motor: un ítem con `meta.tipos` lo conserva tras `createStore`; e2e: elegir un distractor de tipo caso en una pieza muestra la línea con «Dativ»/«Akkusativ»; uno de tipo preposición muestra la línea de preposición.
  - *Hecho cuando:* pruebas verdes; cada línea ≤ 3 líneas en 390 px.
  - *revisor-contenido:* **sí** (plantillas nuevas en español).

- [x] **Paso 10 · R11 + R12 + R13 · Audio correcto y pulidos confirmados**
  - *Qué cambia:* `src/ui/dgui-voice.js` (`spokenText`: par → las dos frases resueltas; terminación → sin guion; respuesta que no es alemán (Clasificar) → la frase del ítem o nada); `src/ui/dgui-app.js` (Género: un solo hueco; la pista no repite la traducción; Emparejar: sin avance automático si alguna fila está mal).
  - *Prueba que falla primero:* `tests/ui-voice.test.js` (casos `gx-pair-001`, `decl-adj-068`, uno de Clasificar); e2e: `ge-t-ung-wohnung` tiene un solo `___` y una sola glosa; Emparejar con una fila mal no arma el temporizador.
  - *Hecho cuando:* pruebas verdes. La voz real del Pixel no se puede comprobar aquí.
  - *revisor-contenido:* no.

### Cierre
- [ ] `npm test`, `npm run audit-contenido`, `npm run build`, `npm run check-pwa`, `npm run audit-ux` con totales anotados; `qa-auditor` una vez; `docs/ESTADO.md` actualizado; PR hacia `main`.

## 5. Después (otra conversación)
| Qué | Por qué no ahora |
|---|---|
| R14 unidades por estructura (C-B04) | Cambia la clave de unidad de miles de ítems: toca rampa, cupos y todas las simulaciones; necesita etiquetar contenido con generadores. Es un paso propio con prueba y simulación. |
| R15 transferencia en frase reservada (G-B06) | Depende de R14 y de etiquetar familias a mano; además hay que medir línea base con Jorge (2 semanas). |
| R16 «Entrenar un punto» (C-B07) | Depende de R14; agrega una entrada al inicio (decisión de Jorge, DISEÑO §8). |
| R17, R18 atajos y distractores (C-B08, C-B06 (1)(4)) | Regenerar bancos completos + revisión de contenido grande. |
| R19 integración y cobertura (C-B09, C-B10, G-B08) | Contenido nuevo; G-B08 pide primero una línea base. |
| R20 limpieza de jerga y español de Chile (C-B11) | 63 cápsulas + cientos de ítems de la v1: revisión de contenido grande, mejor en su propia conversación. |
| R21, R22, R23 (C-B12–C-B15, C-E1, C-E2) | Dependen de R07 con datos reales o son pulidos de menor impacto. |
| Revisar DISEÑO P1 (¿3 días rápidos o «autónomo aunque lento»?) | Decisión de Jorge; hoy manda P1. |

## 6. Riesgos de regresión y qué prueba los cubre
| Riesgo | Cubierto por |
|---|---|
| Aceptar formas incorrectas al ampliar `accept` | Paso 1 y 2: cada alternativa nueva va con un error cercano que debe fallar (`en`, `Heute ich bleibe…`, `Banke`). |
| Cambiar IDs y perder progreso | Pasos 1–2: IDs iguales; la prueba de generadores compara con lo commiteado. |
| Que el par en Escribir acepte cualquier cosa | Paso 1: invertir una mitad falla sólo esa mitad. |
| Quitar color donde sí era correcto | Paso 4: `der Tisch` y `die Wohnung` siguen con color. |
| Bloquear la app a quien tiene una sola pestaña | Paso 5: sin candados se sigue como hoy; `check-pwa` con una página sigue verde. |
| Perder lo escrito por la pestaña que suelta el candado | Paso 5: prueba de traspaso (los dos intentos quedan una vez). |
| Importación que deja datos a medias | Paso 6: fallo de escritura simulado y recarga. |
| Cambiar la nota del repaso altera intervalos | Paso 7: simulaciones con umbrales intactos; si caen, se para. |
| Progreso viejo que no carga | Paso 7: prueba con estado sin campos nuevos; paso 6: copia antigua. |
| Ocultar información necesaria para decidir | Paso 8: sólo se esconde la pista que **contiene** la respuesta; la traducción queda. |
| Feedback que inventa la causa | Paso 9: sin `meta.tipos`, no hay línea nueva. |
