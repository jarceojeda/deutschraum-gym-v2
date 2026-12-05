# Lo aprendido en la v1 (resumen, no copia)

La v1 (`jarceojeda/deutschraum-gym`) queda congelada como respaldo. De sus `docs/ESTADO.md` y `docs/AUDITORIA.md` se conserva esto:

## Decisiones del motor que siguen vigentes
- **Unidad de repaso = habilidad, no palabra** (`verben|lema|skill`, `artikel|lema|skill`); en el resto, el id del ítem.
- **Repaso espaciado** (variante SM-2): paso de aprendizaje de 1 h; sólo el primer intento puntúa; intervalo máximo 120 días.
- **Rampa A1→A2→B1 por tema** (70 % nivel actual · 20 % repaso fácil · 10 % reto); sube con ≥ 85 % de aciertos y evidencia suficiente.
- **Cola de errores:** un error sólo se rescata tras ≥ 16 h; tiene peso 0 durante la primera hora.
- **Evaluador:** exacto en NFC → mayúsculas → puntuación → transliteración ae/oe/ue/ss. **Nunca NFD.** Diéresis perdida = error.
- En modo táctil, `options` trae UNA sola forma válida; las demás válidas van en `accept`.

## Lecciones de la auditoría (A = datos, U = UX)
- A: los datos generados por script traen defectos cosméticos (espacio doble, «!.») y de lematización (`bewerben` sin «sich»); se corrigen al migrar (ver `docs/MIGRACION-INFORME.md`).
- A: filas con columnas alemán/español intercambiadas en vocabulario de clase: ya corregidas en la v1; vigilar al ampliar.
- U: contraste insuficiente en modo claro y en el aviso de éxito en oscuro; texto alemán sin `lang="de"` (TalkBack lo leía con voz española); textos de 11 px.
- Rendimiento: el HTML único llegó al 93 % del tope de 6 MB → la v2 carga por tema.
- Pendientes que la v1 dejó abiertos: puerta al B1 visible (R1), panel de progreso con datos reales (R2), cierre de sesión con celebración breve (R3).

## Pendientes del motor anotados en la revisión (no hechos)
Nota SRS 3 («fast») nunca se pasa; `masteredUnits` con `r ≥ 2`; `unitId` estable en datos (homógrafos); evaluar rampa si se mata la app antes de `finish()`; sanguijuelas; `importJSON` sin `reconcile`; escapes en regex de `text`; aviso de `memorySessions` > 12. Se atacan cuando una tarea los necesite (con prueba que falle primero).
