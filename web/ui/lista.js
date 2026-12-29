// Barra izquierda en modo Explorar: buscador y piezas agrupadas por sistema.
import { h, poner, llano } from './dom.js';
import { PIEZAS } from '../datos/piezas.js';
import { SISTEMAS, ORDEN_SISTEMAS } from '../datos/sistemas.js';

export function crearLista(app) {
  let abierto = null, busca = '';
  const lista = h('div');
  const campo = h('input', { class: 'buscar', id: 'buscar', type: 'search', placeholder: 'Buscar: radar, agua, red…', 'aria-label': 'Buscar una pieza', autocomplete: 'off', oninput: e => { busca = llano(e.target.value.trim()); pintar(); } });
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') lista.querySelector('li button')?.click(); });

  const texto = Object.fromEntries(PIEZAS.map(p => [p.id, llano([p.nombre, p.resumen, p.que, SISTEMAS[p.sistema].nombre].join(' '))]));
  const boton = p => h('li', {}, h('button', { 'data-pieza': p.id, 'aria-current': p.id === app.elegida ? 'true' : null, onclick: () => app.elegir(p.id) }, p.nombre));

  function pintar() {
    if (busca) {
      const r = PIEZAS.filter(p => texto[p.id].includes(busca)).sort((a, b) => llano(b.nombre).includes(busca) - llano(a.nombre).includes(busca));
      poner(lista, r.length ? h('div', { class: 'sistema' }, h('ul', {}, r.map(boton))) : h('p', { class: 'nada' }, 'No hay ninguna pieza con esa palabra. Prueba con otra, por ejemplo «motor» o «antena».'));
      return;
    }
    poner(lista, ORDEN_SISTEMAS.map(id => {
      const s = SISTEMAS[id], suyas = PIEZAS.filter(p => p.sistema === id), ver = abierto === id;
      return h('div', { class: 'sistema' },
        h('button', { 'aria-expanded': String(ver), onclick: () => { abierto = ver ? null : id; app.filtrar(abierto); pintar(); lista.querySelector(`[aria-expanded=true]`)?.focus(); } }, h('i', { color: s.color }), h('span', {}, s.nombre), h('span', {}, suyas.length)),
        ver && h('ul', {}, suyas.map(boton)));
    }));
  }
  return {
    nodo: h('div', {}, campo, lista), pintar,
    marcar(id) { // abre el sistema de la pieza elegida, sin cambiar los colores del modelo
      const p = PIEZAS.find(x => x.id === id);
      if (p && app.exp.filtro && app.exp.filtro !== p.sistema) { app.exp.filtro = null; app.exp.pintar(); }
      if (p && !busca) abierto = p.sistema;
      pintar(); lista.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    },
    cerrar() { abierto = null; pintar(); },
  };
}
