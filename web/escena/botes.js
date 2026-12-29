// Embarcaciones auxiliares, con su cuna y su pescante, y balsas salvavidas.
// Cada bote se dibuja en sus propias medidas: x a proa desde el centro, y desde el techo de la caseta, z hacia fuera del buque.
import * as THREE from 'three';
import { Pieza3D, CARAS_CAJA, piel, cordon, caras, torno } from './constructor.js';

const { sin, cos, PI, max, min, abs, sign } = Math, G = PI / 180, V = (...a) => new THREE.Vector3(...a);
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), serie = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const LISO = { silueta: null, relieve: 0 };

// ── El flotador ──
// Su eje es una U: k va de 0 (popa, banda de fuera) a 1 (proa) y a 2 (popa, banda de dentro).
const R = 0.27, MANGA = 0.97, CODO = 0.9;
const alturaEje = x => 1.06 + 0.4 * max(0, (x + 0.4) / 3.75) ** 2.2;
function eje(k) {
  const v = k > 1 ? 2 - k : k, q = k > 1 ? -1 : 1, a = max(0, v - 0.5) * PI, x = v < 0.5 ? -2.95 + v * 2 * (CODO + 2.95) : CODO + 2.45 * sin(a);
  return V(x, alturaEje(x), q * MANGA * max(0, cos(a)) ** 0.8);
}
// Punto de la goma: ángulo 0 mira hacia fuera, 90 hacia arriba y 180 hacia dentro.
function enGoma(k, ang, r) {
  const t = eje(min(2, k + 0.004)).sub(eje(max(0, k - 0.004))).normalize(), s = t.clone().cross(V(0, 1, 0)).normalize(), u = s.clone().cross(t);
  return eje(k).addScaledVector(s, cos(ang * G) * r).addScaledVector(u, sin(ang * G) * r).toArray();
}
// Faja pegada a la goma: perfil de [ángulo, radio] que recorre la U por los sitios `ks`.
const faja = (ks, perfil, cerrada = false) => piel(ks.map(k => perfil.map(([a, r]) => enGoma(k, a, r))), { cerrada, tapas: false });
const arco = (a, b, n, r) => serie(n + 1, i => [a + (b - a) * i / n, r]);
const KS = [0, 0.34, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8, 0.86, 0.915, 0.955, 0.985], U_ENTERA = [...KS, 1, ...KS.map(k => 2 - k).reverse()];

function flotador() {
  const n = 16, aro = (k, r, dx = 0) => serie(n, i => { const p = enGoma(k, i * 360 / n, r); p[0] += dx; return p; });
  const cono = [[-0.6, 0.075], [-0.585, 0.1], [-0.3, 0.2], [-0.02, 0.268]];
  return piel([...cono.map(([dx, r]) => aro(0, r, dx)), ...U_ENTERA.map(k => aro(k, R)), ...[...cono].reverse().map(([dx, r]) => aro(2, r, dx))]);
}

// ── El casco rígido ── Una sección en V por cada v (0 popa, 1 roda): quilla, pantoque y borda, que se mete bajo la goma.
function seccion(v) {
  const e = eje(v), b = max(0, v - 0.5) * 2, S = [e.x - 0.1 * b, e.y - 0.235, max(0, e.z - 0.07 - 0.03 * b)], xk = v < 0.5 ? e.x : CODO + 2.2 * sin(b * PI / 2), yk = 0.34 + 0.8 * max(0, (xk - 1) / 2.1) ** 2.3;
  const K = [xk, yk, 0], C = mezcla(K, S, 0.6); C[1] = yk + (S[1] - yk) * (0.75 - 0.12 * b); C[2] = S[2] * (0.94 - 0.26 * b); return { K, C, S };
}
const VS = [0, 0.25, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.96, 1];

// Marco con X a lo largo del tramo A→B e Y hacia arriba.
function tramo(A, B, M) {
  const x = V(...B).sub(V(...A)).normalize(), z = x.clone().cross(V(0, 1, 0)).normalize(), m = new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(V(...A)); return M ? m.premultiply(M) : m;
}
const largoDe = (A, B) => V(...A).distanceTo(V(...B));
// Viga de cajón que se afina, sobre el marco de un tramo.
const viga = (l, h0, w0, h1, w1) => [[0, -h0, -w0], [l, -h1, -w1], [l, -h1, w1], [0, -h0, w0], [0, h0, -w0], [l, h1, -w1], [l, h1, w1], [0, h0, w0]].map(([x, y, z]) => [x, y / 2, z / 2]);
// Prisma: un contorno convexo (x, y) con grueso en z.
const prisma = (c, z0, z1) => { const n = c.length, i = [...c.keys()]; return [[...c.map(([x, y]) => [x, y, z0]), ...c.map(([x, y]) => [x, y, z1])], [i.map(k => k + n), [...i].reverse(), ...i.map(k => [k, (k + 1) % n, (k + 1) % n + n, k + n])]]; };
// Cinta plana que pasa por unos puntos: trincas y flejes. `ancho` va en x.
const cinta = (pts, ancho, g = 0.008) => piel(pts.map((p, i) => { const a = V(...pts[max(0, i - 1)]), t = V(...pts[min(pts.length - 1, i + 1)]).sub(a).normalize(), n = t.cross(V(1, 0, 0)).multiplyScalar(g / 2), h = ancho / 2; return [[p[0] - h, p[1] + n.y, p[2] + n.z], [p[0] + h, p[1] + n.y, p[2] + n.z], [p[0] + h, p[1] - n.y, p[2] - n.z], [p[0] - h, p[1] - n.y, p[2] - n.z]]; }));

