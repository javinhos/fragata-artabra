// Propulsión CODLAG: motores eléctricos para ir despacio, turbina para correr.
//
// La potencia que pide un casco crece con el cubo de la velocidad: P = k · v³.
// Ir el doble de rápido cuesta ocho veces más potencia, y por eso existe la turbina.

import { P } from './parametros.js';
const M = P.propulsion;

export const potenciaPara = nudos => M.k * nudos ** 3;
export const velocidadCon = kw => Math.cbrt(Math.max(0, kw) / M.k);
export const VELOCIDAD_ELECTRICA = velocidadCon(2 * M.motor);
export const VELOCIDAD_MAXIMA = velocidadCon(2 * M.motor + M.turbina);

export function crearPropulsion() {
  return {
    orden: 15,                 // nudos que pide el puente
    velocidad: 15,             // nudos reales
    turbina: 'parada',         // parada | arrancando | en-marcha
    tTurbina: 0,
    pedidoElectrico: { babor: 0, estribor: 0 },
    potencia: 0, potenciaTurbina: 0,
    corto: 0,                  // s seguidos en los que los motores no dan lo que se pide
    combustible: M.combustible, consumo: 0,
    rumbo: 0, ordenRumbo: 0,
  };
}

// Antes del reparto eléctrico: qué quieren los motores.
export function pedirPotencia(sim, dt) {
  const s = sim.estado.propulsion;
  const ok = id => sim.estado.servicios[id] !== 'caido';
  const quiere = potenciaPara(s.orden);
  const motores = ['babor', 'estribor'].filter(l => ok('motor-electrico-' + l));

  // La turbina entra sola cuando los motores no llegan, y sale al bajar.
  const turbinaSana = ok('turbina') && s.combustible > 0;
  const hacenFalta = quiere > motores.length * M.motor * 1.01 || s.corto > 30; // o no hay motores, o no hay corriente para ellos
  if (!turbinaSana) {
    if (s.turbina === 'en-marcha') sim.avisar('mal', 'La turbina se para.', 'turbina');
    s.turbina = 'parada'; s.tTurbina = 0;
  } else if (hacenFalta && s.turbina === 'parada') {
    s.turbina = 'arrancando'; s.tTurbina = 0;
    sim.avisar('info', 'Arranca la turbina: los motores eléctricos no bastan.', 'turbina');
  } else if (!hacenFalta && s.turbina !== 'parada') {
    s.turbina = 'parada';
    sim.avisar('info', 'Turbina parada: bastan los motores eléctricos.', 'turbina');
  }
  if (s.turbina === 'arrancando' && (s.tTurbina += dt) >= M.arranqueTurbina) {
    s.turbina = 'en-marcha';
    sim.avisar('bien', 'Turbina en marcha.', 'turbina');
  }

  const porMotor = motores.length ? Math.min(M.motor, quiere / motores.length) / M.rendimientoElectrico : 0;
  s.pedidoElectrico = {
    babor: motores.includes('babor') ? porMotor : 0,
    estribor: motores.includes('estribor') ? porMotor : 0,
  };
}

// Después del reparto: qué velocidad sale de verdad.
export function pasoPropulsion(sim, dt) {
  const s = sim.estado.propulsion;
  const e = sim.estado.electrica;
  const quiere = potenciaPara(s.orden);
  const deMotores = (e.motoresDados.babor + e.motoresDados.estribor) * M.rendimientoElectrico;
  s.corto = quiere > deMotores * 1.01 + 1 ? s.corto + dt : 0;
  s.potenciaTurbina = s.turbina === 'en-marcha' ? Math.min(M.turbina, Math.max(0, quiere - deMotores)) : 0;
  const helices = sim.estado.danos.helices || sim.estado.danos.ejes ? 0 : 1;
  s.potencia = (deMotores + s.potenciaTurbina) * helices;

  // El agua embarcada y la escora frenan un poco.
  const lastre = 1 - Math.min(0.25, sim.estado.flotacion.aguaTotal / 12000);
  const meta = velocidadCon(s.potencia) * lastre;
  s.velocidad += (meta - s.velocidad) * Math.min(1, dt / M.inercia);
  if (s.velocidad < 0.05) s.velocidad = 0;

  const electricidad = e.demanda;
  s.consumo = (electricidad * M.consumoDiesel + s.potenciaTurbina * M.consumoTurbina) / 1000; // t/h
  s.combustible = Math.max(0, s.combustible - s.consumo * 1000 * dt / 3600);
  s.autonomia = s.consumo > 0 ? (s.combustible / 1000 / s.consumo) * s.velocidad : 0;         // millas

  // Gobierno: sin timón el rumbo se va solo, despacio.
  const gobierna = sim.estado.servicios.timones !== 'caido' && s.velocidad > 2;
  const dif = ((s.ordenRumbo - s.rumbo + 540) % 360) - 180;
  if (gobierna) s.rumbo += Math.sign(dif) * Math.min(Math.abs(dif), dt * 0.12 * s.velocidad);
  else s.rumbo += dt * 0.03;
  s.rumbo = (s.rumbo + 360) % 360;
}
