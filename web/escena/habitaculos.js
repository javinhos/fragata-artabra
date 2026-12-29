// Los locales donde vive y trabaja la dotación: CIC, servidores, central, alojamientos, cocina, enfermería y puente.
// Cada mueble se dibuja en sus propias medidas: el origen en el suelo, X a lo ancho, Y hacia arriba y Z hacia quien lo usa.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/BufferGeometryUtils.js';
import { FINO, piel, cordon } from './constructor.js';
import { MATERIALES, TINTA } from './materiales.js';

const C = { corta: true }, S = { silueta: null, relieve: 0 };
export const Z_CORTE = 0.6;                                    // por aquí se secciona el buque en la vista interior
export const Y2 = 3.1, Y3 = 0.2, Y4 = -2.6, YP = -4.2;         // suelos: cubiertas 2, 3 y 4, y plan de máquinas
const Y01 = 6, Y02 = 8.97, YPU = 11.87;                        // superestructura: enfermería, comunicaciones y puente

const { sin, cos, PI, max, min, abs, floor } = Math, V = (...a) => new THREE.Vector3(...a);
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)), azar = n => { const s = sin(n * 127.1 + 3.7) * 43758.5453; return s - floor(s); }, uno = (lista, n) => lista[floor(azar(n) * lista.length)];
const en4 = (x, y, z, giro = 0) => new THREE.Matrix4().makeRotationY(giro).setPosition(x, y, z);

// Tonos propios de los locales. Van en los vértices, como las demás pinturas: no añaden ningún dibujo.
const crudo = new THREE.Color(), byte = v => Math.round(max(0, min(1, v)) * 255);
for (const [k, color, aspereza, tipo, paso = 0] of [['malla', '#4a5458', 0.55, 5, 0.06], ['red', '#7c2d60', 0.45, 0], ['muro', '#b0561f', 0.5, 0], ['antena', '#2f5379', 0.45, 0], ['manta', '#69776a', 0.95, 4], ['colcha', '#576d84', 0.95, 4], ['sabana', '#d3d6d1', 0.95, 4], ['cortina', '#35475a', 0.95, 4], ['faena', '#374a5e', 0.95, 4], ['pelo', '#2b211b', 0.9, 4], ['rubio', '#6e5434', 0.9, 4], ['carton', '#9c8a6d', 0.9, 4], ['roble', '#8d7b61', 0.6, 0], ['haya', '#a3937a', 0.55, 0], ['tapiz', '#3b454d', 0.85, 4], ['verdin', '#4f7263', 0.55, 0], ['bidon', '#3f6286', 0.45, 0]]) {
  crudo.set(color); TINTA[k] = { color: [crudo.r, crudo.g, crudo.b].map(v => byte(Math.sqrt(v))), sup: [byte(aspereza), byte(paso), byte(tipo / 8), 255], solo: false };
}

// ── Pantallas y frentes de equipo ──
// Un solo dibujo con todas las imágenes, y un solo material. Son inventadas: ni cartas de verdad ni datos de nadie.
const LADO = 1024, CELDAS = {};
function crearAtlas() {
  const k = FINO.nivel ? 1 : 0.5, lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = LADO * k;
  const q = lienzo.getContext('2d'), T = '#4cc9c0', TT = '#1d5c63', G = '#67cf8e', A = '#e6a83e', B = '#cfe3e1', R = '#dd5442'; q.scale(k, k); q.fillStyle = '#04080a'; q.fillRect(0, 0, LADO, LADO);
  const celda = (nombre, x, y, w, h, fondo, fn) => { CELDAS[nombre] = [(x + 1.5) / LADO, 1 - (y + h - 1.5) / LADO, (x + w - 1.5) / LADO, 1 - (y + 1.5) / LADO]; q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); q.translate(x, y); if (fondo) { q.fillStyle = fondo; q.fillRect(0, 0, w, h); } fn?.(w, h); q.restore(); };
  const caja = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); }, marco = (c, x, y, w, h, g = 1) => { q.strokeStyle = c; q.lineWidth = g; q.strokeRect(x, y, w, h); };
  const linea = (c, g, pts, cerrada = false) => { q.strokeStyle = c; q.lineWidth = g; q.beginPath(); pts.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); if (cerrada) q.closePath(); q.stroke(); };
  const aro = (c, g, x, y, r, a = 0, b = PI * 2) => { q.strokeStyle = c; q.lineWidth = g; q.beginPath(); q.arc(x, y, r, a, b); q.stroke(); }, punto = (c, x, y, r) => { q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, PI * 2); q.fill(); };
  // Renglones de «texto»: palabras hechas con rayitas, para que no digan nada
  const renglon = (c, x, y, ancho, s, h = 3) => { for (let u = 0, i = 0; u < ancho - 8; i++) { const l = 7 + azar(s + i * 1.7) * 20; caja(c, x + u, y, min(l, ancho - u), h); u += l + 5; } };
  const lista = (x, y, w, n, paso, s) => { for (let i = 0; i < n; i++) { punto(uno([G, G, G, T, A], s + i * 3.1), x + 4, y + i * paso + 2, 2.6); renglon(i % 4 ? T : B, x + 13, y + i * paso, w * (0.5 + 0.45 * azar(s + i)), s + i * 9); } };
  const barras = (x, y, w, h, n, s) => { const a = w / n; for (let i = 0; i < n; i++) { const v = 0.25 + 0.7 * azar(s + i * 2.3); caja('#0d2f35', x + i * a, y, a * 0.62, h); caja(v > 0.86 ? A : i % 3 ? T : G, x + i * a, y + h * (1 - v), a * 0.62, h * v); } };
  const cabecera = (w, s) => { caja('#0f343b', 0, 0, w, 13); renglon(B, 6, 5, w * 0.4, s); caja(G, w - 14, 4, 8, 5); };
  const costa = (x0, y0, ancho, alto, s) => serie(26, i => { const u = i / 25; return [x0 + ancho * u, y0 + alto * (0.45 * sin(u * 5 + s) + 0.25 * sin(u * 13 + s * 2) + 0.14 * sin(u * 31 + s))]; });
  const radar = (x, y, r, s) => {
    const g = q.createConicGradient(-0.9, x, y); g.addColorStop(0, 'rgba(76,201,192,0)'); g.addColorStop(0.72, 'rgba(76,201,192,0)'); g.addColorStop(1, 'rgba(103,207,142,.5)'); punto('#062025', x, y, r); punto(g, x, y, r);
    for (let i = 1; i <= 4; i++) aro(i === 4 ? T : TT, i === 4 ? 1.6 : 1, x, y, r * i / 4); for (let i = 0; i < 36; i++) { const a = i * PI / 18; linea(T, 1, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a) * r * (i % 3 ? 0.97 : 0.93), y + sin(a) * r * (i % 3 ? 0.97 : 0.93)]]); }
    linea(TT, 1, [[x - r, y], [x + r, y]]); linea(TT, 1, [[x, y - r], [x, y + r]]); linea(G, 1.5, [[x, y], [x + cos(-0.9) * r, y + sin(-0.9) * r]]);
    for (let i = 0; i < 90; i++) { const a = 1.9 + azar(s + i) * 1.3 + 0.12 * sin(i), d = r * (0.62 + 0.3 * azar(s + i * 3.7)); punto('rgba(103,207,142,.55)', x + cos(a) * d, y + sin(a) * d, r * 0.008 + azar(i) * r * 0.018); }
    for (let i = 0; i < 6; i++) { const a = azar(s + i * 5.5) * 6.28, d = r * (0.2 + 0.6 * azar(s + i * 2.9)); marco(i % 3 ? B : A, x + cos(a) * d - 2.5, y + sin(a) * d - 2.5, 5, 5); }
  };
  const mapa = (w, h, s) => {
    for (let x = 0; x < w; x += w / 8) linea('#11363f', 1, [[x, 0], [x, h]]); for (let y = 0; y < h; y += h / 5) linea('#11363f', 1, [[0, y], [w, y]]);
    for (const [y0, cierre] of [[h * 0.2, 0], [h * 0.86, h]]) { const c = costa(0, y0, w, h * 0.2, s + cierre); q.fillStyle = '#25321f'; q.beginPath(); q.moveTo(0, cierre); for (const p of c) q.lineTo(...p); q.lineTo(w, cierre); q.fill(); linea('#8aa860', 1.6, c); for (const d of [9, 20, 34]) linea('#1c5b73', 1, c.map(([x, y]) => [x, y + (cierre ? -d : d) + 3 * sin(x / 19 + d)])); }
    const r = [[w * 0.06, h * 0.6], [w * 0.28, h * 0.5], [w * 0.5, h * 0.55], [w * 0.78, h * 0.47], [w * 0.97, h * 0.52]]; q.setLineDash([7, 5]); linea(A, 1.8, r); q.setLineDash([]); for (const p of r) aro(A, 1.5, ...p, 3.5); aro(B, 1.5, w * 0.5, h * 0.55, h * 0.13); linea(B, 2, [[w * 0.5, h * 0.55], [w * 0.57, h * 0.525]]);
  };
  // Pantallas grandes: carta, radar, esquema del buque y tabla de estado
  celda('carta', 0, 0, 512, 288, '#07181f', (w, h) => mapa(w, h, 1.3));
  celda('radar', 512, 0, 512, 288, '#06151a', (w, h) => { radar(150, 146, 128, 4); caja('#0a2229', 306, 0, 206, h); cabecera(w, 3); lista(318, 28, 180, 11, 14, 21); barras(320, 200, 176, 70, 12, 5); });
  celda('buque', 0, 288, 512, 288, '#06151a', (w, h) => {
    cabecera(w, 8); const y0 = 92; q.fillStyle = '#0c2b32'; const casco = [[22, y0], [486, y0 - 10], [462, y0 + 42], [430, y0 + 66], [60, y0 + 66], [26, y0 + 44]]; q.beginPath(); casco.forEach(p => q.lineTo(...p)); q.fill(); linea(T, 2, casco, true);
    linea(T, 1.6, [[128, y0 - 2], [130, y0 - 28], [205, y0 - 28], [206, y0 - 14], [262, y0 - 14], [268, y0 - 36], [300, y0 - 36], [302, y0 - 24], [366, y0 - 24], [376, y0 - 7]]);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const v = azar(i * 7 + j * 3.3), c = v > 0.93 ? A : v > 0.35 ? '#1f7a5c' : '#17505a'; caja(c, 66 + i * 41, y0 + 5 + j * 20, 36, 16); }
    barras(26, 186, 200, 78, 11, 31); lista(250, 186, 110, 6, 14, 55); lista(372, 186, 120, 6, 14, 77);
  });
  celda('tabla', 512, 288, 512, 288, '#06151a', (w, h) => { cabecera(w, 15); for (let f = 0; f < 13; f++) { const y = 26 + f * 19; if (f % 2) caja('#0a252c', 8, y - 5, w - 16, 18); for (let c = 0; c < 5; c++) renglon(c ? T : B, 14 + c * 88, y, 66, f * 13 + c * 5, 4); caja(uno([G, G, G, G, A, '#1d5c63'], f * 2.7), w - 46, y - 3, 30, 11); } });
  // Pantallas de consola
  const W = 204, H = 128, chica = (i, nombre, fn) => celda(nombre, (i % 5) * W, 576 + floor(i / 5) * H, W, H, '#06151a', fn);
  chica(0, 'ppi', (w, h) => { radar(64, 66, 56, 9); lista(132, 20, 66, 7, 14, 12); });
  chica(1, 'barras', (w, h) => { cabecera(w, 4); barras(12, 24, 180, 62, 14, 3); renglon(B, 12, 98, 160, 6); renglon(T, 12, 110, 130, 7); });
  chica(2, 'estado', (w, h) => { cabecera(w, 5); lista(8, 22, 92, 8, 13, 40); lista(106, 22, 92, 8, 13, 60); });
  chica(3, 'trazos', (w, h) => { cabecera(w, 6); for (let j = 0; j < 4; j++) { const y = 32 + j * 25; linea('#12404a', 1, [[8, y + 10], [w - 8, y + 10]]); linea([G, T, A, T][j], 1.6, serie(60, i => [8 + i * 3.2, y - 9 * sin(i * (0.35 + j * 0.13)) * (0.4 + 0.6 * azar(i + j * 71)) + 2])); } });
  chica(4, 'tuberias', (w, h) => { cabecera(w, 7); for (const [x, y, v] of [[14, 30, 0.7], [14, 80, 0.45], [150, 54, 0.85]]) { marco(B, x, y, 36, 34, 1.5); caja('#1c6f86', x + 2, y + 34 * (1 - v), 32, 34 * v - 2); } linea(G, 2.2, [[50, 46], [100, 46], [100, 70], [150, 70]]); linea(G, 2.2, [[50, 98], [100, 98], [100, 70]]); linea(A, 2.2, [[168, 88], [168, 114], [70, 114]]); for (const [x, y] of [[76, 46], [76, 98], [124, 70]]) { punto('#06151a', x, y, 7); aro(B, 1.6, x, y, 7); linea(B, 1.6, [[x - 4, y - 4], [x + 5, y], [x - 4, y + 4]]); } });
  chica(5, 'relojes', (w, h) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = 28 + i * 49, y = 36 + j * 58, a = 2.4 + azar(i + j * 4) * 4; aro('#17505a', 4, x, y, 19, 2.3, 7.1); aro(i === 2 && j ? A : G, 4, x, y, 19, 2.3, a); linea(B, 1.6, [[x, y], [x + cos(a) * 14, y + sin(a) * 14]]); renglon(T, x - 14, y + 25, 30, i + j * 7); } });
  chica(6, 'camara', (w, h) => { const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#52646c'); g.addColorStop(0.46, '#84959a'); g.addColorStop(0.5, '#25393f'); g.addColorStop(1, '#0f2126'); caja(g, 0, 0, w, h); for (let i = 0; i < 60; i++) caja('rgba(150,175,178,.22)', azar(i) * w, h * (0.52 + 0.48 * azar(i * 3.3) ** 1.5), 6 + 16 * azar(i * 5.1), 1.4); linea(B, 1, [[w / 2 - 16, h / 2], [w / 2 - 5, h / 2]]); linea(B, 1, [[w / 2 + 5, h / 2], [w / 2 + 16, h / 2]]); renglon(B, 8, 8, 60, 3); });
  chica(7, 'mapa', (w, h) => mapa(w, h, 4.1));
  chica(8, 'pulso', (w, h) => { const P = [[0, 0], [10, 0], [13, -5], [16, 0], [21, 0], [23, 6], [26, -28], [29, 12], [32, 0], [40, 0], [45, -8], [50, 0], [62, 0]]; linea(G, 2, [0, 62, 124].flatMap(d => P.map(([x, y]) => [8 + d + x, 42 + y]))); linea(T, 2, serie(60, i => [8 + i * 3.1, 78 - 8 * abs(sin(i * 0.32)) ** 3])); linea(A, 2, serie(60, i => [8 + i * 3.1, 106 - 6 * sin(i * 0.2)])); });
  chica(9, 'correo', (w, h) => { caja('#0c2930', 0, 0, 56, h); for (let i = 0; i < 7; i++) renglon(T, 8, 12 + i * 16, 40, i + 3); for (let i = 0; i < 9; i++) renglon(i ? '#7fb5b3' : B, 66, 12 + i * 12, 128, i * 5 + 1); });
  // Frentes de equipo de 48 cm, de una, dos y cuatro alturas
  const frente = (w, h, s) => { caja('#1b2023', 0, 0, w, h); caja('#2f3639', 0, 0, w, 1.5); caja('#0a0c0d', 0, h - 1.5, w, 1.5); for (const x of [4, w - 7]) for (const y of h > 30 ? [6, h - 9] : [h / 2 - 1.5]) caja('#6d7679', x, y, 3, 3); }, luz = (c, x, y, t = 3) => caja(c, x, y, t, t);
  const rejilla = (x, y, w, h) => { caja('#090b0c', x, y, w, h); for (let j = 0; j * 4 < h - 2; j++) for (let i = 0; i * 5 < w - 3; i++) caja('#262c2f', x + 1 + i * 5 + (j % 2) * 2.5, y + 1 + j * 4, 1.6, 1.6); };
  for (let c = 0; c < 4; c++) {
    const x = c * 192, s = c * 17 + 2;
    celda('u1' + c, x, 832, 192, 24, null, (w, h) => { frente(w, h, s); if (c % 2) { for (let i = 0; i < 24; i++) { caja('#07090a', 26 + i * 6, 7, 4.4, 9); if (azar(s + i) > 0.3) luz(uno([G, G, A], s + i * 2), 27 + i * 6, 3, 2.4); } } else { rejilla(44, 5, 118, 14); luz(G, 16, 6); luz(T, 24, 6); luz(G, 170, 10); } });
    celda('u1' + (c + 4), x, 856, 192, 24, null, (w, h) => { frente(w, h, s + 5); for (let i = 0; i < 8; i++) { caja('#0c0f10', 22 + i * 18, 4, 16, 16); caja('#3a4246', 24 + i * 18, 6, 9, 12); luz(azar(s + i * 3) > 0.15 ? G : A, 34.5 + i * 18, 6, 2.6); } });
    celda('u2' + c, x, 880, 192, 48, null, (w, h) => { frente(w, h, s + 9); if (c < 2) for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) { caja('#0c0f10', 18 + i * 13, 5 + j * 20, 11.5, 18); caja('#3a4246', 20 + i * 13, 7 + j * 20, 5, 14); luz(azar(s + i * 3 + j) > 0.12 ? G : A, 26.5 + i * 13, 8 + j * 20, 2.6); } else if (c === 2) { rejilla(20, 7, 100, 34); caja('#0a3a42', 128, 9, 42, 16); renglon(T, 131, 13, 34, 2); luz(G, 130, 32); luz(A, 140, 32); luz(G, 150, 32); } else { for (let j = 0; j < 2; j++) for (let i = 0; i < 20; i++) caja('#07090a', 20 + i * 7.5, 6 + j * 19, 5.6, 9); for (let i = 0; i < 10; i++) { q.strokeStyle = uno(['#c04a92', '#8d3c72', '#5f8fb0'], i); q.lineWidth = 3; q.beginPath(); q.moveTo(24 + i * 15, 12 + (i % 2) * 18); q.quadraticCurveTo(30 + i * 13, 50, 96 + i * 4, 49); q.stroke(); } } });
    celda('u4' + c, x, 928, 192, 96, null, (w, h) => { frente(w, h, s + 13); if (c === 0) { rejilla(18, 10, 156, 60); luz(G, 20, 80, 4); luz(G, 30, 80, 4); luz(A, 40, 80, 4); renglon('#7d878a', 120, 80, 50, 2); } else if (c === 1) { for (let i = 0; i < 8; i++) { caja('#0b0e0f', 18 + i * 20, 8, 18, 80); caja('#30383b', 20 + i * 20, 12, 14, 34); luz(G, 24 + i * 20, 52); if (i % 3) luz(T, 24 + i * 20, 60); caja('#5b6467', 24 + i * 20, 72, 6, 10); } } else if (c === 2) { caja('#0a3a42', 20, 12, 76, 40); linea(G, 1.6, serie(30, i => [22 + i * 2.5, 32 - 12 * sin(i * 0.7) * azar(i)])); for (const [a, b, r] of [[122, 30, 13], [158, 30, 13], [36, 74, 8], [62, 74, 8], [88, 74, 8]]) { punto('#0a0c0d', a, b, r + 2); punto('#4a5357', a, b, r); linea(B, 2, [[a, b], [a + r * 0.6, b - r * 0.7]]); } for (let i = 0; i < 5; i++) luz(i % 2 ? A : G, 116 + i * 12, 70, 5); } else { rejilla(18, 8, 70, 78); for (let i = 0; i < 4; i++) { caja('#0b0e0f', 98, 10 + i * 20, 74, 16); renglon(T, 102, 16 + i * 20, 44, i + 2, 4); luz(i === 2 ? A : G, 160, 15 + i * 20, 5); } } });
  }
  // Pilotos, teclado y botonera
  [['verde', G], ['ambar', '#f0a93a'], ['cian', T], ['rojo', '#e8483a'], ['blanca', '#fff3dd'], ['fucsia', '#e25ab0'], ['tenue', '#1a4a50'], ['fria', '#a8c8dc']].forEach(([n, c], i) => celda(n, 768 + (i % 4) * 32, 832 + floor(i / 4) * 32, 32, 32, c));
  celda('teclado', 768, 896, 256, 64, '#0b0e0f', (w, h) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 17; i++) if (!(j === 4 && i > 3 && i < 9)) caja(i > 13 ? '#3a4347' : '#2b3235', 5 + i * 14.6 + (i > 13 ? 4 : 0), 4 + j * 11.6, 12, 9.2); caja('#2b3235', 5 + 4 * 14.6, 50.4, 70, 9.2); });
  celda('botones', 768, 960, 256, 64, '#111618', (w, h) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) caja(uno(['#39434a', '#39434a', '#1f6a58', '#8a6424', '#39434a', '#1d5c63'], i * 3 + j * 7), 8 + i * 17, 7 + j * 18, 13, 12); punto('#050708', 206, 32, 25); punto('#59656b', 206, 32, 17); punto('#8fa0a6', 201, 27, 5); });
  const t = new THREE.CanvasTexture(lienzo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const TODAS = ['ppi', 'barras', 'estado', 'trazos', 'tuberias', 'relojes', 'mapa'];

// Atajos para dibujar un mueble en su propio marco. «img» cuelga una imagen que mira a +Z.
// En calidad baja, lo que no llega a dos palmos cuadrados ni se dibuja: tiradores, bisagras, botones.
function en(p, M) {
  const o = x => ({ marco: M, ...S, ...x }), nimio = (a, b) => !FINO.nivel && a * b < 0.021, cara = ([a, b, c]) => { const m = min(a, b, c); return nimio(a * b * c / m, 1); };
  return {
    p, M, en: (...a) => en(p, M.clone().multiply(a[0].isMatrix4 ? a[0] : en4(...a))), mas: (m, g, x) => p.mas(m, g, o(x)), caja: (m, t, c, x) => cara(t) || p.caja(m, t, c, o(x)), cil: (m, r, l, c, e, x) => nimio(r * 2, l) && nimio(r, r * 4) || p.cil(m, r, l, c, e, o(x)), bola: (m, r, c, x) => p.bola(m, r, c, o(x)),
    torno: (m, f, c, e, x) => p.torno(m, f, c, e, o(x)), tubo: (m, q, r, x) => p.tubo(m, q, r, o({ seg: 5, ...x })), cuerpo: (m, [v, c], x) => p.poliedro(m, v, c, o({ bisel: 0, ...x })),
    img: (celda, w, h, [x, y, z], [a, b, c] = [0, 0, 0]) => (p.cuadros ??= []).push({ celda, w, h, m: M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a, b, c)).setPosition(x, y, z)) }),
    // Las aristas que se dibujan al elegir la pieza, cuando lo visible va sembrado o copiado
    contorno: ([w, h, d], [x, y, z]) => p.partes.get('pintura').siluetas.push(new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z).applyMatrix4(M)),
  };
}
// Cierra la pieza y le añade la malla de sus imágenes, con las UV puestas a mano.
function acabar(p) {
  const g = p.fin(); if (!p.cuadros) return g;
  const geos = p.cuadros.map(({ celda, w, h, m }) => { const q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv, [a, b, c, d] = CELDAS[celda]; for (let i = 0; i < 4; i++) uv.setXY(i, a + (c - a) * uv.getX(i), b + (d - b) * uv.getY(i)); return q.applyMatrix4(m); });
  const malla = new THREE.Mesh(mergeGeometries(geos), MATERIALES.imagen.clone()); malla.userData = { pieza: p.id, corta: false, mat: 'imagen', sinBordes: true }; malla.receiveShadow = true; g.add(malla); return g;
}
// Cuerpo de perfil [z, y] convexo, extruido a lo ancho.
const perfil = (c, x0, x1) => { const n = c.length, i = [...c.keys()]; return [[...c.map(([z, y]) => [x0, y, z]), ...c.map(([z, y]) => [x1, y, z])], [i.map(k => k + n), [...i].reverse(), ...i.map(k => [k, (k + 1) % n, (k + 1) % n + n, k + n])]]; };

