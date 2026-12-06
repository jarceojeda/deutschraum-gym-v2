# MIGRACIÓN · qué se rescata de `jarceojeda/deutschraum-gym` (v1)

La v1 queda **congelada** como respaldo. La sesión de trabajo debe tener adjuntos **ambos** repos (o usar `add_repo` para la v1) y copiar con un **script** (`tools/migrar-v1.js`), no a mano.

## Se rescata (copiar y adaptar)
| Origen (v1) | Destino (v2) | Notas |
|---|---|---|
| `src/*.js` (motor: items, scheduler, srs, ramp, progress, engine…) y `tests/engine*.js`, `tests/progress.test.js`, etc. | `src/engine/` + `tests/` | Pasar a módulos ES; mantener todas las pruebas verdes. Sustituir `localStorage` por una capa `storage` con IndexedDB. |
| `data/praepositionen.json`, `data/konnektoren.json`, `data/deklination.json`, `data/artikel.json`, `data/verben.json`, `data/gramatica.json`, `data/satzbau*.json`, `data/trampas.json`, `data/relativ.json`, `data/steigerung.json`, `data/tekamolo.json`, `data/concepts.json` | `content/…` | Dividir por tema; convertir lo que corresponda a `chunk`/`frame`. |
| `data/wortschatz.json` (4.150), `data/wortschatz-beyond.json` | `content/wortschatz/` | Opcional «Más allá del B1» apagado por defecto. |
| `ui/verbos-es.json` (significado de verbos), `ui/sufijos.json`, `ui/tablas.json` | `content/` | |
| `ui/reglas.json` (cápsulas y biblioteca) | `content/lecciones-v1/` | **Material de consulta, no de estilo**: las explicaciones nuevas se reescriben según `DISENO.md` §P7. |
| `ui/dgui-variants.js`, `ui/dgui-inputs.js`, `ui/dgui-fmt.js`, `ui/dgui-voice.js`, `ui/dgui-retention.js` | referencia | Reutilizar la lógica de variantes, formato de género/caso, voz y racha; no copiar el `dgui-app.js` monolítico. |
| `tools/audit-*.js`, `tools/check-pwa.js`, `tools/gen-*.js` | `tools/` | Los generadores sirven para ampliar contenido. |
| `docs/AUDITORIA.md`, `docs/ESTADO.md` | `docs/v1/` (resumen) | Lecciones aprendidas, no copia completa. |

## NO se rescata
- `dist/` y el HTML único (límite de 6 MB: justamente lo que se evita).
- `docs/fuentes/aleman-markups/` de la v1 (apuntes con datos personales de Jorge): se consultan en la v1; **no** se copian. Las fuentes de la v2 son las 4 de `fuentes/` (ver `docs/VOZ-Y-RELATO.md`); la de clases está anonimizada.
- `docs/referencia/*.html` (hojas originales de terceros): sólo consulta.
- La UI monolítica `ui/dgui-app.js` y su CSS tal cual.

## Reglas de la migración
1. Un script reproducible hace la copia y deja un informe (`docs/MIGRACION-INFORME.md`: qué se copió, cuántos ítems, qué se descartó).
2. Tras migrar: `npm test` en verde, validación del motor sobre todo el contenido, NFC.
3. Los datos con problemas conocidos de la v1 (ver `AUDITORIA.md` §1 A1–A4: `bewerben` sin «sich», `hängen`, auxiliares de `treten`/`brechen`) se corrigen o se marcan al migrar.
