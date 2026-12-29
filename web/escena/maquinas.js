// Las máquinas y los sistemas que van dentro del casco: generadores, turbina, reductora, bombas, tanques, taller y servo.
// Se miran desde estribor, así que el detalle va en la cara de +z y encima; por detrás solo está la forma.
import * as THREE from 'three';
import { mediaManga } from './casco.js';
import { FINO, piel } from './constructor.js';
import { Z_CORTE, Y2, Y3, Y4, YP, persona } from './habitaculos.js';

const { sin, cos, PI, max, min, abs, hypot } = Math, G = PI / 180, V = (...a) => new THREE.Vector3(...a), serie = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const fino = () => FINO.nivel > 0, lad = n => fino() ? n : max(4, Math.ceil(n * 0.55));
const EJES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0] };

// ── Dónde se dibuja ──
// Marco: un origen y hacia dónde miran X e Y. «local» dibuja siempre en ese marco; su «.d» es lo mismo para el detalle menudo, que no saca aristas al elegir la pieza.
const marco = (o = [0, 0, 0], x = [1, 0, 0], y = [0, 1, 0]) => { const X = V(...x).normalize(), Y = V(...y).normalize(); return new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)).setPosition(...o); };
// Los lados de cada redondo salen de su radio, y en calidad baja lo menudo que mide menos de dos palmos no se dibuja.
function local(p, M = marco(), base = {}) {
  const o = x => ({ ...base, ...x, marco: M }), sale = t => fino() || base.silueta !== null || t > 0.45, red = (r, x) => o({ ...x, seg: min(x?.seg ?? 18, Math.round(5.2 + r * 19)) }), canto = (menudo, x) => menudo && base.silueta === null ? { bisel: 0, ...x } : x, L = {
    p, M, en: (N, x) => local(p, M.clone().multiply(N.isMatrix4 ? N : marco(N)), { ...base, ...x }), get d() { return local(p, M, { ...base, silueta: null }); },
    mas: (m, g, x) => { if (!fino() && base.silueta === null) { g.computeBoundingSphere(); if (g.boundingSphere.radius < 0.24) return L; } p.mas(m, g, o(x)); return L; },
    caja: (m, t, c, x) => { if (sale(max(...t))) p.caja(m, t, c, o(canto(max(...t) < 0.75, x))); return L; }, cil: (m, r, l, c, e, x) => { if (sale(max(2 * r, l))) p.cil(m, r, l, c, e, red(r, canto(r < 0.32, x))); return L; }, tubo: (m, q, r, x) => { p.tubo(m, q, r, o(x)); return L; },
    torno: (m, f, c, e, x) => { const r = max(...f.map(q => q[0])); if (sale(max(2 * r, abs(f.at(-1)[1] - f[0][1])))) p.torno(m, f, c, e, red(r, x)); return L; }, tronco: (m, a, b, x) => { p.tronco(m, a, b, o(x)); return L; }, poliedro: (m, v, c, x) => { p.poliedro(m, v, c, o(x)); return L; },
  };
  return L;
}

// ── Formas ──
function geo(pos, nor) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; }
// Cuadrilátero de normales dadas; se endereza solo si está del revés.
function cuadro(pos, nor, P, N) {
  const [a, b, c] = P, u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]), w = [0, 1, 2].map(i => P[3][i] - a[i]), d = N[0], x = (p, q) => (p[1] * q[2] - p[2] * q[1]) * d[0] + (p[2] * q[0] - p[0] * q[2]) * d[1] + (p[0] * q[1] - p[1] * q[0]) * d[2];
  for (const k of x(u, v) + x(v, w) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...P[k]); nor.push(...N[k]); }
}
const redondo = (w, h, r, n = 2, [x, y] = [0, 0]) => { const m = lad(n * 4) >> 2 || 1; return [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sy, g]) => serie(m + 1, i => { const a = (g + i / m) * PI / 2; return [x + sx * (w / 2 - r) + cos(a) * r, y + sy * (h / 2 - r) + sin(a) * r]; })); };
const circulo = (r, n = 16, [x, y] = [0, 0], fase = 0) => serie(lad(n), i => { const a = i / lad(n) * 2 * PI + fase; return [x + cos(a) * r, y + sin(a) * r]; });
// Chapa recortada: un contorno en XY, con sus huecos, y grueso hacia Z. Sin cara de atrás, porque va apoyada en algo; el bisel es el del canto de delante.
function chapa(cont, g, { huecos = [], detras = false, bisel = 0, tapas = true } = {}) {
  const v2 = l => l.map(q => new THREE.Vector2(...q)), A = v2(cont), H = huecos.map(v2), pos = [], nor = [], b = fino() ? bisel : 0; if (THREE.ShapeUtils.isClockWise(A)) A.reverse(); for (const h of H) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const lazos = [A, ...H], dentro = lazos.map(l => !b ? l : l.map((q, i) => { const e = q.clone().sub(l[(i + l.length - 1) % l.length]).normalize(), f = l[(i + 1) % l.length].clone().sub(q).normalize(), n = new THREE.Vector2(-e.y - f.y, e.x + f.x), k = n.lengthSq() / 2 || 1; return q.clone().addScaledVector(n, b / k); }));
  if (tapas) { const T = dentro.flat(); for (const t of THREE.ShapeUtils.triangulateShape(dentro[0], dentro.slice(1))) { for (const k of t) { pos.push(T[k].x, T[k].y, g); nor.push(0, 0, 1); } if (detras) for (const k of [t[0], t[2], t[1]]) { pos.push(T[k].x, T[k].y, 0); nor.push(0, 0, -1); } } }
  lazos.forEach((l, j) => l.forEach((q, i) => {
    const r = l[(i + 1) % l.length], m = hypot(r.x - q.x, r.y - q.y) || 1, n = [(r.y - q.y) / m, (q.x - r.x) / m, 0]; cuadro(pos, nor, [[q.x, q.y, 0], [r.x, r.y, 0], [r.x, r.y, g - b], [q.x, q.y, g - b]], [n, n, n, n]);
    if (b) { const s = dentro[j][i], t = dentro[j][(i + 1) % l.length], k = [n[0] * 0.7, n[1] * 0.7, 0.71]; cuadro(pos, nor, [[q.x, q.y, g - b], [r.x, r.y, g - b], [t.x, t.y, g], [s.x, s.y, g]], [k, k, k, k]); }
  }));
  return geo(pos, nor);
}
// Lo mismo, pero tendido a lo largo del buque: contorno en [z, y], entre dos x.
const larga = (L, mat, cont, x0, x1, o = {}) => { const N = marco([x1, 0, 0], [0, 0, 1]); L.en(N).mas(mat, chapa(cont, x1 - x0, { detras: true, ...o }), o); return L; };
// Contorno de carcasa con aletas de refrigeración.
const aletas = (r, alto, n, [z, y]) => serie(n = fino() ? n : n >> 1, i => [[-0.5, 0], [-0.22, 0], [-0.13, alto], [0.13, alto], [0.22, 0]].slice(1).map(([a, h]) => { const t = (i + a) / n * 2 * PI; return [z + sin(t) * (r + h), y + cos(t) * (r + h)]; })).flat();
// Perfil [x, radio] girado solo en parte alrededor del eje X. Ángulo 0 arriba y 90 hacia quien mira. sentido -1: la cara de dentro.
function vuelta(perfil, a0 = 0, a1 = 360, n = 28, sentido = 1) {
  const pos = [], nor = [], m = lad(n), q = ([x, r], a) => [x, r * cos(a), r * sin(a)];
  for (let i = 1; i < perfil.length; i++) { const A = perfil[i - 1], B = perfil[i], l = hypot(B[0] - A[0], B[1] - A[1]); if (l < 1e-5) continue; const nx = (A[1] - B[1]) / l * sentido, nr = (B[0] - A[0]) / l * sentido;
    for (let k = 0; k < m; k++) { const [s, t] = [k, k + 1].map(j => (a0 + (a1 - a0) * j / m) * G), N = a => [nx, nr * cos(a), nr * sin(a)]; cuadro(pos, nor, [q(A, s), q(A, t), q(B, t), q(B, s)], [N(s), N(t), N(t), N(s)]); } }
  return geo(pos, nor);
}
// Tubería que dobla con codos de verdad, no con esquinas.
function tuberia(L, mat, pts, r, { seg = 8, codo = r * 3, pasos = r < 0.1 ? 2 : 3, ...o } = {}) {
  const P = pts.map(q => V(...q)), S = [P[0]], n = lad(min(seg, Math.round(4.6 + r * 30))), m = fino() ? pasos : 1;
  for (let i = 1; i < P.length - 1; i++) { const [A, B, D] = [P[i - 1], P[i], P[i + 1]], a = A.distanceTo(B), b = B.distanceTo(D), k = min(codo, a * 0.49, b * 0.49), e = B.clone().lerp(A, k / a), f = B.clone().lerp(D, k / b); for (let j = 0; j <= m; j++) { const t = j / m; S.push(e.clone().multiplyScalar((1 - t) ** 2).addScaledVector(B, 2 * t * (1 - t)).addScaledVector(f, t * t)); } }
  S.push(P.at(-1)); let u = null; const aros = S.map((c, i) => {
    const t = S[min(S.length - 1, i + 1)].clone().sub(S[max(0, i - 1)]).normalize(); u ??= abs(t.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); const w = u.clone().cross(t);
    return serie(n, k => { const a = k / n * 2 * PI; return c.clone().addScaledVector(u, cos(a) * r).addScaledVector(w, sin(a) * r).toArray(); });
  });
  L.mas(mat, piel(aros, { tapas: false }), { silueta: r < 0.06 ? null : undefined, relieve: 0, ...o }); return L;
}

// ── Herrajes ──
// Cabezas de tornillo: conos bajos de cuatro o cinco caras. A dos pasos de la máquina no se distinguen de un hexágono.
function tornillos(L, mat, puntos, eje = 'z', r = 0.03, n = r < 0.036 ? 4 : 5) {
  if (!fino() || !puntos.length) return; const d = V(...EJES[eje]), u = abs(d.y) < 0.9 ? V(0, 1, 0).cross(d) : V(1, 0, 0), w = d.clone().cross(u), pos = [], nor = [];
  for (const c of puntos) { const R = k => u.clone().multiplyScalar(cos(k / n * 2 * PI)).addScaledVector(w, sin(k / n * 2 * PI)), B = V(...c); for (let k = 0; k < n; k++) { for (const q of [R(k), R(k + 1)]) { pos.push(...B.clone().addScaledVector(q, r).toArray()); nor.push(...q.multiplyScalar(0.75).addScaledVector(d, 0.66).toArray()); } pos.push(...B.clone().addScaledVector(d, r * 0.85).toArray()); nor.push(...d.toArray()); } }
  L.mas(mat, geo(pos, nor), { silueta: null });
}
const corona = (r, n, [x, y, z], eje = 'z', fase = 0.3) => serie(n, i => { const a = i / n * 2 * PI + fase, c = cos(a) * r, s = sin(a) * r; return eje.endsWith('x') ? [x, y + c, z + s] : eje.endsWith('y') ? [x + c, y, z + s] : [x + c, y + s, z]; });
const borde = (w, h, nx, ny, [x, y, z]) => [...serie(nx + 1, i => [-0.5, 0.5].map(q => [x + (i / nx - 0.5) * w, y + q * h, z])).flat(), ...serie(max(0, ny - 1), i => [-0.5, 0.5].map(q => [x + q * w, y + ((i + 1) / ny - 0.5) * h, z])).flat()];
// Brida: dos aros apretados con sus tornillos.
function brida(L, mat, r, c, eje = 'y', { R = r * 1.55 + 0.02, g = 0.035, n = 6, seg = 12, dos = true } = {}) {
  L.d.torno(mat, [[r * 0.9, -g], [R, -g], [R, g], [r * 0.9, g]].slice(dos ? 0 : 1), c, eje, { seg, aristas: 'plano' }); const k = 'xyz'.indexOf(eje), lado = s => c.map((v, i) => i === k ? v + s * g : v);
  if (n) { tornillos(L, 'acero', corona((r + R) / 2 + 0.005, n, lado(1), eje), eje, min(0.035, R * 0.16)); if (dos && eje !== 'z') tornillos(L, 'acero', corona((r + R) / 2 + 0.005, n, lado(-1), eje), '-' + eje, min(0.035, R * 0.16)); }
}
const EN_EJE = { x: [0, PI / 2, 0], y: [PI / 2, 0, 0], z: [0, 0, 0] };
function volante(L, mat, c, eje, r) {
  L.d.mas(mat, new THREE.TorusGeometry(r, r * 0.13, 3, lad(10)), { pos: c, rot: EN_EJE[eje] }); const k = { x: [0, 1, 1], y: [1, 0, 1], z: [1, 1, 0] }[eje];
  for (const j of serie(3, i => i).filter(i => k[i])) L.d.caja(mat, serie(3, i => i === j ? r * 1.9 : r * 0.16), c);
}
// Válvula de compuerta: el tubo va por «tubo» y el volante sale por «vol».
function valvula(L, mat, c, tubo, vol, r, { rueda = 'rojo', seg = 10 } = {}) {
  const a = r * 1.75, w = r * 2, N = L.en(marco(c, EJES[tubo], EJES[vol])), D = N.d; D.torno(mat, [[r, -w], [a, -w], [a, -w * 0.78], [r * 1.35, 0], [a, w * 0.78], [a, w], [r, w]], [0, 0, 0], 'x', { seg, aristas: 'plano' });
  D.torno(mat, [[r * 1.1, r * 0.6], [r * 1.1, r * 1.7], [r * 1.5, r * 1.75], [r * 1.5, r * 2.1], [r * 0.4, r * 3.2]], [0, 0, 0], 'y', { seg: 7 }); D.cil('acero', r * 0.17, r * 1.7, [0, r * 3.6, 0], 'y', { seg: 6, abierto: true }); volante(N, rueda, [0, r * 4.1, 0], 'y', r * 1.7);
}
function reloj(L, [x, y, z], r = 0.07, giro = 0.6) {
  const D = L.d; D.cil('oscuro', r, 0.05, [x, y, z], 'z', { seg: 10, abierto: true }); D.mas('oscuro', new THREE.CircleGeometry(r, lad(10)), { pos: [x, y, z + 0.025] }); D.mas('blanco', new THREE.CircleGeometry(r * 0.8, lad(10)), { pos: [x, y, z + 0.032] });
  if (fino()) D.mas('negro', new THREE.PlaneGeometry(r * 0.16, r * 0.8), { pos: [x + sin(giro) * r * 0.25, y + cos(giro) * r * 0.25, z + 0.038], rot: [0, 0, -giro] });
}
const plano = (L, mat, [w, h], c, o) => L.d.mas(mat, new THREE.PlaneGeometry(w, h), { pos: c, ...o });
function letrero(L, [x, y, z], w = 0.3, h = 0.12, fondo = 'blanco') { if (!fino()) return; plano(L, fondo, [w, h], [x, y, z]); plano(L, 'negro', [w * 0.8, h * 0.2], [x, y + h * 0.2, z + 0.004]); plano(L, 'negro', [w * 0.55, h * 0.14], [x - w * 0.12, y - h * 0.18, z + 0.004]); }
// Viga en doble T a lo largo del buque, con sus cartelas.
function viga(L, mat, x0, x1, y0, y1, z, { ancho = 0.24, cartelas = 0, o } = {}) {
  const x = (x0 + x1) / 2, l = x1 - x0; L.caja(mat, [l, y1 - y0, 0.05], [x, (y0 + y1) / 2, z], { bisel: 0, ...o }); for (const y of [y0 + 0.02, y1 - 0.02]) L.d.caja(mat, [l, 0.04, ancho], [x, y, z], o);
  if (fino()) for (let i = 0; i < cartelas; i++) L.d.caja(mat, [0.03, y1 - y0 - 0.06, ancho * 0.42], [x0 + l * (i + 0.5) / cartelas, (y0 + y1) / 2, z + ancho * 0.22], o);
}
// Taco elástico: goma entre dos platillos.
function taco(L, x, z, h, r = 0.15) { L.d.torno('goma', [[r * 0.85, 0.03], [r * 1.02, h * 0.5], [r * 0.75, h]], [x, 0, z], 'y', { seg: 8 }); L.d.caja('gris', [r * 2.8, 0.03, r * 2], [x, 0.015, z]); tornillos(L, 'acero', [-1.15, 1.15].map(q => [x + q * r, 0.03, z]), 'y', 0.035); }
// Motor eléctrico pequeño, tumbado sobre X: carcasa con aletas, caja de bornes y tapa del ventilador.
function motorcito(L, mat, x0, x1, y, r, { z = 0, patas = 0, n = 16 } = {}) {
  larga(L, mat, aletas(r * 0.86, r * 0.14, n, [z, y]), x0 + 0.05, x1 - r * 0.7, { tapas: false, silueta: new THREE.BoxGeometry(0, 0, 0) }); L.cil('oscuro', r * 0.95, r * 0.72, [x1 - r * 0.36, y, z], 'x', { seg: 14, bisel: 0 }); L.d.cil('gris', r * 0.98, 0.07, [x0 + 0.035, y, z], 'x', { seg: 14 });
  L.d.caja('gris', [r * 0.9, r * 0.5, r * 0.6], [(x0 + x1) / 2 - r * 0.3, y + r * 1.05, z + r * 0.2]); if (patas) L.d.caja(mat, [(x1 - x0) * 0.5, y - r * 0.8 - patas, r * 1.7], [(x0 + x1) / 2 - r * 0.3, (y - r * 0.8 + patas) / 2, z]);
}
// Tramex: rejilla de paso enmarcada, a ras de suelo.
function tramex(L, x0, x1, z0, z1, y = 0.05) { const c = [(x0 + x1) / 2, y / 2, (z0 + z1) / 2]; L.d.caja('gris', [x1 - x0, y, z1 - z0], c); L.d.mas('lamasFinas', new THREE.PlaneGeometry(x1 - x0 - 0.08, z1 - z0 - 0.08), { pos: [c[0], y + 0.006, c[2]], rot: [-PI / 2, 0, 0] }); }

