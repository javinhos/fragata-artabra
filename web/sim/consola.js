// Consola de red del buque, con órdenes al estilo de un conmutador Cisco.
// Es una función pura: recibe el simulador y una línea de texto, y devuelve líneas de texto.
// Así funciona igual en la web, en la terminal y en las pruebas.

import { lineaRegistro, resumenRegistro } from './registros.js';
import { NODOS, NODO, ENLACES, SEGMENTOS, activo, camino } from './red.js';

const IP = Object.fromEntries(NODOS.map((n, i) => [n.id, `10.40.0.${i + 1}`]));
const DESDE = 'sw-central';                       // la consola está en la central de plataforma
const col = (t, n) => String(t).padEnd(n).slice(0, n);
const reloj = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const buscarNodo = t => NODOS.find(n => n.id === t || IP[n.id] === t || llano(n.nombre) === t || n.id.replace('sw-', '').replace('nucleo-', 'central-') === t);
const buscarSegmento = t => Object.keys(SEGMENTOS).find(s => s.startsWith(t.slice(0, 5)) && t.length > 3);

export const AYUDA = [
  'show topology              dibuja el anillo y dice qué tramo falla',
  'show interfaces            estado de cada tramo de fibra',
  'show vlan                  las tres redes y sus equipos infectados',
  'show logging               últimos avisos de la red',
  'show access-log            quién ha llamado a quién (si hay un caso abierto)',
  'show access-log summary    lo mismo, contado por equipo',
  'quarantine <ip>            desconecta un solo equipo',
  '<orden> | include <texto>  deja solo las líneas que contengan ese texto',
  'ping <nodo>                comprueba si se llega (nombre o IP)',
  'traceroute <nodo>          por dónde pasan los datos',
  'interface <tramo> shutdown | no shutdown',
  'vlan <red> isolate | connect',
  'firewall on | off          segmentación entre redes',
  'clear                      limpia la pantalla',
];

export const SUGERENCIAS = ['show topology', 'show interfaces', 'show vlan', 'show logging', 'show access-log', 'show access-log summary', 'quarantine ', 'ping ', 'traceroute ', 'interface ', 'vlan ', 'firewall on', 'firewall off', 'help', 'clear'];

