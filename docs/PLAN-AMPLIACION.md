# PLAN-AMPLIACION · Más ejercicios, pistas completas y terminaciones

Petición de Jorge (2026-12-09): **toda combinación módulo × nivel debe tener al menos 150 ejercicios**; completar las pistas que faltan; incluir las **terminaciones de los verbos regulares fuera del presente** (porque no se las sabe); al cerrar, verificar todo con la misma calidad de lo existente.

**Sobre el 150:** es un piso razonable, no un número mágico. Con sesiones de 2–5 minutos (≈10–20 ejercicios) 150 ejercicios dan cerca de 8–15 sesiones sin repetir un ejercicio; la repetición espaciada vuelve a mostrar los que fallas. Por debajo de eso, el mismo ejercicio reaparece demasiado pronto y se memoriza la frase en vez de la regla.

**Brechas (módulo × nivel < 150, medidas el 2026-12-09):** konnektoren A1 3 (faltan 147), konnektoren B1 82 (68), praepositionen B1 69 (81), deklination A1 145 (5). Total: 301 ejercicios nuevos. Wortschatz no entra en «pistas de regla» (es vocabulario); sus combinaciones ya superan 150.

**Calidad igual a la existente:** ejercicios originales (no copiar de clases ni libros), alemán en NFC, español de Chile, `source: "gen"`/esquema del motor, ítems con `accept`, explicación ≤ 3 líneas con ejemplo y traducción, pistas nivel 1 y 2 desde el primer día, `revisor-contenido` (un modelo, no una persona nativa), pruebas y `npm test` en verde.

## Pasos (se trabaja de uno en uno)
- [x] **Paso 1 · Terminaciones de los verbos regulares fuera del presente.** Lecciones cortas en la consulta (≤ 75 palabras cada una, con ejemplo y traducción): Präteritum (-te, -test, -te, -ten, -tet, -ten y -ete si la raíz acaba en t/d), Perfekt y Plusquamperfekt (haben/sein + Partizip II: ge-…-t), Futur I (werden + infinitivo), Konjunktiv II (würde + infinitivo; hätte/wäre), Imperativ (-e/-t/-en), Passiv (werden + Partizip II). Nivel 2 de los ejercicios existentes que ya las usan apunta a la regla. Prueba de contenido y de pantalla.
- [x] **Paso 2 · Konnektoren A1 (+147) y B1 (+68).** Ejercicios nuevos por tipo (und/aber/oder/denn/weil… en A1; obwohl/damit/während/nachdem/falls… en B1) con pistas.
- [x] **Paso 3 · Praepositionen B1 (+81) y Deklination A1 (+5).**
- [x] **Paso 4 · Pistas que faltan.** deklination (relativpronomen 102, komparativ 45, superlativ 45, transform 14, indefinitpronomen 4, personalpronomen 1), praepositionen wechsel-pair (33), konnektoren partikel (29) y adverb-gradpartikel (16), satzbau (aussagesatz 379, tekamolo 96, w-frage 19, ja-nein-frage 17 y otras 9 habilidades de 6–10 ítems).
- [ ] **Cierre.** `npm test`, `audit-contenido`, `build`, `check-pwa`, `audit-ux`; `qa-auditor`; `revisor-contenido` sobre lo nuevo; recuento módulo × nivel ≥ 150 en todas; `docs/ESTADO.md`; 🧪 Jorge prueba en el Pixel.

## Avance (2026-12-09)
- Paso 1, 2, 3 y 4 hechos en lo esencial; falta el Cierre y rebajar el nivel inflado de 16 ejercicios de Preposiciones B1 (ver `docs/ESTADO.md`).