// ── Gente ── Mide 1,76 m y mira hacia +Z. Puntos de rodillas, tobillos, codos y manos de cada postura, en metros.
const POSTURAS = {
  pie:     { cad: 0.93, inc: 0.01, rod: [[0.1, 0.5, 0.03], [-0.12, 0.5, 0.06]], pie: [[0.11, 0.1, -0.02], [-0.15, 0.1, 0.05]], codo: [[0.29, 1.13, -0.03], [-0.28, 1.13, -0.05]], mano: [[0.27, 0.88, 0.09], [-0.28, 0.87, 0.05]] },
  consola: { cad: 0.92, inc: 0.09, rod: [[0.1, 0.5, 0.02], [-0.11, 0.5, 0.05]], pie: [[0.11, 0.1, -0.08], [-0.12, 0.1, 0.02]], codo: [[0.29, 1.15, 0.13], [-0.29, 1.14, 0.1]], mano: [[0.17, 1.0, 0.41], [-0.2, 0.98, 0.38]] },
  anda:    { cad: 0.91, inc: 0.04, rod: [[0.09, 0.53, 0.19], [-0.09, 0.49, -0.04]], pie: [[0.09, 0.1, 0.27], [-0.09, 0.17, -0.36]], codo: [[0.27, 1.15, -0.15], [-0.27, 1.16, 0.07]], mano: [[0.25, 0.94, -0.12], [-0.23, 0.97, 0.28]] },
  sentado: { cad: 0.55, inc: 0.03, rod: [[0.12, 0.55, 0.42], [-0.15, 0.55, 0.4]], pie: [[0.13, 0.1, 0.4], [-0.17, 0.1, 0.46]], codo: [[0.28, 0.83, 0.1], [-0.27, 0.84, 0.08]], mano: [[0.16, 0.81, 0.42], [-0.15, 0.81, 0.41]] },
  jarras:  { cad: 0.93, inc: -0.01, rod: [[0.13, 0.5, 0.03], [-0.13, 0.5, 0.03]], pie: [[0.18, 0.1, 0], [-0.17, 0.1, 0.03]], codo: [[0.42, 1.2, -0.08], [-0.42, 1.19, -0.08]], mano: [[0.2, 1.04, 0.05], [-0.2, 1.04, 0.05]] },
  carga:   { cad: 0.92, inc: -0.03, rod: [[0.1, 0.51, 0.08], [-0.11, 0.5, 0.02]], pie: [[0.11, 0.1, 0.06], [-0.13, 0.1, -0.05]], codo: [[0.28, 1.12, 0.08], [-0.28, 1.12, 0.08]], mano: [[0.2, 1.05, 0.34], [-0.2, 1.05, 0.34]] },
};
// Brazo o pierna: una sola piel que pasa por la articulación.
function miembro(puntos, radios, n) {
  const P = puntos.map(q => V(...q));
  return piel(P.map((c, i) => { const t = P[min(P.length - 1, i + 1)].clone().sub(P[max(0, i - 1)]).normalize(), a = V(1, 0, 0.02).addScaledVector(t, -t.x - 0.02 * t.z).normalize(), b = a.clone().cross(t); return serie(n, j => { const g = j / n * PI * 2; return c.clone().addScaledVector(a, cos(g) * radios[i]).addScaledVector(b, sin(g) * radios[i]).toArray(); }); }), { tapas: false });
}
// gorro: 'gorra', 'casco', 'cocina' o null (a pelo). aire: equipo de respiración con su botella. mira: giro, 0 hacia estribor y PI/2 hacia proa.
export function persona(p, x, y, z, ropa, casco, { mira = 0, postura = 'pie', pantalon = { tela: 'uniforme', blanco: 'gris' }[ropa] ?? ropa, gorro = casco === ropa || casco === 'tela' ? 'gorra' : 'casco', aire = false, delantal = false, moño = false, espejo = false } = {}) {
  [ropa, casco, pantalon] = [ropa, casco, pantalon].map(t => t === 'tela' ? 'faena' : t); const fino = FINO.nivel, s0 = x * 1.31 + z * 2.17 + y, e = 0.965 + 0.07 * azar(s0), Q = POSTURAS[postura], L = en(p, en4(x, y, z, mira).multiply(new THREE.Matrix4().makeScale(e, e, e))), dy = Q.cad - 0.93, k = espejo ? -1 : 1, F = ([a, b, c]) => [a * k, b, c];
  const n = fino ? 6 : 4, m = fino ? 9 : 6, aro = (h, a, b, d = 0) => serie(m, i => { const t = i / m * PI * 2; return [cos(t) * a, h + dy, d + Q.inc * (h - 0.93) / 0.5 + sin(t) * b]; }), zc = Q.inc * 1.45, tapado = ropa === 'naranja';
  // Tronco, cinturón, piernas y botas
  L.mas(pantalon, piel([aro(0.83, 0.14, 0.1), aro(0.96, 0.172, 0.118)], { tapas: false })); L.mas(ropa, piel([aro(0.955, 0.173, 0.119), aro(1.08, 0.158, 0.108), aro(1.28, 0.19, 0.122), aro(1.42, 0.185, 0.098), aro(1.5, 0.075, 0.062)], { tapas: false }));
  if (fino) L.mas(tapado ? 'blanco' : 'negro', piel([aro(0.955, 0.178, 0.124), aro(0.995, 0.174, 0.122)], { tapas: false }));
  for (const i of [0, 1]) {
    const s = (i ? -1 : 1) * k, [px, py, pz] = F(Q.pie[i]), lejos = py > 0.12 ? 0.5 : 0; L.mas(pantalon, miembro([[s * 0.082, Q.cad - 0.01, 0], F(Q.rod[i]), [px, py - 0.02, pz]], [0.098, 0.074, 0.066], n)); L.cuerpo('negro', perfil([[-0.1, 0], [0.18, 0], [0.18, 0.045], [0.07, 0.12], [-0.1, 0.13]], -0.052, 0.052), { pos: [px, py - 0.1 - lejos * 0.02, pz], rot: [lejos, (i ? -1 : 1) * k * 0.12, 0] });
    const [cx, cy, cz] = F(Q.codo[i]), h = F(Q.mano[i]); L.mas(ropa, miembro([[s * 0.12, 1.435 + dy, zc * 0.6], [s * 0.205, 1.375 + dy, zc * 0.6], [cx, cy, cz], h], [0.05, 0.062, 0.05, 0.037], n)); L.mas(tapado ? 'negro' : 'piel', fino ? new THREE.SphereGeometry(0.048, 5, 3) : new THREE.OctahedronGeometry(0.05), { pos: h });
    if (tapado && fino) L.mas('blanco', miembro([[px * 0.75 + F(Q.rod[i])[0] * 0.25, 0.22, pz * 0.7 + F(Q.rod[i])[2] * 0.3], [px * 0.68 + F(Q.rod[i])[0] * 0.32, 0.27, pz * 0.62 + F(Q.rod[i])[2] * 0.38]], [0.075, 0.076], n));
  }
  // Cabeza, pelo y lo que lleve encima
  const Hy = 1.655 + dy, pelo = uno(['pelo', 'pelo', 'pelo', 'rubio'], s0 * 3.3); if (fino) L.mas('piel', new THREE.CylinderGeometry(0.05, 0.056, 0.14, 7, 1, true), { pos: [0, 1.525 + dy, zc * 0.95] });
  L.mas('piel', new THREE.SphereGeometry(0.1, fino ? 8 : 6, fino ? 6 : 3), { pos: [0, Hy, zc + 0.015], esc: [0.8, 1.15, 0.96] });
  if (!aire && (fino || !gorro)) L.mas(pelo, new THREE.SphereGeometry(0.1, fino ? 8 : 6, fino ? 4 : 2, 0, PI * 2, 0, 1.95), { pos: [0, Hy + 0.02, zc - 0.012], esc: [0.88, 1.08, 0.94], rot: [-0.25, 0, 0] }); if (moño && fino) L.bola(pelo, 0.045, [0, Hy + 0.01, zc - 0.115], { seg: 7, seg2: 5 });
  if (gorro === 'gorra') { L.torno(casco, [[0.1, 0], [0.104, 0.045], [0.086, 0.092], [0, 0.108]], [0, Hy + 0.022, zc + 0.003], 'y', { seg: 10 }); L.caja(casco, [0.13, 0.014, 0.1], [0, Hy + 0.035, zc + 0.125], { rot: [0.15, 0, 0] }); }
  else if (gorro === 'casco') { L.torno(casco, [[0.15, 0], [0.122, 0.012], [0.122, 0.05], [0.098, 0.105], [0, 0.135]], [0, Hy + 0.025, zc], 'y', { seg: 11 }); }
  else if (gorro === 'cocina') { L.torno(casco, [[0.092, 0], [0.094, 0.07], [0.125, 0.11], [0.105, 0.16], [0, 0.175]], [0, Hy + 0.04, zc], 'y', { seg: 10 }); }
  if (delantal) L.mas('sabana', piel([serie(5, i => [(i / 4 - 0.5) * 0.34, 0.5 + dy, 0.15 - 0.05 * abs(i / 2 - 1)]), serie(5, i => [(i / 4 - 0.5) * 0.34, 1.0 + dy, 0.142 - 0.05 * abs(i / 2 - 1)]), serie(5, i => [(i / 4 - 0.5) * 0.22, 1.32 + dy, 0.137 - 0.03 * abs(i / 2 - 1)])].reverse(), { cerrada: false }));
  if (tapado && fino) L.mas('blanco', piel([aro(1.2, 0.183, 0.124), aro(1.25, 0.19, 0.127)], { tapas: false }));
  if (aire) { L.caja('negro', [0.13, 0.13, 0.08], [0, Hy - 0.015, zc + 0.095], { bisel: fino ? 0.03 : 0 }); L.caja('gris', [0.1, 0.045, 0.01], [0, Hy + 0.012, zc + 0.136], { rot: [-0.1, 0, 0] }); L.cil('amarillo', 0.075, 0.46, [0, 1.2 + dy, zc - 0.21], 'y', { seg: 9, bisel: fino ? 0.03 : 0 }); if (fino) { L.tubo('negro', [[0, Hy - 0.06, zc + 0.12], [0.12 * k, 1.4 + dy, zc + 0.13], [0.16 * k, 1.36 + dy, zc - 0.06]], 0.018, { seg: 4 }); for (const s of [-1, 1]) L.caja('negro', [0.045, 0.42, 0.02], [s * 0.1, 1.27 + dy, zc * 0.7 + 0.115], { rot: [-0.05, 0, 0] }); } }
}

