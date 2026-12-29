// Todo lo que se ve desde fuera. Aquí solo se juntan las partes: cada una tiene su archivo.
import { Pieza3D } from './constructor.js';
import { crearSuperestructura } from './superestructura.js';
import { crearHelicoptero } from './helicoptero.js';
import { crearBotes } from './botes.js';
import { crearArmamento } from './armamento.js';
import { crearFondeo } from './fondeo.js';
import { crearObraViva } from './obra-viva.js';
import { crearMenudo } from './menudo.js';

export const LUCES = []; // lo que alumbran de noche los faroles y los focos: { marco, radio }

export function crearExterior() {
  const P = id => new Pieza3D(id), { grupos, luces } = crearMenudo(P); LUCES.push(...luces);
  return { ...crearSuperestructura(P), ...crearHelicoptero(P), ...crearBotes(P), ...crearArmamento(P), ...crearFondeo(P), ...crearObraViva(P), ...grupos };
}
