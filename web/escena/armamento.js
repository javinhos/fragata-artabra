// Cañón, lanzadores, defensa cercana y señuelos, a nivel de maqueta de museo: por fuera y nada más.
import { cubiertaAlta } from './casco.js';

export function crearArmamento(P) {
  const g = {};

  // ── Defensa ──
  const ca = P('canon'), cy = cubiertaAlta(51);
  ca.cil('gris', 2.1, 0.5, [51, cy + 0.25, 0], 'y', { seg: 28 });
  ca.tronco('grisClaro', [48.8, 53.3, -1.75, 1.75, cy + 0.5], [49.4, 51.7, -1.0, 1.0, cy + 3.2]);
  ca.cil('oscuro', 0.2, 1.4, [53, cy + 2.0, 0], 'x', { rot: [0, 0, -Math.PI / 2 + 0.06] }); ca.cil('gris', 0.115, 5.6, [56.0, cy + 2.2, 0], 'x', { rot: [0, 0, -Math.PI / 2 + 0.06] });
  g.canon = ca.fin();

  const la = P('lanzadores');
  la.caja('gris', [10.6, 0.5, 6.4], [38.2, 6.3, 0]);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
    const x = 34.4 + i * 2.55;
    la.caja('oscuro', [2.2, 0.12, 2.6], [x, 6.6, s * 1.6]);
    for (const a of [-0.53, 0.53]) for (const b of [-0.62, 0.62]) la.caja('grisClaro', [0.86, 0.1, 1.05], [x + a, 6.7, s * 1.6 + b]);
  }
  // celdas bajo cubierta
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) for (const a of [-0.55, 0.55]) la.caja(i % 2 ? 'maquina2' : 'grisClaro', [0.95, 7.6, 2.3], [34.4 + i * 2.55 + a, 2.2, s * 1.6]);
  la.caja('oscuro', [10.6, 0.3, 6.2], [38.2, -1.75, 0]);
  g.lanzadores = la.fin();

  const dc = P('defensa-cercana');
  dc.cil('gris', 1.15, 0.6, [-25, 13, 0], 'y', { seg: 24 }); dc.tronco('grisClaro', [-26.1, -23.9, -1.0, 1.0, 13.3], [-25.8, -24.5, -0.7, 0.7, 15.0]);
  dc.bola('blanco', 0.62, [-25.1, 15.5, 0]); dc.cil('oscuro', 0.16, 2.4, [-23, 14.25, 0], 'x', { rot: [0, 0, -Math.PI / 2 + 0.05] });
  g['defensa-cercana'] = dc.fin();

  const se = P('senuelos');
  se.dosBandas(s => { se.caja('gris', [1.9, 0.5, 1.5], [1.6, 9.65, s * 5]); for (let i = 0; i < 4; i++) for (const k of [0, 1]) se.cil('oscuro', 0.13, 1.25, [1.0 + i * 0.4, 10.3, s * (4.75 + k * 0.42)], 'y', { rot: [s * 0.7, 0, 0], seg: 10 }); });
  g.senuelos = se.fin();

  return g;
}
