// El helicóptero embarcado. Diseño propio, a escala de los que caben en esta cubierta.
// El fuselaje es una sola superficie, S(x, ángulo): de ella salen la chapa, los cristales, las puertas y las juntas, y así todo ajusta.
// Medidas en metros desde un origen propio: x = 0 cerca del eje del rotor, y = 0 es la cubierta.
import * as THREE from 'three';
import { FINO, CARAS_CAJA, cordon, piel } from './constructor.js';
import { Calcos } from './calcos.js';

const hx = -55, hy = 6.1, G = Math.PI / 180, MORRO = 5.2;
const V3 = q => new THREE.Vector3(...q), mezcla = (a, b, t) => a + (b - a) * t, paso = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const n2 = n => FINO.nivel ? n : Math.max(4, Math.round(n * 0.55));

// ── La superficie del fuselaje ──
// Curva suave que pasa por una tabla sin salirse de ella (cúbica monótona).
function curva(xs, ys) {
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i])), m = xs.map((_, i) => i === 0 ? d[0] : i === d.length ? d.at(-1) : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { let i = 0; while (i < d.length - 1 && x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = Math.min(1, Math.max(0, (x - xs[i]) / h)), a = t * t * (3 - 2 * t); return ys[i] * (1 - a) + ys[i + 1] * a + h * (m[i] * t * (1 - t) ** 2 - m[i + 1] * t * t * (1 - t)); };
}
// x · techo · panza · media manga · altura de la manga · cuadratura · techo del carenado · medio ancho del carenado
const TABLA = [
  [5.20, 1.43, 1.43, 0.00, 1.43, 2.0, 1.0, 0.1], [5.08, 1.73, 1.12, 0.38, 1.42, 2.0, 1.1, 0.1], [4.86, 1.90, 0.95, 0.61, 1.41, 2.15, 1.3, 0.2], [4.45, 2.05, 0.81, 0.83, 1.40, 2.3, 1.5, 0.2],
  [4.06, 2.14, 0.74, 0.95, 1.40, 2.45, 1.6, 0.3], [3.92, 2.23, 0.72, 0.98, 1.41, 2.5, 1.7, 0.3], [3.50, 2.54, 0.69, 1.05, 1.47, 2.6, 2.0, 0.4], [3.06, 2.86, 0.67, 1.12, 1.56, 2.7, 2.4, 0.5],
  [2.80, 2.97, 0.66, 1.14, 1.62, 2.8, 2.7, 0.56], [2.40, 3.04, 0.66, 1.18, 1.70, 3.0, 3.05, 0.62], [1.95, 3.06, 0.66, 1.20, 1.75, 3.2, 3.48, 0.67], [1.40, 3.07, 0.66, 1.20, 1.75, 3.3, 3.76, 0.70], [0.70, 3.07, 0.66, 1.20, 1.75, 3.3, 3.88, 0.72],
  [-0.60, 3.07, 0.66, 1.20, 1.75, 3.3, 3.88, 0.70], [-1.30, 3.06, 0.66, 1.20, 1.76, 3.3, 3.81, 0.66], [-2.00, 3.05, 0.78, 1.15, 1.83, 3.1, 3.67, 0.60], [-2.80, 3.03, 1.09, 0.99, 2.02, 2.9, 3.44, 0.50], [-3.60, 3.00, 1.50, 0.76, 2.23, 2.7, 3.18, 0.40],
  [-4.40, 2.97, 1.84, 0.56, 2.42, 2.5, 3.00, 0.30], [-5.20, 2.94, 2.03, 0.46, 2.50, 2.4, 2.8, 0.2], [-6.50, 2.90, 2.17, 0.37, 2.54, 2.3, 2.7, 0.2], [-8.00, 2.86, 2.32, 0.27, 2.59, 2.2, 2.6, 0.1], [-8.90, 2.82, 2.46, 0.15, 2.63, 2.0, 2.6, 0.1]];
const TT = TABLA.map(f => Math.sqrt(MORRO - f[0])), CURVAS = [1, 2, 3, 4, 5, 6, 7].map(k => curva(TT, TABLA.map(f => f[k]))), MEMO = new Map();
const corte = x => { let q = MEMO.get(x); if (!q) MEMO.set(x, q = CURVAS.map(c => c(Math.sqrt(Math.max(0, MORRO - x))))); return q; };
const radio = (c, s, w, h, n) => ((Math.abs(c) / Math.max(w, 1e-4)) ** n + (Math.abs(s) / Math.max(h, 1e-4)) ** n) ** (-1 / n);
// Punto del fuselaje a la altura x, mirando desde el eje con ángulo f (0 = estribor, 90° = arriba). El carenado se funde con el techo.
function S(x, f) {
  const [ar, ab, w, yc, n, ct, cw] = corte(x), c = Math.cos(f), s = Math.sin(f); let r = s > 0 ? radio(c, s, w, ar - yc, n) : radio(c, s, w, yc - ab, n + 0.5);
  if (s > 0 && ct > yc) r = (r ** 18 + radio(c, s, cw, ct - yc, 3) ** 18) ** (1 / 18);
  return [x, yc + r * s, r * c];
}
function N(x, f) {
  const e = Math.min(0.012, (MORRO - x) * 0.3 + 1e-4), a = V3(S(x - e, f)).sub(V3(S(x + e, f))), b = V3(S(x, f + 0.006)).sub(V3(S(x, f - 0.006))), n = a.cross(b).normalize(), p = S(x, f);
  return n.dot(new THREE.Vector3(x - Math.min(4.2, Math.max(-8, x)), p[1] - corte(x)[3], p[2])) < 0 ? n.negate() : n;
}
const en = (x, f, d = 0) => { const n = N(x, f); return { p: V3(S(x, f)).addScaledVector(n, d), n }; };
// Ángulo del punto del costado que está a la altura y.
function lat(x, y) { let a = -Math.PI / 2, b = Math.PI / 2; for (let i = 0; i < 32; i++) { const m = (a + b) / 2; if (S(x, m)[1] < y) a = m; else b = m; } return [x, (a + b) / 2]; }

// ── Mallas sobre la superficie ──
// Junta triángulos sueltos; cada uno se gira solo para mirar hacia donde dicen sus normales.
function malla() {
  const pos = [], nor = [], tri = (a, b, c) => {
    const f = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p)); if (f.lengthSq() < 1e-14) return; if (f.dot(a.n) + f.dot(b.n) + f.dot(c.n) < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); }
  };
  return { tri, cuad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, geo: () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; } };
}
// Chapa entre las estaciones xs, con m tramos por banda repartidos por igual. Bajo los cristales no se pone.
function chapa(xs, m, huecos = [], punta = false) {
  const M = malla(), filas = xs.map(x => {
    const F = 160, a = Array.from({ length: F + 1 }, (_, i) => -Math.PI / 2 + i / F * Math.PI), l = [0]; let q = S(x, a[0]); for (let i = 1; i <= F; i++) { const p = S(x, a[i]); l.push(l[i - 1] + Math.hypot(p[1] - q[1], p[2] - q[2])); q = p; }
    let k = 0; return Array.from({ length: m + 1 }, (_, j) => { const d = l[F] * j / m; while (k < F - 1 && l[k + 1] < d) k++; const f = a[k] + (a[k + 1] - a[k]) * Math.min(1, (d - l[k]) / (l[k + 1] - l[k] || 1)); return { ...en(x, f), q: [x, f] }; });
  });
  const tapado = (...v) => huecos.some(h => v.every(({ q }) => dentro(h, q))), poner = (a, b, c) => { if (!tapado(a, b, c)) for (const s of [1, -1]) M.tri(...[a, b, c].map(v => s > 0 ? v : reves(v))); };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < m; j++) { const [a, b, c, d] = [filas[i][j], filas[i + 1][j], filas[i + 1][j + 1], filas[i][j + 1]]; poner(a, b, c); poner(a, c, d); }
  if (punta) { const v = { p: V3([MORRO, corte(MORRO)[3], 0]), n: V3([1, 0, 0]), q: [MORRO, 0] }; for (let j = 0; j < m; j++) poner(v, filas[0][j], filas[0][j + 1]); }
  return M.geo();
}
const reves = ({ p, n }) => ({ p: new THREE.Vector3(p.x, p.y, -p.z), n: new THREE.Vector3(n.x, n.y, -n.z) });
function dentro(h, [x, f]) { let d = false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) { const [a, b] = h[i], [c, e] = h[j]; if (b > f !== e > f && x < (c - a) * (f - b) / (e - b) + a) d = !d; } return d; }
// Contorno cerrado con las esquinas redondeadas, en (x, ángulo) y con más puntos a lo alto, que es donde la chapa se curva.
function contorno(esq, r = 0.06, largo = 0.17, vueltas = 4) {
  const K = 1.1, E = esq.map(([x, f]) => [x, f * K]), sal = [], n = E.length;
  E.forEach((q, i) => {
    const a = E[(i + n - 1) % n], b = E[(i + 1) % n], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), ra = Math.min(r, la * 0.45), rb = Math.min(r, lb * 0.45), rs = Math.min(r, Math.hypot(b[0] - q[0], b[1] - q[1]) * 0.45);
    const A = q.map((v, k) => v + (a[k] - v) / la * ra), B = q.map((v, k) => v + (b[k] - v) / lb * rb), pasos = Math.max(1, n2(vueltas)); for (let k = 0; k <= pasos; k++) { const t = k / pasos; sal.push([0, 1].map(j => A[j] * (1 - t) ** 2 + 2 * q[j] * t * (1 - t) + B[j] * t * t)); }
    const C = b.map((v, k) => v + (q[k] - v) / lb * rs), tr = Math.floor(Math.abs(C[0] - B[0]) / (largo * 2.6) + Math.abs(C[1] - B[1]) / largo); for (let k = 1; k <= tr; k++) sal.push(B.map((v, j) => mezcla(v, C[j], k / (tr + 1))));
  });
  return sal.map(([x, f]) => [x, f / K]);
}
// Rellena un contorno siguiendo la superficie, a d metros de ella. canto: baja el borde hasta la chapa.
function relleno(c, d, canto = 0, celda = 0.19) {
  const M = malla(), o = [0, 1].map(k => c.reduce((s, q) => s + q[k], 0) / c.length), R = Math.max(...c.map(([x, f]) => Math.hypot(x - o[0], f - o[1]))), anillos = Math.max(2, Math.ceil(R / celda));
  const aro = (k, h) => c.map(([x, f]) => en(mezcla(o[0], x, k), mezcla(o[1], f, k), h)); let fuera = aro(canto ? 1 - canto / R : 1, d);
  const cose = (a, b) => a.forEach((q, i) => { const j = (i + 1) % a.length; M.cuad(q, a[j], b[j], b[i]); });
  if (canto) { const b = aro(1, 0); b.forEach((v, i) => { v.n = v.n.clone().add(v.p.clone().sub(fuera[i].p).normalize()).normalize(); }); cose(b, fuera.map((v, i) => ({ p: v.p, n: b[i].n }))); }
  for (let i = anillos - 1; i > 0; i--) { const s = aro(i / anillos * (canto ? 1 - canto / R : 1), d); cose(fuera, s); fuera = s; }
  const z = en(o[0], o[1], d); fuera.forEach((q, i) => M.tri(q, fuera[(i + 1) % fuera.length], z)); return M.geo();
}
// Perfil [a lo ancho, altura] arrastrado por un camino de la superficie: juntas, marcos, raíles y listones.
function moldura(camino, perfil, cerrado = false) {
  const M = malla(), P = camino.map(([x, f]) => en(x, f)), n = P.length, aros = P.map(({ p, n: u }, i) => {
    const t = new THREE.Vector3().subVectors(P[cerrado ? (i + 1) % n : Math.min(n - 1, i + 1)].p, P[cerrado ? (i + n - 1) % n : Math.max(0, i - 1)].p).normalize(), b = new THREE.Vector3().crossVectors(u, t).normalize();
    return { pt: perfil.map(([a, h]) => p.clone().addScaledVector(b, a).addScaledVector(u, h)), b, u };
  });
  const nor = perfil.slice(1).map(([a, h], i) => { const da = a - perfil[i][0], dh = h - perfil[i][1], l = Math.hypot(da, dh); return [-dh / l, da / l]; });
  for (let i = 0; i < (cerrado ? n : n - 1); i++) for (let k = 0; k < nor.length; k++) { const A = aros[i], B = aros[(i + 1) % n], v = (o, j) => ({ p: o.pt[j], n: o.b.clone().multiplyScalar(nor[k][0]).addScaledVector(o.u, nor[k][1]) }); M.cuad(v(A, k), v(B, k), v(B, k + 1), v(A, k + 1)); }
  return M.geo();
}
const recta = (a, b, largo = 0.3) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], (b[1] - a[1]) * 1.2) / largo)); return Array.from({ length: n + 1 }, (_, i) => [mezcla(a[0], b[0], i / n), mezcla(a[1], b[1], i / n)]); };
// Cinta estrecha alrededor de una góndola: la junta entre dos capotas.
function fleje(pts, cerrado = false, w = 0.006) { const M = malla(), c = [1, 2].map(k => pts.reduce((s, q) => s + q[k], 0) / pts.length), v = ([x, y, z], d) => ({ p: V3([x + d, y, z]), n: V3([0, y - c[0], z - c[1]]).normalize() }); for (let i = 0; i < pts.length - !cerrado; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; M.cuad(v(a, w), v(b, w), v(b, -w), v(a, -w)); } return M.geo(); }
const JUNTA = w => [[-w / 2, 0.009], [w / 2, 0.009]], LISTON = (w, h) => [[-w / 2, 0], [-w * 0.36, h], [w * 0.36, h], [w / 2, 0]];
// Sitio y orientación sobre la superficie: X hacia proa, Y sube por la chapa y Z sale.
function sobre(x, f, d = 0) { const { p, n } = en(x, f, d), X = V3([1, 0, 0]).addScaledVector(n, -n.x).normalize(); return new THREE.Matrix4().makeBasis(X, n.clone().cross(X), n).setPosition(p); }

