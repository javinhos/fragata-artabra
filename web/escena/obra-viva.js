// Lo que va bajo el agua: timones, aletas, ejes, hélices y sónar de casco.
import * as THREE from 'three';
import { caras, marcoEn, piel } from './constructor.js';
import { mediaManga, quilla } from './casco.js';
import { Pintura, TINTA } from './materiales.js';

const { PI, sin, cos, atan, max, min, exp, sqrt } = Math, SIN = { silueta: null }, LISO = { silueta: null, relieve: 0 };
const V = q => new THREE.Vector3(...q), lim = (v, a = 0, b = 1) => min(b, max(a, v)), mezcla = (a, b, t) => a + (b - a) * t;
const suave = t => { t = lim(t); return t * t * (3 - 2 * t); };
// Máximo de dos curvas con el rincón redondeado: así se funden dos formas.
const funde = (a, b, k) => (a + b + sqrt((a - b) ** 2 + k * k)) / 2;

// Perfil de ala: medio grueso (1 en el punto más ancho) según lo que se avanza desde el borde de ataque.
const grueso = u => 2 * (1.4845 * sqrt(u) - 0.63 * u - 1.758 * u * u + 1.4215 * u ** 3 - 0.518 * u ** 4);
// Contorno de ese perfil: 2n puntos [avance de 0 a 1, medio grueso con signo], más juntos en los dos bordes.
const contorno = n => Array.from({ length: 2 * n }, (_, k) => { const a = k / n * PI, u = (1 - cos(a)) / 2; return [u, a > PI ? -grueso(u) : grueso(u)]; });
// Ala entre estaciones { o: centro, c: cuerda, g: grueso }. E: hacia dónde crece; el borde de ataque mira a proa.
function ala(estaciones, E, n = 8) {
  const e = V(E).normalize(), S = new THREE.Vector3(1, 0, 0), N = S.clone().cross(e).normalize(), C = contorno(n);
  return estaciones.map(({ o, c, g }) => C.map(([u, y]) => V(o).addScaledVector(S, (0.5 - u) * c).addScaledVector(N, y * g / 2).toArray()));
}