// ── Sombra ── Dentro del casco no hay oclusión de pantalla: se pinta en los vértices.
// El suelo se oscurece alrededor de lo que apoya en él. Es un marco del mismo color que el suelo, así que por fuera se funde con él.
function sombra(p, [x0, x1, z0, z1], y, { b = 0.6, mat = 'suelo', k = 0.12 } = {}) {
  if (!fino()) return; const tope = min(z1 + b, max(z1, Z_CORTE - 0.03)), X = [x0 - b, x0, x1, x1 + b], Z = [z0 - b, z0, z1, tope], luz = [[1, 0, 0, 1], [1, 0, 0, (tope - z1) / b]], pos = [], ao = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const e = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]; for (const q of abs(i - j) === 2 ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3]) { const [u, v] = e[q]; pos.push(X[u], y, Z[v]); ao.push(k + (1 - k) * max(luz[0][u], luz[1][v])); } }
  p.mas(mat, geo(pos), { silueta: null }); const c = p.partes.get('pintura').geos.at(-1).attributes.aColor.array; ao.forEach((a, i) => { c[i * 4 + 3] = Math.round(a * 255); });
}
// Con el casco abierto se mira siempre desde estribor: lo que da la espalda a cualquier punto de vista posible (hasta 50 grados a cada lado y 45 desde arriba) y la panza de lo que toca el suelo no se ven nunca, así que se quitan.
function podar(g, y0) {
  const q = g.attributes.position.array, n = g.attributes.normal.array, vale = []; for (let i = 0; i < q.length; i += 9) { const m = k => (n[i + k] + n[i + 3 + k] + n[i + 6 + k]) / 3, y = m(1); if (!(0.766 * abs(m(0)) + 0.643 * m(2) + max(0, y) < -0.02) && !(y < -0.95 && y0 !== null && q[i + 1] < y0 + 1.1)) vale.push(i / 3); }
  if (vale.length * 9 === q.length) return g; const s = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const t = a.itemSize * 3, v = new a.array.constructor(vale.length * t); vale.forEach((i, j) => v.set(a.array.subarray(i * a.itemSize, i * a.itemSize + t), j * t)); s.setAttribute(k, new THREE.BufferAttribute(v, a.itemSize, a.normalized)); } return s;
}
// Al acabar una pieza: poda, y menos luz en lo que está cerca del suelo y en lo que mira hacia abajo.
function acabar(p, y0 = null, alto = 1.3, piso = 0.42) {
  for (const [k, parte] of p.partes) { parte.geos = parte.geos.map(g => podar(g, y0)).filter(g => g.attributes.position.count); if (k.startsWith('pintura')) for (const g of parte.geos) { const c = g.attributes.aColor.array, q = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < c.length / 4; i++) { if (y0 !== null && n[i * 3 + 1] > 0.99 && q[i * 3 + 1] < y0 + 0.03) continue; const t = y0 === null ? 1 : max(0, min(1, (q[i * 3 + 1] - y0) / alto)); c[i * 4 + 3] *= (piso + (1 - piso) * t * (2 - t)) * (1 + 0.4 * min(0, n[i * 3 + 1])); } } }
  const g = p.fin(); g.traverse(o => { if (o.isMesh) o.material.shadowSide = THREE.FrontSide; }); return g;   // podada, la sombra la tienen que dar las caras de delante
}

// ── Grupos generadores ── Motor en V de doce cilindros y alternador, sobre una bancada común.
// Origen en el suelo, bajo el centro. «cerca»: es el que está en primera fila y lleva todo el detalle.
const PASO = 0.79, CILINDROS = serie(6, i => -0.62 + i * PASO);
function culata(L, cerca) { // sentada en la cara del bloque, con Y hacia fuera de ella
  L.caja('maquina2', [0.67, 0.3, 0.8], [0, 0.15, 0], { bisel: 0.035 }); L.caja('maquina', [0.56, 0.2, 0.6], [0, 0.39, 0], { bisel: 0.06 }); if (!fino() || !cerca) return;
  tornillos(L, 'acero', [[-0.2, 0.49, -0.2], [0.2, 0.49, -0.2], [-0.2, 0.49, 0.2], [0.2, 0.49, 0.2]], 'y', 0.035); L.d.cil('oscuro', 0.07, 0.07, [0, 0.51, 0], 'y', { seg: 8, bisel: 0 }); tornillos(L, 'acero', [-0.25, 0.25].flatMap(x => [0.08, 0.22].map(y => [x, y, 0.4])), 'z', 0.032);
}
function generador(p, M, { cerca = true, fila = 0 } = {}) {
  const L = local(p, M), D = L.d, todo = cerca && fino();
  // Bancada sobre tacos elásticos
  viga(L, 'gris', -4.1, 4.1, 0.24, 0.58, 0.98, { cartelas: cerca ? 9 : 0 }); viga(L, 'gris', -4.1, 4.1, 0.24, 0.58, -0.98); for (const x of [-4.06, 4.06]) L.d.caja('gris', [0.06, 0.3, 1.9], [x, 0.41, 0]); D.caja('oscuro', [8.1, 0.03, 1.94], [0, 0.55, 0]);
  for (const x of [-3.7, -1.9, 0, 1.9, 3.7]) { if (cerca) taco(L, x, 0.98, 0.24); else D.cil('goma', 0.14, 0.24, [x, 0.12, 0.98], 'y', { seg: 6 }); if (cerca) D.cil('goma', 0.14, 0.24, [x, 0.12, -0.98], 'y', { seg: 5, abierto: true }); }
  // Bloque: cárter, costados y las dos caras de la V
  larga(L, 'maquina', [[0.55, 0.56], [0.72, 0.92], [0.78, 0.98], [0.78, 1.86], [0.98, 2.12], [1.14, 2.36], [0.44, 2.86], [0.28, 2.7], [-0.28, 2.7], [-0.44, 2.86], [-1.14, 2.36], [-0.98, 2.12], [-0.78, 1.86], [-0.78, 0.98], [-0.72, 0.92], [-0.55, 0.56]], -1.08, 3.9);
  D.caja('maquina2', [4.98, 0.07, 0.1], [1.41, 1.88, 0.81]); D.caja('maquina2', [4.98, 0.08, 0.12], [1.41, 0.95, 0.78]);
  for (const [i, x] of CILINDROS.entries()) {
    // Tapas de registro del cárter, con sus tornillos y válvula de alivio
    D.mas('maquina2', chapa(redondo(0.6, 0.66, 0.12), 0.055, { bisel: cerca ? 0.02 : 0 }), { pos: [x, 1.42, 0.78] }); if (todo) { tornillos(L, 'acero', borde(0.5, 0.56, 2, 2, [x, 1.42, 0.835]), 'z', 0.026); if (i % 2) D.torno('gris', [[0.15, 0], [0.15, 0.05], [0.1, 0.09], [0, 0.09]], [x, 1.42, 0.83], 'z', { seg: 10 }); else D.caja('gris', [0.2, 0.05, 0.05], [x, 1.42, 0.86]); }
    if (i) D.caja('maquina', [0.07, 0.84, 0.07], [x - PASO / 2, 1.42, 0.8]);
    // Bomba de inyección y su tubo hasta la culata
    if (fino()) { D.cil('gris', 0.085, cerca ? 0.24 : 0.36, [x - 0.12, cerca ? 2.2 : 2.26, 1.12], 'y', { seg: 8, abierto: true }); if (cerca) D.torno('acero', [[0.085, 0], [0.05, 0.05], [0.04, 0.13]], [x - 0.12, 2.32, 1.12], 'y', { seg: 6 }); if (cerca) tuberia(D, 'acero', [[x - 0.12, 2.36, 1.16], [x - 0.12, 2.34, 1.38], [x + 0.12, 2.5, 1.46], [x + 0.12, 2.56, 1.2]], 0.022, { seg: 5, codo: 0.1 }); }
  }
  D.caja('maquina', [4.7, 0.1, 0.24], [1.36, 2.05, 1.04]); if (fino()) { tuberia(D, 'cobre', [[-0.95, 2.0, 1.2], [3.75, 2.0, 1.2], [3.98, 1.9, 1.1], [3.98, 0.72, 1.0]], 0.035, { seg: 6 }); if (cerca) tuberia(D, 'acero', [[-0.95, 0.68, 0.94], [3.4, 0.68, 0.94], [3.4, 0.8, 0.8]], 0.045, { seg: 6 }); }
  const banco = [[0, 0.814, 0.581], [0, 2.61, 0.79]], sobre = (x, s) => new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI).multiply(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(...banco[0]), V(0, -0.581, 0.814)).setPosition(s * x, 2.61, 0.79));
  for (const x of CILINDROS) { culata(L.en(sobre(x, 1)), cerca); const N = L.en(sobre(x, -1)); N.caja('maquina2', [0.67, 0.3, 0.8], [0, 0.15, 0], { bisel: 0 }); N.caja('maquina', [0.56, 0.2, 0.6], [0, 0.39, 0], { bisel: 0 }); }
  // Entre las dos filas: el colector de aire y, encima, los dos de escape con su forro
  D.cil('maquina2', 0.24, 4.7, [1.4, 2.95, 0], 'x', { seg: 10, bisel: 0 });
  for (const z of [0.27, -0.27]) { L.cil('oxido', 0.12, 4.9, [1.5, 3.44, z], 'x', { seg: 8, abierto: true });
    for (const x of CILINDROS) { D.torno('cabo', [[0.11, -0.3], [0.17, -0.27], [0.175, 0.24], [0.11, 0.27]].slice(z > 0 ? 0 : 1, z > 0 ? 4 : 3), [x, 3.44, z], 'x', { seg: z > 0 ? 11 : 7 }); if (z > 0) { if (cerca && fino()) for (const q of [-0.16]) D.cil('acero', 0.18, 0.035, [x + q, 3.44, z], 'x', { seg: 12, abierto: true }); tuberia(D, 'cabo', [[x, 2.98, 0.5], [x, 3.14, 0.42], [x, 3.4, 0.3]], 0.09, { seg: 6, pasos: 1 }); } } }
  // Volante de inercia en su campana y tapa de la distribución en el extremo libre
  D.torno('maquina', [[0.6, -0.36], [0.92, -0.36], [0.92, -0.3], [0.84, -0.26], [0.9, 0]], [-1.08, 1.55, 0], 'x', { seg: 20 }); tornillos(L, 'acero', corona(0.87, 18, [-1.44, 1.55, 0], '-x'), '-x', 0.03);
  L.d.mas('maquina2', chapa(redondo(1.5, 1.5, 0.3), 0.12, { bisel: 0.03 }), { pos: [3.9, 1.5, 0], rot: [0, PI / 2, 0] }); D.torno('acero', [[0.5, 0], [0.52, 0.16], [0.3, 0.18], [0.26, 0.24], [0, 0.24]], [4.02, 1.4, -0.1], 'x', { seg: 18 }); tornillos(L, 'acero', corona(0.4, 8, [4.2, 1.4, -0.1], 'x'), 'x', 0.035);
  // Bomba de refrigeración, movida por el motor
  D.torno('azul', [[0.1, 0], [0.24, 0.02], [0.28, 0.1], [0.26, 0.2], [0.12, 0.24], [0.1, 0.32]], [4.0, 1.75, 0.5], 'x', { seg: 14 }); tuberia(D, 'azul', [[4.1, 1.95, 0.6], [4.1, 2.3, 0.62], [3.7, 2.42, 0.9]], 0.075, { seg: 8 }); if (cerca) { tuberia(D, 'azul', [[4.3, 1.75, 0.5], [4.42, 1.75, 0.5], [4.42, 0.0, 0.5]], 0.09, { seg: 8, codo: 0.16 }); brida(L, 'azul', 0.09, [4.42, 0.85, 0.5], 'y'); }
  // Turbos, cada uno con su filtro de aire
  L.caja('maquina', [0.5, 0.42, 1.5], [4.0, 2.5, 0], { bisel: 0.05 });
  for (const z of [0.42, -0.42]) { const x = 3.98, y = 3.04; if (z < 0) { D.cil('oscuro', 0.33, 0.7, [x + 0.35, y, z], 'x', { seg: 10, bisel: 0 }); continue; }
    D.torno('oxido', [[0.12, -0.22], [0.26, -0.18], [0.3, -0.04], [0.24, 0.08], [0.13, 0.1]], [x, y, z], 'x', { seg: 14 }); D.torno('acero', [[0.13, 0.08], [0.13, 0.18], [0.3, 0.2], [0.33, 0.3], [0.28, 0.38], [0.16, 0.4]], [x, y, z], 'x', { seg: 14 });
    L.torno('lamasFinas', [[0.3, 0.43], [0.3, 0.72]], [x, y, z], 'x', { seg: 14 }); D.torno('oscuro', [[0.15, 0.4], [0.33, 0.4], [0.33, 0.46]], [x, y, z], 'x', { seg: 14 }); D.torno('oscuro', [[0.3, 0.7], [0.33, 0.71], [0.33, 0.77], [0, 0.8]], [x, y, z], 'x', { seg: 14 });
    tuberia(D, 'cabo', [[x - 0.03, y + 0.2, z], [x - 0.06, y + 0.5, z], [x - 0.08, y + 0.75, z * 0.25]], 0.13, { seg: 8, pasos: 2 }); }
  // Escape: manguito de fuelle, forro por tramos y paso de la cubierta
  const X = 3.9; D.torno('acero', [[0.2, 3.6], [0.28, 3.68], [0.28, 3.78], ...serie(cerca ? 7 : 5, i => [i % 2 ? 0.31 : 0.25, 3.84 + i * (cerca ? 0.074 : 0.11)]), [0.3, 4.36], [0.3, 4.44], [0.24, 4.46]], [X, 0, 0], 'y', { seg: 12, ao: 0.9 }); for (const [a, b] of [[4.46, 5.6], [5.62, 6.98]]) L.torno('cabo', [[0.24, a], [0.3, a + 0.03], [0.3, b - 0.03], [0.24, b]], [X, 0, 0], 'y', { seg: 14 }); for (const y of cerca ? [4.75, 5.3, 5.61, 5.95, 6.6] : [5.0, 5.61, 6.2]) D.cil('acero', 0.31, 0.05, [X, y, 0], 'y', { seg: 14, abierto: true });
  D.cil('gris', 0.46, 0.08, [X, 7.06, 0], 'y', { seg: 16 }); D.caja('gris', [0.06, 0.1, 0.9], [X + 0.32, 5.61, -0.3]);
  // Alternador: carcasa con sus aros, rejillas de aire, patas, tapa de popa y caja de bornes
  const A = L.en([-2.65, 1.55, 0]), a = A.d; A.torno('grisClaro', [[0.5, -1.22], [1.03, -1.22], [1.05, -1.2], [1.05, -1.06], [0.98, -1.04], [0.98, 1.0], [1.05, 1.02], [1.05, 1.18], [0.6, 1.22]], [0, 0, 0], 'x', { seg: cerca ? 26 : 18, relieve: 0 }); tornillos(A, 'acero', corona(0.97, 16, [-1.22, 0, 0], '-x'), '-x', 0.035);
  for (const x of [-0.55, 0.55]) { a.caja('grisClaro', [0.8, 0.86, 0.3], [x, -0.05, 0.86], { bisel: 0.03, relieve: 0 }); a.caja('lamasFinas', [0.64, 0.68, 0.02], [x, -0.05, 1.015], { ao: 0.85, bisel: 0 }); if (cerca) tornillos(A, 'acero', borde(0.73, 0.78, 2, 2, [x, -0.05, 1.01]), 'z', 0.022); }
  for (const z of [0.72, -0.72]) A.caja('grisClaro', [2.0, 0.42, 0.3], [0, -0.78, z], { bisel: 0, relieve: 0 }); for (const x of [-0.8, 0.8]) a.mas('gris', chapa(circulo(0.13, 12), 0.05, { detras: true, huecos: [circulo(0.06, 8)] }), { pos: [x, 1.04, 0.0] });
  a.torno('gris', [[0.3, -1.68], [0.62, -1.66], [0.68, -1.6], [0.68, -1.3], [0.8, -1.22]], [0, 0, 0], 'x', { seg: 20, relieve: 0 }); a.mas('lamasFinas', new THREE.CircleGeometry(0.34, lad(16)), { pos: [-1.69, 0, 0], rot: [0, -PI / 2, 0] });
  A.caja('amarillo', [0.9, 0.46, 0.56], [0.05, 1.26, 0], { bisel: 0.03 }); a.caja('gris', [0.96, 0.05, 0.62], [0.05, 1.51, 0]); if (fino()) { a.caja('oscuro', [0.94, 0.05, 0.6], [0.05, 1.03, 0]); tornillos(A, 'acero', borde(0.76, 0.32, 1, 1, [0.05, 1.27, 0.28]), 'z', 0.03); letrero(A, [0.05, 1.28, 0.285], 0.34, 0.16); for (const z of cerca ? [-0.16, 0, 0.16] : [0]) tuberia(a, 'goma', [[-0.38, 1.3, z], [-0.95, 1.3, z], [-1.62, 0.9, z], [-1.62, -0.96, z]], 0.045, { seg: 6, codo: 0.45 }); }
  // Cuadro local con relojes y filtros de aceite
  if (cerca) { const Q = L.en([-1.34, 2.22, 0.92]); Q.d.caja('gris', [0.6, 0.46, 0.18], [0, 0, 0], { bisel: 0.02 }); for (const [i, x] of [-0.18, 0, 0.18].entries()) reloj(Q, [x, 0.08, 0.1], 0.08, [0.6, -0.4, 1.1][i]); if (fino()) for (const [i, x] of [-0.18, -0.06, 0.06, 0.18].entries()) Q.d.caja(['verde', 'verde', 'amarillo', 'rojo'][i], [0.05, 0.05, 0.03], [x, -0.12, 0.1]); D.caja('gris', [0.1, 1.45, 0.08], [-1.26, 1.3, 0.94]);
    for (const x of [-1.0, -1.42]) { D.torno('maquina', [[0.09, 0.6], [0.12, 0.64], [0.12, 1.06], [0.13, 1.07], [0.13, 1.13], [0.05, 1.17], [0, 1.17]], [x, 0, 1.06], 'y', { seg: 10 }); } D.caja('gris', [0.7, 0.08, 0.16], [-1.21, 1.2, 1.06]); tramex(L, -1.6, 3.8, 1.16, 1.58); }
  const e = M.elements; sombra(p, [e[12] - 4.05, e[12] + 4.05, e[14] - 1.05, e[14] + 1.05], YP + 0.02);
}

