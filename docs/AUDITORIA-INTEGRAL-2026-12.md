# Auditoría integral de Deutschraum Gym v2
**Alineación con el producto, eficacia del aprendizaje, UX y deleite** · 7 de diciembre de 2026 · versión auditada: rama `main` en `bcfa654` (después del «giro» del 6 de diciembre: interfaz de la v1 sobre el motor y el contenido de la v2).

> **Pregunta guía:** ¿esta aplicación ayuda realmente a Jorge a superar sus dificultades específicas y a convertir lo que aprende en habilidades autónomas, precisas, duraderas y cada vez más automáticas?
>
> **Respuesta corta:** a medias. La app es una base técnica sólida y agradable de usar: tiene un buen motor de repaso espaciado, funciona sin red y es cómoda con una mano. Pero hoy entrena sobre todo **reconocimiento con ayudas a la vista**, repite **las mismas frases** en vez de variar la estructura, y su idea de «dominado» no distingue entre reconocer una respuesta y producirla sin ayuda. El método de automatización que describe `docs/DISENO.md` (tiempo de respuesta, series por molde, feedback que diagnostica, explicación justo a tiempo) quedó desconectado en el giro. Hay además dos errores que enseñan algo incorrecto (P0) y que se corrigen con poco esfuerzo.

---

## 0. Cómo se hizo esta auditoría (léelo primero)

**Etiquetas de evidencia** usadas en todo el informe:
- **[Inspección]** hallazgo confirmado leyendo el código o los datos.
- **[Ejecución]** comportamiento visto al ejecutar la app, las pruebas o una simulación.
- **[Inferencia]** conclusión razonable a partir de lo anterior.
- **[Hipótesis]** requiere validación (por ejemplo, con Jorge en el Pixel o con una persona nativa).

**Qué se revisó**
| Área | Alcance | Método |
|---|---|---|
| Motor (`src/engine/`) | `engine.js`, `scheduler.js`, `srs.js`, `items.js`, `evaluator.js`, `ramp.js` completos | Lectura completa |
| Interfaz (`src/ui/`) | `dgui-app.js` (sesión, feedback, resumen, progreso, mapa de errores), `dgui-variants.js`, `dgui-fmt.js`, `dgui-rules.js`, `dgui-retention.js`; el resto, por búsqueda | Lectura completa o parcial |
| Contenido (`content/`) | 15.270 ejercicios activos (de 15.963; 693 son «Más allá del B1», apagados) | **Escaneo automático del 100 %** con scripts propios (distribución por módulo y tipo, cápsulas, colores, léxico de España, jerga, atajos de formato) + **revisión manual de unos 150 ítems** (muestras aleatorias con semilla fija de cada archivo nuevo de la v2 y de los ítems que salieron en dos sesiones reales) |
| Ejecución | App real en Chromium (412×915, oscuro, táctil): un Viaje combinado (34 respuestas) y una sesión de Präpositionen (≈30 respuestas) con aciertos y fallos deliberados; capturas revisadas a ojo | Playwright |
| Simulación | 30 días × 2 sesiones de 10 con el motor real, un alumno simulado | Script propio |
| Pruebas y auditorías del proyecto | `npm run test:rapido`: **474 en verde, 0 fallos, 2 pendientes** («todo» de variedad estricta). `tools/check-pwa.js`: **PWA OK** (sin red, progreso conservado). `tools/audit-ux.js`: **62 pantallas, 0 hallazgos**. `tools/audit-contenido.js`: **0 graves, 2 medios** | Ejecución |

**Qué NO se pudo verificar**
- **El Pixel 10 Pro real** (pulgar, sol en el tren, TalkBack, instalación). Todo es Chromium emulando un teléfono.
- **El alemán y el español por una persona nativa.** La revisión lingüística la hizo un modelo, sobre una muestra.
- **Datos reales de aprendizaje de Jorge.** El progreso partió de cero tras el giro y no hay datos longitudinales. Esta auditoría evalúa la **calidad del diseño**, no puede demostrar que la app enseñe o no enseñe.
- Las simulaciones suponen un alumno modelo; sirven para ver **qué decide el motor**, no cuánto aprende una persona.

---

## 1. Executive summary

### Estado actual
Deutschraum Gym v2 es hoy la interfaz «Modo Tren» de la v1 sobre un motor de repaso espaciado maduro y 15.270 ejercicios en 7 módulos (Verben, Artikel, Deklination, Präpositionen, Konnektoren, Wortschatz, Satzbau). El contenido nuevo de la v2 (piezas de preposición, moldes, orden, género, caso, pasado, verbos con Dativ) entró como ítems normales de esos módulos. La interfaz propia de la v2 (Sprint, series por molde, rutina de decisión, diagnóstico por tipo de error, lección la primera vez, mazo) **se eliminó** en el giro porque a Jorge le resultó complicada. **[Inspección: `docs/ESTADO.md` §GIRO, `docs/PLAN.md`]**

### Fortalezas que hay que proteger
1. **Motor de repaso espaciado serio**: unidades con intervalos crecientes (tope de 120 días), cola de errores que sólo da por «rescatado» un error si se acierta **16 h después** del último fallo (recuperación diferida real de las correcciones, D17), reintento del fallo dentro de la sesión, cupos que evitan la saturación, rampa A1→B1 con histéresis. **[Inspección: `srs.js`, `engine.js` `recordFirst`, `scheduler.js`]**
2. **Escalera de ayudas que se retira en Verben**: elegir → bloques o terminación → letras sueltas, según el dominio del tipo de error. Es el mejor ejemplo de práctica asistida → autónoma en la app. **[Inspección: `dgui-variants.js` `LADDER`]**
3. **Ergonomía móvil**: botones abajo, ≥ 48 px, modo oscuro, movimiento reducido, avance automático opcional, sesiones de 10/20/30. Funciona sin red y guarda en IndexedDB con copia de seguridad exportable. **[Ejecución: check-pwa, audit-ux]**
4. **Deleite sobrio y ligado al aprendizaje**: «Rescatada: la fallabas antes», «Hoy aprendiste X cosas», racha con un perdón por semana, logros discretos. No hay puntos, monedas ni dependencia artificial. **[Inspección: `dgui-retention.js`, `summary()`]**
5. **Ingeniería disciplinada**: 474 pruebas, CI, auditores propios, NFC vigilado, contenido generado con scripts reproducibles.

### Problemas que más limitan la automatización (en orden de impacto)
1. **La app no sabe *cómo* respondió Jorge.** Acertar eligiendo entre 4 opciones con la regla a la vista cuenta igual que escribir la respuesta de memoria. El tiempo de respuesta se mide pero **nadie lo usa** (ni el repaso ni la interfaz). «Dominado» = «repasado con éxito 2 veces». **[Inspección: `engine.js` llama `SRS.gradeFor(..., false)`; `dgui-app.js` `progreso()` usa `us.s === 'r' && us.r >= 2`; `engine.dominado()` sólo aparece en pruebas]** → no distingue reconocimiento de recuperación autónoma (D17, D22).
2. **Repetición sin variación.** Fuera de Verben y Artikel, cada ejercicio es su propia unidad de repaso: lo que vuelve es **la misma frase exacta**. En 30 días simulados de Präpositionen, el motor mostró sólo 134 de 733 ítems, 121 de ellos 3 veces o más (máximo 12), y la rampa subió a B1 el día 19. **[Ejecución: simulación]** Se puede «dominar» memorizando frases, sin transferir la regla (D16, D17, D18).
3. **Ayudas antes de responder que reemplazan la decisión.** En Piezas se ven a la vez la traducción completa y una pista con la pieza en español («Pista: «en la calle»»). Los distractores de preposición tienen otro significado (`unter der Straße`, `vor der Straße`), así que la traducción los descarta y sólo queda una decisión de caso. 8.461 de 15.270 ejercicios tienen una cápsula de regla que se abre sola (salvo cuando se muestra una tabla) hasta que el tipo de error llega a 6 intentos con ≥ 85 %. **[Ejecución: captura `praepositionen-07-q`; Inspección]** Esto refuerza la traducción mental (D19) y la dependencia de ayudas (D22).
4. **Feedback que no diagnostica.** Los datos de la v2 traen el tipo de cada distractor (`meta.tipos`: «otra preposición» o «forma/caso»), pero el motor lo descarta y la interfaz muestra una explicación genérica por ítem. En Piezas, 210 de 214 explicaciones **no mencionan el caso**: si Jorge elige `von meine Mutter`, la app le explica qué significa «von», no que «von» pide Dativ. **[Inspección]** El mapa de errores agrupa por tema (`prep:mit`), no por causa (caso, preposición, género, orden) (D21).
5. **Desapareció la práctica focalizada → intercalada.** Ya no se puede practicar sólo Wo/Wohin o sólo verbo al final: una sesión de módulo mezcla 13 habilidades, y el Viaje combinado (el botón principal) mezcla unas 70 en un mes. **[Ejecución: simulación]** Esto contradice el principio P4 de DISEÑO y la preferencia de Jorge de consolidar antes de mezclar (D20).

