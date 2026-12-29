// Formas del casco. Todo sale de tres curvas: la quilla, la roda (proa) y la media manga.
// mediaManga(x, y) dice cuánto mide medio buque en cualquier punto, y con ella se generan
// el forro, las cubiertas y los mamparos, que así encajan siempre.
import * as THREE from 'three';

const { min, max, pow, abs } = Math;
const lim = (v, a, b) => min(b, max(a, v));

export const quilla = x => x < -30 ? -5.2 + 4.4 * ((-30 - x) / 40) ** 2 : -5.2;
export const cubiertaAlta = x => x < 30 ? 6 : 6 + 2.3 * ((x - 30) / 42) ** 2;
const roda = y => y < 0 ? 66 - 8 * pow(lim(-y / 5.2, 0, 1), 2.2) : 66 + 6.5 * pow(lim(y / 8.4, 0, 1), 0.9);
const espejo = y => -70 - y * 0.1;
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

// Forro de un costado (lado = 1 estribor, -1 babor), entre dos alturas relativas.
function forro(lado, zona, NU = 96) {
  const filas = zona === 'baja' ? 13 : 5;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, xm = -70 + 142 * u;
    for (let j = 0; j <= filas; j++) {
      const t = j / filas;
      const y = zona === 'baja' ? (t < 0.75 ? quilla(xm) * (1 - t / 0.75) ** 1.3 : CODILLO * (t - 0.75) / 0.25)
                                : CODILLO + (cubiertaAlta(xm) - CODILLO) * t;
      const x = espejo(y) + (roda(y) - espejo(y)) * u;
      pos.push(x, y, lado * mangaU(u, y, x));
      uv.push(lado > 0 ? (x + 72) / 146 : 1 - (x + 72) / 146, (y + 6) / 15);
    }
  }
  const n = filas + 1;
  for (let i = 0; i < NU; i++) for (let j = 0; j < filas; j++) {
    const a = i * n + j, b = a + n;
    if (lado > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function geoEspejo() {
  const ys = []; for (let i = 0; i <= 14; i++) ys.push(quilla(-70) + (6 - quilla(-70)) * i / 14);
  const pos = [], idx = [];
  for (const y of ys) { const b = mangaU(0, y, espejo(y)); pos.push(espejo(y), y, -b, espejo(y), y, b); }
  for (let i = 0; i < ys.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => i % 3 === 0 ? [0.5, (pos[i + 1] + 6) / 15] : []), 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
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

// Pintura del costado: gris, línea negra de flotación, obra viva roja, calados y numeral.
function pintura(numeral) {
  const W = 4096, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const k = c.getContext('2d'), Y = y => H - (y + 6) / 15 * H, X = x => (x + 72) / 146 * W;
  k.fillStyle = '#97a2a6'; k.fillRect(0, 0, W, H);
  // chapas: juntas casi invisibles
  k.strokeStyle = 'rgba(40,55,60,.10)'; k.lineWidth = 1.5;
  for (let x = -70; x < 74; x += 6) { k.beginPath(); k.moveTo(X(x), 0); k.lineTo(X(x), Y(0.5)); k.stroke(); }
  for (const y of [1.6, 4.6]) { k.beginPath(); k.moveTo(0, Y(y)); k.lineTo(W, Y(y)); k.stroke(); }
  // chorretones de óxido, muy suaves
  for (let i = 0; i < 46; i++) {
    const x = (i * 947) % W, y = Y(5.2 - (i % 5) * 0.9), h = 20 + (i * 37) % 50, g = k.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(120,72,44,.16)'); g.addColorStop(1, 'rgba(120,72,44,0)'); k.fillStyle = g; k.fillRect(x, y, 3, h);
  }
  k.fillStyle = '#8f3023'; k.fillRect(0, Y(-0.35), W, H);
  k.fillStyle = '#1a2023'; k.fillRect(0, Y(0.55), W, Y(-0.35) - Y(0.55));
  // marcas de calado
  k.fillStyle = '#e8ebe6'; k.font = '600 13px system-ui, sans-serif';
  for (const x of [58, -64]) for (let d = 1; d < 7; d++) k.fillText(String(d), X(x), Y(d - 5.2) + 5);
  // numeral
  k.font = '800 150px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; k.textAlign = 'center';
  k.fillStyle = 'rgba(20,28,32,.9)'; k.fillText(numeral, X(46) + 5, Y(2.05) + 5);
  k.fillStyle = '#f2f4f0'; k.fillText(numeral, X(46), Y(2.05));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function crearCasco(numeral) {
  const grupo = new THREE.Group(); grupo.name = 'casco'; grupo.userData.pieza = 'casco';
  const tEst = pintura(numeral);
  const pinta = new THREE.MeshStandardMaterial({ map: tEst, roughness: 0.6, metalness: 0.12 });
  const dentro = new THREE.MeshStandardMaterial({ color: '#cfd4cc', roughness: 0.95, side: THREE.BackSide });
  dentro.name = 'interior';
  const pintaBab = pinta.clone(); pintaBab.map = pinturaBabor(numeral);
  for (const zona of ['baja', 'alta']) for (const lado of [1, -1]) {
    const g = forro(lado, zona);
    const m = new THREE.Mesh(g, lado > 0 ? pinta : pintaBab), d = new THREE.Mesh(g, dentro);
    for (const x of [m, d]) { x.userData = { pieza: 'casco', corta: true, mat: 'casco' }; x.receiveShadow = true; grupo.add(x); }
    m.castShadow = true; d.userData.sinTocar = true; d.receiveShadow = false;
  }
  const e = new THREE.Mesh(geoEspejo(), pinta.clone()); e.material.side = THREE.DoubleSide;
  e.userData = { pieza: 'casco', corta: true, mat: 'casco' }; grupo.add(e);
  return grupo;
}
// La textura de babor es la de estribor reflejada, con el numeral vuelto a escribir del derecho.
function pinturaBabor(numeral) {
  const est = pintura('').image, W = est.width, H = est.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const k = c.getContext('2d'); k.translate(W, 0); k.scale(-1, 1); k.drawImage(est, 0, 0); k.setTransform(1, 0, 0, 1, 0, 0);
  const X = x => W - (x + 72) / 146 * W, Y = y => H - (y + 6) / 15 * H;
  k.font = '800 150px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; k.textAlign = 'center';
  k.fillStyle = 'rgba(20,28,32,.9)'; k.fillText(numeral, X(46) + 5, Y(2.05) + 5);
  k.fillStyle = '#f2f4f0'; k.fillText(numeral, X(46), Y(2.05));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Lo mismo que mediaManga en la flotación, para el sombreador del mar.
export const GLSL_CASCO = /* glsl */`
  float quilla(float x){ return x < -30. ? -5.2 + 4.4*pow((-30.-x)/40.,2.) : -5.2; }
  float mangaFlot(float x){
    float u = (x+70.)/136.;
    if (u<0. || u>1.) return -1.;
    float f = 1.;
    if (u>.55) f = max(0., 1.-pow((u-.55)/.45, 2.36));
    else if (u<.3) f = 1.-.198*pow((.3-u)/.3, 2.);
    return 8.55*f;
  }
  float rodaBaja(float y){ return 66. - 8.*pow(clamp(-y/5.2,0.,1.),2.2); }
`;