// ── Turbina de gas ── Sin la tapa de su módulo y con una ventana abierta en la carcasa, como en un museo: se ve girar el compresor y la turbina.
function turbina(p) {
  const L = local(p, marco([0, YP, -1.6])), D = L.d, E = L.en([0, 2.1, 0]), e = E.d, VENTANA = [112, 352];
  viga(L, 'gris', -9.4, -0.7, 0.2, 0.58, 1.2, { cartelas: 10 }); viga(L, 'gris', -9.4, -0.7, 0.2, 0.58, -1.2); for (const x of [-9.36, -6.4, -3.4, -0.74]) D.caja('gris', [0.08, 0.36, 2.4], [x, 0.39, 0]); for (const x of [-8.8, -6.6, -4.6, -2.6, -1.0]) taco(L, x, 1.2, 0.2); D.caja('oscuro', [8.6, 0.03, 2.34], [-5.05, 0.5, 0]);
  // Pared del fondo y techo del módulo, con sus costillas
  L.caja('grisClaro', [8.6, 3.0, 0.06], [-5.05, 2.05, -1.42], { bisel: 0, ao: 0.8, relieve: 0 }); for (const x of serie(7, i => -9.2 + i * 1.4)) D.caja('gris', [0.1, 3.0, 0.1], [x, 2.05, -1.35]); for (const x of [-9.3, -0.78]) D.caja('gris', [0.1, 3.1, 0.1], [x, 2.1, 1.2]); for (const z of [-1.35, 1.2]) D.caja('gris', [8.62, 0.12, 0.1], [-5.04, 3.62, z]);
  // Toma de aire: cámara, conducto que baja del exterior y boca de campana
  L.tronco('grisClaro', [-0.6, 1.8, -1.5, 1.5, 0.3], [-0.5, 1.7, -1.4, 1.4, 3.8], { relieve: 0 }); D.caja('gris', [2.5, 0.3, 3.1], [0.6, 0.16, 0]); L.tronco('grisClaro', [-0.2, 1.4, -1.1, 0.9, 3.8], [-0.2, 1.4, -1.1, 0.9, 7.18], { relieve: 0 }); for (const y of [3.84, 4.9, 6.0, 7.12]) D.caja('gris', [1.76, 0.09, 2.16], [0.6, y, -0.1]);
  for (const y of [1.2, 2.2, 3.2]) D.caja('gris', [2.3 - y * 0.04, 0.07, 0.07], [0.6, y, 1.51 - y * 0.03]); D.mas('gris', chapa(redondo(0.8, 1.2, 0.12), 0.05, { bisel: 0.02 }), { pos: [0.6, 1.72, 1.45], rot: [-0.03, 0, 0] }); tornillos(L, 'acero', borde(0.68, 1.08, 3, 4, [0.6, 1.72, 1.5]), 'z', 0.03); letrero(L, [0.6, 2.7, 1.45], 0.7, 0.3); 
  e.torno('blanco', [[0.9, -1.4], [0.93, -1.2], [1.02, -1.0], [1.2, -0.82], [1.36, -0.74], [1.4, -0.66], [1.4, -0.52]], [0, 0, 0], 'x', { seg: 30 });
  // Carcasas: por fuera, por dentro y el canto cortado, en rojo como el resto de la sección
  const casco = (mat, lista, [a0, a1] = VENTANA, seg = 20) => {
    E.mas(mat, vuelta(lista.map(([x, r]) => [x, r]), a0, a1, seg)); if (a1 - a0 > 359) return; e.mas('oscuro', vuelta(lista.map(([x, , r]) => [x, r]), a0, a1, seg, -1), { ao: 0.5 });
    for (const [a, s] of [[a0, -1], [a1, 1]]) { const c = cos(a * G), n = sin(a * G), pos = [], nor = [], N = [0, -n * s, c * s], q = (x, r) => [x, r * c, r * n]; for (let i = 1; i < lista.length; i++) if (lista[i][0] - lista[i - 1][0] > 1e-4) cuadro(pos, nor, [q(lista[i - 1][0], lista[i - 1][1]), q(lista[i][0], lista[i][1]), q(lista[i][0], lista[i][2]), q(lista[i - 1][0], lista[i - 1][2])], [N, N, N, N]); e.mas('minio', geo(pos, nor)); }
  };
  casco('grisClaro', [[-3.72, 1.0, 0.86], [-3.6, 1.0, 0.86], [-3.6, 0.86, 0.78], [-2.62, 0.9, 0.82], [-2.62, 0.99, 0.82], [-2.5, 0.99, 0.82], [-2.5, 0.92, 0.84], [-1.5, 0.95, 0.88], [-1.5, 1.05, 0.88], [-1.38, 1.05, 0.88]]);
  casco('grisClaro', [[-6.12, 1.2, 1.06], [-6.0, 1.2, 1.06], [-6.0, 1.08, 1.02], [-4.86, 0.92, 0.84], [-4.86, 1.02, 0.84], [-4.72, 1.02, 0.84]]);
  casco('naranja', [[-4.72, 1.02], [-4.6, 1.02], [-4.58, 1.13], [-3.86, 1.13], [-3.84, 1.0], [-3.72, 1.0]], [0, 360], 32); for (const [x, r, s] of [[-1.38, 1.0, 'x'], [-3.72, 0.95, '-x'], [-6.0, 1.15, 'x']]) tornillos(E, 'acero', serie(18, i => (118 + i * 13) * G).map(a => [x, cos(a) * r, sin(a) * r]), s, 0.032); tornillos(E, 'acero', serie(17, i => (118 + i * 14) * G).map(a => [-2.5, cos(a) * 0.96, sin(a) * 0.96]), 'x', 0.028);
  // Eje, discos y álabes que asoman por la ventana
  e.mas('acero', vuelta([[-3.72, 0.68], [-3.4, 0.66], [-1.6, 0.46], [-1.42, 0.3], [-1.2, 0.1]], -40, 150, 14)); e.mas('acero', vuelta([[-6.2, 0.42], [-5.9, 0.5], [-4.7, 0.6]], -40, 150, 14)); e.mas('blanco', vuelta([[-1.42, 0.3], [-1.1, 0.2], [-0.9, 0]], 0, 360, 14));
  const alabes = (mat, x, r0, r1, n, c, t, a0 = -16, a1 = 126) => { const pos = [], nor = [], m = fino() ? n : n >> 1; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, g = a / G > 180 ? a / G - 360 : a / G; if (g < a0 || g > a1) continue; const P = [[-c, -t, r0], [c, t, r0], [c * 0.85, t, r1], [-c * 0.85, -t, r1]].map(([dx, d, r]) => [x + dx, cos(a) * r - sin(a) * d, sin(a) * r + cos(a) * d]), N = [0.3, cos(a) * 0.8 + sin(a) * 0.4, sin(a) * 0.8 - cos(a) * 0.4], M = [-0.3, cos(a) * 0.8 - sin(a) * 0.4, sin(a) * 0.8 + cos(a) * 0.4]; cuadro(pos, nor, P, [N, N, N, N]); cuadro(pos, nor, P, [M, M, M, M]); } e.mas(mat, geo(pos, nor)); };
  for (let i = 0; i < 9; i++) { const x = -1.62 - i * 0.215, r = 0.47 + i * 0.022; alabes('grisClaro', x, r, 0.86 - i * 0.008, 40, 0.05, 0.018); e.mas('oscuro', vuelta([[x - 0.12, r + 0.02], [x - 0.09, r + 0.02]], -40, 150, 14), { ao: 0.6 }); }
  for (let i = 0; i < 4; i++) alabes('cobre', -4.95 - i * 0.29, 0.58 - i * 0.03, 0.85 + i * 0.045, 40, 0.075, 0.03);
  // Cámara de combustión: quemadores, anillo de combustible y bujías
  for (let i = 0; i < 12; i++) { const a = i * PI / 6 + 0.26, N = E.en(marco([-4.2, cos(a) * 1.12, sin(a) * 1.12], [1, 0, 0], [0, cos(a), sin(a)])); N.d.torno('acero', [[0.1, 0], [0.1, 0.05], [0.055, 0.06], [0.055, 0.17]], [0, 0, 0], 'y', { seg: 8 }); if (fino()) { tornillos(N, 'cobre', [[0, 0.17, 0]], 'y', 0.045); tuberia(N.d, 'cobre', [[0, 0.14, 0], [0.2, 0.17, 0], [0.32, 0.1, 0]], 0.022, { seg: 5, pasos: 1 }); } }
  if (fino()) { e.mas('cobre', new THREE.TorusGeometry(1.24, 0.034, 4, 30), { pos: [-3.86, 0, 0], rot: [0, PI / 2, 0] }); tuberia(D, 'cobre', [[-3.86, 0.86, 0], [-3.86, 0.75, 0.5], [-3.0, 0.72, 0.95], [-0.9, 0.72, 0.95]], 0.035, { seg: 6, codo: 0.2 }); }
  // Caja de accesorios colgada del compresor, con sus bombas y tubos
  L.caja('gris', [1.5, 0.36, 0.7], [-2.5, 0.86, 0.35], { bisel: 0.05 }); if (fino()) { for (const [x, r] of [[-3.05, 0.13], [-2.6, 0.16], [-2.1, 0.12]]) D.torno('oscuro', [[r, 0], [r, 0.14], [r * 0.7, 0.18], [r * 0.7, 0.26], [0, 0.27]], [x, 0.88, 0.7], 'z', { seg: 10 }); tuberia(D, 'acero', [[-3.05, 0.98, 0.78], [-3.05, 1.3, 1.0], [-3.75, 1.45, 1.05], [-5.4, 1.35, 1.1], [-5.6, 1.3, 1.0]], 0.03, { seg: 5, codo: 0.15 }); tuberia(D, 'acero', [[-2.1, 0.98, 0.78], [-2.1, 1.2, 0.9], [-1.45, 1.25, 0.95]], 0.028, { seg: 5 }); }
  for (const x of [-3.0, -5.7]) for (const z of [1, -1]) D.tubo('gris', [[x - 0.35, 0.58, z * 1.1], [x, 1.45, z * 0.72], [x + 0.35, 0.58, z * 1.1]], 0.05, { seg: 6 });
  // Voluta de escape, fuelle y chimenea forrada
  E.mas('grisClaro', vuelta([[-7.75, 0.5], [-7.75, 1.26], [-7.69, 1.32], [-6.18, 1.32], [-6.12, 1.26], [-6.12, 1.1]], 90, 270, 18), { relieve: 0 }); L.tronco('grisClaro', [-7.75, -6.12, -1.32, 1.32, 2.1], [-7.75, -6.12, -1, 1, 3.24], { relieve: 0, bisel: 0.05 }); for (const x of [-7.69, -6.94, -6.18]) { e.mas('gris', vuelta([[x - 0.04, 1.31], [x - 0.04, 1.38], [x + 0.04, 1.38], [x + 0.04, 1.31]], 90, 270, 18)); D.tronco('gris', [x - 0.04, x + 0.04, -1.38, 1.38, 2.1], [x - 0.04, x + 0.04, -1.06, 1.06, 3.24], { bisel: 0 }); }
  const tiro = (y, h, m, w = 1.04) => D.caja(m, [w * 2, h, w * 2], [-6.9, y, 0], { bisel: 0 }); tiro(3.26, 0.08, 'gris', 1.1); for (let i = 0; i < 4; i++) tiro(3.36 + i * 0.12, 0.06, 'acero', i % 2 ? 0.95 : 1.02); tiro(3.84, 0.08, 'gris', 1.1); L.tronco('grisClaro', [-7.9, -5.9, -1, 1, 3.86], [-7.9, -5.9, -1, 1, Y2 - 0.1 - YP], { relieve: 0 }); for (const y of [4.7, 5.55, 6.4]) tiro(y, 0.07, 'gris'); tiro(7.12, 0.12, 'gris', 1.14); for (const y of [4.27, 5.12, 5.97, 6.78]) tornillos(L, 'acero', serie(4, i => [-7.6 + i * 0.47, y, 1.0]), 'z', 0.03);
  // Eje de potencia hasta el acoplamiento
  E.cil('acero', 0.2, 1.3, [-8.35, 0, 0], 'x', { seg: 14 }); acoplamiento(E, -9.0); D.torno('gris', [[0.24, -7.98], [0.5, -7.94], [0.62, -7.75]], [0, 2.1, 0], 'x', { seg: 18 });
  sombra(p, [-9.4, 1.8, -3.0, -0.35], YP + 0.02);
}
// Dos platos atornillados que unen dos ejes. Va sobre el eje X.
function acoplamiento(L, x, r = 0.4) { const D = L.d; D.torno('acero', [[r * 0.5, -0.24], [r * 0.62, -0.22], [r * 0.64, -0.12], [r, -0.1], [r, -0.015], [r * 0.95, -0.01], [r * 0.95, 0.01], [r, 0.015], [r, 0.1], [r * 0.64, 0.12], [r * 0.62, 0.22], [r * 0.5, 0.24]], [x, 0, 0], 'x', { seg: 18 }); for (const s of ['x', '-x']) tornillos(L, 'oscuro', corona(r * 0.82, 10, [x + (s === 'x' ? 0.1 : -0.1), 0, 0], s), s, 0.045, 6); }
// Chumacera: el cojinete partido que sostiene un eje. h: altura del eje sobre el suelo.
function chumacera(L, x, h, r = 0.34) { const D = L.d; L.caja('maquina', [0.66, h - 0.2, 0.9], [x, (h - 0.2) / 2, 0], { bisel: 0.04 }); D.caja('maquina', [0.8, 0.1, 1.3], [x, 0.05, 0]); L.torno('maquina', [[r * 0.75, -0.3], [r, -0.28], [r * 1.12, -0.14], [r * 1.12, 0.14], [r, 0.28], [r * 0.75, 0.3]], [x, h, 0], 'x', { seg: 16 }); D.caja('maquina2', [0.5, 0.16, 1.02], [x, h, 0], { bisel: 0.02 }); tornillos(L, 'acero', [-0.15, 0.15].map(q => [x + q, h + 0.08, 0.44]), 'y', 0.05); D.cil('bronce', 0.05, 0.14, [x, h + r * 1.2, 0], 'y', { seg: 8 }); tornillos(L, 'acero', [-0.32, 0.32].map(q => [x + q, 0.1, 0.55]), 'y', 0.04); }