// Atajos para dibujar siempre en el marco del bote.
function enMarco(p, M) {
  const o = x => ({ marco: M, ...LISO, ...x });
  return { mas: (m, g, x) => p.mas(m, g, o(x)), caja: (m, t, c, x) => p.caja(m, t, c, o(x)), cil: (m, r, l, c, e, x) => p.cil(m, r, l, c, e, o(x)), torno: (m, f, c, e, x) => p.torno(m, f, c, e, o(x)), tubo: (m, q, r, x) => p.tubo(m, q, r, o(x)), cuerpo: (m, v, c, x) => p.poliedro(m, v, c, o(x)), en: N => enMarco(p, M.clone().multiply(N)) };
}

function bote(p, M) {
  const L = enMarco(p, M), espejo = L.en(new THREE.Matrix4().makeScale(1, 1, -1));
  // Goma: tubo, bandas de roce, costuras, proa reforzada y parches
  L.mas('oscuro', flotador(), { silueta: faja([0, 0.5, 0.7, 0.85, 1, 1.15, 1.3, 1.5, 2], arco(0, 360, 6, R)) });
  L.mas('negro', faja(U_ENTERA, [[-40, 0.262], [-37, 0.302], [-30, 0.282], [-13, 0.282], [-6, 0.304], [-2, 0.262]]));
  L.mas('negro', faja([0.8, 0.86, 0.915, 0.955, 0.985, 1, 1.015, 1.045, 1.085, 1.14, 1.2], arco(0, 202.5, 9, R + 0.007)));
  for (const k of [0.002, 0.105, 0.205, 0.3, 0.4, 0.62, 0.74]) for (const q of [k, 2 - k]) L.mas('negro', faja([q - 0.0022, q + 0.0022].map(x => max(0, min(2, x))), arco(0, 157.5, 7, R + 0.004)));
  for (const k of [0.255, 0.35]) for (const q of [k, 2 - k]) L.mas('negro', faja([q - 0.034, q + 0.034], arco(67.5, 112.5, 2, R + 0.007)));
  for (const k of [0.08, 0.45, 0.65]) for (const q of [k, 2 - k]) L.mas('blanco', faja([q - 0.018, q + 0.018], arco(49, 62, 1, R + 0.009)), { ao: 0.6 });
  for (const k of [0.31, 1.69]) L.torno('negro', [[0.04, 0], [0.03, 0.018], [0, 0.02]], enGoma(k, 125, R), 'y', { seg: 7 });
  // Cabo de vida: cuelga en ondas entre parche y parche
  const amarre = [0.035, 0.155, 0.255, 0.345, 0.44, 0.56, 0.68, 0.8]; for (const lado of [1, -1]) {
    const c = [], ks = amarre.map(k => lado > 0 ? k : 2 - k); ks.forEach((k, i) => { L.mas('negro', faja([k - 0.01, k + 0.01], arco(22.5, 45, 1, R + 0.009))); const a = ks[i - 1]; if (i) for (let j = 0; j < 4; j++) c.push(enGoma(a + (k - a) * j / 4, 34 - 18 * sin(j / 4 * PI) ** 0.8, R + 0.02)); }); c.push(enGoma(ks.at(-1), 34, R + 0.02));
    L.mas('cabo', cordon(c, 0.012, { lados: 3 }), { ao: 0.6 });
  }
  // Casco: fondo, costado, junquillos y espejo
  const S = VS.map(seccion), BAJO = { ao: 0.5 };
  for (const B of [L, espejo]) {
    B.mas('grisClaro', piel(S.map(({ K, C }) => [K, mezcla(K, C, 0.5), C]), { cerrada: false }), BAJO); B.mas('grisClaro', piel(S.map(({ C, S }) => [[C[0], C[1], C[2] + 0.025], S]), { cerrada: false }), { ao: 0.55 }); B.mas('grisClaro', piel(S.map(({ C }) => [C, [C[0], C[1], C[2] + 0.025]]), { cerrada: false }), BAJO);
    B.mas('grisClaro', cordon(S.slice(0, 9).map(({ K, C }) => mezcla(K, C, 0.52)), 0.022, { alto: 0.014, lados: 3 }), BAJO);
    // Plan y mamparo de proa
    B.mas('cubierta', piel(VS.slice(0, 7).map((v, i) => { const { C, S: B } = S[i], alta = max(0.8, C[1] + 0.015), z = v > 0.5 ? C[2] : B[2]; return [[B[0], alta, z], [B[0], alta, 0]]; }), { cerrada: false }), { ao: 0.7 });
    B.mas('cubierta', piel([0.7, 0.78, 0.86, 0.94, 1].map(v => { const e = eje(v); return [[e.x - 0.06, e.y - 0.05, max(0, e.z - 0.1)], [e.x - 0.06, e.y - 0.05, 0]]; }), { cerrada: false }), { ao: 0.8 });
  }
  const pr = eje(0.7), pc = seccion(0.7).C[1] + 0.03; L.caja('gris', [0.05, pr.y - 0.05 - pc, 2 * pr.z - 0.52], [pr.x - 0.06, (pr.y - 0.05 + pc) / 2, 0], { ao: 0.7 });
  L.mas('negro', cordon(S.slice(0, -1).map(({ K }) => [K[0], K[1] - 0.004, 0]), 0.02, { lados: 4 }));
  const { K, C, S: B0 } = S[0]; L.mas('grisClaro', caras([K, C, B0, [B0[0], B0[1], -B0[2]], [C[0], C[1], -C[2]]], [[0, 1, 2, 3, 4]])); L.caja('grisClaro', [0.08, 0.42, 1.42], [-2.9, 0.98, 0], { bisel: 0.02 });
  return L;
}