### Errores críticos (P0) que no deben quedar ocultos tras la nota global
- **P0-1 · Reglas que contradicen el ejercicio:** 35 ejercicios con für/ohne/durch/um/gegen (Akkusativ) muestran **antes de responder** la cápsula «Preposiciones frecuentes que piden Dativ». Los de Genitiv con sustantivo femenino o plural (`Trotz der Kälte`) muestran la regla «GENITIV M/N · -(e)s». Un ejercicio enseña «Wohin? (movimiento) → Akkusativ», justo la simplificación que hay que evitar.
- **P0-2 · Colores de género equivocados:** el artículo se colorea según su forma escrita, no según el sustantivo. En `an der Wand` (femenino en Dativ), «der» sale con el ● azul del masculino. En `Die Kinder` (plural), «die» sale con el ◆ del femenino. Esto pasa en al menos ~100 respuestas, justo en los ejercicios de artículos y caso (D05, D06, D07). **[Ejecución: capturas `praepositionen-00-fb`, `praepositionen-07-q`; Inspección: `dgui-fmt.js`]**

### Grado de alineación con la North Star
**Alineación de intención: alta** (DISEÑO es un excelente documento de automatización). **Alineación de implementación: media-baja**: la app actual es una muy buena colección de ejercicios con repaso espaciado, más cerca de una app de práctica general que de un entrenador de automatización. Lo positivo: casi todo lo que falta **se arregla reutilizando mecanismos que ya existen** (unidades con variantes, escalera de Verben, `meta.tipos`, latencia ya medida, `kind:'ids'` en el planificador), sin módulos nuevos ni rehacer la interfaz.

---

## 2. Scorecard ponderado (provisional)

Escala 0–5 (se usan medios puntos donde la evidencia es mixta). Puntuación ponderada = nota / 5 × peso.

| Dim. | Nombre | Peso | Nota | Pond. | Evidencia principal | Confianza |
|---|---|---:|---:|---:|---|---|
| A | Alineación estratégica y alcance | 10 | 3 | 6,0 | Propósito claro y sin mecánicas de enganche; pero el método de automatización está inactivo y hay contenido periférico (cuestionario de pronunciación, hojas de teoría que duplican Mein Heft) | Media-alta |
| B | Cobertura de dificultades personales | 15 | 2 | 6,0 | D01–D12 con cobertura nominal amplia y efectiva parcial; D13, D15, D18, D19 casi sin cobertura efectiva (ver §3) | Alta |
| C | Automatización y diseño de ejercicios | 20 | 2 | 8,0 | 62,5 % de los ítems se responde siempre eligiendo una opción y otro 25 % (Verben, plurales) empieza eligiendo en su escalera; 7 % letras, 5 % fichas; atajos (traducción+pista, Clasificar trivial, patrón fijo en Mover, distractores absurdos); a favor: escalera de Verben, fichas de Satzbau, modo Escribir | Alta |
| D | Retención, progresión y dominio | 15 | 2,5 | 7,5 | Repaso espaciado y rescate a 16 h muy buenos; dominio ciego a modo/ayudas/tiempo; repetición de la misma frase; rampa que sube con ítems memorizados | Alta |
| E | Feedback y aprendizaje de errores | 15 | 2,5 | 7,5 | Respuesta correcta + la tuya + línea + regla + reintento + «Mis errores» + resumen; pero sin diagnóstico por tipo de error, reglas equivocadas (P0-1), piezas sin caso | Alta |
| F | Calidad lingüística del contenido | 10 | 2,5 | 5,0 | Alemán correcto en la muestra; pero P0-1, P0-2, jerga en 63 campos visibles, ~100 ítems con español de España, formas inventadas como distractores, «in dem Café» | Media (muestra; sin nativo) |
| G | UX y carga cognitiva | 7 | 4 | 5,6 | Auditorías en verde, una mano, sin red; contras: pantallas previas densas (regla+traducción+pista), sesión que crece (20→26), letra mínima bajada a 12 px | Media (sin Pixel) |
| H | Product delight y motivación | 4 | 3 | 2,4 | Deleite sobrio y ligado al rescate de errores; falta ver progreso en *sus* dificultades | Media |
| I | Solution y service design | 4 | 3 | 2,4 | Arquitectura limpia, pruebas, copia de seguridad; incoherencias: lecciones v2 escondidas y cápsulas v1 en sesión; `meta` descartada; documentos que describen funciones que ya no existen | Alta |
| | **Total** | **100** | | **≈ 50 / 100** | | |

**Lectura de la nota:** ≈ 50/100 = «funcional, con limitaciones importantes en lo que más importa». Es **provisional**: G no se verificó en el Pixel y F se basa en una muestra sin revisión nativa. **Los dos P0 deben corregirse sea cual sea la nota**: una buena UX (G = 4) no compensa que la app muestre una regla de Dativ en un ejercicio de Akkusativ.

---

## 3. Matriz de trazabilidad D01–D22

Leyenda de cobertura: **No** · **Superficial** · **Parcial** · **Bien** · **Integrada** (orientada al dominio) · **NE** (no evaluable). «Nominal» = existe el tema; «efectiva» = lo que de verdad exige al alumno.

