# ESTADO · Deutschraum Gym v2
**Siguiente tarea: T1 (migración + esquemas).**

Decisiones: PWA estática en GitHub Pages (repo público); sin Cloudflare/Netlify por ahora; sin APK; progreso en IndexedDB; datos por tema bajo demanda; piloto = preposiciones (T2–T3), luego orden de la oración (T4–T5).

## T0 · Esqueleto PWA + CI + publicación — HECHA (pendiente de fusionar el PR y activar Pages)
**Qué hay:**
- `index.html` + `src/app.js` + `src/estilo.css`: pantalla «Hallo!» (claro/oscuro, botón ≥ 48 px, movimiento reducido). Registra el service worker, guarda un contador de visitas en IndexedDB y muestra el botón «Instalar».
- `manifest.webmanifest` e `icons/` (copiados de la v1).
- `tools/build-sw.js` (+ `sw.template.js`): genera `sw.js` con la lista de archivos y una versión `dg2-<hash>` del contenido; la caché vieja se borra al actualizar. `tools/build-site.js` arma `_site/` (lo que se publica) con `npm run build`.
- `src/storage/`: IndexedDB (`db.js`: get/set/delete/keys/todo/clear/reemplazar) y copia de seguridad (`backup.js`: exportar/importar JSON con SHA-256; una copia dañada se rechaza sin tocar nada).
- `.github/workflows/ci.yml` (pruebas + build + comprobación PWA en Chromium) y `pages.yml` (despliegue a Pages al fusionar en `main`).
- `tools/check-pwa.js`: portado de la v1 (ahora ES module y para la v2).

**Verificado automáticamente:** `npm test` 15/15 (storage con `fake-indexeddb`, hash/precache del SW, manifest, NFC, que el sitio contenga todo lo necesario); `node tools/check-pwa.js` en Chromium: service worker activo, una caché versionada, instalable según Chromium (sin errores), recarga SIN RED muestra «Hallo!» y el contador de IndexedDB persiste; probado en la raíz y en la subruta `/deutschraum-gym-v2/` (como Pages).
**NO verificado:** nada en el Pixel; los workflows de GitHub (`ci.yml` job `pwa`, `pages.yml`) no se pudieron ejecutar aquí, sólo se validó su YAML; la URL real de Pages; el botón «Instalar» y la instalación en Android; contraste medido con herramienta (los colores se eligieron altos, sin medirlos); sin contenido nuevo, así que no hubo revisión de `revisor-contenido`.

## Pendiente de Jorge
1. Fusionar el PR de T0 en `main`.
2. En GitHub: Settings → Pages → Source: **GitHub Actions** (una sola vez). Luego el workflow «Publicar PWA» publica; la URL será `https://jarceojeda.github.io/deutschraum-gym-v2/`.
3. Abrirla en el Pixel, comprobar «Hallo!», instalarla y abrirla en modo avión.
