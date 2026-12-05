# ESTADO · Deutschraum Gym v2
**Siguiente tarea: T3 (latencia + Sprint; 🧪 Jorge prueba 1–2 semanas); luego T3b (diseño visual y «delights»).** T0, T1 y T2 hechas.

Decisiones: PWA estática en GitHub Pages (repo público); sin Cloudflare/Netlify por ahora; sin APK; progreso en IndexedDB; datos por tema bajo demanda; piloto = preposiciones (T2–T3), luego orden de la oración (T4–T5).

## T0 · Esqueleto PWA + CI + publicación — HECHA y verificada en el Pixel
**Qué hay:**
- `index.html` + `src/app.js` + `src/estilo.css`: pantalla «Hallo!» (claro/oscuro, botón ≥ 48 px, movimiento reducido). Registra el service worker, guarda un contador de visitas en IndexedDB y muestra el botón «Instalar».
- `manifest.webmanifest` e `icons/` (copiados de la v1).
- `tools/build-sw.js` (+ `sw.template.js`): genera `sw.js` con la lista de archivos y una versión `dg2-<hash>` del contenido; la caché vieja se borra al actualizar. `tools/build-site.js` arma `_site/` (lo que se publica) con `npm run build`.
- `src/storage/`: IndexedDB (`db.js`: get/set/delete/keys/todo/clear/reemplazar) y copia de seguridad (`backup.js`: exportar/importar JSON con SHA-256; una copia dañada se rechaza sin tocar nada).
- `.github/workflows/ci.yml` (pruebas + build + comprobación PWA en Chromium) y `pages.yml` (despliegue a Pages al fusionar en `main`).
- `tools/check-pwa.js`: portado de la v1 (ahora ES module y para la v2).

**Verificado automáticamente:** `npm test` 15/15 (storage con `fake-indexeddb`, hash/precache del SW, manifest, NFC, que el sitio contenga todo lo necesario); `node tools/check-pwa.js` en Chromium: service worker activo, una caché versionada, instalable según Chromium (sin errores), recarga SIN RED muestra «Hallo!» y el contador de IndexedDB persiste; probado en la raíz y en la subruta `/deutschraum-gym-v2/` (como Pages).
**Verificado por Jorge en el Pixel (2026-12-05):** la URL de Pages muestra «Hallo!» en modo oscuro, guarda el progreso, se instaló como app y abre sin red (modo avión). `pages.yml` desplegó con éxito (tras activar Pages; el primer intento falló por eso).
**NO verificado:** contraste medido con herramienta (los colores se eligieron altos, sin medirlos); sin contenido nuevo, así que no hubo revisión de `revisor-contenido`.

## T1 · Migración + esquemas — HECHA (PR abierto, falta que Jorge lo fusione)
**Qué hay:**
- `src/engine/` — el motor de la v1 portado a **módulos ES** (rng, text, sampler, items, evaluator, srs, ramp, progress, scheduler, engine; `index.js` los reúne). Misma lógica, sin `globalThis.DG`; sin APIs de Node ni `localStorage`.
- `src/storage/motor.js` — adaptador entre el motor (guarda de forma síncrona) e IndexedDB: carga a memoria al crear, escribe en orden en segundo plano y, si una escritura falla, el siguiente guardado lanza el error para que el motor lo devuelva como `saveError`.
- `content/` — 15 archivos de ejercicios (13.575 ítems) repartidos por tema + 5 de consulta de la v1 + `index.json` (manifiesto con `nucleo`). `tools/migrar-v1.js` lo regenera (`npm run migrar`, necesita la v1 junto al repo o `--v1 ruta`); el informe `docs/MIGRACION-INFORME.md` lo escribe el mismo script. `tools/cargar-contenido.js` lo lee desde Node.
- `src/contenido/esquemas.js` — validadores de `chunk`, `frame`, `orden`, `decision`, `leccion`, `feedback` + `renderFeedback` + `validarArchivo`. Reglas concretas en `docs/ESQUEMAS.md`.
- `sim/` — simulaciones y umbrales de la v1 portados **sin tocar ningún umbral**. `docs/v1/RESUMEN.md` — lo aprendido en la v1.
- Correcciones al migrar (AUDITORIA v1 §1): A1 `bewerben` → `sich bewerben` (14 ítems); A3 `brechen` acepta haben y sein (como `treten`); A4 doble espacio y «!.» (14 ítems). A2 `hängen` ya venía separado en dos sentidos en la v1 (se comprueba con prueba). Además se quitó el número de clase del campo `source` (repo público).
- `ci.yml`: paso «Validar contenido» antes de `npm test`. Scripts nuevos: `validar`, `test:rapido`, `migrar`, `sim`.

