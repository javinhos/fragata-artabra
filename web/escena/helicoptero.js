// El helicóptero embarcado. Diseño propio, a escala de los que caben en esta cubierta.

export function crearHelicoptero(P) {
  const g = {};

  // ── Helicóptero ──
  const he = P('helicoptero'), hx = -55, hy = 6.1;
  he.bola('gris', 1, [hx + 1.6, hy + 2.15, 0], { esc: [3.5, 1.28, 1.2], seg: 26, seg2: 18 });
  he.bola('vidrio', 1, [hx + 3.4, hy + 2.35, 0], { esc: [1.75, 0.9, 1.05], seg: 22, seg2: 14 });
  he.bola('gris', 1, [hx + 0.6, hy + 3.35, 0], { esc: [2.2, 0.62, 0.75] });
  he.cil('gris', 0.62, 6.4, [hx - 4.4, hy + 2.65, 0], 'x', { r2: 0.24, rot: [0, 0, Math.PI / 2 - 0.05] });
  he.tronco('gris', [hx - 8.6, hx - 7.0, -0.12, 0.12, hy + 2.7], [hx - 9.4, hx - 8.4, -0.08, 0.08, hy + 5.0]);
  he.caja('gris', [0.9, 0.1, 2.6], [hx - 7.8, hy + 2.8, 0]);
  he.cil('oscuro', 0.16, 0.9, [hx + 0.7, hy + 4.1, 0]);
  he.dosBandas(s => { he.cil('negro', 0.34, 0.26, [hx + 3.2, hy + 0.32, s * 0.5], 'z'); he.cil('negro', 0.42, 0.3, [hx - 0.4, hy + 0.4, s * 1.5], 'z'); he.tubo('acero', [[hx - 0.4, hy + 0.5, s * 1.4], [hx, hy + 1.4, s * 0.9]], 0.08); he.caja('vidrio', [1.1, 0.7, 0.06], [hx + 0.8, hy + 2.5, s * 1.17]); });
  g.helicoptero = he.fin();
  const rot = P('helicoptero'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; rot.caja('oscuro', [7.4, 0.07, 0.42], [Math.cos(a) * 3.7, 0, Math.sin(a) * 3.7], { rot: [0, -a, -0.02] }); } rot.cil('oscuro', 0.3, 0.3, [0, 0, 0]);
  const rg = rot.fin(); rg.position.set(hx + 0.7, hy + 4.6, 0); rg.name = 'rotor'; g.helicoptero.add(rg);
  const rc = P('helicoptero'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; rc.caja('oscuro', [1.1, 0.16, 0.05], [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], { rot: [0, 0, a] }); }
  const rcg = rc.fin(); rcg.position.set(hx - 8.9, hy + 4.7, 0.2); rcg.name = 'rotor-cola'; g.helicoptero.add(rcg);

  return g;
}