// ── Motores eléctricos ── Carcasa azul con aletas, tapas grises, ventilador a proa y caja de bornes encima.
function motorElectrico(p, zc, cables) {
  const L = local(p, marco([-15.6, YP, zc])), D = L.d, E = L.en([0, YP * -1 - 2.05, 0]), e = E.d;
  // El de estribor queda por delante del corte: su bancada va recogida, para no tapar el doble fondo.
  if (zc < 0) { for (const z of [0.98, -0.98]) viga(L, 'gris', -2.2, 2.2, 0.06, 0.5, z, { cartelas: z > 0 ? 6 : 0 }); for (const x of [-2.16, 0, 2.16]) D.caja('gris', [0.08, 0.4, 1.9], [x, 0.28, 0]); D.caja('oscuro', [4.3, 0.03, 1.9], [0, 0.46, 0]); }
  larga(E, 'azul', aletas(1.2, 0.1, 44, [0, 0]), -1.32, 1.32, { tapas: false, silueta: new THREE.CylinderGeometry(1.3, 1.3, 2.64, 16).rotateX(PI / 2), ao: 0.92 });
  // Tapas con sus nervios, cojinetes y tornillos
  for (const s of [1, -1]) { const T = s > 0 ? E : E.en(new THREE.Matrix4().makeRotationY(PI)), t = T.d; T.torno('grisClaro', [[1.24, 1.26], [1.34, 1.28], [1.34, 1.42], [1.26, 1.45], [1.12, 1.62], [0.62, 1.72], [0.5, 1.74], [0.5, 1.9], [0.3, 1.92]], [0, 0, 0], 'x', { seg: 30, relieve: 0 }); tornillos(T, 'acero', corona(1.27, 20, [1.44, 0, 0], 'x'), 'x', 0.04); if (fino() && s < 0) for (let i = 0; i < 8; i++) T.en(new THREE.Matrix4().makeRotationX(i * PI / 4)).d.caja('grisClaro', [0.1, 0.5, 0.06], [1.68, 0.84, 0], { rot: [0, 0, 0.197], relieve: 0 }); tornillos(T, 'acero', corona(0.41, 8, [1.9, 0, 0], 'x'), 'x', 0.035); }
  e.torno('oscuro', [[1.14, 1.6], [1.16, 1.62], [1.16, 2.1], [1.08, 2.2], [0.86, 2.22]], [0, 0, 0], 'x', { seg: 28 }); e.mas('lamasFinas', new THREE.CircleGeometry(0.88, lad(24)), { pos: [2.2, 0, 0], rot: [0, PI / 2, 0] });
  for (const z of [0.92, -0.92]) { E.caja('azul', [2.3, 0.62, 0.42], [0, -1.02, z], { bisel: 0.04, ao: 0.8 }); if (z > 0) tornillos(E, 'acero', [-0.95, -0.35, 0.35, 0.95].map(x => [x, -1.6, 1.08]), 'y', 0.055); } D.caja('azul', [2.6, 0.06, 2.5], [0, 0.53, 0], { ao: 0.7 });
  // Caja de bornes, con la placa y los cables
  E.caja('amarillo', [1.3, 0.5, 0.86], [0, 1.6, 0], { bisel: 0.04 }); e.caja('gris', [1.38, 0.06, 0.94], [0, 1.88, 0]); e.caja('azul', [1.0, 0.16, 0.7], [0, 1.3, 0]); tornillos(E, 'acero', borde(1.14, 0.36, 3, 1, [0, 1.6, 0.44]), 'z', 0.03); letrero(E, [0, 1.62, 0.44], 0.5, 0.2); letrero(E, [0.95, 0.35, 1.32], 0.4, 0.24, 'acero');
  if (fino()) for (const z of [-0.22, 0, 0.22]) tuberia(e, 'goma', cables ? [[0.6, 1.6, z], [1.1, 1.6, z], [1.1, 4.95, z]] : [[0.6, 1.6, z], [1.75, 1.6, z], [1.75, 0.9, z - 0.7], [1.75, -1.6, z - 1.2]], 0.055, { seg: 6, codo: cables ? 0.35 : 0.6, pasos: cables ? 2 : 4 }); if (cables) { for (let i = 0; i < 6; i++) e.caja('gris', [0.04, 0.05, 0.7], [1.17, 2.2 + i * 0.5, 0]); for (const z of [0.36, -0.36]) e.caja('gris', [0.05, 3.2, 0.05], [1.18, 3.4, z]); }
  for (const x of [-0.75, 0.75]) e.mas('gris', new THREE.TorusGeometry(0.11, 0.03, 4, 10), { pos: [x, 1.36, 0], rot: [0, PI / 2, 0] });
  // Acoplamiento con la línea de ejes, que sale del motor cayendo un poco hacia popa
  acoplamiento(E.en(marco([0, 0.06, 0], [1, 0.0464, 0], [-0.0464, 1, 0])), -2.55, 0.48); if (zc < 0) sombra(p, [-17.85, -13.4, zc - 1.2, zc + 1.2], YP + 0.02);
}

// ── Reductora ── La tapa de delante está cortada y se ven los engranajes: dos piñones mueven la rueda grande.
// Rueda de doble hélice: corona dentada, plato rebajado con agujeros y cubo. m: ancho de la dentadura; fase: ángulo de un diente.
function engranaje(L, radio, dientes, z, [x, y], ancho, fase) {
  const m = radio * 2 / dientes, ri = radio * 0.8, r0 = radio - m * 1.15, r1 = radio + m * 0.95, t = 2 * PI / dientes, q = (r, a, h) => [cos(a) * r, sin(a) * r, h];
  const corona = (za, zb, frente) => { const pos = [], nor = [], N = [0, 0, 1], F = P => cuadro(pos, nor, P, [N, N, N, N]); for (let i = 0; i < dientes; i++) { const a = fase + i * t, f = [[r0, a - 0.27 * t], [r1, a - 0.12 * t], [r1, a + 0.12 * t], [r0, a + 0.27 * t], [r0, a + 0.73 * t]];
    if (frente) { F([q(ri, a - 0.27 * t, zb), q(r0, a - 0.27 * t, zb), q(r0, a + 0.27 * t, zb), q(ri, a + 0.27 * t, zb)]); F([q(ri, a + 0.27 * t, zb), q(r0, a + 0.27 * t, zb), q(r0, a + 0.73 * t, zb), q(ri, a + 0.73 * t, zb)]); F(f.slice(0, 4).map(([r, b]) => q(r, b, zb))); }
    for (let k = 0; k < 4; k++) { const [r, b] = f[k], [s, c] = f[k + 1], u = [sin(c) * s - sin(b) * r, cos(b) * r - cos(c) * s, 0], l = hypot(...u); cuadro(pos, nor, [q(r, b, za), q(s, c, za), q(s, c, zb), q(r, b, zb)], serie(4, () => u.map(v => v / l))); } } return geo(pos, nor); };
  const c = { pos: [x, y, z], ao: 0.92 }; L.d.mas('bronce', corona(0, ancho, true), c); if (fino()) L.d.mas('bronce', corona(-ancho * 1.25, -ancho * 0.25, false), { ...c, ao: 0.6 }); L.torno('bronce', [[ri, 0], [ri, ancho]].reverse(), [x, y, z], 'z', { seg: 30, silueta: new THREE.CylinderGeometry(r1, r1, ancho, 32), ao: 0.7 });
  L.d.mas('bronce', chapa(circulo(ri, 32), 0.02, { huecos: radio > 1 ? serie(6, i => circulo(radio * 0.17, 14, [cos(i * PI / 3 + 0.3) * radio * 0.52, sin(i * PI / 3 + 0.3) * radio * 0.52])) : [] }), { pos: [x, y, z + ancho * 0.45], ao: 0.72 });
  L.d.torno('acero', [[radio * 0.27, ancho * 0.4], [radio * 0.27, ancho * 1.1], [radio * 0.23, ancho * 1.2], [radio * 0.13, ancho * 1.2], [radio * 0.13, ancho * 1.5], [0, ancho * 1.5]], [x, y, z], 'z', { seg: 18 }); if (radio > 1) tornillos(L, 'oscuro', corona(radio * 0.2, 8, [x, y, z + ancho * 1.2]), 'z', 0.045, 6);
}

function reductora(p) {
  const L = local(p, marco([-21.9, YP, 0])), D = L.d, LADO = [[-1.86, 0.3], [1.86, 0.3], [1.66, 3.5], [1.4, 3.82], [-1.4, 3.82], [-1.66, 3.5]], BOCA = [[-1.66, 0.4], [1.66, 0.4], [1.49, 3.44], [1.3, 3.68], [-1.3, 3.68], [-1.49, 3.44]];
  L.mas('maquina', chapa(LADO, 5.28, { huecos: [BOCA], detras: true }), { pos: [0, 0, -5], ao: 0.95 }); L.d.mas('oscuro', chapa(BOCA, 0.02), { pos: [0, 0, -0.87], ao: 0.7 }); D.mas('minio', chapa(LADO.map(([x, y]) => [x * 1.004, y + (y - 2) * 0.004]), 0.03, { huecos: [BOCA] }), { pos: [0, 0, 0.28] });
  for (const x of [-1.98, 1.98]) D.caja('gris', [0.34, 0.24, 5.1], [x * 0.97, 0.18, -2.4]); D.caja('gris', [4.2, 0.12, 5.2], [0, 0.24, -2.4]);
  // Junta partida a media altura, con sus tornillos, y tapas de cojinete en los dos costados
  for (const s of [1, -1]) { L.d.caja('maquina2', [0.2, 0.16, 5.24], [s * 1.8, 2.1, -2.38]); tornillos(L, 'acero', serie(9, i => [s * 1.83, 2.18, -4.8 + i * 0.6]), 'y', 0.045); for (const [y, z, r] of [[2.1, -1.6, 0.46], [2.15, -3.6, 0.62]]) { const N = L.en(marco([s * 1.74, y, z], [s, 0, 0])); N.d.torno('maquina2', [[r * 1.25, 0], [r * 1.25, 0.12], [r, 0.14], [r * 0.95, 0.34], [r * 0.6, 0.38]], [0, 0, 0], 'x', { seg: 18 }); tornillos(N, 'acero', corona(r * 1.12, 10, [0.12, 0, 0], 'x'), 'x', 0.04); } }
  // Techo: registros, respiradero, cáncamos y filtro de aceite con sus tubos
  for (const z of [-1.0, -2.5, -4.0]) { D.mas('maquina2', chapa(redondo(1.5, 0.95, 0.12), 0.06, { bisel: 0.02 }), { pos: [0, 3.82, z], rot: [-PI / 2, 0, 0] }); tornillos(L, 'acero', borde(1.36, 0.8, 4, 2, [0, 0, 0]).map(([x, y]) => [x, 3.88, z + y]), 'y', 0.035); }
  D.torno('gris', [[0.08, 0], [0.08, 0.18], [0.15, 0.2], [0.15, 0.32], [0.06, 0.38], [0, 0.38]], [0.45, 3.86, -1.0], 'y', { seg: 12 }); for (const x of [-1.15, 1.15]) for (const z of [-0.1, -4.6]) D.mas('gris', new THREE.TorusGeometry(0.11, 0.035, 5, 10), { pos: [x, 3.9, z] });
  engranaje(L, 1.25, 36, -0.06, [0, 1.8], 0.24, 54 * G); engranaje(L, 0.4514, 13, -0.06, [cos(54 * G) * 1.7014, 1.8 + sin(54 * G) * 1.7014], 0.24, (234 + 180 / 13) * G); 
  engranaje(L, 0.4514, 13, -0.06, [cos(126 * G) * 1.7014, 1.8 + sin(126 * G) * 1.7014], 0.24, (306 + 180 / 13) * G);
  // Aceite: tubos de engrase que riegan los dientes, y grupo de filtros en el costado
  if (fino()) { tuberia(D, 'cobre', [[-0.12, 3.68, 0.16], [-0.12, 3.35, 0.16], [0.28, 3.2, 0.16]], 0.03, { seg: 6 }); tuberia(D, 'cobre', [[0.0, 3.68, 0.2], [0.0, 3.4, 0.2], [-0.3, 3.2, 0.2]], 0.03, { seg: 6 }); }
  for (const z of [-0.25, -0.62]) { D.torno('maquina2', [[0.13, 0.5], [0.15, 0.54], [0.15, 1.12], [0.17, 1.13], [0.17, 1.2], [0.06, 1.26], [0, 1.26]], [2.12, 0, z], 'y', { seg: 12 }); tornillos(L, 'acero', corona(0.14, 6, [2.12, 1.2, z], 'y'), 'y', 0.025); } D.caja('gris', [0.3, 0.1, 0.8], [2.1, 0.48, -0.43]); tuberia(D, 'cobre', [[2.12, 1.24, -0.43], [2.12, 1.55, -0.43], [2.12, 3.3, -0.43], [1.5, 3.95, -0.43], [0.9, 3.95, -0.43], [0.9, 3.8, -0.43]], 0.05, { seg: 8, codo: 0.2 });
  // Línea de la turbina: eje largo, acoplamientos, chumaceras y prensa del mamparo
  const E = L.en([0, 2.1, -1.6]); E.cil('acero', 0.2, 11.0, [7.4, 0, 0], 'x', { seg: 16 }); acoplamiento(E, 2.5); const S = L.en([0, 0, -1.6]); chumacera(S, 4.2, 2.1); chumacera(S, 8.9, 2.1); E.d.torno('gris', [[0.22, -0.3], [0.36, -0.28], [0.36, -0.14], [0.56, -0.12], [0.56, 0.12], [0.36, 0.14], [0.36, 0.28], [0.22, 0.3]], [10.9, 0, 0], 'x', { seg: 18 }); for (const s of ['x', '-x']) tornillos(E, 'acero', corona(0.47, 10, [10.9 + (s === 'x' ? 0.12 : -0.12), 0, 0], s), s, 0.035);
  sombra(p, [-23.8, -20.0, -5.0, 0.3], YP + 0.02); for (const x of [4.2, 8.9]) sombra(p, [x - 22.25, x - 21.55, -2.1, -1.1], YP + 0.021, { b: 0.35 });
}

