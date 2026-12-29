// Refrigeración: qué temperatura tienen las salas con electrónica.
// Sin agua fría suben despacio; al pasar de un límite los equipos se apagan para no quemarse.
import { P } from './parametros.js';
const F = P.frio;
export const SALAS_FRIAS = ['cic', 'cpd-proa', 'cpd-popa', 'comunicaciones', 'cam-motores', 'puente'];

export function crearFrio() {
  return { salas: Object.fromEntries(SALAS_FRIAS.map(s => [s, { temp: F.normal, apagada: false }])), hay: true };
}

export function pasoFrio(sim, dt) {
  const s = sim.estado.frio;
  s.hay = sim.estado.servicios.enfriadoras !== 'caido';
  for (const id of SALAS_FRIAS) {
    const r = s.salas[id];
    const aporte = id === 'cam-motores' ? 0.6 : id === 'puente' ? 0.3 : 1; // unas salas se calientan más deprisa que otras
    if (!s.hay && !r.apagada) r.temp += F.subida * aporte * dt;
    else r.temp += (F.normal - r.temp) * Math.min(1, (s.hay ? F.bajada : F.bajada / 20) * dt / 10);
    if (!r.apagada && r.temp >= F.apagado) {
      r.apagada = true;
      sim.avisar('mal', `Demasiado calor en ${NOMBRE[id]}: los equipos se apagan solos.`, 'enfriadoras', id);
    } else if (r.apagada && r.temp < F.rearme && s.hay) {
      r.apagada = false;
      sim.avisar('bien', `Los equipos de ${NOMBRE[id]} vuelven a arrancar.`, 'enfriadoras', id);
    }
    if (!s.hay && !r.avisada && r.temp > F.aviso) { r.avisada = true; sim.avisar('aviso', `Sube la temperatura en ${NOMBRE[id]}.`, 'enfriadoras', id); }
    if (s.hay && r.temp < F.aviso - 4) r.avisada = false;
  }
}
const NOMBRE = { cic: 'el CIC', 'cpd-proa': 'los servidores de proa', 'cpd-popa': 'los servidores de popa', comunicaciones: 'comunicaciones', 'cam-motores': 'los motores', puente: 'el puente' };