// ── Muebles ──
// Silla de trabajo. Con ruedas, o atornillada a la cubierta: con mala mar no puede salir rodando.
function silla(L, { ruedas = false, tapiz = 'tapiz' } = {}) {
  const f = FINO.nivel; L.caja(tapiz, [0.5, 0.1, 0.48], [0, 0.45, 0.02], { bisel: f ? 0.03 : 0 }); L.caja('oscuro', [0.4, 0.05, 0.38], [0, 0.385, 0.01]);
  L.caja(tapiz, [0.46, 0.5, 0.08], [0, 0.8, -0.24], { bisel: f ? 0.03 : 0, rot: [-0.13, 0, 0] }); L.caja('gris', [0.4, 0.42, 0.03], [0, 0.79, -0.29], { rot: [-0.13, 0, 0] }); L.caja(tapiz, [0.28, 0.15, 0.07], [0, 1.14, -0.29], { rot: [-0.13, 0, 0] });
  L.caja('oscuro', [0.09, 0.5, 0.03], [0, 0.6, -0.285], { rot: [-0.13, 0, 0] }); if (f) for (const s of [-1, 1]) { L.caja('oscuro', [0.03, 0.22, 0.05], [s * 0.275, 0.53, -0.02]); L.caja('goma', [0.06, 0.035, 0.28], [s * 0.28, 0.65, 0.02]); }
  L.cil('acero', 0.035, 0.3, [0, 0.23, 0], 'y', { seg: 7, abierto: true });
  if (ruedas) for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 + 0.3; L.caja('oscuro', [0.27, 0.035, 0.045], [cos(a) * 0.14, 0.09, -sin(a) * 0.14], { rot: [0, a, 0] }); L.cil('negro', 0.032, 0.05, [cos(a) * 0.27, 0.035, -sin(a) * 0.27], 'x', { seg: 6 }); }
  else L.torno('gris', [[0.2, 0], [0.2, 0.025], [0.07, 0.05], [0.05, 0.16]], [0, 0, 0], 'y', { seg: 9 });
}
// Consola: dos cajoneras, tablero con el canto acolchado y, encima, el mueble inclinado de las pantallas.
const CARA = new THREE.Matrix4().makeRotationX(-0.226).setPosition(0, 0.8, -0.02);
function consola(L) {
  const f = FINO.nivel, D = L.en(CARA);
  L.caja('negro', [1.36, 0.1, 0.5], [0, 0.05, -0.03]); L.caja('oscuro', [1.42, 0.62, 0.05], [0, 0.42, -0.3]); L.caja('oscuro', [1.52, 0.055, 0.74], [0, 0.745, 0], { bisel: f ? 0.012 : 0 }); L.cil('goma', 0.032, 1.5, [0, 0.745, 0.375], 'x', { seg: 6 });
  for (const s of [-1, 1]) { L.caja('gris', [0.27, 0.62, 0.58], [s * 0.605, 0.41, 0.01], { bisel: 0 }); if (!f) continue; L.caja('grisClaro', [0.21, 0.26, 0.016], [s * 0.605, 0.55, 0.305]); L.caja('lamasFinas', [0.21, 0.2, 0.014], [s * 0.605, 0.27, 0.305]); L.caja('acero', [0.09, 0.018, 0.03], [s * 0.605, 0.62, 0.318]); }
  L.cuerpo('gris', perfil([[-0.36, 0.77], [0, 0.77], [-0.02, 0.8], [-0.2, 1.58], [-0.36, 1.58]], -0.75, 0.75), { bisel: f ? 0.018 : 0 });
  for (const s of [-1, 1]) D.caja('negro', [0.69, 0.47, 0.03], [s * 0.36, 0.29, 0.012]); D.caja('oscuro', [1.41, 0.19, 0.02], [0, 0.65, 0.008]); D.caja('lamasFinas', [0.26, 0.13, 0.012], [0.5, 0.65, 0.02]);
  L.caja('negro', [0.47, 0.024, 0.19], [-0.17, 0.784, 0.18]); L.caja('negro', [0.4, 0.024, 0.19], [0.38, 0.784, 0.18]); if (f) for (const s of [-1, 1]) L.tubo('acero', [[s * 0.79, 0.95, -0.1], [s * 0.79, 1.35, -0.19]], 0.016, { seg: 4 });
}
// Las imágenes de una consola: cambian de una a otra.
function pantallas(L, s, cuales = TODAS) {
  const D = L.en(CARA), i = floor(azar(s) * cuales.length); D.img(cuales[i], 0.64, 0.42, [-0.36, 0.29, 0.03]); D.img(cuales[(i + 1 + floor(azar(s + 5) * (cuales.length - 1))) % cuales.length], 0.64, 0.42, [0.36, 0.29, 0.03]); D.img('botones', 0.52, 0.13, [-0.36, 0.65, 0.02]);
  for (let j = 0; j < 4; j++) D.img(uno(['verde', 'verde', 'ambar', 'cian', 'tenue'], s + j * 2.3), 0.035, 0.035, [0.02 + j * 0.07, 0.65, 0.02]); L.img('teclado', 0.44, 0.16, [-0.17, 0.798, 0.18], [-PI / 2, 0, 0]); L.img('botones', 0.37, 0.16, [0.38, 0.798, 0.18], [-PI / 2, 0, 0]);
}
// Armario de equipos: zócalo, cuerpo, cerco hundido y puerta de rejilla con un vano por el que se ven los equipos.
function armario(L, color, cerco = 'negro', puerta = true) {
  const f = FINO.nivel; L.caja('negro', [0.9, 0.1, 0.84], [0, 0.05, -0.02]); L.caja(color, [0.98, 1.96, 0.9], [0, 1.08, -0.05], { bisel: f ? 0.02 : 0 }); L.caja('negro', [0.84, 1.84, 0.01], [0, 1.09, 0.402]);
  for (const s of [-1, 1]) L.caja(color, [0.07, 1.96, 0.1], [s * 0.455, 1.08, 0.45]); for (const y of [0.13, 2.03]) L.caja(color, [0.84, 0.07, 0.1], [0, y, 0.45]);
  if (puerta) for (const s of [-1, 1]) L.caja('malla', [0.085, 1.72, 0.012], [s * 0.33, 1.08, 0.498]); if (puerta && f) { for (const s of [-1, 1]) { L.caja(cerco, [0.045, 1.8, 0.025], [s * 0.395, 1.08, 0.5]); L.caja(cerco, [0.018, 1.76, 0.022], [s * 0.28, 1.08, 0.5]); } for (const y of [0.2, 1.96]) L.caja(cerco, [0.8, 0.045, 0.025], [0, y, 0.5]); L.caja('acero', [0.025, 0.2, 0.035], [0.395, 1.12, 0.52]); }
  L.caja('oscuro', [0.5, 0.05, 0.3], [0, 2.085, -0.2]);
}
// Equipos de distinta altura, de abajo arriba, y sus pilotos.
function equipos(L, s, clases = ['u1', 'u1', 'u2', 'u2', 'u4'], cable = null) {
  let y = 0.2, i = 0; while (y < 1.9) { const c = uno(clases, s + i * 1.37), h = min({ u1: 0.088, u2: 0.176, u4: 0.352 }[c.slice(0, 2)], 1.94 - y), v = c.length > 2 ? '' : floor(azar(s * 3 + i * 7.1) * (c === 'u1' ? 8 : 4)); if (azar(s + i * 11.3) > 0.12) { L.img(c + v, 0.78, h - 0.012, [0, y + h / 2, 0.43 + 0.012 * (i % 3)]); if (h > 0.1 && FINO.nivel) L.img(uno(['verde', 'verde', 'verde', 'cian', 'ambar'], s + i * 4.4), 0.05, 0.028, [0.2, y + h * 0.7, 0.46]); } y += h; i++; }
  if (cable && FINO.nivel) for (const q of [-1, 1]) L.tubo(cable, [[q * 0.2, 0.5 + azar(s + q) * 0.5, 0.47], [q * 0.265, 0.9, 0.485], [q * 0.265, 1.6, 0.485], [q * 0.18, 1.8, 0.47]], 0.014, { seg: 4 });
}
// Bandeja de cables: larguero a cada lado, travesaños, colgadores y el mazo dentro.
function bandeja(L, largo, alto, cables = ['negro', 'gris', 'negro', 'oscuro']) {
  for (const s of [-1, 1]) L.caja('gris', [largo, 0.09, 0.02], [largo / 2, 0, s * 0.2]); const n = max(2, Math.round(largo / 0.6)); for (let i = 0; i <= n; i++) L.caja('gris', [0.035, 0.02, 0.4], [largo * i / n, -0.035, 0]);
  if (!FINO.nivel) cables = ['negro']; cables.forEach((c, i) => L.cil(c, 0.032, largo, [largo / 2, 0.005, -0.12 + i * 0.24 / max(1, cables.length - 1)], 'x', { seg: 5, abierto: true })); for (let x = 0.4; x < largo; x += 1.7) for (const s of [-1, 1]) L.caja('gris', [0.025, alto, 0.025], [x, alto / 2, s * 0.21]);
}
// Módulo de tres literas: costados, somieres, colchón, manta, almohada, luz de lectura y cortina a medio correr.
// Las de la fila del fondo se ven por los huecos y van más sencillas.
function litera(L, mantas, tapas, f = FINO.nivel) {
  for (const s of [-1, 1]) { L.caja('interior', [0.05, 2.24, 0.78], [s * 1.005, 1.13, 0]); if (FINO.nivel) L.caja('gris', [0.06, 2.3, 0.045], [s * 1.005, 1.15, 0.385]); }
  L.caja('gris', [1.96, 0.24, 0.7], [0, 0.18, -0.02]); if (FINO.nivel) for (const x of [-0.5, 0.5]) { L.caja('interior', [0.92, 0.19, 0.02], [x, 0.18, 0.335]); if (f) L.caja('oscuro', [0.14, 0.03, 0.025], [x, 0.21, 0.35]); } L.caja('interior', [2.0, 0.03, 0.78], [0, 2.25, 0]); L.caja('interior', [1.96, 1.9, 0.02], [0, 1.27, -0.38]);
  for (let k = 0; k < 3; k++) {
    const y = 0.36 + k * 0.72, t = min(0.655, 2.23 - y); if (f) L.caja('gris', [1.96, 0.05, 0.74], [0, y, 0]); L.caja('interior', [1.96, 0.1, 0.025], [0, y + 0.01, 0.375]); L.caja('sabana', [1.88, 0.13, 0.68], [0, y + 0.09, 0], { bisel: 0 });
    L.caja(mantas[k], [1.3, 0.16, 0.78], [-0.28, y + 0.12, 0.015], { bisel: f ? 0.03 : 0 }); if (f) L.caja('sabana', [0.16, 0.165, 0.782], [0.36, y + 0.12, 0.015]); L.caja('blanco', [0.34, 0.1, 0.5], [0.74, y + 0.175, -0.02], { bisel: f ? 0.035 : 0 });
    if (f) { L.cil('acero', 0.012, 1.95, [0, y + t, 0.37], 'x', { seg: 4, abierto: true }); }
    const a = tapas[k], N = f ? floor(a * 13) : 2; if (a) L.mas('cortina', piel([t, 0.05].map(h => serie(N + 1, i => [-0.96 + a * 1.9 * i / N, y + h, 0.37 + (i % 2 ? 0.028 : -0.014)])), { cerrada: false }));
  }
  if (f && tapas[0]) { for (const z of [-0.1, 0.2]) L.caja('acero', [0.025, 1.9, 0.025], [1.06, 1.1, z]); for (let i = 0; i < 6; i++) L.caja('acero', [0.025, 0.025, 0.3], [1.06, 0.35 + i * 0.3, 0.05]); }
}
// Pantalla de luz pegada al techo
function plafon(L, lugares, z = -1, largo = 1.3, color = 'blanca') { for (const [x, y] of lugares) { L.caja('blanco', [largo, 0.07, 0.18], [x, y, z]); L.img(color, largo - 0.1, 0.045, [x, y, z + 0.092]); L.img(color, largo - 0.1, 0.13, [x, y - 0.037, z], [PI / 2, 0, 0]); } }
// Taquilla de chapa, de dos puertas
function taquilla(L, color = 'gris') { L.caja('negro', [0.62, 0.08, 0.5], [0, 0.04, 0]); L.caja(color, [0.68, 1.9, 0.56], [0, 1.03, 0], { bisel: 0 }); for (const s of [-1, 1]) { L.caja('grisClaro', [0.31, 1.8, 0.016], [s * 0.163, 1.03, 0.284]); L.caja('oscuro', [0.02, 0.12, 0.03], [s * 0.04, 1.05, 0.295]); L.caja('lamasFinas', [0.17, 0.16, 0.006], [s * 0.163, 1.78, 0.293]); } }