// ── Cuadros eléctricos ── Seis armarios sobre una plataforma volada, con su bandeja de cables. Origen: frente del primer armario, al nivel de la plataforma.
function cuadroElectrico(p, x0) {
  const L = local(p, marco([x0, -1.16, -6.6])), D = L.d; L.caja('suelo', [5.9, 0.08, 1.75], [2.15, -0.04, -0.38], { bisel: 0 }); D.caja('gris', [5.9, 0.16, 0.06], [2.15, -0.1, 0.5]); for (const x of [-0.7, 2.15, 5.0]) D.poliedro('gris', [[x - 0.04, -0.08, 0.45], [x + 0.04, -0.08, 0.45], [x + 0.04, -0.08, -1.4], [x - 0.04, -0.08, -1.4], [x - 0.04, -0.2, 0.45], [x + 0.04, -0.2, 0.45], [x + 0.04, -1.1, -1.4], [x - 0.04, -1.1, -1.4]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]], { bisel: 0 });
  for (let i = 0; i < 6; i++) {
    const A = L.en([i * 0.86, 0, 0]), a = A.d, acopla = i === 0; a.caja('negro', [0.82, 0.12, 0.7], [0, 0.06, -0.42]); A.caja('grisClaro', [0.84, 2.0, 0.8], [0, 1.12, -0.4], { bisel: 0.02, relieve: 0 });
    a.mas('grisClaro', chapa(redondo(0.76, 1.16, 0.03, 1), 0.03, { bisel: 0.012 }), { pos: [0, 0.76, 0.006], relieve: 0 }); a.mas('grisClaro', chapa(redondo(0.76, 0.64, 0.03, 1), 0.03, { bisel: 0.012 }), { pos: [0, 1.72, 0.006], relieve: 0 }); plano(A, 'negro', [0.8, 1.92], [0, 1.1, 0.004]);
    for (const [k, x] of [-0.19, 0.19].entries()) reloj(A, [x, 1.86, 0.05], 0.11, [0.5, -0.5, 0.9, 0.2][(i + k) % 4]);
    a.caja(acopla ? 'luzVerde' : 'verde', [0.07, 0.07, 0.04], [-0.24, 1.58, 0.045]); a.caja('rojo', [0.07, 0.07, 0.04], [-0.08, 1.58, 0.045]); a.caja('amarillo', [0.07, 0.07, 0.04], [0.08, 1.58, 0.045]); if (fino()) { a.cil('negro', 0.045, 0.05, [0.24, 1.58, 0.05], 'z', { seg: 8 }); letrero(A, [0, 1.98 + 0.03, 0.04], 0.26, 0.06); }
    // Interruptor de caja abierta, tirador, bisagras y rejillas
    a.caja('oscuro', [0.42, 0.42, 0.05], [-0.06, 0.98, 0.045]); a.caja(i % 2 ? 'gris' : 'rojo', [0.07, 0.2, 0.07], [-0.06, 1.0, 0.09]); a.caja('acero', [0.05, 0.22, 0.06], [0.3, 0.86, 0.06]); a.caja('lamasFinas', [0.56, 0.24, 0.02], [0, 0.42, 0.04], { bisel: 0 }); if (fino()) { for (const y of [0.35, 1.2, 1.55, 1.9]) a.cil('acero', 0.02, 0.1, [-0.4, y, 0.02], 'y', { seg: 6 }); letrero(A, [0.0, 1.27, 0.042], 0.36, 0.07, 'amarillo'); }
  }
  // Barras por arriba, bandeja que sube a la cubierta y otra que recorre el local
  D.caja('gris', [5.1, 0.2, 0.5], [2.15, 2.22, -0.45]); for (const [z, y] of [[-0.75, 3.62]]) { for (const q of [0, 0.5]) D.caja('gris', [11.2, 0.09, 0.03], [5.0, y, z + q]); if (fino()) for (let i = 0; i < 12; i++) D.caja('gris', [0.05, 0.03, 0.5], [-0.4 + i * 0.98, y - 0.03, z + 0.25]); }
  for (const x of [4.05, 4.55]) D.caja('gris', [0.04, 1.4, 0.08], [x, 2.95, -0.6]); if (fino()) { for (let i = 0; i < 5; i++) D.caja('gris', [0.5, 0.04, 0.04], [4.3, 2.4 + i * 0.27, -0.6]); for (const [i, m] of ['goma', 'cobre', 'goma', 'goma', 'cobre'].entries()) tuberia(D, m, [[4.12 + i * 0.09, 2.3, -0.55], [4.12 + i * 0.09, 3.68, -0.7 + i * 0.09], [10.5 - i * 0.1, 3.68, -0.7 + i * 0.09]], 0.035, { seg: 5, codo: 0.2 }); for (const x of [0.4, 3.2, 6.6, 9.6]) D.caja('gris', [0.04, 0.5, 0.04], [x, 3.88, -0.5]); }
  // Barandilla de la plataforma y sombra de los armarios
  if (fino()) { for (const x of [-0.75, 1.2, 3.1, 5.05]) D.cil('amarillo', 0.022, 0.95, [x, 0.47, 0.46], 'y', { seg: 5, abierto: true }); for (const y of [0.95, 0.5]) D.cil('amarillo', 0.022, 5.8, [2.15, y, 0.46], 'x', { seg: 5, abierto: true }); }
  sombra(p, [x0 - 0.4, x0 + 4.7, -7.4, -6.6], -1.155, { b: 0.4 });
}

// ── Bombas ── Aspiración por popa, voluta, acoplamiento con su defensa y motor con aletas. sube: altura a la que acaba la impulsión.
function bomba(p, mat, [x, y, z], { cerca = true, sube = 1.95, tubo = 0.12 } = {}) {
  const L = local(p, marco([x, y, z])), D = L.d; D.caja('gris', [1.9, 0.12, 0.78], [0, 0.1, 0]); D.caja('oscuro', [1.8, 0.05, 0.6], [0, 0.03, 0]); if (cerca) tornillos(L, 'acero', [-0.85, 0, 0.85].map(q => [q, 0.16, 0.33]), 'y', 0.035);
  L.torno(mat, [[0.15, -0.34], [0.15, -0.24], [0.26, -0.18], [0.38, -0.12], [0.42, 0], [0.38, 0.11], [0.26, 0.15], [0.2, 0.18], [0.17, 0.32]], [-0.5, 0.62, 0], 'x', { seg: cerca ? 14 : 9, ao: 0.92 }); D.caja('gris', [0.34, 0.42, 0.4], [-0.44, 0.3, 0]); if (cerca) D.caja('gris', [0.24, 0.42, 0.34], [-0.06, 0.32, 0]); D.torno('gris', [[0.18, -0.22], [0.18, -0.16], [0.12, -0.12], [0.13, 0.1], [0.08, 0.12]], [0, 0.62, 0], 'x', { seg: 10 });
  brida(L, mat, 0.13, [-0.86, 0.62, 0], 'x', { n: cerca ? 6 : 0 }); tuberia(D, mat, [[-0.88, 0.62, 0], [-1.14, 0.62, 0], [-1.14, 0, 0]], 0.13, { seg: 9, codo: 0.22, ao: 0.85 });
  D.cil('amarillo', 0.15, 0.2, [0.2, 0.62, 0], 'x', { seg: 10, bisel: 0 }); motorcito(L, 'gris', 0.3, 1.05, 0.62, 0.31, { patas: 0.16, n: cerca ? 14 : 8 });
  // Impulsión: sale tangente de la voluta, hace cuello y lleva brida, válvula y manómetro
  tuberia(L, mat, [[-0.55, 0.7, 0.3], [-0.55, 1.12, 0.28], [-0.55, 1.34, 0], [-0.55, sube, 0]], tubo, { seg: 10, codo: 0.2, silueta: undefined, ao: 0.95 }); if (cerca) { valvula(L, mat, [-0.55, 1.62, 0], 'y', 'z', tubo * 0.95); reloj(L, [-0.32, 1.32, 0.1], 0.08); D.tubo('acero', [[-0.55, 1.28, 0.08], [-0.32, 1.28, 0.08]], 0.018, { seg: 5 }); } else brida(L, mat, tubo, [-0.55, 1.5, 0], 'y', { n: 0 });
  sombra(p, [x - 0.95, x + 1.05, z - 0.36, min(0.42, z + 0.36)], y + 0.018, { b: 0.35 });
}
// Puesto contraincendios: bajante, boca con su volante y armario abierto con la manguera plegada y su lanza, sujeto a un puntal.
function puesto(p, x) {
  if (x < 31 || x > 45) local(p).d.caja('interior', [0.14, 2.8, 0.14], [x + 0.72, Y2 + 1.4, -0.72], { ao: 0.9 });
  const L = local(p, marco([x, 4.25, -0.4])), D = L.d; tuberia(L, 'rojo', [[0, 1.3, 0], [0, 0.18, 0]], 0.065, { seg: 8 }); D.torno('rojo', [[0, -0.16], [0.09, -0.12], [0.11, 0], [0.07, 0.2]], [0, 0, 0], 'y', { seg: 10 }); D.cil('acero', 0.025, 0.2, [0, 0, 0.18], 'z', { seg: 6 }); volante(L, 'incendios', [0, 0, 0.28], 'z', 0.13);
  D.cil('bronce', 0.05, 0.3, [0.2, -0.03, 0.03], 'x', { seg: 7, abierto: true }); const A = L.en([0.72, -0.12, -0.2]), a = A.d;
  A.mas('rojo', chapa(redondo(0.78, 0.86, 0.06, 1), 0.28, { huecos: [redondo(0.68, 0.76, 0.03, 1)] }), { ao: 0.95, silueta: new THREE.BoxGeometry(0.78, 0.86, 0.28) }); plano(A, 'incendios', [0.72, 0.8], [0, 0, 0.02], { ao: 0.45 });
  for (let i = 0; i < 6; i++) a.caja('cabo', [0.078, 0.56 - (i % 2) * 0.05, 0.06], [-0.24 + i * 0.09, 0.02, 0.1 + (i % 2) * 0.06]); a.caja('gris', [0.6, 0.04, 0.2], [0, 0.32, 0.12]); if (fino()) { a.torno('bronce', [[0.03, -0.2], [0.028, 0.02], [0.045, 0.08], [0.03, 0.2]], [0.29, 0.0, 0.2], 'y', { seg: 7 }); letrero(A, [0, 0.55, 0.05], 0.36, 0.14, 'rojo'); }
}

// ── Combustible ── Tanques estructurales: el líquido ámbar entre varengas, con refuerzos delante y registros atornillados.
function combustible(co) {
  const L = local(co), D = L.d, z = Z_CORTE - 0.1;
  const tanque = (a, b, y0, y1, alto = 0) => { const n = max(2, Math.round((b - a) / 3)), h = y1 - y0;
    for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n, xm = (x0 + x1) / 2, w = max(0.5, mediaManga(xm, y0 + 0.35) - 0.3), lleno = alto ? 0.86 : 0.9;
      co.caja('gasoil', [x1 - x0 - 0.1, h * lleno, w + z], [xm, y0 + h * lleno / 2, (z - w) / 2], { bisel: 0 }); if (y0 > YP) D.caja('gris', [x1 - x0, 0.05, w + z], [xm, y0 - 0.025, (z - w) / 2], { bisel: 0 }); L.d.caja('gris', [0.07, h, w + z], [x0, (y0 + y1) / 2, (z - w) / 2], { bisel: 0, ao: 0.8 }); if (i === n - 1) D.caja('gris', [0.07, h, w + z], [x1, (y0 + y1) / 2, (z - w) / 2], { bisel: 0, ao: 0.8 });
      if (!fino()) continue; for (let k = 1; k < 3; k++) D.caja('gris', [0.035, h, 0.05], [x0 + (x1 - x0) * k / 3, (y0 + y1) / 2, z + 0.015]);
      if (alto) { for (const f of [0.33, 0.66]) D.caja('gris', [x1 - x0, 0.05, 0.06], [xm, y0 + h * f, z + 0.02]); if (i % 2 === 0) { D.mas('gris', chapa(circulo(1, 18).map(([u, v]) => [u * 0.27, v * 0.38]), 0.05, { bisel: 0.015 }), { pos: [xm, y0 + h * 0.5, z + 0.03] }); tornillos(L, 'acero', serie(14, q => [xm + cos(q * PI / 7) * 0.22, y0 + h * 0.5 + sin(q * PI / 7) * 0.33, z + 0.08]), 'z', 0.026); }
        else { D.cil('blanco', 0.03, h * 0.8, [xm, y0 + h * 0.45, z + 0.06], 'y', { seg: 6 }); for (const f of [0.05, 0.85]) D.caja('acero', [0.09, 0.07, 0.09], [xm, y0 + h * f, z + 0.05]); } } } };
  tanque(-38.8, 30.8, -5.05, -4.35); tanque(45.2, 57.8, -3.6, -0.1, 1); tanque(-52.8, -39.2, -3.9, -2.75);
  // Registros en el plan de máquinas y tubería de trasiego, con sus válvulas
  if (fino()) for (const x of [4.2, -13.8, 18.0, -38.0]) { D.mas('gris', chapa(circulo(1, 14).map(([u, v]) => [u * 0.42, v * 0.27]), 0.035, { bisel: 0.01 }), { pos: [x, YP + 0.01, -2.6], rot: [-PI / 2, 0, 0] }); tornillos(L, 'acero', serie(10, q => [x + cos(q * PI / 5) * 0.35, YP + 0.045, -2.6 + sin(q * PI / 5) * 0.21]), 'y', 0.03); }
  tuberia(D, 'cobre', [[45.4, 0.02, 0.2], [57.6, 0.02, 0.2]], 0.06, { seg: 8 }); for (const x of [47, 50.2, 53.4, 56.4]) { D.torno('gris', [[0.09, 0], [0.09, 0.03], [0.05, 0.05], [0.05, 0.12]], [x, -0.1, 0.2], 'y', { seg: 8 }); }
}

// ── Enfriadora ── Evaporador y condensador tumbados, compresor encima y armario de mando.
function enfriadora(p, x, zc, cerca) {
  const L = local(p, marco([x, YP, zc])), D = L.d; for (const z of [0.86, -0.86]) viga(L, 'gris', -2.6, 2.6, 0.06, 0.4, z, { cartelas: cerca && z > 0 ? 7 : 0, ancho: 0.18 }); for (const q of [-2.5, 0, 2.5]) D.caja('gris', [0.1, 0.24, 1.7], [q, 0.22, 0]);
  for (const [mat, z, r] of [['azul', 0.42, 0.56], ['grisClaro', -0.7, 0.58]]) { const T = L.en([0, 1.1, z]), t = T.d, seg = cerca && z > 0 ? 18 : 11; T.cil(mat, r, 3.6, [0, 0, 0], 'x', { seg, relieve: 0 }); for (const s of [1, -1]) { t.torno(mat === 'azul' ? 'azul' : 'gris', cerca && z > 0 ? [[r, 0], [r * 1.14, 0.01], [r * 1.14, 0.07], [r * 1.11, 0.085], [r * 1.14, 0.1], [r * 1.14, 0.16], [r * 0.98, 0.18], [r * 0.92, 0.36], [r * 0.6, 0.46], [0, 0.48]] : [[r, 0], [r * 1.14, 0.01], [r * 1.14, 0.16], [r * 0.95, 0.2], [r * 0.8, 0.42], [0, 0.48]], [s * 1.78, 0, 0], s > 0 ? 'x' : 'y', { seg, relieve: 0, ...(s < 0 ? { rot: [0, 0, PI / 2] } : {}) }); if (cerca && z > 0) tornillos(T, 'acero', corona(r * 1.06, 14, [s * 1.94, 0, 0], s > 0 ? 'x' : '-x'), s > 0 ? 'x' : '-x', 0.035); }
    for (const q of [-1.2, 1.2]) { D.caja('gris', [0.16, 0.5, 1.0], [q, 0.6, z]); if (cerca) t.cil('gris', r + 0.015, 0.09, [q, 0, 0], 'x', { seg, abierto: true }); } }
  if (cerca) { letrero(L, [0.3, 1.2, 0.99], 0.4, 0.2); for (const q of [-0.6, 0.6]) L.d.cil('acero', 0.575, 0.03, [q, 1.1, 0.42], 'x', { seg: 22, abierto: true }); }
  // Compresor con su motor, y tubos de refrigerante forrados
  const K = L.en([0, 2.25, -0.05]); K.torno('maquina', [[0.3, -1.75], [0.46, -1.7], [0.5, -1.3], [0.5, -0.75], [0.42, -0.68], [0.4, -0.1], [0.5, -0.06], [0.5, 0.06], [0.36, 0.1]], [0, 0, 0], 'x', { seg: 18 }); if (cerca) { tornillos(K, 'acero', corona(0.45, 12, [0.06, 0, 0], 'x'), 'x', 0.035); for (const q of [-1.5, -1.1]) K.d.mas('maquina2', chapa(circulo(0.16, 12), 0.07), { pos: [q, 0.05, 0.47] }); }
  motorcito(K, 'gris', 0.12, 1.5, 0, 0.42, { n: cerca ? 20 : 12 }); L.caja('gris', [3.2, 0.12, 0.8], [-0.1, 1.76, -0.05], { bisel: 0 }); tuberia(D, 'negro', [[-1.3, 1.6, 0.42], [-1.3, 1.95, 0.5], [-1.3, 2.25, 0.42]], 0.13, { seg: 9 }); tuberia(D, 'cobre', [[-0.6, 2.4, -0.2], [-0.6, 2.95, -0.3], [-0.2, 2.95, -0.75], [-0.2, 1.6, -0.75]], 0.08, { seg: 8 });
  L.caja('grisClaro', [0.74, 1.3, 0.3], [2.15, 2.35, 0.1], { bisel: 0.03, relieve: 0 }); D.caja('gris', [0.08, 1.3, 0.2], [2.15, 1.0, 0.1]); if (cerca) { D.caja('oscuro', [0.5, 0.3, 0.03], [2.15, 2.75, 0.26]); for (const q of [-0.17, 0.17]) reloj(L, [2.15 + q, 2.38, 0.27], 0.1, q * 3); for (const [i, m] of ['verde', 'amarillo', 'rojo'].entries()) D.caja(m, [0.06, 0.06, 0.03], [2.0 + i * 0.15, 2.16, 0.27]); D.caja('lamasFinas', [0.5, 0.2, 0.02], [2.15, 1.88, 0.26], { bisel: 0 }); } else D.caja('oscuro', [0.5, 0.6, 0.03], [2.15, 2.5, 0.26]);
  // Agua fría: ida y vuelta, con sus bridas y una válvula
  tuberia(L, 'azul', [[2.2, 1.1, 0.42], [2.75, 1.1, 0.42], [2.75, 4.1, 0.42]], 0.13, { seg: 10, silueta: undefined }); if (cerca) { valvula(L, 'azul', [2.75, 2.1, 0.42], 'y', 'z', 0.11, { rueda: 'negro' }); tuberia(D, 'azul', [[-2.2, 1.1, 0.42], [-2.62, 1.1, 0.42], [-2.62, 4.1, 0.42]], 0.11, { seg: 8 }); brida(L, 'azul', 0.11, [-2.62, 2.2, 0.42], 'y'); brida(L, 'azul', 0.13, [2.75, 3.3, 0.42], 'y'); }
  if (cerca) sombra(p, [x - 2.6, x + 2.6, zc - 3.2, zc + 1], YP + 0.02);
}

