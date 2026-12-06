# PLAN · Deutschraum Gym v2
Marca `[x]` al cerrar. Cada tarea: una rama, un PR, pruebas en verde, `docs/ESTADO.md` actualizado. Modelo: Sonnet medium. 🧪 = Jorge prueba en el Pixel antes de seguir.

## Fase 0 · Base
- [x] **T0 · Esqueleto PWA + CI + publicación.** `package.json` (`"type":"module"`, script `test`), `index.html`, `manifest.webmanifest`, iconos (copiar de la v1), `sw.js` con precache generado por `tools/build-sw.js` (versión por hash), capa `src/storage/` sobre IndexedDB con exportar/importar y checksum, `ci.yml` (pruebas) y `pages.yml` (despliegue a GitHub Pages desde Actions).
  *Hecho cuando:* pruebas del storage pasan (con `fake-indexeddb` como única dependencia de desarrollo); la URL de Pages muestra una pantalla «Hola» instalable y que abre sin red (comprobado con `tools/check-pwa.js` portado de la v1); Jorge sabe la URL.
- [x] **T1 · Migración + esquemas.** `tools/migrar-v1.js` según `docs/MIGRACION.md`; motor portado a `src/engine/` (módulos ES) con **todas** sus pruebas; contenido en `content/<tema>/`; validadores de los esquemas de `DISENO.md` §4 con pruebas; informe `docs/MIGRACION-INFORME.md`.
  *Hecho cuando:* `npm test` en verde, 0 errores de validación sobre todo el contenido, NFC, y el informe lista qué se copió y qué se descartó.

## Fase 1 · Piloto A: preposiciones (el mayor dolor de Jorge)
- [x] **T2 · Piezas de preposiciones.** Contenido `content/preposiciones/`: listas cerradas (Dativ, Akkusativ, 9 de dos vías con pares wo/wohin, contracciones zum/zur/im/am/ins/ans/beim/vom), ≥ 200 piezas (`mit dem Bus`…), generadas con script desde datos de la v1 + originales. Modo **Piezas** (elegir la pieza para un hueco), plantillas de feedback que diagnostican (DISENO P6), minilección ≤ 30 s la primera vez, rutina de decisión visible al fallar. Revisión con `revisor-contenido`.
  *Hecho cuando:* se puede practicar de principio a fin en móvil (390×844, claro/oscuro, auditoría de UX sin hallazgos), con feedback correcto en una muestra revisada, y pruebas e2e en jsdom.
- [x] **T3 · Latencia + Sprint.** Extender el motor para guardar el **tiempo de respuesta** (prueba que falla primero); modo **Sprint** (20 elecciones cronometradas, tiempo medio, racha); «dominado» = acierto y rapidez en ≥ 3 días; panel «Mi progreso» mínimo con tiempo medio por tema.
  *Hecho cuando:* pruebas del motor y de la UI en verde; el tiempo medio se ve en el progreso. 🧪 **Jorge prueba 1–2 semanas** y responde: ¿le sale más solo?, ¿qué sobra?, ¿qué falta?

- [x] **T3b · Diseño visual y «delights».** Jorge es una persona muy visual: la app debe ser atractiva, no sólo correcta. Rescatar de la v1 (`ui/style.css`, `ui/dgui-*.js`, sólo para leer): **colores de género** (der ■ azul, die ● roja, das ▲ verde, plural violeta; color + forma + palabra), **colores de caso** (Nom/Akk/Dat/Gen) aplicados a las piezas y al feedback, colores por tema, chips/insignias, celebración breve al cerrar una serie, micro-animaciones que respeten `prefers-reduced-motion`, e identidad visual propia (tipografía, tarjetas, iconos). Un sistema de «tokens» CSS único (claro/oscuro, contraste ≥ 4,5:1) que reutilicen T4–T9. Jorge aporta referencias de lo que le gusta (capturas).
  *Hecho cuando:* auditoría de UX sin hallazgos, el color nunca es la única señal (también forma/texto), y Jorge dice que le gusta cómo se ve. 🧪 **Jorge prueba.**

