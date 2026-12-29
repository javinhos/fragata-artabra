// El interior: cubiertas, mamparos y lo que hay en cada local.
// Lo importante va en la mitad de babor (z < 0,6), que es la que queda a la vista al seccionar el buque.
import * as THREE from 'three';
import { Pieza3D } from './constructor.js';
import { losa, mamparo, mediaManga, quilla, cubiertaAlta } from './casco.js';
import { MAMPAROS, LOCAL } from '../datos/locales.js';
import { NODOS } from '../sim/red.js';

const C = { corta: true };
export const Z_CORTE = 0.6;
const Y2 = 3.1, Y3 = 0.2, Y4 = -2.6, YP = -4.2;

export function crearInterior() {
  const g = {};
  const P = id => new Pieza3D(id);

  // ── Mamparos y cubiertas ──
  const m = P('mamparos');
  for (const x of MAMPAROS) m.mas('interior', mamparo(x, Math.max(quilla(x) + 0.08, -5.1), 5.95), C);
  m.mas('linoleo', losa(Y2, -69.8, 63), C);
  for (const [y, a, b] of [[Y3, 45, 58], [Y3, 17, 31], [Y3, -69.6, -53], [Y4, 58, 63], [Y4, 31, 45], [Y4, -53, -39]]) m.mas('suelo', losa(y, a, b), C);
  m.mas('suelo', losa(YP, -39, 31), C);
  // suelos y divisiones de la superestructura
  m.caja('linoleo', [28.4, 0.14, 14.6], [17.4, 8.9, 0], C); m.caja('linoleo', [26, 0.14, 14.2], [17, 11.8, 0], C);
  for (const x of [17, 3.4]) m.caja('interior', [0.14, 5.8, 14.6], [x, 8.9, 0], C);
  m.caja('interior', [0.14, 3, 13.6], [17.2, 13.3, 0], C);
  // puertas estancas
  for (const x of MAMPAROS.filter(x => x < 58)) { m.caja('gris', [0.3, 1.9, 0.95], [x, Y2 + 1.05, -1.2]); m.cil('acero', 0.24, 0.06, [x + 0.2, Y2 + 1.1, -1.2], 'x', { seg: 14 }); }
  g.mamparos = m.fin();

  // ── Perfil del corte, pintado de rojo como en las máquinas seccionadas de los museos ──
  const pf = P('corte'), z = Z_CORTE - 0.02, linea = (a, b, r = 0.13) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    pf.mas('minio', new THREE.BoxGeometry(l + r, r * 2, 0.1), { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], rot: [0, 0, Math.atan2(dy, dx)] });
  };
  const curva = (fn, a, b, n, r) => { for (let i = 0; i < n; i++) linea(fn(a + (b - a) * i / n), fn(a + (b - a) * (i + 1) / n), r); };
  curva(x => [x, quilla(x) + 0.06], -70, 58, 40, 0.17);
  const ro = y => [y < 0 ? 66 - 8 * Math.pow(-y / 5.2, 2.2) - 0.15 : 66 + 6.5 * Math.pow(y / 8.4, 0.9) - 0.15, y];
  curva(ro, -5.1, 8.2, 18, 0.17);
  curva(x => [x, cubiertaAlta(x)], -70, 71.4, 40, 0.14);
  linea([-70, -0.9], [-70.5, 6], 0.17);
  linea([-69.8, Y2], [63, Y2], 0.09);
  for (const [y, a, b] of [[Y3, 45, 58], [Y3, 17, 31], [Y3, -68, -53], [Y4, 58, 62], [Y4, 31, 45], [Y4, -53, -39], [YP, -39, 31]]) linea([a, y], [b, y], 0.09);
  for (const x of MAMPAROS) linea([x, Math.max(quilla(x), -5.1)], [x, cubiertaAlta(x)], 0.11);
  linea([33, 6], [31, 11.8], 0.1); linea([31, 11.8], [3, 11.8], 0.1); linea([3, 6], [3, 11.8], 0.1); linea([3.2, 8.9], [32, 8.9], 0.08); linea([17, 6], [17, 14.8], 0.08);
  linea([30.4, 11.8], [30, 12.9], 0.1); linea([30, 12.9], [28.9, 14], 0.05); linea([28.9, 14], [28.6, 14.8], 0.1); linea([28.6, 14.8], [17, 14.8], 0.1);
  linea([-40, 6], [-39.6, 12.7], 0.1); linea([-39.6, 12.7], [-19, 12.7], 0.1); linea([-19, 12.7], [-19, 6], 0.1); linea([-19, 9.4], [3, 9.4], 0.1);
  g.corte = pf.fin(); g.corte.userData.pieza = 'casco'; for (const x of g.corte.children) { x.userData.pieza = 'casco'; x.castShadow = false; }

  // ── Generadores ──
  const generador = (id, x, zc) => {
    const p = P(id), y = YP;
    p.caja('oscuro', [8.2, 0.35, 2.3], [x, y + 0.4, zc]);
    for (const dx of [-3.4, -1.2, 1.2, 3.4]) for (const q of [-0.8, 0.8]) p.cil('negro', 0.16, 0.34, [x + dx, y + 0.12, zc + q], 'y', { seg: 10 });
    p.caja('maquina', [5, 1.5, 1.5], [x + 1.4, y + 1.35, zc]);
    p.tronco('maquina', [x - 1.0, x + 3.8, zc - 0.75, zc + 0.75, y + 2.1], [x - 0.9, x + 3.7, zc - 1.05, zc + 1.05, y + 2.75]);
    for (let i = 0; i < 6; i++) for (const q of [-1, 1]) p.caja('maquina2', [0.6, 0.5, 0.62], [x - 0.55 + i * 0.78, y + 3.0, zc + q * 0.62], { rot: [q * 0.42, 0, 0] });
    for (const q of [-1, 1]) p.cil('acero', 0.13, 4.6, [x + 1.4, y + 3.45, zc + q * 0.2], 'x', { seg: 10 });
    p.cil('oscuro', 0.5, 0.55, [x + 4.15, y + 2.9, zc], 'x'); p.cil('acero', 0.62, 0.2, [x + 4.0, y + 1.5, zc], 'x');
    p.cil('grisClaro', 1.05, 2.4, [x - 2.65, y + 1.55, zc], 'x', { seg: 26 }); p.cil('oscuro', 0.85, 0.4, [x - 4.0, y + 1.55, zc], 'x', { seg: 22 });
    for (let i = 0; i < 4; i++) p.cil('gris', 1.08, 0.07, [x - 3.6 + i * 0.6, y + 1.55, zc], 'x', { seg: 26 });
    p.caja('amarillo', [0.9, 0.55, 0.5], [x - 2.65, y + 2.8, zc]);
    p.tubo('acero', [[x + 3.9, y + 3.5, zc], [x + 3.9, y + 5.6, zc], [x + 3.9, 2.9, zc]], 0.26, { seg: 14 });
    g[id] = p.fin();
  };
  generador('generador-1', 10.2, -1.2); generador('generador-2', 10.2, -5.0);
  generador('generador-3', -31.8, -1.2); generador('generador-4', -31.8, -5.0);

  // ── Cuadros eléctricos ──
  const cuadro = (id, x) => {
    const p = P(id);
    for (let i = 0; i < 6; i++) {
      p.caja('grisClaro', [0.82, 2.1, 0.8], [x + i * 0.86, -0.1, -7.0]);
      p.caja('oscuro', [0.6, 0.35, 0.05], [x + i * 0.86, 0.6, -6.58]); p.caja(i === 0 ? 'luzVerde' : 'amarillo', [0.12, 0.12, 0.06], [x + i * 0.86 - 0.15, 0.2, -6.57]); p.caja('rojo', [0.12, 0.12, 0.06], [x + i * 0.86 + 0.12, 0.2, -6.57]);
      p.caja('oscuro', [0.3, 0.5, 0.06], [x + i * 0.86, -0.5, -6.57]);
    }
    p.caja('suelo', [5.6, 0.12, 2.2], [x + 2.15, -1.22, -6.5]); // plataforma
    for (const q of [-1, 1, 0]) p.tubo('cobre', [[x + 4.6, 1.2, -7 + q * 0.2], [x + 5.4, 2.6, -7 + q * 0.2]], 0.07);
    g[id] = p.fin();
  };
  cuadro('cuadro-proa', 4.6); cuadro('cuadro-popa', -37.6);

  // ── Turbina ──
  const t = P('turbina');
  t.caja('oscuro', [9.6, 0.4, 2.8], [-4.6, YP + 0.35, -1.6]);
  t.tronco('grisClaro', [-0.6, 1.8, -3.1, -0.1, YP + 0.6], [-0.4, 1.6, -2.9, -0.3, YP + 3.8]);
  t.cil('blanco', 1.25, 0.7, [-1.0, YP + 2.1, -1.6], 'x', { r2: 0.95, seg: 28 });
  t.cil('acero', 0.95, 2.4, [-2.5, YP + 2.1, -1.6], 'x', { seg: 28 }); for (let i = 0; i < 8; i++) t.cil('oscuro', 0.98, 0.06, [-1.5 - i * 0.28, YP + 2.1, -1.6], 'x', { seg: 28 });
  t.cil('naranja', 1.12, 0.9, [-4.15, YP + 2.1, -1.6], 'x', { seg: 28 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; t.cil('cobre', 0.09, 0.45, [-4.15, YP + 2.1 + Math.cos(a) * 1.28, -1.6 + Math.sin(a) * 1.28], 'y', { rot: [a, 0, 0], seg: 8 }); }
  t.cil('acero', 1.05, 1.5, [-5.35, YP + 2.1, -1.6], 'x', { r2: 0.9, seg: 28 });
  t.cil('grisClaro', 1.4, 1.5, [-6.9, YP + 2.1, -1.6], 'x', { seg: 28 });
  t.tronco('grisClaro', [-7.9, -5.9, -2.6, -0.6, YP + 3.2], [-7.9, -5.9, -2.6, -0.6, Y2 - 0.1]);
  t.cil('acero', 0.3, 3.6, [-9.4, YP + 2.1, -1.6], 'x');
  g.turbina = t.fin();

  // Conductos hasta la chimenea (atraviesan la cubierta 2 y la caseta)
  const ch = P('chimenea');
  ch.tronco('grisClaro', [-7.9, -5.9, -2.6, -0.6, Y2 + 0.1], [-7.9, -5.9, -2.4, -0.4, 9.3]);
  ch.tubo('acero', [[-27.9, 2.9, -1.2], [-27.9, 5.4, -3.2], [-3.4, 5.5, -3.2], [-3.4, 9.3, -1.6]], 0.24);
  ch.tubo('acero', [[14.1, 2.9, -1.2], [14.1, 5.4, -3.6], [-2.6, 5.5, -3.6], [-2.6, 9.3, -1.6]], 0.24);
  g.conductos = ch.fin();

  // ── Motores eléctricos y reductora ──
  const motor = (id, zc) => {
    const p = P(id), x = -15.6, y = -2.05;
    p.caja('oscuro', [4.4, 0.4, 2.4], [x, YP + 0.35, zc]); p.cil('azul', 1.3, 3.4, [x, y, zc], 'x', { seg: 30 });
    for (let i = 0; i < 9; i++) p.cil('oscuro', 1.33, 0.06, [x - 1.4 + i * 0.35, y, zc], 'x', { seg: 30 });
    p.cil('grisClaro', 1.05, 0.5, [x + 1.9, y, zc], 'x', { seg: 28 }); p.cil('grisClaro', 1.05, 0.5, [x - 1.9, y, zc], 'x', { seg: 28 }); p.cil('acero', 0.28, 1.6, [x - 2.7, y, zc], 'x');
    p.caja('amarillo', [1.4, 0.7, 0.9], [x, y + 1.6, zc]); p.caja('oscuro', [2.2, 0.5, 1.2], [x, YP + 0.8, zc]);
    g[id] = p.fin();
  };
  motor('motor-electrico-babor', -3.6); motor('motor-electrico-estribor', 3.6);
  const re = P('reductora');
  re.tronco('maquina', [-23.4, -20.4, -5.0, 0.4, YP + 0.3], [-23.2, -20.6, -4.6, 0.0, YP + 3.6]);
  re.cil('maquina2', 1.55, 1.9, [-21.9, YP + 2.0, -3.6], 'x', { seg: 34 }); re.cil('maquina2', 0.9, 2.3, [-21.9, YP + 2.7, -1.2], 'x', { seg: 28 });
  re.cil('acero', 0.35, 3.4, [-21.9, YP + 2.1, -1.6], 'x'); re.cil('acero', 0.3, 11.6, [-14.8, YP + 2.75, -1.6], 'x');
  // ventana con los engranajes a la vista
  for (const [r, n, y, zz] of [[1.35, 34, YP + 2.0, 0.42], [0.55, 14, YP + 3.05, 0.42]]) { re.cil('bronce', r, 0.18, [-21.9 + (r < 1 ? 1.35 : 0), y, zz], 'z', { seg: 40 }); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; re.caja('bronce', [0.14, 0.14, 0.18], [-21.9 + (r < 1 ? 1.35 : 0) + Math.cos(a) * (r + 0.04), y + Math.sin(a) * (r + 0.04), zz], { rot: [0, 0, a] }); } }
  g.reductora = re.fin();

  // ── Combustible: tanques del doble fondo y laterales ──
  const co = P('combustible');
  const tanque = (a, b, y0, y1) => { const n = Math.max(2, Math.round((b - a) / 3)); for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n, xm = (x0 + x1) / 2, w = Math.max(0.5, mediaManga(xm, y0 + 0.35) - 0.3); co.caja('gasoil', [x1 - x0 - 0.14, y1 - y0, w + Z_CORTE - 0.1], [xm, (y0 + y1) / 2, (-w + Z_CORTE - 0.1) / 2]); } };
  tanque(-38.8, 30.8, -5.05, -4.35); tanque(45.2, 57.8, -3.6, -0.1); tanque(-52.8, -39.2, -3.9, -2.75);
  g.combustible = co.fin();

  // ── Auxiliares: enfriadoras y potabilizadora ──
  const en = P('enfriadoras');
  for (const [x, zc] of [[27.4, -1.4], [27.4, -4.4]]) {
    en.caja('oscuro', [5.2, 0.3, 1.9], [x, YP + 0.3, zc]); en.cil('azul', 0.62, 4.4, [x, YP + 1.1, zc + 0.4], 'x', { seg: 22 }); en.cil('grisClaro', 0.62, 4.4, [x, YP + 1.1, zc - 0.7], 'x', { seg: 22 });
    en.cil('maquina', 0.52, 1.7, [x - 0.8, YP + 2.3, zc], 'x', { seg: 20 }); en.cil('oscuro', 0.36, 1.2, [x + 0.8, YP + 2.3, zc], 'x'); en.caja('grisClaro', [0.9, 1.4, 0.3], [x + 2.1, YP + 2.4, zc]);
    en.tubo('azul', [[x + 2.2, YP + 1.1, zc + 0.4], [x + 2.7, YP + 1.1, zc + 0.4], [x + 2.7, -0.1, zc + 0.4]], 0.16);
  }
  g.enfriadoras = en.fin();
  const po = P('potabilizadora');
  po.caja('oscuro', [4.2, 0.25, 1.6], [20.6, YP + 0.3, -1.4]);
  for (let i = 0; i < 5; i++) for (const q of [0, 1]) { po.cil('blanco', 0.2, 3.8, [20.6, YP + 0.85 + i * 0.52, -1.0 - q * 0.6], 'x', { seg: 14 }); for (const dx of [-1.9, 1.9]) po.cil('azul', 0.22, 0.12, [20.6 + dx, YP + 0.85 + i * 0.52, -1.0 - q * 0.6], 'x', { seg: 14 }); }
  po.cil('azul', 0.85, 3.0, [20.6, YP + 1.9, -4.4], 'y', { seg: 24 }); po.cil('azul', 0.85, 3.0, [22.7, YP + 1.9, -4.4], 'y', { seg: 24 });
  g.potabilizadora = po.fin();

  // ── Bombas ──
  const bomba = (p, mat, x, y, zc) => { p.caja('oscuro', [1.9, 0.2, 0.9], [x, y + 0.12, zc]); p.cil(mat, 0.42, 0.42, [x - 0.55, y + 0.62, zc], 'z', { seg: 20 }); p.cil('oscuro', 0.32, 1.0, [x + 0.25, y + 0.62, zc], 'x', { seg: 18 }); p.tubo(mat, [[x - 0.55, y + 0.9, zc], [x - 0.55, y + 1.9, zc]], 0.14); };
  const bi = P('bombas-incendio');
  bomba(bi, 'rojo', -26.6, YP, -6.9); bomba(bi, 'rojo', -26.6, YP, 0.0); bomba(bi, 'rojo', 15.7, YP, -6.9); bomba(bi, 'rojo', 15.7, YP, 0.0);
  // colector contraincendios: la tubería roja
  bi.tubo('rojo', [[-52, 5.55, -0.4], [57, 5.55, -0.4]], 0.1); for (const x of [-27.15, 15.15]) bi.tubo('rojo', [[x, YP + 1.8, 0], [x, 5.55, -0.4]], 0.1);
  for (const x of [-46, -32, -18, -4, 10, 24, 38, 51]) { bi.tubo('rojo', [[x, 5.55, -0.4], [x, 4.3, -0.4]], 0.07); bi.cil('rojo', 0.2, 0.1, [x, 4.25, -0.36], 'z', { seg: 14 }); bi.caja('rojo', [0.7, 0.8, 0.25], [x + 0.7, 4.1, -0.5]); }
  g['bombas-incendio'] = bi.fin();
  const ac = P('bombas-achique');
  bomba(ac, 'verde', -12.4, YP, -0.4); bomba(ac, 'verde', -12.4, YP, -6.8);
  ac.tubo('verde', [[-52, -4.28, -0.2], [30, -4.28, -0.2]], 0.09); for (const x of [-46, -32, -18, -4, 10, 24]) ac.cil('verde', 0.24, 0.14, [x, -4.18, -0.2], 'y', { seg: 12 });
  g['bombas-achique'] = ac.fin();
  const ni = P('niebla');
  for (const [a, b, y] of [[-38, -26, 2.85], [-24, -12, 2.85], [-10, 2, 2.85], [4, 16, 2.85], [18, 30, -0.05]]) for (const zc of [-2.6, -5.6]) { ni.tubo('acero', [[a, y, zc], [b, y, zc]], 0.05, { seg: 6 }); for (let x = a + 1; x < b; x += 2.4) { ni.cil('rojo', 0.07, 0.2, [x, y - 0.12, zc], 'y', { seg: 8 }); ni.cil('blanco', 0.42, 0.55, [x, y - 0.5, zc], 'y', { r2: 0.05, seg: 12, abierto: true }); } }
  g.niebla = ni.fin();
  // Cuarto de CO2: propio y cerrado, justo encima de la cámara de la turbina
  const c2 = P('co2');
  for (let i = 0; i < 5; i++) for (let q = 0; q < 4; q++) { const x = -10.4 + i * 0.44, zz = -3.9 + q * 0.95; c2.cil('rojo', 0.18, 1.5, [x, Y2 + 0.85, zz], 'y', { seg: 12 }); c2.bola('rojo', 0.18, [x, Y2 + 1.6, zz], { seg: 12, seg2: 8 }); c2.cil('bronce', 0.05, 0.25, [x, Y2 + 1.8, zz], 'y', { seg: 8 }); }
  for (let q = 0; q < 4; q++) c2.tubo('rojo', [[-10.6, Y2 + 2.05, -3.9 + q * 0.95], [-8.5, Y2 + 2.05, -3.9 + q * 0.95]], 0.05);
  c2.tubo('rojo', [[-10.6, Y2 + 2.05, -3.9], [-10.6, Y2 + 2.05, -1.05]], 0.07); c2.tubo('rojo', [[-10.6, Y2 + 2.05, -1.05], [-10.6, 1, -1.05]], 0.07);
  c2.caja('interior', [0.1, 2.8, 5.2], [-8.1, Y2 + 1.4, -2.1]); c2.caja('interior', [2.8, 2.8, 0.1], [-9.5, Y2 + 1.4, -4.7]);
  c2.caja('rojo', [0.12, 2.0, 0.9], [-8.03, Y2 + 1.0, -1.4]); c2.caja('blanco', [0.14, 0.4, 0.5], [-8.02, Y2 + 1.4, -1.4]);
  g.co2 = c2.fin();

  // ── CIC ──
  const ci = P('cic');
  for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) consola(ci, 19.6 + i * 2.7, Y2, -1.0 - f * 2.4);
  ci.caja('oscuro', [3.2, 0.9, 1.6], [28.9, Y2 + 0.45, -2.6]); ci.caja('pantalla', [3, 0.06, 1.4], [28.9, Y2 + 0.93, -2.6]);
  for (let i = 0; i < 4; i++) ci.caja('pantalla', [2.5, 1.3, 0.06], [19.7 + i * 2.8, Y2 + 1.75, -8.15]);
  g.cic = ci.fin();

  // ── Salas de servidores ──
  const sala = (idS, idN, x0) => {
    const s = P(idS), n = P(idN);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) armario(s, x0 + 1.8 + i * 1.15, Y2, -2.2 - f * 2.9, 'negro');
    for (let i = 0; i < 2; i++) armario(n, x0 + 9.2 + i * 1.15, Y2, -2.2, 'magenta');
    n.tubo('magenta', [[x0 + 9.2, Y2 + 2.3, -2.2], [x0 + 9.2, 5.5, -2.2], [x0 + 9.2, 5.5, 0.2]], 0.07);
    g[idS] = s.fin(); g[idN] = n.fin();
  };
  sala('servidores-proa', 'nucleo-proa', 3); sala('servidores-popa', 'nucleo-popa', -39);
  const cf = P('cortafuegos'); armario(cf, 15.4, Y2, -2.2, 'naranja'); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) cf.caja('blanco', [0.24, 0.1, 0.05], [15.16 + j * 0.26 + (i % 2) * 0.1, Y2 + 0.5 + i * 0.16, -1.66]); g.cortafuegos = cf.fin();
  const bt = P('baterias'); for (let i = 0; i < 4; i++) { bt.caja('grisClaro', [0.95, 1.7, 0.8], [11 + i * 1.05, Y2 + 0.9, -5.6]); for (let j = 0; j < 4; j++) { bt.caja('oscuro', [0.8, 0.28, 0.06], [11 + i * 1.05, Y2 + 0.35 + j * 0.38, -5.18]); bt.caja('luzVerde', [0.1, 0.06, 0.05], [11.28 + i * 1.05, Y2 + 0.35 + j * 0.38, -5.14]); } } g.baterias = bt.fin();

  // ── Central de plataforma y material de los trozos ──
  const cp = P('central-plataforma');
  for (let i = 0; i < 4; i++) consola(cp, -23.4 + i * 2.2, Y2, -2.4);
  cp.caja('oscuro', [8.6, 1.7, 0.12], [-20.2, Y2 + 1.75, -5.4]); for (let i = 0; i < 3; i++) cp.caja('pantalla', [2.6, 1.4, 0.06], [-23.0 + i * 2.85, Y2 + 1.75, -5.32]);
  g['central-plataforma'] = cp.fin();
  const tr = P('trozos');
  for (let i = 0; i < 4; i++) { const x = -14.9 + i * 0.95; persona(tr, x, Y2, -1.2, 'naranja', 'amarillo'); tr.cil('amarillo', 0.12, 0.6, [x, Y2 + 1.15, -1.5], 'y', { seg: 10 }); }
  tr.caja('rojo', [2.6, 1.8, 0.5], [-13.2, Y2 + 0.95, -4.6]); for (let i = 0; i < 3; i++) tr.mas('blanco', new THREE.TorusGeometry(0.28, 0.09, 8, 18), { pos: [-14.0 + i * 0.8, Y2 + 1.35, -4.3] });
  for (let i = 0; i < 5; i++) tr.caja('madera', [0.16, 2.1, 0.16], [-16.9 + i * 0.28, Y2 + 1.1, -4.5], { rot: [0, 0, 0.06] });
  for (let i = 0; i < 6; i++) tr.tronco('madera', [-17.2 + i * 0.4, -16.9 + i * 0.4, -3.9, -3.5, Y2 + 0.05], [-17.1 + i * 0.4, -17.0 + i * 0.4, -3.75, -3.65, Y2 + 0.5]);
  g.trozos = tr.fin();

  // ── Vida a bordo ──
  const al = P('alojamientos');
  const literas = (x0, n, y, alto = 3) => { for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const x = x0 + i * 2.35, zc = -1.6 - f * 3.2; for (const q of [-1, 1]) al.caja('acero', [0.07, 2.2, 0.8], [x + q, y + 1.1, zc]); for (let k = 0; k < alto; k++) { al.caja('blanco', [2, 0.16, 0.78], [x, y + 0.4 + k * 0.72, zc]); al.caja(k % 2 ? 'tela' : 'verde', [1.45, 0.08, 0.8], [x - 0.25, y + 0.51 + k * 0.72, zc]); al.caja('blanco', [0.36, 0.12, 0.5], [x + 0.75, y + 0.54 + k * 0.72, zc]); } } };
  literas(18.6, 5, Y3); literas(-51.4, 5, Y2);
  for (let i = 0; i < 4; i++) al.caja('gris', [0.7, 2, 0.6], [18.4 + i * 0.75, Y3 + 1.05, -7.0]);
  g.alojamientos = al.fin();
  const ck = P('cocina');
  for (let i = 0; i < 3; i++) { ck.caja('blanco', [1.9, 0.08, 0.9], [-1.6 - i * 2.7, Y2 + 0.78, -1.2]); ck.cil('acero', 0.07, 0.75, [-1.6 - i * 2.7, Y2 + 0.4, -1.2]); for (const q of [-0.6, 0.6]) for (const s of [-0.75, 0.75]) { ck.cil('azul', 0.2, 0.08, [-1.6 - i * 2.7 + q, Y2 + 0.48, -1.2 + s]); ck.cil('acero', 0.04, 0.46, [-1.6 - i * 2.7 + q, Y2 + 0.24, -1.2 + s]); ck.cil('grisClaro', 0.13, 0.03, [-1.6 - i * 2.7 + q, Y2 + 0.84, -1.2 + s * 0.35]); } }
  ck.caja('acero', [6.6, 0.95, 0.9], [-1.8, Y2 + 0.48, -4.4]); for (let i = 0; i < 4; i++) { ck.cil('oscuro', 0.24, 0.03, [-4.2 + i * 0.75, Y2 + 0.98, -4.4]); if (i % 2) ck.cil('acero', 0.22, 0.34, [-4.2 + i * 0.75, Y2 + 1.15, -4.4]); }
  ck.tronco('acero', [-4.8, 1.2, -5.0, -3.9, Y2 + 2.1], [-4.0, 0.4, -4.8, -4.2, Y2 + 2.6]);
  persona(ck, -1.4, Y2, -3.4, 'blanco', 'blanco');
  g.cocina = ck.fin();
  const ef = P('enfermeria');
  for (const x of [6.4, 9.6]) { ef.caja('blanco', [2.1, 0.2, 0.9], [x, 6.8, -1.6]); ef.caja('verde', [1.4, 0.06, 0.92], [x - 0.3, 6.93, -1.6]); for (const q of [-0.9, 0.9]) ef.cil('acero', 0.05, 0.7, [x + q, 6.4, -1.6]); ef.cil('acero', 0.03, 1.7, [x + 1.2, 6.95, -1.9]); }
  ef.cil('luzBlanca', 0.5, 0.12, [13.2, 8.4, -1.8], 'y', { seg: 24 }); ef.caja('acero', [2.2, 0.12, 0.8], [13.2, 6.95, -1.8]); ef.cil('acero', 0.16, 0.85, [13.2, 6.5, -1.8]);
  ef.caja('blanco', [1.4, 1.4, 0.06], [15.4, 7.6, -3.2]); ef.caja('rojo', [0.9, 0.26, 0.05], [15.4, 7.6, -3.15]); ef.caja('rojo', [0.26, 0.9, 0.05], [15.4, 7.6, -3.15]);
  persona(ef, 11.4, 6, -2.6, 'verde', 'blanco');
  g.enfermeria = ef.fin();
  const ar = P('aguas-residuales');
  for (const [x, c] of [[-51.2, 'maquina'], [-49.2, 'maquina2']]) { ar.cil(c, 0.85, 2.6, [x, Y4 + 1.5, -1.8], 'y', { seg: 24 }); ar.bola(c, 0.85, [x, Y4 + 2.8, -1.8], { seg: 24, medio: true, esc: [1, 0.5, 1] }); } ar.caja('verde', [1.5, 1.6, 1.4], [-51, Y4 + 0.9, -4.8]); ar.tubo('madera', [[-51.2, Y4 + 3, -1.8], [-51.2, 2.6, -1.8], [-49.2, 2.6, -1.8], [-49.2, Y4 + 3, -1.8]], 0.1);
  g['aguas-residuales'] = ar.fin();
  const ta = P('taller');
  ta.caja('verde', [2.8, 0.9, 0.9], [-45.6, Y4 + 0.5, -1.4]); ta.cil('acero', 0.32, 0.4, [-46.7, Y4 + 1.25, -1.4], 'x'); ta.cil('acero', 0.1, 2.0, [-45.5, Y4 + 1.25, -1.4], 'x'); ta.caja('verde', [0.5, 0.6, 0.6], [-46.9, Y4 + 1.2, -1.4]);
  ta.caja('madera', [3.4, 0.12, 1.0], [-41.6, Y4 + 0.95, -1.6]); for (const q of [-1.5, 1.5]) ta.caja('gris', [0.12, 0.9, 0.9], [-41.6 + q, Y4 + 0.5, -1.6]); ta.caja('azul', [0.5, 0.3, 0.4], [-40.8, Y4 + 1.15, -1.6]);
  ta.caja('oscuro', [1.2, 1.4, 1.0], [-42, Y4 + 0.8, -4.4]); ta.caja('pantalla', [0.9, 0.8, 0.05], [-42, Y4 + 0.95, -3.88]);
  persona(ta, -44.2, Y4, -2.5, 'tela', 'azul');
  g.taller = ta.fin();

  // ── Popa: servo y sónar remolcado ──
  const sv = P('servotimon');
  sv.dosBandas(s => { const zc = s > 0 ? 0.0 : -4.2; sv.cil('acero', 0.3, 1.6, [-65.8, Y3 + 0.8, zc]); sv.caja('amarillo', [1.9, 0.35, 0.5], [-65.8, Y3 + 1.4, zc]); for (const q of [-1, 1]) { sv.cil('rojo', 0.24, 1.9, [-63.9, Y3 + 1.4, zc + q * 0.75], 'x'); sv.cil('acero', 0.12, 1.4, [-65.2, Y3 + 1.4, zc + q * 0.75], 'x'); } });
  sv.caja('maquina', [1.4, 1.2, 1.4], [-62, Y3 + 0.7, -2.2]);
  g.servotimon = sv.fin();
  const rm = P('sonar-remolcado');
  rm.cil('oscuro', 1.05, 2.4, [-57.6, Y3 + 1.4, -2.0], 'z', { seg: 30 }); for (const q of [-1.3, 1.3]) rm.cil('naranja', 1.35, 0.14, [-57.6, Y3 + 1.4, -2.0 + q], 'z', { seg: 30 }); for (let i = 0; i < 7; i++) rm.mas('negro', new THREE.TorusGeometry(1.08, 0.13, 8, 34), { pos: [-57.6, Y3 + 1.4, -2.95 + i * 0.32] });
  rm.caja('gris', [2.6, 0.5, 2.8], [-57.6, Y3 + 0.25, -2.0]);
  rm.tubo('negro', [[-57.6, Y3 + 2.4, -2.0], [-70.6, 2.6, -2.0], [-76, -0.8, -2], [-84, -4.6, -2]], 0.09); for (let i = 0; i < 5; i++) rm.cil('amarillo', 0.2, 1.1, [-77.5 - i * 1.5, -1.5 - i * 0.71, -2], 'x', { rot: [0, 0, -Math.PI / 2 + 0.44], seg: 12 });
  g['sonar-remolcado'] = rm.fin();

  // ── Superestructura: ventilación, comunicaciones, puente ──
  const ve = P('ventilacion');
  for (let i = 0; i < 3; i++) { ve.caja('grisClaro', [2.1, 1.7, 1.6], [6.2 + i * 2.5, 9.9, -1.5]); for (let k = 0; k < 4; k++) ve.caja('oscuro', [1.7, 0.1, 0.06], [6.2 + i * 2.5, 9.5 + k * 0.3, -0.68]); }
  ve.tubo('grisClaro', [[4.8, 11.3, -1.5], [16.2, 11.3, -1.5]], 0.3, { seg: 14 }); for (const x of [-22, -8, 9, 23]) ve.tubo('grisClaro', [[x - 5, 5.1, -4.6], [x + 5, 5.1, -4.6]], 0.24, { seg: 12 });
  g.ventilacion = ve.fin();
  const eq = P('radios'); for (let i = 0; i < 4; i++) armario(eq, 19 + i * 1.2, 8.97, -2.0, 'gris'); g['equipos-radio'] = eq.fin();
  const er = P('radar-aire'); for (let i = 0; i < 4; i++) armario(er, 25 + i * 1.2, 8.97, -2.0, 'azul'); g['equipos-radar'] = er.fin();
  const br = P('puente');
  br.caja('oscuro', [0.8, 1.0, 5.6], [27.6, 12.3, -3.0]); br.caja('pantalla', [0.3, 0.5, 5.2], [27.45, 12.95, -3.0], { rot: [0, 0, 0.5] }); br.caja('oscuro', [1.0, 1.0, 1.6], [24.6, 12.35, -1.0]); br.mas('acero', new THREE.TorusGeometry(0.42, 0.05, 8, 24), { pos: [25.2, 13.1, -1.0], rot: [0, Math.PI / 2, 0] });
  br.caja('madera', [1.6, 0.9, 1.4], [21.4, 12.3, -4.4]); br.cil('oscuro', 0.32, 0.9, [22.6, 12.3, -1.2]); br.caja('azul', [0.7, 0.15, 0.7], [22.6, 12.8, -1.2]); br.caja('azul', [0.14, 0.8, 0.7], [22.25, 13.2, -1.2]);
  persona(br, 23.9, 11.87, -1.0, 'tela', 'blanco'); persona(br, 26.4, 11.87, -4.0, 'tela', 'tela'); persona(br, 26.3, 11.87, -5.8, 'tela', 'tela');
  g['interior-puente'] = br.fin();
  // camarotes de proa de la superestructura
  const ca = P('alojamientos'); for (let i = 0; i < 4; i++) { ca.caja('blanco', [2, 0.2, 0.85], [19 + i * 3.1, 6.6, -1.4]); ca.caja('tela', [1.4, 0.08, 0.87], [18.75 + i * 3.1, 6.74, -1.4]); ca.caja('madera', [0.9, 0.8, 0.6], [20.4 + i * 3.1, 6.5, -2.8]); if (i) ca.caja('interior', [0.08, 2.6, 5], [17.4 + i * 3.1, 7.4, -3.0]); } g.camarotes = ca.fin();
  const hg = P('hangar'); hg.caja('amarillo', [0.3, 0.3, 12.6], [-30, 12.2, -0.4], C); hg.caja('amarillo', [0.8, 0.6, 0.8], [-30, 11.8, -2.2]); hg.tubo('negro', [[-30, 11.6, -2.2], [-30, 10.2, -2.2]], 0.04); hg.caja('rojo', [1.6, 1.1, 0.7], [-21, 6.65, -4.8]); hg.caja('rojo', [1.2, 0.8, 0.7], [-23.4, 6.5, -4.8]); hg.caja('grisClaro', [2.4, 1.2, 1.0], [-35, 6.7, -5.4]); persona(hg, -24.8, 6, -3.2, 'tela', 'verde'); g['interior-hangar'] = hg.fin();

  // ── Anillo de fibra: por arriba bajo la cubierta 1, por abajo bajo la cubierta 2 ──
  const an = P('anillo'), puntos = rutaAnillo();
  for (const e of puntos) an.tubo('magenta', e.puntos, 0.12, { seg: 8 });
  for (const n of NODOS) { const [x, y, zz] = posNodo(n.id); if (!n.pieza) { an.caja('magenta', [0.9, 0.42, 0.4], [x, y, zz]); for (let i = 0; i < 4; i++) an.caja('luzVerde', [0.09, 0.09, 0.05], [x - 0.27 + i * 0.18, y, zz + 0.22]); } }
  g.anillo = an.fin();

  // ── Dotación ──
  const gente = new Pieza3D('dotacion');
  for (const [x, y, zz] of [[20.6, Y2, 0.1], [23.4, Y2, -2.3], [26.0, Y2, 0.1], [-22, Y2, -1.4], [-3.6, Y2, -2.1], [6.6, YP, 0.2], [-35.6, YP, 0.1], [-19.2, YP, 0.2], [-9.8, YP, -4.4], [24, YP, -2.9], [-55.2, Y3, -0.4], [-44, Y2, -0.4], [30, Y3, -0.6], [47, Y2, -1], [40, 6, -5]]) persona(gente, x, y, zz, 'tela', 'tela');
  g.dotacion = gente.fin(); g.dotacion.userData.pieza = null; for (const x of g.dotacion.children) x.userData.pieza = null;

  // Pañoles con estanterías, para que proa no quede vacía
  const pa = new Pieza3D('panoles');
  for (let i = 0; i < 4; i++) for (const y of [Y2, Y3]) { const x = 47 + i * 2.6; for (let k = 0; k < 3; k++) { pa.caja('gris', [2.0, 0.07, 0.8], [x, y + 0.5 + k * 0.75, -1.6]); for (let j = 0; j < 3; j++) pa.caja(['madera', 'verde', 'grisClaro'][(i + j + k) % 3], [0.5, 0.42, 0.6], [x - 0.65 + j * 0.65, y + 0.75 + k * 0.75, -1.6]); } }
  g.panoles = pa.fin(); g.panoles.userData.pieza = null; for (const x of g.panoles.children) x.userData.pieza = null;
  return g;
}

