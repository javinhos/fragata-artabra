// «Ponte a prueba»: diez preguntas hechas con los mismos datos del buque.
// Las de averías en cadena no están escritas: se rompe la pieza en el simulador y se mira qué cae.
import { h, poner, minuscula, $ } from './dom.js';
import { fichas } from './ficha.js';
import { PIEZAS, PIEZA } from '../datos/piezas.js';
import { Simulacion } from '../sim/motor.js';

const TOTAL = 10;
const RECONOCER = ['turbina', 'reductora', 'enfriadoras', 'potabilizadora', 'cic', 'helices', 'timones', 'aletas', 'chimenea', 'optronico', 'radar-aire', 'radar-nav', 'satelite', 'lanzadores', 'defensa-cercana', 'embarcaciones', 'balsas', 'sonar-casco', 'sonar-remolcado', 'generador-1', 'servidores-popa', 'baterias', 'co2', 'servotimon', 'cocina', 'enfermeria', 'ventilacion', 'puente', 'hangar', 'cuadro-popa', 'taller', 'aguas-residuales'];
const TOCAR = ['chimenea', 'mastil', 'radar-aire', 'helicoptero', 'canon', 'puente', 'hangar', 'satelite', 'embarcaciones', 'balsas', 'cubierta-vuelo', 'turbina', 'enfriadoras', 'cic', 'reductora', 'potabilizadora', 'combustible', 'sonar-casco', 'lanzadores'];
const ROMPER = ['cuadro-proa', 'cuadro-popa', 'mastil', 'servotimon', 'bombas-incendio', 'cic', 'ejes', 'reductora', 'cubierta-vuelo', 'chimenea'];

const baraja = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Qué se cae y qué aguanta al romper una pieza, según el propio motor.
export function consecuencias(id) {
  const s = new Simulacion(); s.orden('averiar', { id }); s.avanzar(4); const v = s.estado.servicios;
  return { caen: Object.keys(v).filter(x => x !== id && v[x] === 'caido'), siguen: Object.keys(v).filter(x => x !== id && v[x] === 'bien'), motivos: s.estado.motivos };
}