| ID | Dificultad | Cobertura efectiva | Qué hay y qué entrena realmente | Limitaciones | Resultado esperado | Recomendación |
|---|---|---|---|---|---|---|
| D01 | Akkusativ / Dativ | **Parcial** | `verbos-dativ` (60), `decl-articulo` (92), Deklination v1 (`kasus-*`), piezas con distractor de caso. Entrena **elegir** la forma de caso entre 3–6 | Elección con regla visible; tablas completas al principio; P0-1 (regla de Dativ en ítems de Akk); 2 frases por verbo (memorizables) | Decidir el caso sin ayuda, en frases nuevas | B01, B03, B04, B06 |
| D02 | Preposiciones | **Parcial** | Piezas (214), `praep-wahl`, `praep-artikel`, `verb-praeposition`. Entrena: traducir la pieza española y elegir la forma | La traducción y la pista resuelven la preposición; los distractores son de significado distinto (`um die Wand`, `aus dem Kugelschreiber`); faltan los choques típicos del español («a» → nach/zu/in; «en» → in/an/auf) | Elegir preposición **y** caso por la función, no por traducción | B06 (distractores), B05, B04 |
| D03 | Wo? / Wohin? | **Parcial** (la mejor de las tres primeras) | Moldes dónde/adónde (160), pares mínimos (33), `wechsel-wo/wohin` (74). El par mínimo obliga a **contrastar** (bien diseñado) | Sin serie focalizada (antes 8+8+12); las frases de «wo» usan `in dem Café` (no natural); queda «movimiento → Akk» en 1 ítem y en cápsulas | Decidir ubicación/destino + caso + artículo juntos | B07, B01, B10, B09 |
| D04 | Contracciones | **Superficial-parcial** | `kontraktion` (32) + 112 respuestas con im/ins/zum… | Los moldes enseñan la forma sin contraer como normal; no hay contraste «zum Arzt / zur Ärztin / ins Kino / im Kino» en serie | Usar la contracción natural de forma automática | B10 |
| D05 | Artículos | **Parcial** | `indefinido` (448), `decl-articulo`, `kasus-article`, piezas | P0-2: los colores enseñan el género equivocado en formas de caso; elección entre 3–6 | Artículo según género + número + caso sin tabla | B02, B03, B06 |
| D06 | Género y plural | **Bien (nominal) / Parcial (efectiva)** | `genero` v1 (668) + v2 por terminación (194, con la regla del sufijo en el feedback), plural (407) con escalera elegir → terminación → letras | Género = elegir entre 3 (33 % al azar); P0-2 confunde «die» plural con femenino; plural con distractores inventados (`Satzn`, `Kaufhausnen`) | Recuperar el sustantivo como paquete (artículo + plural) | B02, B08, E1 |
| D07 | Declinaciones (adjetivo) | **Parcial** | `decl-adjetivo` (72), `adjektivendung-*` (122), tablas que se retiran | Elección entre 3–5 terminaciones; buena explicación por ítem; tabla completa al inicio | Terminación correcta sin tabla en frases nuevas | B03, B04 |
| D08 | Conjugación | **Bien** | Verben Präsens/Präteritum (3.136) con escalera hasta letras; personas difíciles (du, er) pesan ×3; Perfekt/Präteritum de la v2 agrupados por verbo | La escalera se decide por tipo de error amplio («verb:praesens»), no por verbo; el modo y la ayuda no cuentan en el dominio | Forma correcta rápida y sin ayuda | B03 (aprovechar lo que ya hay) |
| D09 | Orden de palabras | **Parcial** | Satzbau con fichas (379 + 96 TeKaMoLo + B1): construir es recuperación real. Clasificar (181) y Mover inicio (268) | Clasificar: si empieza con «weil…» en minúscula → «al final» (61/62); Mover: siempre el mismo patrón de 3 opciones, una absurda (verbo final); las fichas no traen distractores | V2 y verbo final automáticos al **producir** | B08, B09 |
| D10 | Verbos separables | **Parcial** | 324 conjugaciones con prefijo (`stehe auf`) + 10 fichas | Casi siempre aisladas; poca práctica de la posición del prefijo en frase con inversión o modal | Prefijo al final sin pensar, también tras inversión | B10, B09 |
| D11 | Modales | **Superficial** | 10 fichas `modal`; formas de Konjunktiv II | No hay molde «modal + … + infinitivo» en serie | Modal en 2.ª posición + infinitivo al final | B10 |
| D12 | Conjunciones | **Parcial** | Konnektoren (281), moldes de conectores (60), Clasificar | `konnektor-wahl` muestra la cápsula «ADUSO» (jerga); Clasificar trivial | Elegir el conector **mirando** el orden del verbo, y al revés | B08 (ejemplo en §8), B11 |
| D13 | Negación | **No** | ~11 ítems donde nicht/kein es la decisión | No hay práctica | Distinguir nicht/kein (+ caso de kein) | B10 |
| D14 | Preguntas | **Superficial** | 44 fichas (W-Frage, sí/no, indirecta) | Pocas; aisladas | Inversión y W-palabra automáticas | B10 (bajo) |
| D15 | Números, fechas, horas | **No (efectiva)** | Aparecen de pasada en frases y vocabulario | Sin práctica de recuperación (p. ej. «halb acht» = 7:30) | Reconocer y producir horas y fechas con fluidez | B10 (bajo; ver alcance) |
| D16 | Vocabulario activo | **Parcial** | Wortschatz 4.150: ES→DE y DE→ES por elección; 1.066 de «escribir con letras»; contexto (222) | Mayoría reconocimiento; repetición de la misma tarjeta; «Mis palabras» es un buen añadido | Producir la palabra en frase nueva | B03, B04, E1 |
| D17 | Retención | **Bien (mecanismo) / Parcial (evidencia)** | Repaso espaciado por unidad, rescate de errores a ≥ 16 h, reintento en sesión | Retiene **la frase**, no necesariamente la regla; no hay recuperación diferida con frase distinta | Mantener estructura y corrección tras días, en otra frase | B04, B03 |
| D18 | Integración gramatical | **Superficial** | Fichas de Satzbau (orden), piezas (preposición + caso) | Casi todo ejercicio resuelve **una** decisión; no hay ítems que combinen orden + caso + conjugación | Resolver 2–3 decisiones en la misma frase | B09 |
| D19 | Traducción mental | **No (y en parte se refuerza)** | — | Traducción y pista visibles antes de responder en Piezas, verbos con Dativ, género, pasado | Decidir desde el alemán; la traducción sólo a pedido | B06, B03 |
| D20 | Sobrecarga cognitiva | **Parcial** | Sesiones cortas, una mano, auto-avance, cupos del motor | Pantalla previa con regla + traducción + pista + tabla; Viaje combinado con ~70 habilidades; sin series focalizadas | Consolidar un punto antes de mezclar | B07, B12, B06 |
| D21 | Errores recurrentes | **Parcial** | «Mis errores», mapa de errores, reintento, «Qué falló y por qué» | Sin causa del error (caso / preposición / género / orden); `meta.tipos` descartado | Detectar el *tipo* de error que se repite y entrenarlo | B05, B13 |
| D22 | Dependencia de ayudas | **Parcial** | Escalera de Verben, tablas que se retiran, cápsula que se oculta al dominar | La ayuda no queda registrada; la cápsula se oculta por tipo de error (6 intentos, ≥ 85 %), lo que en elección múltiple es fácil; la traducción no se retira nunca | Acertar sin ayudas y que la app lo sepa | B03, B06 |

**Dificultades que se resuelven con cambios transversales del motor, no con más contenido:** D17, D19, D20, D21, D22 y buena parte de D01, D05 y D16 (B03 evidencia, B04 variación, B05 diagnóstico, B06 ayudas, B07 foco). **Sólo D13, D15 y en parte D10, D11, D14 y D04 piden contenido nuevo**, y con los formatos que ya existen (molde/cloze/fichas), sin módulos nuevos.

---

## 4. Auditoría del sistema de aprendizaje

**Ciclo esperado:** Diagnosticar → Recuperar → Corregir → Consolidar → Verificar → Adaptar.

| Etapa | ¿Existe? | Cómo lo hace hoy | Brecha |
|---|---|---|---|
| Diagnosticar | Parcial | Rampa por precisión por módulo; mapa de errores por etiqueta | Diagnostica el **tema** del ítem, no la **causa** del error ni el **modo** de respuesta |
| Recuperar | Débil | 62,5 % siempre elegir entre opciones (y la escalera de Verben empieza eligiendo); con frecuencia regla y traducción visibles | Poca recuperación sin pistas fuera de Verben, Satzbau y el modo Escribir global |
| Corregir | Parcial | Respuesta correcta + la tuya + explicación + regla + «Volverá a salir» | Sin diagnóstico por distractor; reglas que a veces contradicen el ejercicio (P0-1) |
| Consolidar | Parcial | Reintento a 3 ítems; repaso espaciado; bloques para habilidades nuevas | El reintento y el repaso traen **la misma frase**; sin series de un solo molde |
| Verificar | Débil | «Dominado» = repasado con éxito 2 veces; rescate a 16 h | No se verifica autonomía (sin ayuda, produciendo) ni transferencia (otra frase) |
| Adaptar | Parcial | Peso por debilidad del módulo/casilla; escalera de Verben por dominio | No adapta según el modo ni el tiempo; la cápsula se retira por tipo, no por evidencia de autonomía |

**Veredicto:** hoy la app funciona como una **colección de ejercicios bien hecha con un buen motor de repaso**, no todavía como un **sistema cerrado de automatización**. Las piezas del sistema existen por separado (escalera, latencia, tipos de error, rescate diferido, filtro por ids), pero no se hablan entre sí.

### Hallazgos clave del sistema (con evidencia)
1. **El tiempo de respuesta se mide y se tira.** `engine.js` guarda `lt` (media) y `fd` (días con acierto rápido) y expone `engine.dominado()` y `engine.latencia()`, pero ninguna pantalla los usa, y la calificación del repaso llama `SRS.gradeFor(…, usedAlmost, false)` con «rápido» siempre falso. **[Inspección]** El principio P1 de DISEÑO («dominado = acierto + rapidez en ≥ 3 días») no se aplica.
2. **El modo de respuesta no se registra.** `recordFirst` no guarda si fue elección, bloques, letras, fichas o escritura. **[Inspección]**
3. **Las ayudas no se registran.** Ni la cápsula abierta, ni la tabla completa, ni la traducción visible cambian la nota. **[Inspección]**
4. **Unidad de repaso = ítem** salvo Verben y Artikel con lema (`items.js` `normalizeItem`). Por eso el repaso de una pieza repite la misma frase. `chooseVariant` (que ya prefiere la variante menos vista) **sólo trabaja si la unidad tiene varias variantes**. **[Inspección]**
5. **La rampa sube con ítems memorizados.** Simulación de Präpositionen: A1→A2 el día 10 y A2→B1 el día 19, habiendo visto 134 de 733 ítems. **[Ejecución, con alumno simulado que mejora por exposición al mismo ítem: es la hipótesis de memorización, no una medición de Jorge]**
6. **El Viaje combinado diluye.** 30 días simulados: ~70 habilidades distintas, la mayoría con < 15 intentos al mes. **[Ejecución]**
7. **Rescate de errores bien pensado.** Un error sólo sale de «Mis errores» si se acierta ≥ 16 h después del último fallo: es recuperación diferida de la corrección, exactamente lo que pide D17. **Mantener.** **[Inspección]**

---

## 5. Auditoría lingüística

Método: escaneo automático de los 15.270 ítems activos y de las 245 cápsulas visibles (`content/lecciones-v1/reglas.json`); revisión manual de ~150 ítems. **Revisión hecha por un modelo, no por una persona nativa.**

