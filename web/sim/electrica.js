// Planta eléctrica: cuatro generadores, dos cuadros, un acoplamiento y las baterías.
//
// Cada paso:
//   1. avanza los arranques;
//   2. forma las «islas»: con el acoplamiento cerrado hay una sola; abierto, una por cuadro;
//   3. si falta potencia, primero frena los motores y después corta cargas por prioridad;
//   4. si sobra durante un rato, reconecta lo cortado, de lo más importante a lo menos.

import { P } from './parametros.js';
import { PIEZAS } from '../datos/piezas.js';

const E = P.energia;
export const CARGAS = PIEZAS.filter(p => p.necesita?.kw).map(p => ({ id: p.id, nombre: p.nombre, ...p.necesita }));
export const CARGA = Object.fromEntries(CARGAS.map(c => [c.id, c]));
export const GENERADORES = [
  { id: 'generador-1', cuadro: 'proa' },
  { id: 'generador-2', cuadro: 'proa' },
  { id: 'generador-3', cuadro: 'popa' },
  { id: 'generador-4', cuadro: 'popa' },
];

export function crearElectrica() {
  return {
    generadores: {
      'generador-1': { estado: 'en-linea', t: 0 },
      'generador-2': { estado: 'parado', t: 0 },
      'generador-3': { estado: 'en-linea', t: 0 },
      'generador-4': { estado: 'en-linea', t: 0 },
    },
    acoplado: true,
    cortadas: {},              // id de carga -> true si está cortada para ahorrar
    estable: 0,                // s seguidos con margen de sobra
    vivo: { proa: true, popa: true },
    capacidad: 0, demanda: 0, motores: 0,
    islas: [],
    alimentadas: {},           // id de carga -> 'proa' | 'popa' | 'sai' | null
    saiKwh: E.saiKwh,
    saiEnUso: false,
  };
}

// De qué cuadro puede comer una carga ahora mismo.
function cuadroPara(c, vivo) {
  if (vivo[c.cuadro]) return c.cuadro;
  const otro = c.cuadro === 'proa' ? 'popa' : 'proa';
  return c.doble && vivo[otro] ? otro : null;
}