## Fase 1b · Ajustes tras la primera revisión
- [x] **T4b · «Mi progreso» incluye Orden** (Clasificar y Mover inicio), con prueba. Orden de la carpeta heredada documentado en `content/LEEME.md`.
- [x] **T5a · Verbos con Dativ como lista cerrada** (DISENO P3): ~15 verbos (helfen, danken, gefallen, gehören, antworten, gratulieren, passen, schmecken, fehlen…; fuente: competencia GA-23 y teoría A2-13-02), pregunta «¿Wem?», «el resto lleva Akkusativ por defecto». Requiere extender el esquema `chunk` (hoy la pieza empieza por la preposición) con prueba que falle primero.
- [x] **T5b · Sprint de Orden** (20 elecciones cronometradas, igual que el de Piezas) y comparación de tiempos.
- [x] **T5c · Calibrar «rápido»** (4 s / 8 s) con los tiempos reales de Jorge tras el piloto.

## Fase 2 · Orden de la oración
- [x] **T4 · Orden: Clasificar y Mover inicio.** Contenido `content/orden/` (≥ 150 frases originales con tipo principal/subordinada y 3–5 inicios válidos); modo **Clasificar** (¿verbo 2.º o al final?, con la palabra clave resaltada) y **Mover inicio** (verbo resaltado); minilección; feedback diagnóstico.
- [x] **T5 · Moldes.** Modo **Moldes** genérico (marco fijo + huecos, series de 8–12 y luego intercalado) usado para preposiciones (wo/wohin) y conectores (weil/denn/deshalb). 🧪 **Jorge prueba.**

## Fase F · Fusión de fuentes y relato (se entrelaza con las demás; lo decide Jorge tras ver `docs/PILOTO-VOZ.md`)
- [x] **F0 · Mapa de fuentes.** `tools/mapa-fuentes.js` → `fuentes/mapa/` (45 capítulos, 105 temas de teoría, 85 competencias, 1.904 voces) + pruebas; `docs/VOZ-Y-RELATO.md` y `docs/PILOTO-VOZ.md`.
- [ ] **F1 · Aprobar voz e historia.** Jorge responde las preguntas de `PILOTO-VOZ.md` (¿suena a un solo texto?, ¿personajes sí o no?, tono). La síntesis de las fuentes es lo importante; historia y reparto son opcionales. Sin esto no se reescribe nada en masa.
- [ ] **F2 (dentro de T10) · Preposiciones y Orden en la nueva voz.** Reescribir lecciones, feedback y frases de ejercicios de `content/preposiciones/` y `content/orden/` con la voz única y las voces del capítulo correspondiente (escena y personajes sólo si salen naturales); `revisor-contenido` con el punto 6.
- [ ] **F3 (dentro de T10) · Competencias del mapa a ejercicios.** Para cada competencia (empezando por GA-12/13, GA-15–24, GA-26–30, GA-44–46): lección + práctica + feedback desde su `patron`/`evidencia` y las voces de su capítulo. Un subagente por bloque temático independiente.
- [ ] **F4 (dentro de T10) · Consulta única.** Una sola consulta de teoría en la misma voz que reemplace `content/lecciones-v1` (que queda sólo como material).

