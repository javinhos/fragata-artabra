// Panel derecho: la bienvenida y la explicación de cada pieza.
import { h, num } from './dom.js';
import { PIEZA, PIEZAS, fuentesDe, dependientesDe } from '../datos/piezas.js';
import { SISTEMAS } from '../datos/sistemas.js';
import { LOCAL } from '../datos/locales.js';
import { SEGMENTOS } from '../sim/red.js';

export const deSistema = p => h('p', { class: 'de' }, h('i', { color: SISTEMAS[p.sistema].color }), SISTEMAS[p.sistema].nombre);
export const fichas = (ids, app) => h('ul', { class: 'fichas' }, ids.map(id => h('li', {}, h('button', { color: SISTEMAS[PIEZA[id].sistema].color, onclick: () => app.elegir(id), onmouseenter: () => app.exp.pasar(id), onmouseleave: () => app.exp.pasar(null) }, PIEZA[id].nombre))));

// Por qué se ven fotos en vez del modelo.
const AVISO = {
  'sin-3d': 'Tu navegador tiene desactivada la aceleración gráfica y no puede dibujar en 3D. Las explicaciones, el simulador y el examen funcionan igual. Si la activas en los ajustes del navegador, podrás girar el buque.',
  lenta: 'Tu equipo dibuja sin tarjeta gráfica y el 3D iría a tirones. Las explicaciones, el simulador y el examen funcionan igual.',
  pedido: 'Las has pedido tú en la dirección. Las explicaciones, el simulador y el examen funcionan igual.',
};
export function bienvenida(app) {
  const tactil = matchMedia('(pointer: coarse)').matches;
  return [
    h('h2', {}, tactil ? 'Toca cualquier parte del buque' : 'Pasa el cursor por el buque'),
    h('p', { class: 'entrada' }, tactil ? 'Te digo qué es y de qué se encarga. También puedes abrir el casco y mirar dentro.' : 'Verás qué es cada cosa. Haz clic y te cuento de qué se encarga, qué pasa si falla y de qué depende.'),
    h('div', { class: 'botones' }, h('button', { class: 'boton', onclick: () => app.recorrido(0) }, 'Empezar el recorrido guiado'), h('button', { class: 'boton dos', onclick: () => app.vista('interior') }, 'Abrir el casco'), h('button', { class: 'boton dos', onclick: () => app.examen.empezar() }, 'Ponerme a prueba')),
    h('section', {}, h('h3', {}, 'Por dónde empezar'), fichas(['radar-aire', 'cic', 'generador-1', 'anillo', 'enfriadoras', 'helices'], app)),
    app.fotos && h('section', {}, h('h3', {}, 'Estás viendo fotos del modelo'), h('p', {}, AVISO[app.fotos]), app.fotos !== 'sin-3d' && h('p', { style: 'margin-top:8px' }, h('a', { href: '?ver=3d' }, 'Ver el 3D de todas formas'))),
    h('section', {}, h('h3', {}, 'Cómo se mueve'), h('ul', { class: 'ayuda' },
      app.fotos ? (tactil ? [h('li', {}, h('b', {}, 'Un dedo'), ' para moverte'), h('li', {}, h('b', {}, 'Dos dedos'), ' para acercar')] : [h('li', {}, h('b', {}, 'Arrastrar'), ' para moverte'), h('li', {}, h('b', {}, 'Rueda'), ' para acercar'), h('li', {}, h('b', {}, 'Escape'), ' para volver aquí')])
      : tactil ? [h('li', {}, h('b', {}, 'Un dedo'), ' para girar'), h('li', {}, h('b', {}, 'Dos dedos'), ' para acercar y desplazar')]
             : [h('li', {}, h('b', {}, 'Arrastrar'), ' para girar'), h('li', {}, h('b', {}, 'Rueda'), ' para acercar'), h('li', {}, h('b', {}, 'Botón derecho'), ' para desplazar'), h('li', {}, h('b', {}, 'Escape'), ' para volver aquí')])),
    h('div', { class: 'apunte' }, h('h3', {}, `${PIEZAS.length} piezas y un simulador`), h('p', {}, 'En «Simular» puedes romper cosas y ver qué arrastran. En «Código» tienes el propio programa, explicado igual que el buque.')),
  ];
}

