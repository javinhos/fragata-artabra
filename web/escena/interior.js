// El interior: cubiertas, mamparos, el perfil rojo del corte y el anillo de fibra. Lo que hay en cada local está en maquinas.js y habitaculos.js.
// Lo importante va en la mitad de babor (z < 0,6), que es la que queda a la vista al seccionar el buque.
import * as THREE from 'three';
import { Pieza3D, cordon } from './constructor.js';
import { losa, mamparo, quilla, cubiertaAlta, mediaManga, espejo, CODILLO } from './casco.js';
import { MAMPAROS, LOCAL, LOCALES } from '../datos/locales.js';
import { NODOS } from '../sim/red.js';
import { crearMaquinas, pertrechos } from './maquinas.js';
import { crearHabitaculos, Z_CORTE, Y2, Y3, Y4, YP } from './habitaculos.js';
import { U } from './sombreado.js';

const C = { corta: true };
export { Z_CORTE };

// Por dónde pasa exactamente el costado de babor a la altura del corte: dada x, a qué altura; y dada la altura, en qué x acaba a proa.
const tanteo = (dentro, a, b) => { for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (dentro(m)) a = m; else b = m; } return (a + b) / 2; };
const fondoEn = x => tanteo(y => mediaManga(x, y) < Z_CORTE, quilla(x), CODILLO), proaEn = y => tanteo(x => mediaManga(x, y) > Z_CORTE, 40, 74);
// Las cubiertas de dentro: [altura, de popa, a proa, pintura]. A proa llegan hasta el forro.
const SUELOS = [[Y2, -69.8, proaEn(Y2), 'linoleo'], [Y3, 45, 58, 'suelo'], [Y3, 17, 31, 'suelo'], [Y3, -69.6, -53, 'suelo'], [Y4, 58, proaEn(Y4), 'suelo'], [Y4, 31, 45, 'suelo'], [Y4, -53, -39, 'suelo'], [YP, -39, 31, 'suelo']];
const plan = x => Math.max(fondoEn(x), -5.1);