// Dónde va cada conmutador del anillo.
export function posNodo(id) {
  const n = NODOS.find(q => q.id === id), l = LOCAL[n.local], z = 0.25;
  const fijo = { 'nucleo-proa': [12.2, 5.5], 'nucleo-popa': [-29.8, 5.5], 'sw-hangar': [-29.5, 7.2], 'sw-mastil': [9, 11.3], 'sw-puente': [21, 12.4], 'sw-cic': [28.5, 5.5], 'sw-vida': [23.5, 2.7], 'sw-maq-proa': [9, 2.7], 'sw-central': [-18.5, 3.5], 'sw-maq-popa': [-32, 2.7] }[id];
  return fijo ? [...fijo, z] : [(l.x0 + l.x1) / 2, l.y1 - 0.5, z];
}
// Camino físico de cada tramo del anillo, en el mismo orden que ENLACES.
export function rutaAnillo() {
  const p = posNodo, z = 0.25, q = (a, ...m) => [p(a), ...m.map(([x, y]) => [x, y, z])];
  const tramos = [
    ['f1', 'nucleo-proa', [], 'sw-cic'],
    ['f2', 'sw-cic', [[30.6, 5.5], [30.6, 11.4], [29, 11.4], [29, 12.4]], 'sw-puente'],
    ['f3', 'sw-puente', [[16.4, 12.4], [16.4, 11.3]], 'sw-mastil'],
    ['f4', 'sw-mastil', [[2.2, 11.3], [2.2, 7.2]], 'sw-hangar'],
    ['f5', 'sw-hangar', [], 'nucleo-popa'],
    ['f6', 'nucleo-popa', [[-37.6, 5.5], [-37.6, 2.7]], 'sw-maq-popa'],
    ['f7', 'sw-maq-popa', [[-24.4, 2.7], [-24.4, 3.5]], 'sw-central'],
    ['f8', 'sw-central', [[-11.6, 3.5], [-11.6, 2.7]], 'sw-maq-proa'],
    ['f9', 'sw-maq-proa', [], 'sw-vida'],
    ['f10', 'sw-vida', [[15.6, 2.3], [15.6, 5.1], [12.2, 5.1]], 'nucleo-proa'],
    ['directa', 'nucleo-proa', [[12.2, 5.8], [-29.8, 5.8]], 'nucleo-popa'],
  ];
  return tramos.map(([id, a, medio, b]) => ({ id, puntos: [...q(a, ...medio), p(b)] }));
}

