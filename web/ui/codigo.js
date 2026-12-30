// Modo Código: el propio proyecto explicado como si fuera otro buque.
import { h, poner, num, $ } from './dom.js';
import { MODULOS, MODULO, MODULO_DE, CAPAS } from '../datos/modulos.js';
import { CODIGO } from '../datos/codigo.js';
import { crearMapaCodigo } from '../escena/mapa-codigo.js';

const usa = id => CODIGO[MODULO[id].archivo].usa.map(a => MODULO_DE[a]?.id).filter(Boolean);
const loUsan = id => MODULOS.filter(m => CODIGO[m.archivo].usa.includes(MODULO[id].archivo)).map(m => m.id);
const color = Object.fromEntries(MODULOS.map(m => [m.id, { sistema: m.capa, color: CAPAS[m.capa].color }]));
const total = MODULOS.reduce((a, m) => a + CODIGO[m.archivo].lineas, 0);

export function crearVistaCodigo(app) {
  let mapa = null;
  const chips = ids => h('ul', { class: 'fichas' }, ids.map(id => h('li', {}, h('button', { color: color[id].color, onclick: () => app.elegir(id) }, MODULO[id].nombre))));
  const encuadre = s => { app.mundo.vistaActual = 'codigo'; const k = Math.max(1.04, 1.7 / app.mundo.camara.aspect); app.mundo.volar([0, 168 * k, 128 * k + 10], [0, 0, 10], s); };

  function riel() {
    poner($('riel'), Object.entries(CAPAS).map(([id, c]) => { const s = MODULOS.filter(m => m.capa === id); return h('div', { class: 'sistema' }, h('button', { onclick: () => { app.exp.filtro = app.exp.filtro === id ? null : id; app.exp.pintar(); } }, h('i', { color: c.color }), h('span', {}, c.nombre), h('span', {}, s.length)), h('ul', {}, s.map(m => h('li', {}, h('button', { 'aria-current': app.elegida === m.id ? 'true' : null, onclick: () => app.elegir(m.id) }, m.nombre))))); }));
  }
  const inicio = () => [
    h('h2', {}, 'El programa, por dentro'),
    h('p', { class: 'entrada' }, `Cada bloque es un archivo del proyecto, y cuanto más alto, más líneas tiene. Son ${MODULOS.length} archivos y ${num(total)} líneas.`),
    h('section', {}, h('h3', {}, 'Cómo viaja la información'), h('p', {}, 'Los datos dicen qué hay a bordo. El motor calcula qué ocurre. La escena lo dibuja. La interfaz recoge lo que haces y se lo pasa al motor. El motor no conoce ni la escena ni la interfaz, y por eso se puede probar sin abrir el navegador.')),
    h('section', {}, h('h3', {}, 'Las cinco capas'), Object.values(CAPAS).map(c => h('p', { style: 'margin-top:8px' }, h('span', { class: 'clave', color: c.color }), ' ', h('b', {}, c.nombre + '. '), c.idea))),
    h('section', {}, h('h3', {}, 'Por dónde empezar a leer'), chips(['mod-piezas', 'mod-motor', 'mod-mundo', 'mod-app'])),
  ];
  function ficha(id) {
    const m = MODULO[id], c = CAPAS[m.capa], u = usa(id), q = loUsan(id);
    return [h('p', { class: 'de' }, h('i', { color: c.color }), c.nombre), h('h2', {}, m.nombre), h('p', { class: 'entrada' }, m.resumen),
      h('section', {}, h('h3', {}, 'Qué hace'), h('p', {}, m.que)), h('div', { class: 'apunte' }, h('h3', {}, 'Bueno es saberlo'), h('p', {}, m.dato)),
      u.length > 0 && h('section', {}, h('h3', {}, h('i', { class: 'clave', color: '#e0a100' }), ' Usa'), chips(u)),
      q.length > 0 && h('section', {}, h('h3', {}, h('i', { class: 'clave', color: '#2a78d6' }), ' Lo usan'), chips(q)),
      h('section', {}, h('h3', {}, 'El archivo'), h('dl', { class: 'datos' }, h('dt', {}, 'Ruta'), h('dd', { style: 'overflow-wrap:anywhere' }, m.archivo), h('dt', {}, 'Líneas'), h('dd', {}, num(CODIGO[m.archivo].lineas))))];
  }
  return {
    datos: id => ({ nombre: MODULO[id].nombre, resumen: MODULO[id].resumen, color: color[id].color }),
    entrar() {
      const M = app.mundo; mapa ??= crearMapaCodigo(); if (!mapa.raiz.parent) M.escena.add(mapa.raiz);
      mapa.raiz.visible = true; M.buque.visible = M.mar.grupo.visible = false; M.sucio = true; app.exp.usar(mapa.piezas, color, mapa.raiz); encuadre(1.2); riel(); poner($('panel'), inicio());
    },
    salir() { const M = app.mundo; mapa.raiz.visible = false; M.buque.visible = M.mar.grupo.visible = true; M.sucio = true; app.exp.usar(M.piezas, app.colorPiezas); },
    elegir(id, desde3d) {
      if (id && !MODULO[id]) return; app.exp.elegir(id); if (id) app.exp.conectar(usa(id), loUsan(id)); if (!id && !desde3d) encuadre(0.9);
      riel(); poner($('panel'), id ? ficha(id) : inicio()); $('panel').scrollTop = 0; $('riel').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    },
  };
}
