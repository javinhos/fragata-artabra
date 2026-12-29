// Red de datos: un anillo de conmutadores, una línea directa entre los dos centrales
// y tres segmentos separados por el cortafuegos.
//
// Cada paso se recorre el grafo (búsqueda en anchura) para saber quién llega a quién.
// La intrusión es un modelo de contagio sencillo: sirve para ver por qué se segmenta
// una red y por qué aislar pronto es más barato que limpiar tarde. No usa técnicas reales.

import { P } from './parametros.js';
const R = P.red;

// El orden de la lista es el orden del anillo.
export const NODOS = [
  { id: 'nucleo-proa',  nombre: 'Central de proa',   local: 'cpd-proa',       pieza: 'nucleo-proa' },
  { id: 'sw-cic',       nombre: 'CIC',               local: 'cic',            cuadro: 'proa' },
  { id: 'sw-puente',    nombre: 'Puente',            local: 'puente',         cuadro: 'proa' },
  { id: 'sw-mastil',    nombre: 'Mástil',            local: 'comunicaciones', cuadro: 'proa' },
  { id: 'sw-hangar',    nombre: 'Hangar',            local: 'hangar',         cuadro: 'popa' },
  { id: 'nucleo-popa',  nombre: 'Central de popa',   local: 'cpd-popa',       pieza: 'nucleo-popa' },
  { id: 'sw-maq-popa',  nombre: 'Máquinas de popa',  local: 'maq-popa',       cuadro: 'popa' },
  { id: 'sw-central',   nombre: 'Plataforma',        local: 'central',        cuadro: 'popa' },
  { id: 'sw-maq-proa',  nombre: 'Máquinas de proa',  local: 'maq-proa',       cuadro: 'proa' },
  { id: 'sw-vida',      nombre: 'Alojamientos',      local: 'aloj-proa',      cuadro: 'proa' },
];
export const NODO = Object.fromEntries(NODOS.map(n => [n.id, n]));
export const ENLACES = [
  ...NODOS.map((n, i) => ({ id: 'f' + (i + 1), a: n.id, b: NODOS[(i + 1) % NODOS.length].id })),
  { id: 'directa', a: 'nucleo-proa', b: 'nucleo-popa' },
];
export const SEGMENTOS = {
  mando:          { nombre: 'Mando',          equipos: 40 },
  plataforma:     { nombre: 'Plataforma',     equipos: 60 },
  administracion: { nombre: 'Administración', equipos: 120 },
};

export function crearRed() {
  return {
    enlaces: Object.fromEntries(ENLACES.map(e => [e.id, true])), // false = fibra cortada
    apagados: {},                                                // tramos cerrados a mano desde la consola
    vivos: Object.fromEntries(NODOS.map(n => [n.id, true])),
    llega: Object.fromEntries(NODOS.map(n => [n.id, true])), // llega a algún servidor vivo
    rastro: null,              // registro de accesos del escenario «Sigue el rastro»
    grupos: 1,
    segmentada: true,
    segmentos: Object.fromEntries(Object.keys(SEGMENTOS).map(s => [s, { infectados: 0, aislado: false, detectado: false, fiable: true }])),
    cobertura: 1,
  };
}

export const activo = (red, id) => red.enlaces[id] && !red.apagados[id];

// Camino más corto entre dos nodos, o null si no lo hay.
export function camino(red, desde, hasta) {
  if (!red.vivos[desde] || !red.vivos[hasta]) return null;
  const previo = { [desde]: null }, cola = [desde];
  while (cola.length) {
    const n = cola.shift();
    if (n === hasta) { const c = []; for (let x = n; x; x = previo[x]) c.unshift(x); return c; }
    for (const e of ENLACES) {
      if (!activo(red, e.id)) continue;
      const o = e.a === n ? e.b : e.b === n ? e.a : null;
      if (o && red.vivos[o] && !(o in previo)) { previo[o] = n; cola.push(o); }
    }
  }
  return null;
}