// Consola, asientos, arco y pertrechos.
function interior(L) {
  // Consola de gobierno
  const perfil = [[-0.02, 0.8], [0.8, 0.8], [0.64, 1.5], [0.44, 1.84], [0.3, 1.86], [0.02, 1.5]], [v, c] = prisma(perfil, -0.35, 0.35);
  L.cuerpo('grisClaro', v, c, { bisel: 0.035, silueta: undefined });
  const D = L.en(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0.614, 0.789, 0), V(-0.789, 0.614, 0)).setPosition(0.16, 1.68, 0));
  D.caja('negro', [0.6, 0.36, 0.02], [0, 0, 0.005]); D.caja('oscuro', [0.24, 0.17, 0.05], [0.12, 0.06, 0.03]); D.caja('vidrio', [0.2, 0.13, 0.01], [0.12, 0.06, 0.056]);
  for (const x of [-0.22, -0.1]) { D.cil('acero', 0.046, 0.03, [x, 0.09, 0.02], 'z', { seg: 8 }); D.cil('negro', 0.036, 0.034, [x, 0.09, 0.021], 'z', { seg: 8 }); }
  for (let i = 0; i < 3; i++) D.caja('acero', [0.025, 0.035, 0.03], [0.05 + i * 0.06, -0.12, 0.02]);
  // Volante y mando del motor
  const VO = D.en(new THREE.Matrix4().makeRotationX(0.25).setPosition(-0.13, -0.1, 0.13)); VO.mas('negro', new THREE.TorusGeometry(0.165, 0.014, 4, 14)); VO.cil('negro', 0.035, 0.16, [0, 0, -0.06], 'z', { seg: 8 }); for (const a of [0.5, 2.6, 4.7]) VO.caja('acero', [0.15, 0.022, 0.008], [cos(a) * 0.08, sin(a) * 0.08, 0], { rot: [0, 0, a] });
  D.caja('negro', [0.07, 0.12, 0.07], [0.25, -0.1, 0.04]); D.tubo('acero', [[0.25, -0.1, 0.07], [0.25, -0.03, 0.2]], 0.012, { seg: 6 }); D.cil('negro', 0.02, 0.08, [0.25, -0.02, 0.2], 'x', { seg: 6 });
  // Parabrisas con su cerco (solo la cara de fuera: desde el puesto de gobierno se ve a través) y barandilla
  const pie = [[0.2, 1.8, -0.35], [0.45, 1.8, -0.31], [0.53, 1.78, 0], [0.45, 1.8, 0.31], [0.2, 1.8, 0.35]], alto = [[0.13, 1.95, -0.34], [0.3, 2.06, -0.26], [0.36, 2.09, 0], [0.3, 2.06, 0.26], [0.13, 1.95, 0.34]];
  L.mas('vidrio', piel([pie, alto], { cerrada: false })); L.mas('negro', cordon([pie[0], ...alto, pie[4]], 0.011, { lados: 4 })); L.mas('negro', cordon(pie, 0.014, { lados: 3 }));
  L.mas('acero', cordon([[0.7, 0.86, 0.39], [0.56, 1.5, 0.4], [0.5, 1.7, 0.38], [0.5, 1.7, -0.38], [0.56, 1.5, -0.4], [0.7, 0.86, -0.39]], 0.017, { lados: 6 }));
  // Registro de proa de la consola, con bisagras y cierres
  const F = L.en(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-0.223, 0.975, 0), V(0.975, 0.223, 0)).setPosition(0.72, 1.15, 0)); F.caja('gris', [0.5, 0.46, 0.02], [0, 0, 0.006]); for (const y of [-0.13, 0.13]) { F.caja('negro', [0.03, 0.07, 0.03], [0.25, y, 0.015]); F.caja('acero', [0.05, 0.03, 0.03], [-0.22, y, 0.015]); }
  // Cofre de proa con colchoneta
  L.caja('grisClaro', [0.5, 0.36, 0.7], [1.42, 0.98, 0], { bisel: 0.03 }); L.caja('goma', [0.52, 0.08, 0.72], [1.42, 1.2, 0], { bisel: 0.03 }); L.caja('acero', [0.02, 0.05, 0.08], [1.16, 1.12, 0]);
  // Asientos de jockey: se va a horcajadas, con las rodillas contra el pedestal; el de detrás se agarra al respaldo
  for (const x of [-0.7, -1.5]) for (const z of [-0.34, 0.34]) {
    L.cuerpo('grisClaro', ...prisma([[x - 0.34, 0.8], [x + 0.26, 0.8], [x + 0.2, 1.22], [x - 0.4, 1.26]], z - 0.13, z + 0.13), { bisel: 0, ao: 0.8 });
    L.cuerpo('negro', ...prisma([[x - 0.42, 1.25], [x + 0.21, 1.21], [x + 0.25, 1.28], [x + 0.2, 1.36], [x - 0.4, 1.38]], z - 0.16, z + 0.16), { bisel: 0.035 }); L.cuerpo('negro', ...prisma([[x - 0.42, 1.36], [x - 0.28, 1.36], [x - 0.36, 1.66], [x - 0.45, 1.66]], z - 0.16, z + 0.16), { bisel: 0.03 });
    L.mas('acero', cordon([[x - 0.42, 1.2, z - 0.12], [x - 0.5, 1.72, z - 0.12], [x - 0.5, 1.76, z], [x - 0.5, 1.72, z + 0.12], [x - 0.42, 1.2, z + 0.12]], 0.015, { lados: 4 }));
  }
  // Arco de popa: tubo doblado, tirantes, radomo, luz de tope, foco y antenas
  const lado = s => [[-2.18, 0.82, s * 0.64], [-2.3, 1.6, s * 0.62], [-2.4, 2.2, s * 0.58], [-2.43, 2.33, s * 0.5]]; L.mas('grisClaro', cordon([...lado(1), ...lado(-1).reverse()], 0.034, { lados: 7 }));
  for (const s of [1, -1]) { L.tubo('grisClaro', [[-2.38, 2.05, s * 0.59], [-2.86, 1.18, s * 0.62]], 0.024, { seg: 6 }); L.tubo('grisClaro', [[-2.18, 0.82, s * 0.64], [-2.18, 0.86, s * 0.64]], 0.06, { seg: 8 }); }
  L.tubo('grisClaro', [[-2.31, 1.66, -0.61], [-2.31, 1.66, 0.61]], 0.024, { seg: 6 });
  L.caja('grisClaro', [0.34, 0.03, 0.4], [-2.43, 2.38, 0.18]); L.torno('blanco', [[0.17, 0], [0.19, 0.02], [0.19, 0.09], [0.15, 0.15], [0.07, 0.175], [0, 0.18]], [-2.43, 2.39, 0.18], 'y', { seg: 12 });
  L.cil('negro', 0.014, 0.42, [-2.43, 2.56, -0.2], 'y', { seg: 5 }); L.cil('blanco', 0.035, 0.07, [-2.43, 2.79, -0.2], 'y', { seg: 8 }); L.cil('negro', 0.04, 0.02, [-2.43, 2.835, -0.2], 'y', { seg: 8 });
  L.cil('negro', 0.02, 0.14, [-2.43, 2.42, -0.44], 'y', { seg: 6 }); L.cil('negro', 0.01, 1.25, [-2.5, 3.05, -0.46], 'y', { r2: 0.004, seg: 4, rot: [0, 0, 0.1] });
  L.cil('negro', 0.07, 0.1, [-2.33, 2.42, 0.44], 'x', { seg: 10 }); L.cil('blanco', 0.058, 0.02, [-2.28, 2.42, 0.44], 'x', { seg: 10 });
  // Aro salvavidas, colgado del arco
  const A = L.en(new THREE.Matrix4().makeRotationY(PI / 2).setPosition(-2.42, 1.95, 0)); A.mas('naranja', new THREE.TorusGeometry(0.235, 0.055, 6, 14)); for (let i = 0; i < 4; i++) A.mas('blanco', new THREE.TorusGeometry(0.235, 0.059, 6, 1, 0.32), { rot: [0, 0, i * PI / 2 + 0.6] });
  // Cofre de popa, bolsa con el cabo de lanzar, bita y cabo adujado
  L.caja('grisClaro', [0.42, 0.34, 0.95], [-2.52, 0.97, 0], { bisel: 0.03 }); L.caja('naranja', [0.3, 0.19, 0.38], [-2.05, 0.9, 0.2], { bisel: 0.06 }); L.caja('negro', [0.31, 0.2, 0.04], [-2.05, 0.9, 0.2]);
  L.cil('acero', 0.045, 0.5, [2.5, 1.42, 0], 'y', { seg: 10 }); L.cil('acero', 0.022, 0.34, [2.5, 1.55, 0], 'z', { seg: 8 }); L.caja('acero', [0.2, 0.03, 0.2], [2.5, 1.22, 0]);
  for (const [r, y, n] of [[0.2, 0.03, 12], [0.17, 0.075, 9]]) L.mas('cabo', new THREE.TorusGeometry(r, 0.028, 3, n), { pos: [2.12, 0.8 + y, 0.3], rot: [PI / 2, 0, 0] });
  L.cil('negro', 0.1, 0.5, [2.0, 0.92, -0.4], 'x', { seg: 10, bisel: 0 });
}