### 5.1 Errores críticos (enseñan algo incorrecto)
| # | Ubicación | Original | Problema | Corrección |
|---|---|---|---|---|
| L1 | `content/praepositionen/praepositionen.json`: `gx-prep-wahl-001…008`, `gx-prep-artikel-001…006`, 21 de `verb-praeposition-artikel` (35 ítems); selección en `src/ui/dgui-rules.js` `pickCapsule` (toma el primer `conceptId` con regla: `cs:t22`) | `Ich gehe nie ohne ___ Schlüssel aus dem Haus.` → antes de responder: **«Regla · Preposiciones frecuentes que piden Dativ»** | Regla contraria al ejercicio (ohne = Akkusativ) mostrada **antes** de responder | Cápsula según el caso real del ítem (Akk: «durch, für, gegen, ohne, um → siempre Akkusativ»); prueba que cruce el caso de la explicación con el de la cápsula |
| L2 | `content/deklination/deklination.json` `genitiv-prep` (12 ítems; 7 femeninos o plurales) | `Trotz ___ Kälte schwimmen sie.` → cápsula «5.2 · GENITIV M/N · normalmente -(e)s» | Regla de masculino/neutro en un femenino | Cápsula de Genitiv general («des + -(e)s en m./n.; der en f. y plural») o elegirla según el género |
| L3 | `content/satzbau/trampas.json` (explicación «Wohin? (movimiento) → Akkusativ.»); cápsulas en `reglas.json` | «¿Cuál es correcta? Ich lege das Buch auf den Tisch / auf dem Tisch» → «Wohin? (movimiento) → Akkusativ» | Repite la simplificación «movimiento = Akkusativ» que el propio proyecto corrigió en el giro (`Ich laufe im Park` es movimiento y va en Dativ) | «Wohin? (hacia dónde va algo) → Akkusativ» |
| L4 | `src/ui/dgui-fmt.js` `F.rich`/`genderBadge` (se aplica a enunciados, opciones y respuestas) | `an ●der Wand`, `◆Die Kinder`, `Das ist das Auto ●der Mutter` | El color/forma de género sale de la palabra escrita: «der» femenino en Dativ/Genitiv = azul masculino; «die» plural = femenino. Estimación por escaneo: ≥ 82 respuestas con «der» no masculino y ≥ 22 con «die» plural, más los enunciados | Colorear sólo cuando el género se conoce por el sustantivo (dato del ítem) o usar el color del **caso** tras responder; nunca el género por la forma |

### 5.2 Errores importantes (no críticos)
| # | Ubicación | Problema | Propuesta |
|---|---|---|---|
| L5 | `content/lecciones-v1/reglas.json` (cápsulas visibles) | **Jerga** en 63 campos visibles: «**MEMORY:** El trigger elige el caso. Esta cheat sheet…», «ADUSO», «arquitectura», «Hauptsatz». CLAUDE.md la prohíbe | Reescribir esas 63 líneas en español llano o no mostrar la cápsula (B11) |
| L6 | Ítems migrados de la v1 (Artikel, pares Wo/Wohin, Wortschatz) | **Español de España**: coche (16), autobús (13), chaqueta (14), móvil (11), gafas (7), zumo, manta, nevera, camarero, jersey; «vosotros» como glosa de «ihr» | auto, bus, chaqueta→chaqueta/parka según el caso, celular, lentes, jugo, frazada, refrigerador, garzón, chaleco; «ihr» = «ustedes (de confianza)» (B11) |
| L7 | `content/moldes/ejercicios-donde.json` (frases «wo») | `Ich bin in dem Café`, `in dem Park`: gramatical pero no natural; choca con D04 (im/am) | Usar la forma natural (`im Café`, `am Fenster`) y practicar la contracción como parte del molde; la forma larga, sólo en la explicación |
| L8 | Piezas (`content/preposiciones/ejercicios.json`) | Distractores que también son alemán correcto y sólo se descartan por la pista española: `Ich stelle das Fahrrad hinter das Haus`, `Der Brief liegt vor/hinter den Büchern`. La revisión de T10 estimó ~57 % de frases con más de una opción posible | Que el contexto alemán decida sin la traducción, o aceptar todas las válidas (`accept`) (B06) |
| L9 | Distractores generados (`dgui-variants.js` `pluralChoice`, pasado/moldes) | **Formas inexistentes** como opciones: `Satzn`, `Satzer`, `Kaufhausnen`, `gekaufen`, `gebleibt`, `bin war`, `bin putzend` | Distractores = errores reales y plausibles (`Sätzen`, `gekauft` vs `kaufte`); una forma absurda no entrena la decisión y se descarta sin pensar (B08) |
| L10 | Explicaciones | Terminología mezclada: «dativo/acusativo» (explicaciones v1 y etiquetas de caso en `dgui-fmt.js`) junto a «Dativ/Akkusativ» (v2) | Unificar en «Dativ / Akkusativ / Nominativ / Genitiv» (B11) |

### 5.3 Mejoras de precisión y estilo
- `content/preposiciones/leccion.json`: «con tiempo, siempre Dativ» sirve en A1–A2 (`am Montag`, `im Mai`, `vor einer Woche`), pero `über das Wochenende` (A2) es Akkusativ. Matizar: «con tiempo casi siempre Dativ (am, im, vor)».
- 6 lecciones de más de 75 palabras y 2 ejemplos repetidos entre lecciones (auditor del proyecto).
- `BIC → die` (género): Duden admite «der» y «die» → aceptar ambos o quitar el ítem. **[Hipótesis: revisar otras siglas]**
- `pas-siete`: «al hablar va solo en Präteritum» es una buena regla práctica, pero «solo» es absoluto; «casi siempre» es más exacto.
- En la muestra revisada, las frases alemanas de la v2 son correctas y naturales en general (por ejemplo, `Wir übernachten bei meiner Oma`, `Ich danke meiner netten Lehrerin`, `Leider müssen wir am Samstag wegen des Regens das Fest absagen`), y las traducciones están en español de Chile.

---

## 6. Auditoría UX, product delight y solution design

### Lo que funciona y hay que conservar
- Inicio claro: un botón principal, tamaño de sesión, nivel, Toques/Escribir, módulos. «Seguir: …» retoma la última sesión con un toque.
- Controles abajo, opciones grandes, «No sé» siempre a mano, «Ver regla» tras fallar, atajos de teclado para casa.
- Feedback inmediato con tu respuesta tachada y la correcta; avance automático con pausa; audio del modelo (🔊) opcional.
- Funciona sin red; avisa si no puede guardar; copia de seguridad con suma de comprobación.

### Problemas vinculados con el aprendizaje
| Problema | Evidencia | Efecto | Propuesta |
|---|---|---|---|
| Pantalla previa recargada | Captura `mix-02-q`: enunciado + cápsula de regla + nota «Regla visible mientras la aprendes» antes de responder; en Piezas, traducción + pista | Carga visual y la respuesta servida (D20, D22) | B06: regla y traducción **a pedido** tras las primeras apariciones |
| La sesión crece | «7/26» en una sesión de 20 (reintentos) | En el tren, 10 pueden ser 14–16: se pierde el control del tiempo | B12: los reintentos cuentan dentro del tamaño elegido, o el contador muestra «10 + 3 repasos» |
| Progreso con métricas de actividad | «Mi progreso»: racha, ejercicios por día, % de aciertos, «dominados» del repaso | No muestra si Wo/Wohin o el caso están mejorando | B13: progreso por dificultad (tras B03) |
| Colores de género engañosos | P0-2 | Aprendizaje incorrecto | B02 |
| Letra mínima de 12 px | El auditor bajó su mínimo de 14 a 12 px (decisión de Jorge, opción B) | Legibilidad en el tren con sol **[Hipótesis]** | Verificar en el Pixel; subir los textos de ayuda a 14 px si cuesta leerlos |

### Deleite
- **Bueno y alineado:** «Rescatada: la fallabas antes» y «Rescataste N ejercicios que fallabas» celebran exactamente lo que importa (superar un error recurrente). Racha con perdón, sin castigo.
- **Falta:** el momento «esto ya me sale solo». Cuando exista B03, el resumen puede decir: «Wo/Wohin: 8 de 8 sin ayuda, en frases que no habías visto». Ese es el deleite pedagógico que pide el framework, y no requiere animaciones.

### Solution y service design
- **Incoherencia de contenido:** las lecciones nuevas de la v2 (cortas, en español de Chile, sin jerga y revisadas) quedaron escondidas en Consulta → Lecciones, y la sesión muestra las cápsulas de la v1 (con jerga y con las reglas equivocadas de L1–L2). `docs/PLAN.md` (F4) dice que `lecciones-v1` quedaría «sólo como material», pero `src/arranque.js` la carga para las cápsulas. **[Inspección]**
- **Datos que se pierden:** `meta.tipos` viaja en 2.388 ítems de la v2 y el motor lo descarta (`normalizeItem` no lo copia). **[Inspección]**
- **Documentos desfasados:** `docs/DISENO.md` (P1, P4–P7, modos Sprint/Moldes/Hablar/Mazo) describe un producto que ya no está en pantalla. Un implementador puede creer que esas funciones existen. **[Inspección]**
- **Solapamiento en Präpositionen:** el módulo junta 13 habilidades de dos generaciones (piezas v2, `praep-wahl` v1, moldes v2, `wechsel-*` v1, verbos con Dativ v2…). No es un error, pero hace que una sesión de módulo sea un mosaico (D20).
- **Consulta duplica Mein Heft:** grupos «A1 · gramática», «A2 · hoja», «B1 · hoja», «Clases», «Biblioteca». Mein Heft ya cubre la teoría (ecosistema): conviene que el Gym se quede con las lecciones de 30 s.
- **Coste de mantenimiento razonable:** contenido generado por scripts (`tools/gen-*.js`) con pruebas de reproducibilidad. Las recomendaciones de este informe se apoyan en esos generadores.

