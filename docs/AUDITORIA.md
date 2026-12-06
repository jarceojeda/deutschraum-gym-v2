# AUDITORÍA · v2 (T11)
Resultado de las auditorías automáticas sobre `main` tras T10, más lo que se corrigió y lo que queda. Todo corre sin red y sin gastar tokens (en CI, con Node y Chromium). **Lo que NO se puede auditar está al final: léelo.**

## 1. Qué auditorías existen y qué miran
| Auditoría | Cómo se corre | Qué revisa |
|---|---|---|
| **`audit-contenido`** (nueva, portada de la v1 y adaptada a `content/`) | `npm run audit-contenido` · paso propio en CI (job `test`) | Esquemas de todos los tipos nuevos · ids únicos · NFC y diacríticos sueltos · caracteres rotos · datos personales · **una sola respuesta correcta por elección** · traducción presente y mostrada · sin etiquetas de origen ni jerga · sin español de España · `{marcadores}` resueltos o declarados · feedback ≤ 3 líneas · rutinas de 2–3 pasos · lecciones ≤ 90 palabras con ejemplos traducidos · ejemplos repetidos entre lecciones · la Consulta cubre todas las lecciones · el motor valida TODO junto |
| **`audit-ux`** (ya existía; ampliada) | `node tools/audit-ux.js` · job `pwa` | Chromium 390×844, claro/oscuro × con/sin movimiento reducido: objetivos ≥ 48 px y sin solaparse · contraste ≥ 4,5:1 (3:1 en texto grande) · letra ≥ 14 px · `lang="de"` · sin desbordamiento · acción principal a la vista · sin animación con movimiento reducido · inicio con sus 8 entradas ≥ 48 px dentro de la pantalla · cada tema con 3–5 filas · Consulta con cada lección y «volver» · **nuevo:** el color nunca es la única señal (chips con texto/letra/forma; paneles de resultado con texto) · «← Volver» de cada tema realmente pulsable (nada lo tapa) · `localStorage` vacío |
| **`check-pwa`** (ya existía; ampliada) | `node tools/check-pwa.js` · job `pwa` | PWA real servida en `/` y en una subruta (como GitHub Pages): service worker, caché versionada, instalable, práctica y Sprint SIN RED, IndexedDB, Consulta SIN RED, todos los temas **nuevo:** TODO `content/` publicado está en el precache · el inicio real (grupos como los ve Jorge) SIN RED con ≤ 8 entradas · las 4 pantallas de tema abren con 3–5 filas · «Siguiente recomendado» abre una práctica · `localStorage` vacío |
| **Pruebas** (`npm test`) | CI, job `test` | Motor, simulaciones (`sim/`), contenido por tema, e2e en jsdom, sitio. Incluye `tests/audit-contenido.test.js`: el auditor se prueba con una copia **rota a propósito** de `content/` y debe detectar cada defecto. |

**`audit-aprendizaje` de la v1 no se portó**: las simulaciones del motor ya corren dentro de `npm test` (`sim/`, umbrales de `sim/thresholds.js`, sin tocar). No se creó tarea nueva.

## 2. Resultados (sobre la rama de T11)
- **`audit-contenido`:** 70 archivos (50 publicados), 16.801 registros; 1.340 ejercicios publicados (todos con opciones), 37 plantillas de feedback, 12 rutinas, 33 lecciones (media 58 palabras, máximo 87). El motor valida 15.963 ejercicios: 0 errores. **0 graves, 5 medios** (los 5 son ejemplos repetidos, ver §3).
- **`audit-ux`:** 488 pantallas (claro/oscuro × con/sin movimiento reducido, 390×844): **0 hallazgos**.
- **`check-pwa`:** ≈ 260 comprobaciones (262 en mi corrida, 257 en la del `qa-auditor`: el total varía porque algunas sólo ocurren si la serie trae un fallo) en `/` y en `/deutschraum-gym-v2/`: **0 fallos**, «PWA OK».
- **`npm test`:** 575 pruebas (572 antes de T11 + 3 del auditor).