// Fueraborda: capó, brazo, aleta y hélice.
function motor(L) {
  const T = L.en(new THREE.Matrix4().makeRotationZ(-0.13).setPosition(-2.94, 1.16, 0));
  const aro = ([y, l, w, x]) => serie(16, i => { const a = i / 16 * PI * 2, e = 0.72; return [x + sign(cos(a)) * abs(cos(a)) ** e * l / 2, y, sign(sin(a)) * abs(sin(a)) ** e * w / 2]; });
  T.mas('oscuro', piel([[0, 0.46, 0.3, -0.34], [0.05, 0.6, 0.43, -0.36], [0.2, 0.67, 0.48, -0.37], [0.4, 0.66, 0.47, -0.38], [0.54, 0.6, 0.42, -0.4], [0.64, 0.46, 0.31, -0.43], [0.69, 0.24, 0.16, -0.45]].map(aro)));
  T.mas('grisClaro', piel([[0.115, 0.645, 0.468, -0.366], [0.14, 0.66, 0.48, -0.367]].map(aro), { tapas: false })); T.caja('negro', [0.16, 0.06, 0.3], [-0.66, 0.5, 0], { bisel: 0.02, rot: [0, 0, 0.5] }); for (const i of [1, 9]) T.mas('grisClaro', piel([[0.3, 0.671, 0.481, -0.375], [0.325, 0.671, 0.481, -0.376]].map(q => aro(q).slice(i, i + 7)), { cerrada: false }));
  T.caja('negro', [0.2, 0.34, 0.26], [-0.06, -0.06, 0], { bisel: 0.02 }); T.cil('acero', 0.022, 0.5, [-0.02, 0.05, 0], 'z', { seg: 8 });
  T.cuerpo('oscuro', [[-0.5, -0.62, -0.05], [-0.2, -0.62, -0.05], [-0.2, -0.62, 0.05], [-0.5, -0.62, 0.05], [-0.56, 0.03, -0.12], [-0.12, 0.03, -0.12], [-0.12, 0.03, 0.12], [-0.56, 0.03, 0.12]], CARAS_CAJA, { bisel: 0.025 });
  T.caja('oscuro', [0.44, 0.02, 0.22], [-0.42, -0.56, 0]); T.torno('oscuro', [[0, -0.24], [0.03, -0.2], [0.055, -0.08], [0.055, 0.14], [0.045, 0.2], [0, 0.2]], [-0.36, -0.7, 0], 'x', { seg: 10, rot: [0, 0, PI / 2] });
  T.cuerpo('oscuro', ...prisma([[-0.46, -0.86], [-0.4, -0.86], [-0.24, -0.72], [-0.44, -0.72]], -0.012, 0.012), { bisel: 0 });
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + 0.4; T.mas('acero', new THREE.SphereGeometry(1, 5, 3), { pos: [-0.61, -0.7 + cos(a) * 0.095, sin(a) * 0.095], esc: [0.018, 0.09, 0.055], rot: [a, 0.6, 0] }); }
}

