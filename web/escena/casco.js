// Formas del casco. Todo sale de tres curvas: la quilla, la roda (proa) y la media manga.
// mediaManga(x, y) dice cuánto mide medio buque en cualquier punto, y con ella se generan
// el forro, las cubiertas y los mamparos, que así encajan siempre.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/BufferGeometryUtils.js';
import { Pintura, TINTA, OPCIONES } from './materiales.js';
import { teñir, marcoEn } from './constructor.js';
import { Calcos } from './calcos.js';

const { min, max, pow, abs } = Math;
const lim = (v, a, b) => min(b, max(a, v));

export const quilla = x => x < -30 ? -5.2 + 4.4 * ((-30 - x) / 40) ** 2 : -5.2;
export const cubiertaAlta = x => x < 30 ? 6 : 6 + 2.3 * ((x - 30) / 42) ** 2;
export const roda = y => y < 0 ? 66 - 8 * pow(lim(-y / 5.2, 0, 1), 2.2) : 66 + 6.5 * pow(lim(y / 8.4, 0, 1.3), 0.9); // sigue hasta el borde de la amurada
export const espejo = y => -70 - y * 0.1;
export const CODILLO = 3;               // altura de la arista del costado

const manga = y => y <= 0 ? 8.55 : y <= CODILLO ? 8.55 + 0.3 * (y / CODILLO) : 8.85 - 0.62 * (y - CODILLO) / 3;

function mangaU(u, y, x) {
  const alto = lim((y + 5.2) / 11.2, 0, 1);
  let f = 1;
  if (u > 0.55) f = max(0, 1 - pow((u - 0.55) / 0.45, 1.55 + 1.75 * alto));
  else if (u < 0.3) f = 1 - (0.3 - 0.22 * alto) * ((0.3 - u) / 0.3) ** 2;
  const proa = lim((u - 0.5) / 0.5, 0, 1);
  const pantoque = 3.4 + 3 * proa;        // a proa el fondo se vuelve una V
  const h = lim((y - quilla(x)) / pantoque, 0, 1);
  const fondo = pow(1 - pow(1 - h, 2.6 - 1.2 * proa), 0.45 + 0.35 * proa);
  return manga(y) * f * fondo;
}

export function mediaManga(x, y) {
  if (y < quilla(x) - 0.01) return 0;
  const u = (x - espejo(y)) / (roda(y) - espejo(y));
  return u < 0 || u > 1 ? 0 : mangaU(u, y, x);
}

// Alturas de una columna del forro, de la quilla al codillo («baja») y del codillo a la cubierta («alta»). Van más juntas en el fondo, que es donde la curva se tumba.
const FILAS = { baja: 18, alta: 6 };
const alturas = (zona, u) => Array.from({ length: FILAS[zona] + 1 }, (_, j) => { const t = j / FILAS[zona]; return zona === 'baja' ? (t < 0.75 ? quillaEn(u) * (1 - (t / 0.75) ** 1.6) : CODILLO * (t - 0.75) / 0.25) : CODILLO + (cubiertaAlta(-70 + 142 * u) - CODILLO) * t; });
// Altura de la quilla en la columna «u». La roda y el espejo están inclinados, así que la x de la columna depende de la propia altura:
// se busca por tanteo. Con una x aproximada los dos costados no llegaban a tocarse y quedaba un agujero en el fondo, a popa.
const equis = (u, y) => espejo(y) + (roda(y) - espejo(y)) * u;
function quillaEn(u) { let y = quilla(-70 + 142 * u); for (let i = 0; i < 12; i++) y = quilla(equis(u, y)); return y; }

