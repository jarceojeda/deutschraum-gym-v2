# CLAUDE.md · Deutschraum Gym v2

App de práctica de alemán (A1→B1) para **Jorge** (hispanohablante; responde SIEMPRE en español, claro y sin jerga). Uso principal: **Pixel 10 Pro en el tren** (una mano, toques, sesiones de 2–5 min); secundario: casa (teclado y voz, sesiones largas). Jorge **no tiene computador propio**: todo se hace desde GitHub y Claude Code en la nube. Tú no puedes probar en el Pixel: di siempre qué quedó verificado sólo por pruebas automáticas.

## Lee antes de actuar (en este orden)
1. `docs/DISENO.md` — principios pedagógicos y de producto. **Es la fuente de verdad.**
2. `docs/PLAN.md` — tareas en orden, con «Hecho cuando». Trabaja **sólo la tarea que te pidan** (por defecto, la primera sin marcar).
3. `docs/MIGRACION.md` — qué se rescata de la app anterior y cómo.
4. `docs/VOZ-Y-RELATO.md` — **una sola voz y la SÍNTESIS de las 4 fuentes**: se funden en un texto coherente, nunca como bloques aparte ni con etiquetas de origen. La historia «Un año en Leipzig» y su reparto son **opcionales y discretos** (sólo si salen naturales en un ejemplo; sin línea de escena obligatoria).

## Producto en una frase
Una PWA que entrena **automatización** (acertar rápido y sin pensar): piezas (preposición+artículo+sustantivo), moldes (marco fijo, hueco variable), orden de la oración, velocidad y voz. Los ejercicios sueltos ya estaban bien en la v1; lo nuevo es el **método** y las **explicaciones**.

## Reglas técnicas
- **Interfaz = la de la v1** (Modo Tren): `src/ui/dgui-*.js` son IIFE que cuelgan de `globalThis.DGUI` y se cargan como imports de efecto desde `src/app.js`; `src/arranque.js` monta motor + contenido + UI (también lo usan las pruebas de pantalla, `tests/ui-arnes.js`). No volver a una UI propia por pantallas: el contenido nuevo entra como ítems del motor.
- HTML/CSS/JS **vanilla con módulos ES**, sin frameworks y sin paso de build al principio. Datos en **archivos JSON por tema**, cargados bajo demanda; el service worker los precachea (sin límite de tamaño del HTML único de la v1).
- Progreso en **IndexedDB** (con copia de seguridad exportable/importable). Nunca `localStorage` para progreso.
- Texto alemán en **NFC** (nunca NFD). Una diéresis perdida es un error.
- Toda funcionalidad lleva **prueba** (`node:test`; jsdom sólo para pruebas). `npm test` en verde antes de cada commit.
- Accesibilidad: objetivos táctiles ≥ 48 px, contraste ≥ 4,5:1 (claro y oscuro), `lang="de"` en el texto alemán, `prefers-reduced-motion` respetado, sin `:hover` imprescindible.
- Un cambio de **motor** (`src/engine/`) necesita primero una prueba que falle y luego pase.
- No relajar umbrales de pruebas para que pasen: si un diseño los rompe, para y explica.

## Fuentes (`fuentes/`, sólo lectura)
- `Deutschraum_Gramatica_Das_Leben…` (teoría por unidad), `Deutschraum_Grammatik_Training…` (85 competencias: patrón, evidencia, prerrequisitos, umbrales), `Deutschraum_Vocabulario_Das_Leben…` (1.904 voces por capítulo) y `Clases_de_aleman_anon.md` (apuntes de clase: sólo consulta; **no copiar frases ni ejercicios**).
- `fuentes/mapa/` (generado con `npm run mapa`) los une por capítulo: `capitulos`, `teoria`, `competencias`, `vocabulario`. Úsalo para elegir qué enseñar, con qué palabras y en qué orden. `fuentes/` NO se publica en el sitio.
- El español de las fuentes es de España en parte: pasa todo a **español de Chile** (ver `VOZ-Y-RELATO.md` §2).

## Contenido y pedagogía
- Explicaciones en español llano, ≤ 3 líneas, con ejemplo alemán **y su traducción**. Nada de jerga heredada («MEMORY», «Satzklammer», «trigger»…).
- Los ejercicios y explicaciones son **originales**; no copies tarjetas ni ejercicios de clases o libros.
- Todo contenido nuevo lo revisa el subagente `revisor-contenido` antes de darse por bueno. Dilo en el informe.
- Sé honesto: la revisión de alemán/español la hace un modelo, no una persona nativa.

## Flujo de trabajo y costo
- Modelo por defecto: **Sonnet, esfuerzo medium**. Nunca xhigh/max. No uses el modelo grande salvo que Jorge lo pida.
- Una rama por tarea del PLAN; commits pequeños y claros; al cerrar la tarea **abre un PR hacia `main`** (Jorge lo fusiona; tú no puedes).
- Al terminar una tarea: marca la casilla en `docs/PLAN.md`, actualiza `docs/ESTADO.md` (qué quedó hecho, qué se verificó y cómo, qué NO) y escribe «tarea lista, cierra aquí».
- No vuelques JSON grandes en el contexto: usa scripts o lecturas parciales. Pide diffs, no reescribas archivos enteros.
- Subagentes: sólo `revisor-contenido` (siempre que haya contenido nuevo), `qa-auditor` (al cerrar un hito) y, para escribir contenido de varios temas independientes, uno por tema. Para construir en secuencia NO uses enjambres: es más caro y no más rápido.
- GitHub Actions corre pruebas y auditorías sin gastar tokens: mantén `ci.yml` al día.
- En los **hitos de prueba** (marcados «🧪 Jorge prueba» en el PLAN) detente y pide a Jorge que lo use en el Pixel antes de seguir.
