// Todo lo que se ve desde fuera. Aquí solo se juntan las partes: cada una tiene su archivo.
import { Pieza3D } from './constructor.js';
import { crearSuperestructura } from './superestructura.js';
import { crearHelicoptero } from './helicoptero.js';
import { crearBotes } from './botes.js';
import { crearArmamento } from './armamento.js';
import { crearFondeo } from './fondeo.js';
import { crearObraViva } from './obra-viva.js';
import { crearMenudo } from './menudo.js';

export const LUCES = [], FAROS = []; // lo que alumbran de noche los faroles y los focos: manchas { marco, radio } y luces { pos, alcance, color, fuerza }

export function crearExterior() {
  const P = id => new Pieza3D(id), { grupos, luces, faros } = crearMenudo(P); LUCES.push(...luces);
  // Las de navegación también tiñen lo que tienen al lado, y la de alcance alumbra el espejo
  FAROS.push(...faros, { pos: [23.2, 14.6, -8.3], alcance: 5, color: '#ff3a24', fuerza: 0.8 }, { pos: [23.2, 14.6, 8.3], alcance: 5, color: '#16e07c', fuerza: 0.6 }, { pos: [-72, 5.2, 0], alcance: 9, color: '#ffe9c8', fuerza: 1.4 }, { pos: [26, 15.9, 0.4], alcance: 5, color: '#ffe9c8', fuerza: 0.6 });
  return { ...crearSuperestructura(P), ...crearHelicoptero(P), ...crearBotes(P), ...crearArmamento(P), ...crearFondeo(P), ...crearObraViva(P), ...grupos };
}