// Avanza desde p en la dirección d hasta tocar la chapa del casco; `mete` es lo que se hunde en ella.
const enCasco = ([x, y, z]) => y > quilla(x) && Math.abs(z) < mediaManga(x, y);
function hastaCasco(p, d, mete = 0.06, lejos = 6) {
  const u = V(d).normalize(), q = t => V(p).addScaledVector(u, t).toArray(); let a = 0, b = 0;
  while (b < lejos && !enCasco(q(b))) { a = b; b += 0.1; } for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (enCasco(q(m))) b = m; else a = m; }
  return q(b + mete);
}
// Faldón: sube el contorno p hasta la chapa, abriéndose un poco al llegar, como un cordón de acuerdo.
function faldon(borde, d, abre = 0.16, pasos = [0, 0.5, 0.8, 1]) {
  const c = borde.reduce((a, q) => a.add(V(q)), V([0, 0, 0])).divideScalar(borde.length);
  return pasos.map(k => borde.map(q => { const f = V(q).sub(c), p = V(q).addScaledVector(f.normalize(), abre * k ** 3).toArray(), t = hastaCasco(p, d); return p.map((v, i) => mezcla(v, t[i], k)); }));
}
// Ánodo de zinc: la pastilla que se deja comer por el agua salada para que no se coma el casco.
const ANODO = (() => { const a = 0.15, b = 0.045, h = 0.035, v = [[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0], [-a * 0.72, -b * 0.55, h], [a * 0.72, -b * 0.55, h], [a * 0.72, b * 0.55, h], [-a * 0.72, b * 0.55, h]]; return caras(v, [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]); })();
// Tapón de rosca, a ras de la chapa, y cabeza de tornillo con el eje en Y.
const TAPON = new THREE.CircleGeometry(0.028, 5), TORNILLO = (() => { const n = 6, v = []; for (const y of [0, 1]) for (let i = 0; i < n; i++) v.push([sin(i / n * 2 * PI) * (1 - y * 0.12), y, cos(i / n * 2 * PI) * (1 - y * 0.12)]); return caras(v, [[6, 7, 8, 9, 10, 11], ...[0, 1, 2, 3, 4, 5].map(i => [i, (i + 1) % n, n + (i + 1) % n, n + i])]); })();
// El rojo de estas piezas lleva la misma pintura que el casco, con sus manchas: así no se nota dónde empalman con la chapa.
// «desarrollo» da la segunda coordenada de la textura (la primera es x): ha de ser continua para que las manchas no se corten.
function comoCasco(grupo, desarrollo) {
  const [R, G] = TINTA.minio.color;
  for (const o of [...grupo.children]) {
    const A = o.geometry.attributes, c = A.aColor?.array, rojo = [], resto = []; if (!c) continue;
    for (let i = 0, p = A.position.array; i < A.position.count; i++) { A.uv.array[i * 2] = p[i * 3]; A.uv.array[i * 2 + 1] = desarrollo(p[i * 3 + 1], Math.abs(p[i * 3 + 2])); }
    for (let i = 0; i < A.position.count; i += 3) (c[i * 4] === R && c[i * 4 + 1] === G ? rojo : resto).push(i, i + 1, i + 2);
    const parte = l => { const g = new THREE.BufferGeometry(); for (const k in A) { const { array, itemSize: n, normalized } = A[k], d = new array.constructor(l.length * n); l.forEach((v, i) => { for (let j = 0; j < n; j++) d[i * n + j] = array[v * n + j]; }); g.setAttribute(k, new THREE.BufferAttribute(d, n, normalized)); } return g; };
    if (!rojo.length || !resto.length) continue;
    const m = new THREE.Mesh(parte(rojo), new Pintura({ color: '#ffffff', marcas: { CASCO: 1 } })); m.userData = { ...o.userData, sinBordes: true }; m.castShadow = m.receiveShadow = true; o.geometry = parte(resto); grupo.add(m);
  }
  return grupo;
}
// Pátina: el bronce que trabaja en el mar es mate y va del dorado al pardo, sin brillo de adorno.
const ruido = (x, y, z) => 0.5 + 0.25 * (sin(x * 2.1 + 1.7 * sin(y * 1.3 + z)) + sin(y * 2.9 + x * 0.8 + 1.9 * sin(z * 1.7 + x * 1.1)));
function patina(grupo) {
  for (const { geometry: { attributes: { position: { array: p }, aColor: { array: c }, aSup: { array: u } } } } of grupo.children) for (let i = 0; i < p.length / 3; i++) {
    const k = suave(ruido(p[i * 3] * 1.7, p[i * 3 + 1] * 1.5, p[i * 3 + 2] * 1.5)); [176, 132, 82].forEach((v, j) => { c[i * 4 + j] = mezcla(v, [124, 98, 70][j], k); }); u[i * 4] = mezcla(92, 128, k); u[i * 4 + 1] = 190;
  }
  return grupo;
}
const rotX = a => new THREE.Matrix4().makeRotationX(a);