---

## 7. Análisis de alcance

| Funcionalidad / propuesta | Decisión | Motivo |
|---|---|---|
| Motor de repaso espaciado + cola de errores con rescate a 16 h | **Keep** (mejorar con B03/B04) | Núcleo de la retención (D17, D21) |
| Escalera de ayudas de Verben (elegir → bloques → letras) | **Keep** y **extender** a piezas, artículos y adjetivos | Ya implementa asistida → autónoma (D22) |
| Fichas de Satzbau (construir la frase) | **Keep**, **Improve** (fichas distractoras, B09) | Producción real (D09, D18) |
| Modo Escribir (interruptor global) | **Improve** → paso por unidad (E1) | Hoy es todo o nada |
| Cápsula de regla automática antes de responder | **Simplify** | Sólo en las primeras apariciones y siempre la regla correcta; después, a pedido |
| Tablas de Deklination que se retiran | **Keep** | Andamiaje que se retira |
| Mapa de errores | **Improve** (por causa, B05) | D21 |
| «Mis errores» | **Keep** | D21 |
| Tiempo de respuesta (medido, sin uso) | **Improve** (B03) | P1 de DISEÑO; complementario a precisión y autonomía |
| «Mi progreso» | **Improve** (B13) | Métricas de aprendizaje, no de actividad |
| Racha con perdón y logros sobrios | **Keep** (no ampliar) | Deleite sin dependencia |
| Mis palabras / Mis frases | **Keep** | Personal, bajo costo, transferencia |
| Viaje combinado como botón principal | **Improve** (B12) | Que mezcle lo que toca repasar y las debilidades, no todo |
| «Mezcla de temas / enfoques» (DISEÑO §8, sin implementar) | **Merge** con B07 | Misma necesidad: practicar un foco |
| Consulta: Lecciones de 30 s | **Keep** | Recordatorio justo a tiempo |
| Consulta: hojas A1/A2/B1, «Clases», «Biblioteca» | **Simplify / Merge** con Mein Heft | Duplica la herramienta de teoría |
| Cuestionario de pronunciación (38 ítems de acento) | **Out of scope** (sacarlo de la mezcla por defecto; decide Jorge) | Pronunciación especializada está fuera del alcance |
| Sprechen (repetir en voz alta, apagado por defecto) | **Keep apagado** | Útil pero secundario; no ampliar |
| Gramática B1 (Passiv, Konjunktiv II, Plusquamperfekt) | **Keep** | Objetivo B1 |
| «Más allá del B1» (693 palabras, apagado) | **Keep apagado** | No estorba |
| Reconocimiento de voz, conversación, simulacro TELC, módulos de Hören/Lesen | **Out of scope** | Otros componentes del ecosistema |
| Gamificación (puntos, ligas, avatares, confeti por todo) | **Out of scope** | Compite con el aprendizaje |
| Umbral de «rápido» calibrado con datos reales | **Experiment** (E2) | Necesita datos de Jorge |

---

## 8. Auditoría del diseño instruccional (progresión en 7 pasos)

Pasos: 1 recordar la regla · 2 decisión aislada · 3 contraste de lo que se confunde · 4 recuperar sin ayudas · 5 integrar con otras decisiones · 6 contexto nuevo · 7 recuperar tras un intervalo.

| Dificultad | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| D03 Wo/Wohin | ✔ (lección en Consulta, cápsula) | ✔ moldes | ✔ pares mínimos | ✖ (sólo con «Escribir» global) | ✖ | ◐ (pocas frases por marco) | ◐ (misma frase) |
| D01/D02 Preposición + caso | ✔ | ✔ piezas | ✖ (los distractores no son los choques del español) | ✖ | ◐ (pieza = prep + caso) | ✖ | ◐ |
| D09/D12 Orden y conectores | ✔ | ✔ Clasificar/Mover | ◐ moldes de conectores | ✔ fichas | ◐ | ◐ | ◐ |
| D05 Artículos | ✔ | ✔ | ◐ | ✖ | ◐ | ◐ | ◐ |

### Ejercicios mejorados (ejemplos concretos)

**E-1 · Preposición «a» del español (D02, D19) — distractores que la traducción NO resuelve**
- **Enunciado** (sin traducción visible; botón «Ver en español» que queda registrado como ayuda): `Morgen fliege ich ___ Wien.`
- **Respuesta:** `nach Wien`. **Variantes válidas:** ninguna.
- **Distractores:** `zu Wien` (calco de «a»), `in Wien` (lugar, no destino), `nach dem Wien` (artículo de más).
- **Pista** (sólo si la pide): «¿Ciudad o país sin artículo? ¿Persona? ¿Edificio al que entras?».
- **Feedback** según lo elegido (usa `meta.tipos`):
  - `zu Wien` → «Ciudades y países sin artículo: **nach** (nach Wien). «zu» es para personas y lugares con artículo: zur Ärztin, zum Bahnhof».
  - `in Wien` → «Así dices dónde estás (wo). Para el destino de una ciudad: nach Wien».
- **Consolidación:** serie de 8 del mismo molde con destinos que alternan ciudad, persona y edificio: `Nach der Arbeit gehe ich ___ Ärztin.` → `zur`; `Ich steige ___ Bus.` → `in den`; `Am Freitag fahren wir ___ Spanien.` → `nach`.
- **Criterio observable:** 8/8 en la serie y, ≥ 2 días después, 3/3 en frases nuevas **sin abrir la traducción**.

**E-2 · Wo/Wohin integrado (D03 + D05 + D09 + D18) — fichas con distractoras**
- **Enunciado:** «Mañana llevo la bicicleta al sótano.» Arma la frase.
- **Fichas:** `Morgen` · `bringe` · `ich` · `das Fahrrad` · `in` · `den` · `Keller` · `.` + **distractoras** `dem` · `bringst`.
- **Respuesta:** `Morgen bringe ich das Fahrrad in den Keller.` **Variante válida:** `Ich bringe morgen das Fahrrad in den Keller.`
- **Feedback:** si usa `dem` → «Llevas algo hacia un lugar (wohin) → Akkusativ: der Keller → den Keller». Si deja `ich bringe` tras `Morgen` → «Empezaste con Morgen: el verbo va 2.º → Morgen **bringe** ich…».
- **Consolidación:** el mismo molde con otro verbo y otro caso: `Heute steht das Fahrrad im Keller.` (wo → Dativ, contracción).
- **Criterio:** 3 de 3 frases integradas correctas en dos días distintos.

**E-3 · Conector elegido por el orden del verbo (D12 + D09) — reemplaza a Clasificar trivial**
- **Enunciado:** `Ich bleibe heute zu Hause, ___ ich bin krank.`
- **Respuesta:** `denn`. **Distractores:** `weil` (pediría «weil ich krank bin»), `deshalb` (pediría «deshalb bin ich…»).
- **Pista:** «Mira dónde quedó el verbo después del hueco».
- **Feedback** (`weil`) → «Con weil el verbo se va al final: …, weil ich krank **bin**. Aquí «ich bin» deja el verbo en su lugar → **denn**».
- **Consolidación:** la misma idea en las 3 versiones, eligiendo la frase correcta para cada conector; después, fichas.
- **Criterio:** ≥ 90 % en 12 ítems mezclados con weil/denn/deshalb/trotzdem/obwohl.

**E-4 · Negación (D13) — molde nuevo con formato existente**
- `Das ist ___ guter Film.` → `kein` · `Der Film ist ___ gut.` → `nicht` · `Ich habe heute ___ Hunger.` → `keinen`.
- **Distractores:** kein / keinen / nicht (y keine cuando corresponde).
- **Feedback** → «kein niega un sustantivo con «ein» o sin artículo (y se declina: keinen Hunger); nicht niega el resto (gut, heute, kommen)».
- **Criterio:** 10/12 en serie y 3/3 tras 2 días.

**E-5 · Hora (D15) — choque típico del hispanohablante**
- `Es ist halb acht.` → **7:30** (no 8:30). Distractores: 8:30, 7:15, 8:15.
- **Feedback** → «halb acht = la mitad *hacia* las ocho = 7:30».
- **Criterio:** 8/8 sin error de «halb» en dos días distintos.

---

## 9. Backlog accionable (agrupado por causa raíz)

> Esfuerzo: Bajo (≤ 1 sesión), Medio (1–3 sesiones), Alto (> 3). Confianza: en el diagnóstico.

