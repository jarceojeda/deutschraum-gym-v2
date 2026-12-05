# ESTADO · Deutschraum Gym v2
**Siguiente tarea: T2 (piezas de preposiciones).** T0 y T1 hechas.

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

## Pendiente de Jorge
- Fusionar el PR de T1 (no cambia nada visible en la app: sigue mostrando «Hallo!»).
- Decidir si `wortschatz.json` (palabras de una hoja de terceros + vocabulario de tus clases) puede vivir en el repo público tal cual, o prefieres quitarlo.
- Siguiente: pedir T2 en una sesión nueva.