function consola(p, x, y, z) {
  p.caja('oscuro', [1.5, 0.75, 0.7], [x, y + 0.4, z - 0.3]); p.caja('pantalla', [1.3, 0.62, 0.06], [x, y + 1.2, z - 0.42], { rot: [-0.18, 0, 0] }); p.caja('oscuro', [1.4, 0.72, 0.08], [x, y + 1.2, z - 0.48], { rot: [-0.18, 0, 0] });
  p.caja('pantalla', [1.1, 0.03, 0.3], [x, y + 0.8, z - 0.1]); p.caja('negro', [0.5, 0.1, 0.5], [x, y + 0.5, z + 0.45]); p.caja('negro', [0.5, 0.6, 0.1], [x, y + 0.85, z + 0.7]); p.cil('acero', 0.05, 0.45, [x, y + 0.25, z + 0.45], 'y', { seg: 8 });
}
function armario(p, x, y, z, color) {
  p.caja(color, [0.98, 2.1, 1.0], [x, y + 1.1, z]); p.caja('oscuro', [0.8, 1.86, 0.04], [x, y + 1.1, z + 0.51]);
  for (let i = 0; i < 7; i++) { p.caja('negro', [0.74, 0.18, 0.03], [x, y + 0.35 + i * 0.25, z + 0.54]); p.caja(i % 3 === 1 ? 'pantalla' : 'luzVerde', [0.16, 0.04, 0.03], [x + 0.22, y + 0.35 + i * 0.25, z + 0.565]); }
}
function persona(p, x, y, z, ropa, casco) {
  p.cil('oscuro', 0.16, 0.8, [x, y + 0.42, z], 'y', { seg: 8, r2: 0.18 }); p.cil(ropa, 0.2, 0.62, [x, y + 1.1, z], 'y', { seg: 10, r2: 0.23 }); p.bola('piel', 0.13, [x, y + 1.56, z], { seg: 10, seg2: 8 }); p.bola(casco, 0.145, [x, y + 1.6, z], { seg: 10, seg2: 6, medio: true });
}