### B01 · P0 · Reglas visibles que contradicen el ejercicio
- **Dificultades:** D01, D02, D03, D07.
- **Evidencia:** L1–L3 (§5.1). `dgui-rules.js` `pickCapsule` toma el primer `conceptId` con regla (`cs:t22` en ítems de Akkusativ).
- **Impacto:** la regla que Jorge lee *antes* de responder le enseña lo contrario.
- **Recomendación:** (1) mapa explícito ítem → cápsula para preposiciones según su caso real (Akk / Dat / dos vías / Genitiv) y para Genitiv según el género; (2) corregir la explicación de la trampa «movimiento»; (3) prueba de contenido que compare el caso de cada ítem con el de su cápsula.
- **Ejemplo:** `ohne ___ Schlüssel` → cápsula «durch, für, gegen, ohne, um: siempre Akkusativ».
- **Esfuerzo:** Bajo. **Confianza:** Alta. **Dependencias:** ninguna.
- **Aceptación:** 0 ítems cuya cápsula nombre un caso distinto del de su explicación (prueba automática); ningún texto visible con «movimiento → Akkusativ».
- **Validación:** la prueba falla con los datos de hoy (35 + 7 + 1) y pasa después.

### B02 · P0 · Color de género según la forma del artículo
- **Dificultades:** D05, D06, D07.
- **Evidencia:** L4; capturas `praepositionen-00-fb` (`an ●der Wand`) y `praepositionen-07-q` (`◆Die Kinder`); el comentario de `dgui-fmt.js` ya lo reconoce como limitación.
- **Impacto:** asocia «Wand» y «Kinder» a géneros falsos, en los ejercicios cuyo objetivo es justamente el género y el caso.
- **Recomendación:** colorear con el símbolo de género **sólo** el artículo en Nominativo singular cuyo sustantivo tiene género conocido (de `meta.genero`, del lema o de la lista de sustantivos de `content/genero`). En el resto: sin color de género; tras responder, color de **caso** (ya existe `caseBadge`).
- **Esfuerzo:** Bajo-medio. **Confianza:** Alta.
- **Aceptación:** prueba de pantalla: `an der Wand` no muestra la clase `g-der`; `Die Kinder` no muestra `g-die`; `der Tisch` sí muestra `g-der`.

### B03 · P1 · Evidencia de aprendizaje: registrar *cómo* se respondió y usarlo
- **Dificultades:** D17, D22, D08, D16, D01, D05 (transversal).
- **Evidencia:** §4, hallazgos 1–3.
- **Impacto:** «dominado» puede significar «reconocido 3 veces con la regla a la vista».
- **Recomendación:** (1) `session.answer(resp, {mode, kind, ayudas})`: la interfaz informa el tipo de respuesta (`choice`, `ending`, `blocks`, `match`, `letters`, `tiles`, `text`) y las ayudas visibles (`capsula`, `tabla`, `traduccion`, `pista`); (2) el motor guarda por ítem `aut` (días distintos con acierto **autónomo** = sin ayudas y con respuesta construida: blocks, letters, tiles, text; o elección sin ayudas tras haber pasado la escalera) y el tiempo; (3) la nota del repaso: acierto con ayuda → 1 (difícil), autónomo → 2, autónomo y rápido (umbral por módulo) → 3; (4) **«Dominado» = acierto autónomo en ≥ 2 días distintos separados por ≥ 1 día, con ≥ 2 frases distintas de la misma unidad** (depende de B04), y el último intento correcto.
- **Niveles visibles** (para B13): Reconoce → Con ayuda → Sin ayuda → Lo retiene → Lo combina.
- **Esfuerzo:** Medio-alto (cambio de motor). **Confianza:** Alta. **Dependencias:** B04 para «frases distintas».
- **Aceptación:** pruebas de motor escritas **antes** (fallan hoy): un acierto con cápsula visible no suma a `aut`; tres aciertos en elección con ayudas no dan «dominado»; dos días autónomos con dos variantes sí. El progreso viejo sigue cargando (campos opcionales). Simulaciones con los umbrales intactos.
- **Validación:** tras 2 semanas de uso, comparar en los datos de Jorge la tasa de acierto autónomo diferido frente a la tasa en elección con ayuda.

### B04 · P1 · Repetición con variación: unidades por estructura, no por frase
- **Dificultades:** D17, D16, D18, D01, D02, D03.
- **Evidencia:** §4 hallazgo 4; simulación (134/733 ítems, máximo 12 repeticiones de la misma frase).
- **Recomendación:** permitir que un ítem declare `unidad` en los datos (p. ej. `molde:in-wohin`, `pieza:mit+Dat:m`, `verbo-dativ:helfen`), y que `items.js` la use como clave de unidad (hoy sólo Verben y Artikel con lema). `chooseVariant` ya elige la variante menos vista: el repaso de «mit + Dativ masculino» traerá otra frase. Ampliar variantes donde hay pocas (verbos con Dativ: de 2 a 4–6 frases por verbo).
- **Ejemplo:** el repaso de `pz-mit-dem-computer` puede traer `Ich fahre mit dem Bus`, `Ich schreibe mit dem Kugelschreiber`.
- **Esfuerzo:** Medio. **Confianza:** Alta. **Dependencias:** ninguna (habilita B03).
- **Aceptación:** prueba de motor: con `unidad` común, dos repasos seguidos de la unidad traen ítems distintos si existen; sin `unidad`, comportamiento idéntico al de hoy. Simulación: el número de frases distintas vistas en 30 días sube y el máximo de repeticiones de una misma frase baja.

### B05 · P1 · Feedback que diagnostica el error elegido
- **Dificultades:** D21, D01, D02, D05, D03.
- **Evidencia:** `meta.tipos` en 2.388 ítems de la v2, descartado en `normalizeItem`; 210/214 piezas sin caso en la explicación; el mapa de errores es por tema.
- **Recomendación:** (1) `normalizeItem` conserva `meta.tipos` (solo lectura); (2) `evaluate` ya devuelve `distractor` en modo táctil → la interfaz muestra **una línea** por tipo: *otra preposición* (««para» con destino de persona → zu»), *caso* (««von» pide Dativ: meine → meiner»), *género* («Heizung es femenino: der Heizung»), *wo/wohin*, *orden*; (3) registrar el **tipo** de error (`st.tags['tipo:caso']`…) además del tema, para que el mapa de errores diga «fallas más el caso que la preposición».
- **Esfuerzo:** Medio. **Confianza:** Alta. **Dependencias:** ninguna.
- **Aceptación:** e2e en jsdom: elegir `von meine Mutter` muestra una línea con «Dativ» y «meiner»; elegir `mit meiner Mutter` muestra la línea de preposición. Cada línea ≤ 3 líneas. El mapa de errores lista causas.
- **Validación:** ¿baja la reaparición del mismo **tipo** de error en 2 semanas?

### B06 · P1 · Ayudas a pedido y distractores que exigen decidir
- **Dificultades:** D19, D22, D02, D20.
- **Evidencia:** traducción + pista visibles en Piezas (214), Género, Pasado, Verbos con Dativ; cápsula automática en 8.461 ítems; distractores de significado distinto.
- **Recomendación:** (1) **traducción a pedido**: visible en las 2 primeras apariciones de la unidad; después, botón «Ver en español» (cuenta como ayuda, B03); (2) quitar la «Pista: «…»» cuando repite la traducción; (3) cápsula automática sólo en las 2 primeras apariciones de la unidad (no por tipo de error) y siempre la correcta (B01); (4) en Piezas, regenerar distractores con los **choques del español**: para «a» → nach/zu/in; para «en» → in/an/auf; para «de» → von/aus; manteniendo un distractor de caso.
- **Esfuerzo:** Medio (generador + interfaz). **Confianza:** Alta en el diagnóstico, media en el efecto.
- **Aceptación:** en la 3.ª aparición de una unidad no se ve la traducción sin tocar; en ≥ 80 % de las piezas al menos 2 distractores comparten significado aproximado en español con la respuesta (prueba del generador); `revisor-contenido` aprueba una muestra.
- **Riesgo:** frustración si se retira demasiado pronto → empezar con «2 apariciones» y ajustar con Jorge.

### B07 · P1 · Práctica focalizada → intercalada («Entrenar un punto»)
- **Dificultades:** D20, D03, D01, D09, D12.
- **Evidencia:** sin forma de practicar una sola habilidad; P4 de DISEÑO perdido; el diseño de DISEÑO §8 no está implementado.
- **Recomendación:** el planificador acepta `{kind:'module', skills:[…]}` (filtro por `skillId`) o se reutiliza `kind:'ids'`. Una entrada nueva en el inicio, **«Entrenar un punto»**, con pocas opciones fijas y ligadas a las dificultades de Jorge: *Wo / Wohin* · *Preposición + caso* · *Verbo 2.º / al final* · *Artículos y caso* (enfoques como datos, `content/enfoques.json`). Cada entrenamiento = **8 del mismo molde → 8 del molde que se confunde → 12 mezclados**.
- **Esfuerzo:** Medio. **Confianza:** Alta. **Dependencias:** B04 (variedad dentro del molde).
- **Aceptación:** e2e: «Wo / Wohin» produce 28 ítems con la estructura 8/8/12 y sólo de esas habilidades; el inicio sigue cumpliendo la auditoría de UX (390×844, ≥ 48 px).
- **Validación:** precisión autónoma en la mezcla de 12 frente a la del bloque de 8.