**Verificado automáticamente (`npm test`, 219 pruebas en verde):**
- **Motor:** las 11 suites del motor de la v1 portadas completas (engine 24, evaluator 27, items 8, p6 8, progress 9, ramp 9, sampler 6, scheduler 16, set-level 6, srs 8, text 7 = mismas pruebas que en la v1) + las 9 simulaciones con los umbrales originales.
- **Datos de la v1:** las pruebas `data-*` (beyond, gramática, prompts, pronunciación, relativ, satzbau-b1, steigerung, tekamolo, trampas, wortschatz-satzbau) pasan sobre `content/`.
- **Contenido:** 0 errores de validación del motor sobre los 13.575 ítems juntos, ids únicos, NFC en todos los archivos, sin datos personales ni rastro de clases, correcciones A1–A4 presentes, `index.json` coherente con el disco.
- **Esquemas:** una prueba por cada regla de rechazo y por los casos válidos de los 6 esquemas; un archivo mal formado nunca pasa.
- **Migración:** `migrar-v1.js` es reproducible (las pruebas la ejecutan en un directorio temporal y comparan byte a byte con `content/` si la v1 está al lado; en CI de la v2 se omite).
- **Storage:** un motor real guarda y recupera su progreso por IndexedDB (`fake-indexeddb`); el fallo de escritura llega como error en el siguiente guardado.
- Las pruebas de T0 (storage, sitio, SW) siguen en verde. **Este cambio no toca el motor: sólo lo porta**, así que no hubo «prueba que falle primero» del motor; sí la hubo para esquemas, contenido y adaptador.

**NO verificado / límites:**
- **El motor portado no se ejecutó en un navegador ni en el Pixel**: sólo en Node. Se comprobó que `src/` no usa APIs de Node (prueba), pero nada lo carga todavía desde la app.
- **No se portó nada de la interfaz de la v1** (ni sus pruebas `ui-*`, `e2e-jsdom`, `pwa`). Se descartaron 2 pruebas de datos acopladas a la UI v1 (`voz`: `spokenText` y `tabla s11-6`: `locate`); hay que rehacerlas cuando existan esos modos.
- **El contenido migrado no se revisó de nuevo**: es el de la v1 (revisado allí por un modelo, no por una persona nativa). Sólo se re-revisó lo cambiado (ver abajo). `wortschatz` y `satzbau` siguen siendo la «primera versión generada» de la v1 (mezclan una hoja de terceros con vocabulario de clase; sólo palabras sueltas); los definitivos del pipeline los sustituirían.
- **No se copiaron** los generadores `tools/gen-*.js` (escriben en la estructura `data/` de la v1 y varios leen las fuentes excluidas); se copiarán/adaptarán en T2 si hacen falta. Tampoco `audit-*` (T11).
- `content/` **aún no se publica** en el sitio (nadie lo usa hasta T2); `src/` sí, así que el motor viaja en la caché del SW.
- La copia de seguridad del motor (`exportJSON`, con checksum propio) y la de `src/storage/backup.js` (SHA-256 de todo IndexedDB) son dos mecanismos distintos; el progreso del motor ya entra en la segunda (clave `motor:dg.progress`). Unificarlas es decisión de T3.
- Esquemas: son mi interpretación concreta de `DISENO.md` §4 (p. ej. `orden`: la frase subordinada es la cláusula, no la oración compuesta). T4 puede afinarlos **con prueba** si el contenido real lo pide.
- Pendientes del motor heredados de la revisión de la v1: ver `docs/v1/RESUMEN.md`.

**Revisión de contenido (`revisor-contenido`, un modelo, no una persona nativa):** aprobado con cambios; ya aplicados: pista de `brechen` ampliada con ejemplos y «valen las dos»; `CONJUNCIONES_SUB` sin interrogativos y con als/bis/seit/während sólo antes de un sujeto; nota y analogía de los ejemplos de esquema; regla de `orden` documentada (sólo declarativas). Sin hallazgos graves. Menores no aplicados: variante regional «ist gehangen» (hängen), posible doble punto en una plantilla de feedback con `{porque}`.