// Cuna sobre el techo de la caseta, trincas y eslingas de izado.
function cuna(L, gancho) {
  for (const s of [1, -1]) { L.caja('gris', [4.3, 0.1, 0.1], [-0.4, 0.05, s * 0.5]); L.caja('oscuro', [4.3, 0.012, 0.2], [-0.4, 0.008, s * 0.5]); }
  for (const x of [-2, 0.95]) {
    L.caja('gris', [0.12, 0.1, 2.1], [x, 0.13, 0]);
    for (const s of [1, -1]) {
      L.cuerpo('gris', [[x - 0.04, 0.16, 0], [x + 0.04, 0.16, 0], [x + 0.04, 0.16, s * 0.8], [x - 0.04, 0.16, s * 0.8], [x - 0.04, 0.27, 0], [x + 0.04, 0.27, 0], [x + 0.04, 0.63, s * 0.8], [x - 0.04, 0.63, s * 0.8]], CARAS_CAJA, { bisel: 0, silueta: undefined, ao: 0.8 });
      L.caja('goma', [0.2, 0.05, 0.72], [x, 0.482, s * 0.46], { rot: [-s * 0.425, 0, 0] });
      L.caja('gris', [0.08, 0.62, 0.08], [x, 0.45, s * 1.0]); L.caja('goma', [0.22, 0.05, 0.2], [x, 0.775, s * 1.0], { rot: [-s * 0.1, 0, 0] }); L.tubo('gris', [[x, 0.2, s * 0.62], [x, 0.66, s * 0.98]], 0.024, { seg: 6 });
      // Trinca: de la cubierta, por encima de la goma, al cáncamo de dentro
      const e = eje(x < 0 ? 0.13 : 0.505), r = R + 0.036; L.mas('cabo', cinta([[x, 0.05, s * 1.36], [x, 0.55, s * 1.318], [x, e.y, s * (MANGA + r)]], 0.055), { ao: 0.7 });
      L.mas('cabo', piel([...[0, 25, 55, 85, 115, 145].map(a => [e.y + sin(a * G) * r, MANGA + cos(a * G) * r]), [0.86, 0.62]].map(([y, z]) => [[x + s * 0.028, y, s * z], [x - s * 0.028, y, s * z]]), { cerrada: false }), { ao: 0.7 });
      L.caja('acero', [0.075, 0.16, 0.035], [x, 0.42, s * 1.335], { rot: [-s * 0.09, 0, 0] }); L.caja('gris', [0.16, 0.02, 0.16], [x, 0.01, s * 1.36]); L.caja('acero', [0.06, 0.05, 0.03], [x, 0.04, s * 1.36]);
    }
  }
  for (const [x, z] of [[1.75, 0.56], [-1.95, 0.62]]) for (const s of [1, -1]) { L.tubo('negro', [[x, 0.9, s * z], [gancho[0], gancho[1], gancho[2] + s * 0.03]], 0.011, { seg: 5 }); L.cil('acero', 0.03, 0.1, [x, 0.87, s * z], 'y', { seg: 6 }); }
}