// Conjunto de nodos alcanzables desde uno, por enlaces y nodos vivos.
export function alcanzables(red, desde) {
  const visto = new Set();
  if (!red.vivos[desde]) return visto;
  const cola = [desde]; visto.add(desde);
  while (cola.length) {
    const n = cola.shift();
    for (const e of ENLACES) {
      if (!activo(red, e.id)) continue;
      const o = e.a === n ? e.b : e.b === n ? e.a : null;
      if (o && red.vivos[o] && !visto.has(o)) { visto.add(o); cola.push(o); }
    }
  }
  return visto;
}

export function pasoRed(sim, dt) {
  const r = sim.estado.red, e = sim.estado.electrica, serv = sim.estado.servicios;
  const vivo = e.vivo, sai = e.saiKwh > 0 && !sim.estado.danos.baterias;

  for (const n of NODOS) {
    const roto = sim.estado.danos[n.id];
    const quemado = sim.localPerdido(n.local);
    // Los conmutadores de acceso gastan poco: tiran de cualquier cuadro o de su batería.
    const luz = n.pieza ? serv[n.pieza] !== 'caido' : (vivo.proa || vivo.popa || sai);
    r.vivos[n.id] = !roto && !quemado && luz;
  }

  const servidores = [['servidores-proa', 'nucleo-proa'], ['servidores-popa', 'nucleo-popa']]
    .filter(([s]) => serv[s] !== 'caido').map(([, n]) => n);
  const conServidor = new Set(servidores.flatMap(n => [...alcanzables(r, n)]));
  let llegan = 0;
  for (const n of NODOS) {
    const antes = r.llega[n.id];
    r.llega[n.id] = conServidor.has(n.id);
    if (r.llega[n.id]) llegan++;
    if (antes && !r.llega[n.id]) sim.avisar('mal', `${n.nombre}: sin conexión con los servidores.`, n.pieza ?? 'anillo');
    if (!antes && r.llega[n.id]) sim.avisar('bien', `${n.nombre}: conexión recuperada.`, n.pieza ?? 'anillo');
  }
  r.cobertura = llegan / NODOS.length;

  // Cuántos trozos sueltos hay
  const pendientes = new Set(NODOS.filter(n => r.vivos[n.id]).map(n => n.id));
  r.grupos = 0;
  while (pendientes.size) {
    r.grupos++;
    for (const n of alcanzables(r, pendientes.values().next().value)) pendientes.delete(n);
  }

  // Intrusión
  const cortafuegos = r.segmentada && serv.cortafuegos !== 'caido';
  for (const [id, s] of Object.entries(r.segmentos)) {
    const N = SEGMENTOS[id].equipos;
    if (cortafuegos && s.infectados < 0.5) s.infectados = 0;   // menos de medio equipo no es una infección
    if (s.infectados > 0 && !s.aislado) {
      s.infectados = Math.min(N, s.infectados + R.contagio * s.infectados * (1 - s.infectados / N) * dt);
      if (!cortafuegos) {
        for (const [otro, o] of Object.entries(r.segmentos)) {
          if (otro !== id && !o.aislado) o.infectados = Math.min(SEGMENTOS[otro].equipos, o.infectados + R.saltoSinCortafuegos * (s.infectados / N) * 6 * dt);
        }
      }
    }
    const limpiadores = sim.equiposEn(x => x.id === 'cpd-proa' || x.id === 'cpd-popa', 'limpiar', id).length;
    if (limpiadores && s.infectados > 0) {
      s.infectados = Math.max(0, s.infectados - R.limpieza * limpiadores * (s.aislado ? 3 : 1) * dt);
      if (s.infectados < 0.5) { s.infectados = 0; s.detectado = false; sim.avisar('bien', `Red de ${SEGMENTOS[id].nombre.toLowerCase()} limpia.`, 'cortafuegos'); }
    }
    if (!s.detectado && s.infectados >= R.deteccion) {
      s.detectado = true;
      sim.avisar('mal', `Actividad extraña en la red de ${SEGMENTOS[id].nombre.toLowerCase()}: hay equipos infectados.`, 'cortafuegos');
    }
    const eraFiable = s.fiable;
    s.fiable = !s.aislado && s.infectados / N < R.perdida;
    if (eraFiable && !s.fiable && !s.aislado) sim.avisar('mal', `La red de ${SEGMENTOS[id].nombre.toLowerCase()} ya no es de fiar.`, 'cortafuegos');
  }
}