### B08 · P1 · Quitar atajos de formato (Orden y distractores implausibles)
- **Dificultades:** D09, D12, D06.
- **Evidencia:** Clasificar: 61 de 62 «al final» empiezan con un subordinante en minúscula; Mover: las 268 opciones siguen el mismo patrón (V2 / V3 / verbo final); formas inexistentes como distractores (L9).
- **Recomendación:** (1) reemplazar Clasificar por E-3 (conector elegido por el orden) o usar la oración compuesta completa con la parte a juzgar marcada; incluir casos difíciles (`denn`, `deshalb`, `trotzdem`, `seit`/`bis` como preposición frente a conjunción); (2) en Mover, distractores con los errores reales del hispanohablante (`Am Montag ich habe…` sí, el de verbo final no siempre) y el paso a **fichas** cuando la unidad ya se reconoce; (3) distractores de plural y participio sólo con formas reales o errores plausibles.
- **Esfuerzo:** Medio. **Confianza:** Alta.
- **Aceptación:** en Clasificar ya no se puede responder bien > 70 % mirando sólo la primera palabra (prueba sobre el banco); ningún distractor fuera de una lista de formas plausibles (prueba del generador).

### B09 · P2 · Ejercicios de integración (varias decisiones en una frase)
- **Dificultades:** D18, D03, D09, D08.
- **Recomendación:** fichas con **distractoras** (E-2) en un subconjunto de frases de Satzbau y Moldes: el ítem `order` admite `tiles_extra` que la vista mezcla y que el evaluador ignora si no se usan (la comparación ya es por texto unido).
- **Esfuerzo:** Medio. **Dependencias:** B03 (para contar «lo combina»).
- **Aceptación:** validador: `tiles_extra` nunca forma otra respuesta aceptada; e2e de un ítem integrado.

### B10 · P2 · Huecos de cobertura con formatos existentes
- **Dificultades:** D13, D15, D04, D10, D11, D14.
- **Recomendación** (con los generadores de moldes, sin módulos nuevos): negación nicht/kein (E-4), hora y fecha (E-5), modal + infinitivo al final, separable con inversión (`Morgen stehe ich früh auf`), contracciones naturales en los moldes «wo» (`im Café`, `am Fenster`) y contraste `zum/zur/ins/im`.
- **Esfuerzo:** Medio. **Confianza:** Media (prioridad según lo que Jorge sienta difícil hoy).
- **Aceptación:** ≥ 24 ítems por molde nuevo, una sola respuesta válida, `revisor-contenido` aprobado, en NFC.

### B11 · P2 · Limpieza del texto visible
- **Dificultades:** D20 (claridad), calidad lingüística.
- **Recomendación:** reescribir las 63 líneas de jerga de las cápsulas (o dejar de mostrar esas cápsulas cuando haya una lección v2 equivalente); español de Chile en los ítems de la v1 (L6); unificar la terminología de casos (L10). Extender `audit-contenido` a `reglas.json` y a los ítems de la v1 (hoy audita sólo lo publicado de la v2).
- **Esfuerzo:** Medio. **Aceptación:** el auditor da 0 hallazgos de jerga y de léxico de España sobre **todo** lo que la app muestra.

### B12 · P2 · Viaje combinado y tamaño de sesión
- **Dificultades:** D20, D17.
- **Recomendación:** el Viaje combinado elige entre las unidades vencidas, los errores y las 2–3 casillas más débiles (ya hay pesos por debilidad), y como máximo 4–5 habilidades por sesión de 10; los reintentos cuentan dentro del tamaño elegido (o el contador lo dice: «10 + 3 repasos»).
- **Esfuerzo:** Bajo-medio. **Riesgo:** simulaciones de variedad (`ui-variedad`) → no relajar umbrales; si chocan, parar y explicar.

### B13 · P2 · «Mi progreso» por dificultad
- **Dependencias:** B03.
- **Recomendación:** una fila por foco (Wo/Wohin, Preposición + caso, Artículos, Verbo 2.º/final, Conjugación, Vocabulario) con el nivel Reconoce → Con ayuda → Sin ayuda → Lo retiene → Lo combina, y «errores que volvieron» frente a «rescatados». La racha y la semana pasan a segundo plano.
- **Aceptación:** e2e con progreso sembrado muestra los niveles correctos.

### B14 · P2 · Coherencia documental y de diseño
- **Recomendación:** actualizar `docs/DISENO.md` con lo que existe hoy y lo que se reactivará (P1, P4, P6, P7) según este backlog; decidir si las lecciones v2 reemplazan a las cápsulas v1 en sesión (recomendado: lección v2 corta como cápsula de la unidad cuando exista).
- **Esfuerzo:** Bajo.

### B15 · P3 · Pulidos
- Lección de preposiciones («con tiempo, casi siempre Dativ»), 6 lecciones > 75 palabras, 2 ejemplos repetidos, `BIC`, «solo» → «casi siempre» en `pas-siete`, letra de 12 px verificada en el Pixel, sacar el cuestionario de pronunciación de la mezcla por defecto (decide Jorge).

### Experimentos
- **E1 · Paso automático de Toques a construir/escribir por unidad:** cuando una unidad tiene 2 aciertos autónomos en elección, la siguiente aparición pide bloques o letras (como la escalera de Verben). Medir: frustración (abandonos de sesión) y acierto diferido. Depende de B03.
- **E2 · Umbral de «rápido» por módulo con datos reales:** usar el percentil 25 de los tiempos de Jorge por módulo (la función de T5c existió; se eliminó en el giro) para la nota 3 del repaso. Sólo después de 2 semanas de datos.

**Dependencias:** B01, B02 → independientes (hacer primero). B04 → habilita B03 y B07. B03 → habilita B13, E1, E2 y la parte «lo combina» de B09. B05 es independiente. B06 usa B03 para registrar las ayudas, pero su parte (4) (distractores) es independiente.

---

## 10. Roadmap para la siguiente versión

| Paquete | Contenido | Tipo | Por qué en este orden |
|---|---|---|---|
| **0 · Correcciones imprescindibles** | B01, B02 | P0 | Enseñan algo incorrecto hoy; esfuerzo bajo |
| **1 · Variación y diagnóstico** | B04, B05 | P1 | Sin tocar la calificación: mejoran el repaso y el feedback con datos que ya existen |
| **2 · Evidencia de dominio** | B03 (+ registro de ayudas), luego B06 (1)–(3) | P1 | Cambio de motor con pruebas primero; base para todo lo demás |
| **🧪 Jorge prueba 1–2 semanas** | — | — | ¿Le sale más solo? ¿Molesta tener la traducción a pedido? |
| **3 · Foco y atajos** | B07, B08, B06 (4) | P1 | Reactivar el método (moldes en serie) con contenido sin atajos |
| **4 · Integración y cobertura** | B09, B10, B11 | P2 | Contenido con formatos existentes; requiere `revisor-contenido` |
| **5 · Progreso y sesión** | B12, B13, B14 | P2 | Mostrar el aprendizaje real, ya medible |
| **Opcional** | B15, E1, E2 | P3 / experimentos | Con datos de uso |

No todo debe implementarse ya: los paquetes 0–2 son los que cambian la naturaleza del producto (de colección de ejercicios a entrenador de automatización). Después, decidir con datos.

---

## 11. Implementation brief para Claude

> Documento autónomo. Entrégalo junto con el repositorio. No hace falta leer el resto de la auditoría.

### 11.1 Objetivo y límites
**Deutschraum Gym** convierte el alemán que Jorge ya conoce (A1→B1, hispanohablante de Chile) en uso **automático, preciso y duradero**. No es un curso, ni un libro de teoría (eso es Mein Heft), ni un simulacro TELC, ni un entrenador de conversación o pronunciación. Uso principal: Pixel 10 Pro en el tren, una mano, sesiones de 2–5 minutos.

### 11.2 Diagnóstico consolidado (en 6 líneas)
1. Dos errores enseñan algo incorrecto: cápsulas de regla que contradicen el ejercicio y colores de género tomados de la forma del artículo.
2. El motor no registra **cómo** se respondió (tipo de respuesta, ayudas, tiempo): «dominado» no distingue reconocer de producir.
3. Fuera de Verben/Artikel, la unidad de repaso es la frase: el repaso repite la misma frase.
4. El feedback no usa el tipo de distractor (`meta.tipos`) que ya está en los datos.
5. Traducción, pista y regla visibles antes de responder resuelven la decisión.
6. No se puede practicar un solo punto en serie (8 → 8 → 12).