## 3. Hallazgos por gravedad
**Graves:** ninguno en el contenido ni en la interfaz.

**Medios**
1. *(Corregido)* «en autobús» en la lección y la rutina de Preposiciones: en español de Chile es «bus». Se cambió también en el generador (`tools/gen-piezas.js`), que reproduce exactamente el contenido (una prueba lo vigila).
2. *(Pendiente)* **Ejemplos alemanes repetidos entre lecciones (5):** «Ich gehe ins Kino.» (piezas + hablar), «Das Buch liegt auf dem Tisch.» (moldes dónde + artículos), «Gestern habe ich einen Kaffee gekauft.» (pasado + hablar), «Ich habe gekauft.» (pasado + conjugar), «besucht» (moldes de pasado + participio). Cambiarlos pide revisar el alemán y la traducción, así que no es un arreglo pequeño.
3. *(Pendiente)* **Lecciones largas** (no pasan el tope de 90, pero superan 75 palabras): pasado 87, moldes dónde 86, verbos con Dativ 83, caso con preposiciones 79, artículos 79, adjetivos 76. En el celular se acercan a 3 pantallas de lectura.
4. *(Pendiente)* **Lecciones repetidas entre sí** (anotado en T10): «¿Wem? / ¿Wen?» se explica en 3 lecciones y el Perfekt básico en 3. No se midió de nuevo; el auditor sólo detecta frases idénticas (punto 2).

**Pendientes de contenido que el auditor no puede ver (de T10, sin cambios)**
- **Frases de Preposiciones con más de una opción posible** (p. ej. «vor/hinter dem Haus»): el revisor estimó ~57 % en una muestra de 60; la pista y la traducción desambiguan parte. **Esta auditoría no lo mide**: exige juicio de alemán. Hace falta una limpieza de distractores de lugar y tiempo, ojalá con una persona nativa.
- **Práctica propia** para negación, posesivos, pronombres objeto y wer/wen/wem (GA-16, 19, 21, 22, 24): hoy sólo hay lección en la Consulta.
- **Contracciones** im / ins / zum / zur / am / ans / beim / vom: aparecen dentro de Piezas (34 de 214 piezas) pero no como práctica propia.
- «colega» se repite en Orden y «mamá» se escribe de dos formas (de T10; no se re-midió).

## 4. Correcciones hechas en esta tarea
- «autobús» → «bus» (contenido y generador).
- Mi propio auditor tuvo 4 falsos positivos al estrenarse y se arreglaron **en la herramienta**, no en el contenido: «tío» (en Chile es válido), «Klett» dentro de «klettert», las frases subordinadas (no llevan variantes de inicio) y la posición de la respuesta (el motor mezcla las opciones al mostrarlas, así que no es un defecto).
- Ningún umbral se relajó. Los umbrales nuevos son de las propias herramientas nuevas (p. ej. «≥ 40 archivos de contenido publicados en el precache»; sin ese suelo la comprobación pasaría aunque el sitio quedara vacío).

## 5. Qué NO se pudo auditar
- **El Pixel real**: pulgar y una mano, tamaño real de letra, TalkBack, instalación y arranque sin red en el teléfono. Todo lo de arriba es Chromium de escritorio emulando 390×844.
- **El alemán y el español por una persona nativa.** Las reglas del auditor detectan defectos mecánicos (formato, traducción presente, etiquetas, léxico de España), no si una frase suena natural ni si «una sola respuesta» es de verdad la única posible en alemán (el auditor sólo comprueba que el dato declare una).
- **Que las comprobaciones nuevas de «color no es la única señal» detecten un fallo real:** pasan hoy, pero no las probé inyectando un defecto en la interfaz (el auditor de contenido sí se probó así). Anotado como pendiente.
- Rendimiento en un teléfono lento; lectura con lector de pantalla.
