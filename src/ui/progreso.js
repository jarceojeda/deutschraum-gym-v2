// Panel «Mi progreso» (T3): tiempo medio por tema, piezas dominadas (sólo con evidencia), piezas lentas, últimos Sprints y copia de seguridad.
import { progresoPorTema, piezasLentas } from '../piezas/progreso.js';
import { icono, chipCaso } from './visual.js';
import { agregar } from './dom.js';
import { sugerirRapido, MIN_RESPUESTAS } from '../piezas/calibrar.js';
import { segundos, leerHistorial, mejorMedia } from '../piezas/sprint.js';
import { exportar, importar, ErrorCopia } from '../storage/backup.js';

const fecha = (t) => new Date(t).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });

/** Descarga por defecto: un enlace temporal a un Blob. En las pruebas se inyecta otra. */
function descargarPorDefecto(win, nombre, texto) {
  const url = win.URL.createObjectURL(new win.Blob([texto], { type: 'application/json' }));
  const a = win.document.createElement('a'); a.href = url; a.download = nombre; win.document.body.append(a); a.click(); a.remove();
  setTimeout(() => win.URL.revokeObjectURL(url), 10000);
}

export function crearProgreso(app) {
  const { h, raiz, boton, mostrar, inicio, doc, win } = app;
  const descargar = app.descargar || ((n, t) => descargarPorDefecto(win, n, t));
  const recargar = app.recargar || (() => win.location.reload());

  async function pantalla() {
    const historial = await leerHistorial(app.almacen);
    const temas = progresoPorTema(app.motor, app.datos.ejercicios), lentas = piezasLentas(app.motor, app.datos.ejercicios);
    const lim = segundos(app.motor.cfg.fastMs), dias = app.motor.cfg.masteryDays;
    const todas = temas[0];
    let ordenP = null; try { ordenP = await app.orden.progreso(); } catch { /* sin contenido de Orden descargado: se avisa abajo */ }
    let histOrden = []; try { histOrden = await app.orden.historialSprint(); } catch { /* sin historial */ }
    const calib = [{ id: 'piezas', nombre: 'Piezas', ...sugerirRapido(app.motor.state().items, app.datos.ejercicios.map((e) => e.id), { fastMs: app.motor.cfg.fastMs }) }];
    try { calib.push(...(await app.orden.calibracion())); } catch { /* sin contenido de Orden descargado: sólo Piezas */ }
    let moldesP = null; try { moldesP = await app.moldes.progreso(); } catch { /* sin contenido de Moldes descargado: se avisa abajo */ }
    let pasadoP = null; try { pasadoP = await app.pasado.progreso(); } catch { /* sin contenido de Pasado descargado: se avisa abajo */ }
    let histPasado = []; try { histPasado = await app.pasado.historialSprint(); } catch { /* sin historial */ }
    let declP = null; try { declP = await app.declinacion.progreso(); } catch { /* sin contenido de Caso y adjetivos descargado: se avisa abajo */ }
    let histDecl = []; try { histDecl = await app.declinacion.historialSprint(); } catch { /* sin historial */ }
    let generoP = null; try { generoP = await app.genero.progreso(); } catch { /* sin contenido de Género descargado: se avisa abajo */ }
    const mazoR = app.mazo.resumen();
    let hablarP = null; try { hablarP = await app.hablar.progreso(); } catch { /* sin registro de Hablar */ }
    mostrar('progreso', () => {
      const msg = h('p', { id: 'copia-estado', class: 'dato', role: 'status', 'aria-live': 'polite' });
      agregar(raiz,
        h('header', { class: 'cabecera' }, boton('← Volver', () => inicio(), 'enlace', { 'aria-label': 'Volver al inicio' }), h('h1', {}, 'Mi progreso')),
        h('section', { class: 'tarjeta tema progreso', 'aria-labelledby': 'p-dom' },
          h('h2', { id: 'p-dom' }, icono(h, 'progreso'), 'Piezas dominadas'),
          h('p', { class: 'gran', id: 'dominadas' }, `${todas.dominados} de ${todas.total}`),
          h('p', { class: 'dato' }, `Una pieza cuenta como dominada si la acertaste a la primera y en menos de ${lim}, en ${dias} días distintos.`),
          todas.conDatos ? h('p', { class: 'dato' }, `Has practicado ${todas.conDatos} piezas distintas con tiempo medido.`) : h('p', { class: 'dato' }, 'Aún no hay tiempos medidos: haz una serie o un Sprint.'),
        ),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-tiempo' },
          h('h2', { id: 'p-tiempo' }, 'Tiempo medio por tema'),
          h('dl', { class: 'cifras', id: 'tiempos' }, temas.map((t) => h('div', { 'data-tema': t.id },
            h('dt', {}, t.id !== 'todas' ? [chipCaso(h, t.id), ' ', h('span', { lang: 'de', class: 'de' }, t.ejemplos)] : t.nombre),
            h('dd', {}, t.mediaMs == null ? 'sin datos aún' : `${segundos(t.mediaMs)} de media · ${t.rapidos} de ${t.conDatos} rápidas · ${t.dominados} dominadas`)))),
          h('p', { class: 'dato' }, `Rápida = en promedio menos de ${lim}. Si el tiempo baja con los días, te está saliendo más solo.`),
        ),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-orden', id: 'orden-progreso' },
          h('h2', { id: 'p-orden' }, 'Orden de la oración'),
          ordenP ? h('dl', { class: 'cifras' }, ordenP.map((m) => h('div', { 'data-modo-orden': m.id },
            h('dt', {}, m.nombre),
            h('dd', {}, m.mediaMs == null ? `sin datos aún · 0 de ${m.total} dominadas` : `${segundos(m.mediaMs)} de media · ${m.rapidos} de ${m.conDatos} rápidas · ${m.dominados} de ${m.total} dominadas`))))
            : h('p', { class: 'dato' }, 'Abre Orden una vez con conexión para ver aquí tu progreso.'),
          h('p', { class: 'dato' }, 'En Orden, «rápida» es menos de 4 s en Clasificar y menos de 8 s en Mover inicio (hay que leer tres frases).')),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-moldes', id: 'moldes-progreso' },
          h('h2', { id: 'p-moldes' }, 'Moldes'),
          moldesP ? h('dl', { class: 'cifras' }, moldesP.map((m) => h('div', { 'data-modo-moldes': m.id },
            h('dt', {}, m.nombre),
            h('dd', {}, m.mediaMs == null ? `sin datos aún · 0 de ${m.total} dominados` : `${segundos(m.mediaMs)} de media · ${m.rapidos} de ${m.conDatos} rápidos · ${m.dominados} de ${m.total} dominados`))))
            : h('p', { class: 'dato' }, 'Abre Moldes una vez con conexión para ver aquí tu progreso.'),
          h('p', { class: 'dato' }, 'En Moldes, «rápido» es menos de 4 s en dónde y adónde, y menos de 6 s en weil · denn · deshalb y en Pasado (hay que leer opciones más largas).')),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-decl', id: 'declinacion-progreso' },
          h('h2', { id: 'p-decl' }, 'Caso y adjetivos'),
          declP ? h('dl', { class: 'cifras' }, declP.map((m) => h('div', { 'data-modo-declinacion': m.id },
            h('dt', {}, m.nombre),
            h('dd', {}, m.mediaMs == null ? `sin datos aún · 0 de ${m.total} dominados` : `${segundos(m.mediaMs)} de media · ${m.rapidos} de ${m.conDatos} rápidos · ${m.dominados} de ${m.total} dominados`))))
            : h('p', { class: 'dato' }, 'Abre Caso y adjetivos una vez con conexión para ver aquí tu progreso.'),
          h('p', { class: 'dato' }, `En Caso y adjetivos, «rápido» es menos de ${segundos(5000)} (artículos y adjetivos juntos; el adjetivo pide tres decisiones). «Dominado» = acierto rápido en ${dias} días distintos.`),
          histDecl.length ? h('ul', { class: 'ejemplos', id: 'sprints-declinacion' }, histDecl.slice(-5).reverse().map((s) => h('li', {}, `Sprint de Caso y adjetivos, ${fecha(s.t)}: ${s.aciertos}/${s.n} correctas, ${segundos(s.mediaMs)} de media, racha de ${s.racha}`))) : null),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-genero', id: 'genero-progreso' },
          h('h2', { id: 'p-genero' }, 'Género'),
          generoP ? h('dl', { class: 'cifras' }, generoP.map((m) => h('div', { 'data-modo-genero': m.id },
            h('dt', {}, m.nombre),
            h('dd', {}, m.mediaMs == null ? `sin datos aún · 0 de ${m.total} dominadas` : `${segundos(m.mediaMs)} de media · ${m.rapidos} de ${m.conDatos} rápidas · ${m.dominados} de ${m.total} dominadas`))))
            : h('p', { class: 'dato' }, 'Abre Género una vez con conexión para ver aquí tu progreso.'),
          h('p', { class: 'dato' }, `En Género, «dominada» = la palabra acertada a la primera, en menos de ${segundos(4000)}, en ${dias} días distintos. Sin esa evidencia no se marca.`)),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-pasado', id: 'pasado-progreso' },
          h('h2', { id: 'p-pasado' }, 'Pasado'),
          pasadoP ? h('dl', { class: 'cifras' }, pasadoP.map((m) => h('div', { 'data-modo-pasado': m.id },
            h('dt', {}, m.nombre),
            h('dd', {}, m.mediaMs == null ? `sin datos aún · 0 de ${m.total} dominados` : `${segundos(m.mediaMs)} de media · ${m.rapidos} de ${m.conDatos} rápidos · ${m.dominados} de ${m.total} dominados`))))
            : h('p', { class: 'dato' }, 'Abre Pasado una vez con conexión para ver aquí tu progreso.'),
          h('p', { class: 'dato' }, `En Pasado, «rápido» es menos de ${segundos(5000)} en piezas, auxiliar y participio, y menos de ${segundos(4000)} al conjugar. «Dominado» = acierto rápido en ${dias} días distintos.`),
          histPasado.length ? h('ul', { class: 'ejemplos', id: 'sprints-pasado' }, histPasado.slice(-5).reverse().map((s) => h('li', {}, `Sprint de Pasado, ${fecha(s.t)}: ${s.aciertos}/${s.n} correctas, ${segundos(s.mediaMs)} de media, racha de ${s.racha}`))) : null),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-hablar', id: 'hablar-progreso' },
          h('h2', { id: 'p-hablar' }, 'Hablar'),
          hablarP && hablarP.intentos
            ? h('dl', { class: 'cifras' },
              h('div', { 'data-hablar': 'solo' }, h('dt', {}, 'Te salió solo'), h('dd', {}, `${hablarP.solo} ${hablarP.solo === 1 ? 'vez' : 'veces'}, en ${hablarP.diasSolo} ${hablarP.diasSolo === 1 ? 'día distinto' : 'días distintos'}`)),
              h('div', { 'data-hablar': 'esfuerzo' }, h('dt', {}, 'Con esfuerzo'), h('dd', {}, `${hablarP.esfuerzo}`)),
              h('div', { 'data-hablar': 'no' }, h('dt', {}, 'No te salió'), h('dd', {}, `${hablarP.no}`)))
            : h('p', { class: 'dato' }, 'Aún no has practicado hablando: abre «Hablar» en Piezas, Moldes o Pasado.'),
          h('p', { class: 'dato' }, 'Son tus propias marcas: la app no oye ni mide tu voz, así que Hablar no marca nada como dominado.')),
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-mazo', id: 'mazo-progreso' },
          h('h2', { id: 'p-mazo' }, 'Mi mazo personal'),
          mazoR.total
            ? h('dl', { class: 'cifras' },
              h('div', { 'data-mazo': 'tarjetas' }, h('dt', {}, 'Tarjetas (lo que has fallado)'), h('dd', {}, `${mazoR.total} · ${mazoR.paraRepasar} para repasar ahora`)),
              h('div', { 'data-mazo': 'tiempos' }, h('dt', {}, 'Tiempo medio'), h('dd', {}, mazoR.mediaMs == null ? 'sin datos aún' : `${segundos(mazoR.mediaMs)} de media · ${mazoR.rapidos} de ${mazoR.conDatos} rápidas`)),
              h('div', { 'data-mazo': 'dominadas' }, h('dt', {}, 'Dominadas'), h('dd', {}, `${mazoR.dominadas} de ${mazoR.total}`)))
            : h('p', { class: 'dato' }, 'Aún está vacío: lo que falles en Piezas, Género, Verbos, Caso y adjetivos, Pasado, Moldes o Hablar aparece aquí solo.'),
          h('p', { class: 'dato' }, `En el mazo, «dominada» = acertada a la primera, en menos de ${segundos(app.mazo.fastMs)}, en ${dias} días distintos.`)),
        lentas.length ? h('section', { class: 'tarjeta', 'aria-labelledby': 'p-lentas' },
          h('h2', { id: 'p-lentas' }, 'Las que más demoras'),
          h('ul', { class: 'ejemplos', id: 'lentas' }, lentas.map((l) => h('li', {}, h('span', { lang: 'de', class: 'de' }, l.pieza), h('span', { class: 'dato' }, ` — ${segundos(l.mediaMs)} (${l.n} veces)`))))) : null,
        historial.length ? h('section', { class: 'tarjeta', 'aria-labelledby': 'p-sprints' },
          h('h2', { id: 'p-sprints' }, 'Tus últimos Sprints'),
          h('ul', { class: 'ejemplos', id: 'sprints' }, historial.slice(-5).reverse().map((s) => h('li', {}, `${fecha(s.t)}: ${s.aciertos}/${s.n} correctas, ${segundos(s.mediaMs)} de media, racha de ${s.racha}`)))) : null,
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-calib', id: 'calibracion' },
          h('h2', { id: 'p-calib' }, '¿Es justo tu «rápido»?'),
          h('p', { class: 'dato' }, 'Los límites de «rápida» (4 s en Piezas y Clasificar, 8 s en Mover inicio) se fijaron a ojo, sin datos. Esto es lo que sugieren tus tiempos reales; no cambia nada por sí solo.'),
          h('dl', { class: 'cifras' }, calib.map((c) => h('div', { 'data-calibracion': c.id },
            h('dt', {}, c.nombre),
            h('dd', {}, c.estado === 'sin-datos'
              ? `Aún no hay datos suficientes (${c.respuestas} de ${MIN_RESPUESTAS} respuestas). «Rápida» sigue en ${segundos(c.actualMs)}.`
              : `Sugerencia: ${segundos(c.sugeridoMs)} (hoy: ${segundos(c.actualMs)}). Con ${c.respuestas} respuestas, el 25 % más veloz de tus piezas llega a ${segundos(c.p25Ms)}.`))))),
        histOrden.length ? h('section', { class: 'tarjeta', 'aria-labelledby': 'p-sprints-orden', id: 'sprints-orden-progreso' },
          h('h2', { id: 'p-sprints-orden' }, 'Tus últimos Sprints de Orden'),
          h('ul', { class: 'ejemplos', id: 'sprints-orden' }, histOrden.slice(-5).reverse().map((s) => h('li', {}, `${fecha(s.t)}: ${s.aciertos}/${s.n} correctas, ${segundos(s.mediaMs)} de media` + (s.mediaClasificarMs != null ? ` (Clasificar ${segundos(s.mediaClasificarMs)} · Mover ${segundos(s.mediaMoverMs)})` : '') + `, racha de ${s.racha}`))),
          mejorMedia(histOrden) != null ? h('p', { class: 'dato' }, `Mejor tiempo medio con 90 % o más de aciertos: ${segundos(mejorMedia(histOrden))}.`) : null) : null,
        h('section', { class: 'tarjeta', 'aria-labelledby': 'p-copia' },
          h('h2', { id: 'p-copia' }, 'Copia de seguridad'),
          h('p', { class: 'dato' }, 'Guarda tu progreso en un archivo (por ejemplo, en Drive) por si cambias de celular o borras los datos del navegador.'),
          boton('Guardar copia', () => guardarCopia(msg), 'secundario', { id: 'guardar-copia' }),
          h('label', { for: 'archivo-copia' }, 'Restaurar una copia (elige el archivo)'),
          h('input', { type: 'file', id: 'archivo-copia', accept: 'application/json,.json', class: 'archivo', onchange: (e) => pedirConfirmacion(e.target.files && e.target.files[0], msg) }),
          msg),
        h('div', { class: 'barra', id: 'barra' }, boton('Inicio', () => inicio(), 'secundario', { id: 'inicio' })),
      );
    });
  }

  async function guardarCopia(msg) {
    try {
      await app.storage.vaciar();   // la cola de escritura es asíncrona: sin esto la copia podría no traer la última respuesta
      const texto = await exportar(app.almacen);
      descargar(`deutschraum-gym-copia-${new Date(app.ahora()).toISOString().slice(0, 10)}.json`, texto);
      msg.textContent = 'Listo: se descargó el archivo de la copia.';
    } catch { msg.textContent = 'No pude armar la copia. Inténtalo de nuevo.'; }
  }

  async function pedirConfirmacion(archivo, msg) {
    if (!archivo) return;
    let texto;
    try { texto = await archivo.text(); } catch { msg.textContent = 'No pude leer ese archivo.'; return; }
    // La confirmación va en la barra fija de abajo: así siempre se ve, sin desplazarse.
    const barra = raiz.querySelector('#barra'), volver = boton('Inicio', () => inicio(), 'secundario', { id: 'inicio' });
    msg.textContent = '';
    barra.replaceChildren(
      h('p', { class: 'aviso', role: 'alert' }, 'Esto reemplaza todo tu progreso actual por el de la copia.'),
      boton('Sí, restaurar', () => restaurar(texto, msg), 'primario', { id: 'confirmar-restaurar' }),
      boton('Cancelar', () => { msg.textContent = 'No se cambió nada.'; barra.replaceChildren(volver); }, 'secundario', { id: 'cancelar-restaurar' }));
    barra.querySelector('p').scrollIntoView?.({ block: 'nearest' });
  }

  async function restaurar(texto, msg) {
    try {
      await app.storage.vaciar();
      await importar(app.almacen, texto);
      msg.textContent = 'Copia restaurada. Reiniciando la app…';
      recargar();   // el motor lee el progreso al abrirse: hay que reiniciar para que use el restaurado
    } catch (e) {
      msg.textContent = e instanceof ErrorCopia ? `${e.message} No se cambió nada.` : 'No pude restaurar la copia. No se cambió nada.';
    }
  }

  return { pantalla };
}