// Pescante: pedestal, corona de giro, torre, brazo acodado con dos cilindros, chigre, cable y gancho.
function pescante(L, gancho) {
  const X = 4.3, Z = 0.3, bulones = (n, r, y, q = 0.04) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; L.caja('acero', [q, 0.045, q], [X + cos(a) * r, y, Z + sin(a) * r], { rot: [0, a, 0] }); } };
  L.torno('gris', [[0.46, 0], [0.46, 0.045], [0.25, 0.045], [0.25, 1.42], [0.35, 1.46], [0.35, 1.54], [0, 1.54]], [X, 0, Z], 'y', { seg: 18, aristas: 'plano', silueta: new THREE.CylinderGeometry(0.28, 0.28, 1.5, 12).translate(0, 0.75, 0) }); bulones(8, 0.4, 0.05); bulones(8, 0.31, 1.69, 0.034);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * PI * 2; L.en(new THREE.Matrix4().makeRotationY(a).setPosition(X, 0.045, Z)).cuerpo('gris', ...prisma([[0.24, 0], [0.42, 0], [0.42, 0.04], [0.24, 0.34]], -0.012, 0.012), { bisel: 0 }); }
  L.cil('oscuro', 0.32, 0.07, [X, 1.575, Z], 'y', { seg: 18, abierto: true }); L.cil('gris', 0.35, 0.06, [X, 1.64, Z], 'y', { seg: 18 });
  L.caja('grisClaro', [0.02, 0.42, 0.24], [X + 0.25, 0.85, Z]);
  // Torre de cajón con las orejas del brazo
  L.cuerpo('gris', [[X - 0.24, 1.66, Z - 0.22], [X + 0.26, 1.66, Z - 0.22], [X + 0.26, 1.66, Z + 0.22], [X - 0.24, 1.66, Z + 0.22], [X - 0.17, 3.72, Z - 0.17], [X + 0.2, 3.72, Z - 0.17], [X + 0.2, 3.72, Z + 0.17], [X - 0.17, 3.72, Z + 0.17]], CARAS_CAJA, { bisel: 0.035, silueta: undefined });
  const A = [X, 3.98, Z], E = [1.7, 4.82, 0.14], T = [gancho[0], 4.42, 0];
  for (const s of [1, -1]) L.cuerpo('gris', ...prisma([[X - 0.17, 3.45], [X + 0.2, 3.45], [X + 0.19, 4.0], [X + 0.1, 4.16], [X - 0.1, 4.16], [X - 0.19, 4.0]], Z + s * 0.19 - 0.02, Z + s * 0.19 + 0.02), { bisel: 0 });
  L.cil('acero', 0.055, 0.52, A, 'z', { seg: 9 });
  // Brazo y pluma
  const l1 = largoDe(A, E), l2 = largoDe(E, T), b1 = L.en(tramo(A, E)), b2 = L.en(tramo(E, T));
  b1.cuerpo('gris', viga(l1 + 0.1, 0.34, 0.26, 0.26, 0.2), CARAS_CAJA, { bisel: 0.03, silueta: undefined }); b2.cuerpo('gris', viga(l2, 0.24, 0.19, 0.16, 0.15), CARAS_CAJA, { bisel: 0.025, silueta: undefined });
  for (const x of [0.32, 1.2, 2.0]) b1.caja('gris', [0.05, 0.37 - x * 0.03, 0.29 - x * 0.022], [x, 0, 0]);
  for (const s of [1, -1]) { b1.cuerpo('gris', ...prisma([[l1 - 0.42, -0.1], [l1 - 0.1, -0.19], [l1 + 0.12, -0.15], [l1 + 0.17, 0.05], [l1 + 0.05, 0.17], [l1 - 0.42, 0.11]], s * 0.115 - 0.012, s * 0.115 + 0.012), { bisel: 0 }); }
  b1.cil('acero', 0.05, 0.32, [l1, 0, 0], 'z', { seg: 9 }); for (const [x, m] of [[l2 - 0.62, 'amarillo'], [l2 - 0.5, 'negro'], [l2 - 0.38, 'amarillo'], [l2 - 0.26, 'negro']]) b2.caja(m, [0.12, 0.183, 0.165], [x, 0, 0]);
  // Cilindros: camisa, vástago cromado y horquillas
  const cilindro = (a, b, r) => { const l = largoDe(a, b), c = L.en(tramo(a, b)); c.cil('grisClaro', r, l * 0.62, [l * 0.33, 0, 0], 'x', { seg: 12, abierto: true }); c.cil('oscuro', r * 1.16, 0.06, [l * 0.63, 0, 0], 'x', { seg: 10 }); c.cil('acero', r * 0.52, l * 0.34, [l * 0.81, 0, 0], 'x', { seg: 7, abierto: true }); for (const x of [0, l]) c.cil('gris', r * 1.05, 0.12, [x, 0, 0], 'z', { seg: 8 }); };
  const pt = (m, l, y) => { const q = V(l, y, 0).applyMatrix4(m); return [q.x, q.y, q.z]; }, t1 = tramo(A, E), t2 = tramo(E, T);
  const c0 = [X - 0.32, 2.72, Z], c1 = pt(t1, 1.15, -0.24), c2 = pt(t1, 1.62, -0.22), c3 = pt(t2, 0.82, -0.19); cilindro(c0, c1, 0.075); cilindro(c2, c3, 0.05);
  L.caja('gris', [0.22, 0.26, 0.16], [X - 0.24, 2.72, Z], { bisel: 0.02 }); for (const [m, x, h] of [[b1, 1.15, 0.2], [b1, 1.62, 0.18], [b2, 0.82, 0.15]]) m.caja('gris', [0.2, h, 0.14], [x, -0.13, 0]);
  // Latiguillos: salen de la torre, dan una vuelta holgada en cada codo y siguen por debajo del brazo
  const curva = (c, n) => new THREE.CatmullRomCurve3(c.map(q => V(...q))).getPoints(n).map(q => q.toArray());
  for (const s of [0.07, -0.07]) { const z = q => [q[0], q[1], q[2] + s]; L.mas('negro', cordon(curva([[X - 0.2, 3.1, Z + s], [X - 0.34, 3.3, Z + s], [X - 0.36, 3.6, Z + s], z(pt(t1, 0.45, -0.19)), z(pt(t1, 0.9, -0.17))], 8), 0.013, { lados: 3 })); L.mas('negro', cordon(curva([z(pt(t1, l1 - 0.6, -0.14)), z(pt(t1, l1 - 0.2, -0.3)), z(pt(t2, 0.25, -0.26)), z(pt(t2, 0.6, -0.12))], 5), 0.011, { lados: 3 })); L.tubo('negro', [[X - 0.225, 1.75, Z + s], [X - 0.19, 3.1, Z + s]], 0.013, { seg: 5 }); }
  // Chigre a proa de la torre, con su cable hasta la roldana de la punta
  const W = [X + 0.5, 2.75, Z]; for (const s of [1, -1]) { L.cil('gris', 0.22, 0.03, [W[0], W[1], Z + s * 0.2], 'z', { seg: 14 }); L.cuerpo('gris', ...prisma([[X + 0.2, 2.5], [W[0], 2.62], [W[0], 2.86], [X + 0.2, 3.05]], Z + s * 0.235 - 0.012, Z + s * 0.235 + 0.012), { bisel: 0 }); }
  L.cil('oscuro', 0.13, 0.38, W, 'z', { seg: 12, abierto: true }); for (let i = 0; i < 4; i++) L.cil('acero', 0.142, 0.06, [W[0], W[1], Z - 0.135 + i * 0.09], 'z', { seg: 12, abierto: true }); L.cil('grisClaro', 0.11, 0.26, [W[0], W[1], Z - 0.38], 'z', { seg: 10, bisel: 0 });
  const p0 = [W[0] - 0.02, W[1] + 0.14, Z], p1 = [X + 0.12, 4.2, Z], p2 = pt(t1, l1, 0.24), p3 = pt(t2, l2 + 0.02, 0.15); L.tubo('negro', [p0, p1, p2, p3], 0.011, { seg: 4 }); L.cil('oscuro', 0.09, 0.05, [X + 0.06, 4.13, Z], 'z', { seg: 9 }); L.cil('oscuro', 0.09, 0.05, pt(t1, l1, 0.16), 'z', { seg: 9 });
  // Punta: quijadas, roldana, cable, motón y gancho
  for (const s of [1, -1]) L.cuerpo('gris', ...prisma([[T[0] - 0.12, T[1] - 0.16], [T[0] + 0.14, T[1] - 0.1], [T[0] + 0.24, T[1] + 0.12], [T[0] - 0.06, T[1] + 0.13], [T[0] - 0.16, T[1]]], s * 0.07 - 0.01, s * 0.07 + 0.01), { bisel: 0 });
  L.torno('oscuro', [[0.05, -0.04], [0.14, -0.04], [0.11, 0], [0.14, 0.04], [0.05, 0.04]], T, 'z', { seg: 12 }); L.cil('acero', 0.03, 0.2, T, 'z', { seg: 8 });
  const [gx, gy] = gancho; for (const s of [1, -1]) L.tubo('negro', [[gx + s * 0.1, T[1], 0], [gx + s * 0.07, gy + 0.5, 0]], 0.011, { seg: 4 });
  L.caja('amarillo', [0.26, 0.24, 0.12], [gx, gy + 0.44, 0], { bisel: 0.04 }); L.cil('oscuro', 0.1, 0.05, [gx, gy + 0.5, 0], 'z', { seg: 12 }); L.cil('acero', 0.03, 0.1, [gx, gy + 0.29, 0], 'y', { seg: 8 });
  L.mas('acero', cordon(serie(7, i => { const a = (100 - i * 44) * G; return [gx + cos(a) * 0.08, gy + 0.15 + sin(a) * 0.09, 0]; }), 0.024, { lados: 5, arriba: [0, 0, 1] })); L.mas('acero', new THREE.TorusGeometry(0.06, 0.014, 4, 9), { pos: [gx, gy + 0.02, 0], rot: [0, PI / 2, 0] });
  // Mando a pie de columna: caja de válvulas, palancas y tubería
  L.caja('grisClaro', [0.3, 0.44, 0.2], [X - 0.02, 1.08, Z + 0.36], { bisel: 0.025 }); L.caja('gris', [0.24, 0.36, 0.015], [X - 0.02, 1.08, Z + 0.465]); for (let i = 0; i < 3; i++) { L.caja('acero', [0.016, 0.16, 0.016], [X - 0.1 + i * 0.08, 1.37, Z + 0.36]); L.caja('negro', [0.036, 0.045, 0.036], [X - 0.1 + i * 0.08, 1.46, Z + 0.36]); }
  for (const x of [-0.08, 0.02]) L.tubo('negro', [[X + x, 0.87, Z + 0.34], [X + x, 0.06, Z + 0.34]], 0.016, { seg: 5 });
  // Foco que alumbra la maniobra
  const f = pt(t1, l1 - 0.6, -0.2); L.caja('negro', [0.16, 0.12, 0.2], [f[0], f[1] - 0.02, f[2] + 0.18], { rot: [0, 0, 0.3], bisel: 0 }); L.caja('blanco', [0.13, 0.01, 0.17], [f[0] + 0.02, f[1] - 0.083, f[2] + 0.18], { rot: [0, 0, 0.3] });
}