## Fase 3 · Género, pasado y voz
- [x] **T6 · Género y mazo personal.** Sustantivos con artículo en color y forma; **mazo personal** (lo que fallas + frase/imagen que Jorge escribe); terminaciones fiables (-ung, -heit, -chen…).
- [x] **T7 · Perfekt para hablar.** Regla práctica: Perfekt al hablar; `war/hatte/konnte` en Präteritum; sin gerundio (`ich arbeite gerade`). Piezas y moldes de pasado; minilecciones.
- [x] **T8 · Hablar.** Oír el modelo (TTS), decirlo, autoevaluarse; usable con moldes y piezas. *(Hecho: botón «Hablar» en Piezas, Moldes y Pasado; ver `docs/ESTADO.md`. Fuera de T8: grabar y comparar la voz, escribir de memoria.)*
- [x] **T8b · Casos: Dativ vs Akkusativ.** Tarjeta única «Caso» con secciones propias, para automatizar las listas cerradas. (1) **Verbos: Dativ vs Akkusativ**: amplía «Verbos con Dativ» mezclando los ~15 de Dativ con verbos muy frecuentes de Akkusativ (kaufen, sehen, besuchen, brauchen…); rutina «¿Wem? → Dativ; ¿Wen/Was? → Akkusativ». (2) **Preposiciones con Dativ** (aus, bei, mit, nach, seit, von, zu…) y (3) **con Akkusativ** (durch, für, gegen, ohne, um…): piezas de `content/preposiciones/` filtradas por caso, series de una sola lista y luego mezcladas. (4) **Las de dos vías** (in, an, auf…): «¿hay movimiento o no?», ampliando lo de Moldes «dónde y adónde». Reutiliza motor, Sprint, mazo y «Mi progreso»; si hace falta contenido o esquema nuevo, prueba que falle primero. *Decisión de Jorge: sí, antes de T9 (T9 parte con los casos ya automatizados).*
- [x] **T8c · Inicio ordenado.** La pantalla de inicio hoy marea (una tarjeta por tema, con 3–6 botones cada una). Rediseño: un **«Siguiente recomendado»** arriba (un solo toque para la sesión de 2–5 min del tren), temas agrupados y plegados (Preposiciones y casos · Orden · Moldes · Género · Pasado · Hablar), y abajo Mazo, Sprint y Progreso. Se hace **después de T8 y T8b** para saber todas las entradas (incluida Hablar) y no rehacerlo dos veces. Verificar a 390×844 con una mano: lo importante a un toque, nada imprescindible fuera del alcance del pulgar, sin perder ninguna función. 🧪 Jorge prueba en el Pixel. *Decisión de Jorge: confía en el criterio de Claude sobre cuándo; se propone aquí, antes de T9; si el uso diario lo pide antes, se adelanta.*

## Fase 4 · Caso, explicaciones y cierre
- [x] **T9 · Caso y adjetivos con rutina de decisión** (reutiliza `deklination` de la v1; tabla que se retira; feedback diagnóstico). *(Hecho: tarjeta «Caso y adjetivos» en el grupo «Preposiciones y casos»; 92 frases de artículo (der/den/dem…) y 72 de adjetivo (-e/-en/-er/-es/-em), con rutina de 3 preguntas, feedback por tipo de error, series por bloques, Sprint de 20, mazo y «Mi progreso»; ver `docs/ESTADO.md`. Fuera de T9: dativ-plural, n-deklination, Genitiv, relativpronomen, Steigerung y declinación completa de sustantivos.)*
- [ ] **T10 · Lecciones y consulta.** Reescribir las lecciones restantes con la plantilla de `DISENO.md` §P7 (usar subagentes por tema si son independientes) y una consulta clara.
  - *Aclaración de Jorge (6-dic):* «voz» NO es audio: es que el contenido se lea como **un solo texto fusionado**, sin bloques heterogéneos de fuentes distintas (ver `VOZ-Y-RELATO.md`). T10 absorbe F2, F3 y F4 (Preposiciones y Orden fusionados, competencias del mapa a ejercicios, consulta única fusionada) y reescribe las lecciones con esa fusión; F1 queda resuelta con esta aclaración.
  - **Pendiente de Jorge: la pantalla de inicio sigue viéndose caótica y sobrecomplejizada** (demasiados bloques y entradas). T10 la simplifica sin perder funciones; es requisito, no opcional.
- [ ] **T11 · Auditoría v2.** Portar y ejecutar `audit-contenido`, `audit-ux`, `check-pwa`; informe `docs/AUDITORIA.md`.
  - Además de lo técnico, T11 revisa la app entera contra los principios de `DISENO.md` (P1–P7), con un recorrido de usuario a 390×844 (primer uso, sesión de 3 min, volver al día siguiente, consultar), y señala si algo se ve básico, enredado o con «bloques de fuentes distintas». Los hallazgos se arreglan dentro de T11.
  - **T11 es la última tarea.** Jorge decidió no abrir T12/T13: lo que sobre se arregla en T10/T11 o se anota en `ESTADO.md` como pendiente.

## Reglas de ejecución
- Una tarea por sesión salvo que Jorge diga otra cosa. Al terminar: PR + resumen de 5 líneas + qué probó y qué no.
- Si una tarea crece, divídela y avisa; no mezcles tareas.