## T2 · Piezas de preposiciones — HECHA (PR abierto, falta que Jorge lo fusione y lo pruebe en el Pixel)
**Qué hay:**
- `content/preposiciones/` (tema nuevo, entradas `propio` en `content/index.json`): `piezas.json` (214 `chunk`), `ejercicios.json` (214 ítems `cloze` del motor, módulo `praepositionen`, skill `piezas`, 4 opciones, 1 válida; traen `meta` con el tipo de cada error), `feedback.json` (3 plantillas: otra preposición / artículo equivocado / wo-wohin), `decision.json` (rutina de 3 preguntas), `leccion.json` (≤ 30 s), `usos.json`. Lo genera `tools/gen-piezas.js` desde la tabla **original** `tools/piezas-datos.js` (`npm run gen-piezas`; reproducible, con prueba). **No se usaron datos de la v1** (traen etiquetas de clase; repo público).
- Cobertura: las 9 de Dativ, durch/für/gegen/ohne/um, `bis zum/zur…`, las 9 de dos vías con pares wo/wohin y las contracciones zum, zur, im, am, ins, ans, beim, vom. **`entlang` no está**: va detrás del sustantivo y el esquema `chunk` exige que la pieza empiece por la preposición.
- `src/piezas/diagnostico.js` (puro): elige el feedback según lo que tocaste. `src/ui/` (dom, contenido, piezas): inicio → lección (1.ª vez, reabrible) → series de 10 (fallo vuelve en la misma serie) → resumen. Motor aparte (clave `dg.piezas`) sobre IndexedDB vía `src/storage/motor.js`. Botón «atrás» del móvil vuelve al inicio.
- `tools/build-site.js` publica `content/preposiciones/` (`TEMAS_PUBLICOS`) y el SW lo precachea; el resto de `content/` (≈ 8 MB) aún no viaja. `jsdom` añadido como dependencia de desarrollo.
- `tools/migrar-v1.js` conserva las entradas `propio` del índice; su prueba de reproducibilidad sólo responde de lo migrado.
- `tools/navegador.js` (servidor + Playwright), `tools/check-pwa.js` actualizado, `tools/audit-ux.js` nuevo (también en `ci.yml`).

**Verificado automáticamente:** `npm test` 244/244 en verde (incluye las 9 simulaciones con los umbrales originales, sin tocar). Prueba de diagnóstico escrita antes y vista fallar. e2e en jsdom (8): lección, ejercicio, fallo con diagnóstico exacto, serie completa con reintento, guardado en IndexedDB, reabrir la app, botón atrás, fallo de escritura visible, `lang="de"`. En **Chromium real** (`check-pwa`, raíz y subruta): service worker, caché con el tema, instalable, el motor escribe en IndexedDB, recarga y práctica **sin red**. `audit-ux` a 390×844, claro y oscuro, con y sin movimiento reducido: 0 hallazgos en táctiles ≥ 48 px, contraste (≥ 4,5:1), letra ≥ 14 px, `lang`, desbordamiento, acción principal visible, sin animaciones con movimiento reducido (se comprobó que el auditor detecta defectos rompiendo el CSS a propósito). Algunas pasadas no ven un «acierto» (depende del azar): 23–24 pantallas.
**Revisión de contenido:** `revisor-contenido` (un modelo, no una persona nativa), 2 pasadas. 1.ª: «aprobado con cambios» (distractores también válidos, wo/wohin ambiguos, `vor` temporal mal tipificado, español, usos, rutina): corregido. 2.ª: «aprobado con cambios» sin graves; aplicado lo medio y varios menores.

**NO verificado / límites:**
- **Nada se probó en el Pixel** (toques, tamaño real, una mano, TalkBack, instalación): lo hace Jorge.
- Varios distractores son alemán gramatical que **sólo la traducción descarta** (p. ej. «nach meinem Umzug»); es inherente a mostrar la traducción. No hay revisión de una persona nativa.
- **Español de Chile** (pedido por Jorge tras probar T2): micro, auto, celular, computador, torta, jugo, lentes, carnet, frazada, municipalidad, pretérito simple («vinieron», «recibí»). Regla para el contenido nuevo: español de Chile.
- Pendientes menores de revisión no aplicados: algunas frases con artículo suenan «didácticas» (`ohne den Schlüssel`); niveles de `bis`/`gegenüber` (B1) discutibles.
- **Sin diseño visual ni «delights»**: la interfaz de T2 es funcional y sobria a propósito. De la v1 NO se portó nada visual (colores de género/caso, insignias, celebración). Está planificado en T3b; los colores de género de los sustantivos también en T6.
- Sin tiempos de respuesta, ni Sprint, ni «dominado» (T3); la copia de seguridad no incluye aún nada nuevo (el progreso ya entra por `motor:dg.piezas`).

