# Prompt para la conversación «Roadmap e implementación de las mejoras»

**Cómo usarlo:** abre una conversación nueva de Claude Code sobre `jarceojeda/deutschraum-gym-v2` y pega el bloque de abajo tal cual.

**Modelo recomendado:** Claude **Opus 5.5** con esfuerzo **medium**. Si ves que se atasca en el almacenamiento o en el motor, súbelo a **high**. Nunca uses xhigh ni max. Más detalle al final.

---

```text
Hola. Vamos a convertir dos auditorías de Deutschraum Gym v2 en un roadmap único y después a implementarlo, todo en ESTA misma conversación. Responde siempre en español de Chile, claro y sin jerga.

## 0. Antes de empezar
1. Lee CLAUDE.md y respétalo entero. Lo más importante:
   - Si cambias el motor, primero escribe una prueba que falle.
   - No relajes umbrales de pruebas.
   - Texto alemán siempre en NFC.
   - El progreso va en IndexedDB, nunca en localStorage.
   - Todo contenido nuevo o reescrito lo revisa el subagente `revisor-contenido`.
   - No uses enjambres de subagentes.
2. Revisa mis notas de memoria. La regla que más pesa: nunca recortar contenido; si un umbral de tamaño estorba, se sube.
3. Las auditorías pueden no estar en `main` todavía. Si no ves `docs/AUDITORIA-INTEGRAL-2026-12.md` o `docs/auditoria-chatgpt/`, tráelas así:
   git fetch origin claude/sweet-brown-qkspel && git checkout FETCH_HEAD -- docs/AUDITORIA-INTEGRAL-2026-12.md docs/auditoria-chatgpt docs/PROMPT-ROADMAP-MEJORAS.md
4. Lee en este orden. No vuelques archivos grandes enteros: usa `grep` y lecturas parciales.
   - docs/DISENO.md (es la fuente de verdad), docs/ESTADO.md y docs/PLAN.md.
   - Auditoría de Claude: docs/AUDITORIA-INTEGRAL-2026-12.md. Sobre todo §1, §5, §9 (backlog C-B01…C-B15 y experimentos C-E1 y C-E2), §10 y §11.
   - Auditoría de ChatGPT: docs/auditoria-chatgpt/README.md, Deutschraum_Auditoria.md (sobre todo §1, §5, §8 con el backlog G-B01…G-B08, y §9) y Deutschraum_Brief_Claude.md.
   OJO: las dos auditorías usan los códigos B01, B02… para cosas distintas. Cita siempre con prefijo: C-Bxx para Claude y G-Bxx para ChatGPT.

## 1. Fase A: roadmap. Todavía no cambies código de la app
1. Compara las dos auditorías punto por punto. Arma una sola lista de mejoras con IDs nuevos (R01, R02…). Para cada una anota:
   - De dónde viene (C-Bxx, G-Bxx o ambas).
   - Si las auditorías coinciden o discrepan, y qué decides tú.
   Ya sé que coinciden, por ejemplo, en dos cosas:
   - Hay dos definiciones distintas de «dominado» (la de `progreso()` en dgui-app.js y la de `engine.dominado`).
   - Una ayuda visible que contiene la respuesta se cuenta igual que un acierto sin ayuda.
2. Verifica cada hallazgo contra el código ACTUAL, porque la rama pudo avanzar desde el commit bcfa654. Hazlo barato: un `grep`, un script corto o una prueba mínima, no auditorías completas. Marca cada uno como «confirmado», «ya corregido» o «no se reproduce». Lo que no se reproduce sale del roadmap, con una línea que explique por qué.
3. Ordena por prioridad:
   - Primero la integridad: que el resultado de un ejercicio sea fiable y que no se pierda historial (dos pestañas, importación atómica).
   - Después, que la evidencia de aprendizaje sea honesta: ayuda contra autonomía y una sola definición de dominio.
   - Al final, la transferencia, el feedback y la UX.
   No metas trabajo que las dos auditorías dejan «fuera de alcance».
4. Ajusta el tamaño para que todo quepa en ESTA conversación. Calcula de forma realista cuánto cabe (cada paso con su prueba y su commit). Lo que no quepa va a una sección «Después (otra conversación)», con su motivo. Prefiero 6 a 10 pasos sólidos antes que 20 a medias.
5. Escribe `docs/ROADMAP-MEJORAS.md` con:
   - Un resumen.
   - La tabla R01…Rnn con origen, estado de verificación y prioridad.
   - Los pasos en orden, como casillas `[ ]`. Cada paso debe decir:
     - Qué cambia y qué archivos toca.
     - Qué prueba falla primero.
     - Su criterio «Hecho cuando».
     - Cómo se verifica.
     - Si necesita a `revisor-contenido`.
   - Un hito «🧪 Jorge prueba en el Pixel» después del bloque de integridad, para que yo lo pruebe en el tren antes de seguir.
   - La sección «Después».
   - Los riesgos de regresión y cómo los cubre cada prueba.
6. Haz commit y push del roadmap. Luego DETENTE y muéstrame un resumen corto: cuántos pasos hay, qué queda para después y cuánto crees que tomará. No implementes nada hasta que yo diga «adelante».

## 2. Fase B: implementación, en esta misma conversación y cuando yo diga «adelante»
- Trabaja paso a paso, en el orden del roadmap. Cada paso sigue este ciclo:
  1. Escribe la prueba que falla.
  2. Haz el cambio.
  3. Corre `npm test` hasta verlo en verde.
  4. Haz un commit pequeño y claro.
  5. Haz push.
  6. Marca la casilla en docs/ROADMAP-MEJORAS.md.
  Así, aunque la conversación se resuma por largo, no se pierde nada: el roadmap con sus casillas es tu memoria de trabajo. Si dudas de dónde ibas, reléelo.
- Al cambiar claves o respuestas del contenido:
  - Agrega una respuesta alternativa válida y un error cercano.
  - Conserva los IDs de los ítems o define una migración explícita.
  - Si un banco tiene generador, corrige el generador y regenera.
  - Nunca recortes contenido.
- Si un paso exige relajar un umbral o romper DISENO.md, detente y explícamelo antes de seguir.
- En el hito 🧪 detente y espérame.
- Al terminar todos los pasos:
  1. Corre `npm test`, `npm run audit-contenido`, `npm run build`, `npm run check-pwa` y `npm run audit-ux`, y anota los totales.
  2. Usa `qa-auditor` una sola vez.
  3. Actualiza docs/ESTADO.md: qué quedó hecho, qué se verificó y cómo, y qué NO.
  4. Abre un PR hacia `main` (yo lo fusiono).
  5. Escribe «tarea lista, cierra aquí».
- Sé honesto sobre lo que verificaste:
  - Separa lo que comprobaron las pruebas automáticas o Chromium de lo que falta probar en mi Pixel.
  - La revisión del alemán la hace un modelo, no una persona nativa.

Si algo de este prompt contradice CLAUDE.md o DISENO.md, mandan ellos: avísame de la contradicción.
```

