// Cañón, lanzadores, defensa cercana y señuelos, a nivel de maqueta de museo: por fuera y nada más.
// Son formas inventadas: facetas, juntas, tapas y tornillos a escala, sin copiar ningún montaje en servicio.
import * as THREE from 'three';
import { Calcos } from './calcos.js';
import { FINO, Pieza3D, marcoEn, convexo, caras, cordon, torno } from './constructor.js';
import { cubiertaAlta } from './casco.js';

const SIN = { silueta: null, relieve: 0 }, PI = Math.PI;
const punto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const V = q => new THREE.Vector3(...q);

// ── Chapa menuda ──
// Se dibuja tumbada en un marco como los de marcoEn: X a lo largo, Y hacia arriba y Z hacia fuera.
function malla(tri) {
  const pos = [], nor = []; for (const t of tri) for (const v of t) { pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
}
const contorno = (w, h, r, n) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], k) => Array.from({ length: r ? n + 1 : 1 }, (_, i) => { const t = (k + (r ? i / n : 0.5)) * PI / 2; return [a * (w / 2 - r) + (r ? Math.cos(t) * r : 0), b * (h / 2 - r) + (r ? Math.sin(t) * r : 0)]; }));
// Plancha con el canto matado y sin cara trasera: la mitad de triángulos que una caja.
function placa(w, h, g, { r = 0, n = 1, b = 0.012 } = {}) {
  b = Math.min(b, g * 0.7); const A = contorno(w, h, r, n), B = b ? contorno(w - 2 * b, h - 2 * b, r ? Math.max(0.002, r - b) : 0, n) : A, tri = [], N = A.length, q4 = (a, c, d, e) => tri.push([a, c, d], [a, d, e]);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, [p, q, P, Q] = [A[i], A[j], B[i], B[j]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[1] - p[1]) / l, (p[0] - q[0]) / l, 0];
    q4([...p, 0, ...u], [...q, 0, ...u], [...q, g - b, ...u], [...p, g - b, ...u]);
    if (b) q4([...p, g - b, ...u], [...q, g - b, ...u], [...Q, g, 0, 0, 1], [...P, g, 0, 0, 1]);
    if (i > 1) tri.push([[...B[0], g, 0, 0, 1], [...B[i - 1], g, 0, 0, 1], [...P, g, 0, 0, 1]]);
  }
  return malla(tri);
}
const TUERCA = torno([[1, 0], [0.92, 1], [0, 1]], 6, 'plano').rotateX(PI / 2);
const mover = (M, x, y, z = 0, giro = 0) => M.clone().multiply(new THREE.Matrix4().makeRotationZ(giro).setPosition(x, y, z));
const suelo = (x, y, z) => new THREE.Matrix4().makeBasis(V([1, 0, 0]), V([0, 0, -1]), V([0, 1, 0])).setPosition(x, y, z);
const poner = (p, mat, M, w, h, g, x = 0, y = 0, z = 0, o = {}) => p.mas(mat, placa(w, h, g, o), { ...SIN, pos: [x, y, z], marco: M, ...o });
function perno(p, M, x, y, z = 0, r = 0.022, mat = 'gris') { if (FINO.nivel) p.mas(mat, TUERCA, { ...SIN, pos: [x, y, z], esc: [r, r, r * 0.9], marco: M }); }
// Fila de tornillos a lo largo de un rectángulo.
function pernos(p, M, w, h, nx, ny, r, z = 0, mat) { for (let i = 0; i < nx; i++) for (const s of [1, -1]) perno(p, M, -w / 2 + w * i / (nx - 1), s * h / 2, z, r, mat); for (let j = 1; j < ny - 1; j++) for (const s of [1, -1]) perno(p, M, s * w / 2, -h / 2 + h * j / (ny - 1), z, r, mat); }
// Asidero: una U de varilla soldada por las puntas.
function asidero(p, M, l, r = 0.014, vuelo = 0.085) { p.mas('gris', cordon([[-l / 2, 0, 0], [-l / 2, 0, vuelo * 0.8], [-l / 2 + vuelo * 0.3, 0, vuelo], [l / 2 - vuelo * 0.3, 0, vuelo], [l / 2, 0, vuelo * 0.8], [l / 2, 0, 0]], r, { lados: 4 }), { ...SIN, marco: M }); }
// Argolla de izado sobre su placa.
function argolla(p, M, r = 0.07) { poner(p, 'gris', M, r * 2.8, r * 1.4, 0.016, 0, 0, 0, { b: 0 }); p.mas('gris', cordon([0, 1, 2, 3, 4].map(i => { const a = i / 4 * PI; return [Math.cos(a) * r, 0, 0.01 + Math.sin(a) * r * 1.25]; }), r * 0.22, { lados: 4 }), { ...SIN, marco: M }); }
// Registro o puerta: junta de goma, hoja, bisagras a un lado y maneta al otro.
function registro(p, M, w, h, { r = 0.07, n = 2, bis = 2, lado = 1, mat = 'grisClaro', maneta = true, tornillos = 0 } = {}) {
  poner(p, 'goma', M, w + 0.036, h + 0.036, 0.007, 0, 0, 0, { r: r + 0.018, n, b: 0 }); poner(p, mat, M, w, h, 0.02, 0, 0, 0, { r, n, b: 0.008 });
  for (let i = 0; i < bis; i++) { const y = bis > 1 ? -h / 2 + h * (0.17 + 0.66 * i / (bis - 1)) : 0, x = lado * (w / 2 + 0.012); poner(p, mat, M, 0.15, 0.06, 0.028, x, y, 0, { b: 0.006 }); p.cil(mat, 0.017, 0.1, [x, y, 0.03], 'y', { ...SIN, marco: M, seg: 6 }); }
  if (maneta) { const x = -lado * (w / 2 - 0.12); p.cil('acero', 0.032, 0.035, [x, 0, 0.032], 'z', { ...SIN, marco: M, seg: 8 }); poner(p, 'gris', mover(M, x, 0, 0.045, 0.35 * lado), 0.2, 0.032, 0.02, lado * 0.06, 0, 0, { b: 0.006 }); }
  if (tornillos) pernos(p, M, w - 0.06, h - 0.06, tornillos, tornillos, 0.012, 0.02, mat);
}
// Rejilla de lamas en un marco.
function rejilla(p, M, w, h, lamas) { poner(p, 'negro', M, w, h, 0.004, 0, 0, 0, { b: 0, ao: 0.4 }); for (const s of [1, -1]) { poner(p, 'gris', M, 0.04, h + 0.08, 0.04, s * (w / 2 + 0.02), 0, 0, { b: 0.008 }); poner(p, 'gris', M, w, 0.04, 0.04, 0, s * (h / 2 + 0.02), 0, { b: 0.008 }); } for (let i = 0; i < lamas; i++) p.caja('gris', [w, 0.006, h / lamas * 0.95], [0, -h / 2 + h * (i + 0.5) / lamas, 0.02], { ...SIN, marco: M, rot: [0.85, 0, 0], ao: 0.7 }); }