## T3 · Latencia + Sprint — HECHA (PR abierto; 🧪 Jorge prueba 1–2 semanas)
**Qué hay:**
- **Motor (`src/engine/engine.js`)**: mide el tiempo de respuesta. El cronómetro arranca cuando se MUESTRA la pieza (`view()`), no cuando se contestó la anterior, así que leer el feedback no cuenta. Sólo el primer intento. Por ítem guarda `lt {n, avg}` (promedio móvil en ms) y `fd` (hasta 5 días locales distintos con acierto rápido). Parámetros en `CFG`: `fastMs` 4000 («rápido»), `latCapMs` 30000 (recorte), `masteryDays` 3. API nueva: `engine.dominado(id)`, `engine.latencia(ids)`, `session.skipTiming()`, `answer().ms`, `log[].ms` y la opción de sesión `retries:false`. Sin tiempo fiable (ítem nunca mostrado o pantalla oculta) no se inventa uno. El progreso antiguo sigue cargando (campos opcionales; no se subió la versión del progreso).
- **«Dominada»** = último intento correcto Y acierto a la primera en menos de 4 s en ≥ 3 días distintos. La interfaz lo dice con ese criterio a la vista y muestra «0 de 214» mientras no haya evidencia.
- **Sprint** (`src/ui/sprint.js`, `src/piezas/sprint.js`): pantalla «listo» (el cronómetro no corre mientras lees), 20 elecciones sin reintentos, tiempo y racha en vivo, resumen con tiempo medio, racha más larga, correctas en menos de 4 s, comparación con el Sprint anterior, mejor tiempo medio (sólo con ≥ 90 % de aciertos) y listas «para repasar» / «correctas pero lentas». Historial de los últimos 30 en IndexedDB (`sprint:historial`). Un Sprint abandonado no se guarda.
- **Mi progreso** (`src/ui/progreso.js`, `src/piezas/progreso.js`): piezas dominadas, tiempo medio por tema (todas / Dativ / Akkusativ), las 5 piezas que más cuestan, últimos 5 Sprints y copia de seguridad.
- **Copia de seguridad — decisión (con prueba `tests/backup-motor.test.js`)**: UN solo mecanismo, `src/storage/backup.js` (todo IndexedDB, SHA-256). El progreso del motor, la lección vista y el historial de Sprints entran solos. El `exportJSON` del motor queda como herramienta heredada que la interfaz no usa. Antes de exportar o importar se vacía la cola de escritura del motor; tras restaurar se recarga la app (el motor lee el progreso al abrirse). Una copia dañada se rechaza sin tocar nada. Botones «Guardar copia» / «Restaurar una copia» (con confirmación en la barra fija).
- `tools/audit-ux.js` recorre ahora Sprint (listo, pregunta, acierto, fallo, resumen), Mi progreso y la confirmación de restaurar; `tools/check-pwa.js` juega un Sprint completo sin red.

**Verificado automáticamente:** `npm test` 284/284 en verde, incluidas las 9 simulaciones con los umbrales originales (no se tocó `sim/`). Pruebas del motor escritas ANTES y vistas fallar (15 de 15), más una para `answer().ms`. e2e en jsdom (10): Sprint de 20 con tiempos y racha exactos, sin reintentos, comparación, abandono, pantalla oculta, progreso, «dominada» sólo con 3 días, copia/restauración entre «teléfonos», copia dañada, cancelar. `audit-ux`: 0 hallazgos en 50–52 pantallas (a veces no sale un acierto/fallo por azar) (390×844, claro/oscuro × con/sin movimiento reducido); encontró un defecto real (botón «Sí, restaurar» fuera de pantalla) y se corrigió. `check-pwa` (Chromium, raíz y subruta): Sprint completo SIN RED, historial en IndexedDB y tiempo en Mi progreso.
**Revisión de contenido:** `revisor-contenido` (un modelo, no una persona nativa) revisó los textos nuevos de interfaz en español de Chile (no hay alemán nuevo): «aprobado con cambios», sin graves. Aplicado: ejemplos alemanes de los temas con `lang="de"`, tono menos de reproche tras un tiempo lento o un fallo («Esta vez demoraste X más…», «Para repasar», «Las que más demoras»), definición de «dominada» sin frase meta, racha oculta mientras vale 0, «celular», «Dura pocos minutos». Quedó como estaba: «Piezas con Dativ/Akkusativ» (se mantienen los términos alemanes).