export function fichaSistema(id, app) {
  const s = SISTEMAS[id], suyas = PIEZAS.filter(p => p.sistema === id), kw = suyas.reduce((a, p) => a + (p.necesita?.kw ?? 0), 0);
  return [
    h('p', { class: 'de' }, h('i', { color: s.color }), `${suyas.length} piezas, en su color en el modelo`),
    h('h2', {}, s.nombre), h('p', { class: 'entrada' }, s.idea),
    h('section', { class: 'indice' }, suyas.map(p => h('button', { onclick: () => app.elegir(p.id), onmouseenter: () => app.exp.pasar(p.id), onmouseleave: () => app.exp.pasar(null) }, h('b', {}, p.nombre), p.resumen))),
    kw > 0 && h('section', {}, h('p', {}, `Entre todas gastan unos ${num(kw)} kW. El buque entero, sin contar los motores, ronda los ${num(PIEZAS.reduce((a, p) => a + (p.necesita?.kw ?? 0), 0))}.`)),
  ];
}

export function fichaPieza(id, app) {
  const p = PIEZA[id], n = p.necesita, fu = fuentesDe(id), de = dependientesDe(id);
  const datos = [];
  if (p.lugar) datos.push(['Dónde está', p.lugar]);
  if (p.local) datos.push(['Dónde está', LOCAL[p.local].nombre + (p.otroLocal ? ` y ${LOCAL[p.otroLocal].nombre.toLowerCase()}` : '')]);
  if (n?.kw) datos.push(['Gasta', `${num(n.kw)} kW`]);
  if (n?.kw || n?.cuadro) datos.push(['Se alimenta de', n.doble ? `Cuadro de ${n.cuadro}, con reserva` : `Cuadro de ${n.cuadro}`]);
  if (n?.prioridad) datos.push(['Si falta luz', ['Se protege hasta el final', 'Se corta en segundo lugar', 'Se corta lo primero'][n.prioridad - 1]]);
  if (n?.red) datos.push(['Red', SEGMENTOS[n.red].nombre]);
  return [
    deSistema(p),
    h('h2', {}, p.nombre), h('p', { class: 'entrada' }, p.resumen),
    h('section', {}, h('h3', {}, 'Qué hace'), h('p', {}, p.que)),
    h('section', {}, h('h3', {}, 'Si falla'), h('p', {}, p.falla)),
    h('div', { class: 'apunte' }, h('h3', {}, 'Para recordarlo'), h('p', {}, p.dato)),
    fu.length > 0 && h('section', {}, h('h3', {}, h('i', { class: 'clave', color: '#e0a100' }), ' Depende de'), fichas(fu, app)),
    de.length > 0 && h('section', {}, h('h3', {}, h('i', { class: 'clave', color: '#2a78d6' }), ` De esto ${de.length === 1 ? 'depende' : 'dependen'}`), fichas(de, app)),
    datos.length > 0 && h('section', {}, h('h3', {}, 'En este buque'), h('dl', { class: 'datos' }, datos.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))),
    h('div', { class: 'botones' }, id !== 'casco' && h('button', { class: 'boton rojo', onclick: () => app.averiarEnSimulador(id) }, 'Averiarla y ver qué pasa'), h('button', { class: 'boton dos', onclick: () => app.exp.enfocar(id) }, 'Acercar la cámara')),
  ];
}

export function fichaRecorrido(paso, i, total, app) {
  const p = PIEZA[paso.pieza], boton = (t, n, c) => h('button', { class: 'boton ' + c, onclick: () => app.recorrido(n) }, t);
  return [
    h('div', { class: 'pasos', role: 'img', 'aria-label': `Parada ${i + 1} de ${total}` }, h('i', { style: `width:${(i + 1) / total * 100}%` })),
    h('p', { class: 'de' }, h('i', { color: SISTEMAS[p.sistema].color }), `Parada ${i + 1} de ${total}: ${p.nombre}`),
    h('h2', {}, paso.titulo), h('p', { class: 'entrada' }, paso.texto),
    h('div', { class: 'botones' }, i > 0 && boton('Anterior', i - 1, 'dos'), i < total - 1 ? boton('Siguiente', i + 1, '') : h('button', { class: 'boton', onclick: () => app.modo('simular') }, 'Probar el simulador'), h('button', { class: 'boton dos', onclick: () => app.elegir(null) }, 'Salir')),
    h('section', {}, h('h3', {}, 'Qué hace'), h('p', {}, p.que)),
    h('div', { class: 'apunte' }, h('h3', {}, 'Para recordarlo'), h('p', {}, p.dato)),
  ];
}