export function crearHabitaculos(P) {
  const g = {}, fino = FINO.nivel, molde = (fn, ...a) => { const p = P('molde'); fn(en(p, new THREE.Matrix4()), ...a); return p; }, suelto = p => en(p, new THREE.Matrix4());
  if (!MATERIALES.imagen) { const t = crearAtlas(); MATERIALES.imagen = new THREE.MeshStandardMaterial({ name: 'imagen', map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.95, roughness: 0.5, envMapIntensity: 0.6 }); }
  const moldeConsola = molde(consola), sillaFija = molde(silla), sillaRuedas = molde(silla, { ruedas: true }), gente = P('dotacion');

  // ── CIC ──
  const ci = P('cic'), mesas = [], sillas = [], CI = suelto(ci);
  for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) {
    if (f === 1 && i === 3) continue;                                                            // ahí va la mesa grande
    const x = 19.6 + i * 2.7, z = -1.3 - f * 2.4, lado = !f && i === 2 ? 0.47 : 0, giro = PI + (azar(f * 5 + i) - 0.5) * 0.5, M = en4(x, Y2, z);  // la del centro se sienta a un lado: delante cuelga una toma contra incendios
    mesas.push(M); pantallas(en(ci, M), f * 4 + i + 1); const ocupada = [[1, 0, 1, 1], [0, 1, 0], [1, 0, 1, 0]][f][i]; sillas.push(en4(x + lado, Y2, z + (ocupada ? 0.66 : 0.8), ocupada ? PI : giro));
    if (ocupada) persona(gente, x + lado, Y2, z + 0.66, 'tela', 'tela', { mira: PI, postura: 'sentado', gorro: (f + i) % 2 ? 'gorra' : null, moño: i === 2 });
  }
  ci.sembrar(moldeConsola, mesas); ci.sembrar(sillaFija, sillas);
  // Mesa de situación, con la carta tumbada y pasamanos alrededor
  const mt = en(ci, en4(28.95, Y2, -3.0)); mt.caja('negro', [2.8, 0.1, 1.2], [0, 0.05, 0]); mt.caja('gris', [3.0, 0.62, 1.4], [0, 0.41, 0], { silueta: undefined }); mt.cuerpo('oscuro', perfil([[-0.7, 0.72], [0.7, 0.72], [0.8, 0.84], [0.8, 0.9], [-0.8, 0.9], [-0.8, 0.84]], -1.6, 1.6), { bisel: 0.015 });
  for (const x of [-1, 0, 1]) { mt.caja('grisClaro', [0.84, 0.46, 0.02], [x, 0.42, 0.705]); mt.caja('lamasFinas', [0.6, 0.16, 0.02], [x, 0.32, 0.715]); mt.caja('acero', [0.12, 0.02, 0.03], [x, 0.58, 0.725]); } mt.img('carta', 2.86, 1.3, [0, 0.904, 0], [-PI / 2, 0, 0]);
  mt.mas('acero', cordon([[-1.6, 0.86, 0.87], [1.6, 0.86, 0.87], [1.67, 0.86, 0.8], [1.67, 0.86, -0.8], [1.6, 0.86, -0.87], [-1.6, 0.86, -0.87], [-1.67, 0.86, -0.8], [-1.67, 0.86, 0.8]], 0.018, { lados: 4, cerrado: true }));
  // Pantallas murales con su marco
  ['radar', 'carta', 'tabla', 'buque'].forEach((c, i) => { const m = en(ci, en4(19.7 + i * 2.8, Y2 + 1.62, -7.85)); m.caja('negro', [2.6, 1.4, 0.08], [0, 0, 0], { bisel: 0.02, silueta: undefined }); m.caja('gris', [2.2, 0.5, 0.2], [0, 0, -0.12]); m.img(c, 2.48, 1.28, [0, 0, 0.042]); m.img('verde', 0.05, 0.03, [1.15, -0.67, 0.042]); });
  plafon(CI, [[20.9, 5.85], [26.3, 5.85]], -0.9, 1.3, 'fria'); for (const M of mesas) en(ci, M).contorno([1.5, 1.58, 0.72], [0, 0.79, 0]);
  g.cic = acabar(ci);
  persona(gente, 21.0, Y2, 0.05, 'tela', 'tela', { mira: PI - 0.35, postura: 'jarras', gorro: null }); persona(gente, 29.6, Y2, -4.25, 'tela', 'tela', { mira: 0.1, postura: 'consola', gorro: null }); persona(gente, 26.85, Y2, -2.7, 'tela', 'tela', { mira: PI / 2 + 0.2, postura: 'pie' });

  // ── Salas de servidores ──
  const negro = molde(armario, 'oscuro'), redes = molde(armario, 'red', 'oscuro');
  const sala = (idS, idN, x0) => {
    const s = P(idS), n = P(idN), F = [], N = suelto(n), hueco = x0 > 0 ? 0.25 : 0;             // en la de proa, la fila del fondo se retira para dejar pasar el conducto de aire
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) { const M = en4(x0 + 1.8 + i * 1.15, Y2, -2.2 - f * (2.9 + hueco)); F.push(M); equipos(en(s, M), x0 + f * 40 + i * 3.7, ['u1', 'u20', 'u21', 'u40', 'u41', 'u1', 'u22']); }
    for (let f = 0; f < 2; f++) { const z = -2.45 - f * (2.9 + hueco), B = en(s, en4(x0 + 1.2, Y2 + 2.38, z)); bandeja(B, f ? 6 : 7.4, 0.42); for (let i = 0; i < 5; i++) for (const q of fino ? [-0.14, 0, 0.14] : [0]) B.tubo(q ? 'negro' : 'gris', [[0.6 + i * 1.15 + q, -0.3, 0.05], [0.6 + i * 1.15 + q * 0.6, 0.02, 0.04 * q]], 0.026); }
    s.sembrar(negro, F); for (const M of F) en(s, M).contorno([0.98, 2.06, 0.95], [0, 1.07, 0]);
    const G = serie(2, i => en4(x0 + 9.2 + i * 1.15, Y2, -2.2)); n.copiar(redes, G); G.forEach((M, i) => { const A = en(n, M); equipos(A, x0 + i * 9 + 2, ['u23', 'u1', 'u23', 'u11', 'u41'], 'magenta'); A.contorno([0.98, 2.06, 0.95], [0, 1.07, 0]); });
    plafon(suelto(s), [[x0 + 2.6, 5.86], [x0 + 6.4, 5.86]], -0.9); n.tubo('magenta', [[x0 + 9.2, Y2 + 2.05, -2.2], [x0 + 9.2, 5.5, -2.2], [x0 + 9.2, 5.5, 0.2]], 0.07); N.tubo('red', [[x0 + 10.35, Y2 + 2.05, -2.2], [x0 + 10.35, 5.42, -2.2], [x0 + 9.2, 5.42, -2.2]], 0.05, { seg: 8 }); N.torno('oscuro', [[0.13, 0], [0.13, 0.04], [0.085, 0.06], [0.085, 0.12]], [x0 + 9.2, Y2 + 2.06, -2.2], 'y', { seg: 10 });
    g[idS] = acabar(s); g[idN] = acabar(n);
  };
  sala('servidores-proa', 'nucleo-proa', 3); sala('servidores-popa', 'nucleo-popa', -39);
  // Cortafuegos: un armario más, en naranja, con su murete de ladrillos en la placa
  const cf = P('cortafuegos'), CF = en(cf, en4(15.4, Y2, -2.2)); armario(CF, 'muro', 'oscuro'); equipos(CF, 5, ['u11', 'u20', 'u22', 'u13'], 'naranja'); CF.contorno([0.98, 2.06, 0.95], [0, 1.07, 0]);
  CF.caja('naranja', [0.46, 0.34, 0.02], [0, 1.72, 0.51]); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = -0.21 + j * 0.15 + (i % 2) * 0.07, b = min(a + 0.13, 0.21); CF.caja('blanco', [b - a, 0.055, 0.012], [(a + b) / 2, 1.62 + i * 0.07, 0.522]); } CF.tubo('naranja', [[0, 2.08, -0.2], [0, 2.4, -0.2], [-0.9, 2.4, -0.2]], 0.045, { seg: 7 }); g.cortafuegos = acabar(cf);
  // Baterías: bastidor abierto, vasos con sus bornes y las pletinas de cobre que los unen
  const bt = P('baterias'); for (let i = 0; i < 4; i++) {
    const B = en(bt, en4(11 + i * 1.05, Y2, -5.6)); for (const x of [-0.45, 0.45]) for (const z of [-0.36, 0.36]) B.caja('gris', [0.05, 1.74, 0.05], [x, 0.87, z]);
    for (let j = 0; j < 4; j++) { const y = 0.12 + j * 0.42; B.caja('grisClaro', [0.93, 0.035, 0.76], [0, y, 0], j ? {} : { silueta: undefined }); B.caja('gris', [0.88, 0.05, 0.02], [0, y + 0.06, 0.375]); for (let v = fino ? 0 : 1; v < (fino ? 3 : 2); v++) { const x = -0.28 + v * 0.28; B.caja(v % 2 ? 'oscuro' : 'tapiz', [fino ? 0.25 : 0.82, 0.24, 0.62], [x, y + 0.14, 0], { bisel: 0 }); if (fino) B.caja(v % 2 ? 'negro' : 'rojo', [0.05, 0.05, 0.05], [x, y + 0.285, 0.22]); B.img('verde', 0.05, 0.03, [x + 0.05, y + 0.2, 0.312]); } B.caja('cobre', [0.62, 0.02, 0.035], [0, y + 0.3, 0.22]); }
    B.caja('grisClaro', [0.95, 0.04, 0.8], [0, 1.74, 0]);
  } en(bt, en4(11, Y2 + 1.9, -5.7)).tubo('negro', [[0.4, -0.1, 0], [0.4, 0.1, 0], [3.2, 0.1, 0]], 0.045, { seg: 6 }); g.baterias = acabar(bt);

  // ── Central de plataforma y material de los trozos ──
  const cp = P('central-plataforma'), CP = serie(4, i => en4(-23.4 + i * 2.2, Y2, -2.7));
  cp.copiar(moldeConsola, CP); CP.forEach((M, i) => { const L = en(cp, M); pantallas(L, i * 2 + 31, ['tuberias', 'relojes', 'barras', 'estado', 'trazos']); L.contorno([1.5, 1.58, 0.72], [0, 0.79, 0]); });
  cp.copiar(sillaRuedas, [en4(-23.3, Y2, -2.02, PI + 0.1), en4(-21.0, Y2, -1.75, PI + 0.7), en4(-19.0, Y2, -2.02, PI), en4(-16.5, Y2, -1.8, PI - 0.9)]);
  const mu = en(cp, en4(-20.2, Y2 + 1.55, -5.4)); mu.caja('oscuro', [8.7, 1.66, 0.1], [0, 0, 0], { bisel: 0.02, silueta: undefined }); mu.caja('gris', [8.7, 0.08, 0.16], [0, -0.87, 0.02]); for (const x of [-4.1, -1.4, 1.4, 4.1]) mu.caja('gris', [0.12, 1.5, 0.12], [x, -0.8, -0.1]);
  ['buque', 'tabla', 'carta'].forEach((c, i) => { const x = -2.85 + i * 2.85; mu.caja('negro', [2.74, 1.5, 0.05], [x, 0, 0.06]); mu.img(c, 2.6, 1.4, [x, 0, 0.087]); mu.img('verde', 0.05, 0.03, [x + 1.25, -0.725, 0.087]); });
  plafon(suelto(cp), [[-22.3, 5.86], [-17.8, 5.86], [-13.4, 5.86]], -0.9); g['central-plataforma'] = acabar(cp);
  persona(gente, -23.3, Y2, -2.02, 'tela', 'tela', { mira: PI, postura: 'sentado' }); persona(gente, -19.0, Y2, -2.02, 'tela', 'tela', { mira: PI, postura: 'sentado', gorro: null, moño: true }); persona(gente, -21.9, Y2, -1.05, 'tela', 'tela', { mira: PI + 0.3, postura: 'pie', gorro: null });

  const tr = P('trozos'), TR = suelto(tr);
  ['pie', 'jarras', 'carga', 'pie'].forEach((postura, i) => persona(tr, -14.9 + i * 0.95, Y2, -1.2 + 0.12 * (i % 2), 'naranja', 'amarillo', { postura, aire: true, mira: [0.35, -0.1, 0.25, -1.75][i], espejo: i === 3 }));
  TR.cil('acero', 0.03, 0.34, [-13.0, Y2 + 1.05, -0.84], 'x', { seg: 8 }); TR.torno('bronce', [[0.03, 0], [0.03, 0.12], [0.055, 0.2]], [-12.83, Y2 + 1.05, -0.84], 'x', { seg: 8 });  // la lanza que sujeta el tercero
  // Armario rojo abierto, con las mangueras adujadas y sus lanzas
  const ar = en(tr, en4(-13.2, Y2, -4.6)); ar.caja('negro', [2.5, 0.08, 0.42], [0, 0.04, 0]); ar.caja('incendios', [2.6, 1.76, 0.36], [0, 0.96, -0.07], { silueta: undefined, ao: 0.8 }); for (const y of [0.11, 1.8]) ar.caja('rojo', [2.6, 0.08, 0.5], [0, y, 0]); for (const x of [-1.27, -0.42, 0.42, 1.27]) ar.caja('rojo', [0.06, 1.7, 0.5], [x, 0.95, 0]);
  for (let i = 0; i < 3; i++) { const x = -0.85 + i * 0.85; ar.cil('acero', 0.045, 0.3, [x, 1.38, 0.18], 'z', { seg: 8 }); for (const [r, z, q] of [[0.28, 0.17, 0.06], [0.16, 0.19, 0.055]]) ar.mas('sabana', new THREE.TorusGeometry(r, q, fino ? 5 : 3, fino ? 13 : 8), { pos: [x, 1.38, z] }); ar.torno('bronce', [[0.035, -0.2], [0.03, 0], [0.05, 0.1], [0.035, 0.24]], [x - 0.2, 0.72, 0.16], 'y', { seg: 7 }); ar.caja('cabo', [0.3, 0.3, 0.2], [x + 0.12, 0.36, 0.1], { bisel: 0.03 }); ar.caja('oscuro', [0.75, 0.03, 0.4], [x, 0.98, 0.04]); }
  for (const s of [-1, 1]) { const D = ar.en(s * 1.3, 0, 0.25, s * 1.15); D.caja('rojo', [0.6, 1.66, 0.03], [s * 0.3, 0.95, 0]); D.caja('acero', [0.03, 0.14, 0.03], [s * 0.55, 0.95, 0.03]); }
  // Puntales de madera apoyados en su percha, y la caja de las cuñas
  for (let i = 0; i < 6; i++) TR.caja('madera', [0.14, 2.15, 0.14], [-17.0 + i * 0.23, Y2 + 1.1, -4.72 + 0.03 * (i % 2)], { rot: [0.1, 0, 0.012 * (i - 2)], bisel: 0.01, silueta: undefined }); for (const y of [0.45, 1.55]) TR.caja('gris', [1.55, 0.06, 0.05], [-16.42, Y2 + y, -4.6 - (y - 0.45) * 0.1 + 0.08]); TR.caja('gris', [1.55, 0.08, 0.35], [-16.42, Y2 + 0.04, -4.6]);
  for (let i = 0; i < 6; i++) tr.tronco('madera', [-17.2 + i * 0.34, -16.95 + i * 0.34, -4.05, -3.6, Y2 + 0.02], [-17.2 + i * 0.34, -16.95 + i * 0.34, -4.05, -3.98, Y2 + 0.32 + 0.05 * (i % 2)], { bisel: 0, relieve: 0 });
  g.trozos = acabar(tr);

  // ── Vida a bordo ──
  const al = P('alojamientos'), tipos = [molde(litera, ['manta', 'colcha', 'manta'], [0, 0.55, 0.3]), molde(litera, ['colcha', 'manta', 'colcha'], [0.45, 0, 0.8]), molde(litera, ['colcha', 'colcha', 'manta'], [0.3, 0.7, 0], 0)], camas = [[], [], []];
  for (const [x0, y] of [[18.6, Y3], [-51.4, Y2]]) for (let f = 0; f < 1 + fino; f++) for (let i = 0; i < 5; i++) { const M = en4(x0 + i * 2.35, y, -1.6 - f * 3.2); camas[f ? 2 : i % 2].push(M); }
  for (let i = 0; i < 4; i++) taquilla(en(al, en4(18.4 + i * 0.75, Y3, -7.0))); for (let i = 0; i < 4; i++) taquilla(en(al, en4(-40.9 - i * 0.72, Y2, -7.4))); tipos.forEach((t, i) => al.sembrar(t, camas[i])); for (const M of camas.flat()) en(al, M).contorno([2.06, 2.26, 0.78], [0, 1.13, 0]);
  camas.slice(0, 2).forEach((c, i) => { for (const M of c) for (let k = 0; k < 3; k++) en(al, M).img('blanca', 0.14, 0.04, [0.72, 0.36 + k * 0.72 + (k < 2 ? 0.56 : 0.34), -0.365]); });  // luces de lectura
  plafon(suelto(al), [[19.8, 2.95], [24.5, 2.95], [28.2, 2.95], [-50.2, 5.86], [-46.7, 5.86], [-43.2, 5.86]], -0.75); g.alojamientos = acabar(al);

  // Comedor: mesas fijas con sus taburetes volados. Bandejas, vasos y una jarra
  const ck = P('cocina'), CK = suelto(ck), taburete = [-0.6, 0.6].flatMap(q => [-0.75, 0.75].map(s => [q, s]));
  const mesa = molde(L => {
    L.caja('interior', [1.9, 0.05, 0.9], [0, 0.775, 0], { bisel: fino ? 0.012 : 0 }); L.caja('acero', [1.92, 0.025, 0.92], [0, 0.752, 0]); for (const x of [-0.6, 0.6]) { L.cil('acero', 0.05, 0.7, [x, 0.38, 0], 'y', { seg: 8, abierto: true }); L.cil('oscuro', 0.13, 0.03, [x, 0.015, 0], 'y', { seg: 10 }); L.caja('acero', [0.05, 0.05, 1.5], [x, 0.3, 0]); }
    for (const [q, s] of taburete) { L.cil('acero', 0.028, 0.18, [q, 0.37, s], 'y', { seg: 6, abierto: true }); L.torno('bidon', [[0.17, 0.44], [0.19, 0.46], [0.18, 0.5], [0, 0.51]], [0 + q, 0, s], 'y', { seg: 12 }); }
    taburete.forEach(([q, s], i) => { const z = s * 0.35; L.caja('grisClaro', [0.42, 0.018, 0.3], [q, 0.81, z]); if (fino) { L.torno('blanco', [[0.07, 0.82], [0.115, 0.84], [0.1, 0.835], [0, 0.828]], [q - 0.06, 0, z], 'y', { seg: 10 }); L.cil(['verdin', 'carton', 'muro', 'manta'][i], 0.07, 0.03, [q - 0.06, 0.845, z], 'y', { seg: 7, r2: 0.03 }); L.cil('blanco', 0.032, 0.09, [q + 0.15, 0.86, z - 0.07], 'y', { seg: 6 }); } }); L.cil('acero', 0.055, 0.2, [0, 0.9, 0], 'y', { seg: 8, r2: 0.04 });
  });
  const comedor = [-4.3, -1.6, 1.1]; ck.copiar(mesa, comedor.map(x => en4(x, Y2, -1.2))); for (const x of comedor) CK.contorno([1.9, 0.08, 0.9], [x, Y2 + 0.78, -1.2]);
  // Cocina: fogones, horno, pila, campana con sus filtros, estante y nevera
  const co = en(ck, en4(-1.8, Y2, -4.4)); co.caja('negro', [6.4, 0.1, 0.74], [0, 0.05, -0.02]); co.caja('grisClaro', [6.6, 0.78, 0.84], [0, 0.5, 0], { silueta: undefined, relieve: 0 }); co.caja('acero', [6.66, 0.06, 0.92], [0, 0.92, 0], { bisel: 0.012 }); co.caja('acero', [6.6, 0.5, 0.03], [0, 1.2, -0.44]);
  serie(8, i => { const x = -2.9 + i * 0.83, horno = i === 1 || i === 2; co.caja('acero', [0.78, 0.62, 0.025], [x, 0.5, 0.425], { ao: 0.85 }); co.caja('oscuro', [horno ? 0.5 : 0.4, 0.028, 0.035], [x, 0.74, 0.45]); if (horno) { co.caja('negro', [0.52, 0.3, 0.02], [x, 0.46, 0.435]); co.img('ambar', 0.05, 0.03, [x + 0.3, 0.85, 0.461]); for (let k = 0; k < 4; k++) co.cil('negro', 0.025, 0.04, [x - 0.25 + k * 0.12, 0.85, 0.46], 'z', { seg: 6 }); } });
  co.caja('negro', [1.62, 0.025, 0.72], [-1.65, 0.955, 0]); for (let i = 0; i < 4; i++) for (const z of [-0.18, 0.18]) co.cil('oscuro', 0.14, 0.03, [-2.25 + i * 0.4, 0.975, z], 'y', { seg: 8 });
  const olla = (x, z, r, h, m = 'acero') => { co.torno(m, [[r * 0.95, 0], [r, 0.02], [r, h], [r * 1.05, h + 0.01], [r * 0.9, h + 0.035], [0, h + 0.05]], [x, 0.99, z], 'y', { seg: 14 }); co.caja('oscuro', [r * 2.5, 0.02, 0.04], [x, 0.99 + h * 0.8, z]); co.cil('oscuro', 0.025, 0.04, [x, 1.05 + h, z], 'y', { seg: 6 }); }; olla(-2.2, 0, 0.23, 0.32); olla(-1.45, -0.1, 0.19, 0.24); olla(-1.0, 0.14, 0.14, 0.12, 'oscuro');
  co.caja('oscuro', [0.72, 0.02, 0.5], [0.9, 0.955, 0.02]); co.tubo('acero', [[0.9, 0.95, -0.32], [0.9, 1.3, -0.32], [0.9, 1.32, -0.12], [0.9, 1.22, -0.08]], 0.018, { seg: 6 }); co.caja('madera', [0.5, 0.03, 0.34], [0.1, 0.965, 0.08]); for (const [x, m] of [[-0.02, 'muro'], [0.1, 'verdin'], [0.2, 'verdin']]) co.bola(m, 0.05, [x, 1.02, 0.08], { seg: 8, seg2: 6 });
  co.caja('acero', [3.0, 0.03, 0.3], [1.3, 1.62, -0.34]); for (let i = 0; i < 9; i++) co.cil(i % 3 ? 'blanco' : 'acero', 0.09, 0.1 + 0.07 * (i % 3), [0.1 + i * 0.3, 1.69 + 0.035 * (i % 3), -0.34], 'y', { seg: 9 });
  ck.tronco('acero', [-4.8, -1.75, -5.0, -3.8, Y2 + 1.98], [-4.1, -2.5, -4.85, -4.2, Y2 + 2.5], { relieve: 0 }); co.caja('acero', [3.1, 0.1, 1.24], [-1.47, 1.95, 0]); co.caja('lamasAnchas', [2.7, 0.3, 0.03], [-1.45, 2.12, 0.55], { rot: [-0.62, 0, 0] });
  const ne = co.en(3.95, 0, -0.05); ne.caja('negro', [0.95, 0.1, 0.7], [0, 0.05, 0]); ne.caja('acero', [1.0, 1.95, 0.8], [0, 1.08, 0], { bisel: 0.02, silueta: undefined }); for (const y of [0.62, 1.58]) { ne.caja('grisClaro', [0.92, y < 1 ? 0.92 : 0.86, 0.03], [0, y, 0.41]); ne.caja('oscuro', [0.03, 0.4, 0.05], [-0.38, y, 0.45]); } ne.img('cian', 0.14, 0.05, [0.3, 1.94, 0.428]);
  persona(ck, -3.2, Y2, -3.55, 'blanco', 'blanco', { mira: PI + 0.45, postura: 'consola', gorro: 'cocina' }); persona(ck, -1.4, Y2, -3.4, 'blanco', 'blanco', { mira: -0.5, postura: 'carga', gorro: 'cocina', delantal: true }); CK.torno('acero', [[0.16, 0], [0.19, 0.12], [0, 0.1]], [-1.57, Y2 + 1.05, -3.06], 'y', { seg: 12 });
  plafon(CK, comedor.map(x => [x, 5.86])); g.cocina = acabar(ck);
  for (const [x, z, m] of [[-4.9, -0.45, PI], [-1.0, -0.45, PI], [-2.2, -1.95, 0], [0.5, -1.95, 0], [1.7, -0.45, PI]]) persona(gente, x, Y2 - 0.02, z, 'tela', 'tela', { mira: m, postura: 'sentado', gorro: null, moño: x === -2.2 });

  // Enfermería
  const ef = P('enfermeria'), EF = suelto(ef);
  for (const x of [6.4, 9.6]) {
    const B = en(ef, en4(x, Y01, -1.6)), ocupada = x > 8; for (const q of [-0.85, 0.85]) for (const s of [-0.34, 0.34]) { B.caja('acero', [0.04, 0.5, 0.04], [q, 0.36, s]); B.cil('negro', 0.06, 0.04, [q, 0.06, s], 'z', { seg: 8 }); } B.caja('grisClaro', [2.0, 0.09, 0.84], [0, 0.63, 0], { silueta: undefined }); B.caja('acero', [1.7, 0.04, 0.05], [0, 0.3, 0.34]);
    B.caja('sabana', [1.96, 0.13, 0.82], [0, 0.74, 0], { bisel: 0.03 }); B.caja('blanco', [0.38, 0.11, 0.56], [0.74, 0.85, 0], { bisel: 0.04 }); if (ocupada) { B.cuerpo('verdin', perfil([[-0.43, 0.76], [0.43, 0.76], [0.4, 0.84], [0.17, 0.99], [-0.17, 0.99], [-0.4, 0.84]], -0.95, 0.42), { bisel: 0.03 }); B.bola('piel', 0.1, [0.68, 0.99, 0], { seg: 10, seg2: 7, esc: [1.15, 0.95, 0.85] }); B.bola('pelo', 0.1, [0.72, 1.0, 0], { seg: 8, seg2: 6, esc: [1, 0.95, 0.92] }); } else B.caja('verdin', [1.3, 0.05, 0.86], [-0.3, 0.81, 0], { bisel: 0.02 });
    for (const q of [-1.0, 1.0]) { B.caja('interior', [0.04, q > 0 ? 0.62 : 0.42, 0.86], [q, q > 0 ? 0.86 : 0.76, 0], { bisel: 0.012 }); } for (const s of [-0.43, 0.43]) B.mas('acero', cordon([[-0.45, 0.68, s], [-0.42, 0.98, s], [0.3, 0.98, s], [0.33, 0.68, s]], 0.014, { lados: 4 }));
    const G2 = B.en(1.25, 0, -0.3); G2.cil('acero', 0.014, 1.8, [0, 0.95, 0], 'y', { seg: 6 }); for (const r of [0, PI / 2]) G2.caja('acero', [0.42, 0.025, 0.025], [0, 0.05, 0], { rot: [0, r, 0] }); G2.caja('acero', [0.26, 0.018, 0.018], [0, 1.84, 0]); G2.caja('sabana', [0.13, 0.22, 0.05], [0.11, 1.7, 0], { bisel: 0.02 }); G2.caja('blanco', [0.34, 0.26, 0.12], [-0.02, 1.22, 0.06], { bisel: 0.02 }); G2.img(ocupada ? 'pulso' : 'tenue', 0.29, 0.2, [-0.02, 1.23, 0.122]);
    if (ocupada && fino) G2.tubo('acero', [[0.11, 1.58, 0], [0.05, 1.1, 0.1], [-0.55, 0.9, 0.25]], 0.01, { seg: 4 });
  }
  // Mesa de curas articulada, con la lámpara colgada del techo por su brazo
  const mc = en(ef, en4(13.2, Y01, -1.8)); mc.caja('oscuro', [0.8, 0.07, 0.55], [0, 0.035, 0]); mc.caja('acero', [0.34, 0.74, 0.3], [0, 0.42, 0], { bisel: 0.03, silueta: undefined }); mc.caja('grisClaro', [0.5, 0.08, 0.36], [0, 0.82, 0]); for (const [x, l] of [[-0.72, 0.68], [0.1, 0.92], [0.87, 0.56]]) mc.caja('tapiz', [l, 0.09, 0.62], [x, 0.92, 0], { bisel: 0.03 }); for (const s of [-0.36, 0.36]) mc.caja('acero', [2.1, 0.035, 0.02], [0, 0.88, s]);
  mc.cil('grisClaro', 0.06, 0.5, [0.75, 2.55, -0.3], 'y', { seg: 8 }); mc.tubo('grisClaro', [[0.75, 2.4, -0.3], [0.1, 2.62, -0.1], [0, 2.55, 0], [0, 2.38, 0]], 0.03, { seg: 6 }); mc.torno('blanco', [[0, 0.1], [0.14, 0.09], [0.4, 0.03], [0.44, 0], [0.42, -0.05], [0, -0.05]], [0, 2.32, 0], 'y', { seg: 16, silueta: undefined }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; mc.cil('sabana', 0.09, 0.02, [cos(a) * 0.27, 2.262, sin(a) * 0.27], 'y', { seg: 9 }); mc.img('blanca', 0.13, 0.13, [cos(a) * 0.27, 2.25, sin(a) * 0.27], [PI / 2, 0, 0]); } mc.caja('acero', [0.02, 0.2, 0.02], [0, 2.17, 0]);
  // Botiquín con puertas y la cruz bien visible, y una vitrina con el instrumental
  const bo = en(ef, en4(15.6, Y01, -3.4)); bo.caja('negro', [1.5, 0.08, 0.4], [0, 0.04, 0]); bo.caja('interior', [1.6, 2.2, 0.46], [0, 1.18, 0], { bisel: 0.015, silueta: undefined }); for (const s of [-1, 1]) { bo.caja('blanco', [0.77, 0.86, 0.02], [s * 0.39, 0.55, 0.235]); bo.caja('oscuro', [0.02, 0.16, 0.03], [s * 0.06, 0.62, 0.25]); } bo.caja('blanco', [1.54, 1.18, 0.02], [0, 1.65, 0.235]); bo.caja('rojo', [0.84, 0.26, 0.02], [0, 1.65, 0.25], { silueta: undefined }); bo.caja('rojo', [0.26, 0.84, 0.021], [0, 1.65, 0.25], { silueta: undefined });
  const vi = en(ef, en4(11.6, Y01, -5.2)); vi.caja('grisClaro', [3.2, 0.86, 0.6], [0, 0.45, 0], { bisel: 0.015 }); vi.caja('acero', [3.24, 0.04, 0.64], [0, 0.9, 0]); for (let i = 0; i < 4; i++) { vi.caja('blanco', [0.74, 0.7, 0.02], [-1.2 + i * 0.8, 0.45, 0.305]); vi.caja('oscuro', [0.2, 0.02, 0.03], [-1.2 + i * 0.8, 0.7, 0.32]); } vi.caja('interior', [3.2, 0.8, 0.34], [0, 1.85, -0.12]); vi.caja('oscuro', [3.06, 0.66, 0.02], [0, 1.85, 0.052]); for (let i = 0; i < 11; i++) vi.cil(uno(['blanco', 'verdin', 'bidon', 'sabana', 'carton'], i * 1.9), 0.055, 0.14 + 0.06 * (i % 3), [-1.4 + i * 0.27, (i % 2 ? 1.62 : 1.92) + 0.03 * (i % 3), 0.09], 'y', { seg: 7 }); for (const y of [1.54, 1.84]) vi.caja('acero', [3.06, 0.015, 0.12], [0, y, 0.1]);
  persona(ef, 11.4, Y01, -1.9, 'verdin', 'verdin', { mira: -PI / 2 + 0.4, gorro: null, moño: true, postura: 'consola' }); persona(ef, 14.9, Y01, -2.3, 'blanco', 'blanco', { mira: -PI / 2 + 0.3, gorro: null, pantalon: 'verdin' });
  plafon(EF, [[6.4, 8.78], [9.9, 8.78], [15.6, 8.78]]); g.enfermeria = acabar(ef);

  // ── Radio y radar ── Cada uno con su color en el cuerpo y su mazo de cables hacia el mástil
  const cuarto = (id, x0, color, clases, cable) => {
    const p = P(id), M = serie(4, i => en4(x0 + i * 1.2, Y02, -2.0)), L = suelto(p); p.copiar(molde(armario, color, 'oscuro', false), M); M.forEach((m, i) => { const A = en(p, m); equipos(A, x0 + i * 5.1, clases); A.contorno([0.98, 2.06, 0.95], [0, 1.07, 0]); for (const s of fino ? [-1, 1] : []) A.caja('acero', [0.025, 0.5, 0.04], [s * 0.36, 1.1, 0.5]); A.tubo(cable, [[0, 2.05, -0.2], [0, 2.38, -0.2]], 0.05, { seg: 7 }); });
    bandeja(en(p, en4(x0 - 0.5, Y02 + 2.42, -2.2)), 4.6, 0.3, [cable, 'negro', cable, 'gris']); plafon(L, [[x0 + 1.8, 11.68]], -0.8); g[id === 'radios' ? 'equipos-radio' : 'equipos-radar'] = acabar(p);
  };
  cuarto('radios', 19, 'gris', ['u42', 'u22', 'u42', 'u10', 'u12'], 'negro'); cuarto('radar-aire', 25, 'antena', ['u43', 'u40', 'u41', 'u22'], 'cobre');

  // ── Puente ── Todo queda por debajo de los cristales. Las consolas miran a popa, hacia quien gobierna.
  const br = P('puente'), BR = suelto(br), PROA = PI / 2, POPA = -PI / 2;
  const cc = en(br, en4(27.6, YPU, -3.0, POPA)), pc = [[-0.4, 0.1], [0.24, 0.1], [0.4, 0.68], [0.4, 0.8], [-0.1, 0.98], [-0.4, 0.98]]; cc.caja('negro', [5.5, 0.1, 0.56], [0, 0.05, -0.08]); cc.cuerpo('gris', perfil(pc, -2.8, 2.8), { bisel: 0.02, silueta: undefined }); cc.cil('goma', 0.03, 5.6, [0, 0.79, 0.41], 'x', { seg: 6 });
  const TA = cc.en(new THREE.Matrix4().makeRotationX(-PI / 2 + 0.345).setPosition(0, 0.89, 0.15)); TA.caja('oscuro', [5.45, 0.46, 0.02], [0, 0, 0.004]);
  for (let i = 0; i < 5; i++) {
    const x = -2.22 + i * 1.11, N = cc.en(new THREE.Matrix4().makeRotationX(-0.3).setPosition(x, 1.18, -0.2)); N.caja('negro', [0.84, 0.48, 0.05], [0, 0, 0], { bisel: 0.012, silueta: undefined }); N.caja('gris', [0.5, 0.3, 0.07], [0, -0.02, -0.05]); N.caja('gris', [0.12, 0.2, 0.05], [0, -0.26, -0.03]); N.img(['relojes', 'mapa', 'ppi', 'camara', 'estado'][i], 0.78, 0.43, [0, 0, 0.026]);
    TA.img(i % 2 ? 'botones' : 'teclado', 0.5, 0.17, [x, -0.03, 0.016]); for (const [c, dx] of [['verde', 0.32], ['ambar', 0.38], ['verde', 0.44]]) TA.img(c, 0.035, 0.035, [x + dx, 0.1, 0.016]); if (fino) TA.cil('negro', 0.03, 0.05, [x - 0.36, 0.05, 0.03], 'z', { seg: 8 }); cc.caja('grisClaro', [1.02, 0.42, 0.02], [x, 0.4, 0.325], { rot: [-0.268, 0, 0] });
  }
  for (const x of [-0.1, 0.1]) { TA.caja('negro', [0.05, 0.2, 0.03], [x, 0.02, 0.02]); TA.tubo('acero', [[x, 0, 0.02], [x, 0.05, 0.16]], 0.014); TA.cil('negro', 0.028, 0.08, [x, 0.052, 0.17], 'x', { seg: 7 }); }  // las dos palancas de los motores
  cc.caja('lamasFinas', [0.02, 0.3, 0.36], [2.81, 0.42, -0.12]); cc.caja('oscuro', [0.02, 0.05, 0.1], [2.815, 0.7, -0.1]);
  // Puesto del timonel, con la rueda pequeña entre él y la consola
  const ti = en(br, en4(24.85, YPU, -1.0, POPA)); ti.caja('negro', [1.4, 0.1, 0.5], [0, 0.05, -0.06]); ti.cuerpo('gris', perfil([[-0.36, 0.1], [0.2, 0.1], [0.3, 0.7], [0.3, 0.86], [-0.08, 1.06], [-0.36, 1.06]], -0.78, 0.78), { bisel: 0.02, silueta: undefined }); ti.caja('lamasFinas', [0.02, 0.3, 0.3], [0.79, 0.42, -0.08]); ti.caja('grisClaro', [1.3, 0.4, 0.02], [0, 0.4, 0.262], { rot: [-0.165, 0, 0] });
  const TT = ti.en(new THREE.Matrix4().makeRotationX(-PI / 2 + 0.484).setPosition(0, 0.965, 0.12)); TT.caja('oscuro', [1.45, 0.38, 0.02], [0, 0, 0.004]); TT.img('relojes', 0.42, 0.26, [-0.46, 0, 0.016]); TT.img('botones', 0.42, 0.16, [0.46, 0, 0.016]); const RU = ti.en(new THREE.Matrix4().makeRotationX(-0.35).setPosition(0, 0.98, 0.42)); RU.mas('negro', new THREE.TorusGeometry(0.2, 0.02, fino ? 6 : 4, fino ? 18 : 10), { silueta: undefined }); for (let i = 0; i < 3; i++) RU.caja('acero', [0.19, 0.03, 0.012], [cos(i * 2.094 + 0.52) * 0.1, sin(i * 2.094 + 0.52) * 0.1, 0], { rot: [0, 0, i * 2.094 + 0.52] }); RU.cil('oscuro', 0.045, 0.2, [0, 0, -0.08], 'z', { seg: 8 });
  // Sillón de guardia, sobre su columna, y su reposapiés
  const si = en(br, en4(22.6, YPU, -1.2, PROA)); si.torno('gris', [[0.3, 0], [0.3, 0.03], [0.12, 0.06], [0.09, 0.5], [0.13, 0.58], [0, 0.58]], [0, 0, 0], 'y', { seg: 12, silueta: undefined }); si.caja('oscuro', [0.52, 0.06, 0.5], [0, 0.61, 0]); si.caja('tela', [0.56, 0.14, 0.56], [0, 0.71, 0.02], { bisel: 0.04, silueta: undefined }); si.caja('tela', [0.54, 0.72, 0.13], [0, 1.09, -0.28], { bisel: 0.045, rot: [-0.14, 0, 0], silueta: undefined }); si.caja('gris', [0.5, 0.64, 0.03], [0, 1.08, -0.355], { rot: [-0.14, 0, 0] }); si.caja('tela', [0.34, 0.2, 0.11], [0, 1.54, -0.35], { bisel: 0.04, rot: [-0.14, 0, 0] });
  for (const s of [-1, 1]) { si.caja('oscuro', [0.05, 0.05, 0.42], [s * 0.33, 0.88, -0.03]); si.caja('goma', [0.09, 0.05, 0.4], [s * 0.33, 0.93, 0]); si.caja('oscuro', [0.04, 0.24, 0.05], [s * 0.33, 0.78, -0.16]); } si.tubo('acero', [[-0.2, 0.3, 0.32], [0.2, 0.3, 0.32]], 0.018); for (const s of [-0.16, 0.16]) si.tubo('acero', [[s, 0.42, 0.08], [s, 0.3, 0.32]], 0.018);
  // Mesa de cartas: planera de cajones anchos, tablero inclinado con la carta, reglas y flexo
  const me = en(br, en4(21.4, YPU, -4.4)); me.caja('negro', [1.5, 0.08, 1.2], [0, 0.04, 0]); me.caja('roble', [1.6, 0.74, 1.3], [0, 0.45, 0], { bisel: 0.015, silueta: undefined }); for (let i = 0; i < 4; i++) { me.caja('haya', [1.5, 0.155, 0.02], [0, 0.19 + i * 0.175, 0.655]); for (const s of [-0.45, 0.45]) me.caja('bronce', [0.14, 0.025, 0.03], [s, 0.2 + i * 0.175, 0.67]); }
  const PL = me.en(new THREE.Matrix4().makeRotationX(0.1).setPosition(0, 0.88, 0)); PL.caja('roble', [1.7, 0.05, 1.42], [0, 0, 0], { bisel: 0.012 }); PL.caja('sabana', [1.36, 0.008, 1.0], [0, 0.03, 0.02]); for (const [x, z, w, d] of [[-0.45, -0.3, 0.4, 0.3], [-0.52, -0.05, 0.22, 0.3], [0.48, 0.32, 0.34, 0.28]]) PL.caja('verdin', [w, 0.004, d], [x, 0.036, z], { rot: [0, 0.3, 0] }); PL.caja('muro', [0.7, 0.006, 0.02], [0.05, 0.037, 0.05], { rot: [0, 0.35, 0] }); PL.caja('acero', [0.5, 0.014, 0.05], [0.2, 0.04, -0.2], { rot: [0, -0.2, 0] });
  me.tubo('oscuro', [[-0.75, 0.9, -0.6], [-0.72, 1.35, -0.62], [-0.4, 1.5, -0.35]], 0.016); me.cil('oscuro', 0.05, 0.12, [-0.36, 1.47, -0.3], 'y', { seg: 9, r2: 0.03, rot: [0.5, 0, -0.5] });
  // Cuadro de instrumentos colgado sobre los cristales
  const cu = en(br, en4(28.25, YPU + 2.5, -3.0, POPA)); for (const x of [-2.4, 0, 2.4]) cu.caja('gris', [0.08, 0.3, 0.2], [x, 0.3, -0.06]); cu.cuerpo('gris', perfil([[-0.2, -0.2], [0.05, -0.2], [0.16, 0.16], [-0.2, 0.16]], -2.7, 2.7), { bisel: 0.015 }); for (let i = 0; i < 6; i++) cu.img(['relojes', 'estado', 'relojes', 'barras', 'relojes', 'botones'][i], 0.6, 0.26, [-2.25 + i * 0.9, -0.02, 0.118], [0.297, 0, 0]);
  persona(br, 23.98, YPU, -1.0, 'tela', 'blanco', { mira: PROA, postura: 'consola', gorro: 'gorra' }); persona(br, 26.62, YPU, -3.7, 'tela', 'tela', { mira: PROA, postura: 'consola', gorro: null, moño: true }); persona(br, 26.3, YPU, -5.6, 'tela', 'tela', { mira: PROA - 0.5, postura: 'jarras' });
  g['interior-puente'] = acabar(br);

  // ── Camarotes ── Litera con cajones, mesa con su flexo, armario y lavabo; al fondo, el mamparo con las puertas del pasillo
  const ca = P('alojamientos'), CA = suelto(ca); CA.caja('interior', [13.2, 2.66, 0.07], [24.0, 7.42, -5.55], { silueta: undefined });
  for (let i = 0; i < 4; i++) {
    const L = en(ca, en4(19 + i * 3.1, Y01, 0)); if (i) L.caja('interior', [0.08, 2.66, 5], [-1.6, 1.42, -3.0], { silueta: undefined });
    L.caja('roble', [2.0, 0.34, 0.8], [0, 0.27, -1.4], { bisel: 0.012, silueta: undefined }); L.caja('negro', [1.9, 0.1, 0.7], [0, 0.05, -1.42]); for (const x of [-0.5, 0.5]) { L.caja('haya', [0.92, 0.24, 0.02], [x, 0.28, -0.995]); L.caja('acero', [0.16, 0.025, 0.03], [x, 0.32, -0.98]); }
    L.caja('sabana', [1.94, 0.16, 0.78], [0, 0.52, -1.4]); L.caja(i % 2 ? 'manta' : 'colcha', [1.34, 0.15, 0.82], [-0.28, 0.55, -1.4], { bisel: 0.025 }); L.caja('sabana', [0.18, 0.155, 0.822], [0.4, 0.552, -1.4]); L.caja('blanco', [0.36, 0.12, 0.54], [0.74, 0.65, -1.4], { bisel: 0.04 }); L.caja('roble', [0.05, 0.75, 0.82], [1.0, 0.48, -1.4]); L.caja('roble', [0.05, 0.55, 0.82], [-1.0, 0.38, -1.4]);
    L.caja('roble', [1.0, 0.05, 0.6], [0.75, 0.75, -2.8], { bisel: 0.012, silueta: undefined }); L.caja('roble', [0.36, 0.7, 0.56], [1.05, 0.37, -2.8]); for (let k = 0; k < 3; k++) L.caja('haya', [0.3, 0.19, 0.02], [1.05, 0.18 + k * 0.22, -2.515]); L.caja('roble', [0.04, 0.72, 0.56], [0.28, 0.36, -2.8]);
    L.caja('oscuro', [0.36, 0.02, 0.25], [0.66, 0.785, -2.78]); L.caja('oscuro', [0.36, 0.24, 0.02], [0.66, 0.9, -2.93], { rot: [-0.25, 0, 0] }); L.img(['correo', 'mapa', 'tabla', 'camara'][i], 0.33, 0.21, [0.66, 0.9, -2.918], [-0.25, 0, 0]); L.caja('roble', [1.0, 0.03, 0.24], [0.75, 1.5, -2.98]); for (let k = 0; k < 7 * fino; k++) L.caja(uno(['muro', 'bidon', 'verdin', 'sabana', 'incendios'], i * 9 + k), [0.05, 0.22 + 0.05 * azar(k + i), 0.17], [0.4 + k * 0.062, 1.64, -2.98]);
    L.caja('grisClaro', [0.9, 2.1, 0.6], [-0.9, 1.1, -5.1], { bisel: 0.015 }); for (const s of [-1, 1]) { L.caja('haya', [0.42, 1.95, 0.02], [-0.9 + s * 0.22, 1.1, -4.795]); L.caja('acero', [0.02, 0.18, 0.03], [-0.9 + s * 0.05, 1.1, -4.78]); }
    L.caja('gris', [0.92, 2.04, 0.03], [0.35, 1.06, -5.5]); L.caja('interior', [0.8, 1.94, 0.03], [0.35, 1.02, -5.48]); L.cil('acero', 0.03, 0.08, [0.05, 1.0, -5.44], 'z', { seg: 7 }); L.caja('blanco', [0.5, 0.14, 0.4], [1.1, 0.85, -4.4], { bisel: 0.03 }); L.caja('gris', [0.04, 0.6, 0.45], [1.36, 1.5, -4.4]);
  }
  ca.copiar(sillaRuedas, serie(4, i => en4(19.55 + i * 3.1, Y01, -2.25 + 0.1 * (i % 2), PI + [0, 0.8, -0.5, 0.2][i]))); g.camarotes = (plafon(CA, serie(4, i => [19 + i * 3.1, 8.78]), -2.1, 1.0), acabar(ca)); persona(gente, 19.55, Y01, -2.25, 'tela', 'tela', { mira: PI, postura: 'sentado', gorro: null });

  // ── Hangar ── Puente grúa: carril en la pared, viga en doble T, carro con el polipasto y su botonera
  const hg = P('hangar'), HG = suelto(hg); for (const [w, h, y] of [[0.34, 0.05, 12.36], [0.05, 0.4, 12.15], [0.34, 0.05, 11.95]]) hg.caja('amarillo', [w, h, 12.6], [-30, y, -0.4], { ...C, ...(h > 0.1 ? { bisel: 0 } : S) });
  HG.caja('gris', [19.6, 0.05, 0.24], [-29.6, 11.86, -6.55]); HG.caja('gris', [19.6, 0.24, 0.04], [-29.6, 11.74, -6.6]); HG.caja('acero', [19.6, 0.06, 0.06], [-29.6, 11.92, -6.5]); for (let i = 0; i < 8; i++) HG.cuerpo('gris', perfil([[-7.1, 11.3], [-6.98, 11.3], [-6.42, 11.8], [-6.42, 11.84], [-7.1, 11.84]], -38.6 + i * 2.55, -38.56 + i * 2.55)); HG.caja('amarillo', [1.9, 0.3, 0.26], [-30, 12.1, -6.5], { bisel: 0.02 }); for (const x of [-0.75, 0.75]) HG.cil('oscuro', 0.13, 0.08, [-30 + x, 12.02, -6.5], 'z', { seg: 12 });
  HG.caja('oscuro', [0.62, 0.22, 0.7], [-30, 11.86, -2.2], { bisel: 0.02 }); HG.caja('amarillo', [0.7, 0.42, 0.8], [-30, 11.58, -2.2], { bisel: 0.03, silueta: undefined }); HG.cil('gris', 0.2, 0.5, [-30, 11.58, -1.6], 'z', { seg: 14 }); HG.cil('acero', 0.17, 0.5, [-30, 11.5, -2.2], 'x', { seg: 12 }); for (const s of [-0.07, 0.07]) HG.tubo('negro', [[-30 + s, 11.4, -2.2], [-30 + s * 0.6, 10.45, -2.2]], 0.014, { seg: 4 });
  HG.caja('amarillo', [0.26, 0.3, 0.14], [-30, 10.36, -2.2], { bisel: 0.03, silueta: undefined }); HG.mas('acero', cordon(serie(8, i => { const a = 1.75 - i * 0.68; return [-30 + cos(a) * 0.1, 10.05 + sin(a) * 0.11, -2.2]; }), 0.026, { lados: 6, arriba: [0, 0, 1] })); HG.tubo('negro', [[-29.7, 11.4, -2.5], [-29.72, 8.0, -2.5]], 0.014, { seg: 4 }); HG.caja('amarillo', [0.09, 0.26, 0.07], [-29.72, 7.88, -2.5]);
  // Carros de herramientas, banco con tornillo, panel de llaves, plataforma y extintor de ruedas
  const carro = (x, w, h, n) => { const K = en(hg, en4(x, Y01, -4.8)); K.caja('rojo', [w, h - 0.2, 0.66], [0, 0.18 + (h - 0.2) / 2, 0], { bisel: 0.02, silueta: undefined }); K.caja('goma', [w + 0.03, 0.03, 0.7], [0, h, 0]); for (let i = 0; i < n; i++) { const a = (h - 0.28) / n, y = 0.22 + a * (i + 0.5); K.caja('incendios', [w - 0.1, a - 0.025, 0.02], [0, y, 0.335]); K.caja('acero', [w - 0.24, 0.022, 0.03], [0, y + a * 0.28, 0.35]); } for (const q of [-w / 2 + 0.14, w / 2 - 0.14]) for (const z of [-0.24, 0.24]) K.cil('negro', 0.075, 0.05, [q, 0.075, z], 'z', { seg: 10 }); K.tubo('acero', [[w / 2, h - 0.12, -0.25], [w / 2 + 0.12, h - 0.08, -0.25], [w / 2 + 0.12, h - 0.08, 0.25], [w / 2, h - 0.12, 0.25]], 0.018); return K; };
  const k1 = carro(-21, 1.6, 1.1, 5), k2 = carro(-23.4, 1.2, 0.85, 4); k1.caja('bidon', [0.5, 0.2, 0.26], [-0.4, 1.22, 0], { bisel: 0.02 }); k1.tubo('acero', [[-0.62, 1.3, 0], [-0.55, 1.39, 0], [-0.25, 1.39, 0], [-0.18, 1.3, 0]], 0.014); k1.caja('acero', [0.34, 0.03, 0.05], [0.35, 1.13, 0.12], { rot: [0, 0.4, 0] }); k2.caja('oscuro', [0.36, 0.24, 0.28], [0.2, 0.99, 0], { bisel: 0.02 }); k2.img('trazos', 0.3, 0.18, [0.2, 0.99, 0.142]);
  const ba = en(hg, en4(-35, Y01, -5.4)); ba.caja('roble', [2.5, 0.07, 1.0], [0, 0.93, 0], { bisel: 0.012, silueta: undefined }); for (const x of [-1.1, 0, 1.1]) ba.caja('gris', [0.08, 0.9, 0.8], [x, 0.45, 0]); ba.caja('gris', [2.2, 0.03, 0.8], [0, 0.25, 0]); ba.caja('grisClaro', [1.0, 0.3, 0.7], [-0.55, 0.74, 0.08], { bisel: 0.012 }); for (const x of [-0.8, -0.3]) ba.caja('acero', [0.2, 0.025, 0.03], [x, 0.74, 0.445]); for (const [x, m, h] of [[0.3, 'bidon', 0.3], [0.72, 'carton', 0.36]]) ba.caja(m, [0.36, h, 0.5], [x, 0.27 + h / 2, 0.05], { bisel: 0.015 });
  ba.caja('grisClaro', [2.4, 1.0, 0.04], [0, 1.6, -0.45], { bisel: 0.01 }); for (let i = 0; i < 9; i++) { const h = 0.2 + 0.05 * (i % 4), x = -1.0 + i * 0.25; ba.caja(i % 3 ? 'acero' : 'oscuro', [0.035, h, 0.025], [x, 1.86 - h / 2, -0.415]); ba.caja(i % 3 ? 'acero' : 'muro', [0.1, 0.06, 0.025], [x, 1.88, -0.415]); } for (let i = 0; i < 6; i++) ba.caja(i % 2 ? 'incendios' : 'oscuro', [0.06, 0.24, 0.04], [-0.9 + i * 0.2, 1.38, -0.41], { rot: [0, 0, 0.1 * (i % 3)] });
  ba.caja('oscuro', [0.2, 0.16, 0.2], [0.85, 1.04, 0.3], { bisel: 0.02 }); ba.caja('bidon', [0.12, 0.12, 0.44], [0.85, 1.14, 0.34], { bisel: 0.02 }); ba.cil('acero', 0.014, 0.3, [0.85, 1.12, 0.6], 'x', { seg: 5 });
  const pt = en(hg, en4(-27.2, Y01, -5.0)); for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.45]) { pt.caja('gris', [0.06, 1.5, 0.06], [x, 0.85, z]); pt.cil('negro', 0.09, 0.05, [x, 0.09, z], 'z', { seg: 9 }); pt.caja('amarillo', [0.04, 1.0, 0.04], [x, 2.1, z]); } pt.caja('cubierta', [1.32, 0.06, 1.02], [0, 1.6, 0]); for (const y of [2.1, 2.6]) { pt.caja('amarillo', [1.24, 0.04, 0.04], [0, y, -0.45]); pt.caja('amarillo', [1.24, 0.04, 0.04], [0, y, 0.45]); pt.caja('amarillo', [0.04, 0.04, 0.94], [0.6, y, 0]); } for (const z of [-0.45, 0.45]) { pt.caja('gris', [1.5, 0.045, 0.03], [0, 0.85, z], { rot: [0, 0, 0.75] }); }
  for (const z of [-0.3, 0.3]) pt.tubo('gris', [[-1.25, 0.05, z], [-0.62, 1.62, z]], 0.026); for (let i = 1; i < 6; i++) pt.caja('gris', [0.16, 0.03, 0.6], [-1.25 + i * 0.105, 0.05 + i * 0.262, 0]);
  const ex = en(hg, en4(-38.2, Y01, -5.8)); ex.cil('rojo', 0.19, 0.85, [0, 0.62, 0], 'y', { seg: 14, bisel: 0.05, silueta: undefined }); ex.cil('bronce', 0.045, 0.14, [0, 1.1, 0], 'y', { seg: 7 }); for (const s of [-0.24, 0.24]) ex.cil('negro', 0.17, 0.06, [s, 0.17, -0.08], 'x', { seg: 12 }); ex.tubo('gris', [[-0.16, 0.2, -0.2], [-0.16, 1.2, -0.26], [0.16, 1.2, -0.26], [0.16, 0.2, -0.2]], 0.018); ex.tubo('negro', [[0, 1.12, 0], [0.24, 1.0, 0.1], [0.25, 0.5, 0.15], [0.16, 0.36, 0.17]], 0.02);
  plafon(HG, [[-35.4, 12.56], [-24.6, 12.56]], -3.2, 2.0); persona(hg, -24.8, Y01, -3.2, 'tela', 'verde', { mira: PI - 0.9, postura: 'anda' }); persona(hg, -34.4, Y01, -4.3, 'tela', 'verde', { mira: PI + 0.2, postura: 'consola' }); g['interior-hangar'] = acabar(hg);

  // ── Dotación ── Cada cual mira a lo que tiene entre manos
  for (const [x, y, z, o] of [[6.6, YP, 0.2, { mira: PI - 0.6, postura: 'jarras', casco: 'azul' }], [-35.6, YP, 0.1, { mira: PI / 2, postura: 'anda', casco: 'azul' }], [-19.2, YP, 0.2, { mira: PI + 0.5, casco: 'azul' }], [-9.8, YP, -4.4, { mira: 0.7, postura: 'consola', casco: 'azul' }], [24, YP, -2.9, { mira: PI / 2, postura: 'consola', casco: 'azul' }], [-55.2, Y3, -0.4, { mira: PI + 0.9, casco: 'azul' }], [-44, Y2, -0.4, { mira: -PI / 2, postura: 'anda' }], [30, Y3, -0.6, { mira: -PI / 2 - 0.2, postura: 'anda', gorro: null }], [47.2, Y2, -0.7, { mira: PI / 2, postura: 'carga' }], [40, 6.13, -5, { mira: PI / 2, casco: 'blanco' }]]) persona(gente, x, y, z, 'tela', o.casco ?? 'tela', o);
  gente.caja('carton', [0.4, 0.3, 0.3], [47.62, Y2 + 1.16, -0.7], S);
  g.dotacion = gente.fin();

  // Pañoles con estanterías, para que proa no quede vacía
  const pa = P('panoles');
  for (let i = 0; i < 4; i++) for (const y of [Y2, Y3]) {
    const L = en(pa, en4(47 + i * 2.6, y, -1.6)), s0 = i * 31 + y * 7; for (const x of [-1.0, 1.0]) { for (const z of [-0.38, 0.38]) L.caja('gris', [0.06, 2.4, 0.06], [x, 1.2, z]); for (let k = 0; k < (fino ? 1 : 0); k++) L.caja('gris', [0.03, 1.05, 0.03], [x, 1.0, 0], { rot: [-0.8, 0, 0] }); }
    for (let k = 0; k < 4; k++) {
      const h = [0.1, 0.72, 1.32, 1.9][k]; L.caja('grisClaro', [1.96, 0.03, 0.76], [0, h, 0], { silueta: undefined }); L.caja('tapiz', [1.96, 0.08, 0.03], [0, h - 0.03, 0.39]); if (k) L.caja('acero', [1.96, 0.025, 0.02], [0, h + 0.16, 0.4]);  // la barra que sujeta la carga cuando el barco se mueve
      if (k === 3 && y === Y2 && i > 1) continue; let x = -0.94; for (let j = 0; x < 0.5; j++) {
        const s = s0 + k * 5.3 + j * 1.9, c = azar(s), w = 0.32 + 0.26 * azar(s + 1), t = min(0.3 + 0.16 * azar(s + 2), 0.44), q = h + 0.015; x += 0.02;
        if (k === 0 && i % 2) { L.cil(uno(['bidon', 'verdin', 'oscuro'], s), 0.23, 0.5, [x + 0.25, q + 0.25, 0.08], 'y', { seg: 12, bisel: 0 }); for (const a of fino ? [0.17, 0.34] : []) L.cil('oscuro', 0.237, 0.02, [x + 0.25, q + a, 0.08], 'y', { seg: 12, abierto: true }); x += 0.52; }
        else if (c < 0.42) { L.caja('carton', [w, t, 0.56], [x + w / 2, q + t / 2, 0.02], { bisel: 0 }); if (fino) L.caja('sabana', [0.05, t + 0.004, 0.565], [x + w / 2, q + t / 2, 0.02]); L.caja('blanco', [0.12, 0.08, 0.006], [x + w * 0.25, q + t * 0.65, 0.302]); x += w + 0.03; }
        else if (c < 0.68) { L.caja(uno(['bidon', 'verdin', 'gris', 'verdin'], s * 2), [w, t * 0.8, 0.6], [x + w / 2, q + t * 0.4, 0.02], { bisel: 0 }); if (fino) L.caja('oscuro', [w + 0.03, 0.04, 0.63], [x + w / 2, q + t * 0.8, 0.02]); L.caja('oscuro', [0.12, 0.05, 0.02], [x + w / 2, q + t * 0.5, 0.325]); x += w + 0.04; }
        else if (c < 0.84) { L.mas('cabo', new THREE.TorusGeometry(0.155, 0.065, fino ? 5 : 3, fino ? 10 : 7), { pos: [x + 0.23, q + 0.065, 0.06], rot: [PI / 2, 0, 0] }); x += 0.47; }
        else { L.caja('oscuro', [w, 0.24, 0.5], [x + w / 2, q + 0.12, 0], { bisel: 0 }); L.tubo('acero', [[x + w / 2 - 0.1, q + 0.24, 0], [x + w / 2 - 0.07, q + 0.3, 0], [x + w / 2 + 0.07, q + 0.3, 0], [x + w / 2 + 0.1, q + 0.24, 0]], 0.012); x += w + 0.03; }
      }
    }
  }
  g.panoles = acabar(pa);
  for (const q of [g.dotacion, g.panoles]) { q.userData.pieza = null; for (const x of q.children) x.userData.pieza = null; }
  return g;
}