// ── Potabilizadora ── Membranas en su bastidor, bomba de alta presión y dos depósitos.
function potabilizadora(p) {
  const L = local(p, marco([20.6, YP, 0])), D = L.d; for (const z of [-0.82, -1.78]) viga(L, 'gris', -2.15, 2.15, 0.04, 0.34, z, { ancho: 0.16, cartelas: z > -1 ? 6 : 0 }); for (const x of [-1.45, 0, 1.45]) { for (const z of [-0.76, -1.84]) D.caja('gris', [0.08, 2.95, 0.08], [x, 1.7, z]); for (let i = 0; i < 6; i++) D.caja('gris', [0.06, 0.05, 1.1], [x, 0.6 + i * 0.52, -1.3]); }
  for (let i = 0; i < 5; i++) for (const q of [0, 1]) { const T = L.en([0, 0.85 + i * 0.52, -1.0 - q * 0.6]), t = T.d; T.cil('blanco', 0.185, 3.7, [0, 0, 0], 'x', { seg: q ? 6 : 12, bisel: 0, abierto: !!q }); if (q) continue; for (const s of [1, -1]) { t.torno('azul', [[0.185, -0.1], [0.215, -0.08], [0.215, 0.05], [0.06, 0.09], [0.06, 0.17]], [s * 1.84, 0, 0], 'x', { seg: 12, ...(s < 0 ? { rot: [0, 0, PI / 2] } : {}) }); } if (fino()) { for (const x of [-1.45, 0, 1.45]) t.cil('acero', 0.195, 0.05, [x, 0, 0], 'x', { seg: 10, abierto: true }); letrero(T, [0.72, 0, 0.19], 0.4, 0.11, 'azul'); } }
  // Colectores en los dos extremos, bomba y cuadro de mando
  for (const [x, m] of [[-2.12, 'azul'], [2.12, 'acero']]) { tuberia(D, m, [[x, 0.3, -1.0], [x, 4.3, -1.0]], 0.07, { seg: 9 }); brida(L, m, 0.07, [x, 3.35, -1.0], 'y', { n: 0, seg: 9 }); if (fino()) for (let i = 0; i < 5; i++) D.cil(m, 0.045, 0.16, [x * 0.965, 0.85 + i * 0.52, -1.0], 'x', { seg: 7, abierto: true }); } valvula(L, 'azul', [-2.12, 0.55, -1.0], 'y', 'z', 0.07, { rueda: 'negro' });
  motorcito(L.en([-0.6, 0, -1.3]), 'azul', 0.2, 1.3, 0.62, 0.22, { n: 14 }); D.torno('acero', [[0.1, -0.2], [0.17, -0.18], [0.17, 0.2], [0.1, 0.22]], [-0.65, 0.62, -1.3], 'x', { seg: 12 });
  for (const x of [0, 2.1]) { const T = L.en([x, 0, -3.95]), t = T.d; T.torno('azul', [[0.5, 0.4], [0.8, 0.56], [0.85, 0.72], [0.85, 2.95], [0.8, 3.1], [0.5, 3.27], [0, 3.33]], [0, 0, 0], 'y', { seg: 24, relieve: 0 }); for (const a of [0.5, 2.6, 4.2, 5.8]) t.cil('gris', 0.06, 0.7, [cos(a) * 0.66, 0.35, sin(a) * 0.66], 'y', { seg: 6 }); for (const y of [1.2, 2.5]) t.cil('acero', 0.865, 0.05, [0, y, 0], 'y', { seg: 24, abierto: true }); t.torno('gris', [[0.24, 0], [0.24, 0.06], [0.2, 0.08], [0, 0.08]], [0, 1.85, 0.83], 'z', { seg: 14 }); tornillos(T, 'acero', corona(0.2, 8, [0, 1.85, 0.91]), 'z', 0.03); tuberia(t, 'azul', [[0, 3.3, 0], [0, 3.6, 0], [x ? -1.05 : 1.05, 3.6, 0]], 0.07, { seg: 8 }); }
  sombra(p, [18.5, 22.8, -1.85, -0.75], YP + 0.02); sombra(p, [19.9, 23.4, -4.5, -3.4], YP + 0.021);
}

// ── Niebla ── Tubería de acero con pulverizadores: cabeza de latón y campana.
function niebla(p) {
  const L = local(p), D = L.d;
  for (const [a, b, y] of [[-38, -26, 2.85], [-24, -12, 2.85], [-10, 2, 2.85], [4, 16, 2.85], [18, 30, -0.05]]) for (const z of [-2.6, -5.6]) { const cerca = z > -3; D.cil('acero', 0.045, b - a, [(a + b) / 2, y, z], 'x', { seg: 6 });
    for (let x = a + 1; x < b; x += 2.4) { if (cerca) D.cil('rojo', 0.065, 0.12, [x, y, z], 'x', { seg: 6, abierto: true }); D.cil('rojo', 0.045, 0.22, [x, y - 0.13, z], 'y', { seg: 5, abierto: true }); if (cerca) L.torno('bronce', [[0, -0.45], [0.09, -0.38], [0.06, -0.22]], [x, y, z], 'y', { seg: 6, silueta: null }); L.torno('acero', cerca ? [[0.2, -0.3], [0.2, -0.27], [0.06, -0.21]] : [[0.2, -0.3], [0.06, -0.21]], [x, y, z], 'y', { seg: cerca ? 9 : 6, silueta: null }); }
    if (fino() && cerca) for (let x = a + 2.2; x < b; x += 4.8) D.caja('gris', [0.05, 0.2, 0.1], [x, y + 0.1, z]); }
}

// ── CO2 ── Veinte botellas en batería: hombro gris, válvula de latón, latiguillo y colector.
function co2(c2) {
  const L = local(c2, marco([-9.52, Y2, 0])), D = L.d;
  for (let i = 0; i < 5; i++) for (let q = 0; q < 4; q++) { const x = -0.88 + i * 0.44, z = -3.9 + q * 0.95, cerca = q === 3, seg = cerca ? 14 : 7; L.torno('rojo', [[0.185, 0.08], [0.185, 1.3]], [x, 0, z], 'y', { seg, ao: 0.9 }); D.torno('gris', cerca ? [[0.186, 1.3], [0.18, 1.42], [0.13, 1.56], [0.06, 1.63]] : [[0.186, 1.3], [0.16, 1.5], [0.06, 1.63]], [x, 0, z], 'y', { seg }); D.torno('bronce', [[0.05, 1.62], [0.05, 1.8], [0, 1.81]], [x, 0, z], 'y', { seg: 6 });
    if (cerca) { D.caja('bronce', [0.12, 0.07, 0.07], [x, 1.72, z + 0.05]); if (fino()) { tuberia(D, 'goma', [[x + 0.05, 1.74, z + 0.05], [x + 0.18, 1.82, z + 0.08], [x + 0.15, 2.02, z + 0.03]], 0.022, { seg: 5, pasos: 2 }); plano(L, 'blanco', [0.16, 0.22], [x, 0.95, z + 0.19]); } } }
  for (const y of [0.45, 1.15]) for (const q of [0, 1, 2, 3]) if (q === 3 || fino()) D.caja('gris', [2.3, 0.07, 0.04], [0, y, -3.9 + q * 0.95 + 0.21]); for (const x of [-1.12, 1.12]) D.caja('gris', [0.06, 2.1, 0.06], [x, 1.05, -0.84]); D.caja('gris', [2.3, 0.07, 3.4], [0, 0.04, -2.45]);
  for (let q = 0; q < 4; q++) D.cil('rojo', 0.045, 2.1, [-0.03, 2.05, -3.9 + q * 0.95], 'x', { seg: 7 }); tuberia(D, 'rojo', [[-1.08, 2.05, -3.9], [-1.08, 2.05, -1.05], [-1.08, 1 - Y2, -1.05]], 0.065, { seg: 9 }); brida(L, 'rojo', 0.065, [-1.08, 1.45, -1.05], 'y'); valvula(L, 'rojo', [-1.08, 0.8, -1.05], 'y', 'z', 0.065); D.torno('rojo', [[0.2, -0.16], [0.2, -0.12], [0.07, 0]], [-1.08, 1 - Y2, -1.05], 'y', { seg: 12 });
  // Paredes del cuarto y su puerta
  c2.caja('interior', [0.1, 2.8, 5.2], [-8.1, Y2 + 1.4, -2.1]); c2.caja('interior', [2.8, 2.8, 0.1], [-9.5, Y2 + 1.4, -4.7]); const N = local(c2, marco([-8.05, Y2 + 1.1, -1.4], [0, 0, -1])); N.mas('rojo', chapa(redondo(0.9, 2.0, 0.14), 0.07, { bisel: 0.02 })); N.d.caja('gris', [0.08, 0.3, 0.1], [0.32, 0, 0.1]); N.d.caja('blanco', [0.5, 0.36, 0.02], [0, 0.45, 0.08]); letrero(N, [0, 0.45, 0.1], 0.44, 0.3);
}

// ── Aguas residuales ── Dos depósitos de tratamiento, soplante y tuberías pardas.
function residuales(p) {
  const L = local(p, marco([-50.2, Y4, 0])), D = L.d;
  for (const [x, c] of [[-1, 'maquina'], [1, 'maquina2']]) { const T = L.en([x, 0, -1.8]), t = T.d; T.torno(c, [[0.3, 0.28], [0.6, 0.32], [0.8, 0.44], [0.85, 0.6], [0.85, 2.8], [0.8, 2.98], [0.5, 3.17], [0, 3.23]], [0, 0, 0], 'y', { seg: 26, relieve: 0 }); for (const a of [0.6, 2.5, 4.0, 5.6]) t.caja('gris', [0.12, 0.5, 0.12], [cos(a) * 0.68, 0.25, sin(a) * 0.68]);
    for (const y of [0.75, 1.75, 2.7]) t.cil(c, 0.875, 0.06, [0, y, 0], 'y', { seg: 26, abierto: true }); t.torno('gris', [[0.3, 0], [0.3, 0.08], [0.25, 0.1], [0, 0.1]], [0, 2.2, 0.8], 'z', { seg: 16 }); tornillos(T, 'acero', corona(0.25, 10, [0, 2.2, 0.9]), 'z', 0.032); t.caja('acero', [0.3, 0.05, 0.05], [0, 2.2, 0.93]);
    t.cil('blanco', 0.03, 1.5, [0.42, 1.5, 0.8], 'y', { seg: 6 }); for (const y of [0.8, 2.2]) t.caja('bronce', [0.09, 0.08, 0.14], [0.42, y, 0.77]); if (fino()) reloj(T, [-0.4, 1.35, 0.8], 0.1); letrero(T, [-0.05, 1.05, 0.875], 0.36, 0.2); valvula(L, 'madera', [x, 0.3, -0.66], 'z', 'y', 0.08); tuberia(t, 'madera', [[0, 0.5, 0.7], [0, 0.3, 0.9], [0, 0.3, 1.5]], 0.08, { seg: 8 }); }
  tuberia(L, 'madera', [[-1, 3.2, -1.8], [-1, 5.2, -1.8], [1, 5.2, -1.8], [1, 3.2, -1.8]], 0.1, { seg: 10, silueta: undefined }); for (const x of [-1, 1]) brida(L, 'madera', 0.1, [x, 3.55, -1.8], 'y'); brida(L, 'madera', 0.1, [0, 5.2, -1.8], 'x'); tuberia(D, 'madera', [[-1.6, 0.3, -0.3], [2.0, 0.3, -0.3]], 0.08, { seg: 8 }); tuberia(D, 'acero', [[-0.8, 1.5, -4.0], [-0.8, 2.4, -3.8], [0, 2.4, -2.6], [0, 1.0, -1.6]], 0.05, { seg: 6 });
  L.caja('verde', [1.4, 1.1, 1.3], [-0.8, 0.75, -4.8], { bisel: 0.04 }); D.caja('gris', [1.6, 0.18, 1.5], [-0.8, 0.09, -4.8]); motorcito(L.en([-0.8, 0, -4.7]), 'verde', -0.6, 0.6, 1.52, 0.26, { n: 14 }); D.caja('lamasFinas', [0.9, 0.6, 0.02], [-0.8, 0.8, -4.14], { bisel: 0 });
  for (const x of [-1, 1]) sombra(p, [x - 50.75, x - 49.65, -2.35, -1.25], Y4 + 0.02);
}