// ── Luz de cada local ── El sol no llega aquí dentro: alumbran las lámparas del techo.
// Los locales, partidos por las cubiertas y mamparos que los cruzan, más el hueco bajo la chimenea: [x0, x1, suelo, techo].
const PARTES = { pique: [[58, 72, Y2, 6.6], [58, 68, Y4, Y2]], 'panol-proa': [[45, 58, Y2, 6], [45, 58, Y3, Y2]], servo: [[-69.8, -53, Y2, 6], [-69.8, -53, Y3, Y2]], camarotes: [[3.4, 17, 6, 8.9], [17, 31, 6, 8.9]], comunicaciones: [[3.4, 17, 8.9, 11.8], [17, 30.6, 8.9, 11.8]] };
const ZONAS = [...LOCALES.flatMap(l => PARTES[l.id] ?? [[l.x0, l.x1, l.y0, l.y1]]), [-19, 3, 6, 9.4]];
const lamparas = ([x0, x1, , y1]) => { const n = Math.max(1, Math.round((x1 - x0) / 3.8)); return Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * (i + 0.5) / n, y1 - 0.42]); };
// Un plano del buque visto de costado: en rojo, la luz que llega a cada punto; en verde, la sombra de los rincones.
function planoDeLuz() {
  const [w, h, X, Y, W, H] = [1024, 160, -72, -6, 144, 22], d = new Uint8Array(w * h * 4), focos = ZONAS.map(lamparas), rincon = (a, k, r) => 1 - k * Math.exp(-Math.max(0, a) / r);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = X + (i + 0.5) / w * W, y = Y + (j + 0.5) / h * H, k = ZONAS.findIndex(([x0, x1, y0, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1), q = (j * w + i) * 4; let luz = 0.22, hueco = 0.85;
    if (k >= 0) { const [x0, x1, y0, y1] = ZONAS[k]; luz = 0; for (const [a, b] of focos[k]) luz += 1 / (1 + ((x - a) / 1.25) ** 2 + ((y - b) / 2.1) ** 2); hueco = rincon(Math.min(x - x0, x1 - x), 0.45, 0.55) * rincon(y - y0, 0.4, 0.35) * rincon(y1 - y, 0.3, 0.3); }
    d[q] = Math.min(1, luz / 1.6) * 255; d[q + 1] = hueco * 255; d[q + 3] = 255;
  }
  const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function crearInterior() {
  const g = {};
  const P = id => new Pieza3D(id, { seco: true });

  // ── Mamparos y cubiertas ── (por abajo, las cubiertas van pintadas de blanco como el resto del local)
  const m = P('mamparos');
  for (const x of MAMPAROS) {
    m.mas('interior', mamparo(x, Math.max(quilla(x) + 0.08, -5.1), 5.95), C);
    // refuerzos verticales, por la cara de popa: sin ellos, un mamparo tan grande se abombaría
    for (let z = -0.9; z > 0.5 - mediaManga(x, 0); z -= 1.25) { const y0 = Math.max(tanteo(y => mediaManga(x, y) < 0.35 - z, quilla(x), CODILLO), -4.1); if (z < -2 || z > -1) m.caja('interior', [0.12, 5.85 - y0, 0.05], [x - 0.14, (5.85 + y0) / 2, z], { silueta: null, bisel: 0 }); }
  }
  for (const [y, a, b, pintura] of SUELOS) m.mas('interior', losa(y, a, b), { ...C, techo: pintura });
  // suelos y divisiones de la superestructura
  for (const [w, x, y] of [[28.4, 17.4, 8.9], [26, 17, 11.8]]) m.caja('interior', [w, 0.14, y > 9 ? 14.2 : 14.6], [x, y, 0], { ...C, techo: 'linoleo' });
  for (const x of [17, 3.4]) m.caja('interior', [0.14, 5.8, 14.6], [x, 8.9, 0], C);
  m.caja('interior', [0.14, 3, 13.6], [17.2, 13.3, 0], C);
  // puertas estancas: marco, hoja y volante
  for (const x of MAMPAROS.filter(x => x < 58)) for (const s of [1, -1]) {
    m.caja('gris', [0.06, 2.02, 1.02], [x + s * 0.1, Y2 + 1.16, -1.2], { bisel: 0 }); m.caja('grisClaro', [0.07, 1.8, 0.8], [x + s * 0.15, Y2 + 1.16, -1.2], { bisel: 0.03 });
    m.mas('acero', new THREE.TorusGeometry(0.17, 0.02, 5, 16), { pos: [x + s * 0.24, Y2 + 1.2, -1.2], rot: [0, Math.PI / 2, 0], silueta: null }); m.cil('acero', 0.035, 0.1, [x + s * 0.2, Y2 + 1.2, -1.2], 'x', { seg: 8, silueta: null });
  }
  // por donde la cadena del ancla atraviesa la cubierta, camino de su caja
  m.torno('gris', [[0.2, 0.16], [0.32, 0.14], [0.34, 0], [0.42, 0]], [60.43, Y2, -1], 'y', { seg: 18, silueta: null });
  g.mamparos = m.fin();

  // ── Cuadernas: las costillas del casco, por dentro del forro de babor ── No son una pieza: solo dan la escala.
  const cu = P('mamparos'), costilla = (x, y0, y1) => { const n = Math.max(3, Math.round((y1 - y0) / 0.8)), p = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, z = mediaManga(x, y) - 0.2; if (z > -0.4) p.push([x, y, -z]); } if (p.length > 2) cu.mas('interior', cordon(p, 0, { pletina: [0.26, 0.14], arriba: [1, 0, 0] }), { silueta: null, relieve: 0, ao: 0.88 }); };
  for (let x = -68; x < 66; x += 2) if (MAMPAROS.every(q => Math.abs(q - x) > 0.6)) costilla(x, plan(x) + 0.1, 5.9);
  // y a lo largo, bajo la cubierta 1, las bandejas de cables y un colector que cosen todo el buque
  for (const [y, r, mat] of [[5.62, 0, 'grisClaro'], [5.25, 0, 'grisClaro'], [4.95, 0.07, 'gris']]) {
    const p = []; for (let x = -66; x <= 58; x += 4) p.push([x, y, -(mediaManga(x, y) - 0.55)]);
    cu.mas(mat, r ? cordon(p, r, { lados: 7 }) : cordon(p, 0, { pletina: [0.34, 0.07] }), { silueta: null, relieve: 0 });
  }
  // las pantallas de luz de los locales que no traen las suyas
  for (const z of ZONAS) if (z[2] < 6 || z[0] < 3) for (const [x, y] of lamparas(z)) { cu.caja('gris', [1.3, 0.09, 0.26], [x, y + 0.06, -1.6], { silueta: null, bisel: 0 }); cu.caja('luzBlanca', [1.2, 0.05, 0.18], [x, y, -1.6], { silueta: null, bisel: 0 }); }
  pertrechos(cu); U.uLocales.value ??= planoDeLuz();
  g.cuadernas = cu.fin(); g.cuadernas.userData.pieza = null; for (const x of g.cuadernas.children) { x.userData.pieza = null; x.userData.sinTocar = true; x.raycast = () => {}; }

  // ── Perfil del corte, pintado de rojo como en las máquinas seccionadas de los museos ──
  const pf = P('corte'), cinta = (puntos, ancho) => pf.mas('seccion', cordon(puntos.map(([x, y]) => [x, y, Z_CORTE - 0.02]), 0, { pletina: [ancho, 0.1], arriba: [0, 0, 1] }), { relieve: 0, ao: 1 });
  // el forro, de una pieza: baja por el espejo, sigue el fondo y sube por la roda hasta la tapa de la amurada
  const w = 0.3, borde = [[espejo(6), 6.1], [espejo(3), 3]]; for (let x = -69.95; x < 50; x += 2.4) borde.push([x, fondoEn(x)]); for (let y = fondoEn(50.5); y < 9.1; y += 0.4) borde.push([proaEn(y), y]);
  cinta(borde.map(([x, y], i) => { const a = borde[Math.max(0, i - 1)], b = borde[Math.min(borde.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * (w / 2 - 0.02), y + (b[0] - a[0]) / l * (w / 2 - 0.02)]; }), w);
  const cub = []; for (let i = 0; i <= 40; i++) { const x = -70.4 + (proaEn(8) + 70.2) * i / 40; cub.push([x, cubiertaAlta(x) - 0.05]); } cinta(cub, 0.24);
  for (const [y, a, b] of SUELOS) cinta([[a, y - 0.07], [b, y - 0.07]], 0.16);
  for (const x of MAMPAROS) cinta([[x, fondoEn(x) + 0.1], [x, cubiertaAlta(x)]], 0.2);
  for (const [r, ...p] of [[0.2, [33, 6], [31, 11.8], [3, 11.8], [3, 6]], [0.14, [3.2, 8.83], [32, 8.83]], [0.14, [17, 6], [17, 14.8]], [0.18, [31, 11.8], [30.4, 11.9], [30, 12.9]], [0.08, [30, 12.9], [28.9, 14]], [0.18, [28.9, 14], [28.6, 14.8], [17, 14.8]], [0.18, [-40, 6], [-39.6, 12.7], [-19, 12.7], [-19, 6]], [0.18, [-19, 9.4], [3, 9.4]]]) cinta(p, r);
  // Se adelanta solo en profundidad: el forro y los mamparos se ven casi de canto, y ahí el cálculo es tan basto que asomaban por delante a puntos blancos.
  g.corte = pf.fin(); g.corte.userData.pieza = 'casco'; for (const x of g.corte.children) { x.userData.pieza = 'casco'; x.castShadow = false; Object.assign(x.material, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -200 }); }

  Object.assign(g, crearMaquinas(P), crearHabitaculos(P));

  // ── Anillo de fibra: por arriba bajo la cubierta 1, por abajo bajo la cubierta 2 ──
  const an = P('anillo'), puntos = rutaAnillo();
  for (const e of puntos) an.tubo('magenta', e.puntos, 0.12, { seg: 8 });
  for (const n of NODOS) { const [x, y, zz] = posNodo(n.id); if (!n.pieza) { an.caja('magenta', [0.9, 0.42, 0.4], [x, y, zz]); for (let i = 0; i < 4; i++) an.caja('luzVerde', [0.09, 0.09, 0.05], [x - 0.27 + i * 0.18, y, zz + 0.22]); } }
  g.anillo = an.fin();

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
    ['f4', 'sw-mastil', [[3.6, 11.3], [3.6, 7.2]], 'sw-hangar'],
    ['f5', 'sw-hangar', [], 'nucleo-popa'],
    ['f6', 'nucleo-popa', [[-37.6, 5.5], [-37.6, 2.7]], 'sw-maq-popa'],
    ['f7', 'sw-maq-popa', [[-24.4, 2.7], [-24.4, 3.5]], 'sw-central'],
    ['f8', 'sw-central', [[-11.6, 3.5], [-11.6, 2.7]], 'sw-maq-proa'],
    ['f9', 'sw-maq-proa', [], 'sw-vida'],
    ['f10', 'sw-vida', [[23.5, 2.3], [15.6, 2.3], [15.6, 5.1], [12.2, 5.1]], 'nucleo-proa'],
    ['directa', 'nucleo-proa', [[12.2, 5.8], [-29.8, 5.8]], 'nucleo-popa'],
  ];
  return tramos.map(([id, a, medio, b]) => ({ id, puntos: [...q(a, ...medio), p(b)] }));
}