// Forro de un costado (lado = 1 estribor, -1 babor), entre dos alturas relativas.
function forro(lado, zona, NU = 128) {
  const filas = FILAS[zona], pos = [], idx = [], uv = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, col = alturas(zona, u).map((y, j) => { const x = equis(u, y); return [x, y, zona === 'baja' && j === 0 ? 0 : lado * mangaU(u, y, x)]; });
    // La textura sigue la curva del costado, midiendo desde el codillo: así no se corta donde el fondo se tumba.
    const v = [CODILLO]; if (zona === 'baja') { for (let j = filas - 1; j >= 0; j--) v.unshift(v[0] - Math.hypot(col[j][1] - col[j + 1][1], col[j][2] - col[j + 1][2])); } else for (let j = 1; j <= filas; j++) v.push(v[j - 1] + Math.hypot(col[j][1] - col[j - 1][1], col[j][2] - col[j - 1][2]));
    col.forEach((p, j) => { pos.push(...p); uv.push(p[0], v[j]); });
  }
  const n = filas + 1;
  for (let i = 0; i < NU; i++) for (let j = 0; j < filas; j++) {
    const a = i * n + j, b = a + n;
    if (lado > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return suave(pos, idx, uv);
}
// El espejo usa las mismas alturas que el borde de popa del forro: con otras quedaba una rendija bajo el agua.
function geoEspejo() {
  const ys = [...alturas('baja', 0), ...alturas('alta', 0).slice(1)], pos = [], idx = [], uv = [];
  for (const [i, y] of ys.entries()) { const b = i ? mangaU(0, y, espejo(y)) : 0; pos.push(espejo(y), y, -b, espejo(y), y, b); uv.push(-b, y, b, y); }
  for (let i = 0; i < ys.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  return suave(pos, idx, uv);
}
function suave(pos, idx, uv) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g.toNonIndexed();
}

// Funciones de superficie para colgar cosas del costado (x, altura) y del espejo de popa (z, altura).
export const enCostado = lado => (x, y) => [x, y, lado * mediaManga(x, y)];
export const enEspejo = (z, y) => [espejo(y), y, z];

// Aberturas del casco: el escobén donde se recoge el ancla y las bocas de la maniobra de amarre, a popa.
// a: posición a lo largo (x en el costado, z en el espejo); ax, ay: medio ancho y medio alto; r: radio de las esquinas.
export const HUECOS = [
  { cara: 'costado', a: 62.6, y: 4.5, ax: 1.1, ay: 1.18, r: 0.3, fondo: 0.85, labio: 0.16 },
  { cara: 'costado', a: -66.2, y: 4.5, ax: 0.62, ay: 0.4, r: 0.3, fondo: 0.9, labio: 0.13, rodillos: true },
  { cara: 'espejo', a: 5.2, y: 4.5, ax: 0.62, ay: 0.4, r: 0.3, fondo: 0.9, labio: 0.13, rodillos: true },
];
const f = v => v.toFixed(3);
OPCIONES.huecos = HUECOS.map(h => `q = ${h.cara === 'costado' ? `abs(p.xy-vec2(${f(h.a)},${f(h.y)}))` : `(p.x > -70.1 ? vec2(9.) : abs(vec2(abs(p.z)-${f(h.a)}, p.y-${f(h.y)})))`}-vec2(${f(h.ax - h.r)},${f(h.ay - h.r)}); if (length(max(q,0.))+min(max(q.x,q.y),0.) < ${f(h.r)}) return true;`).join(' ');

// El hueco por dentro: paredes, fondo y su revés, que es lo que se ve del nicho del ancla con el casco abierto.
export function nicho(punto, sentido, { a, y, ax, ay, r, fondo }) {
  const M = marcoEn(punto, sentido, a, y), n = new THREE.Vector3().setFromMatrixColumn(M, 2), c = new THREE.Vector3().setFromMatrixPosition(M), borde = [];
  for (const [sx, sy, g] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < 6; i++) { const t = (g + i / 5) * Math.PI / 2; borde.push(new THREE.Vector3(...punto(a + sx * (ax - r) + Math.cos(t) * r, y + sy * (ay - r) + Math.sin(t) * r))); }
  const dentro = borde.map(p => p.clone().sub(c).multiplyScalar(0.9).add(c).addScaledVector(n, -fondo)), eje = c.clone().addScaledVector(n, -fondo * 0.5), P = [], F = [];
  const tri = (A, x, z, w, hacia) => { const m = x.clone().add(z).add(w).divideScalar(3), k = new THREE.Vector3().subVectors(z, x).cross(new THREE.Vector3().subVectors(w, x)); A.push(...(k.dot(hacia.clone().sub(m)) < 0 ? [x, w, z] : [x, z, w])); };
  borde.forEach((p, i) => { const j = (i + 1) % borde.length; tri(P, p, borde[j], dentro[j], eje); tri(P, p, dentro[j], dentro[i], eje); if (i > 0 && j > 0) tri(F, dentro[0], dentro[i], dentro[j], c); });
  const geo = (v, alReves) => { const o = []; for (let i = 0; i < v.length; i += 3) for (const q of alReves ? [v[i], v[i + 2], v[i + 1]] : [v[i], v[i + 1], v[i + 2]]) o.push(q.x, q.y, q.z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return g; };
  return { paredes: geo(P), fondo: geo(F), reves: geo([...P, ...F], true), borde: borde.map(p => p.toArray()), normal: n.toArray() };
}

// Amurada: a proa, el costado sigue subiendo por encima de la cubierta para parar los rociones.
export function amurada(lado) {
  const N = 26, F = 3, u0 = 0.918, fuera = [], dentro = [], borde = [], alto = u => { const t = lim((u - u0) / 0.035, 0, 1); return 0.02 + 1.03 * t * t * (3 - 2 * t); };
  for (let i = 0; i <= N; i++) {
    const u = u0 + (1 - u0) * i / N, y0 = cubiertaAlta(-70 + 142 * u); let z = 0, x = 0, y = 0;
    for (let j = 0; j <= F; j++) { y = y0 + alto(u) * j / F; x = equis(u, y); z = mangaU(u, y, x); fuera.push(x, y, lado * z); dentro.push(x - (u > 0.97 ? 0.09 * (u - 0.97) / 0.03 : 0), y, lado * max(0, z - 0.07)); }
    borde.push([x - 0.02, y + 0.02, lado * max(0, z - 0.075)]);
  }
  const malla = (pos, dir) => { const idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < F; j++) { const a = i * (F + 1) + j, b = a + F + 1; if (dir > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed(); };
  return { chapa: mergeGeometries([malla(fuera, lado), malla(dentro, -lado)]), borde };
}

// Losa horizontal con la forma del casco a esa altura (cubiertas y suelos).
export function losa(y, x0, x1, { grueso = 0.14, margen = 0.12, alturaDe = null, paso = 2, uv = false } = {}) {
  const n = max(2, Math.ceil((x1 - x0) / paso)), pos = [], idx = [], uvs = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, yy = alturaDe ? alturaDe(x) : y;
    const b = max(0.02, mediaManga(x, min(yy, cubiertaAlta(x))) - margen);
    pos.push(x, yy, -b, x, yy, b, x, yy - grueso, -b, x, yy - grueso, b);
    uvs.push(i / n, 0.5 - b / 18, i / n, 0.5 + b / 18, 0, 0, 0, 0);
  }
  for (let i = 0; i < n; i++) {
    const a = i * 4, c = a + 4;
    idx.push(a, a + 1, c, a + 1, c + 1, c, a + 2, c + 2, a + 3, a + 3, c + 2, c + 3);
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g = g.toNonIndexed(); g.computeVertexNormals();
  return g;
}

// Contorno de la sección transversal en x, de una altura a otra.
export function seccion(x, y0, y1, margen = 0.1, n = 14) {
  const s = new THREE.Shape(), der = [];
  for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; der.push([max(0.02, mediaManga(x, y) - margen), y]); }
  s.moveTo(-der[0][0], der[0][1]);
  for (const [z, y] of der) s.lineTo(z, y);
  for (const [z, y] of der.reverse()) s.lineTo(-z, y);
  return s;
}
export function mamparo(x, y0, y1, grueso = 0.16) {
  const g = new THREE.ExtrudeGeometry(seccion(x, y0, y1), { depth: grueso, bevelEnabled: false });
  g.rotateY(-Math.PI / 2); g.translate(x + grueso / 2, 0, 0);
  return g;
}

// Volumen de un compartimento, para dibujar el agua que entra.
export function volumenComp(x0, x1, yTecho = 5.9) {
  const nx = 8, ny = 14, pos = [], idx = [], m = 0.18;
  for (const lado of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const x = x0 + 0.1 + (x1 - x0 - 0.2) * i / nx, y0 = max(quilla(x) + 0.1, -5.1), y = y0 + (yTecho - y0) * j / ny;
      pos.push(x, y, lado * max(0.02, mediaManga(x, y) - m));
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = base + i * (ny + 1) + j, b = a + ny + 1;
      if (lado > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function crearCasco(numeral, nombre) {
  const grupo = new THREE.Group(); grupo.name = 'casco'; grupo.userData.pieza = 'casco';
  const g = mergeGeometries([forro(1, 'baja'), forro(1, 'alta'), forro(-1, 'baja'), forro(-1, 'alta'), geoEspejo()]); teñir(g, TINTA.gris);
  const fuera = new THREE.Mesh(g, new Pintura({ color: '#ffffff', roughness: 0.55, marcas: { CASCO: 1 } })), gd = g.clone(); teñir(gd, TINTA.interior);
  // El forro de dentro va 15 cm más adentro, como el de verdad: si no, asoman por él las raíces de lo que hay por fuera. En la roda no cabe.
  { const p = gd.attributes.position, n = gd.attributes.normal; for (let i = 0; i < p.count; i++) { const k = 0.04 + 0.11 * lim((63 - p.getX(i)) / 6, 0, 1); p.setXYZ(i, p.getX(i) - n.getX(i) * k, p.getY(i) - n.getY(i) * k, p.getZ(i) - n.getZ(i) * k); } }
  const dentro = new THREE.Mesh(gd, new Pintura({ color: '#ffffff', roughness: 0.9, side: THREE.BackSide, marcas: { SECO: 1 } })); dentro.material.name = 'interior';
  for (const m of [fuera, dentro]) { m.userData = { pieza: 'casco', corta: true, mat: 'casco' }; m.receiveShadow = true; grupo.add(m); }
  fuera.castShadow = true; dentro.userData.sinTocar = dentro.userData.soloAbierto = true; dentro.receiveShadow = true;
  grupo.add(rotulos(numeral, nombre));
  return grupo;
}

// Numeral, nombre, calados y chorretones: calcomanías pegadas a la curva del costado.
function rotulos(numeral, nombre) {
  const c = new Calcos(numeral, nombre), azar = i => { const s = Math.sin(i * 91.7) * 43758.5453; return s - Math.floor(s); };
  for (const lado of [1, -1]) {
    const costado = (x, y) => [x, y, lado * mediaManga(x, y)];
    c.pegar('numeral', costado, 46, 4.5, 8.6, 2.75, { lado });
    // A popa el fondo se tumba, y las cifras de abajo saldrían estiradas: ahí solo se pintan las de arriba
    c.pegar('calados', costado, 57.6, -0.95, 0.5, 4.3, { lado }); c.pegar('calados', costado, -58.5, -0.95, 0.5, 4.3, { lado, sin: 0.42 });
    c.pegar('nombre', costado, -61.5, 4.75, 6.4, 0.95, { lado });
    // El óxido solo baja de donde sale agua: imbornales de cubierta y descargas del costado.
    IMBORNALES.forEach((x, i) => { const y = cubiertaAlta(x) - 0.28, alto = 1.7 + azar(i + 3) * 1.6; c.pegar('chorro' + (i * 3 + (lado > 0 ? 0 : 2)) % 5, costado, x, y - alto / 2, 0.32 + azar(i + 7) * 0.3, alto, { lado }); });
    c.pegar('chorro1', costado, 62.4, 2.35, 1.7, 2.0, { lado });   // el ancla sube mojada y chorrea
    DESCARGAS.forEach(([x, y, r], i) => c.pegar('chorro' + (i * 2 + (lado > 0 ? 1 : 0)) % 5, costado, x, y - r - 0.55, r * 2.6, Math.max(0.6, y * 0.9), { lado }));
  }
  c.pegar('nombre', (z, y) => [espejo(y), y, z], 0, 4.1, 6.0, 0.9, { lado: -1, eje: 'x' });
  return c.fin('casco');
}
// Por dónde sale agua en el costado: [x, altura, radio] de cada descarga, y los imbornales de cubierta.
export const DESCARGAS = [[-47, 1.5, 0.11], [-33.5, 1.15, 0.17], [-31.4, 1.15, 0.12], [-13.5, 1.3, 0.14], [-1.5, 1.05, 0.2], [8.6, 1.2, 0.17], [12, 1.2, 0.11], [26.4, 1.4, 0.13], [36, 1.7, 0.09]];
export const IMBORNALES = [-65, -57, -49.5, -42.5, -34, -25.5, -16, -7.5, 1.5, 11, 20, 28.5, 36.15, 42.2, 47.65, 52.4, 56.75]; // en el castillo, tres coinciden con las guías de amarre

// Lo mismo que mediaManga en la flotación, para el sombreador del mar.
export const GLSL_CASCO = /* glsl */`
  float quilla(float x){ return x < -30. ? -5.2 + 4.4*pow((-30.-x)/40.,2.) : -5.2; }
  // La misma cuenta que mediaManga(), para alturas cercanas a la flotación. Fuera del buque da -1.
  float mangaEn(float x, float y){
    float q = quilla(x), e = -70.-y*.1, r = y < 0. ? 66.-8.*pow(clamp(-y/5.2,0.,1.),2.2) : 66.+6.5*pow(y/8.4,.9), u = (x-e)/(r-e);
    if (u<0. || u>1. || y<q) return -1.;
    float alto = clamp((y+5.2)/11.2,0.,1.), f = 1., proa = clamp((u-.5)*2.,0.,1.);
    if (u>.55) f = max(0., 1.-pow((u-.55)/.45, 1.55+1.75*alto));
    else if (u<.3) f = 1.-(.3-.22*alto)*pow((.3-u)/.3, 2.);
    float h = clamp((y-q)/(3.4+3.*proa),0.,1.);
    return (8.55+.1*clamp(y,0.,3.))*f*pow(max(0.,1.-pow(1.-h, 2.6-1.2*proa)), .45+.35*proa);
  }
  float mangaFlot(float x){ return mangaEn(x, 0.); }
  float rodaBaja(float y){ return 66. - 8.*pow(clamp(-y/5.2,0.,1.),2.2); }
`;