// ── Balsa ── Contenedor de fibra en dos mitades, tumbado en una cuna de tubo que vuelca hacia la mar (+z). El origen es el centro del barril.
const LB = 1.36, RB = 0.41, INCL = 0.16, SUELO = -0.65;
function moldeBalsa() {
  const b = new Pieza3D('balsas'), L = enMarco(b, new THREE.Matrix4().makeRotationX(INCL)), D = enMarco(b, new THREE.Matrix4()), h = LB / 2;
  // a: 0 mira a la mar, 90 hacia arriba
  const pol = (x, a, r) => [x, sin(a * G) * r, cos(a * G) * r], fuera = (x, a, r) => V(...pol(x, a, r)).applyAxisAngle(V(1, 0, 0), INCL).toArray(), parche = (x0, x1, a0, a1, n, r = 0.01) => piel(serie(n + 1, i => { const a = a1 + (a0 - a1) * i / n; return [pol(x0, a, RB + r), pol(x1, a, RB + r)]; }), { cerrada: false });
  const fondo = [[0, h], [0.3, h - 0.012], [0.385, h - 0.055], [RB, h - 0.15]];
  L.torno('interior', [...fondo.map(([r, x]) => [r, -x]), ...[...fondo].reverse()], [0, 0, 0], 'x', { seg: 18, ao: 0.8 });
  for (const x of [-0.4, 0.4]) L.torno('blanco', [[RB - 0.002, -0.045], [RB + 0.017, 0], [RB - 0.002, 0.045]], [x, 0, 0], 'x', { seg: 18, ao: 0.7 });
  // Junta de las dos mitades, flejes con su hebilla y etiqueta
  const borde = [[h - 0.15, RB], [h - 0.055, 0.385], [h - 0.012, 0.3]], vuelta = [...borde, ...[...borde].reverse().map(([x, z]) => [x, -z])]; L.mas('grisClaro', cordon([...vuelta, ...vuelta.map(([x, z]) => [-x, -z])].map(([x, z]) => [x, 0, z]), 0.028, { alto: 0.014, lados: 4, cerrado: true }), { ao: 0.7 });
  for (const x of [-0.21, 0.21]) { L.cil('acero', RB + 0.006, 0.032, [x, 0, 0], 'x', { seg: 18, abierto: true }); L.caja('acero', [0.05, 0.08, 0.03], pol(x, 14, RB + 0.012), { rot: [-14 * G, 0, 0] }); }
  L.mas('grisClaro', parche(-0.14, 0.14, 26, 62, 2)); L.mas('naranja', parche(-0.12, -0.04, 40, 56, 1, 0.013), { ao: 0.5 }); for (const [x, a] of [[0.12, 53], [0.1, 45], [0.12, 37], [0.06, 29]]) L.mas('oscuro', parche(a < 32 ? -0.12 : -0.01, x, a, a + 3, 1, 0.013));
  // Cuna: dos arcos de tubo con sus patas y los largueros
  const r = RB + 0.026; for (const x of [-0.42, 0.42]) {
    D.mas('gris', cordon([-172, -140, -105, -70, -35, -14].map(a => fuera(x, a, r)), 0.028, { lados: 5 })); const p = fuera(x, -140, r), q = fuera(x, -42, r); D.tubo('gris', [[x, SUELO, p[2] - 0.05], p], 0.028, { seg: 5 }); D.tubo('gris', [[x, SUELO, q[2] + 0.02], q], 0.028, { seg: 5 });
  }
  for (const a of [-140, -42]) { const p = fuera(0, a, r); D.tubo('gris', [[-0.42, p[1] - 0.05, p[2]], [0.42, p[1] - 0.05, p[2]]], 0.02, { seg: 5 }); }
  // Zafa hidrostática, en el larguero de fuera, y el cabo de disparo
  const z = fuera(0.1, -42, r + 0.03); D.cil('grisClaro', 0.055, 0.06, z, 'z', { seg: 8 }); D.cil('oscuro', 0.03, 0.075, z, 'z', { seg: 6, abierto: true });
  D.mas('cabo', cordon([fuera(0.3, -8, RB), fuera(0.3, -16, RB + 0.02), fuera(0.27, -30, RB + 0.03), fuera(0.13, -40, RB + 0.04)], 0.011, { lados: 4 }), { ao: 0.7 });
  return b;
}