---

## Por qué recomiendo Opus 5.5 (y no otro)

Datos de diciembre de 2026, según el precio público de la API. Con suscripción de Claude el costo se mide distinto, pero la proporción entre modelos es parecida.

| Modelo | Precio relativo | Contexto | Para esta tarea |
|---|---|---|---|
| **Opus 5.5** | 2× Sonnet | 1M | **Recomendado.** Rinde mejor en sesiones largas y en lo delicado: concurrencia en IndexedDB, importación atómica y la semántica de «dominado» en el motor. Ahí un error cuesta progreso real. |
| Sonnet 5.5 | 1× (el más barato de los capaces) | 1M | Es la alternativa económica y el modelo por defecto de CLAUDE.md. Sirve bien para pasos mecánicos (textos, claves, UX). Tiene más riesgo en los pasos de almacenamiento y motor. |
| Fable 5.2 | 4× Sonnet (2× Opus) | 1M | El más capaz, pero no hace falta aquí: el trabajo está bien acotado y lo guían dos auditorías. |
| Haiku 5.5 | Muy barato | 1M | No sirve para esta tarea. |

- **Esfuerzo:** medium (en Opus 5.5 ya viene así por defecto). Sube a high sólo si se traba. CLAUDE.md prohíbe xhigh y max.
- **Excepción a CLAUDE.md:** CLAUDE.md pide Sonnet salvo que tú pidas el modelo grande. Elegir Opus para esta conversación es esa petición explícita tuya.
- **Opción para ahorrar:** usa Opus para la Fase A y el bloque de integridad, y luego cambia a Sonnet 5.5 con `/model` para los pasos de contenido y UX.