export function pasoElectrica(sim, dt) {
  const e = sim.estado.electrica;
  const danada = id => sim.estado.danos[id];
  const automatico = sim.estado.automatico && sim.estado.servicios['central-plataforma'] !== 'caido';

  // 1. Generadores
  const freno = impedimento(sim);
  if (freno && !e.freno) sim.avisar('mal', `Se paran los generadores: ${freno.toLowerCase()}`, 'cuadro-proa');
  e.freno = freno;
  for (const g of GENERADORES) {
    const s = e.generadores[g.id];
    if (freno && s.estado !== 'averiado') { s.estado = 'parado'; s.t = 0; }
    if (danada(g.id)) { s.estado = 'averiado'; s.t = 0; continue; }
    if (s.estado === 'averiado') s.estado = 'parado';
    if (s.estado === 'arrancando' && (s.t += dt) >= E.arranque) {
      s.estado = 'en-linea'; s.t = 0;
      sim.avisar('bien', `${nombreGen(g.id)} en línea.`, g.id);
    }
  }
  const cuadroOk = { proa: !danada('cuadro-proa'), popa: !danada('cuadro-popa') };
  const enLinea = g => e.generadores[g.id].estado === 'en-linea' && cuadroOk[g.cuadro];

  // 2. Islas
  const unida = e.acoplado && cuadroOk.proa && cuadroOk.popa;
  const islas = unida
    ? [{ cuadros: ['proa', 'popa'] }]
    : ['proa', 'popa'].filter(c => cuadroOk[c]).map(c => ({ cuadros: [c] }));
  for (const i of islas) {
    i.generadores = GENERADORES.filter(g => i.cuadros.includes(g.cuadro) && enLinea(g)).length;
    i.capacidad = i.generadores * E.potenciaGenerador;
  }
  const vivo = { proa: false, popa: false };
  for (const i of islas) for (const c of i.cuadros) vivo[c] = i.capacidad > 0;
  for (const c of ['proa', 'popa']) {
    if (e.vivo[c] && !vivo[c]) sim.avisar('mal', `Sin tensión en el cuadro de ${c}.`, 'cuadro-' + c);
    if (!e.vivo[c] && vivo[c]) sim.avisar('bien', `Vuelve la tensión al cuadro de ${c}.`, 'cuadro-' + c);
  }
  e.vivo = vivo;

  // 3. Reparto y cortes
  const islaDe = cuadro => islas.find(i => i.cuadros.includes(cuadro));
  for (const i of islas) { i.fija = 0; i.cortada = 0; i.cargas = []; }
  e.alimentadas = {};
  for (const c of CARGAS) {
    if (danada(c.id)) { e.alimentadas[c.id] = null; delete e.cortadas[c.id]; continue; }
    const q = cuadroPara(c, vivo);
    if (!q) { e.alimentadas[c.id] = null; continue; }
    const i = islaDe(q);
    i.cargas.push(c);
    if (e.cortadas[c.id]) { i.cortada += c.kw; e.alimentadas[c.id] = null; }
    else { i.fija += c.kw; e.alimentadas[c.id] = q; }
  }
  for (const i of islas) {
    if (i.capacidad <= 0) continue;
    // Se corta de menos a más importante y, a igualdad, lo que más gasta.
    const orden = i.cargas.filter(c => !e.cortadas[c.id]).sort((a, b) => b.prioridad - a.prioridad || b.kw - a.kw);
    const quitadas = [];
    while (i.fija > i.capacidad && orden.length) {
      const c = orden.shift();
      e.cortadas[c.id] = true; e.alimentadas[c.id] = null;
      i.fija -= c.kw; i.cortada += c.kw;
      quitadas.push(c.nombre);
    }
    if (quitadas.length) sim.avisar('aviso', `Falta potencia. Se corta: ${lista(quitadas)}.`, 'cuadro-' + i.cuadros[0]);
  }

  // Motores: se quedan con lo que sobra, hasta lo que pide el puente.
  const pedido = sim.estado.propulsion.pedidoElectrico; // kW por motor { babor, estribor }
  e.motoresDados = { babor: 0, estribor: 0 };
  for (const i of islas) i.motores = 0;
  for (const [lado, cuadro] of [['babor', 'proa'], ['estribor', 'popa']]) {
    const q = cuadroPara({ cuadro, doble: true }, vivo);
    if (!q || !pedido[lado]) continue;
    const i = islaDe(q);
    const companeros = Object.entries({ babor: 'proa', estribor: 'popa' })
      .filter(([l, c]) => pedido[l] && islaDe(cuadroPara({ cuadro: c, doble: true }, vivo)) === i).length;
    const libre = Math.max(0, i.capacidad * E.margenMotores - i.fija) / companeros;
    const kw = Math.min(pedido[lado], libre);
    e.motoresDados[lado] = kw;
    i.motores += kw;
  }

  // 4. Resumen y automatismos
  e.islas = islas.map(i => ({ cuadros: i.cuadros, generadores: i.generadores, capacidad: i.capacidad, demanda: i.fija + i.motores, cortada: i.cortada }));
  e.capacidad = suma(islas, 'capacidad');
  e.motores = suma(islas, 'motores');
  e.demanda = suma(islas, 'fija') + e.motores;
  const pedidoMotores = pedido.babor + pedido.estribor;

  let conMargen = true;
  for (const i of islas) {
    if (i.capacidad <= 0) { if (automatico) arrancarOtro(sim, i.cuadros); continue; }
    const parte = islas.length === 1 ? 1 : 0.5;
    const quiere = i.fija + i.cortada + pedidoMotores * parte;
    if (quiere > i.capacidad * E.umbralArranqueAuto || (i.cortada && i.fija + i.cortada > i.capacidad * E.umbralReconexion)) {
      conMargen = conMargen && i.fija < i.capacidad * E.umbralReconexion;
      if (automatico) arrancarOtro(sim, i.cuadros);
    }
  }
  // Apagón total: el generador de emergencia es cualquiera que esté sano.
  if (automatico && e.capacidad === 0) arrancarOtro(sim, ['proa', 'popa']);

  e.estable = conMargen ? e.estable + dt : 0;
  if (e.estable >= E.esperaReconexion) {
    for (const i of islas) {
      const c = i.cargas.filter(x => e.cortadas[x.id]).sort((a, b) => a.prioridad - b.prioridad || a.kw - b.kw)[0];
      if (c && i.fija + c.kw <= i.capacidad * E.umbralReconexion) {
        delete e.cortadas[c.id];
        e.estable = E.esperaReconexion - 2; // la siguiente, dos segundos después
        if (!Object.keys(e.cortadas).length) sim.avisar('bien', 'Todas las cargas cortadas vuelven a tener luz.', 'cuadro-proa');
      }
    }
  }

  // Baterías: cubren a quien tiene SAI y se ha quedado sin cuadro.
  let sai = 0;
  const saiVivo = !danada('baterias') && e.saiKwh > 0;
  for (const c of CARGAS) {
    if (c.sai && !e.alimentadas[c.id] && !danada(c.id) && !e.cortadas[c.id] && saiVivo) {
      e.alimentadas[c.id] = 'sai'; sai += c.kw;
    }
  }
  if (sai > 0) {
    if (!e.saiEnUso) sim.avisar('aviso', 'Las baterías sostienen la red, los servidores y las radios.', 'baterias');
    e.saiKwh = Math.max(0, e.saiKwh - sai * dt / 3600);
    if (e.saiKwh === 0) sim.avisar('mal', 'Baterías agotadas.', 'baterias');
  } else if (e.capacidad > 0) {
    e.saiKwh = Math.min(E.saiKwh, e.saiKwh + 60 * dt / 3600);
  }
  e.saiEnUso = sai > 0;
}

// Lo que deja sin funcionar a los cuatro generadores a la vez, o null.
export function impedimento(sim) {
  const { danos, propulsion } = sim.estado;
  if (danos.combustible || propulsion.combustible <= 0) return 'No les llega combustible.';
  if (danos.chimenea) return 'No pueden echar los humos: la chimenea está fuera de servicio.';
  return null;
}

export function arrancarOtro(sim, cuadros) {
  if (impedimento(sim)) return false;
  const g = sim.estado.electrica.generadores;
  if (GENERADORES.some(x => cuadros.includes(x.cuadro) && g[x.id].estado === 'arrancando')) return false;
  const libre = GENERADORES.find(x => cuadros.includes(x.cuadro) && g[x.id].estado === 'parado' && !sim.estado.danos['cuadro-' + x.cuadro]);
  if (!libre) return false;
  g[libre.id].estado = 'arrancando'; g[libre.id].t = 0;
  sim.avisar('info', `El automático arranca el ${nombreGen(libre.id).toLowerCase()}.`, libre.id);
  return true;
}

const nombreGen = id => 'Generador ' + id.slice(-1);
const suma = (a, k) => a.reduce((s, x) => s + x[k], 0);
export const lista = a => a.length <= 3 ? a.join(', ').toLowerCase() : `${a.slice(0, 3).join(', ').toLowerCase()} y ${a.length - 3} más`;
