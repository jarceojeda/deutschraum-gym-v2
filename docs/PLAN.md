# PLAN · Deutschraum Gym v2
Marca `[x]` al cerrar. Cada tarea: una rama, un PR, pruebas en verde, `docs/ESTADO.md` actualizado. Modelo: Sonnet medium. 🧪 = Jorge prueba en el Pixel antes de seguir.

## Fase 0 · Base
- [ ] **T0 · Esqueleto PWA + CI + publicación.** `package.json` (`"type":"module"`, script `test`), `index.html`, `manifest.webmanifest`, iconos (copiar de la v1), `sw.js` con precache generado por `tools/build-sw.js` (versión por hash), capa `src/storage/` sobre IndexedDB con exportar/importar y checksum, `ci.yml` (pruebas) y `pages.yml` (despliegue a GitHub Pages desde Actions).
  *Hecho cuando:* pruebas del storage pasan (con `fake-indexeddb` como única dependencia de desarrollo); la URL de Pages muestra una pantalla «Hola» instalable y que abre sin red (comprobado con `tools/check-pwa.js` portado de la v1); Jorge sabe la URL.
- [ ] **T1 · Migración + esquemas.** `tools/migrar-v1.js` según `docs/MIGRACION.md`; motor portado a `src/engine/` (módulos ES) con **todas** sus pruebas; contenido en `content/<tema>/`; validadores de los esquemas de `DISENO.md` §4 con pruebas; informe `docs/MIGRACION-INFORME.md`.
  *Hecho cuando:* `npm test` en verde, 0 errores de validación sobre todo el contenido, NFC, y el informe lista qué se copió y qué se descartó.

## Fase 1 · Piloto A: preposiciones (el mayor dolor de Jorge)
- [ ] **T2 · Piezas de preposiciones.** Contenido `content/preposiciones/`: listas cerradas (Dativ, Akkusativ, 9 de dos vías con pares wo/wohin, contracciones zum/zur/im/am/ins/ans/beim/vom), ≥ 200 piezas (`mit dem Bus`…), generadas con script desde datos de la v1 + originales. Modo **Piezas** (elegir la pieza para un hueco), plantillas de feedback que diagnostican (DISENO P6), minilección ≤ 30 s la primera vez, rutina de decisión visible al fallar. Revisión con `revisor-contenido`.
  *Hecho cuando:* se puede practicar de principio a fin en móvil (390×844, claro/oscuro, auditoría de UX sin hallazgos), con feedback correcto en una muestra revisada, y pruebas e2e en jsdom.
- [ ] **T3 · Latencia + Sprint.** Extender el motor para guardar el **tiempo de respuesta** (prueba que falla primero); modo **Sprint** (20 elecciones cronometradas, tiempo medio, racha); «dominado» = acierto y rapidez en ≥ 3 días; panel «Mi progreso» mínimo con tiempo medio por tema.
  *Hecho cuando:* pruebas del motor y de la UI en verde; el tiempo medio se ve en el progreso. 🧪 **Jorge prueba 1–2 semanas** y responde: ¿le sale más solo?, ¿qué sobra?, ¿qué falta?

## Fase 2 · Orden de la oración
- [ ] **T4 · Orden: Clasificar y Mover inicio.** Contenido `content/orden/` (≥ 150 frases originales con tipo principal/subordinada y 3–5 inicios válidos); modo **Clasificar** (¿verbo 2.º o al final?, con la palabra clave resaltada) y **Mover inicio** (verbo resaltado); minilección; feedback diagnóstico.
- [ ] **T5 · Moldes.** Modo **Moldes** genérico (marco fijo + huecos, series de 8–12 y luego intercalado) usado para preposiciones (wo/wohin) y conectores (weil/denn/deshalb). 🧪 **Jorge prueba.**

## Fase 3 · Género, pasado y voz
- [ ] **T6 · Género y mazo personal.** Sustantivos con artículo en color y forma; **mazo personal** (lo que fallas + frase/imagen que Jorge escribe); terminaciones fiables (-ung, -heit, -chen…).
- [ ] **T7 · Perfekt para hablar.** Regla práctica: Perfekt al hablar; `war/hatte/konnte` en Präteritum; sin gerundio (`ich arbeite gerade`). Piezas y moldes de pasado; minilecciones.
- [ ] **T8 · Hablar.** Oír el modelo (TTS), decirlo, autoevaluarse; usable con moldes y piezas.

## Fase 4 · Caso, explicaciones y cierre
- [ ] **T9 · Caso y adjetivos con rutina de decisión** (reutiliza `deklination` de la v1; tabla que se retira; feedback diagnóstico).
- [ ] **T10 · Lecciones y consulta.** Reescribir las lecciones restantes con la plantilla de `DISENO.md` §P7 (usar subagentes por tema si son independientes) y una consulta clara.
- [ ] **T11 · Auditoría v2.** Portar y ejecutar `audit-contenido`, `audit-ux`, `check-pwa`; informe `docs/AUDITORIA.md`.

## Reglas de ejecución
- Una tarea por sesión salvo que Jorge diga otra cosa. Al terminar: PR + resumen de 5 líneas + qué probó y qué no.
- Si una tarea crece, divídela y avisa; no mezcles tareas.
