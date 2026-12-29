// Ayudas mínimas para crear elementos. El texto entra siempre como texto, nunca como HTML.
export const $ = id => document.getElementById(id);

export function h(tag, atr = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atr ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'color') e.style.setProperty('--c', v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const x of hijos.flat(3)) if (x != null && x !== false) e.append(x.nodeType ? x : String(x));
  return e;
}
export const poner = (nodo, ...hijos) => nodo.replaceChildren(...hijos.flat(3).filter(x => x != null && x !== false));

export const num = (v, dec = 0) => v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' });
export const reloj = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const minuscula = s => /^[A-ZÁÉÍÓÚ]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
// Para buscar sin que importen las tildes ni las mayúsculas.
export const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

let cierre;
export function avisar(texto) {
  const a = $('aviso'); a.textContent = texto; a.classList.add('ver');
  clearTimeout(cierre); cierre = setTimeout(() => a.classList.remove('ver'), 3800);
}
