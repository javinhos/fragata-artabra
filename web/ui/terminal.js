// Ventana de la consola de red. La lógica está en sim/consola.js; aquí solo hay teclado y texto.
import { h, $ } from './dom.js';
import { ejecutar, SUGERENCIAS } from '../sim/consola.js';
import { NODOS, ENLACES, SEGMENTOS } from '../sim/red.js';

export function crearConsola(app) {
  const pasado = []; let i = 0, abierta = false;
  const salida = h('div', { class: 'salida', role: 'log', 'aria-label': 'Respuestas de la consola', tabindex: 0 });
  const campo = h('input', { id: 'consola-orden', 'aria-label': 'Orden para la consola', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'help' });
  const forma = h('form', { onsubmit: e => { e.preventDefault(); const l = campo.value; campo.value = ''; correr(l); } }, h('label', { for: 'consola-orden' }, 'artabra#'), campo, h('button', { class: 'boton' }, 'Enviar'));
  const rapidas = h('div', { class: 'rapidas' }, ['show topology', 'show interfaces', 'show vlan', 'show access-log summary', 'ping sw-puente', 'traceroute sw-puente', 'help'].map(c => h('button', { type: 'button', onclick: () => correr(c) }, c)));
  const nodo = h('section', { id: 'consola', 'aria-label': 'Consola de red', hidden: true }, h('header', {}, h('b', {}, 'Consola de red'), h('button', { type: 'button', onclick: () => alternar(false) }, 'Cerrar')), salida, rapidas, forma);
  $('escena').append(nodo);

  const decir = (texto, clase) => { salida.append(h('pre', { class: clase }, texto)); while (salida.childElementCount > 120) salida.firstElementChild.remove(); salida.scrollTop = salida.scrollHeight; };
  function correr(l) {
    const sim = app.simulador.sim; if (!l.trim() || !sim) return;
    pasado.push(l); i = pasado.length;
    if (/^cl(ear|s)?$/i.test(l.trim())) { salida.replaceChildren(); return; }
    decir('artabra# ' + l, 'orden'); const r = ejecutar(sim, l); if (r.length) decir(r.join('\n')); app.simulador.refrescar();
  }
  const palabras = () => [...SUGERENCIAS, ...NODOS.flatMap(n => [`ping ${n.id}`, `traceroute ${n.id}`]), ...ENLACES.flatMap(e => [`interface ${e.id} shutdown`, `interface ${e.id} no shutdown`]), ...Object.keys(SEGMENTOS).flatMap(s => [`vlan ${s} isolate`, `vlan ${s} connect`])];
  campo.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); i = Math.max(0, Math.min(pasado.length, i + (e.key === 'ArrowUp' ? -1 : 1))); campo.value = pasado[i] ?? ''; }
    if (e.key === 'Tab' && !e.shiftKey && campo.value) { // completa hasta donde coinciden todas las opciones
      const op = palabras().filter(p => p.startsWith(campo.value.toLowerCase())); if (!op.length) return; e.preventDefault();
      let c = op[0]; for (const o of op) while (!o.startsWith(c)) c = c.slice(0, -1);
      if (c === campo.value && op.length > 1) decir(op.slice(0, 12).join('\n')); campo.value = c;
    }
    if (e.key === 'Escape') { e.stopPropagation(); alternar(false); }
  });
  function alternar(si = !abierta) {
    abierta = si && !!app.simulador.sim; nodo.hidden = !abierta; const b = $('abrir-consola'); b?.setAttribute('aria-pressed', String(abierta));
    if (abierta) { if (!salida.childElementCount) decir('Estás conectado a la red del buque desde la central de plataforma.\nLas órdenes se parecen a las de un conmutador Cisco. Escribe «help» para verlas; el tabulador completa.'); if (!matchMedia('(pointer: coarse)').matches) campo.focus(); }
    else if (document.activeElement === document.body) b?.focus();
  }
  return { alternar, correr, limpiar: () => salida.replaceChildren(), get abierta() { return abierta; } };
}