// ── Taller ── Torno, banco con su tornillo, tablero de herramientas y centro de mecanizado.
function taller(ta) {
  const T = local(ta, marco([-45.6, Y4, -1.4])), t = T.d; for (const x of [-1.05, 0.95]) T.caja('verde', [x < 0 ? 0.8 : 0.6, 0.72, 0.7], [x, 0.38, 0], { bisel: 0.04 }); t.caja('oscuro', [1.3, 0.1, 0.76], [0.02, 0.5, 0]); T.caja('verde', [2.8, 0.2, 0.56], [0, 0.84, 0], { bisel: 0.03 }); for (const z of [0.18, -0.18]) t.caja('acero', [2.1, 0.05, 0.1], [0.32, 0.965, z]);
  T.caja('verde', [0.62, 0.62, 0.64], [-1.08, 1.24, 0], { bisel: 0.05 }); t.torno('acero', [[0.12, -0.78], [0.25, -0.76], [0.26, -0.7], [0.26, -0.6], [0.2, -0.57], [0.07, -0.57]], [0, 1.3, 0], 'x', { seg: 16 }); if (fino()) { for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; t.caja('oscuro', [0.12, 0.13, 0.07], [-0.52, 1.3 + cos(a) * 0.13, sin(a) * 0.13], { rot: [a, 0, 0] }); } for (const x of [-1.24, -1.06, -0.92]) { t.cil('acero', 0.045, 0.05, [x, 1.42, 0.33], 'z', { seg: 8 }); t.tubo('negro', [[x, 1.42, 0.36], [x + 0.06, 1.28, 0.4]], 0.02, { seg: 5 }); } plano(T, 'blanco', [0.4, 0.14], [-1.08, 1.12, 0.326]); }
  t.cil('acero', 0.07, 1.25, [0.1, 1.3, 0], 'x', { seg: 10 }); t.caja('verde', [0.3, 0.3, 0.3], [0.92, 1.13, 0]); t.torno('gris', [[0.12, -0.28], [0.13, 0.2], [0.05, 0.24]], [0.95, 1.3, 0], 'x', { seg: 10 }); volante(T, 'acero', [1.24, 1.3, 0], 'x', 0.11); t.caja('gris', [0.5, 0.08, 0.7], [0.2, 1.02, 0]); t.caja('gris', [0.2, 0.2, 0.24], [0.2, 1.14, 0.16]); t.caja('verde', [0.46, 0.34, 0.08], [0.2, 0.84, 0.34]); if (fino()) { volante(T, 'acero', [0.1, 0.84, 0.42], 'z', 0.1); for (const [y, r] of [[0.72, 0.018], [0.64, 0.022]]) t.cil('acero', r, 1.8, [0.3, y, 0.33], 'x', { seg: 5 }); t.caja('gris', [2.5, 0.75, 0.03], [0.1, 1.42, -0.42]); t.tubo('negro', [[0.6, 1.0, -0.38], [0.6, 1.95, -0.38], [0.35, 2.05, -0.1]], 0.02, { seg: 5 }); t.torno('gris', [[0.11, -0.12], [0.05, 0.02], [0, 0.03]], [0.33, 2.05, -0.06], 'y', { seg: 8 }); }
  // Banco
  const B = local(ta, marco([-41.6, Y4, -1.6])), b = B.d; B.caja('madera', [3.4, 0.09, 0.95], [0, 0.95, 0], { bisel: 0.02 }); for (const x of [-1.35, 1.35]) { b.caja('gris', [0.7, 0.86, 0.8], [x * 0.96, 0.46, 0]); for (let i = 0; i < 3; i++) { b.mas('grisClaro', chapa(redondo(0.6, 0.23, 0.02, 1), 0.02, { bisel: 0.008 }), { pos: [x * 0.96, 0.2 + i * 0.27, 0.4] }); b.caja('acero', [0.2, 0.03, 0.04], [x * 0.96, 0.26 + i * 0.27, 0.43]); } } b.caja('gris', [1.9, 0.04, 0.7], [0, 0.3, 0]); if (fino()) for (const [x, w, m] of [[-0.5, 0.4, 'rojo'], [0.1, 0.5, 'verde'], [0.6, 0.3, 'amarillo']]) b.caja(m, [w, 0.24, 0.4], [x, 0.44, 0.05]);
  B.caja('azul', [0.34, 0.12, 0.26], [0.8, 1.06, 0.24], { bisel: 0.03 }); b.caja('azul', [0.12, 0.2, 0.24], [0.71, 1.2, 0.24]); b.caja('azul', [0.1, 0.2, 0.24], [0.93, 1.2, 0.24]); for (const x of [0.78, 0.87]) b.caja('acero', [0.02, 0.1, 0.24], [x, 1.26, 0.24]); b.cil('acero', 0.035, 0.36, [1.1, 1.17, 0.24], 'x', { seg: 7 }); b.tubo('acero', [[1.24, 1.04, 0.24], [1.24, 1.32, 0.24]], 0.02, { seg: 5 });
  b.caja('gris', [0.2, 0.2, 0.16], [-0.95, 1.1, 0.1]); for (const x of [-1.14, -0.76]) b.cil('cabo', 0.12, 0.05, [x, 1.16, 0.1], 'x', { seg: 12 }); if (fino()) { for (const [x, m, h] of [[-0.35, 'rojo', 0.14], [-0.2, 'azul', 0.18], [0.1, 'amarillo', 0.1]]) b.cil(m, 0.05, h, [x, 1.0 + h / 2, -0.15], 'y', { seg: 8 }); b.caja('rojo', [0.42, 0.18, 0.2], [0.2, 1.09, 0.2]); }
  // Tablero con las herramientas colgadas
  const H = B.en([0, 1.72, -0.42]), h = H.d; H.caja('madera', [3.2, 1.1, 0.05], [0, 0, 0], { bisel: 0, ao: 0.85 }); if (fino()) { for (let i = 0; i < 7; i++) { const l = 0.5 - i * 0.045, x = -1.4 + i * 0.13; h.caja('acero', [0.035, l, 0.02], [x, 0.42 - l / 2, 0.04]); h.mas('acero', chapa(circulo(0.05, 8), 0.025), { pos: [x, 0.42, 0.03] }); h.mas('acero', chapa(circulo(0.045, 8), 0.025), { pos: [x, 0.42 - l, 0.03] }); } for (let i = 0; i < 5; i++) { const x = -0.35 + i * 0.12; h.cil(['rojo', 'amarillo', 'rojo', 'azul', 'amarillo'][i], 0.028, 0.16, [x, 0.34, 0.05], 'y', { seg: 6 }); h.cil('acero', 0.02, 0.22, [x, 0.16, 0.05], 'y', { seg: 5 }); } for (const x of [0.4, 0.62, 0.84]) { h.caja('madera', [0.04, 0.42, 0.04], [x, 0.2, 0.05], { ao: 0.6 }); h.caja('oscuro', [0.18, 0.08, 0.07], [x, 0.42, 0.06]); } h.caja('acero', [0.55, 0.12, 0.015], [1.2, 0.36, 0.035]); h.caja('madera', [0.14, 0.16, 0.04], [0.88 + 0.65, 0.36, 0.04], { ao: 0.6 }); h.mas('acero', new THREE.TorusGeometry(0.13, 0.02, 4, 14), { pos: [1.1, -0.1, 0.04] }); h.mas('negro', new THREE.TorusGeometry(0.17, 0.025, 4, 14), { pos: [0.65, -0.22, 0.04] }); for (let i = 0; i < 4; i++) h.caja(['azul', 'gris', 'azul', 'rojo'][i], [0.22, 0.14, 0.12], [-1.4 + i * 0.26, -0.36, 0.08]); }
  // Centro de mecanizado
  const F = local(ta, marco([-42, Y4, -4.4])), f = F.d; F.caja('grisClaro', [1.5, 1.9, 1.1], [0, 1.0, 0], { relieve: 0 }); f.caja('oscuro', [0.92, 0.9, 0.03], [-0.18, 1.2, 0.55]); f.caja('pantalla', [0.78, 0.76, 0.03], [-0.18, 1.2, 0.565]); f.caja('gris', [1.52, 0.2, 1.12], [0, 0.12, 0]); f.caja('oscuro', [0.26, 0.5, 0.08], [0.52, 1.3, 0.58]); if (fino()) { f.caja('acero', [0.04, 0.5, 0.05], [0.24, 1.2, 0.6]); f.cil('rojo', 0.045, 0.05, [0.52, 1.14, 0.64], 'z', { seg: 8 }); f.caja('verde', [1.5, 0.12, 0.02], [0, 1.8, 0.56]); f.cil('amarillo', 0.05, 0.25, [0.55, 2.07, 0], 'y', { seg: 8 }); }
  persona(ta, -44.2, Y4, -2.5, 'tela', 'azul'); sombra(ta, [-47.0, -44.2, -1.75, -1.05], Y4 + 0.02); sombra(ta, [-43.2, -40.0, -2.0, -1.2], Y4 + 0.021); sombra(ta, [-42.7, -41.3, -4.9, -3.9], Y4 + 0.02);
}

// ── Servo del timón ── En cada mecha, una cruceta amarilla y dos cilindros hidráulicos que tiran de ella.
function servo(p) {
  for (const zc of [0, -4.2]) {
    const L = local(p, marco([-65.8, Y3, zc])), D = L.d, borde_ = zc === 0 ? 0.52 : 0.95, q0 = zc === 0 ? [-0.75, 0.36] : [-0.75, 0.75];
    L.torno('gris', [[0.62, 0], [0.62, 0.08], [0.46, 0.12], [0.42, 0.5], [0.5, 0.52], [0.5, 0.63], [0.28, 0.64]], [0, 0, 0], 'y', { seg: 20 }); tornillos(L, 'acero', corona(0.54, 12, [0, 0.09, 0], 'y'), 'y', 0.045); L.cil('acero', 0.28, 1.1, [0, 1.15, 0], 'y', { seg: 18 }); D.torno('acero', [[0.2, 1.7], [0.2, 1.82], [0.1, 1.86], [0, 1.86]], [0, 0, 0], 'y', { seg: 6, aristas: 'plano' });
    const cruz = [[0.5, 0.26], [0.36, borde_ - 0.1], [0.14, borde_], [-0.16, borde_], [-0.38, 0.3], [-1.0, 0.2], [-1.0, -0.2], [-0.38, -0.3], [-0.16, -0.95], [0.14, -0.95], [0.36, -0.85], [0.5, -0.26]]; L.mas('amarillo', chapa(cruz.map(([x, z]) => [x, -z]), 0.32, { detras: true, bisel: 0.04 }), { pos: [0, 1.24, 0], rot: [-PI / 2, 0, 0], silueta: new THREE.BoxGeometry(1.5, 1.5, 0.32) }); D.torno('gris', [[0.44, 1.2], [0.44, 1.24]], [0, 0, 0], 'y', { seg: 18 }); D.torno('gris', [[0.42, 1.56], [0.42, 1.66], [0.34, 1.7], [0.28, 1.7]], [0, 0, 0], 'y', { seg: 18 }); tornillos(L, 'acero', corona(0.35, 8, [0, 1.69, 0], 'y', 0), 'y', 0.045);
    for (const q of q0) {
      const H = L.en([0, 1.4, q]), h = H.d, r = 0.19; H.torno('rojo', [[r, 1.15], [r, 2.75]], [0, 0, 0], 'x', { seg: 16 }); for (const x of [1.08, 2.72]) h.caja('gris', [0.16, 0.46, 0.46], [x, 0, 0], { bisel: 0.025 }); if (fino()) for (const [y, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) h.cil('acero', 0.024, 1.6, [1.9, y * 0.18, z * 0.18], 'x', { seg: 5, abierto: true }); H.cil('acero', 0.09, 0.95, [0.6, 0, 0], 'x', { seg: 12 }); h.torno('oscuro', [[0.09, 0.9], [0.15, 0.92], [0.15, 1.02]], [0, 0, 0], 'x', { seg: 12 });
      h.caja('gris', [0.28, 0.42, 0.24], [0.06, 0, 0], { bisel: 0.03 }); h.cil('acero', 0.07, 0.56, [0.04, 0, 0], 'y', { seg: 10 }); h.caja('gris', [0.5, 0.3, 0.34], [2.95, -0.02, 0]); h.caja('gris', [0.3, 1.3, 0.4], [3.05, -0.75, 0], { bisel: 0.03 }); h.caja('gris', [0.7, 0.06, 0.6], [3.05, -1.37, 0]); if (fino()) tornillos(H, 'acero', [[2.8, -1.34, 0.24], [3.3, -1.34, 0.24]], 'y', 0.05);
      if (fino()) { tuberia(h, 'goma', [[1.25, 0.24, 0], [1.25, 0.5, 0], [2.4, 0.62, -0.1], [3.4, 0.5, -0.4], [3.6, -0.5, -0.8]], 0.035, { seg: 5, codo: 0.25 }); tuberia(h, 'goma', [[2.6, 0.24, 0], [2.6, 0.4, 0], [3.3, 0.4, -0.3], [3.55, -0.5, -0.7]], 0.035, { seg: 5, codo: 0.2 }); for (const x of [1.25, 2.6]) h.cil('bronce', 0.05, 0.1, [x, 0.22, 0], 'y', { seg: 6 }); }
    }
    sombra(p, [-66.4, -65.2, zc - 0.55, min(0.45, zc + 0.55)], Y3 + 0.02);
  }
  // Grupo hidráulico: depósito, dos bombas con su motor de pie, filtros y relojes
  const U = local(p, marco([-62, Y3, -2.2])), u = U.d; U.caja('maquina', [1.4, 0.72, 1.3], [0, 0.5, 0], { bisel: 0.04 }); u.caja('gris', [1.5, 0.12, 1.4], [0, 0.07, 0]); u.caja('maquina2', [1.46, 0.05, 1.36], [0, 0.88, 0]); for (const x of [-0.38, 0.32]) { const N = U.en(marco([x, 0.88, -0.1], [0, 1, 0], [-1, 0, 0])); motorcito(N, 'gris', 0.06, 0.72, 0, 0.2, { n: 14 }); }
  u.cil('blanco', 0.04, 0.4, [0.55, 0.5, 0.67], 'y', { seg: 6 }); for (const x of [-0.45, -0.18]) reloj(U, [x, 0.6, 0.68], 0.09, x * 4); u.torno('maquina2', [[0.08, 0], [0.08, 0.26], [0.1, 0.28], [0.1, 0.36], [0, 0.38]], [0.05, 0.9, 0.45], 'y', { seg: 10 }); tuberia(u, 'acero', [[-0.35, 0.95, 0.3], [-0.35, 1.2, 0.45], [0.6, 1.2, 0.45], [0.6, 0.95, 0.3]], 0.03, { seg: 6 }); letrero(U, [0.15, 0.36, 0.66], 0.4, 0.16); sombra(p, [-62.7, -61.3, -2.85, -1.55], Y3 + 0.02);
}

// ── Sónar remolcado ── Carretel con el cable enrollado vuelta a vuelta, bastidor, motor y guía. El cable sale por popa.
function carretel(rm) {
  const L = local(rm, marco([-57.6, Y3, -2.0])), D = L.d, E = L.en([0, 1.45, 0]), e = E.d, R = 1.35, n = 15, paso = 2.4 / n;
  E.mas('oscuro', vuelta(serie(n * (fino() ? 2 : 1) + 1, i => [-1.2 + i * paso / (fino() ? 2 : 1), 1.12 + (fino() && i % 2 ? 0.07 : 0)]), 0, 360, 22), { rot: [0, -PI / 2, 0], silueta: new THREE.CylinderGeometry(1.15, 1.15, 2.4, 24).rotateZ(PI / 2) });
  // Platos calados del carretel, con su corona dentada, cubo y radios
  for (const s of [1, -1]) { const N = E.en(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI)), h = N.d; N.mas('naranja', chapa(circulo(R, 32), 0.08, { detras: true, bisel: 0.02, huecos: s > 0 ? serie(6, i => circulo(0.24, 14, [cos(i * PI / 3 + 0.52) * 0.82, sin(i * PI / 3 + 0.52) * 0.82])) : [] }), { pos: [0, 0, 1.22], silueta: new THREE.CylinderGeometry(R, R, 0.08, 24).rotateX(PI / 2) }); if (s < 0) continue; h.mas('oscuro', new THREE.CircleGeometry(1.08, lad(20)), { pos: [0, 0, 1.205], ao: 0.5 });
    h.mas('naranja', new THREE.TorusGeometry(R - 0.03, 0.05, 4, lad(30)), { pos: [0, 0, 1.3] }); h.torno('gris', [[0.36, 1.3], [0.36, 1.36], [0.24, 1.38], [0.22, 1.62], [0, 1.64]], [0, 0, 0], 'z', { seg: 16 }); tornillos(N, 'acero', corona(0.3, 8, [0, 0, 1.36]), 'z', 0.045); }
  // Bastidor en A y bancada
  for (const z of [1.62, -1.62]) { L.d.poliedro('gris', [[-1.0, 0.1, z - 0.07], [-0.72, 0.1, z - 0.07], [-0.72, 0.1, z + 0.07], [-1.0, 0.1, z + 0.07], [-0.24, 1.5, z - 0.07], [0.0, 1.5, z - 0.07], [0.0, 1.5, z + 0.07], [-0.24, 1.5, z + 0.07]], [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4]], { bisel: 0.02 }); L.d.poliedro('gris', [[0.72, 0.1, z - 0.07], [1.0, 0.1, z - 0.07], [1.0, 0.1, z + 0.07], [0.72, 0.1, z + 0.07], [0.0, 1.5, z - 0.07], [0.24, 1.5, z - 0.07], [0.24, 1.5, z + 0.07], [0.0, 1.5, z + 0.07]], [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4]], { bisel: 0.02 }); D.torno('gris', [[0.3, -0.09], [0.3, 0.09], [0.16, 0.11], [0, 0.11]], [0, 1.45, z], 'z', { seg: 16 }); D.caja('gris', [1.2, 0.09, 0.1], [0, 0.72, z]); D.caja('gris', [2.7, 0.14, 0.26], [0, 0.1, z]); tornillos(L, 'acero', [-1.2, -0.4, 0.4, 1.2].map(x => [x, 0.17, z + 0.06]), 'y', 0.05); }
  for (const x of [-1.2, 1.2]) L.caja('gris', [0.24, 0.2, 3.2], [x, 0.12, 0], { bisel: 0.02 });
  // Motor con su reductor, y la guía que reparte el cable
  const N = L.en([1.75, 0, 0]); N.caja('gris', [0.6, 0.62, 0.6], [0, 0.5, 1.35], { bisel: 0.04 }); motorcito(N.en(marco([0, 0, 1.1], [0, 0, -1])), 'azul', 0, 1.1, 0.55, 0.26, { n: 16 }); N.d.caja('gris', [0.7, 0.18, 2.0], [0, 0.12, 0.5]); N.d.torno('oscuro', [[0.2, 0], [0.24, 0.02], [0.24, 0.1], [0, 0.12]], [0, 0.55, 1.65], 'z', { seg: 14 });
  for (const y of [2.32, 2.6]) D.cil('acero', 0.045, 2.9, [-1.5, y, 0], 'z', { seg: 8 }); for (const z of [1.42, -1.42]) { D.caja('gris', [0.12, 2.6, 0.1], [-1.5, 1.35, z]); } D.caja('naranja', [0.24, 0.5, 0.3], [-1.5, 2.46, 0], { bisel: 0.02 });
  rm.tubo('negro', [[-57.6, Y3 + 2.55, -2.0], [-70.6, 2.6, -2.0], [-76, -0.8, -2], [-84, -4.6, -2]], 0.09); for (let i = 0; i < 5; i++) rm.cil('amarillo', 0.2, 1.1, [-77.5 - i * 1.5, -1.5 - i * 0.71, -2], 'x', { rot: [0, 0, -PI / 2 + 0.44], seg: 10, bisel: 0 });
  sombra(rm, [-58.9, -56.3, -3.6, -0.4], Y3 + 0.02);
}