// Aro elíptico perpendicular a «dir», y manto que cose varios aros mirando hacia fuera.
function aro([x, y, z], dir, a, b, n = 16, e = 2) {
  const d = V3(dir).normalize(), l = new THREE.Vector3().crossVectors(d, V3(Math.abs(d.y) > 0.9 ? [1, 0, 0] : [0, 1, 0])).normalize(), u = new THREE.Vector3().crossVectors(l, d), s = v => Math.sign(v) * Math.abs(v) ** (2 / e);
  return Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, p = V3([x, y, z]).addScaledVector(l, s(Math.cos(t)) * a).addScaledVector(u, s(Math.sin(t)) * b); return p.toArray(); });
}
function manto(aros, o = {}) {
  const g = piel(aros, o), p = g.attributes.position.array, k = aros.map((a, i) => ({ i, t: V3(a[0]).distanceTo(V3(a[a.length >> 1])) })).sort((a, b) => b.t - a.t)[0].i, q = Math.min(k, aros.length - 2), c = aros[q].reduce((s, v) => s.add(V3(v)), new THREE.Vector3()).divideScalar(aros[q].length); let v = 0;
  for (let i = q * aros[0].length * 18, f = i + aros[0].length * 18; i < f; i += 9) { const a = V3([p[i], p[i + 1], p[i + 2]]), n = V3([p[i + 3], p[i + 4], p[i + 5]]).sub(a).cross(V3([p[i + 6], p[i + 7], p[i + 8]]).sub(a)); v += n.dot(a.sub(c)); }
  return (v < 0) === !o.dentro ? piel(aros.map(a => [...a].reverse()), o) : g;
}
// Perfil de ala en el plano (cuerda, grueso). «ataque» es el borde de delante. Devuelve [cuerda de 0 a 1, grueso de -1 a 1].
const ALA = [[1, 0.06], [0.72, 0.52], [0.36, 1], [0.12, 0.8], [0.02, 0.36], [0.02, -0.36], [0.12, -0.8], [0.36, -1], [0.72, -0.52], [1, -0.06]];

