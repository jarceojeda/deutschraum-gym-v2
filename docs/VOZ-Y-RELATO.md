# VOZ Y RELATO · una sola voz, una sola historia

Las 4 fuentes (`fuentes/`) no se muestran como bloques separados: se **funden** en un solo relato con una sola voz. Quien use la app no debe notar «aquí habla el libro», «aquí las clases», «aquí el vocabulario». Este documento manda sobre el tono y la historia de todo texto nuevo (lecciones, feedback, ejemplos, frases de ejercicios).

## 1. La historia: «Un año en Leipzig»
Tú llegas a vivir y trabajar a Leipzig. La historia no se cuenta en capítulos aparte: **vive dentro de los ejemplos, las frases de los ejercicios y una línea de escena al abrir cada lección.** La columna vertebral son los 45 capítulos del mapa (`fuentes/mapa/capitulos.json`), en su orden:
- **Acto 1 · Llegar y quedarse (A1-00 … A1-16).** Primeros meses: presentarte, el café de la esquina, comer, la agenda, moverte por la ciudad, el primer trabajo, el tiempo libre, la casa, la familia, las compras, la salud, la ropa, el clima, las primeras vacaciones.
- **Acto 2 · Vivir aquí (A2-01 … A2-16).** La vida cotidiana: invitaciones, trenes, arriendo y convivencia, celular e internet, trabajo, libros, mascotas, tareas de casa, música y festivales, naturaleza, reparaciones y reclamos, montaña, amistad y conflictos, pueblo, proyectos.
- **Acto 3 · Quedarte de verdad (B1-01 … B1-12).** Estudios, teatro, voluntariado, viajes, migración e identidad, Navidad, historia de la ciudad, mercado laboral, inclusión, emprender, inventos, futuro.

**Reparto** (pocos, siempre los mismos; en los ejemplos aparecen por su nombre):
- **Lena** — compañera de trabajo y de curso. Habla rápido, te tutea. Aparece en lo informal (`du`).
- **Frau Weber** — vecina y arrendadora. Amable y directa; te trata de `Sie`. Aparece en la casa, lo formal y el Dativ.
- **Herr Yılmaz** — dueño del café de la esquina. Pedidos, precios, comida.
- **Tom** — colega de la oficina: horarios, tareas, reuniones.
- **Mamá** — por videollamada desde Chile: lo que contaste que hiciste (Perfekt).
**Tú** (`ich`) eres siempre el protagonista. Los lugares son reales y sobrios: Hauptbahnhof, S-Bahn, el café, la oficina, la casa de Frau Weber.

**Reglas del relato**
1. Una línea de escena (≤ 1 frase) abre cada lección: «Lunes, 8:10. Estás en la estación y Lena te escribe: ¿cómo vienes hoy?».
2. Los ejemplos y las frases de ejercicio usan el reparto y las voces **del capítulo** que corresponde a la competencia (ver `competencias.json` → `capitulos`).
3. Continuidad: una lección puede retomar algo anterior («Ayer Frau Weber te prestó el taladro…»). Sin sagas largas: cada pieza se entiende sola.
4. Nada de drama ni humor forzado. Cálido, concreto y breve.
5. **El relato nunca estorba a la práctica**: la frase de un ejercicio sigue siendo corta y natural; la escena es un adorno, no un texto que haya que leer.

## 2. La voz
- **Tú**, español de **Chile**, frases cortas, sin sermón ni reproche. El alemán va con `lang="de"` y siempre con traducción.
- Primero lo que hay que **hacer** (la pregunta que decide), después el porqué en una frase. Si hay una analogía con el español que ayude, úsala; si no, no la fuerces.
- Sin jerga heredada (MEMORY, Satzklammer, trigger, BAU ES UM, «arquitectura»…) ni etiquetas de origen (`GA-12`, `A1-06-01`, «Das Leben», «clase 12»). Los códigos viven sólo en los datos.
- Español de Chile también en los datos importados: `billete→pasaje`, `autobús→bus/micro`, `coche→auto`, `móvil→celular`, `ordenador→computador`, `piso→departamento`, `zumo→jugo`, `gafas→lentes`, `vosotros` no se usa.
- Plantilla de lección (≤ 4 frases de texto): **escena → regla/pregunta que decide → 2–4 ejemplos con traducción → error típico o contraste → (opcional) analogía.**
- Plantilla de feedback (≤ 3 líneas): **qué elegiste → por qué no (la pregunta que decide) → la forma correcta.**

## 3. Cómo se funden las cuatro fuentes
| Fuente | Qué aporta | Dónde aterriza |
|---|---|---|
| **Gramática (Das Leben)** | La regla y la forma correcta, el orden por capítulo | El «qué» de la lección y de la rutina de decisión |
| **Training (Grammatik aktiv)** | La competencia, el **patrón**, la evidencia («no traducir mecánicamente…»), los prerrequisitos y los umbrales de dominio | El orden de práctica, el error típico del feedback y la progresión |
| **Vocabulario** | Las voces de cada capítulo, con artículo y plural | Los ejemplos, los huecos y las frases de los ejercicios, en la escena correcta |
| **Clases** | Trucos y preguntas que funcionan («¿Wem?», «¿Wohin?»), analogías con el español, errores reales | El «cómo decidir» y la analogía; **reescritos con otras palabras**, nunca copiados |
Los cuatro se **mezclan en cada pieza de contenido**: una lección de Dativ saca su regla de la Gramática, su patrón del Training, sus palabras del capítulo, su truco de las Clases y su escena del relato.
**Cómo se comprueba la homogeneidad** (el `revisor-contenido` lo verifica): ninguna etiqueta de origen visible; mismo tono y plantilla en todas las lecciones; los ejemplos usan el reparto y las voces del capítulo; el español es de Chile; ninguna frase copiada de los libros, de las clases ni de los ejercicios de terceros.

## 4. Límites y honestidad
- Las fuentes citan *Das Leben* y *Grammatik aktiv* sólo como **mapa de cobertura**; no se reproducen sus textos ni ejercicios. `Clases_de_aleman_anon.md` es una transcripción de apuntes de clase (incluye ejercicios y soluciones): sirve de **consulta** y no se publica ni se copia.
- El vínculo teoría ↔ vocabulario ↔ competencia se hace por el **código de unidad** (A1-06…). Es lo que las fuentes declaran, pero no se verificó tema a tema contra los libros.
- La historia es una **propuesta**: nombres, reparto y actos pueden cambiarse antes de producir contenido en masa.