// ── Cuerpos de facetas ──
// Envuelve una nube de puntos con sus caras planas. Devuelve los polígonos y los planos [normal, distancia].
function envolver(v) {
  const polis = [], planos = [], vistas = new Set();
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) for (let k = j + 1; k < v.length; k++) {
    const n = V(v[j]).sub(V(v[i])).cross(V(v[k]).sub(V(v[i]))); if (n.length() < 1e-6) continue; n.normalize(); let N = n.toArray(), d = punto3(N, v[i]);
    const s = v.map(q => punto3(N, q) - d), arriba = s.some(q => q > 2e-3), abajo = s.some(q => q < -2e-3); if (arriba && abajo) continue; if (arriba) { N = N.map(q => -q); d = -d; n.negate(); }
    const f = v.map((_, q) => q).filter(q => Math.abs(s[q]) <= 2e-3), clave = f.join(); if (vistas.has(clave)) continue; vistas.add(clave);
    const c = f.reduce((a, q) => a.add(V(v[q])), V([0, 0, 0])).divideScalar(f.length), u = V(v[f[0]]).sub(c).normalize(), w = n.clone().cross(u), ang = q => { const e = V(v[q]).sub(c); return Math.atan2(e.dot(w), e.dot(u)); };
    polis.push(f.sort((a, b) => ang(a) - ang(b))); planos.push([N, d]);
  }
  return { v, polis, planos };
}
// Sitios sobre un cuerpo de facetas, mirándolo desde un lado: lateral (x, y), proa y popa (z, y), techo (x, z).
const LADO = { estribor: [2, 1, 1, (a, b, t) => [a, b, t]], babor: [2, -1, -1, (a, b, t) => [a, b, t]], proa: [0, 1, -1, (a, b, t) => [t, b, a]], popa: [0, -1, 1, (a, b, t) => [t, b, a]], techo: [1, 1, -1, (a, b, t) => [a, t, b]] };
function piso(c, lado) { const [e, s, , arma] = LADO[lado]; return (a, b, sep = 0) => { const q = arma(a, b, 0); let t = Infinity; for (const [n, d] of c.planos) if (n[e] * s > 0.02) t = Math.min(t, (d - punto3(n, q)) / (n[e] * s)); return arma(a, b, s * (t + sep)); }; }
const sobre = (c, lado) => { const f = piso(c, lado); return (a, b, sep = 0) => marcoEn(f, LADO[lado][2], a, b, sep); };

