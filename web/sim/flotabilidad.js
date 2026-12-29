// Inundación y estabilidad.
//
// - Por un agujero entra agua a Q = Cd · A · √(2·g·h), con h la profundidad del agujero
//   por debajo del mar (o por debajo del agua que ya hay dentro).
// - El agua embarcada hunde el buque (inmersión), lo levanta de un extremo (asiento)
//   y lo tumba (escora).
// - El agua suelta que va de lado a lado resta estabilidad: es el efecto de superficie libre
//   y es lo que de verdad hace volcar a los barcos, más que el peso.

import { P } from './parametros.js';
import { BUQUE, COMPARTIMENTOS, CUBIERTAS } from '../datos/locales.js';
const F = P.flotacion;

export const COMP = COMPARTIMENTOS.map(c => {
  const largo = c.x1 - c.x0;
  const alto = CUBIERTAS.c1 - CUBIERTAS.plan;
  const area = largo * c.mangaMedia * 0.88;                // forma del casco
  return { ...c, largo, alto, area, x: (c.x0 + c.x1) / 2, volumen: area * alto * F.permeabilidad, inercia: largo * c.mangaMedia ** 3 / 12 };
});
export const indiceComp = id => COMP.findIndex(c => c.id === id);

export function crearFlotacion() {
  return {
    comps: Object.fromEntries(COMP.map(c => [c.id, { agua: 0, nivel: CUBIERTAS.plan, brecha: 0, yBrecha: 0, lado: 1, entra: 0, sale: 0 }])),
    puertas: 'cerradas',
    inmersion: 0, asiento: 0, escora: 0, gm: BUQUE.gm,
    aguaTotal: 0, francobordoMin: BUQUE.francobordo, perdido: null,
  };
}

export function abrirBrecha(sim, id, area, y = -2.5, lado = 1) {
  const c = sim.estado.flotacion.comps[id];
  c.brecha += area; c.yBrecha = y; c.lado = lado;
}

// Caudal con signo por un orificio, en m³/s: positivo si el agua entra.
export function caudal(area, yHueco, nivelFuera, nivelDentro) {
  const h = Math.max(0, nivelFuera - yHueco) - Math.max(0, nivelDentro - yHueco);
  return Math.sign(h) * F.cd * area * Math.sqrt(2 * F.g * Math.abs(h));
}

export function pasoFlotacion(sim, dt) {
  const f = sim.estado.flotacion;
  const nivelMar = c => f.inmersion + f.asiento * (c.x / BUQUE.esloraFlotacion); // en ejes del buque, el mar «sube»

  // Agua que entra por las brechas
  for (const c of COMP) {
    const k = f.comps[c.id];
    k.entra = 0; k.sale = 0;
    if (k.brecha > 0) {
      const q = caudal(k.brecha, k.yBrecha, nivelMar(c), k.nivel);
      k.entra = q * 3600;
      meter(k, c, q * dt);
    }
    if (k.extra) { meter(k, c, k.extra * dt / 3600); k.extra = 0; }  // agua de apagar fuegos
  }

  // Agua que pasa por las puertas abiertas
  if (f.puertas === 'abiertas') {
    for (let i = 0; i < COMP.length - 1; i++) {
      const a = COMP[i], b = COMP[i + 1], ka = f.comps[a.id], kb = f.comps[b.id];
      const q = caudal(F.pasoPuertas, F.umbralPuertas, ka.nivel, kb.nivel); // de a hacia b
      const v = Math.max(-kb.agua / 2, Math.min(ka.agua / 2, q * dt));
      if (v > 0 && kb.agua < 1 && !kb.brecha) kb.lado = ka.lado; // el agua que pasa sigue cargando hacia el mismo costado
      if (v < 0 && ka.agua < 1 && !ka.brecha) ka.lado = kb.lado;
      meter(kb, b, v); meter(ka, a, -v);
    }
  }

  // Achique: las bombas fijas se reparten entre lo inundado; cada equipo suma una portátil.
  const mojados = COMP.filter(c => f.comps[c.id].agua > 0.5);
  const fijas = sim.estado.servicios['bombas-achique'] !== 'caido' ? F.achique : 0;
  for (const c of mojados) {
    const k = f.comps[c.id];
    const equipos = sim.equiposEn(l => l.comp === c.id).length;
    const caudalBomba = fijas / mojados.length + equipos * F.achiquePortatil;
    const v = Math.min(k.agua, caudalBomba * dt / 3600);
    k.sale = dt > 0 ? v * 3600 / dt : 0;
    meter(k, c, -v);
  }

  // Equilibrio del buque
  let peso = 0, mx = 0, mz = 0, inercia = 0;
  for (const c of COMP) {
    const k = f.comps[c.id];
    const w = k.agua * F.densidad;
    const lleno = k.agua / c.volumen;
    peso += w; mx += w * c.x;
    mz += w * k.lado * c.mangaMedia * 0.12 * (1 - lleno); // al principio el agua carga hacia el lado del agujero
    if (lleno > 0.02 && lleno < 0.96) inercia += c.inercia * F.superficieLibre;
  }
  f.aguaTotal = peso;
  const total = BUQUE.desplazamiento + peso;
  const bajaPeso = 0.9 * peso / total;             // agua en el fondo: algo de lastre a favor
  f.gm = BUQUE.gm + bajaPeso - F.densidad * inercia / total;
  const metaInmersion = peso / (F.densidad * F.awp);
  const metaAsiento = mx / (total * F.gml) * BUQUE.esloraFlotacion; // m de diferencia entre proa y popa
  const gmUtil = Math.max(0.12, f.gm);
  let metaEscora = Math.atan(mz / (total * gmUtil)) * 180 / Math.PI;
  if (f.gm < 0.12) metaEscora += Math.sign(metaEscora || 1) * (0.12 - f.gm) * 60;
  const suave = Math.min(1, dt / 25);
  f.inmersion += (metaInmersion - f.inmersion) * suave;
  f.asiento += (metaAsiento - f.asiento) * suave;
  f.escora += (Math.max(-60, Math.min(60, metaEscora)) - f.escora) * suave;

  const costado = Math.tan(Math.abs(f.escora) * Math.PI / 180) * BUQUE.manga / 2;
  f.francobordoMin = BUQUE.francobordo - f.inmersion - Math.abs(f.asiento) / 2 - costado * 0.6;
  if (!f.perdido) {
    if (Math.abs(f.escora) > 35) f.perdido = 'vuelco';
    else if (f.francobordoMin < 0) f.perdido = 'hundimiento';
    if (f.perdido) sim.avisar('mal', f.perdido === 'vuelco' ? 'El buque vuelca. Abandono de buque.' : 'El mar llega a cubierta. Abandono de buque.', 'casco');
  }
}

function meter(k, c, v) {
  k.agua = Math.max(0, Math.min(c.volumen, k.agua + v));
  k.nivel = CUBIERTAS.plan + (k.agua / c.volumen) * c.alto;
}
