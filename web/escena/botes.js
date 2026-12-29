// Embarcaciones auxiliares, con su pescante, y balsas salvavidas.

export function crearBotes(P) {
  const g = {};

  // ── Embarcaciones ──
  const em = P('embarcaciones');
  em.dosBandas(s => {
    const x = -15, y = 10.35, z = s * 5.9;
    em.tronco('oscuro', [x - 3.1, x + 2.6, z - 0.5, z + 0.5, y - 0.6], [x - 3.2, x + 3.2, z - 0.9, z + 0.9, y]);
    for (const q of [1, -1]) em.tubo('naranja', [[x - 3.4, y + 0.1, z + q * 0.95], [x + 1.8, y + 0.1, z + q * 0.95], [x + 3.7, y + 0.35, z]], 0.32, { seg: 12 });
    em.caja('grisClaro', [1.0, 1.0, 0.8], [x - 0.4, y + 0.5, z]); em.caja('oscuro', [0.7, 1.0, 0.9], [x - 3.2, y + 0.5, z]);
    em.caja('oscuro', [0.3, 0.7, 1.4], [x - 2, y - 0.7, z]); em.caja('oscuro', [0.3, 0.7, 1.4], [x + 1.6, y - 0.7, z]);
    em.cil('grisClaro', 0.28, 4.2, [x + 4.3, 11.5, s * 6.2]); em.tubo('grisClaro', [[x + 4.3, 13.4, s * 6.2], [x - 0.4, 14.0, s * 6.4]], 0.2); em.tubo('negro', [[x - 0.4, 13.9, s * 6.4], [x - 0.4, y + 1, s * 6]], 0.035, { seg: 5 });
  });
  g.embarcaciones = em.fin();

  // ── Balsas ──
  const ba = P('balsas');
  ba.dosBandas(s => { for (let i = 0; i < 5; i++) { const x = -5.2 + i * 1.95; ba.cil('blanco', 0.42, 1.45, [x, 10.05, s * 6.9], 'x', { seg: 16 }); ba.cil('rojo', 0.43, 0.08, [x, 10.05, s * 6.9], 'x', { seg: 16 }); ba.caja('grisClaro', [1.1, 0.28, 0.6], [x, 9.55, s * 6.9]); } });
  g.balsas = ba.fin();

  return g;
}