// Corta un polígono por un plano. Devuelve lo que queda dentro y lo que queda fuera.
function partir(pol, [n, d]) {
  const dentro = [], fuera = [], s = pol.map(q => punto3(n, q) - d);
  pol.forEach((a, i) => { const j = (i + 1) % pol.length, b = pol[j]; (s[i] <= 0 ? dentro : fuera).push(a); if (s[i] * s[j] < 0) { const t = s[i] / (s[i] - s[j]), m = a.map((q, k) => q + (b[k] - q) * t); dentro.push(m); fuera.push(m); } });
  return [dentro, fuera];
}
const abanico = pol => pol.slice(2).map((_, i) => [pol[0], pol[i + 1], pol[i + 2]]);
// Cuerpo de facetas con una ranura de verdad: se recorta la piel y se forran las paredes del hueco.
function tallar(p, mat, c, ranura, { bisel = 0.045, ao = 0.5, ...o } = {}) {
  const g = convexo(c.v, c.polis, bisel), P = g.attributes.position.array, N = g.attributes.normal.array, tri = [];
  for (let i = 0; i < P.length; i += 9) { let pol = [0, 3, 6].map(k => [...P.slice(i + k, i + k + 3), ...N.slice(i + k, i + k + 3)]); for (const pl of ranura) { if (pol.length < 3) break; const [d, f] = partir(pol, pl); if (f.length > 2) tri.push(...abanico(f)); pol = d; } }
  p.mas(mat, malla(tri), { relieve: 0, ...o, silueta: caras(c.v, c.polis) });
  const paredes = [];
  for (const pl of ranura) {
    const n = V(pl[0]), u = V(Math.abs(pl[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]).cross(n).normalize(), w = u.clone().cross(n), centro = c.v.reduce((a, q) => a.add(V(q)), V([0, 0, 0])).divideScalar(c.v.length); centro.addScaledVector(n, pl[1] - centro.dot(n));
    let pol = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [...centro.clone().addScaledVector(u, a * 9).addScaledVector(w, b * 9).toArray(), ...n.clone().negate().toArray()]);
    for (const q of [...c.planos.map(([m, d]) => [m, d - 0.012]), ...ranura.filter(r => r !== pl)]) if (pol.length > 2) pol = partir(pol, q)[0];
    if (pol.length < 3) continue; const a = V(pol[1]).sub(V(pol[0])).cross(V(pol[2]).sub(V(pol[0]))); if (a.dot(n) > 0) pol.reverse(); paredes.push(...abanico(pol));
  }
  if (paredes.length) p.mas(mat, malla(paredes), { ...SIN, ao });
}
// Espejo a las dos bandas de una lista de puntos [x, y, z].
const aDos = (l, [x, y, z]) => l.flatMap(([a, b, c]) => [[x + a, y + b, z + c], [x + a, y + b, z - c]]);
const alrededor = (n, fn) => { for (let i = 0; i < n; i++) fn(i / n * PI * 2, i); };
// Marco en la pared de un cilindro: Z sale en radio.
const enAro = (x, y, z, r, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x + Math.sin(a) * r, y, z + Math.cos(a) * r);