export function crearHelicoptero(P) {
  const g = {}, he = P('helicoptero'), E = new THREE.Matrix4().makeTranslation(hx, hy, 0), B = E.clone().scale(new THREE.Vector3(1, 1, -1)), LADOS = [E, B], SIN = { silueta: null };

  // Añade una geometría y retoca su tono, su brillo o su sombra; «liso» le quita el grano de chapa. matiz(x, y, z, normal, x de su triángulo) da [tono, sombra, brillo].
  const retoca = (p, tono, rug, matiz, liso, corta) => {
    if (tono === 1 && rug === 1 && !matiz) return; const { position: { array: a }, normal: { array: n }, aColor: { array: c }, aSup: { array: s } } = p.partes.get(corta ? 'pintura|corta' : 'pintura').geos.at(-1).attributes;
    for (let i = 0; i < a.length / 3; i++) { const t0 = i - i % 3, xm = (a[t0 * 3] + a[t0 * 3 + 3] + a[t0 * 3 + 6]) / 3 - hx, [t, ao, r] = matiz ? matiz(a[i * 3] - hx, a[i * 3 + 1] - hy, a[i * 3 + 2], n.subarray(i * 3, i * 3 + 3), xm) : [1, 1, 1], k = Math.sqrt(t * tono); for (let j = 0; j < 3; j++) c[i * 4 + j] = Math.min(255, c[i * 4 + j] * k); c[i * 4 + 3] *= ao; s[i * 4] = Math.min(255, s[i * 4] * r * rug); if (liso) s[i * 4 + 2] = 0; }
  };
  const pon = (mat, geo, { tono = 1, rug = 1, matiz, liso, p = he, ...o } = {}) => { p.mas(mat, geo, { silueta: null, relieve: 0, marco: E, ...o }); retoca(p, tono, rug, matiz, liso, o.corta); };
  const dos = (mat, geo, o = {}) => LADOS.forEach(M => pon(mat, geo, { ...o, marco: M }));
  const caja = (mat, tam, pos, { tono = 1, p = he, ...o } = {}) => { p.caja(mat, tam, pos, { silueta: null, relieve: 0, marco: E, ...o }); retoca(p, tono, 1, null, false, o.corta); };
  const cil = (mat, r, l, pos, eje, { tono = 1, p = he, ...o } = {}) => { p.cil(mat, r, l, pos, eje, { silueta: null, relieve: 0, marco: E, seg: 10, ...o }); retoca(p, tono, 1, null, false, o.corta); };
  const tubo = (mat, pts, r, { p = he, ...o } = {}) => p.tubo(mat, pts, r, { silueta: null, relieve: 0, marco: E, seg: 6, ...o });

  // ── Pintura: más oscura por arriba, hollín detrás de los escapes, algo distinta en cada tramo y sombra en los rincones ──
  const tinte = (x, y, z, n, xm = x) => {
    const az = Math.abs(z), alto = paso(2.3, 2.95, y + 0.05 * Math.sin(x * 2.1) + 0.035 * Math.sin(x * 5.3 + 1)), holl = paso(-1.9, -2.7, x) * paso(-7.6, -3.4, x) * Math.exp(-(((y - 3.05 - 0.08 * paso(-2.5, -5, x)) / 0.42) ** 2)) * paso(0.1, 0.45, az + 0.25 * paso(-3, -4.5, x));
    const tramo = [4.72, 1.82, -1.62, -2.75, -3.55, -4.4, -5.7, -7].filter(q => xm < q).length, sucio = 0.05 * Math.sin(x * 3.7 + y * 2.3) + 0.04 * Math.sin(x * 9.1 - y * 6.7);
    return [mezcla(1.06, 0.62, alto) * (1 + 0.035 * Math.sin(tramo * 2.7)) * (1 + sucio) * (1 - 0.82 * holl) * (1 - 0.22 * paso(1.05, 0.7, y)), 1, 1 + 0.4 * holl];
  };
  const manchas = (x, y, z, n, xm) => {
    const az = Math.abs(z), dg = Math.max(Math.abs(y - 3.2) - 0.4, Math.abs(az - 0.62) - 0.37), db = Math.max(Math.abs(y - 1.14) - 0.3, 0), [t, , r] = tinte(x, y, z, n, xm);
    return [t, (1 - 0.55 * paso(1.4, 1.1, x) * paso(-3, -2.5, x) * paso(0.2, 0.02, dg)) * (1 - 0.5 * paso(0.95, 0.65, x) * paso(-1.9, -1.5, x) * paso(0.2, 0, db)) * (n[1] < -0.4 ? 0.8 : 1), r];
  };
  const cuerpo = (geo, o = {}) => pon('gris', geo, { matiz: tinte, ...o });

  // ── Cristales: esquinas en (x, ángulo) o (x, altura del costado) ──
  const f = (x, a) => [x, a * G], CRISTALES = [
    { c: contorno([f(4.06, 87.6), f(3.02, 87.4), f(3.03, 53), f(3.64, 37)], 0.08, 0.2), d: 0.014, celda: 0.21 },
    { c: contorno([f(3.5, 29), f(3.04, 42.5), f(3.04, 6), f(3.42, 6)], 0.06, 0.24, 2), d: 0.012, celda: 0.22 }, { c: contorno([f(2.92, 45), f(2.14, 47), f(2.14, 5), f(2.92, 5)], 0.07, 0.22, 2), d: 0.016, celda: 0.2 },
    { c: contorno([f(2.82, 57), f(2.3, 57.5), f(2.3, 70), f(2.82, 73)], 0.06, 0.25, 2), d: 0.012 }, { c: contorno([f(4.5, -18), f(4.0, -14), f(3.72, -44), f(4.28, -50)], 0.08, 0.24, 3), d: 0.012, celda: 0.22 },
    { c: contorno([lat(1.05, 2.42), lat(0.33, 2.42), lat(0.33, 1.76), lat(1.05, 1.76)], 0.13, 0.25), d: 0.032, celda: 0.22 }, { c: contorno([lat(-0.78, 2.42), lat(-1.34, 2.42), lat(-1.34, 1.78), lat(-0.78, 1.78)], 0.12, 0.25), d: 0.014, celda: 0.22 }];
  for (const { c, d, celda } of CRISTALES) { dos('vidrio', relleno(c, d, 0, celda)); dos('goma', moldura(c, [[-0.026, d - 0.008], [-0.008, d + 0.012], [0.018, d - 0.002]], true)); }

  // ── Chapa ──
  const XS = [4.72, 4.5, 4.28, 4.1, 3.98, 3.84, 3.64, 3.42, 3.2, 3.04, 2.9, 2.72, 2.52, 2.32, 2.08, 1.82, 1.55, 1.25, 0.88, 0.4, -0.15, -0.7, -1.2, -1.62, -1.9, -2.18, -2.46, -2.75, -3.02, -3.28, -3.55, -3.82, -4.1, -4.4];
  const basta = manto([5.15, 4.4, 3.98, 3, 2.3, 1.2, -1.3, -2.6, -4.4, -6.6, -8.8].map(x => [-80, -40, 0, 40, 80, 100, 140, 180, 220, 260].map(a => S(x, a * G))));
  cuerpo(chapa(XS.filter((x, i) => FINO.nivel || x > 2 || i % 2 === 0), n2(21), [...CRISTALES.filter(q => q.d < 0.02).map(q => q.c), [f(0.4, 53), f(0.4, 65), f(-1.7, 65), f(-1.7, 53)]]), { matiz: manchas, silueta: basta });
  cuerpo(chapa([5.197, 5.175, 5.12, 5.03, 4.9, 4.72], n2(16), [], true), { tono: 0.74, rug: 1.05, liso: true });
  cuerpo(chapa([-4.4, -5, -5.7, -6.4, -7, -7.7, -8.3, -8.7, -8.9], n2(12)));
  pon('oscuro', relleno(contorno([f(4.02, 60), f(4.02, 120), f(4.35, 126), f(4.62, 112), f(4.62, 68), f(4.35, 54)], 0.12, 0.2), 0.009, 0, 0.16), { tono: 0.6, rug: 1.6 }); // antirreflejo

  // ── Puertas: la de la cabina marcada y la corredera en relieve, con sus raíles ──
  const linea = (camino, w = 0.011, { tono = 0.4, cerrado = false } = {}) => dos('grisClaro', moldura(camino, JUNTA(w), cerrado), { tono, ao: 0.8 }), NEGRA = { tono: 0.1, cerrado: true };
  linea(contorno([lat(2.97, 2.7), f(2.05, 49.5), lat(2.05, 0.86), lat(3.2, 0.86), lat(3.3, 1.5)], 0.1, 0.25), 0.014, NEGRA);
  const corredera = contorno([lat(1.52, 2.6), lat(-0.18, 2.6), lat(-0.18, 0.94), lat(1.52, 0.94)], 0.1, 0.2, 3); linea(corredera, 0.034, NEGRA); LADOS.forEach(M => cuerpo(relleno(corredera, 0.022, 0.03, 0.42), { marco: M, tono: 1.04 }));
  for (const [x0, x1, y, w] of [[1.6, -1.95, 2.7, 0.075], [1.6, -1.8, 0.86, 0.06], [-0.24, -1.9, 1.62, 0.055]]) { const c = recta(lat(x0, y), lat(x1, y), 0.5); dos('grisClaro', moldura(c, LISTON(w, 0.034)), { tono: 0.72 }); dos('negro', moldura(c, [[-w * 0.13, 0.0355], [w * 0.13, 0.0355]])); }
  // Tiradores hundidos, y estribos para subir
  const asa = (x, y, w = 0.2, h = 0.09, d = 0) => { const [, a] = lat(x, y); LADOS.forEach(M => { const Q = M.clone().multiply(sobre(x, a, d)); he.mas('oscuro', new THREE.CircleGeometry(0.5, 10), { marco: Q, pos: [0, 0, 0.005], esc: [w, h, 1], ...SIN, ao: 0.4 }); caja('grisClaro', w > h ? [w * 0.9, 0.02, 0.018] : [0.02, h * 0.9, 0.018], [0, 0, 0.018], { marco: Q, tono: 0.42, bisel: 0 }); }); };
  asa(1.34, 1.72, 0.1, 0.17, 0.022); asa(2.24, 1.5, 0.15, 0.08); asa(1.68, 2.3, 0.08, 0.19); asa(1.94, 1.1, 0.16, 0.09); asa(-0.05, 1.3, 0.08, 0.14, 0.022);
  LADOS.forEach(M => { tubo('grisClaro', [[1.6, 0.78, 1.12], [1.55, 0.62, 1.4], [1.05, 0.62, 1.42], [1.0, 0.78, 1.12]], 0.024, { marco: M }); caja('oscuro', [0.5, 0.02, 0.1], [1.3, 0.645, 1.4], { marco: M }); tubo('grisClaro', [[2.9, 0.74, 0.98], [2.88, 0.56, 1.2], [2.55, 0.56, 1.2], [2.52, 0.74, 0.98]], 0.02, { marco: M }); });

  // ── Juntas de la chapa, registros con sus cierres y rejillas ──
  const arco = (x, a, b, w) => linea(b > 45 ? [...recta(f(x, a), f(x, 45), 0.2), ...recta(f(x, 45), f(x, b), 0.09).slice(a < 45 ? 1 : 0)] : recta(f(x, a), f(x, b), 0.2), w);
  for (const a of [-20, 20, 58]) linea(recta(f(5.08, a), f(4.76, a), 0.14), 0.012, { tono: 0.5 }); // tiras contra el rayo, en el radomo
  arco(4.72, -89, 89, 0.016); for (const x of [1.82, -1.62, -2.75, -3.55, -5.7, -7]) arco(x, -89, 89); linea(recta(f(0.3, 66), f(0.3, 89), 0.09)); linea(recta(f(-0.95, 66), f(-0.95, 89), 0.09)); linea([...recta(f(2.35, 78), f(0.8, 78), 0.13), ...recta(f(0.8, 78), f(-3.5, 78), 0.3).slice(1)]); linea(recta(f(1.8, 70), f(1.16, 66), 0.12)); arco(3.72, -89, -46);
  linea(recta(lat(-0.22, 2.16), lat(-0.74, 2.16))); linea(recta(lat(-1.4, 2.16), lat(-4.36, 2.36), 0.4)); linea(recta(lat(-1.98, 2.74), lat(-4.36, 2.78), 0.4)); linea(recta(lat(-4.5, 2.44), lat(-8.2, 2.58), 0.7));
  // Remaches: puntos algo más oscuros a los dos lados de las cuadernas y en los bordes de los registros
  const remaches = (camino, paso = 0.155) => { const M = malla(); let resto = paso / 2; for (let i = 1; i < camino.length; i++) { const [a, b] = [camino[i - 1], camino[i]], l = V3(S(...a)).distanceTo(V3(S(...b))); while (resto < l) { const { p, n } = en(mezcla(a[0], b[0], resto / l), mezcla(a[1], b[1], resto / l), 0.005), u = V3([1, 0, 0]).addScaledVector(n, -n.x).normalize().multiplyScalar(0.0085), w = n.clone().cross(u), v = q => ({ p: q, n }); M.cuad(v(p.clone().add(u)), v(p.clone().add(w)), v(p.clone().sub(u)), v(p.clone().sub(w))); resto += paso; } resto -= l; } dos('grisClaro', M.geo(), { tono: 0.42 }); };
  for (const [x, a, b] of [[1.86, -50, 50], [-1.58, -50, 50], [-1.66, -50, 50], [-2.71, -60, 60], [-2.79, -60, 60], [-3.51, -60, 80], [-3.59, -60, 80], [-4.3, -60, 80], [-4.52, -60, 80], [-5.66, -60, 60], [4.66, -60, 75]]) remaches(recta(f(x, a), f(x, b), 0.2));
  remaches(recta(f(2.2, 76.6), f(-3.4, 76.6), 0.4), 0.17); remaches(recta(lat(-0.25, 2.2), lat(-0.72, 2.2))); remaches(recta(lat(-1.4, 2.2), lat(-4.3, 2.4), 0.4)); remaches(recta(lat(3.1, 0.92), lat(2.1, 0.92), 0.4));
  const cierre = (x, y, giro = 0) => { const [, a] = lat(x, y); LADOS.forEach(M => he.mas('oscuro', new THREE.BoxGeometry(0.05, 0.02, 0.016), { marco: M.clone().multiply(sobre(x, a, 0.006)), rot: [0, 0, giro], ...SIN, relieve: 0 })); };
  const marco = (x, y, w, h) => contorno([lat(x + w / 2, y + h / 2), lat(x - w / 2, y + h / 2), lat(x - w / 2, y - h / 2), lat(x + w / 2, y - h / 2)], 0.04, 0.2, 1);
  for (const [x, y, w, h, k] of [[-1.98, 2.46, 0.44, 0.3, 'a'], [-2.2, 1.7, 0.66, 0.46, 'l'], [-3.15, 2.02, 0.4, 0.34, 'l'], [-4.0, 2.56, 0.4, 0.26, 'a'], [-5.2, 2.6, 0.42, 0.18, 'a'], [3.82, 1.62, 0.26, 0.36, 'l'], [1.94, 1.86, 0.17, 0.3, 'a']]) { linea(marco(x, y, w, h), 0.01, { cerrado: true }); for (const s of [-0.3, 0.3]) k === 'a' ? cierre(x + s * w, y - h / 2) : cierre(x - w / 2, y + s * h, Math.PI / 2); }
  const rejilla = (x, y, w, h, n) => { const [, a] = lat(x, y); LADOS.forEach(M => { const Q = M.clone().multiply(sobre(x, a)); caja('negro', [w, h, 0.008], [0, 0, 0.006], { marco: Q, ao: 0.3 }); for (let i = 0; i < n; i++) caja('grisClaro', [w, 0.014, 0.034], [0, -h / 2 + h * (i + 0.5) / n, 0.014], { marco: Q, rot: [0.7, 0, 0], tono: 0.6, bisel: 0 }); for (const s of [1, -1]) caja('grisClaro', [0.022, h + 0.03, 0.024], [s * w / 2, 0, 0.01], { marco: Q, tono: 0.5, bisel: 0 }); }); };
  rejilla(-3.12, 2.62, 0.46, 0.26, 5); rejilla(1.95, 2.42, 0.18, 0.2, 4);
  // Churretes: la lluvia arrastra la grasa hacia abajo y un poco hacia popa
  for (const [x, y, l, w] of [[-2.98, 2.48, 0.5, 0.03], [-3.1, 2.48, 0.72, 0.022], [-3.24, 2.48, 0.4, 0.035], [-1.9, 2.29, 0.42, 0.024], [-2.12, 2.29, 0.6, 0.018], [-2.42, 1.45, 0.34, 0.03], [-0.5, 2.66, 0.4, 0.02], [1.9, 2.3, 0.36, 0.018], [-3.9, 2.41, 0.4, 0.024]]) LADOS.forEach(M => cuerpo(moldura(recta(lat(x, y), lat(x - 0.07 * l, y - l), 0.22), [[-w / 2, 0.007], [w / 2, 0.007]]), { marco: M, tono: 0.84 }));
  { const Q = E.clone().multiply(sobre(-1.75, 90 * G)); caja('negro', [0.5, 0.42, 0.01], [0, 0, 0.012], { marco: Q, ao: 0.3 }); for (let i = 0; i < 6; i++) caja('grisClaro', [0.02, 0.42, 0.04], [-0.22 + i * 0.088, 0, 0.022], { marco: Q, rot: [0, 0.7, 0], tono: 0.5, bisel: 0 }); for (const s of [1, -1]) caja('grisClaro', [0.54, 0.025, 0.035], [0, s * 0.215, 0.014], { marco: Q, tono: 0.5, bisel: 0 }); } // salida del radiador de aceite
  // Marcas de salida de emergencia alrededor de las ventanas de la bodega: trazos sueltos, sin letras
  for (const [x, y, d] of [[0.69, 2.09, 0.024], [-1.06, 2.1, 0.002]]) for (const [a, b, r] of [[-0.42, 0.3, 1], [-0.42, -0.3, 1], [0.42, 0.3, 1], [0.42, -0.3, 1], [-0.2, 0.42, 0], [0.2, 0.42, 0], [-0.2, -0.42, 0], [0.2, -0.42, 0]]) { const k = d > 0.01 ? 1.1 : 1, [, q] = lat(x + a * k, y + b * k); LADOS.forEach(M => he.mas('amarillo', new THREE.PlaneGeometry(r ? 0.018 : 0.09, r ? 0.09 : 0.018), { marco: M.clone().multiply(sobre(x + a * k, q, d + 0.004)), ...SIN })); }
  // Junta del pliegue de la cola y lomo del eje del rotor de cola
  pon('grisClaro', moldura(Array.from({ length: 28 }, (_, i) => f(-4.4, i / 28 * 360 - 90)), LISTON(0.11, 0.022), true), { tono: 0.6 }); pon('grisClaro', moldura(recta(f(-4.5, 90), f(-7.05, 90), 0.6), [[-0.13, -0.01], [-0.09, 0.05], [0.09, 0.05], [0.13, -0.01]]), { tono: 0.46 });
  for (const x of [-4.9, -5.5, -6.1, -6.7]) caja('grisClaro', [0.03, 0.05, 0.25], [x, corte(x)[0] + 0.035, 0], { tono: 0.6 });
  for (const s of [1, -1]) for (const a of [-60, -25, 10, 45]) { const Q = E.clone().multiply(sobre(-4.4, (s > 0 ? a : 180 - a) * G, 0.02)); caja('oscuro', [0.16, 0.05, 0.035], [0, 0, 0.012], { marco: Q }); }

  // ── Góndolas de los motores: la boca vuelve hacia dentro y forma el conducto ──
  const NG = n2(18), GON = [[1.02, 3.35, 0.67, 0.215, 0.19], [1.11, 3.35, 0.67, 0.235, 0.21], [1.14, 3.35, 0.67, 0.255, 0.232], [1.11, 3.345, 0.67, 0.28, 0.258], [0.95, 3.32, 0.66, 0.318, 0.305], [0.6, 3.26, 0.645, 0.352, 0.37], [0, 3.21, 0.63, 0.37, 0.415], [-0.8, 3.2, 0.62, 0.37, 0.415], [-1.5, 3.2, 0.6, 0.35, 0.385], [-2.1, 3.19, 0.57, 0.3, 0.32], [-2.65, 3.07, 0.41, 0.22, 0.26], [-3.2, 2.88, 0.2, 0.12, 0.14]];
  const seccion = ([x, y, z, a, b]) => aro([x, y, z], [1, 0, 0], a, b, NG, 2.9);
  LADOS.forEach(M => cuerpo(manto(GON.map(seccion), { tapas: false }), { marco: M, matiz: (x, y, z, n, xm) => { const [t, , r] = tinte(x, y, z, n); return [t, mezcla(0.5, 1, paso(2.86, 3.12, y)) * mezcla(0.6, 1, paso(0.5, 0.75, Math.abs(z)) + paso(3.3, 3.5, y)), r]; } }));
  dos('oscuro', manto([[0.55, 3.33, 0.66, 0.16, 0.15], [0.8, 3.34, 0.665, 0.185, 0.17], [1.02, 3.35, 0.67, 0.215, 0.19]].map(seccion), { tapas: false, dentro: true }), { ao: 0.4 });
  LADOS.forEach(M => { const o = { marco: M }; cil('negro', 0.19, 0.02, [0.57, 3.33, 0.66], 'x', { ...o, seg: 14, ao: 0.3 }); cil('acero', 0.07, 0.3, [0.72, 3.335, 0.66], 'x', { ...o, r2: 0.02, ao: 0.6 }); for (let i = 0; i < 6; i++) caja('acero', [0.02, 0.12, 0.014], [0.7, 3.335 + 0.1 * Math.sin(i * 60 * G), 0.66 + 0.1 * Math.cos(i * 60 * G)], { ...o, rot: [(90 - i * 60) * G, 0, 0], ao: 0.45, bisel: 0 }); });
  // Juntas de las góndolas, cierres y rejilla de ventilación
  for (const x of [0.62, -0.35, -1.35]) { const i = GON.findIndex(q => q[0] <= x), t = (GON[i - 1][0] - x) / (GON[i - 1][0] - GON[i][0]), q = GON[i].map((v, k) => mezcla(GON[i - 1][k], v, t)); q[3] += 0.004; q[4] += 0.004; const c = aro([x, q[1], q[2]], [1, 0, 0], q[3], q[4], 26, 2.9).filter(p => p[1] > 2.95); let k = c.findIndex((p, j) => j && Math.hypot(p[1] - c[j - 1][1], p[2] - c[j - 1][2]) > 0.3); const orden = k > 0 ? [...c.slice(k), ...c.slice(0, k)] : c; dos('grisClaro', fleje(orden), { tono: 0.25 }); }
  LADOS.forEach(M => { for (const x of [0.35, -0.05, -0.6, -1.05]) caja('oscuro', [0.07, 0.03, 0.02], [x, 3.12, 0.998], { marco: M, bisel: 0 }); for (let i = 0; i < 5; i++) { caja('negro', [0.3, 0.02, 0.012], [-0.85, 3.26 + i * 0.045, 0.985 - i * 0.004], { marco: M, bisel: 0, ao: 0.3 }); } });
  // Escapes: tubo que se abre hacia fuera, quemado y hueco
  const ESC = [[[-1.75, 3.27, 0.72], [-1, 0.05, 0.3], 0.24], [[-2.05, 3.3, 0.83], [-1, 0.08, 0.45], 0.235], [[-2.28, 3.33, 0.96], [-1, 0.1, 0.65], 0.225], [[-2.46, 3.355, 1.1], [-1, 0.12, 0.8], 0.225]], hondo = [3, 2].map(i => aro(ESC[i][0], ESC[i][1], ESC[i][2] - 0.018, ESC[i][2] * 0.9 - 0.018, NG));
  dos('oscuro', manto(ESC.map(([c, d, r]) => aro(c, d, r, r * 0.9, NG)), { tapas: false }), { matiz: x => { const t = paso(-1.9, -2.45, x); return [mezcla(1.5, 0.75, t), 1, 1.1]; } }); dos('oxido', cordon(aro(ESC[3][0], ESC[3][1], 0.216, 0.193, NG), 0.012, { cerrado: true, lados: 4, arriba: ESC[3][1] }), { tono: 0.26 }); dos('grisClaro', cordon(aro(ESC[1][0], ESC[1][1], 0.24, 0.217, NG), 0.014, { cerrado: true, lados: 3, arriba: ESC[1][1] }), { tono: 0.35 });
  dos('negro', manto(hondo, { tapas: false, dentro: true }), { ao: 0.3 }); LADOS.forEach(M => { const [c, d] = ESC[2]; tubo('negro', [c.map((v, i) => v - d[i] * 0.03), c], 0.19, { marco: M, seg: 14, ao: 0.1 }); });

  // ── Barquillas del tren ──
  // Sección con el lomo inclinado hacia fuera, para que nazca del costado; la proa se redondea como un codo.
  const BAR = [[0.74, 0.06, 0.04], [0.71, 0.16, 0.09], [0.62, 0.25, 0.145], [0.44, 0.33, 0.195], [0.15, 0.38, 0.225], [-0.8, 0.38, 0.225], [-1.25, 0.31, 0.185], [-1.62, 0.19, 0.12], [-1.82, 0.06, 0.05]];
  const barquilla = ([x, a, b], mas = 0) => aro([x, 1.08, 1.17], [1, 0, 0], a + mas, b + mas, n2(18), 3.5).map(([q, y, z]) => [q, y + (y > 1.08 ? (y - 1.08) / 0.225 * 0.24 * Math.min(1, Math.max(0, (1.53 - z) / 0.36)) : 0), z]);
  LADOS.forEach(M => { cuerpo(manto(BAR.map(q => barquilla(q))), { marco: M, tono: 0.95 }); for (const x of [0.15, -0.8]) { const q = BAR.find(q => q[0] === x), a = barquilla(q, 0.005); pon('grisClaro', fleje(a, true), { marco: M, tono: 0.25 }); } });

  // ── Tren: ruedas principales de brazo arrastrado y morro de rueda doble ──
  const rueda = (x, y, z, R, w, marco) => {
    const r = R * 0.52, o = { marco, ...SIN }; he.torno('goma', [[r, -w * 0.42], [R * 0.72, -w * 0.5], [R * 0.94, -w * 0.4], [R, -w * 0.2], [R, w * 0.2], [R * 0.94, w * 0.4], [R * 0.72, w * 0.5], [r, w * 0.42]], [x, y, z], 'z', { ...o, seg: R > 0.35 ? 20 : 16 });
    he.torno('grisClaro', [[r, w * 0.42], [r * 0.9, w * 0.34], [r * 0.78, w * 0.2], [r * 0.45, w * 0.24], [r * 0.4, w * 0.44], [0, w * 0.46]], [x, y, z], 'z', { ...o, seg: 12 }); retoca(he, 0.72, 1); cil('oscuro', r * 0.96, 0.03, [x, y, z - w * 0.36], 'z', { marco, seg: 10 });
    for (let i = 0; i < 5; i++) cil('oscuro', r * 0.13, 0.03, [x + r * 0.62 * Math.cos(i * 72 * G), y + r * 0.62 * Math.sin(i * 72 * G), z + w * 0.24], 'z', { marco, seg: 5, abierto: true });
  };
  for (const M of LADOS) {
    const o = { marco: M }; rueda(-0.4, 0.41, 1.5, 0.42, 0.28, M); tubo('grisClaro', [[0.28, 0.98, 1.2], [-0.4, 0.42, 1.2]], 0.075, { ...o, seg: 10 }); cil('acero', 0.055, 0.3, [-0.4, 0.42, 1.3], 'z', o); cil('grisClaro', 0.1, 0.16, [-0.4, 0.42, 1.2], 'z', o);
    tubo('grisClaro', [[-0.62, 1.05, 1.2], [-0.52, 0.74, 1.2]], 0.075, { ...o, seg: 10 }); tubo('acero', [[-0.52, 0.76, 1.2], [-0.42, 0.48, 1.2]], 0.045, { ...o, seg: 8 }); tubo('goma', [[0.2, 0.98, 1.29], [-0.16, 0.66, 1.29], [-0.36, 0.48, 1.29]], 0.014, { ...o, seg: 4 });
    caja('grisClaro', [0.7, 0.3, 0.025], [-0.25, 0.8, 1.02], { ...o, rot: [0.1, 0, 0], ao: 0.8 }); rueda(3.2, 0.29, 0.2, 0.3, 0.17, M); caja('grisClaro', [0.8, 0.34, 0.02], [3.25, 0.56, 0.3], { ...o, rot: [-0.25, 0, 0], ao: 0.8, tono: 0.62 });
    // Calzos y trincas: posado en el buque va siempre amarrado. Se cortan con la cubierta, para que no queden en el aire en la vista interior
    const oc = { marco: M, corta: true }; for (const s of [1, -1]) { he.poliedro('amarillo', [[0, 0, -0.13], [0.17, 0, -0.13], [0.17, 0, 0.13], [0, 0, 0.13], [0.012, 0.12, -0.13], [0.04, 0.12, -0.13], [0.04, 0.12, 0.13], [0.012, 0.12, 0.13]], CARAS_CAJA, { marco: M, pos: [-0.4 + s * 0.27, 0, 1.5], rot: [0, s > 0 ? 0 : Math.PI, 0], bisel: 0.01, ...SIN, relieve: 0, corta: true }); retoca(he, 0.38, 1.3, null, false, true); }
    for (const [a, b] of [[[1.72, 1.3, 1.17], [4.8, 0.02, 2.9]], [[1.72, 1.3, 1.17], [1.9, 0.02, 2.9]], [[-2.5, 1.5, 1.07], [-3.9, 0.02, 2.9]]]) { const m = k => a.map((v, i) => mezcla(v, b[i], k) - (i === 1 ? 0.12 * k * (1 - k) : 0)); pon('cabo', cordon([a, m(0.33), m(0.66), b], 0.015, { alto: 0.005, lados: 4 }), { ...oc, tono: 0.2 }); caja('acero', [0.16, 0.05, 0.06], m(0.7), { ...oc, rot: [0, Math.atan2(a[2] - b[2], b[0] - a[0]), 0], tono: 0.35 }); cil('oscuro', 0.055, 0.03, b, 'y', { ...oc, seg: 8 }); cil('acero', 0.03, 0.05, a, 'z', { ...o, seg: 8, tono: 0.5 }); }
  }
  cil('grisClaro', 0.085, 0.5, [3.22, 0.62, 0], 'y', { seg: 12 }); cil('acero', 0.055, 0.24, [3.21, 0.36, 0], 'y'); cil('acero', 0.045, 0.42, [3.2, 0.3, 0], 'z'); tubo('grisClaro', [[3.28, 0.5, 0], [3.42, 0.42, 0], [3.26, 0.33, 0]], 0.022); tubo('grisClaro', [[3.2, 0.62, 0], [2.7, 0.76, 0]], 0.04, { seg: 8 });
  cil('grisClaro', 0.07, 0.4, [0.7, 0.55, 0], 'y'); cil('acero', 0.045, 0.4, [0.7, 0.2, 0], 'y'); // arpón: se agarra a la rejilla de la cubierta

  // ── Deriva, carenado de la transmisión de cola y estabilizador ──
  const DE = [[2.52, -7.3, -8.84, 0.09], [2.62, -6.6, -8.95, 0.13], [2.86, -6.85, -9.0, 0.13], [3.1, -7.32, -9.04, 0.125], [3.45, -7.66, -9.1, 0.115], [3.9, -7.9, -9.17, 0.1], [4.4, -8.14, -9.25, 0.085], [4.8, -8.34, -9.32, 0.075], [4.96, -8.46, -9.35, 0.06], [5.03, -8.62, -9.34, 0.03]], perfilEn = t => ALA.map(([c, h]) => [c, h * t]);
  cuerpo(manto(DE.map(([y, a, b, t]) => perfilEn(t).map(([c, h]) => [mezcla(a, b, c), y, h]))), { tono: 1.25, silueta: manto([DE[0], DE[4], DE[8]].map(([y, a, b, t]) => [[a, y, 0], [b, y, t], [b, y, -t]])) });
  cuerpo(manto([[-8.25, 0.03, 0.02], [-8.4, 0.12, 0.09], [-8.62, 0.18, 0.13], [-8.9, 0.2, 0.15], [-9.2, 0.17, 0.12], [-9.42, 0.1, 0.07], [-9.5, 0.03, 0.02]].map(([x, b, a]) => aro([x, 4.7, -0.02], [1, 0, 0], a, b, n2(14)))), { tono: 1.05 });
  cuerpo(manto([[-8.86, 0.155, 0.185], [-8.98, 0.13, 0.155], [-9.04, 0.05, 0.06]].map(([x, a, b]) => aro([x, 2.64, 0], [1, 0, 0], a, b, n2(12)))));
  LADOS.forEach(M => {
    cuerpo(manto([[0.05, -7.25, -8.1, 0.06, 2.78], [0.5, -7.3, -8.08, 0.052, 2.8], [1.0, -7.37, -8.05, 0.044, 2.82], [1.28, -7.42, -8.03, 0.038, 2.83]].map(([z, a, b, t, y]) => perfilEn(t).map(([c, h]) => [mezcla(a, b, c), y + h, z]))), { marco: M, tono: 1.2 });
    cuerpo(manto([[2.42, -7.62, -8.18, 0.012], [2.5, -7.5, -8.2, 0.022], [2.85, -7.38, -8.2, 0.026], [3.15, -7.6, -8.28, 0.022], [3.32, -7.78, -8.33, 0.012]].map(([y, a, b, t]) => perfilEn(t).map(([c, h]) => [mezcla(a, b, c), y, 1.3 + h]))), { marco: M, tono: 1.1 });
    for (const [x, y] of [[-8.2, 2.62], [-8.22, 2.95], [-8.3, 3.2]]) tubo('negro', [[x, y, 1.3], [x - 0.14, y, 1.3]], 0.005, { marco: M, seg: 3 }); // descargadores de electricidad
    pon('grisClaro', cordon([[-8.55, 2.7, 0.128], [-8.66, 3.4, 0.1], [-8.82, 4.3, 0.076]], 0.006, { lados: 3 }), { marco: M, tono: 0.3 }); pon('grisClaro', cordon([[-7.86, 3.4, 0.1], [-8.2, 3.4, 0.121], [-8.66, 3.4, 0.1]], 0.006, { lados: 3 }), { marco: M, tono: 0.3 }); caja('oscuro', [0.5, 0.008, 0.008], [-7.75, 2.875, 0.8], { marco: M, bisel: 0 });
  });
  for (const [y, x] of [[3.4, -9.1], [3.8, -9.16], [4.2, -9.22]]) tubo('negro', [[x, y, 0], [x - 0.15, y, 0]], 0.005, { seg: 3 });
  tubo('acero', [[-8.0, 2.36, 0], [-8.75, 2.16, 0], [-8.95, 2.2, 0]], 0.022); // patín de cola

  // ── Equipo de fuera ──
  // Limpiaparabrisas, cortacables, tomas de presión y antenas
  LADOS.forEach(M => {
    const w = [[4.1, 78], [3.86, 73], [3.6, 67]].map(([x, a], i) => en(x, a * G, 0.03 + (i === 1) * 0.015).p.toArray()), h = [[3.9, 60], [3.66, 66], [3.4, 73]].map(([x, a]) => en(x, a * G, 0.032).p.toArray()); tubo('negro', w, 0.011, { marco: M, seg: 5 }); pon('negro', cordon(h, 0.012, { lados: 4 }), { marco: M }); caja('negro', [0.09, 0.06, 0.06], w[0], { marco: M });
    const [px, py, pz] = S(4.34, 22 * G); tubo('grisClaro', [[px, py, pz], [px + 0.02, py + 0.02, pz + 0.15]], 0.018, { marco: M }); tubo('acero', [[px + 0.0, py + 0.02, pz + 0.15], [px + 0.34, py + 0.02, pz + 0.15]], 0.013, { marco: M });
    for (const [x, a, q] of [[4.32, -2, 0.1], [-3.9, -8, 0.085]]) { he.torno('grisClaro', [[q * 1.25, 0], [q, 0.025], [q * 0.66, 0.08], [0, 0.1]], [0, 0, 0], 'z', { marco: M.clone().multiply(sobre(x, a * G)), seg: 14, ...SIN }); retoca(he, 0.5, 1); }
  });
  const sable = (x, y, z, h, c, pie = 1, tono = 0.5) => { he.poliedro('grisClaro', [[-c / 2, 0, -0.018], [c / 2, 0, -0.018], [c / 2, 0, 0.018], [-c / 2, 0, 0.018], [-c * 0.75, h * pie, -0.006], [-c * 0.1, h * pie, -0.006], [-c * 0.1, h * pie, 0.006], [-c * 0.75, h * pie, 0.006]], CARAS_CAJA, { marco: E, pos: [x, y, z], bisel: 0.004, ...SIN, relieve: 0 }); retoca(he, tono, 1); };
  sable(-3.05, 3.36, 0, 0.42, 0.26); sable(2.35, 3.02, 0, 0.3, 0.16, 1, 0.35); sable(1.9, 0.67, 0.25, 0.3, 0.24, -1); sable(-2.0, 0.78, -0.2, 0.3, 0.22, -1); sable(-6.1, 2.15, 0, 0.32, 0.26, -1);
  he.poliedro('oscuro', [[2.72, 2.95, -0.015], [3.08, 2.82, -0.015], [3.08, 2.82, 0.015], [2.72, 2.95, 0.015], [3.06, 3.2, -0.006], [3.12, 3.2, -0.006], [3.12, 3.2, 0.006], [3.06, 3.2, 0.006]], CARAS_CAJA, { marco: E, bisel: 0, ...SIN, relieve: 0 }); // cortacables
  he.torno('blanco', [[0.09, 0], [0.09, 0.025], [0.06, 0.05], [0, 0.055]], [2.62, 2.985, 0], 'y', { marco: E, seg: 14, ...SIN }); retoca(he, 0.6, 1);
  tubo('goma', [[-4.75, 2.62, 0.62], [-5.9, 2.63, 0.56], [-7.05, 2.66, 0.5]], 0.008, { seg: 4 }); for (const [x, z] of [[-4.75, 0.62], [-5.9, 0.56], [-7.05, 0.5]]) tubo('grisClaro', [[x, 2.6, corte(x)[2] * 0.95], [x, 2.62 + (x + 4.75) * -0.017, z]], 0.014);
  // Asideros del techo, para el mecánico
  LADOS.forEach(M => { for (const x of [2.0, -2.9]) { const p = [0, 0.4].map(q => en(x - q, 74 * G, 0).p.toArray()), h = p.map(([a, b, c]) => [a, b + 0.11, c + 0.03]); tubo('grisClaro', [p[0], h[0], h[1], p[1]], 0.013, { marco: M }); } });
  // Torreta de sensores bajo el morro
  cil('grisClaro', 0.15, 0.16, [4.56, 0.84, 0], 'y', { seg: 16, tono: 0.7 }); he.torno('grisClaro', [[0, -0.2], [0.09, -0.18], [0.16, -0.115], [0.195, -0.03], [0.195, 0.06], [0.165, 0.13], [0.11, 0.16]], [4.56, 0.62, 0], 'y', { marco: E, seg: 20, ...SIN }); retoca(he, 0.42, 0.8); for (const s of [1, -1]) cil('oscuro', 0.1, 0.03, [4.56, 0.64, s * 0.19], 'z', { seg: 14 });
  for (const [z, y, r] of [[0.06, 0.65, 0.055], [-0.07, 0.63, 0.04], [0.0, 0.54, 0.035]]) { cil('negro', r + 0.012, 0.05, [4.725, y, z], 'x', { seg: 12 }); he.cil('vidrio', r, 0.01, [4.752, y, z], 'x', { marco: E, seg: 10, ...SIN }); }
  // Faro de aterrizaje y foco de búsqueda
  LADOS.forEach(M => { cil('grisClaro', 0.085, 0.1, [3.7, 0.7, 0.5], 'x', { marco: M, seg: 12, tono: 0.7 }); pon('blanco', new THREE.CircleGeometry(0.07, 12), { marco: M, pos: [3.752, 0.7, 0.5], rot: [0, Math.PI / 2, 0], tono: 0.8, rug: 0.25 }); });
  // Grúa de rescate, solo a estribor: brazo, carenado del tambor, cable y gancho
  he.poliedro('grisClaro', [[0.3, 2.84, 0.95], [1.05, 2.84, 0.95], [1.05, 2.96, 1.5], [0.3, 2.96, 1.5], [0.3, 3.14, 0.95], [1.05, 3.14, 0.95], [1.05, 3.08, 1.5], [0.3, 3.08, 1.5]], CARAS_CAJA, { marco: E, bisel: 0.03, ...SIN, relieve: 0 }); retoca(he, 0.6, 1);
  pon('grisClaro', manto([[1.5, 0.05, 0.06], [1.48, 0.095, 0.11], [1.4, 0.13, 0.145], [1.12, 0.14, 0.16], [0.6, 0.14, 0.16], [0.52, 0.125, 0.145], [0.48, 0.07, 0.09]].map(([x, a, b]) => aro([x, 3.0 - 0.05 * paso(1.1, 1.5, x), 1.5], [1, 0, 0], a, b, n2(16), 4))), { tono: 0.34 }); cil('oscuro', 0.05, 0.1, [1.4, 2.8, 1.52], 'y', { r2: 0.07 }); for (const x of [1.12, 0.62]) pon('grisClaro', cordon(aro([x, 3.0, 1.5], [1, 0, 0], 0.142, 0.162, n2(16), 4), 0.008, { cerrado: true, lados: 3, arriba: [1, 0, 0] }), { tono: 0.6 });
  tubo('acero', [[1.4, 2.88, 1.52], [1.4, 2.56, 1.52]], 0.007, { seg: 5 }); cil('amarillo', 0.045, 0.1, [1.4, 2.6, 1.52], 'y', { r2: 0.03 }); pon('acero', cordon([[1.4, 2.55, 1.52], [1.4, 2.5, 1.52], [1.44, 2.45, 1.52], [1.4, 2.41, 1.52], [1.355, 2.45, 1.52]], 0.011, { lados: 5, arriba: [0, 0, 1] }), { tono: 0.7 });
  // Luces: de situación en las barquillas y anticolisión en la deriva y la panza
  he.cil('luzVerde', 0.028, 0.08, [0.33, 1.12, 1.52], 'x', { marco: E, seg: 8, ...SIN }); he.cil('luzRoja', 0.028, 0.08, [0.33, 1.12, 1.52], 'x', { marco: B, seg: 8, ...SIN }); he.cil('luzRoja', 0.06, 0.09, [-8.98, 5.07, 0], 'y', { marco: E, seg: 10, r2: 0.04, ...SIN }); cil('oscuro', 0.07, 0.05, [-8.98, 5.02, 0], 'y'); he.cil('luzRoja', 0.05, 0.07, [-1.2, 0.63, 0], 'y', { marco: E, seg: 8, ...SIN }); cil('blanco', 0.03, 0.07, [-9.25, 4.3, 0], 'x', { seg: 8 });

  // ── Mástil del rotor y plato fijo ──
  cuerpo(manto([[3.8, 0.42, 0.48], [3.9, 0.37, 0.41], [3.97, 0.32, 0.35], [4.0, 0.29, 0.3]].map(([y, a, b]) => aro([0.7, y, 0], [0, 1, 0], a, b, 20)))); cil('oscuro', 0.17, 0.22, [0.7, 4.05, 0], 'y', { seg: 16 }); for (let i = 0; i < 3; i++) { const a = (i * 120 + 30) * G; tubo('acero', [[0.7 + 0.24 * Math.cos(a), 3.94, 0.24 * Math.sin(a)], [0.7 + 0.3 * Math.cos(a), 4.1, 0.3 * Math.sin(a)]], 0.03, { seg: 8 }); }
  g.helicoptero = he.fin();
  // Rótulos: indicativo, nombre del buque y avisos, y el hollín que dejan los escapes
  { const c = new Calcos(); for (const s of [1, -1]) {
    const piel = (x, y) => { const p = S(...lat(x, y)); return [hx + p[0], hy + p[1], s * p[2]]; }, o = { lado: s, separa: 0.008 };
    c.pegar('helicoptero', piel, -5.25, 2.52, 1.75, 0.34, o).pegar('indicativo', piel, -3.3, 2.3, 0.66, 0.42, o).pegar('indicativo', piel, 3.62, 1.05, 0.42, 0.26, o).pegar('aviso', piel, -7.35, 2.62, 1.15, 0.11, o).pegar('noPisar', piel, -2.5, 1.55, 0.42, 0.07, o);
  } g.helicoptero.add(c.fin('helicoptero', false)); }

  // ── Rotor principal: cabeza de cuatro brazos, plato oscilante y palas algo caídas por su peso ──
  const rot = P('helicoptero'), giro = a => new THREE.Matrix4().makeRotationY(-a), R0 = { p: rot, marco: null };
  cil('acero', 0.125, 0.62, [0, -0.32, 0], 'y', { ...R0, seg: 16, tono: 0.45 }); const plato = (mat, perfil, tono, seg = 20) => { rot.torno(mat, perfil, [0, 0, 0], 'y', { ...SIN, seg, relieve: 0 }); retoca(rot, tono, 1); };
  plato('acero', [[0.14, -0.5], [0.33, -0.49], [0.36, -0.46], [0.36, -0.41], [0.31, -0.38], [0.14, -0.37]], 0.45); plato('oscuro', [[0.14, -0.6], [0.3, -0.59], [0.31, -0.52], [0.14, -0.51]], 1); plato('oscuro', [[0, -0.2], [0.2, -0.19], [0.31, -0.13], [0.33, -0.08], [0.33, 0.07], [0.27, 0.12], [0.2, 0.13], [0.17, 0.2], [0, 0.2]], 1.15);
  plato('grisClaro', [[0.5, 0.2], [0.5, 0.215], [0.46, 0.25], [0.32, 0.3], [0.16, 0.33], [0, 0.335]], 0.5, 24); plato('negro', [[0, 0.24], [0.34, 0.235], [0.5, 0.2]].reverse(), 1, 24);
  const palaDe = (EST, dz) => EST.map(([r, c, t, tw, zo, y]) => ALA.map(([k, h]) => { const z = (k - 0.27) * c, v = h * t, a = tw * G; return dz ? [r, z * -Math.cos(a) + v * Math.sin(a) + zo, dz + v * Math.cos(a) + z * Math.sin(a)] : [r, y + v * Math.cos(a) - z * Math.sin(a), z * Math.cos(a) + v * Math.sin(a) + zo]; }));
  const PALA = [[0.95, 0.15, 0.05, 7, 0, 0], [1.25, 0.17, 0.045, 7, 0, 0], [1.6, 0.34, 0.034, 6.5, 0.01, 0], [1.95, 0.45, 0.03, 6, 0.02, 0], [3.0, 0.46, 0.029, 4.5, 0.02, 0], [4.1, 0.46, 0.028, 3, 0.02, 0], [5.4, 0.46, 0.028, 1.2, 0.02, 0], [6.75, 0.45, 0.025, -0.5, 0.03, 0], [7.05, 0.39, 0.021, -0.8, 0.09, 0], [7.26, 0.3, 0.016, -1, 0.18, 0], [7.4, 0.17, 0.009, -1, 0.29, 0]].map(q => [...q.slice(0, 5), 0.02 - 0.46 * ((q[0] - 0.9) / 6.5) ** 2]);
  const vestir = (p, secs, M, corteP) => { // chapa de ataque metálica, pala oscura y punta marcada
    const cuerpoP = secs.slice(0, corteP + 1), punta = secs.slice(corteP);
    pon('oscuro', manto(cuerpoP), { p, marco: M, tono: 0.85 }); pon(p === rot ? 'amarillo' : 'rojo', manto(punta), { p, marco: M, tono: 0.3, rug: 1.4 });
  };
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.5, M = giro(a), o = { p: rot, marco: M }; vestir(rot, palaDe(PALA, 0), M, 9);
    caja('oscuro', [0.42, 0.13, 0.2], [0.42, 0, 0], { ...o, tono: 1.1 }); for (const x of [0.6, 0.65, 0.7]) cil('goma', 0.115, 0.034, [x, 0, 0], 'x', { ...o, seg: 10 }); for (const y of [0.068, -0.068]) caja('oscuro', [0.52, 0.034, 0.19], [0.94, y, 0], { ...o, tono: 0.9 }); for (const [x, z] of [[1.02, 0.05], [1.02, -0.05], [1.13, 0]]) cil('acero', 0.026, 0.2, [x, 0, z], 'y', { ...o, seg: 8, tono: 0.6 });
    cil('grisClaro', 0.05, 0.3, [0.5, 0.02, 0.2], 'x', { ...o, seg: 10, tono: 0.5, rot: [0, 0.14, -Math.PI / 2] }); tubo('acero', [[0.62, 0.02, 0.185], [0.86, 0.02, 0.13]], 0.02, o); cil('amarillo', 0.053, 0.025, [0.6, 0.02, 0.187], 'x', { ...o, seg: 10, rot: [0, 0.14, -Math.PI / 2] }); // amortiguador
    caja('oscuro', [0.09, 0.06, 0.24], [0.76, -0.05, -0.18], o); tubo('acero', [[0.76, -0.06, -0.27], [0.34, -0.44, -0.2]], 0.02, o); pon('goma', cordon([[0.24, 0.17, 0.06], [0.5, 0.2, 0.07], [0.8, 0.15, 0.06], [1.15, 0.06, 0.03]], 0.012, { lados: 4 }), o); cil('oscuro', 0.025, 0.14, [0.27, 0.17, 0], 'y', { ...o, seg: 6 });
  }
  const rg = rot.fin(); rg.position.set(hx + 0.7, hy + 4.6, 0); rg.name = 'rotor'; g.helicoptero.add(rg);

  // ── Rotor de cola ──
  const rc = P('helicoptero'), PC = [[0.2, 0.07, 0.022, 12, 0, 0], [0.3, 0.1, 0.02, 12, 0, 0], [0.42, 0.19, 0.014, 11, 0, 0], [0.94, 0.2, 0.011, 7, 0, 0], [1.05, 0.18, 0.009, 6, -0.008, 0], [1.1, 0.12, 0.005, 6, -0.025, 0]], C0 = { p: rc, marco: null };
  cil('acero', 0.06, 0.34, [0, 0, 0.03], 'z', { ...C0, seg: 12, tono: 0.5 }); cil('oscuro', 0.12, 0.07, [0, 0, 0.09], 'z', { ...C0, seg: 14 }); cil('grisClaro', 0.05, 0.05, [0, 0, 0.215], 'z', { ...C0, tono: 0.6 });
  for (let i = 0; i < 4; i++) { const M = new THREE.Matrix4().makeRotationZ(i * Math.PI / 2), o = { p: rc, marco: M }; vestir(rc, palaDe(PC, 0.09), M, 3); caja('oscuro', [0.2, 0.07, 0.05], [0.17, 0, 0.09], o); caja('acero', [0.13, 0.028, 0.018], [0.07, 0, 0.18], { ...o, tono: 0.6 }); tubo('acero', [[0.13, 0, 0.18], [0.2, 0.06, 0.11]], 0.009, { ...o, seg: 5 }); }
  const rcg = rc.fin(); rcg.position.set(hx - 8.9, hy + 4.7, 0.2); rcg.name = 'rotor-cola'; g.helicoptero.add(rcg);
  return g;
}