export function crearObraViva(P) {
  const g = {};

  // ── Timones: pala de perfil de ala que cuelga de una limera carenada contra el casco ──
  const ti = P('timones');
  ti.dosBandas(s => {
    const Z = s * 3.8, Y0 = -4.9, Y1 = -1.66, est = y => { const k = (y - Y0) / (Y1 - Y0); return { o: [mezcla(-66.25, -66.2, k), y, Z], c: mezcla(2.7, 3.36, k), g: mezcla(0.32, 0.54, k) }; };
    const talon = [[0, 0.62, 0.12], [0.035, 0.9, 0.62], [0.11, 1, 1]].map(([d, c, a]) => { const e = est(Y0 + d); return { o: e.o, c: e.c * mezcla(1, c, 0.35), g: e.g * a }; });
    ti.mas('minio', piel(ala([...talon, est(-3.8), est(-2.7), est(Y1 - 0.05), { ...est(Y1), g: 0.49 }], [0, 1, 0])));
    // Limera: el zócalo fijo del que cuelga la pala; entre los dos queda una rendija donde asoma la mecha.
    const borde = ala([{ o: [-65.86, Y1 + 0.05, Z], c: 2.8, g: 0.66 }], [0, 1, 0])[0];
    ti.mas('minio', piel(faldon(borde, [0, 1, 0])), LISO);
    ti.cil('oscuro', 0.2, 0.2, [-65.8, Y1, Z], 'y', { ...SIN, seg: 12, abierto: true, ao: 0.4 }); ti.cil('acero', 0.2, 1.7, [-65.8, -0.45, Z], 'y', { seg: 12, bisel: 0 });
    for (const l of [1, -1]) {
      const cara = (x, y) => { const e = est(y); return [x, y, Z + l * grueso(lim(0.5 - (x - e.o[0]) / e.c)) * e.g / 2]; }, en = (x, y, d = 0) => marcoEn(cara, l, x, y, d);
      for (const [x, y] of [[-65.35, -2.05], [-67.1, -2.05], [-65.4, -4.5], [-66.95, -4.5]]) ti.mas('cinc', ANODO, { ...LISO, ao: 0.5, marco: en(x, y) });
      // Registro de la tuerca de la mecha y tapones de izado
      ti.caja('minio', [0.62, 0.8, 0.03], [0, 0, 0], { ...LISO, bisel: 0, marco: en(-65.95, -2.75) });
      for (const [a, b] of [[-0.25, -0.34], [0.25, -0.34], [-0.25, 0.34], [0.25, 0.34]]) ti.mas('oscuro', TAPON, { ...LISO, pos: [a, b, 0.017], marco: en(-65.95, -2.75) });
    }
  });
  g.timones = comoCasco(ti.fin(), y => y);

  // ── Aletas estabilizadoras ──
  const al = P('aletas');
  al.dosBandas(s => {
    const E = [0, -sin(0.72), s * cos(0.72)], O = [1, -3.55, s * 7.2], est = (t, x, c, gr) => ({ o: [1 + x, O[1] + E[1] * t, O[2] + E[2] * t], c, g: gr });
    const plan = t => { const k = t / 3.5; return est(t, mezcla(0, -0.2, k), mezcla(3.2, 2.2, k), mezcla(0.5, 0.24, k)); }, punta = (t, c, gr) => { const e = plan(t); return { ...e, c: e.c * c, g: e.g * gr }; };
    al.mas('minio', piel(ala([punta(0.7, 0.99, 0.86), plan(0.73), plan(1.6), plan(2.5), plan(3.36), punta(3.45, 0.985, 0.72), punta(3.5, 0.94, 0.16)], E)));
    // Zócalo: la peana carenada por la que el eje de la aleta sale del casco
    al.mas('minio', piel(faldon(ala([est(0.63, 0, 3.44, 0.7)], E, 10)[0], E.map(v => -v), 0.2).reverse()), LISO);
    const M = new THREE.Matrix4().makeRotationX(s * 0.72).setPosition(...O);
    al.cil('oscuro', 0.17, 0.12, [0.1, 0, s * 0.67], 'z', { ...SIN, seg: 10, abierto: true, ao: 0.5, marco: M });
    for (const l of [1, -1]) for (const [x, z, gr] of [[0.6, 1.3, 0.21], [-0.75, 2.7, 0.09]]) al.mas('cinc', ANODO, { ...LISO, ao: 0.5, pos: [x, l * gr, s * z], rot: [-l * PI / 2, 0, 0], marco: M });
    // Por dentro: la caja del mando y el cilindro que la gira
    al.caja('maquina', [1.3, 0.8, 0.8], [1, -3.4, s * 6.5], { bisel: 0, corta: true }); al.cil('maquina2', 0.24, 1.5, [1.05, -2.86, s * 6.4], 'x', { ...SIN, seg: 10, bisel: 0, corta: true });
  });
  g.aletas = comoCasco(al.fin(), (y, z) => (y - z) * 0.72);

  // ── Líneas de ejes: del motor a la bocina, el arbotante en V y el guardacabos ──
  const ej = P('ejes');
  ej.dosBandas(s => {
    const A = V([-17, -2.05, s * 3.6]), B = V([-61.2, -4.1, s * 3.8]), X = A.clone().sub(B).normalize(), Zs = X.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), en = x => A.clone().lerp(B, (-17 - x) / 44.2).toArray();
    const M = x => new THREE.Matrix4().makeBasis(X, Zs.clone().cross(X), Zs).setPosition(...en(x)), giro = (mat, perfil, x, seg = 18, o = {}) => ej.torno(mat, perfil, [0, 0, 0], 'x', { ...SIN, seg, marco: M(x), ...o });
    for (const [mat, a, b] of [['gris', -17, -51], ['negro', -51, -61.5]]) ej.cil(mat, 0.26, (a - b) / X.x, [0, 0, 0], 'x', { seg: 14, abierto: true, marco: M((a + b) / 2) });
    for (const x of [-27, -37, -47]) { const [a, b, c] = en(x), pie = max(b - 0.7, hastaCasco([a - 0.5, quilla(a) - 1, c + s * 0.58], [0, 1, 0], 0.08)[1]); ej.caja('maquina', [1, b - 0.1 - pie, 1.15], [a, (b - 0.1 + pie) / 2, c], { bisel: 0, corta: true }); ej.cil('maquina', 0.5, 0.86, [0, 0, 0], 'x', { seg: 10, bisel: 0, marco: M(x) }); ej.cil('gris', 0.38, 0.2, [0, 0, 0], 'x', { ...SIN, seg: 9, abierto: true, marco: M(x + 1.3) }); }
    // Bocina: el casco se estira hacia atrás alrededor del eje y acaba en un canto fino
    const sec = []; for (const k of [0, 0.12, 0.24, 0.38, 0.54, 0.72, 0.9, 1]) {
      const x = mezcla(-48.7, -54.9, k), [, y, z] = en(x), r = mezcla(0.27, 0.56, suave(k / 0.36)) - 0.16 * suave((k - 0.3) / 0.7), w = r * mezcla(0.96, 0.05, max(0, k - 0.1) ** 1.1), b = Math.acos(w / r), f = 1 - k ** 6, sube = d => hastaCasco([x, min(y, quilla(x)) - 1, z + d], [0, 1, 0], 0)[1];
      const mitad = l => { const sale = suave((sube(l * w) - y + 0.1) / 0.35); return [[w + 0.32 * f, sube(l * (w + 0.32 * f)) + 0.1], [w + 0.1 * f, sube(l * (w + 0.1 * f)) + 0.1 - 0.15 * sale], [w, max(y + sin(b) * r, sube(l * w) + 0.1 - 0.34 * sale)]].map(([d, h]) => [l * d, h]); };
      sec.push([...mitad(1), ...Array.from({ length: 9 }, (_, j) => { const t = mezcla(1, -1, j / 8) * (PI / 2 + b); return [sin(t) * r, y - cos(t) * r]; }), ...mitad(-1).reverse()].map(([d, h]) => [x, h, z + d]));
    }
    ej.mas('minio', piel(sec, { cerrada: false }), LISO);
    giro('minio', [[0.26, -0.3], [0.41, -0.26], [0.42, 0.02], [0.36, 0.08]], -54.9, 16); giro('oscuro', [[0.26, -0.5], [0.32, -0.48], [0.33, -0.28]], -54.9, 14);
    // Núcleo del arbotante, con su anillo, y guardacabos hasta el cubo de la hélice
    giro('minio', [[0.4, -1.02], [0.46, -0.97], [0.465, -0.75], [0.49, -0.72], [0.48, -0.55], [0.47, 0.4], [0.41, 0.85], [0.26, 1.14]], -59.85, 16);
    giro('minio', [[0.3, -0.47], [0.405, -0.465], [0.425, 0]], -60.88, 16, { ao: 0.8 });
    // Brazos en V, con sección de ala y acuerdo en los dos extremos
    for (const l of [1, -1]) {
      const [x, y, z] = en(-59.8), d = V([0.24, 1, l * (l === s ? 0.72 : 0.62)]).normalize(), p = t => [x + d.x * t, y + d.y * t, z + d.z * t], fin = V(hastaCasco(p(0.4), d.toArray(), 0.12)).sub(V(p(0))).length();
      const h = t => { const a = exp(-max(0, t - 0.44) / 0.09), b = exp(-max(0, fin - 0.12 - t) / 0.08), k = 0.4 * a + 0.08 * b; return { o: p(t), c: 0.86 * (1 + 0.32 * k), g: 0.19 * (1 + 1.5 * k) }; };
      ej.mas('minio', piel(ala([0.38, 0.54, 0.75, fin * 0.55, fin - 0.3, fin - 0.14, fin].map(h), d.toArray(), 6), { tapas: false }), { relieve: 0 });
    }
    ej.dosBandas(l => { const [a, b, c] = en(-53.4); ej.mas('cinc', ANODO, { ...LISO, ao: 0.5, marco: new THREE.Matrix4().makeRotationY(l > 0 ? 0 : PI).setPosition(a, b, c + l * 0.44) }); });
  });
  g.ejes = comoCasco(ej.fin(), (y, z) => y + z * 0.6);

  // ── Hélices de paso variable: cada pala se atornilla al cubo con su propio plato ──
  g.helices = new THREE.Group(); g.helices.name = g.helices.userData.pieza = 'helices';
  const pala = geoPala();
  for (const s of [1, -1]) {
    const h2 = P('helices'), bandas = new THREE.Matrix4().makeScale(1, 1, s);
    h2.torno('bronce', [[0, -1.42], [0.11, -1.4], [0.24, -1.32], [0.36, -1.13], [0.44, -0.88], [0.475, -0.64], [0.53, -0.62], [0.54, -0.54], [0.585, -0.32], [0.605, -0.05], [0.595, 0.2], [0.54, 0.42], [0.47, 0.5], [0.46, 0.56], [0.2, 0.56]], [0, 0, 0], 'x', { silueta: new THREE.CylinderGeometry(0.54, 0.54, 1.1, 20), seg: 26 });
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * 2 * PI; h2.mas('bronce', TORNILLO, { ...SIN, pos: [-0.62, cos(a) * 0.503, sin(a) * 0.503], rot: [0, 0, PI / 2], esc: [0.026, 0.035, 0.026], ao: 0.8 }); }
    for (let i = 0; i < 5; i++) {
      const marco = bandas.clone().multiply(rotX(i * 2 * PI / 5)); h2.mas('bronce', pala, { marco });
      h2.torno('bronce', [[0.325, 0.48], [0.325, 0.605], [0.3, 0.635], [0, 0.645]], [0, 0, 0], 'y', { ...SIN, seg: 18, marco, ao: 0.9 });
      for (const a of [-1.05, 0, 1.05, PI - 1.05, PI, PI + 1.05]) { const b = a + 0.95; h2.mas('bronce', TORNILLO, { ...SIN, pos: [cos(b) * 0.25, 0.635, -sin(b) * 0.25], esc: [0.034, 0.034, 0.034], marco, ao: 0.75 }); }
    }
    const q = patina(h2.fin()); q.position.set(-61.9, -4.13, s * 3.8); q.scale.setScalar(0.86); q.name = 'helice' + (s > 0 ? 'E' : 'B'); g.helices.add(q);
  }

  // ── Sónar de casco: la roda se abre en un bulbo de goma, lleno de agua, con los transductores dentro ──
  const so = P('sonar-casco'), C = { corta: true, silueta: null }, NP = 14, NIVELES = [-3.6, -3.95, -4.25, -4.5, -4.72, -4.98, -5.25, -5.54, -5.85, -6.15, -6.44, -6.7, -6.92, -7.09, -7.19, -7.23];
  // La goma cubre la parte de delante; por arriba y por detrás sigue la chapa. Los dos trozos salen de la misma piel y no se ve escalón.
  const fuera = piel(NIVELES.map(y => nivelBulbo(y, NP))), goma = [], chapa = [], FIN = 12 * NP * (NIVELES.length - 1);
  for (let i = 0; i < fuera.attributes.position.count; i += 3) { if (i >= FIN && i < FIN + 6 * NP) continue; const q = 2 * NP - 2 - Math.floor(i / 6) % (2 * NP), col = q < 0 ? 0 : q < NP ? q : 2 * NP - 1 - q; (i >= 36 * NP && col < 9 || i >= FIN ? goma : chapa).push(i, i + 1, i + 2); }
  const trozo = l => { const t = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) t.setAttribute(k, new THREE.Float32BufferAttribute(l.flatMap(v => [...fuera.attributes[k].array.slice(v * 3, v * 3 + 3)]), 3)); return t; };
  so.mas('minio', trozo(chapa), { ...C, relieve: 0, ao: 0.75 }); so.mas('goma', trozo(goma), { corta: true });
  so.mas('grisClaro', piel([-7.12, -6.8, -6.2, -5.6, -5.3, -5, -4.72, -4.5].map(y => nivelBulbo(y, 8, 0.12))), { ...C, relieve: 0, ao: 0.7 });
  so.cil('grisClaro', 1.05, 1.2, [58.2, -5.75, 0], 'y', { seg: 20, bisel: 0 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; so.caja('amarillo', [0.1, 1.1, 0.16], [58.2 + cos(a) * 1.08, -5.75, sin(a) * 1.08], { rot: [0, -a, 0] }); }
  g['sonar-casco'] = comoCasco(so.fin(), (y, z) => (y - z * 0.6) * 1.2 + 3);

  return g;
}