export function crearArmamento(P) {
  const g = {};

  // ── Cañón de proa ──
  const ca = P('canon'), X = 51, cy = cubiertaAlta(51), S = [X, cy, 0];
  // Asiento: brida atornillada que sigue la caída de la cubierta, cartelas, aro de giro y sombra bajo el faldón
  const pie = new THREE.Matrix4().makeRotationZ(Math.atan(2 * 2.3 * 21 / 42 ** 2)).setPosition(X, cy, 0), en = (M, a, r, y) => M.clone().multiply(enAro(0, y, 0, r, a));
  ca.torno('gris', [[2.1, -0.05], [2.1, 0.06], [2.08, 0.075], [1.4, 0.075]], [0, 0, 0], 'y', { ...SIN, marco: pie, seg: 48, silueta: new THREE.CylinderGeometry(2.1, 2.1, 0.12, 28), aristas: 'plano' });
  ca.torno('gris', [[1.5, 0], [1.46, 0.13], [1.46, 0.3], [1.6, 0.34], [1.6, 0.44], [1.57, 0.46], [1.2, 0.46]], S, 'y', { ...SIN, seg: 40, aristas: 'plano', ao: 0.85 });
  ca.cil('negro', 1.3, 0.16, [X, cy + 0.5, 0], 'y', { ...SIN, seg: 20, ao: 0.4 });
  alrededor(28, a => perno(ca, en(pie, a, 1.98, 0).multiply(suelo(0, 0.075, 0)), 0, 0, 0, 0.034));
  alrededor(20, a => ca.poliedro('gris', [[-0.012, 0.07, -0.01], [0.012, 0.07, -0.01], [0.012, 0.07, 0.36], [-0.012, 0.07, 0.36], [-0.012, 0.31, -0.01], [0.012, 0.31, -0.01], [0.012, 0.1, 0.36], [-0.012, 0.1, 0.36]], [[4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [2, 3, 7, 6]], { ...SIN, bisel: 0, marco: en(pie, a, 1.45, 0) }));
  alrededor(32, a => poner(ca, 'acero', enAro(X, cy + 0.39, 0, 1.595, a), 0.07, 0.07, 0.03, 0, 0, 0, { b: 0 }));
  // Círculo de seguridad pintado en la cubierta: marca lo que barre la torreta
  { const t = []; for (let i = 0; i < 96; i++) if (i % 8 < 7) { const [q, u, v, w] = [[2.95, i], [3.03, i], [3.03, i + 1], [2.95, i + 1]].map(([r, k]) => { const a = k / 96 * PI * 2, x = X + Math.sin(a) * r; return [x, cubiertaAlta(x) + 0.034, Math.cos(a) * r, 0, 1, 0]; }); t.push([q, u, v], [q, v, w]); } ca.mas('minio', malla(t), { ...SIN, ao: 0.25, corta: true }); }
  // Coraza de facetas con la ranura del tubo
  const cu = envolver(aDos([[-1.85, 0.5, 0.909], [-1.2, 0.5, 1.38], [1.2, 0.5, 1.38], [1.95, 0.5, 0.794], [-2.2, 0.9, 1.16], [-1.4, 0.9, 1.74], [1.25, 0.9, 1.74], [2.3, 0.9, 0.92], [-1.9, 2.5, 0.54], [-1.2, 3.2, 0.68], [0.45, 3.2, 0.68]], S));
  const RZ = 0.38, ranura = [[[0, 0, 1], RZ], [[0, 0, -1], RZ], [[0, -1, 0], -(cy + 1.32)], [[-1, 0, 0], -(X + 0.3)]];
  tallar(ca, 'grisClaro', cu, ranura, { bisel: 0.022, ao: 0.34 });
  const e = sobre(cu, 'estribor'), b = sobre(cu, 'babor'), pr = sobre(cu, 'proa'), po = sobre(cu, 'popa'), te = sobre(cu, 'techo'), pp = piso(cu, 'proa'), pt = piso(cu, 'techo');
  // Labio alrededor de la ranura
  ca.mas('gris', cordon([[RZ, 1.32], [RZ, 1.9], [RZ, 2.5], [RZ, 3.12]].map(([z, y]) => pp(z, cy + y)).concat([pt(X + 0.42, RZ), pt(X + 0.3, RZ), pt(X + 0.3, -RZ), pt(X + 0.42, -RZ)], [[-RZ, 3.12], [-RZ, 2.5], [-RZ, 1.9], [-RZ, 1.32]].map(([z, y]) => pp(z, cy + y))), 0.022, { lados: 5, cerrado: true, arriba: [0.7, 0.7, 0.05] }), SIN);
  // Tambor del montaje, manguito de lona y tubo
  const alza = 0.06, my = cy + 2.2 - 4.05 * Math.tan(alza), T = new THREE.Matrix4().makeRotationZ(-PI / 2 + alza).setPosition(X + 0.95, my, 0), eje = { ...SIN, marco: T };
  ca.cil('gris', 0.6, 0.7, [X + 0.95, my, 0], 'z', { ...SIN, seg: 28, bisel: 0.03, ao: 0.8 }); for (const z of [-0.26, 0.26]) ca.torno('gris', [[0.6, -0.03], [0.625, -0.022], [0.625, 0.022], [0.6, 0.03]], [X + 0.95, my, z], 'z', { ...SIN, seg: 28, ao: 0.8 });
  ca.torno('goma', [[0.36, 0.42], [0.36, 0.6], [0.31, 0.63], [0.35, 0.68], [0.29, 0.73], [0.325, 0.78], [0.265, 0.83], [0.3, 0.88], [0.245, 0.93], [0.275, 0.98], [0.225, 1.03], [0.235, 1.1], [0.2, 1.1]], [0, 0, 0], 'y', { ...eje, seg: 20 });
  ca.torno('gris', [[0.36, 0.38], [0.425, 0.4], [0.425, 0.63], [0.41, 0.65], [0.34, 0.65]], [0, 0, 0], 'y', { ...eje, seg: 24 }); // aro que sujeta la lona al tambor
  ca.torno('acero', [[0.242, 1.05], [0.25, 1.055], [0.25, 1.085], [0.242, 1.09]], [0, 0, 0], 'y', { ...eje, seg: 20 });
  ca.torno('grisClaro', [[0.2, 1.0], [0.2, 1.72], [0.185, 1.75], [0.185, 2.05], [0.2, 2.07], [0.2, 2.16], [0.165, 2.22], [0.15, 3.4], [0.128, 5.75], [0.128, 5.86], [0.14, 5.88], [0.14, 5.96], [0.13, 5.99], [0.155, 6.28], [0.158, 6.72]], [0, 0, 0], 'y', { ...eje, seg: 22, silueta: new THREE.CylinderGeometry(0.15, 0.2, 5.8, 12).translate(0, 3.9, 0) });
  ca.torno('oscuro', [[0.158, 6.72], [0.164, 6.73], [0.164, 6.83], [0.152, 6.85], [0.084, 6.85], [0.074, 6.8]], [0, 0, 0], 'y', { ...eje, seg: 22 }); ca.torno('negro', [[0.076, 6.82], [0.07, 6.55], [0, 6.55]], [0, 0, 0], 'y', { ...eje, seg: 14, ao: 0.2 });

  // Registros, rejillas, asideros y juntas de panel
  for (const [w, s] of [[e, 1], [b, -1]]) {
    registro(ca, w(X - 0.1, cy + 1.62), 0.92, 1.02, { r: 0.1, bis: 3, lado: s }); poner(ca, 'amarillo', w(X - 0.1, cy + 1.62, 0.02), 0.11, 0.05, 0.003, -s * 0.34, -0.16, 0, { b: 0 });
    registro(ca, w(X - 0.98, cy + 1.38), 0.42, 0.5, { r: 0.05, n: 1, lado: s, maneta: false, tornillos: 2, mat: 'gris' });
    for (let i = 0; i < 4; i++) asidero(ca, w(X - 0.86, cy + 1.94 + i * 0.31), 0.32, 0.016);
    // Junta de la plancha de proa y tornillos embutidos a los dos lados
    poner(ca, 'oscuro', w(X + 0.5, cy + 1.92), 0.012, 1.9, 0.004, 0, 0, 0, { b: 0 }); for (let i = 0; i < 7; i++) for (const k of [-0.05, 0.05]) perno(ca, w(X + 0.5 + k, cy + 1.1 + i * 0.28), 0, 0, -0.004, 0.013, 'gris');
    poner(ca, 'oscuro', w(X - 0.1, cy + 1.0), 2.3, 0.012, 0.004, 0, 0, 0, { b: 0 });
  }
  poner(ca, 'oscuro', pr(0, cy + 1.2), 1.62, 0.012, 0.004, 0, 0, 0, { b: 0 }); for (const z of [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]) perno(ca, pr(z, cy + 1.13), 0, 0, -0.004, 0.013);
  registro(ca, po(0, cy + 1.62), 0.95, 1.1, { r: 0.1, bis: 3 }); rejilla(ca, po(0, cy + 2.85), 0.8, 0.26, 5);
  registro(ca, te(X - 0.55, 0), 0.72, 0.72, { r: 0.12, n: 3 }); for (const x of [-1.05, 0.12]) for (const z of [0.52, -0.52]) argolla(ca, te(X + x, z), 0.06);
  // Cámara con visera en la cara de proa
  { const M = pr(-0.62, cy + 1.62), K = new THREE.Matrix4().setPosition(X + 1.86, cy + 1.66, -0.6); poner(ca, 'gris', M, 0.2, 0.26, 0.03, 0, 0, 0, { r: 0.03 }); ca.caja('gris', [0.34, 0.19, 0.17], [0.06, 0.06, 0], { ...SIN, marco: K, bisel: 0.018 }); ca.caja('gris', [0.4, 0.015, 0.21], [0.12, 0.17, 0], { ...SIN, marco: K, bisel: 0 }); ca.torno('oscuro', [[0.07, 0], [0.07, 0.03], [0.055, 0.03], [0.05, 0.01], [0, 0.01]], [0.23, 0.06, 0], 'x', { ...SIN, marco: K, seg: 12 }); ca.tubo('goma', [[-0.08, 0.02, -0.03], [-0.1, -0.14, -0.05], [-0.02, -0.34, -0.07]], 0.014, { ...SIN, marco: K, seg: 5 }); }
  g.canon = ca.fin();
  // Chorretones en la coraza: el agua baja de las juntas del techo y de los registros
  { const c = new Calcos(); for (const [w, s] of [[piso(cu, 'estribor'), 1], [piso(cu, 'babor'), -1]]) [[-0.55, 2.62, 0.5, 1.25, 3], [0.2, 2.75, 0.34, 1.5, 1], [0.75, 2.2, 0.42, 1.1, 4], [-1.0, 1.95, 0.3, 0.9, 0]].forEach(([x, y, a, h, k]) => c.pegar('chorro' + k, w, X + x, cy + y - h / 2, a, h, { lado: s, separa: 0.008 })); g.canon.add(c.fin('canon', false)); }

  // ── Lanzadores ──
  const la = P('lanzadores'), LY = 6.55, cajaSil = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  // Brazola: la meseta que asoma de la cubierta, con el techo antideslizante y un reborde de chapa
  la.mas('gris', placa(10.6, 6.4, 0.57, { r: 0.12, n: 2, b: 0.03 }), { ...SIN, marco: suelo(38.2, LY - 0.57, 0), silueta: cajaSil(10.6, 6.4, 0.5, 0, 0, 0.32) });
  poner(la, 'cubierta', suelo(38.2, LY, 0), 10.44, 6.24, 0.006, 0, 0, 0, { r: 0.08, b: 0 });
  // Un grupo de cuatro tapas: marco, juntas, nervios, bisagras y cierres
  const mo = P('lanzadores'), M0 = suelo(0, 0, 0), W = 2.24, D = 2.66;
  poner(mo, 'oscuro', M0, W - 0.1, D - 0.1, 0.02, 0, 0, 0, { b: 0, ao: 0.45 });
  for (const s of [1, -1]) { poner(mo, 'gris', M0, W, 0.13, 0.075, 0, s * (D / 2 - 0.065), 0, { b: 0.009 }); poner(mo, 'gris', M0, 0.12, D - 0.26, 0.075, s * (W / 2 - 0.06), 0, 0, { b: 0.014 }); }
  poner(mo, 'gris', M0, 0.12, D - 0.26, 0.055, 0, 0, 0, { b: 0.01, ao: 0.8 }); poner(mo, 'gris', M0, W - 0.24, 0.1, 0.05, 0, 0, 0, { b: 0.01, ao: 0.8 });
  for (const x of [-1, 0, 1]) for (const s of [1, -1]) perno(mo, M0, x * (W / 2 - 0.07), s * (D / 2 - 0.065), 0.075, 0.021);
  const biela = torno([[0.026, -0.37], [0.026, 0.37]], 6);
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    const M = mover(M0, a * 0.53, c * 0.63); poner(mo, 'cubierta', M, 0.43, 0.8, 0.006, 0, c * 0.05, 0.155, { b: 0 });
    poner(mo, 'goma', M, 0.9, 1.09, 0.08, 0, 0, 0, { r: 0.07, b: 0, ao: 0.6 }); poner(mo, 'gris', M, 0.86, 1.05, 0.1, 0, 0, 0.055, { r: 0.07, b: 0.011 });
    for (const k of [-0.27, 0.27]) { poner(mo, 'gris', M, 0.075, 0.8, 0.026, k, 0, 0.155, { b: 0.007 }); poner(mo, 'gris', M, 0.1, 0.2, 0.05, k, c * 0.52, 0.14, { b: 0 }); }
    mo.mas('acero', biela, { ...SIN, marco: M, pos: [0, c * 0.6, 0.15], rot: [0, 0, PI / 2] }); poner(mo, 'oscuro', M, 0.17, 0.07, 0.03, 0, -c * 0.46, 0.15, { b: 0 });
  }
  const sitios = []; for (let i = 0; i < 4; i++) for (const s of [1, -1]) sitios.push({ pos: [34.4 + i * 2.55, LY, s * 1.6], rot: [0, s > 0 ? 0 : PI, 0] });
  la.sembrar(mo, sitios);
  // Canal entre grupos: planchas desmontables con sus tornillos
  for (let i = 0; i < 4; i++) { const M = suelo(34.4 + i * 2.55, LY, 0); poner(la, 'oscuro', M, 2.5, 0.44, 0.012, 0, 0, 0, { b: 0 }); poner(la, 'cubierta', M, 2.44, 0.38, 0.03, 0, 0, 0, { b: 0.01 }); pernos(la, M, 2.3, 0.28, 3, 2, 0.02, 0.03); }
  // Argollas de izado en las esquinas de cada grupo
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) argolla(la, suelo(33.12 + i * 2.545, LY, s * 3.06), 0.065);
  // Cartelas que refuerzan los costados contra la cubierta
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const x = 33.5 + i * 1.175, y = cubiertaAlta(x) - LY; la.poliedro('gris', [[-0.015, y, 0], [0.015, y, 0], [0.015, y, s * 0.26], [-0.015, y, s * 0.26], [-0.015, -0.07, 0], [0.015, -0.07, 0], [0.015, y + 0.05, s * 0.26], [-0.015, y + 0.05, s * 0.26]], [[4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [2, 3, 7, 6]], { ...SIN, bisel: 0, pos: [x, LY, s * 3.2] }); }
  // Costados: registros atornillados y una tubería de baldeo con sus boquillas
  for (const s of [1, -1]) for (const x of [35.3, 40]) { const M = marcoEn((a, y) => [a, y, s * 3.2], s, x, 6.33); poner(la, 'gris', M, 0.62, 0.24, 0.016, 0, 0, 0, { r: 0.04 }); for (const k of [-0.26, 0.26]) perno(la, M, k, 0, 0.016, 0.016); }
  { const M = marcoEn((z, y) => [43.5, y, z], -1, 0, 6.34); for (const x of [-1.4, 1.4]) poner(la, 'gris', M, 0.9, 0.14, 0.016, x, 0, 0, { r: 0.03 }); la.tubo('grisClaro', [[43.57, 6.48, -2.9], [43.57, 6.48, 2.9]], 0.028, { ...SIN, seg: 6 }); for (let i = 0; i < 5; i++) la.caja('gris', [0.09, 0.09, 0.04], [43.54, 6.48, -2.6 + i * 1.3], { ...SIN, bisel: 0 }); }
  g.lanzadores = la.fin();
  // Celdas bajo cubierta, con sus cercos, sus cables y la bancada. Van en seco y solo se dibujan con el casco abierto.
  const ce = new Pieza3D('lanzadores', { seco: true });
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) for (const a of [-0.55, 0.55]) {
    const x = 34.4 + i * 2.55 + a, z = s * 1.6; ce.caja(i % 2 ? 'maquina2' : 'grisClaro', [0.95, 7.6, 2.3], [x, 2.2, z]);
    if (s > 0) { for (const y of [-1.3, 0.35, 2, 3.65, 5.3]) ce.caja('gris', [1.0, 0.13, 2.36], [x, y, z], { bisel: 0, silueta: null, relieve: 0 }); ce.caja('negro', [0.34, 0.2, 0.03], [x, 4.5, z + 1.16], { ...SIN, bisel: 0 }); ce.caja('blanco', [0.42, 0.16, 0.02], [x, 2.9, z + 1.16], { ...SIN, bisel: 0 }); ce.tubo('negro', [[x + 0.3, 4.5, z + 1.19], [x + 0.3, -1.55, z + 1.19]], 0.025, { ...SIN, seg: 5 }); }
  }
  ce.caja('oscuro', [10.6, 0.3, 3.5], [38.2, -1.75, -1.2]); for (let i = 0; i < 6; i++) ce.caja('gris', [0.12, 0.9, 3.4], [33.4 + i * 1.92, -2.3, -1.2], { ...SIN, bisel: 0 });
  { const q = ce.fin(); q.traverse(o => { if (o.isMesh) o.userData.soloAbierto = true; }); g.lanzadores.add(...q.children); }

  // ── Defensa cercana ──
  const dc = P('defensa-cercana'), QX = -25, qy = 12.7, U = [QX, qy, 0];
  dc.torno('gris', [[1.15, 0], [1.15, 0.05], [1.13, 0.06], [0.84, 0.06], [0.84, 0.36], [0.96, 0.4], [0.96, 0.53], [0.6, 0.54]], U, 'y', { ...SIN, seg: 30, aristas: 'plano', silueta: new THREE.CylinderGeometry(1.15, 1.15, 0.1, 24) });
  dc.cil('negro', 0.7, 0.14, [QX, qy + 0.58, 0], 'y', { ...SIN, seg: 14, bisel: 0, ao: 0.4 });
  alrededor(14, a => perno(dc, suelo(QX + Math.sin(a) * 1.04, qy + 0.06, Math.cos(a) * 1.04), 0, 0, 0, 0.028)); alrededor(20, a => poner(dc, 'gris', enAro(QX, qy + 0.46, 0, 0.955, a), 0.06, 0.08, 0.025, 0, 0, 0, { b: 0 }));
  // Cuerpo central de facetas, con la ranura del arma
  const cd = envolver(aDos([[-0.95, 0.6, 0.507], [-0.7, 0.6, 0.64], [0.7, 0.6, 0.64], [1.0, 0.6, 0.423], [-1.1, 0.84, 0.56], [-0.8, 0.84, 0.72], [0.74, 0.84, 0.72], [1.1, 0.84, 0.46], [-0.95, 1.7, 0.493], [-0.8, 2.3, 0.47], [0.36, 2.3, 0.47]], U));
  tallar(dc, 'grisClaro', cd, [[[0, 0, 1], 0.25], [[0, 0, -1], 0.25], [[0, -1, 0], -(qy + 1.08)], [[-1, 0, 0], -(QX + 0.12)], [[0, 1, 0], qy + 1.95]], { bisel: 0.018 });
  const dt = 0.05, dy = qy + 1.55 - 1.45 * Math.tan(dt), TD = new THREE.Matrix4().makeRotationZ(-PI / 2 + dt).setPosition(QX + 0.55, dy, 0), ed = { ...SIN, marco: TD };
  dc.cil('gris', 0.4, 0.46, [QX + 0.55, dy, 0], 'z', { ...SIN, seg: 20, bisel: 0, ao: 0.8 });
  dc.torno('goma', [[0.22, 0.42], [0.19, 0.45], [0.215, 0.49], [0.175, 0.53], [0.2, 0.57], [0.17, 0.61], [0.175, 0.66], [0.08, 0.66]], [0, 0, 0], 'y', { ...ed, seg: 16 });
  dc.torno('negro', [[0.09, 0.6], [0.085, 1.5], [0.068, 1.54], [0.06, 2.3], [0.084, 2.33], [0.088, 2.6], [0.08, 2.62], [0.042, 2.62], [0.042, 2.55], [0, 2.55]], [0, 0, 0], 'y', { ...ed, seg: 14, silueta: new THREE.CylinderGeometry(0.088, 0.088, 0.3, 14).translate(0, 2.47, 0) });
  // Bastidor de varillas que protege el arranque del tubo
  for (const [y, r] of [[0.68, 0.165], [1.05, 0.15], [1.44, 0.13]]) dc.torno('gris', [[r, y - 0.025], [r, y + 0.025], [r - 0.045, y + 0.025]], [0, 0, 0], 'y', { ...ed, seg: 16, aristas: 'plano' });
  alrededor(8, a => dc.tubo('gris', [[Math.sin(a) * 0.15, 0.66, Math.cos(a) * 0.15], [Math.sin(a) * 0.115, 1.44, Math.cos(a) * 0.115]], 0.012, { ...ed, seg: 5 }));
  // Cúpula del sensor sobre su cuello
  dc.torno('gris', [[0.52, 2.28], [0.52, 2.34], [0.42, 2.36], [0.42, 2.5], [0.655, 2.6], [0.655, 2.68], [0.6, 2.7]], U, 'y', { ...SIN, seg: 24, aristas: 'plano' });
  dc.torno('interior', [[0.612, 2.66], [0.62, 2.86], ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => [Math.cos(i * PI / 16) * 0.62, 2.86 + Math.sin(i * PI / 16) * 0.56])], U, 'y', { ...SIN, seg: 28 });
  // Cajas de los costados, colgadas de sus soportes
  const de = sobre(cd, 'estribor'), db = sobre(cd, 'babor');
  for (const s of [1, -1]) {
    const c = envolver([-0.62, 0.42].flatMap((x, i) => [[x, 0.86, 0.7], [x + (i ? -0.06 : 0.06), 0.86, 0.98], [x, 1.0, 1.05], [x + (i ? -0.02 : 0.02), 1.5, 1.03], [x + (i ? -0.12 : 0.05), 1.76, 0.9], [x + (i ? -0.12 : 0.05), 1.76, 0.55]]).map(([x, y, z]) => [QX + x, qy + y, s * z]));
    dc.poliedro('gris', c.v, c.polis, { bisel: 0.02, relieve: 0 }); const w = sobre(c, s > 0 ? 'estribor' : 'babor');
    registro(dc, w(QX - 0.1, qy + 1.24), 0.62, 0.36, { r: 0.05, n: 1, bis: 2, lado: s, mat: 'gris' }); for (const x of [-0.5, 0.3]) dc.caja('gris', [0.06, 0.1, 0.4], [QX + x, qy + 0.82, s * 0.8], SIN);
    for (const x of [-0.62, -0.12]) asidero(dc, (s > 0 ? de : db)(QX + x, qy + 2.02), 0.24);
  }
  registro(dc, sobre(cd, 'popa')(0, qy + 1.3), 0.6, 0.68, { r: 0.06, n: 1, bis: 2 });
  // Cámara con visera a un lado de la cúpula
  { const K = new THREE.Matrix4().setPosition(QX + 0.12, qy + 2.62, 0.84); dc.caja('gris', [0.14, 0.08, 0.3], [0, 0, -0.18], { ...SIN, marco: K, bisel: 0 }); dc.caja('gris', [0.36, 0.22, 0.2], [0.02, 0.02, 0], { ...SIN, marco: K, bisel: 0.02 }); dc.caja('gris', [0.42, 0.014, 0.24], [0.07, 0.145, 0], { ...SIN, marco: K, bisel: 0 }); dc.torno('negro', [[0.075, 0], [0.075, 0.03], [0.055, 0.03], [0.05, 0.01], [0, 0.01]], [0.2, 0.02, 0], 'x', { ...SIN, marco: K, seg: 12 }); }
  g['defensa-cercana'] = dc.fin();

  // ── Señuelos ──
  const se = P('senuelos');
  se.dosBandas(s => {
    const B = [1.6, 9.4, s * 5], M = suelo(...B), INC = 0.7, TM = new THREE.Matrix4().makeRotationX(s * INC).setPosition(1.6, 10.3, s * 4.96), en2 = { ...SIN, marco: TM };
    // Zócalo atornillado al techo de la caseta
    se.mas('gris', placa(1.9, 1.5, 0.05, { r: 0.06, b: 0.012 }), { ...SIN, marco: M, silueta: cajaSil(1.9, 1.5, 0.4, 0, 0, 0.2) }); pernos(se, M, 1.76, 1.36, 3, 3, 0.026, 0.05);
    se.mas('gris', placa(1.5, 1.0, 0.2, { r: 0.04, b: 0.02 }), { ...SIN, marco: mover(M, 0, 0, 0.05) });
    // Cartelas laterales que sujetan la cuna inclinada
    for (const x of [-0.84, 0.84]) se.poliedro('gris', [[x - 0.02, 9.45, s * 4.4], [x + 0.02, 9.45, s * 4.4], [x + 0.02, 9.45, s * 5.6], [x - 0.02, 9.45, s * 5.6], [x - 0.02, 10.42, s * 4.72], [x + 0.02, 10.42, s * 4.72], [x + 0.02, 10.05, s * 5.3], [x - 0.02, 10.05, s * 5.3]].map(([a, h, z]) => [a + 1.6, h, z]), [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4]], { ...SIN, bisel: 0 });
    // Cuna: la caja donde asientan los tubos y la plancha que los abraza por la boca
    se.caja('gris', [1.6, 0.3, 0.76], [0, -0.52, 0], { ...en2, bisel: 0.025 }); se.caja('gris', [1.72, 0.05, 0.76], [0, 0.16, 0], { ...en2, bisel: 0.012 });
    for (const x of [-0.845, 0.845]) se.caja('gris', [0.03, 0.56, 0.12], [x, -0.12, 0], { ...en2, bisel: 0 });
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
      const p = [-0.6 + i * 0.4, 0, k * 0.185]; se.torno('grisClaro', [[0.13, -0.4], [0.13, 0.52]], p, 'y', { ...en2, seg: 14 });
      se.torno('oscuro', [[0.15, 0.49], [0.15, 0.6], [0.138, 0.615], [0, 0.615]], p, 'y', { ...en2, seg: 14, aristas: 'plano' });
    }
    // Caja de conexiones y su cable
    se.caja('gris', [0.34, 0.3, 0.2], [2.2, 9.66, s * 4.42], { ...SIN, bisel: 0.02 }); se.mas('goma', cordon([[2.2, 9.78, s * 4.5], [2.2, 9.9, s * 4.56], [2.1, 9.95, s * 4.66], [2.0, 9.88, s * 4.74]], 0.022, { lados: 5 }), SIN);
  });
  g.senuelos = se.fin();

  return g;
}