export function ejecutar(sim, linea) {
  const tubo = linea.match(/^(.*?)\|\s*(?:include|inc|i)\s+(.+)$/i);
  if (tubo) { const q = llano(tubo[2].trim()), l = ejecutar(sim, tubo[1]).filter(x => llano(x).includes(q)); return l.length ? l : ['Ninguna línea contiene ese texto.']; }
  const p = llano(linea.trim()).split(/\s+/), r = sim.estado.red, [o, a, ...resto] = p;
  const es = (x, larga, min = 2) => x && x.length >= min && larga.startsWith(x);        // admite abreviaturas: «sh int»
  if (!o) return [];
  if (o === '?' || es(o, 'help', 1) || es(o, 'ayuda')) return AYUDA;

  if (es(o, 'show')) {
    if (es(a, 'topology')) return dibujar(r);
    if (es(a, 'interfaces')) return [col('Tramo', 9) + col('Entre', 38) + 'Estado', ...ENLACES.map(e => col(e.id, 9) + col(`${NODO[e.a].nombre} y ${NODO[e.b].nombre}`, 38) + (!r.enlaces[e.id] ? 'down (fibra cortada)' : r.apagados[e.id] ? 'administratively down' : r.vivos[e.a] && r.vivos[e.b] ? 'up' : 'down (nodo sin servicio)'))];
    if (es(a, 'vlan')) return [col('VLAN', 6) + col('Nombre', 17) + col('Equipos', 9) + col('Infectados', 12) + 'Estado', ...Object.entries(SEGMENTOS).map(([id, s], i) => col((i + 1) * 10, 6) + col(s.nombre, 17) + col(s.equipos, 9) + col(r.segmentos[id].detectado ? Math.round(r.segmentos[id].infectados) : 0, 12) + (r.segmentos[id].aislado ? 'aislada' : 'activa')), '', `Cortafuegos entre redes: ${r.segmentada ? 'activo' : 'DESACTIVADO, todo ve a todo'}`];
    if (es(a, 'logging')) { const s = sim.estado.sucesos.filter(x => /red|fibra|conexi|infect|servidor|segment/i.test(x.texto)).slice(-10); return s.length ? s.map(x => `${reloj(x.t)}  ${x.texto}`) : ['No hay avisos de red.']; }
    if (es(a, 'access-log')) { if (!r.rastro) return ['No hay ningún caso abierto. Empieza el escenario «Sigue el rastro».']; return es(resto[0], 'summary') ? resumenRegistro(r.rastro) : r.rastro.filas.map(lineaRegistro); }
    return ['Uso: show topology | interfaces | vlan | logging | access-log'];
  }

  if (es(o, 'ping') || es(o, 'traceroute', 3) || o === 'tracert') {
    const n = buscarNodo([a, ...resto].filter(Boolean).join(' '));
    if (!n) return [a ? `No existe el nodo «${a}».` : `Uso: ${o} <nodo>`, 'Nodos: ' + NODOS.map(x => x.id).join(', ')];
    const c = camino(r, DESDE, n.id);
    if (es(o, 'ping')) return c ? [`Enviando 5 paquetes a ${n.nombre} (${IP[n.id]}):`, '!!!!!', `100 % recibidos, ${((c.length - 1) * 0.3 + 0.2).toFixed(1).replace('.', ',')} ms`] : [`Enviando 5 paquetes a ${n.nombre} (${IP[n.id]}):`, '.....', '0 % recibidos. No hay ningún camino hasta ahí.'];
    if (!c) { const v = alcanza(r); return [`Camino hasta ${n.nombre}:`, ` 1  ${NODO[DESDE].nombre} (${IP[DESDE]})`, ' 2  * * *', `Desde aquí solo se llega a: ${v.join(', ')}.`]; }
    return [`Camino hasta ${n.nombre}:`, ...c.map((x, i) => ` ${String(i + 1).padStart(2)}  ${NODO[x].nombre} (${IP[x]})`)];
  }

  if (es(o, 'interface', 3)) {
    const e = ENLACES.find(x => x.id === a);
    if (!e) return ['Uso: interface <tramo> shutdown | no shutdown', 'Tramos: ' + ENLACES.map(x => x.id).join(', ')];
    const q = resto.join(' ');
    if (es(q, 'shutdown', 4)) { sim.orden('tramo', { id: a, valor: false }); return [`${a}: administratively down`]; }
    if (/^no sh/.test(q)) { sim.orden('tramo', { id: a, valor: true }); return [r.enlaces[a] ? `${a}: up` : `${a}: down. La fibra está cortada: hace falta un equipo para empalmarla.`]; }
    return [`¿Qué quieres hacer con ${a}? shutdown | no shutdown`];
  }

  if (es(o, 'vlan')) {
    const s = a && buscarSegmento(a), q = resto[0];
    if (!s || !(es(q, 'isolate') || es(q, 'aislar') || es(q, 'connect') || es(q, 'conectar'))) return ['Uso: vlan mando | plataforma | administracion  isolate | connect'];
    const valor = es(q, 'isolate') || es(q, 'aislar'); sim.orden('aislar', { segmento: s, valor });
    return [`Red de ${SEGMENTOS[s].nombre.toLowerCase()}: ${valor ? 'aislada' : 'conectada'}`];
  }
  if (es(o, 'quarantine', 4) || es(o, 'cuarentena', 4)) {
    if (!a) return ['Uso: quarantine <ip>'];
    const antes = r.rastro?.errores, x = sim.orden('cuarentena', { ip: a });
    return [!x.ok ? x.motivo : r.rastro.errores > antes ? `${a}: desconectado… y estaba limpio. Se vuelve a conectar. Busca otra pista.` : `${a}: en cuarentena. Lo has encontrado.`];
  }
  if (es(o, 'firewall', 4)) {
    if (!['on', 'off'].includes(a)) return ['Uso: firewall on | off'];
    sim.orden('segmentacion', { valor: a === 'on' }); return [a === 'on' ? 'Segmentación activa.' : 'Segmentación desactivada: todo ve a todo.'];
  }
  return [`Orden desconocida: ${o}. Escribe «help».`];
}

const alcanza = r => NODOS.filter(n => camino(r, DESDE, n.id)).map(n => n.nombre);

function dibujar(r) {
  const n = i => { const x = NODOS[i]; return (r.vivos[x.id] ? (r.llega[x.id] ? '[ ' : '[?') : '[X') + ' ' + col(x.nombre, 17) + ']'; };
  const v = id => activo(r, id), raya = id => v(id) ? '|' : 'X', horiz = id => v(id) ? '-----' : '--X--';
  // Los nodos 0 a 4 bajan por la izquierda y del 9 al 5 por la derecha: así se ve el círculo.
  const f = [];
  for (let i = 0; i < 5; i++) {
    const union = i === 0 ? horiz('f10') : i === 4 ? horiz('f5') : '     ';
    f.push(`${n(i)}${union}${n(9 - i)}`);
    if (i < 4) f.push(`          ${raya('f' + (i + 1))}${' '.repeat(25)}${raya('f' + (9 - i))}`);
  }
  return [...f, '', `Línea directa entre centrales: ${v('directa') ? 'up' : 'down'}`, r.grupos > 1 ? `La red está partida en ${r.grupos} trozos. Con «?» van los nodos que no llegan a los servidores.` : ENLACES.some(e => !v(e.id)) ? 'Hay tramos caídos, pero todos los nodos se ven.' : 'Todo conectado.'];
}