### 11.3 Cambios prioritarios, en orden (una tarea por rama y PR)
**T-A · P0 · Cápsulas correctas** (`src/ui/dgui-rules.js`, `content/praepositionen/praepositionen.json`, `content/deklination/deklination.json`, `content/satzbau/trampas.json`)
- Para preposiciones: cápsula según el caso real de la preposición del ítem (Akk: durch, für, gegen, ohne, um, bis, entlang; Dat: aus, außer, bei, mit, nach, seit, von, zu, gegenüber; dos vías; Genitiv). Para Genitiv: regla general o según el género.
- Explicación de la trampa: «Wohin? (hacia dónde va algo) → Akkusativ».
- **Prueba primero:** `tests/capsulas-coherencia.test.js` recorre todos los ítems activos y falla si la cápsula nombra un caso distinto del de la explicación del ítem (hoy: 35 + 7 fallos).
- **Aceptación:** la prueba pasa; `npm test` en verde.

**T-B · P0 · Colores de género** (`src/ui/dgui-fmt.js`, sus llamadas en `dgui-app.js`)
- Insignia de género sólo cuando el artículo es Nominativo singular y el género del sustantivo se conoce por los datos; nunca deducido de la forma «der/die/das». Tras responder, si el ítem tiene caso, insignia de caso (ya existe).
- **Prueba primero** (jsdom): `an der Wand` y `Die Kinder` sin `g-der`/`g-die`; `der Tisch` con `g-der`.

**T-C · P1 · Unidades por estructura** (motor: `src/engine/items.js`; datos: generadores `tools/gen-*.js`)
- Campo opcional `unidad` en el ítem → `it.unit = módulo + '|' + unidad`. Sin `unidad`, igual que hoy.
- Generadores: `unidad` = molde + caso (moldes), preposición + caso + género (piezas), verbo (verbos con Dativ), terminación (género). Ampliar verbos con Dativ a 4–6 frases por verbo (contenido nuevo → `revisor-contenido`).
- **Prueba de motor que falle primero:** dos ítems con la misma `unidad` comparten estado de repaso y `chooseVariant` alterna entre ellos.

**T-D · P1 · Feedback por tipo de error** (`items.js` `normalizeItem` conserva `meta.tipos`; `dgui-app.js` `feedback()`)
- Con `evaluation.distractor` → `item.meta.tipos[distractor].t` → una línea de plantilla por tipo (`prep`, `forma`/caso, `genero`, `wo-wohin`, `orden`), ≤ 3 líneas, español de Chile, ejemplo alemán.
- Registrar además `tipo:<t>` en el mapa de errores.
- **Prueba primero:** e2e jsdom: `von meine Mutter` → línea con «Dativ» y «meiner».

**T-E · P1 · Evidencia de dominio** (motor: `engine.js`, `srs.js`; interfaz: `dgui-app.js`, `dgui-inputs.js`)
- `answer(resp, {mode, kind, ayudas:[…]})`; guardar por ítem `aut` (días con acierto autónomo, como `fd`).
- Autónomo = sin ayudas visibles y con `kind` ∈ {blocks, letters, tiles, text, ending} o elección sin ayudas en una unidad que ya pasó la escalera.
- Nota del repaso: con ayuda → 1; autónomo → 2; autónomo y ≤ umbral de su módulo → 3 (umbrales en `CFG`, por módulo).
- `engine.dominado(id)` = último intento correcto + `aut` en ≥ 2 días distintos (con ≥ 1 día entre ellos) + ≥ 2 ítems distintos de la unidad acertados de forma autónoma. «Mi progreso» usa esta definición.
- **Pruebas primero** (fallan hoy) y simulaciones con `sim/thresholds.js` **sin tocar**. Si una simulación cae, parar y explicar.
- Compatibilidad: campos nuevos opcionales; el progreso exportado antes se importa sin error (prueba).

**T-F · P1 · Ayudas a pedido** (`dgui-app.js` `promptNode`, `question`)
- Traducción y cápsula automáticas sólo en las 2 primeras apariciones de la unidad; después, botón «Ver en español» / «¿Por qué?», y su uso entra en `ayudas`.
- Quitar «Pista: «…»» cuando repite la traducción.

**T-G · P1 · «Entrenar un punto»** (`scheduler.js`: filtro `skills`; `content/enfoques.json`; `dgui-app.js`)
- 4 focos: Wo/Wohin · Preposición + caso · Verbo 2.º / al final · Artículos y caso. Serie 8 (molde A) → 8 (molde B que se confunde) → 12 (mezcla).
- e2e: estructura 8/8/12 con sólo las habilidades del foco; auditoría de UX en verde.

**T-H · P1 · Atajos** (`tools/gen-orden.js`, `tools/gen-piezas.js`, `dgui-variants.js`)
- Clasificar → ejercicio E-3 (conector por el orden del verbo). Mover → distractores reales, sin patrón fijo. Piezas → distractores con choques del español (a → nach/zu/in; en → in/an/auf; de → von/aus) + uno de caso. Plural/participio → formas plausibles.
- Pruebas del generador: ningún atajo por primera palabra (> 70 %); ningún distractor fuera de la lista de plausibles; una sola respuesta válida.

### 11.4 Ejemplos concretos
Usa E-1 a E-5 de §8 tal como están (enunciado, respuesta, distractores, pista, feedback, consolidación, criterio).

### 11.5 Comportamientos que hay que preservar
- Interfaz Modo Tren de la v1 (IIFE `globalThis.DGUI`, `src/arranque.js`); nada de volver a pantallas propias por modo.
- Rescate de errores a ≥ 16 h; reintento del fallo dentro de la sesión; cupos y rampa del planificador.
- Escalera de Verben; tablas que se retiran; avance automático; «No sé»; atajos de teclado en casa.
- IndexedDB con copia de seguridad (suma de comprobación); importación atómica; sin `localStorage` para progreso.
- Texto alemán en NFC; `lang="de"`; objetivos ≥ 48 px; contraste ≥ 4,5:1; `prefers-reduced-motion`.
- Racha con perdón y logros sobrios (no ampliar).
- Contenido sin recortar (si un umbral de tamaño estorba, se sube y se anota en `docs/ESTADO.md`).

### 11.6 Restricciones de UX y arquitectura
- Vanilla JS con módulos ES, sin frameworks ni build; contenido en JSON por tema; el service worker lo precachea.
- Inicio: como mucho 1 entrada nueva («Entrenar un punto»); la pantalla del foco con ≤ 4 opciones.
- Feedback ≤ 3 líneas; explicaciones en español de Chile (micro/bus, auto, celular, lentes, jugo, frazada); sin jerga («MEMORY», «trigger», «Satzklammer», «ADUSO»).
- Todo cambio de `src/engine/` empieza con una prueba que falla.

### 11.7 Pruebas necesarias
- Nuevas: coherencia cápsula-caso; colores de género (jsdom); unidad compartida (motor); feedback por tipo (e2e); evidencia autónoma y dominio (motor); compatibilidad de importación; ayudas a pedido (e2e); foco 8/8/12 (e2e); generadores sin atajos.
- De siempre: `npm test` completo (con simulaciones), `node tools/audit-contenido.js`, `node tools/audit-ux.js`, `node tools/check-pwa.js`.
- Contenido nuevo o reescrito → `revisor-contenido` y decirlo en el informe.

### 11.8 Riesgos de regresión
- Cambiar la nota del repaso altera los intervalos: las simulaciones (`sim/`) pueden caer → **no relajar umbrales**; ajustar el diseño o parar y explicar.
- Agrupar unidades reduce el número de unidades «nuevas»: revisar el cupo de nuevas y la rampa (mínimo de 12 unidades por nivel).
- Retirar la traducción puede frustrar en A1 → empezar con «2 apariciones», preguntar a Jorge en el 🧪.
- Datos de progreso existentes: los campos nuevos deben ser opcionales.
- `ui-variedad`: el foco 8/8/12 repite molde a propósito → limitar esa guarda a las sesiones mezcladas.

### 11.9 Lo que NO se debe incorporar
Reconocimiento de voz, conversación libre, simulacros TELC/Goethe, módulos de Hören/Lesen/Schreiben, entrenamiento de pronunciación, diccionario, puntos/ligas/avatares/confeti por defecto, notificaciones insistentes, cuentas o backend, nuevos módulos de gramática (todo entra como ítems de los 7 módulos y como moldes).

### 11.10 Cómo informar al terminar cada tarea
Marcar `docs/PLAN.md`, actualizar `docs/ESTADO.md` (qué se hizo, qué se verificó y cómo, qué NO: nada en el Pixel; la revisión de alemán la hace un modelo), abrir el PR hacia `main` y escribir «tarea lista, cierra aquí». Modelo Sonnet, esfuerzo medium.
