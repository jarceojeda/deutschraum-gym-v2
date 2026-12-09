# PLAN · Pistas que enseñan a deducir la regla (2026-12-09)

**Objetivo (Jorge):** «No necesito que la pista me sople la respuesta, pero que sea lo suficientemente de ayuda para poder inferir la regla que aplica, aplicarla, aprender y responder bien».
**Principio:** la pista **no da la respuesta: da la pregunta que la decide** (DISEÑO P5). Debe ser propia del ítem, de una línea, en español de Chile llano, y debe retirarse cuando ya se domina.

## Decisiones de Jorge (2026-12-09)
1. **Pista en dos niveles en todos los módulos:**
   - **Nivel 1 · la pregunta que decide**, siempre visible.
   - **Nivel 2 · la regla aplicada a esta frase**, sólo si se toca «Ver regla».
   - La regla larga («¿Por qué?») ya no se abre sola salvo la primera vez que se ve un tema; sigue disponible a pedido.
2. **El nivel 1 NO cuenta como ayuda** para «dominado», porque no contiene la respuesta. El nivel 2 y la regla larga sí cuentan, igual que hoy.
3. **Vocabulario (Wortschatz):** sin pista. Sólo en modo Escribir hay «Ver primera letra», y eso cuenta como ayuda.

## Diagnóstico de partida (script sobre 18.000 ítems + 217 ítems abiertos en la app real)
- **614 pistas** sólo repiten el significado («Pista: «al supermercado»»), que ya está en la traducción.
- **502 ítems sin pista ni regla:**
  - 220 moldes (Wo/Wohin, weil/denn/deshalb);
  - 92 de decl-articulo y 72 de decl-adjetivo;
  - 53 de Trampa;
  - 39 moldes de pasado;
  - 18 de partículas;
  - 8 de transform.
- **Reglas que no corresponden al ítem:**
  - weil, dass y wenn (≈60 ítems) muestran «aber, denn, und…»;
  - man y mir muestran «Komposita»;
  - Präsens muestra V2/ihr para cualquier persona;
  - Partizip II muestra dónde va el participio en la frase, no cómo se forma;
  - nachdem muestra «deshalb, trotzdem».
- **122 pistas en inglés** («accusative masculine»).
- **107 de las 245 reglas** tienen jerga o numeración («MEMORY:», «ALARMA MEJOR», «REUSE», «ADUSO», «5.2»).
- **68 explicaciones genéricas** («Compara la terminación con el caso…»).

## Cómo se construye
- `R.pregunta(item)` → nivel 1; `R.reglaAplicada(item)` → nivel 2 (en `src/ui/dgui-rules.js`, como `R.diagnostico`).
- Usan los datos que ya traen los ítems: `meta.caso`, `situacion`, `conector`, `lema`, `aux`, `determinante`, `genero` y `fin`; `prep`; persona y lema en Verben; el paradigma hermano para el cambio de vocal.
- Si un ítem no tiene datos suficientes: se corrige el **generador** y se regenera. Si no hay generador, la pista se escribe en el JSON (`pista1`/`pista2`). Nunca se inventa la causa.
- **Pruebas comunes** (`tests/pistas.test.js`, crecen en cada paso):
  - cada ítem de los módulos ya cubiertos tiene nivel 1;
  - el nivel 1 nunca contiene la respuesta (`pistaRevela`) ni ninguna opción correcta;
  - nada en inglés; ≤ 90 caracteres en el nivel 1 y ≤ 160 en el nivel 2;
  - NFC; sin `undefined` ni `null`;
  - la regla larga corresponde al tipo del ítem (lista de casos prohibidos).
- Todo texto nuevo lo revisa `revisor-contenido` (es un modelo, no una persona nativa).

## Pasos (una conversación por paso; cada uno con su commit, su PR y `npm test` en verde)
- [x] **Paso 1 · Base de la interfaz**
  - El nivel 1 visible bajo la frase; el botón «Ver regla» abre el nivel 2 y marca la ayuda (S.cur.reglaVista).
  - La regla larga se abre sola sólo la primera vez por tema.
  - «Ver primera letra» en Wortschatz al escribir.
  - Contenido de prueba: Moldes Wo/Wohin (160 ítems).
  - *Hecho cuando:* hay pruebas de pantalla para:
    - el nivel 1 visible;
    - que el nivel 1 no cuente como ayuda;
    - que «Ver regla» sí cuente;
    - la primera vez por tema;
    - y que `check-pwa` y `audit-ux` estén en verde (botones ≥ 48 px).
- [x] **Paso 2 · Preposiciones**
  - Piezas, molde, wechsel-*, praep-wahl, praep-zeit, kontraktion, praep-artikel y verb-praeposition.
  - Verbos con Dativ/Akkusativ; Trampa.
  - La pista deja de repetir la traducción.
- [x] **Paso 3 · Conectores y orden de la frase**
  - konnektoren-molde, weil/denn/deshalb/wenn/dass/ob/obwohl/trotzdem, clasificar, mover y nebensatz-*.
  - Mapa de reglas corregido (las subordinadas usan la regla «el verbo va al final»).
- [x] **Paso 4 · Declinación**
  - decl-articulo, decl-adjetivo, adjektivendung-* (las 122 pistas en inglés pasan a español), kasus-*, genitiv-*, n-deklination y dativ-plural.
  - Las 68 explicaciones genéricas se vuelven concretas.
- [x] **Paso 5 · Verbos y pasado**
  - Präsens/Präteritum (¿cambia la vocal con esta persona?), Partizip II (separable, inseparable, -ieren), auxiliar (cambio de lugar o de estado), pasado-*, Futur/Passiv/Konjunktiv II e Imperativ.
- [x] **Paso 6 · Artículos y limpieza de reglas**
  - Género (terminación o «se memoriza»), plural, indefinido, man/mir.
  - Quitar la jerga y la numeración de las 107 reglas, sin recortar contenido.
  - Wortschatz (decisión de Jorge, 2026-12-09): ocultar en pantalla las 270 pistas de tema de de-es («personas identidad y documentos»); los datos quedan intactos. Las 222 pistas de «contexto» (la traducción) se quedan.
- [ ] **Cierre**
  - `npm test`, `audit-contenido`, `build`, `check-pwa` y `audit-ux` con totales; `qa-auditor` una vez; `docs/ESTADO.md`; PR.
  - 🧪 Jorge prueba en el Pixel: ¿con la pregunta del nivel 1 puede deducir la regla?

## Modelo recomendado
- **Pasos 1 y cierre** (interfaz y pruebas): Sonnet 5.5 · esfuerzo medium.
- **Pasos 2–6** (redactar pistas en alemán y español): Sonnet 5.5 · esfuerzo medium, más `revisor-contenido`. Si el revisor encuentra muchos errores graves en un paso, repetir **sólo ese paso** con Opus 5.5 · medium.
- Nunca xhigh ni max (CLAUDE.md).