// Corte horizontal del bulbo a una altura: gota ancha delante, fina detrás, fundida con la roda y la quilla.
function nivelBulbo(y, n, mete = 0) {
  const e = sqrt(max(0, 1 - ((y + 5.68) / 1.56) ** 2)), hay = e > 0, roda = 66 - 8 * (lim(-y / 5.2)) ** 2.2, arriba = suave((y + 4.6) / 1.25), k = 0.75 * (1 - arriba);
  const morro = hay ? 58.4 + 4.6 * e ** 0.85 : 57, cola = y < -5.1 ? mezcla(48.5, 57.2, ((-5.1 - y) / 2.15) ** 0.6) + 2.3 * lim((-5.1 - y) / 2.12) ** 7 : 48.5, nariz = y < -5.2 ? morro : funde(morro, roda, k) - 0.1 * arriba, b = 1.75 * e, lado = [];
  for (let j = 0; j <= n; j++) {
    const u = (1 - cos(j / n * PI)) / 2, x = mezcla(nariz - mete, cola + mete * 6 * suave((nariz - cola) / 9), u), uu = lim((morro - x) / (morro - cola)), gota = x < morro ? b * min(1, grueso(uu ** 1.08)) : 0, h = mediaManga(x, y), kk = k * 0.6 * sqrt(lim(u * 5)) * sqrt(lim((1 - u) * 3));
    lado.push([x, y, j === 0 || j === n ? 0 : max(0, funde(gota, h, kk) - 0.09 * arriba - mete * 0.5)]);
  }
  return [...lado.slice(0, n), ...lado.slice(1).reverse().map(([x, q, z]) => [x, q, -z])].reverse();
}