export function crearBotes(P) {
  const g = {};

  // ── Embarcaciones ──
  const em = P('embarcaciones'), GANCHO = [-0.4, 3.3, 0];
  em.dosBandas(s => { const M = new THREE.Matrix4().makeScale(1, 1, s).setPosition(-15, 9.4, s * 5.9), L = bote(em, M); interior(L); motor(L); cuna(L, GANCHO); pescante(L, GANCHO); });
  g.embarcaciones = em.fin();

  // ── Balsas ──
  const ba = P('balsas');
  const sitios = []; ba.dosBandas(s => { for (let i = 0; i < 5; i++) {
    const x = -5.2 + i * 1.86, z = s * 6.9; sitios.push({ pos: [x, 10.05, z], rot: [0, s > 0 ? 0 : PI, 0] });
    for (const k of [-1, 1]) ba.caja('gris', [0.13, 0.02, 0.86], [x + k * 0.42, 9.41, z], { relieve: 0, silueta: k > 0 ? torno([[0, -LB / 2], [0.36, -LB / 2], [RB, -LB / 2 + 0.13], [RB, LB / 2 - 0.13], [0.36, LB / 2], [0, LB / 2]], 12, 'plano').rotateZ(PI / 2).translate(-0.42, 0.64, 0) : null });
  } }); ba.sembrar(moldeBalsa(), sitios);
  g.balsas = ba.fin();

  return g;
}