**NO verificado / límites:**
- **Nada probado en el Pixel** (toques, una mano, descarga y subida de la copia desde Drive, TalkBack, el cronómetro en el tren con la pantalla que se apaga).
- **4 s como «rápido» es una elección mía, no un dato:** parte de la base de que leer la frase y tocar una de 4 piezas ya automatizada toma 2–3 s. Podría ser muy exigente o muy fácil; el piloto lo dirá. Está en `CFG.fastMs`.
- La descarga/subida de archivos y `location.reload()` se probaron en jsdom con piezas inyectadas; en Chromium sólo se probó el Sprint, no la copia. En el Pixel puede comportarse distinto (dónde cae el archivo).
- El tiempo usa `Date.now()` (puede saltar si cambia la hora del sistema; el recorte a 30 s limita el daño). Si la pantalla se oculta se descarta el tiempo; un apagón de pantalla sin evento de visibilidad podría colar un tiempo largo (se recorta, pero cuenta como lento).
- Los «temas» del panel son sólo Dativ y Akkusativ (lo que hay hoy); con T4+ habrá más.
- Sin diseño visual ni «delights» (van en T3b).

## T3b · Diseño visual y «delights» — HECHA
**Qué hay:** sistema de tokens CSS único en `src/estilo.css` (claro/oscuro): paleta, color por tema (Piezas verde, Sprint naranja, Progreso violeta), sombras, tarjetas con franja. **Género** = color + forma + palabra (der ■ azul, die ● roja, das ▲ verde, plural ◆ violeta) y **caso** = contorno + letra + nombre (N/A/D/G), en `src/piezas/formato.js` (puro) y `src/ui/visual.js` (chips, íconos SVG, anillo, confeti). Tras responder se ve la pieza descompuesta: «mit + (D Dativ) → ■ der Bus (masculino)». Logo y marca en el inicio, barra de avance, tarjeta de frase, anillo de resultado, «pop» al acertar, confeti de formas (sin texto) sólo con serie ≥ 90 % **y** tiempo medio rápido. Todo movimiento sólo con `prefers-reduced-motion: no-preference`.
**Errores reales encontrados y corregidos al mirar capturas:** salía la palabra «null» en el panel de acierto (regresión de T3: `append` nativo con hijos nulos; también en «Mi progreso» vacío); el resumen quedaba scrolleado. Prueba nueva que falla con el defecto y pasa con el arreglo (`agregar` en `dom.js`).
**Verificado automáticamente:** `npm test` en verde; e2e (chips de género/caso en feedback, anillo accesible, confeti sólo en series firmes y sin texto, ningún «null» en pantalla); `audit-ux` 0 hallazgos en 52 pantallas (se subieron a 14 px las letras de los chips en vez de relajar el umbral); `check-pwa` OK; `tools/capturas.js` saca capturas del estado final y las **miré a ojo** (inicio, fallo, acierto, resumen, progreso; claro y oscuro).
**Revisión de contenido:** `revisor-contenido` (un modelo, no una persona nativa): aprobado con cambios, aplicados (mensajes más sobrios, «Buena serie…», `aria-valuetext`, aviso de guardado con qué hacer).
**NO verificado:** nada en el Pixel; la elección de colores es mía (Jorge aún no ha dicho si le gusta; no hay capturas de referencia suyas); «die» sirve para femenino y plural, los distinguen sólo la forma/color y el texto «(femenino)/(plural)».

## Pendiente de Jorge
- Fusionar el PR de T3b y esperar a que Pages despliegue (si «Publicar PWA» falla con «No artifacts named github-pages», es un problema de GitHub: reintentar o avisar).
- Mirar cómo se ve y decir qué le gusta o no (colores, formas, tarjetas). Pasar capturas de apps que le gusten si quiere ajustar.
- Siguiente: T4 (Orden de la oración).