// Pala de la hélice de estribor: cada corte va enrollado en un cilindro, con su paso, su flecha y su combadura.
function geoPala() {
  const R0 = 0.63, R1 = 2.13, PASO = 5.6, n = 7, C = contorno(n);
  return piel([0, 0.03, 0.08, 0.16, 0.25, 0.35, 0.45, 0.54, 0.63, 0.71, 0.78, 0.84, 0.89, 0.93, 0.96, 0.985, 1].map(t => {
    const r = mezcla(R0, R1, t), fi = atan(PASO * (1 - 0.12 * t * t) / (2 * PI * r)), acuerdo = exp(-t / 0.028), redondo = sqrt(max(0.004, 1 - t ** 8));
    const c = (0.5 + 0.95 * sin(min(1, t / 0.62) * PI / 2) ** 1.15) * redondo + 0.07 * acuerdo, g = (0.135 * (1 - t) ** 1.15 + 0.022) * mezcla(0.45, 1, redondo) + 0.09 * acuerdo;
    const flecha = (0.66 * t - 1.08 * t * t) * r, comba = 0.032 * c * sin(PI * min(1, t * 1.6 + 0.1) / 2);
    return C.map(([u, y]) => {
      const a = (0.5 - u) * c, m = y * g / 2 - comba * 4 * u * (1 - u), x = a * sin(fi) - m * cos(fi) + flecha * 0.55 * sin(fi) - 0.06 * t, w = (a * cos(fi) + m * sin(fi) + flecha) / r;
      return [x, r * cos(w), r * sin(w)];
    });
  }));
}
