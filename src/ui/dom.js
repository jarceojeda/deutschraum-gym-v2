// Ayudas mínimas de DOM: nada de frameworks. Todo se crea desde el `document` de la raíz (sirve igual en el navegador y en jsdom).
export function crearH(doc) {
  return function h(tag, attrs, ...hijos) {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of hijos.flat()) if (c !== undefined && c !== null && c !== false) el.append(c.nodeType ? c : doc.createTextNode(String(c)));
    return el;
  };
}

/** Texto con partes alemanas entre «…»: devuelve nodos con <span lang="de"> para que el lector de pantalla use voz alemana. */
export function conAleman(h, texto) {
  const nodos = [];
  texto.split(/(«[^»]+»)/).forEach((trozo) => {
    if (!trozo) return;
    if (/^«[^»]+»$/.test(trozo)) nodos.push(h('span', { lang: 'de', class: 'de' }, trozo));
    else nodos.push(trozo);
  });
  return nodos;
}

/** `el.append` nativo escribe «null» si un hijo es null: esta versión se salta null, undefined y false. */
export function agregar(el, ...hijos) {
  el.append(...hijos.flat().filter((c) => c !== undefined && c !== null && c !== false));
}