export function crearExamen(app) {
  let q = [], i = 0, bien = 0, fallos = [], hecha = false, activo = false;

  function preparar() {
    const ver = baraja(RECONOCER).slice(0, 4).map(id => { const p = PIEZA[id], cerca = baraja(PIEZAS.filter(x => x.id !== id && x.nombre !== p.nombre && x.sistema === p.sistema)), lejos = baraja(PIEZAS.filter(x => x.sistema !== p.sistema)); return { tipo: 'ver', id, opciones: baraja([p, ...[...cerca, ...lejos].slice(0, 3)]).map(x => x.id) }; });
    const cadena = baraja(ROMPER).map(id => { const c = consecuencias(id); if (!c.caen.length) return null; const cae = baraja(c.caen)[0]; return { tipo: 'cadena', id, cae, motivo: c.motivos[cae], opciones: baraja([cae, ...baraja(c.siguen).slice(0, 3)]) }; }).filter(Boolean).slice(0, 3);
    const tocar = baraja(TOCAR.filter(x => !ver.some(v => v.id === x))).slice(0, 3).map(id => ({ tipo: 'tocar', id }));
    return baraja([...ver, ...cadena, ...tocar]).slice(0, TOTAL);
  }

  function pregunta() {
    const x = q[i], p = PIEZA[x.id]; hecha = false; app.elegida = null; app.exp.elegir(null);
    if (x.tipo === 'ver') { app.exp.elegir(x.id); app.exp.enfocar(x.id); }
    else app.vista(x.tipo === 'cadena' || app.exp.estaDentro(x.id) ? 'interior' : 'exterior');
    const opcion = id => h('button', { class: 'boton dos opcion', 'data-id': id, onclick: () => responder(id) }, PIEZA[id].nombre);
    poner($('panel'), cabecera(),
      x.tipo === 'ver' && [h('h2', {}, '¿Qué es lo que está iluminado?'), h('div', { class: 'opciones' }, x.opciones.map(opcion))],
      x.tipo === 'cadena' && [h('h2', {}, `Se avería: ${minuscula(p.nombre)}`), h('p', { class: 'entrada' }, '¿Qué deja de funcionar al momento?'), h('div', { class: 'opciones' }, x.opciones.map(opcion))],
      x.tipo === 'tocar' && [h('h2', {}, `Encuentra: ${minuscula(p.nombre)}`), h('p', { class: 'entrada' }, app.fotos ? 'Tócalo en el buque. Puedes acercarte y cambiar de vista.' : 'Tócalo en el buque. Puedes girar, acercarte y cambiar de vista.'), h('div', { class: 'botones' }, h('button', { class: 'boton dos', onclick: () => responder(null) }, 'No lo encuentro'))],
      h('div', { id: 'correccion', 'aria-live': 'polite' }), salida()); $('panel').scrollTop = 0;
  }
  const cabecera = () => [h('div', { class: 'pasos', role: 'img', 'aria-label': `Pregunta ${i + 1} de ${q.length}` }, h('i', { style: `width:${(i + 1) / q.length * 100}%` })), h('p', { class: 'de' }, `Pregunta ${i + 1} de ${q.length}. Llevas ${bien} ${bien === 1 ? 'acierto' : 'aciertos'}.`)];
  const salida = () => h('div', { class: 'botones' }, h('button', { class: 'volver', style: 'margin:0 0 0 -10px', onclick: () => app.elegir(null) }, 'Dejarlo aquí'));

  function responder(id) {
    if (hecha) return; hecha = true;
    const x = q[i], buena = x.tipo === 'cadena' ? x.cae : x.id, ok = id === buena, p = PIEZA[buena];
    if (ok) bien++; else fallos.push(x.id);
    for (const b of $('panel').querySelectorAll('.opcion')) { b.disabled = true; if (b.dataset.id === buena) b.classList.add('acierto'); else if (b.dataset.id === id) b.classList.add('fallo'); }
    if (x.tipo !== 'ver') { app.exp.elegir(x.id); if (x.tipo === 'cadena') app.exp.conectar([], [x.cae]); app.exp.enfocar(x.id); }
    const sigue = h('button', { class: 'boton', onclick: () => { i++; i < q.length ? pregunta() : nota(); } }, i < q.length - 1 ? 'Siguiente' : 'Ver mi nota');
    poner($('correccion'), h('div', { class: 'apunte' }, h('h3', {}, ok ? 'Correcto' : id && x.tipo === 'tocar' ? `Eso es: ${minuscula(PIEZA[id].nombre)}. Lo que buscabas es lo iluminado.` : `Era: ${minuscula(p.nombre)}`), h('p', {}, x.tipo === 'cadena' ? `${p.nombre}. ${x.motivo}` : p.resumen)), h('div', { class: 'botones' }, sigue)); sigue.focus({ preventScroll: true }); sigue.scrollIntoView({ block: 'nearest' });
  }

  function nota() {
    activo = false; app.exp.elegir(null); app.vista('exterior'); const malas = [...new Set(fallos)];
    poner($('panel'), h('h2', {}, `${bien} de ${q.length}`), h('p', { class: 'entrada' }, bien === q.length ? 'Ni un fallo. Ya puedes hacer tú de guía.' : bien >= 7 ? 'Muy bien. Conoces el buque.' : bien >= 4 ? 'Vas por buen camino. Repasa lo que se te ha resistido.' : 'Date una vuelta con el recorrido guiado y vuelve a intentarlo.'),
      malas.length > 0 && h('section', {}, h('h3', {}, 'Para repasar'), fichas(malas, app)),
      h('div', { class: 'botones' }, h('button', { class: 'boton', onclick: empezar }, 'Otras diez preguntas'), h('button', { class: 'boton dos', onclick: () => app.recorrido(0) }, 'Recorrido guiado'))); $('panel').scrollTop = 0;
  }
  function empezar() { q = preparar(); i = bien = 0; fallos = []; activo = true; pregunta(); }

  return { empezar, terminar() { activo = false; }, get activo() { return activo; }, tocada(id) { if (id && q[i].tipo === 'tocar') responder(id); } };
}
