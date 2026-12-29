// Piloto automático: qué haría un jefe de seguridad interior sensato, con reglas sencillas.
// Mira el estado una vez por segundo y manda, como mucho, una orden cada vez.
// Lo usan las guardias sorpresa (botón «Ver cómo se resuelve») y las pruebas.

import { LOCAL, LOCALES } from '../datos/locales.js';
import { PIEZA } from '../datos/piezas.js';
import { ENLACES, NODO, activo } from './red.js';

const URGENTES = ['bombas-incendio', 'cuadro-proa', 'cuadro-popa', 'enfriadoras', 'bombas-achique', 'generador-1', 'generador-3'];

// El que recibe más negativas de direcciones distintas.
function sospechoso(r) {
  const n = {}; for (const f of r.filas) if (f.accion === 'deny') (n[f.de] ??= new Set()).add(f.a);
  return Object.keys(n).sort((a, b) => n[b].size - n[a].size)[0];
}

export function decidir(sim) {
  const e = sim.estado, libres = e.equipos.filter(q => q.estado === 'libre').length;
  const van = (tipo, f) => e.equipos.filter(q => q.tarea?.tipo === tipo && f(q.tarea)).length;

  // 1. Lo que no necesita gente
  if (e.flotacion.puertas === 'abiertas') return ['puertas', { valor: 'cerradas' }];
  if (!e.red.segmentada) return ['segmentacion', { valor: true }];
  for (const [id, s] of Object.entries(e.red.segmentos)) {
    // La red de mando solo se corta si ya no es de fiar: sin ella no hay CIC ni radar.
    if (s.detectado && !s.aislado && (id !== 'mando' || !s.fiable)) return ['aislar', { segmento: id, valor: true }];
    if (!s.detectado && s.aislado) return ['aislar', { segmento: id, valor: false }];
  }
  if (e.red.rastro && !e.red.rastro.aislado && e.tiempo > 30) return ['cuarentena', { ip: sospechoso(e.red.rastro) }];
  const g = e.electrica.generadores, arrancando = Object.values(g).some(x => x.estado === 'arrancando');
  if (!arrancando && (!e.electrica.vivo.proa || !e.electrica.vivo.popa || Object.keys(e.electrica.cortadas).length)) {
    const id = Object.keys(g).find(x => g[x].estado === 'parado' && !e.danos['cuadro-' + (x < 'generador-3' ? 'proa' : 'popa')]);
    if (id) return ['arrancar-generador', { id }];
  }
  const fuegos = LOCALES.filter(l => e.fuego[l.id].arde).sort((a, b) => e.fuego[b.id].q - e.fuego[a.id].q);
  for (const l of fuegos) if (!e.fuego[l.id].niebla && e.servicios.niebla !== 'caido') return ['niebla', { local: l.id, valor: true }];
  if (!libres) return null;

  // 2. Agua, fuego y reparaciones, por ese orden
  for (const [id, c] of Object.entries(e.flotacion.comps)) {
    if (c.brecha <= 0) continue;
    const local = LOCALES.filter(l => l.comp === id).sort((a, b) => a.y0 - b.y0)[0].id;
    if (van('taponar', t => LOCAL[t.local].comp === id) < (fuegos.length ? 1 : 2)) return ['enviar', { tipo: 'taponar', local }];
  }
  // Agua sin agujero: si las bombas fijas no pueden con ella, un equipo con la portátil.
  for (const [id, c] of Object.entries(e.flotacion.comps)) {
    const local = LOCALES.filter(l => l.comp === id).sort((a, b) => a.y0 - b.y0)[0].id;
    if (c.brecha <= 0 && c.agua > 15 && e.servicios['bombas-achique'] === 'caido' && !van('taponar', t => LOCAL[t.local].comp === id)) return ['enviar', { tipo: 'taponar', local }];
  }
  for (const l of fuegos) if (van('fuego', t => t.local === l.id) < 1) return ['enviar', { tipo: 'fuego', local: l.id }];
  const rotas = Object.keys(e.danos).sort((a, b) => (URGENTES.indexOf(b) >= 0) - (URGENTES.indexOf(a) >= 0));
  for (const id of rotas) {
    const local = PIEZA[id].local ?? 'central';
    if (!van('reparar', t => t.objetivo === id) && sim.puedeEntrar(local).ok) return ['enviar', { tipo: 'reparar', local, objetivo: id }];
  }
  const corte = ENLACES.find(x => !e.red.enlaces[x.id]);
  if (corte && !van('reparar', t => t.objetivo === 'anillo')) return ['enviar', { tipo: 'reparar', local: NODO[corte.a].local, objetivo: 'anillo' }];
  for (const [id, s] of Object.entries(e.red.segmentos)) if (s.detectado && !van('limpiar', t => t.objetivo === id)) return ['enviar', { tipo: 'limpiar', local: 'cpd-proa', objetivo: id }];
  return null;
}