// ── Ventilación ── Climatizadoras con sus puertas y rejillas, y conductos con bridas, soportes y bocas.
function ventilacion(p) {
  for (let i = 0; i < 3; i++) { const L = local(p, marco([6.2 + i * 2.5, 9.05, -0.7])), D = L.d; L.caja('grisClaro', [2.1, 1.55, 1.6], [0, 0.93, -0.8], { bisel: 0.03, relieve: 0 }); D.caja('gris', [2.14, 0.14, 1.64], [0, 0.08, -0.8]); D.mas('gris', chapa(redondo(0.98, 1.2, 0.05, 1), 0.04, { bisel: 0.01, huecos: [redondo(0.84, 1.06, 0.02, 1)] }), { pos: [-0.48, 0.95, 0] }); D.caja('lamas', [0.86, 1.08, 0.02], [-0.48, 0.95, 0.01], { bisel: 0, ao: 0.9 });
    D.mas('grisClaro', chapa(redondo(0.86, 1.2, 0.05, 1), 0.04, { bisel: 0.015 }), { pos: [0.54, 0.95, 0], relieve: 0 }); if (fino()) { for (const y of [0.6, 1.3]) { D.caja('oscuro', [0.12, 0.05, 0.05], [0.86, y, 0.06]); D.cil('acero', 0.025, 0.12, [0.12, y, 0.04], 'y', { seg: 6 }); } reloj(L, [0.54, 1.25, 0.05], 0.09, i - 1); letrero(L, [0.54, 0.98, 0.045], 0.4, 0.16); } D.caja('gris', [0.6, 0.5, 0.6], [0.3, 1.92, -0.8]); D.torno('azul', [[0.06, 0], [0.06, 0.2]], [0.9, 0.3, 0.0], 'z', { seg: 8 }); tuberia(D, 'azul', [[0.92, 0.3, 0.1], [0.92, 0.05, 0.1], [0.92, -0.1, 0.1]], 0.05, { seg: 7 }); }
  const conducto = (x0, x1, y, z, r) => { const L = local(p), D = L.d; L.cil('grisClaro', r, x1 - x0, [(x0 + x1) / 2, y, z], 'x', { seg: 14, bisel: 0, relieve: 0 }); const n = Math.round((x1 - x0) / 2.4); for (let i = 0; i <= n; i++) D.torno('gris', [[r, -0.03], [r + 0.045, -0.03], [r + 0.045, 0.03]], [x0 + 0.03 + (x1 - x0 - 0.06) * i / n, y, z], 'x', { seg: 14, aristas: 'plano' }); if (fino()) for (let i = 0; i < n; i += 2) { const x = x0 + (x1 - x0) * (i + 0.5) / n; D.cil('acero', 0.02, 0.7, [x, y + r + 0.3, z], 'y', { seg: 5, abierto: true }); }
    for (let i = 1; i < n; i += 2) { const x = x0 + (x1 - x0) * (i + 0.5) / n; D.caja('grisClaro', [0.62, 0.3, 0.2], [x, y, z + r], { relieve: 0 }); D.caja('lamasFinas', [0.54, 0.22, 0.02], [x, y, z + r + 0.105], { bisel: 0 }); } };
  conducto(4.8, 16.2, 11.3, -1.5, 0.3); for (const x of [-22, -8, 9, 23]) conducto(x - 5, x + 5, 5.1, -4.6, 0.24);
}

// ── Pertrechos ── Lo que llena los rincones y no es una ficha: estachas a popa, y filtros de aire y ventiladores bajo la chimenea.
export function pertrechos(p) {
  const A = local(p, marco([0, Y2, 0])), a = A.d;
  for (const x of [-67.2, -64.6, -62]) { // carreteles con las estachas de amarre
    const C = A.en([x, 0, -1.6]), c = C.d, cabo = serie(fino() ? 15 : 5, i => [-0.72 + 1.44 * i / (fino() ? 14 : 4), 0.6 + (i % 2) * 0.045]); C.torno('cabo', [[0.2, -0.72], ...cabo.map(([h, r]) => [r, h]), [0.2, 0.72]], [0, 0.98, 0], 'x', { seg: 20 });
    for (const s of [1, -1]) { C.cil('gris', 0.86, 0.05, [s * 0.77, 0.98, 0], 'x', { seg: 22, bisel: 0 }); for (const z of [0.42, -0.42]) C.caja('grisClaro', [0.08, 1, 0.09], [s * 0.88, 0.5, z], { bisel: 0 }); c.caja('grisClaro', [0.08, 0.1, 1], [s * 0.88, 0.98, 0]); } C.caja('gris', [1.95, 0.07, 1.15], [0, 0.04, 0], { bisel: 0 }); volante(C, 'negro', [1, 0.98, 0.1], 'x', 0.24);
  }
  for (let i = 0; i < 6; i++) { const L = A.en([-59.7 + i * 0.72, 0, -4.6]), l = L.d; L.caja('gris', [0.7, 1.92, 0.56], [0, 1.0, 0], { bisel: 0 }); for (const s of [1, -1]) { l.caja('grisClaro', [0.32, 1.8, 0.02], [s * 0.168, 1.02, 0.285]); l.caja('negro', [0.03, 0.12, 0.03], [s * 0.045, 1.05, 0.3]); l.caja('lamasFinas', [0.2, 0.2, 0.01], [s * 0.168, 1.72, 0.3]); } }
  for (const [x, r] of [[-58.9, 0.55], [-57.6, 0.48], [-55, 0.6]]) for (let k = 0; k < 3; k++) a.mas('cabo', new THREE.TorusGeometry(r - k * 0.02, 0.06, 5, lad(20)), { pos: [x, 0.07 + k * 0.115, -1.5], rot: [PI / 2, 0, 0] }); // adujas en el suelo
  for (const x of [-69 + 0.55, -56.4]) for (const y of [0.6, 1.5]) { a.caja('gris', [1.5, 0.05, 0.6], [x + 0.2, y, -5.2]); for (let i = 0; i < 3; i++) a.caja(['naranja', 'gris', 'azul'][i], [0.4, 0.3, 0.4], [x - 0.26 + i * 0.46, y + 0.18, -5.2]); }
  persona(p, -60.4, Y2, -1.1, 'tela', 'azul', { mira: -0.7 });
  // Guardacalor: el aire de las turbinas entra por aquí, se filtra y baja a máquinas
  const G0 = local(p, marco([0, 6, 0])), d = G0.d; G0.caja('grisClaro', [6.6, 2.5, 1.5], [-13.6, 1.45, -3.4], { bisel: 0.04 }); for (const y of [0.18]) d.caja('gris', [6.8, 0.2, 1.6], [-13.6, y - 0.08, -3.4]);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { d.mas('gris', chapa(redondo(1.18, 1.06, 0.04, 1), 0.06, { huecos: [redondo(1.02, 0.9, 0.02, 1)] }), { pos: [-16.16 + i * 1.28, 0.86 + j * 1.16, -2.65] }); d.mas('lamas', new THREE.PlaneGeometry(1.02, 0.9), { pos: [-16.16 + i * 1.28, 0.86 + j * 1.16, -2.63] }); }
  for (const x of [-9.4, 0.6]) { const F = G0.en([x, 1.15, -2.7]); F.torno('gris', [[0.62, -0.7], [0.78, -0.62], [0.72, -0.5], [0.72, 0.5], [0.78, 0.62], [0.62, 0.7]], [0, 0, 0], 'z', { seg: 24 }); F.d.mas('lamasFinas', new THREE.CircleGeometry(0.62, lad(22)), { pos: [0, 0, 0.68] }); F.d.cil('oscuro', 0.17, 0.2, [0, 0, 0.7], 'z', { seg: 12 }); F.caja('gris', [1.2, 0.42, 1], [0, -0.92, 0], { bisel: 0 }); F.caja('grisClaro', [0.9, 1.6, 0.9], [0, 1.45, -0.05], { bisel: 0 }); }
  G0.caja('grisClaro', [9.6, 0.5, 0.7], [-13.8, 2.98, -1.9], { bisel: 0.03 }); for (let x = -18; x < -9.5; x += 1.6) d.caja('gris', [0.06, 0.56, 0.76], [x, 2.98, -1.9]);
  for (const y of [0.55, 1.05]) d.tubo('amarillo', [[-18.6, y, -0.7], [-10.4, y, -0.7]], 0.026, { seg: 6 }); for (let i = 0; i < 6; i++) d.tubo('amarillo', [[-18.6 + i * 1.64, 0, -0.7], [-18.6 + i * 1.64, 1.05, -0.7]], 0.026, { seg: 6 });
  persona(p, -8.3, 6, -1.2, 'tela', 'blanco', { mira: 0.6 });
}

export function crearMaquinas(P) {
  const g = {}, en = (id, x, z, o) => { const p = P(id); generador(p, marco([x, YP, z]), o); g[id] = acabar(p, YP, 1.5); };
  en('generador-1', 10.2, -1.2); en('generador-2', 10.2, -5.0, { cerca: false }); en('generador-3', -31.8, -1.2); en('generador-4', -31.8, -5.0, { cerca: false });
  const pieza = (id, fn, y0, ...r) => { const p = P(id); fn(p); return acabar(p, y0, ...r); };
  g['cuadro-proa'] = pieza('cuadro-proa', p => cuadroElectrico(p, 4.6), null); g['cuadro-popa'] = pieza('cuadro-popa', p => cuadroElectrico(p, -37.6), null);
  g.turbina = pieza('turbina', turbina, YP, 1.8);
  // Conductos hasta la chimenea (atraviesan la cubierta 2 y la caseta): el tiro de la turbina y los escapes de los generadores, forrados
  g.conductos = pieza('chimenea', p => {
    const L = local(p), D = L.d; L.tronco('grisClaro', [-7.9, -5.9, -2.6, -0.6, Y2 + 0.1], [-7.9, -5.9, -2.4, -0.4, 9.3], { relieve: 0 }); for (const y of [3.3, 4.1, 5.0, 5.86, 6.2, 7.2, 8.2]) D.caja('gris', [2.1, 0.08, 2.1], [-6.9, y, -1.6 + (y - 3.2) * 0.033]);
    for (const c of [[[-27.9, 2.9, -1.2], [-27.9, 5.35, -1.5], [-27.9, 5.45, -3.2], [-3.4, 5.5, -3.2], [-3.4, 9.3, -1.6]], [[14.1, 2.9, -1.2], [14.1, 5.35, -1.6], [14.1, 5.45, -3.6], [-2.6, 5.5, -3.6], [-2.6, 9.3, -1.6]]]) {
      tuberia(L, 'cabo', c, 0.25, { seg: 12, codo: 0.55, pasos: 4, silueta: undefined }); D.cil('gris', 0.44, 0.08, [c[0][0], Y2 + 0.05, -1.24], 'y', { seg: 14 });
      const fleje = (a, b, t) => { const q = a.map((v, k) => v + (b[k] - v) * t), l = hypot(...a.map((v, k) => b[k] - v)); tuberia(D, 'acero', [q, q.map((v, k) => v + (b[k] - a[k]) / l * 0.05)], 0.264, { seg: 12 }); }, n = Math.round(abs(c[3][0] - c[2][0]) / 2.4); for (const t of [0.3, 0.68]) fleje(c[0], c[1], t); for (let i = 1; i < n; i++) fleje(c[2], c[3], i / n); for (const t of [0.25, 0.5, 0.75]) fleje(c[3], c[4], t);
    }
  }, null);
  g['motor-electrico-babor'] = pieza('motor-electrico-babor', p => motorElectrico(p, -3.6, true), YP); g['motor-electrico-estribor'] = pieza('motor-electrico-estribor', p => motorElectrico(p, 3.6, false), YP);
  g.reductora = pieza('reductora', reductora, YP); g.combustible = pieza('combustible', combustible, null);
  g.enfriadoras = pieza('enfriadoras', p => { enfriadora(p, 27.4, -1.4, true); enfriadora(p, 27.4, -3.6, false); }, YP); g.potabilizadora = pieza('potabilizadora', potabilizadora, YP);
  // Contraincendios: cuatro bombas, el colector que recorre el buque y ocho puestos de manguera
  g['bombas-incendio'] = pieza('bombas-incendio', p => {
    for (const x of [-26.6, 15.7]) { bomba(p, 'rojo', [x, YP, x < 0 ? -6.2 : -3.9], { cerca: false }); bomba(p, 'rojo', [x, YP, 0]); tuberia(local(p), 'rojo', [[x - 0.55, YP + 1.9, 0], [x - 0.55, 5.2, 0], [x - 0.55, 5.55, -0.4]], 0.11, { seg: 10, codo: 0.2, silueta: undefined }); for (const y of [-0.6, 2.6]) brida(local(p), 'rojo', 0.11, [x - 0.55, y, 0], 'y', { seg: 12 }); }
    const L = local(p); L.cil('rojo', 0.1, 109, [2.5, 5.55, -0.4], 'x', { seg: 12, bisel: 0, ao: 0.95 }); for (let x = -49; x < 57; x += 7) { brida(L, 'rojo', 0.1, [x, 5.55, -0.4], 'x', { seg: 8, n: 4, dos: false }); L.d.caja('gris', [0.07, 0.42, 0.05], [x + 3.2, 5.76, -0.4]); L.d.cil('gris', 0.115, 0.07, [x + 3.2, 5.55, -0.4], 'x', { seg: 10, abierto: true }); } for (const x of [-40.5, -12.6, 18.6]) valvula(L, 'rojo', [x, 5.55, -0.4], 'x', 'z', 0.1); for (const x of [-46, -32, -18, -4, 10, 24, 38, 51]) puesto(p, x);
  }, null);
  // Achique: dos bombas, el colector del fondo y sus aspiraciones con filtro
  g['bombas-achique'] = pieza('bombas-achique', p => {
    bomba(p, 'verde', [-12.4, YP, -0.4]); bomba(p, 'verde', [-12.4, YP, -6.2], { cerca: false }); const L = local(p), D = L.d, y0 = YP + 0.1; tuberia(L, 'verde', [[-46.7, -4.28, -0.2], [-38.5, -4.28, -0.2], [-38.5, y0, -0.2], [-38.5, y0, 0.49], [30.7, y0, 0.49]], 0.07, { seg: 9, silueta: undefined }); for (const x of [-36, -28.6, -17.4, -8, 1, 6, 14, 20, 28]) brida(L, 'verde', 0.07, [x, y0, 0.49], 'x', { n: 0, seg: 9, dos: false }); D.torno('verde', [[0.24, 0], [0.24, 0.06], [0.12, 0.1], [0.1, 0.24]], [-46, -4.3, -0.2], 'y', { seg: 10 }); for (const x of [-33.9, -18, -4, 8, 24]) { const z = 0.2; D.torno('verde', [[0.2, 0], [0.2, 0.05], [0.12, 0.07], [0.12, 0.28], [0.16, 0.29], [0.16, 0.35], [0.05, 0.4]], [x, YP, z], 'y', { seg: 12 }); D.cil('acero', 0.125, 0.1, [x, YP + 0.17, z], 'y', { seg: 12, abierto: true }); D.cil('verde', 0.05, 0.25, [x, y0, 0.34], 'z', { seg: 7, abierto: true }); D.cil('acero', 0.022, 0.16, [x, YP + 0.46, z], 'y', { seg: 5, abierto: true }); volante(L, 'verde', [x, YP + 0.54, z], 'y', 0.12); }
  }, YP, 0.9, 0.6);
  g.niebla = pieza('niebla', niebla, null); g.co2 = pieza('co2', co2, Y2, 1.0, 0.5); g['aguas-residuales'] = pieza('aguas-residuales', residuales, Y4, 1.4); g.taller = pieza('taller', taller, Y4, 0.9); g.servotimon = pieza('servotimon', servo, Y3, 0.9); g['sonar-remolcado'] = pieza('sonar-remolcado', carretel, null); g.ventilacion = pieza('ventilacion', ventilacion, null);
  return g;
}
