# Informe de migración v1 → v2

Generado por `node tools/migrar-v1.js` (no editar a mano: se vuelve a generar).

## Resumen
- **15 archivos de ejercicios** → 13.575 ítems en `content/<tema>/`; 5 archivos de consulta de la v1.
- Todo el texto pasó a **NFC**. Datos personales detectados y descartados: **0**.
- El `source` de los ítems de clase se reemplazó por una etiqueta genérica (`v1:clases`): el repo es público.

## Ejercicios copiados
| Archivo v2 | Origen v1 | Ítems | En el mazo por defecto |
|---|---|---:|---|
| `content/verben/verben.json` | `data/verben.json` | 3662 | sí (núcleo) |
| `content/verben/gramatica-b1.json` | `data/gramatica.json` | 1767 | no (todavía sin modo de práctica en v2) |
| `content/artikel/artikel.json` | `data/artikel.json` | 1329 | sí (núcleo) |
| `content/deklination/deklination.json` | `data/deklination.json` | 436 | sí (núcleo) |
| `content/deklination/relativpronomen.json` | `data/relativ.json` | 102 | no (todavía sin modo de práctica en v2) |
| `content/deklination/steigerung.json` | `data/steigerung.json` | 90 | no (todavía sin modo de práctica en v2) |
| `content/praepositionen/praepositionen.json` | `data/praepositionen.json` | 299 | sí (núcleo) |
| `content/konnektoren/konnektoren.json` | `data/konnektoren.json` | 281 | sí (núcleo) |
| `content/satzbau/satzbau.json` | `data/satzbau.json` | 421 | no (todavía sin modo de práctica en v2) |
| `content/satzbau/satzbau-b1.json` | `data/satzbau-b1.json` | 158 | no (todavía sin modo de práctica en v2) |
| `content/satzbau/tekamolo.json` | `data/tekamolo.json` | 96 | no (todavía sin modo de práctica en v2) |
| `content/satzbau/trampas.json` | `data/trampas.json` | 53 | no (todavía sin modo de práctica en v2) |
| `content/wortschatz/wortschatz.json` | `data/wortschatz.json` | 4150 | no (todavía sin modo de práctica en v2) |
| `content/wortschatz/mas-alla-b1.json` | `data/wortschatz-beyond.json` | 693 | no (opcional «Más allá del B1») |
| `content/wortschatz/pronunciacion.json` | `data/pronunciacion.json` | 38 | no (todavía sin modo de práctica en v2) |

## Material de consulta copiado
| Archivo v2 | Origen v1 | Entradas |
|---|---|---:|
| `content/conceptos/conceptos.json` | `data/concepts.json` | 266 |
| `content/lecciones-v1/reglas.json` | `ui/reglas.json` | 245 |
| `content/sufijos/sufijos.json` | `ui/sufijos.json` | 26 |
| `content/tablas/tablas.json` | `ui/tablas.json` | 6 |
| `content/verbos-es/verbos-es.json` | `ui/verbos-es.json` | 264 |

`content/lecciones-v1/reglas.json` es **material de consulta, no de estilo**: las explicaciones nuevas se reescriben según DISENO §P7 (T10).

## Correcciones aplicadas (AUDITORIA v1 §1)
- A1 bewerben → sich bewerben — 14 ítems
- A2 hängen: ya separado en dos sentidos (sin cambios)
- A3 brechen: acepta haben y sein
- A3 treten: ya aceptaba haben y sein (sin cambios)
- A4 espacio doble en enunciados — 12 ítems
- A4 «!.» en pistas — 2 ítems
- Pistas nivel 1 de Trampa — 53 ítems
- Pistas paso 3: enunciado -vorn unificado — 14 ítems
- Pistas paso 3: enunciado sin la regla — 93 ítems
- Pistas paso 3: nachdem sin ambigüedad — 12 ítems
- Pistas paso 3: sin «inversión» — 9 ítems
- Pistas paso 4: adjektivendung en español — 244 ítems
- Pistas paso 4: el enunciado ya no dice el caso
- Pistas paso 4: explicación concreta (kasus) — 138 ítems
- Pistas paso 4: opción que también era válida, retirada — 7 ítems
- Pistas paso 6: jerga fuera de las reglas — 105 ítems
- Pistas paso 6: título sin numeración — 88 ítems
- R02 Bank acepta Bänke
- R02 Bank traducción
- R02 orden: inicio con adverbio de tiempo — 30 ítems
- R02 texto d244-decl-source-quiz-u16-022
- R02 texto d244-decl-source-quiz-u16-023
- R02 texto tr-001
- R02 texto tr-033

## Descartado (no se copia)
- `dist/` y el HTML único (límite de 6 MB: lo que la v2 evita).
- `docs/fuentes/aleman-markups/` (apuntes de clase con datos personales): **no se copian**; los datos derivados sólo conservan una etiqueta genérica.
- `docs/referencia/*.html` (hojas de terceros): sólo consulta en la v1.
- `ui/dgui-app.js` y `ui/style.css` (UI monolítica) y el resto de `ui/dgui-*.js`: se leen en la v1 cuando toque cada modo (T2+). Sus pruebas de interfaz tampoco pasan.
- Pruebas de la v1 que dependen de la UI/HTML (`ui-*`, `e2e-jsdom`, `pwa`): no se portan; la PWA ya tiene las suyas desde T0.
- `tools/gen-wortschatz-satzbau.js` y los `extract-*` (leen las fuentes excluidas): no se copian.
- `localStorage`: el motor ya no lo usa; se guarda en IndexedDB mediante `src/storage/motor.js`.

## Avisos
- Ninguno.
- **Procedencia:** `wortschatz` (4.150 ítems) mezcla una hoja de referencia de terceros (`v1:referencia-a1`) con vocabulario sacado de clases (`v1:clases`). Son palabras sueltas con su traducción, sin frases ni datos personales, pero Jorge debe saber que viene de ahí.
- **Primera versión:** según la v1, `wortschatz` y `satzbau` son una primera versión generada con un script; los datos definitivos del pipeline externo, cuando lleguen, los sustituyen (mismo esquema).
- **Calidad no revisada:** el contenido migrado es el de la v1 (revisado allí). Sólo se corrigió lo listado arriba.
