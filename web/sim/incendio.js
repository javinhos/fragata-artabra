// Incendios, local a local.
//
// Un fuego crece según la curva «t al cuadrado» que se usa en ingeniería de incendios:
// Q = α·t². La potencia Q calienta el local; el calor se escapa por las paredes y,
// si dura lo bastante, prende el local de al lado.

import { P } from './parametros.js';
import { LOCALES, LOCAL, vecinosDe } from '../datos/locales.js';
const F = P.fuego;

export const CON_CO2 = ['maq-proa', 'cam-turbina', 'cam-motores', 'maq-popa'];
const VECINOS = Object.fromEntries(LOCALES.map(l => [l.id, vecinosDe(l.id)]));

const GEO = Object.fromEntries(LOCALES.map(l => {
  const a = l.x1 - l.x0, h = l.y1 - l.y0, b = 13;
  return [l.id, { volumen: a * b * h * 0.85, paredes: 2 * (a * b + a * h + b * h) }];
}));

export function crearFuego() {
  return Object.fromEntries(LOCALES.map(l => [l.id, {
    arde: false, q: 0, t: 0, temp: F.ambiente, humo: 0, dosis: 0, quemado: 0,
    niebla: false, co2: 0, // co2: 0 nada, >0 segundos hasta la descarga, -1 inundado de gas
  }]));
}

export function prender(sim, id, q = 5) {
  const f = sim.estado.fuego[id];
  if (f.arde || f.quemado > F.carga[LOCAL[id].tipo]) return;   // lo que ya ardió entero no vuelve a prender
  f.arde = true; f.q = q; f.t = Math.sqrt(q / F.alfa[LOCAL[id].tipo]); f.dosis = 0;
  if (!f.contado) { f.contado = true; sim.estado.peor.locales++; }   // salas distintas que han ardido
  sim.avisar('mal', `Fuego en ${enLocal(id)}.`, null, id);
}

export function pasoFuego(sim, dt) {
  const hayAgua = sim.estado.servicios.niebla !== 'caido';
  const hayPresion = sim.estado.servicios['bombas-incendio'] !== 'caido';

  for (const l of LOCALES) {
    const f = sim.estado.fuego[l.id], g = GEO[l.id];
    const equipos = sim.equiposEn(x => x.id === l.id, 'fuego').length;

    // Descarga de CO2, con su aviso previo
    if (f.co2 > 0) {
      f.co2 -= dt;
      if (f.co2 <= 0) { f.co2 = -1; sim.avisar('info', `CO₂ descargado en ${enLocal(l.id)}.`, 'co2', l.id); }
    }

    if (f.arde) {
      f.t += dt;
      const techo = F.maximo[l.tipo];
      const alfa = F.alfa[l.tipo];
      const crece = 2 * alfa * f.t * (1 - f.q / techo);
      let k = 0;
      f.quemado += f.q * dt / 1000;
      if (f.quemado > F.carga[l.tipo]) k += 1 / 240;             // se acaba lo que hay para quemar
      if (f.niebla && hayAgua) k += F.kNiebla;
      if (equipos && hayPresion) k += equipos * F.kEquipo;
      if (f.co2 === -1) k += F.kCo2;
      if (l.comp && sim.estado.flotacion.comps[l.comp].nivel > l.y0 + (l.y1 - l.y0) * 0.6) k += 1 / 20; // bajo el agua no arde nada
      f.q = Math.max(0, f.q + (k > 0 ? -k * (f.q + 60) : crece) * dt);
      if (k > 0) f.t = Math.sqrt(f.q / alfa);   // si se deja de atacar, vuelve a crecer desde aquí
      if (l.comp) {
        const agua = (f.niebla && hayAgua ? F.aguaNiebla : 0) + (hayPresion ? equipos * F.aguaEquipo : 0);
        const c = sim.estado.flotacion.comps[l.comp];
        c.extra = (c.extra ?? 0) + agua;
      }
      if (f.q <= 1) {
        f.arde = false; f.q = 0; f.niebla = false;
        sim.avisar('bien', `Fuego apagado en ${enLocal(l.id)}.`, null, l.id);
      }
    }
    const calor = f.q * F.conveccion - (f.temp - F.ambiente) * g.paredes * F.perdidasPorM2 * (f.niebla ? 3 : 1);
    f.temp += calor * dt / (g.volumen * F.capacidadPorM3);
    const humoMeta = f.arde ? Math.min(1, f.q / 600) : 0;
    f.humo += (humoMeta - f.humo) * Math.min(1, dt / (f.arde ? 40 : 240));
  }

  // Contagio a los vecinos
  for (const l of LOCALES) {
    const f = sim.estado.fuego[l.id];
    if (!f.arde || f.temp < F.contagio) continue;
    for (const v of VECINOS[l.id]) {
      const o = sim.estado.fuego[v];
      if (o.arde || o.co2 === -1) continue;
      const refrescado = sim.equiposEn(x => x.id === v).length > 0 || (o.niebla && hayAgua);
      if (refrescado) continue;
      o.dosis += (f.temp - F.contagio) * dt;
      if (o.dosis > F.dosisContagio) prender(sim, v);
    }
  }
}

const enLocal = id => LOCAL[id].nombre.toLowerCase();
