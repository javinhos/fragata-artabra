// La superestructura: puente, mástil, chimenea y hangar, con sus sensores y la cubierta de vuelo.
// Es un diseño propio: una fragata genérica que no copia ninguna en servicio.
import * as THREE from 'three';
import { Pieza3D, CARAS_CAJA, marcoEn, enTronco, cordon, caras } from './constructor.js';
import { Pintura, engordar } from './materiales.js';
import { mediaManga, cubiertaAlta, losa, espejo, roda, amurada, nicho, HUECOS, enCostado, enEspejo } from './casco.js';

const C = { corta: true }, T = { corta: true, techo: 'cubierta' }, SIN = { silueta: null };

// Bocas y techos de los bloques: [x de popa, x de proa, z de babor, z de estribor, altura]
const PUENTE_B = [17, 30.4, -7.3, 7.3, 11.8], PUENTE_T = [17, 30.0, -7.2, 7.2, 12.9], CRISTAL_B = [17.2, 29.95, -7.12, 7.12, 12.9], CRISTAL_T = [17.2, 28.95, -6.88, 6.88, 14.0], TECHO_B = [17, 28.9, -6.9, 6.9, 14.0], TECHO_T = [17, 28.6, -6.8, 6.8, 14.8];
const CASETA_B = [-19, 3, -8, 8, 6], CASETA_T = [-19, 3, -7.6, 7.6, 9.4], HANGAR_B = [-40, -19, -7.8, 7.8, 6], HANGAR_T = [-39.6, -19, -7.1, 7.1, 12.7];
const PIE_B = [4.4, 17, -5.4, 5.4, 11.8], PIE_T = [5.2, 16.6, -4.6, 4.6, 14.8], TORRE_B = PIE_T, TORRE_T = [7.6, 14.2, -2.5, 2.5, 24.2], CHIM_B = [-10.4, 0.6, -3.9, 3.9, 9.4], CHIM_T = [-9.2, -1.4, -2.7, 2.7, 16.8];
// El bloque de proa es algo más estrecho que la caseta, para no volar sobre el agua donde el costado se cierra.
const bloqueZ = (x, y) => 7.74 - 0.44 * (y - 6) / 5.8;
const signo = { estribor: 1, babor: -1, proa: -1, popa: 1 };

// Sitios sobre las paredes, para colgar puertas, rejillas y focos. pared('hangar', 'popa')(a, altura, separación)
const BLOQUES = { caseta: enTronco(CASETA_B, CASETA_T), hangar: enTronco(HANGAR_B, HANGAR_T), pie: enTronco(PIE_B, PIE_T), torre: enTronco(TORRE_B, TORRE_T), chimenea: enTronco(CHIM_B, CHIM_T), puente: enTronco(PUENTE_B, PUENTE_T), cristal: enTronco(CRISTAL_B, CRISTAL_T),
  bloque: { estribor: (x, y) => [x, y, bloqueZ(x, y)], babor: (x, y) => [x, y, -bloqueZ(x, y)], proa: (z, y) => [33 - 2 * (y - 6) / 5.8, y, z], popa: (z, y) => [3, y, z] } };
export const pared = (bloque, lado) => (a, y, sep = 0) => marcoEn(BLOQUES[bloque][lado], signo[lado], a, y, sep);
const BANDAS = ['estribor', 'babor'];
export const PORTILLOS = BANDAS.flatMap(lado => Array.from({ length: 7 }, (_, i) => ({ lado, x: 8.4 + i * 3.4, y: 10.4 })));

// Cerco de chapa: cuatro paredes que rodean un hueco.
function cerco(p, mat, [x0, x1, z0, z1, y0], [X0, X1, Z0, Z1, y1], g, o = {}) {
  const e = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], a = [[X0, y1, Z0], [X1, y1, Z0], [X1, y1, Z1], [X0, y1, Z1]], d = [[g, g], [-g, g], [-g, -g], [g, -g]], m = (q, i) => [q[i][0] + d[i][0], q[i][1], q[i][2] + d[i][1]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.poliedro(mat, [m(e, i), m(e, j), e[j], e[i], m(a, i), m(a, j), a[j], a[i]], CARAS_CAJA, { bisel: Math.min(0.03, g * 0.3), ...o }); }
}
// Toma de aire: un marco que sobresale, la boca hundida y las lamas inclinadas para que no entre el agua.
export function toma(p, M, w, h, { fondo = 0.5, mat = 'gris', o = {} } = {}) {
  const g = 0.09, L = (mt, tam, pos, x = {}) => p.caja(mt, tam, pos, { marco: M, ...o, ...x });
  L(mat, [w + 2 * g, g, fondo], [0, h / 2 + g / 2, fondo / 2]); L(mat, [w + 2 * g, g, fondo], [0, -h / 2 - g / 2, fondo / 2]); for (const s of [1, -1]) L(mat, [g, h, fondo], [s * (w / 2 + g / 2), 0, fondo / 2]);
  // Las lamas van dibujadas en el material: el hueco oscuro que dejan se ve de cerca y de lejos se funde en un tono medio.
  L(h > 2 ? 'lamasAnchas' : 'lamas', [w, h, 0.04], [0, 0, fondo * 0.45], { ...SIN, bisel: 0, ao: 0.85 });
  for (let x = -w / 2 + 1.45; x < w / 2 - 0.5; x += 1.45) L(mat, [0.06, h, 0.05], [x, 0, fondo * 0.45 + 0.04], { ...SIN, bisel: 0, ao: 0.8 });
}
// Cartela triangular que sujeta un voladizo por debajo. «baja» compensa que la pared esté inclinada y el voladizo no.
function cartela(p, M, vuelo, alto, o = {}) { const t = 0.035, baja = vuelo * M.elements[9] / M.elements[5]; p.poliedro('gris', [[-t, 0, 0], [t, 0, 0], [t, -baja, vuelo], [-t, -baja, vuelo], [-t, -alto, 0], [t, -alto, 0], [t, -0.06 - baja, vuelo], [-t, -0.06 - baja, vuelo]], [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]], { marco: M, bisel: 0, silueta: null, ...o }); }
// Plataforma volada con su reborde.
function plataforma(p, [x0, x1, z0, z1], y, o = {}) { p.caja('gris', [x1 - x0, 0.1, z1 - z0], [(x0 + x1) / 2, y, (z0 + z1) / 2], { techo: 'cubierta', ...o }); cerco(p, 'gris', [x0, x1, z0, z1, y - 0.12], [x0, x1, z0, z1, y + 0.14], 0.05, { silueta: null, bisel: 0, ...o }); }
// Persiana o portón de lamas horizontales.
export function porton(p, M, w, h, { lamas = 10, marco = 0.22, vuelo = 0.14, mat = 'gris', o = {} } = {}) {
  const L = (mt, tam, pos, x = {}) => p.caja(mt, tam, pos, { marco: M, ...o, ...x });
  for (const s of [1, -1]) L('gris', [marco, h + marco, vuelo], [s * (w / 2 + marco / 2), 0, vuelo / 2]); L('gris', [w + 2 * marco, marco, vuelo * 1.3], [0, h / 2 + marco / 2, vuelo * 0.65]);
  L('gris', [w, h, 0.02], [0, 0, 0.015], { ...SIN, ao: 0.7 }); const a = h / lamas;
  for (let i = 0; i < lamas; i++) L(mat, [w - 0.04, a * 0.93, 0.07], [0, -h / 2 + a * (i + 0.5), 0.05], { ...SIN, bisel: 0.028, ao: 0.95 });
}

// Los cristales del puente: un vidrio por ventana, cada uno puesto con su pequeña inclinación, y así reflejan trozos distintos del cielo.
// Detrás se adivina el puente: consolas, sillones y gente a contraluz. De noche, las pantallas y una luz baja.
function cristalera(paños) {
  const lamina = noche => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const k = c.getContext('2d'), azar = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
    for (const f of [0, 1]) {
      const y = f * 64, g = k.createLinearGradient(0, y, 0, y + 64); for (const [q, d, o] of [[0, '#47545b', '#24100a'], [0.25, '#6d7e87', '#33190d'], [0.7, '#80929b', '#251209'], [1, '#5b6a71', '#100705']]) g.addColorStop(q, noche ? o : d);
      k.fillStyle = g; k.fillRect(0, y, 1024, 64); k.save(); k.beginPath(); k.rect(0, y, 1024, 64); k.clip(); k.filter = 'blur(1.2px)';
      for (let i = 0; i < 7; i++) { k.fillStyle = noche ? '#7a2c12' : '#7d8b91'; k.fillRect(60 + i * 146, y + 5, 54, 3); }
      for (let x = 0, i = 0; x < 1024; i++) { const a = 44 + azar(i + f * 40) * 70, h = 13 + azar(i * 3 + f) * 13; k.fillStyle = noche ? '#070403' : '#364248'; k.fillRect(x, y + 64 - h, a, h); if (azar(i * 5 + f) > 0.35) { k.fillStyle = noche ? ['#2f8f86', '#3b9a5a', '#c07a2c'][i % 3] : '#3c5055'; k.fillRect(x + 7, y + 64 - h - 9, a * 0.42, 8); } x += a + 5 + azar(i * 7) * 34; }
      for (const x of f ? [230, 700] : [190, 455, 520, 812]) { k.fillStyle = noche ? '#060403' : '#1d2529'; k.beginPath(); k.arc(x, y + 21, 6.5, 0, 7); k.fill(); k.beginPath(); k.ellipse(x, y + 46, 14, 20, 0, 0, 7); k.fill(); }
      k.restore();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const pos = [], nor = [], uv = [], e = new THREE.Euler(), azar = i => { const s = Math.sin(i * 78.2) * 43758.5453; return s - Math.floor(s) - 0.5; };
  paños.forEach(([M, w, cara], i) => {
    const n = new THREE.Vector3(0, 0, 1).applyEuler(e.set(azar(i) * 0.05, azar(i + 50) * 0.07, 0)).transformDirection(M), q = [[-w / 2, -0.58], [w / 2, -0.58], [w / 2, 0.62], [-w / 2, 0.62]].map(([x, y]) => new THREE.Vector3(x, y, 0.01).applyMatrix4(M).toArray());
    for (const j of [0, 1, 2, 0, 2, 3]) { const [x, y, z] = q[j]; pos.push(x, y, z); nor.push(n.x, n.y, n.z); uv.push(cara === 0 ? (6.9 - z) / 13.8 : cara === 1 ? (x - 17.2) / 12.4 : (29.6 - x) / 12.4, (cara ? 0.005 : 0.505) + 0.49 * Math.min(1, Math.max(0, (y - 12.96) / 0.98))); }
  });
  const g = new THREE.BufferGeometry(); for (const [k, a, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, t));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'vidrio', map: lamina(false), emissiveMap: lamina(true), emissive: '#000000', roughness: 0.05, metalness: 0.88 }));
  m.userData = { pieza: 'puente', corta: true, mat: 'vidrio', sinBordes: true }; m.receiveShadow = true; return m;
}

export function crearSuperestructura(P) {
  const g = {};

  // ── Estructura (forma parte del casco) ──
  const e = P('casco');
  e.mas('cubierta', losa(6, -70.59, 71.6, { alturaDe: x => cubiertaAlta(x) + 0.02, margen: 0.08, paso: 1 }), C);
  e.poliedro('gris', [[3, 6, -7.74], [33, 6, -7.74], [33, 6, 7.74], [3, 6, 7.74], [3, 11.8, -7.3], [31, 11.8, -7.3], [31, 11.8, 7.3], [3, 11.8, 7.3]], CARAS_CAJA, { ...T, bisel: 0.09 });
  // El antepecho del puente no lleva tapas: con el casco abierto se verían como un piso a media altura
  e.tronco('gris', PUENTE_B, PUENTE_T, { ...C, bisel: 0, caras: CARAS_CAJA.slice(0, 4) });
  e.tronco('gris', TECHO_B, TECHO_T, { ...T, caras: CARAS_CAJA.slice(0, 5) });   // sin suelo: por dentro, el puente llega hasta arriba
  cerco(e, 'gris', [16.8, 29.62, -7.32, 7.32, 14.0], [16.8, 29.5, -7.24, 7.24, 14.17], 0.95, C);   // visera
  e.tronco('gris', CASETA_B, CASETA_T, T);
  // Forro interior de los bloques, para que con el casco abierto se vean paredes y no el revés de lo que cuelga fuera.
  // Va en seco para que lo alumbren las lámparas; el del puente no, porque también se ve desde fuera por los cristales.
  const fo = new Pieza3D('casco', { seco: true });
  for (const [[a, b, c, d, y], [A, B, G, D, Y], n = 5] of [[[3, 33, -7.74, 7.74, 6], [3, 31, -7.3, 7.3, 11.8]], [CASETA_B, CASETA_T], [HANGAR_B, HANGAR_T], [PUENTE_B, PUENTE_T, 4], [TECHO_B, TECHO_T]]) {
    const q = 0.07, v = [[a + q, y, c + q], [b - q, y, c + q], [b - q, y, d - q], [a + q, y, d - q], [A + q, Y - q, G + q], [B - q, Y - q, G + q], [B - q, Y - q, D - q], [A + q, Y - q, D - q]];
    (y < 10 ? fo : e).mas('interior', caras(v, CARAS_CAJA.slice(0, n).map(p => [...p].reverse())), { ...C, ...SIN, relieve: 0 });
  }
  // Trancanil: la llanta plana que remata el encuentro del costado con la cubierta. Da la vuelta al buque de una pieza;
  // a proa se mete por dentro de la amurada, así que por fuera el costado sube liso hasta el borde.
  const canto = x => { const y = cubiertaAlta(x), t = Math.min(1, Math.max(0, (x - 59.4) / 1.6)); return [x, y + 0.03, Math.max(0.04, mediaManga(x, y) - 0.13 - 0.3 * t)]; }, medio = [];
  for (let x = -70.46; x < 70.6; x += x < 28 ? 4.2 : 1.2) medio.push(canto(x));
  const vuelta = [...medio.map(([x, y, z]) => [x, y, -z]).reverse(), ...medio]; vuelta.push(vuelta[0]);
  e.mas('gris', cordon(vuelta, 0, { pletina: [0.28, 0.07] }), { ...C, silueta: null, relieve: 0 });
  for (const s of [1, -1]) { const { chapa, borde } = amurada(s); e.mas('gris', chapa, { ...C, silueta: null, relieve: 0.6 }); e.mas('gris', cordon([...borde.slice(0, -1), [roda(borde.at(-1)[1]) - 0.06, borde.at(-1)[1], 0]], 0, { pletina: [0.17, 0.05] }), { ...C, silueta: null, relieve: 0 }); }
  // Verdugos: listones soldados que parten las paredes largas
  for (const l of BANDAS) {
    const b = pared('bloque', l), c = pared('caseta', l), h = pared('hangar', l);
    e.caja('gris', [29, 0.13, 0.09], [0, 0, 0.03], { ...C, ...SIN, marco: b(17.51, 8.9) }); e.caja('gris', [28, 0.2, 0.1], [0, 0, 0.03], { ...C, ...SIN, marco: b(17, 11.76) });
    e.caja('gris', [21.9, 0.16, 0.1], [0, 0, 0.02], { ...C, ...SIN, marco: c(-8, 9.36) }); e.caja('gris', [20.6, 0.13, 0.09], [0, 0, 0.03], { ...C, ...SIN, marco: h(-29.4, 9.4) });
    e.caja('gris', [20.6, 0.18, 0.12], [0, 0, 0.02], { ...C, ...SIN, marco: h(-29.3, 12.64) });
    // Portones de costado: uno para la maniobra de víveres y otro de servicio
    porton(e, b(l === 'estribor' ? 9.6 : 9.6, 7.42, 0.01), 2.6, 2.2, { lamas: 8, o: C }); porton(e, b(28.2, 7.42, 0.01), 1.7, 2.2, { lamas: 8, o: C });
    for (const x of [-16, -6]) toma(e, c(x, 7.9), 1.7, 0.9, { fondo: 0.16, o: C }); toma(e, h(-23, 11), 2.4, 1.3, { fondo: 0.22, o: C }); toma(e, h(-34, 11), 1.6, 1.0, { fondo: 0.18, o: C }); toma(e, b(5.2, 10.4), 1.5, 1.0, { fondo: 0.18, o: C });
  }
  for (const { lado, x, y } of PORTILLOS) { const M = pared('bloque', lado)(x, y); e.torno('gris', [[0.31, 0], [0.31, 0.05], [0.27, 0.07], [0.21, 0.07], [0.2, 0.02]], [0, 0, 0], 'z', { ...C, ...SIN, marco: M, seg: 20 }); e.cil('vidrio', 0.21, 0.02, [0, 0, 0.02], 'z', { ...C, ...SIN, marco: M, seg: 16 }); e.caja('gris', [0.5, 0.03, 0.1], [0, 0.36, 0.05], { ...C, ...SIN, marco: M }); }
  const fr = pared('bloque', 'proa'); e.caja('gris', [15, 0.13, 0.09], [0, 0, 0.03], { ...C, ...SIN, marco: fr(0, 8.9) }); e.caja('gris', [14.7, 0.16, 0.1], [0, 0, 0.02], { ...C, ...SIN, marco: fr(0, 11.76) });
  // Rompeolas: dos planchas en flecha con cartelas por detrás
  for (const s of [1, -1]) {
    const A = [46.6, 0], B = [43.6, 6.3 * s], n = [0.1, 0]; const y = x => cubiertaAlta(x);
    e.poliedro('gris', [[B[0], y(B[0]), B[1]], [A[0], y(A[0]), 0], [A[0] + n[0], y(A[0]), 0], [B[0] + n[0], y(B[0]), B[1]], [B[0] - 0.12, 7.35, B[1]], [A[0] - 0.12, 7.5, 0], [A[0] - 0.04, 7.5, 0], [B[0] - 0.04, 7.35, B[1]]], CARAS_CAJA, { bisel: 0, relieve: 0, ...C });
    e.mas('gris', cordon([[B[0] - 0.08, 7.37, B[1]], [A[0] - 0.08, 7.52, 0]], 0, { pletina: [0.2, 0.05] }), { ...C, ...SIN, relieve: 0 }); e.mas('gris', cordon([[B[0] + 0.12, y(B[0]) + 0.05, B[1]], [A[0] + 0.12, y(A[0]) + 0.05, 0]], 0, { pletina: [0.24, 0.05] }), { ...C, ...SIN, relieve: 0 });
    for (let i = 0; i < 5; i++) { const t = 0.1 + i * 0.2, x = A[0] + (B[0] - A[0]) * t, z = B[1] * t; e.poliedro('gris', [[x - 0.85, y(x), z - 0.03], [x, y(x), z - 0.03], [x, y(x), z + 0.03], [x - 0.85, y(x), z + 0.03], [x - 0.2, 7.3, z - 0.03], [x - 0.08, 7.3, z - 0.03], [x - 0.08, 7.3, z + 0.03], [x - 0.2, 7.3, z + 0.03]], CARAS_CAJA, { bisel: 0, silueta: null, ...C }); }
  }
  // Popa: portón del sonar remolcado y bocas de amarre. Las bocas y los escobenes son huecos de verdad.
  porton(e, marcoEn(enEspejo, 1, -2, 2.15, 0.01), 3.0, 2.0, { lamas: 6, marco: 0.18, o: C });
  for (const h of HUECOS) for (const s of [1, -1]) {
    const fn = h.cara === 'costado' ? enCostado(s) : enEspejo, sg = h.cara === 'costado' ? s : 1, a = h.cara === 'costado' ? h.a : h.a * s, q = nicho(fn, sg, { ...h, a });
    e.mas('gris', q.paredes, { ...C, silueta: null, ao: 0.62, relieve: 0 }); e.mas('gris', q.fondo, { ...C, silueta: null, ao: 0.4, relieve: 0 }); if (!h.rodillos) e.mas('interior', q.reves, { ...C, silueta: null, relieve: 0 });
    e.mas('gris', cordon(q.borde, 0, { pletina: [h.labio, 0.07], cerrado: true, arriba: q.normal }), { ...C, silueta: null, relieve: 0 });
    if (h.rodillos) for (const k of [-0.62, 0.62]) e.cil('acero', 0.07, h.ay * 1.8, [k * h.ax, 0, -0.16], 'y', { marco: marcoEn(fn, sg, a, h.y), seg: 10, ...C, silueta: null });
  }
  g.casco = e.fin(); { const q = fo.fin(); for (const o of q.children) o.userData.soloAbierto = true; g.casco.add(...q.children); }

  // ── Puente: cristales y alerones ──
  const pu = P('puente');
  const cf = pared('cristal', 'proa'), n = 9, paso = 13.7 / n, paños = [];
  for (let i = 0; i < n; i++) paños.push([cf(-6.85 + (i + 0.5) * paso, 13.45), paso + 0.04, 0]);
  for (const l of BANDAS) for (let i = 0; i < 8; i++) { const a = 17.25 + i * 1.62, b = Math.min(29.5, a + 1.62); if (b > a) paños.push([pared('cristal', l)((a + b) / 2, 13.45), b - a + 0.04, l === 'estribor' ? 1 : 2]); }
  for (let i = 0; i <= n; i++) pu.caja('gris', [0.17, 1.5, 0.12], [0, 0, 0.03], { ...C, marco: cf(-6.85 + i * paso, 13.45), bisel: 0.03 });
  for (const y of [12.96, 13.95]) pu.caja('gris', [14, 0.13, 0.1], [0, 0, 0.03], { ...C, marco: cf(0, y), bisel: 0.02 });
  for (const l of BANDAS) { const w = pared('cristal', l); for (let x = 17.5; x < 29.6; x += 1.62) pu.caja('gris', [0.15, 1.12, 0.12], [0, 0, 0.03], { ...C, marco: w(Math.min(x, 29.1), 13.45), bisel: 0.03 }); for (const y of [12.96, 13.95]) pu.caja('gris', [12, 0.13, 0.1], [0, 0, 0.03], { ...C, marco: w(23.1, y), bisel: 0.02 }); }
  // Alerones: el balcón desde el que se maniobra al atracar
  for (const l of BANDAS) {
    const s = signo[l], zi = 7.2 * s, zo = 8.72 * s, zm = (zi + zo) / 2, a = 20.4, b = 26.6;
    pu.caja('gris', [b - a, 0.12, 1.55], [(a + b) / 2, 11.86, zm], { ...C, techo: 'cubierta' });
    pu.caja('gris', [b - a, 1.12, 0.07], [(a + b) / 2, 12.44, zo], { ...C, rot: [s * 0.05, 0, 0] }); pu.caja('gris', [0.07, 1.12, 1.5], [b, 12.44, zm], C); pu.caja('gris', [0.07, 1.12, 0.62], [a, 12.44, zo - s * 0.31], C);
    pu.mas('gris', cordon([[a, 13.02, zo - s * 0.6], [a, 13.02, zo + s * 0.03], [b, 13.02, zo + s * 0.03], [b, 13.02, zi]], 0.045, { lados: 6 }), { ...C, silueta: null });
    const w = pared('bloque', l); for (const x of [21, 23.5, 26]) cartela(pu, w(x, 11.78), 1.25, 1.15, C);
    pu.torno('grisClaro', [[0.16, 0], [0.11, 0.12], [0.1, 0.95], [0.19, 1.0], [0.19, 1.12], [0, 1.16]], [25.2, 11.92, zo - s * 0.55], 'y', { ...C, seg: 14, silueta: null });
  }
  g.puente = pu.fin(); g.puente.add(cristalera(paños));

  // ── Mástil integrado ──
  const m = P('mastil'), CP = { silueta: null };
  m.tronco('gris', PIE_B, PIE_T, { bisel: 0.1 }); m.tronco('gris', TORRE_B, TORRE_T, { bisel: 0.1 });
  m.caja('gris', [11.6, 0.14, 9.4], [10.9, 14.8, 0], { ...CP, bisel: 0.04 });
  plataforma(m, [4.9, 16.9, -5.0, 5.0], 17.3); plataforma(m, [6.7, 15.1, -3.3, 3.3], 24.3);
  for (const l of BANDAS) { const w = pared('torre', l); for (const x of [6.6, 9, 11.6, 14.2]) cartela(m, w(x, 17.24), 0.85, 0.75); for (const x of [9.2, 12.4]) cartela(m, w(x, 24.2), 0.72, 0.8); m.caja('gris', [0.5, 0.06, 0.1], [0, 0, 0], { ...CP, marco: w(8, 22.9) }); }
  for (const l of ['proa', 'popa']) { const w = pared('torre', l); for (const z of [-2.6, 0, 2.6]) cartela(m, w(z, 17.24), 0.85, 0.75); for (const z of [-1.6, 1.6]) cartela(m, w(z, 24.2), 0.72, 0.8); }
  // Bandeja de cables por la cara de popa
  { const w = pared('torre', 'popa'); m.caja('gris', [0.55, 6.6, 0.16], [0, 0, 0.06], { marco: w(1.3, 20.7), ...CP }); for (let i = 0; i < 9; i++) m.caja('gris', [0.7, 0.06, 0.2], [0, 0, 0.08], { marco: w(1.3, 17.9 + i * 0.7), ...CP }); }
  m.tronco('gris', [9.2, 12.8, -1.5, 1.5, 24.4], [9.6, 12.4, -1.1, 1.1, 27.2], { bisel: 0.08 });
  m.cil('grisClaro', 0.19, 5.2, [11, 29.6, 0], 'y', { r2: 0.09, seg: 14 });
  for (const [y, l, r] of [[29.3, 2.5, 0.075], [31, 1.4, 0.055]]) { m.tubo('grisClaro', [[11, y, -l], [11, y, l]], r, { seg: 8 }); m.tubo('grisClaro', [[11, y - 0.75, 0], [11, y, l * 0.62]], r * 0.6, { seg: 6 }); m.tubo('grisClaro', [[11, y - 0.75, 0], [11, y, -l * 0.62]], r * 0.6, { seg: 6 }); }
  // Vergas: brazos para las antenas que tienen que ver el horizonte
  m.dosBandas(s => {
    m.tubo('grisClaro', [[11, 24.5, s * 3.1], [11, 24.85, s * 6.0]], 0.1, { seg: 8 }); m.tubo('grisClaro', [[9.4, 24.5, s * 3.1], [11, 24.8, s * 5.6]], 0.055, { seg: 6 }); m.tubo('grisClaro', [[12.6, 24.5, s * 3.1], [11, 24.8, s * 5.6]], 0.055, { seg: 6 }); m.tubo('grisClaro', [[11, 23.0, s * 2.75], [11, 24.75, s * 5.0]], 0.055, { seg: 6 });
    m.cil('blanco', 0.16, 0.42, [11, 25.13, s * 5.9], 'y', { seg: 14 }); m.cil('grisClaro', 0.035, 1.5, [11, 25.5, s * 4.7], 'y', { seg: 6 }); m.cil('blanco', 0.11, 0.6, [11, 25.1, s * 4.0], 'y', { seg: 12 });
  });
  g.mastil = m.fin();

  // ── Radar de caras fijas: cuatro paneles hundidos en su marco ──
  const r = P('radar-aire'), oct = (k, w, h, c) => { const q = [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]].map(([x, y]) => new THREE.Vector2(x * k, y * k)); return q; };
  const extruir = (contorno, hueco, d, b) => { const s = new THREE.Shape(contorno); if (hueco) s.holes.push(new THREE.Path(hueco)); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 1 }); };
  for (const l of ['proa', 'popa', 'estribor', 'babor']) {
    const M = marcoEn(BLOQUES.torre[l], signo[l], l === 'proa' || l === 'popa' ? 0 : 10.9, 20.9), lisa = new THREE.BoxGeometry(3.9, 3.9, 0.3);
    r.mas('gris', extruir(oct(1, 1.95, 1.95, 0.55), oct(0.89, 1.95, 1.95, 0.55), 0.24, 0.035), { marco: M, silueta: lisa, relieve: 0 }); r.mas('grisClaro', extruir(oct(0.9, 1.95, 1.95, 0.55), null, 0.12, 0), { marco: M, ...SIN, relieve: 0 });
    for (const [x, y] of [[0, 1.84], [0, -1.84], [1.84, 0], [-1.84, 0]]) r.cil('oscuro', 0.05, 0.05, [x, y, 0.29], 'z', { marco: M, seg: 6, ...SIN });
  }
  g['radar-aire'] = r.fin();

  // ── Escucha, identificación, radar de navegación, cámaras ──
  const es = P('escucha');
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, M = new THREE.Matrix4().makeRotationY(Math.PI / 2 - a).setPosition(11 + Math.cos(a) * 1.72, 25.75, Math.sin(a) * 1.5); es.caja('grisClaro', [0.62, 0.95, 0.34], [0, 0, 0], { marco: M, bisel: 0.05 }); es.torno('oscuro', [[0.2, 0], [0.2, 0.06], [0.05, 0.02], [0, 0.02]], [0, 0.18, 0.16], 'z', { marco: M, rot: [Math.PI / 2, 0, 0], seg: 14, ...SIN }); es.cil('negro', 0.09, 0.1, [0, -0.26, 0.18], 'z', { marco: M, seg: 10, ...SIN }); }
  es.torno('grisClaro', [[0, 0], [0.5, 0], [0.56, 0.08], [0.52, 0.62], [0.4, 0.86], [0.16, 0.98], [0, 1]], [11, 32.2, 0], 'y', { seg: 20 });
  g.escucha = es.fin();

  const id = P('identificacion');
  id.torno('grisClaro', [[1.2, 0], [1.34, 0.05], [1.34, 0.42], [1.24, 0.5], [0, 0.5]], [11, 27.2, 0], 'y', { seg: 28 }); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; id.caja('gris', [0.05, 0.32, 0.03], [11 + Math.sin(a) * 1.35, 27.43, Math.cos(a) * 1.35], { rot: [0, a, 0], ...SIN }); }
  id.cil('blanco', 0.06, 2.0, [11, 32.0, 1.35], 'y', { seg: 8 }); id.cil('blanco', 0.05, 1.7, [11, 30.2, -2.45], 'y', { seg: 8 });
  g.identificacion = id.fin();

  const rn = P('radar-nav');
  rn.torno('gris', [[0.42, 0], [0.42, 0.06], [0.24, 0.12], [0.19, 1.6], [0.3, 1.72], [0.3, 1.8], [0, 1.8]], [20.5, 14.8, 0], 'y', { seg: 18 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; rn.caja('gris', [0.3, 0.5, 0.03], [20.5 + Math.cos(a) * 0.32, 15.05, Math.sin(a) * 0.32], { rot: [0, -a, 0], ...SIN }); }
  rn.caja('grisClaro', [0.62, 0.52, 0.66], [20.5, 16.88, 0], { bisel: 0.09 });
  g['radar-nav'] = rn.fin();
  const giro = P('radar-nav'); giro.poliedro('blanco', [[-0.16, -0.13, -1.75], [0.2, -0.1, -1.75], [0.2, -0.1, 1.75], [-0.16, -0.13, 1.75], [-0.16, 0.13, -1.75], [0.2, 0.1, -1.75], [0.2, 0.1, 1.75], [-0.16, 0.13, 1.75]], CARAS_CAJA, { bisel: 0.05 }); giro.caja('oscuro', [0.02, 0.13, 3.3], [0.2, 0, 0], SIN); giro.cil('gris', 0.13, 0.28, [0, -0.2, 0], 'y', { seg: 12 });
  const gg = giro.fin(); gg.position.set(20.5, 17.45, 0); gg.name = 'giro-radar'; g['radar-nav'].add(gg);

  const op = P('optronico');
  op.torno('gris', [[0.62, 0], [0.62, 0.08], [0.46, 0.14], [0.42, 0.55], [0.5, 0.62], [0.5, 0.72], [0, 0.72]], [26, 14.8, 0], 'y', { seg: 24 }); op.caja('gris', [0.55, 0.2, 1.75], [26, 15.6, 0], { bisel: 0.04 }); op.dosBandas(s => op.caja('gris', [0.5, 1.05, 0.2], [26, 16.1, s * 0.78], { bisel: 0.05 }));
  op.cil('grisClaro', 0.62, 1.3, [26, 16.3, 0], 'z', { seg: 26, bisel: 0.12 }); op.caja('grisClaro', [0.5, 0.78, 1.1], [26.42, 16.32, 0], { bisel: 0.07 });
  for (const [q, z, y] of [[0.22, 0.27, 16.4], [0.15, -0.24, 16.48], [0.1, -0.26, 16.12]]) { op.torno('oscuro', [[q + 0.05, 0], [q + 0.05, 0.1], [q, 0.1], [q, 0.03], [0, 0.03]], [26.66, y, z], 'x', { seg: 18, ...SIN }); op.cil('vidrio', q, 0.02, [26.71, y, z], 'x', { seg: 16, ...SIN }); }
  g.optronico = op.fin();

  const sat = P('satelite');
  sat.dosBandas(s => { sat.torno('gris', [[0.8, 0], [0.8, 0.08], [0.55, 0.2], [0.55, 0.75], [0.95, 0.98], [1.02, 1.05], [1.02, 1.18], [0, 1.18]], [6.4, 11.82, s * 6.2], 'y', { seg: 26 }); sat.bola('grisClaro', 1.22, [6.4, 13.72, s * 6.2], { seg: 30, seg2: 20 }); sat.mas('gris', new THREE.TorusGeometry(1.222, 0.018, 5, 40), { pos: [6.4, 13.72, s * 6.2], rot: [Math.PI / 2, 0, 0], ...SIN }); for (const a of [0.4, 1.45, 2.5]) sat.mas('gris', new THREE.TorusGeometry(1.222, 0.012, 4, 40), { pos: [6.4, 13.72, s * 6.2], rot: [0, a, 0], ...SIN }); });
  g.satelite = sat.fin();

  const ra = P('radios'), base = [[0.2, 0], [0.2, 0.06], [0.11, 0.1], [0.11, 0.2], [0.16, 0.24], [0.11, 0.28], [0.16, 0.34], [0.11, 0.38], [0.14, 0.46], [0.05, 0.62], [0, 0.62]];
  ra.dosBandas(s => {
    for (const [x, y, z, l, inc] of [[18, 14.82, 6.4, 6.4, 0.16], [-20.5, 12.72, 6.4, 7.4, 0.2], [-38.5, 12.72, 6.2, 7.4, 0.2]]) { ra.torno('blanco', base, [x, y, s * z], 'y', { rot: [s * inc, 0, 0], seg: 12 }); ra.cil('blanco', 0.042, l, [x, y + 0.5 + Math.cos(inc) * l / 2, s * (z + Math.sin(inc) * (l / 2 + 0.5))], 'y', { r2: 0.015, rot: [s * inc, 0, 0], seg: 6 }); }
    ra.cil('grisClaro', 0.1, 1.3, [11, 29.95, s * 2.3], 'y', { seg: 10 });
  });
  g.radios = engordar(ra.fin());

  // ── Luces de navegación: farol con pantalla, para que cada una se vea solo desde su sector ──
  const lu = P('luces');
  for (const [mat, s] of [['luzRoja', -1], ['luzVerde', 1]]) { lu.cil(mat, 0.13, 0.26, [23.05, 14.6, s * 7.42], 'y', { seg: 12 }); lu.caja('negro', [0.9, 0.42, 0.05], [22.95, 14.6, s * 7.24], { bisel: 0 }); lu.caja('negro', [0.05, 0.42, 0.4], [22.75, 14.6, s * 7.42], { bisel: 0 }); lu.cil('negro', 0.16, 0.06, [23.05, 14.76, s * 7.42], 'y', { seg: 12 }); lu.cil('negro', 0.16, 0.06, [23.05, 14.44, s * 7.42], 'y', { seg: 12 }); }
  for (const [x, y] of [[11.4, 28.8], [24.5, 15.3], [-70.72, 5.4]]) { lu.cil('luzBlanca', 0.11, 0.2, [x, y, 0], 'y', { seg: 12 }); lu.cil('negro', 0.14, 0.05, [x, y + 0.12, 0], 'y', { seg: 12 }); lu.cil('negro', 0.14, 0.05, [x, y - 0.12, 0], 'y', { seg: 12 }); }
  lu.cil('gris', 0.05, 0.42, [24.5, 14.98, 0], 'y', { seg: 8 }); lu.caja('gris', [0.5, 0.06, 0.12], [11.2, 28.62, 0], { bisel: 0 }); lu.caja('gris', [0.2, 0.06, 0.16], [-70.62, 5.24, 0], { bisel: 0 });
  g.luces = lu.fin();

  // ── Chimenea ──
  const ch = P('chimenea');
  ch.tronco('gris', CHIM_B, CHIM_T, { bisel: 0.1 }); ch.caja('gris', [11.3, 0.22, 8.1], [-4.9, 9.48, 0], { ...SIN, bisel: 0.05 });
  cerco(ch, 'oscuro', [-9.35, -1.25, -2.85, 2.85, 16.6], [-9.2, -1.5, -2.7, 2.7, 17.7], 0.14); ch.caja('negro', [7.7, 0.1, 5.3], [-5.3, 16.92, 0], { ...SIN, ao: 0.4 });
  for (const [x, z, q, a] of [[-7.4, 0, 0.98, 1.5], [-4.4, -1.2, 0.52, 1.25], [-4.4, 1.2, 0.52, 1.25], [-2.9, -1.2, 0.52, 1.25], [-2.9, 1.2, 0.52, 1.25]]) { const M = new THREE.Matrix4().makeRotationZ(0.14).setPosition(x, 16.9, z); ch.torno('oscuro', [[q, 0], [q, a - 0.1], [q + 0.05, a - 0.06], [q + 0.05, a], [q - 0.05, a]], [0, 0, 0], 'y', { marco: M, seg: 26 }); ch.torno('negro', [[q - 0.05, a], [q - 0.05, 0.3], [0, 0.3]], [0, 0, 0], 'y', { marco: M, seg: 26, ...SIN, ao: 0.35 }); }
  for (const l of BANDAS) { const w = pared('chimenea', l); for (const x of [-7.35, -2.75]) toma(ch, w(x, 11.7), 2.9, 2.5, { fondo: 0.62 }); toma(ch, w(-5.2, 15.2), 5.4, 0.7, { fondo: 0.2 }); }
  toma(ch, pared('chimenea', 'proa')(0, 12), 3.4, 2.4, { fondo: 0.5 }); toma(ch, pared('chimenea', 'popa')(0, 12), 3.4, 2.4, { fondo: 0.5 });
  g.chimenea = ch.fin();

  // ── Hangar ──
  const h = P('hangar'), hp = pared('hangar', 'popa');
  h.tronco('gris', HANGAR_B, HANGAR_T, { ...T, bisel: 0.1 });
  porton(h, hp(-0.4, 8.72, 0.01), 9.6, 5.1, { lamas: 17, marco: 0.36, vuelo: 0.3, o: C }); h.caja('gris', [10.6, 0.7, 0.62], [0, 0, 0.3], { ...C, marco: hp(-0.4, 11.86), bisel: 0.08 });
  // Cabina del oficial de vuelo, en el borde del techo
  h.tronco('gris', [-40.3, -38.0, -6.1, -3.1, 12.7], [-40.3, -38.1, -6.05, -3.15, 13.15], {}); h.tronco('vidrio', [-40.25, -38.2, -6.02, -3.18, 13.15], [-40.05, -38.3, -5.9, -3.3, 13.95], {}); h.caja('gris', [2.3, 0.14, 3.0], [-39.15, 14.02, -4.6], { techo: 'cubierta' });
  for (const [x, z] of [[-40.16, -6.0], [-40.16, -5.1], [-40.16, -4.15], [-40.16, -3.2], [-38.28, -5.98], [-38.28, -3.22]]) { // el montante sigue la inclinación de los cristales
    const c = 0.055, x0 = x < -39 ? -40.25 : -38.2, x1 = x < -39 ? -40.05 : -38.3, z0 = z, z1 = z < -5.9 ? z + 0.12 : z > -3.3 ? z - 0.12 : z;
    h.poliedro('gris', [[x0 - c, 13.13, z0 - c], [x0 + c, 13.13, z0 - c], [x0 + c, 13.13, z0 + c], [x0 - c, 13.13, z0 + c], [x1 - c, 13.97, z1 - c], [x1 + c, 13.97, z1 - c], [x1 + c, 13.97, z1 + c], [x1 - c, 13.97, z1 + c]], CARAS_CAJA, { ...SIN, bisel: 0 });
  }
  h.dosBandas(s => { h.caja('gris', [2.6, 0.7, 1.9], [-22.4, 13.02, s * 4.3], { bisel: 0.07, ...C }); });
  g.hangar = h.fin();

  // ── Cubierta de vuelo ──
  const cv = P('cubierta-vuelo'), f = new THREE.Group(); f.userData.pieza = f.name = 'cubierta-vuelo';
  const placa = new THREE.Mesh(losa(6.06, -69.6, -40.4, { margen: 0.35, grueso: 0.03 }), new Pintura({ map: marcasDeVuelo(), roughness: 0.95, marcas: { MARCAS: 1 } }));
  placa.userData = { pieza: 'cubierta-vuelo', corta: true, mat: 'marcas' }; placa.receiveShadow = true;
  // Redes de seguridad: bastidor de tubo y malla
  const red = P('cubierta-vuelo'), LR = 3.2, AR = 1.35; red.tubo('gris', [[0, 0, 0], [LR, 0, 0]], 0.04, { seg: 6 }); red.tubo('gris', [[0, 0, AR], [LR, 0, AR]], 0.04, { seg: 6 }); for (const x of [0, LR / 2, LR]) red.tubo('gris', [[x, 0, 0], [x, 0, AR]], 0.035, { seg: 6 });
  const malla = P('cubierta-vuelo'); for (let i = 1; i < 14; i++) malla.tubo('oscuro', [[i * LR / 14, -0.03, 0], [i * LR / 14, -0.03, AR]], 0.011, { seg: 3 }); for (let i = 1; i < 6; i++) malla.tubo('oscuro', [[0, -0.03, i * AR / 6], [LR, -0.03, i * AR / 6]], 0.011, { seg: 3 });
  const redes = []; cv.dosBandas(s => { for (let x = -68.6; x < -42; x += 3.42) { const b0 = mediaManga(x, 6), b1 = mediaManga(x + LR, 6), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(LR, 0, s * (b1 - b0)).normalize(), new THREE.Vector3(0, s, 0), new THREE.Vector3(0, 0.12, s).normalize()); if (s < 0) M.makeBasis(new THREE.Vector3(LR, 0, s * (b1 - b0)).normalize(), new THREE.Vector3(0, 1, 0.12), new THREE.Vector3(0, 0.12, -1).normalize()); M.setPosition(x, 5.92, s * (b0 + 0.04)); redes.push(M); } });
  // La malla no da sombra: es más fina que el mapa de sombras y saldría a puntos
  cv.sembrar(red, redes, C); cv.sembrar(malla, redes, { ...C, sombra: false });
  for (const x of [-68, -62, -50, -44]) cv.dosBandas(s => { cv.torno('oscuro', [[0.17, 0], [0.13, 0.035], [0.09, 0.035]], [x, 6.09, s * 6.9], 'y', { seg: 12, ...SIN, ...C }); cv.bola('luzVerde', 0.09, [x, 6.1, s * 6.9], { seg: 10, seg2: 5, medio: true, esc: [1, 0.55, 1], ...C }); });
  f.add(placa, ...engordar(cv.fin()).children); g['cubierta-vuelo'] = f;
  return g;
}

const FONDO = '#5b6163'; // antideslizante de la cubierta de vuelo
function marcasDeVuelo() {
  const W = 2048, H = 1280, c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d');
  // u: popa → proa (x de -69,6 a -40,4); v: babor → estribor (18 m)
  const X = x => (x + 69.6) / 29.2 * W, Z = z => H / 2 + z / 18 * H, m = W / 29.2, mz = H / 18, disco = (r, col) => { k.fillStyle = col; k.beginPath(); k.ellipse(X(-54.3), Z(0), r * m, r * mz, 0, 0, 7); k.fill(); };
  k.fillStyle = FONDO; k.fillRect(0, 0, W, H);
  k.strokeStyle = '#eef0ea'; k.lineWidth = 14;
  k.beginPath(); k.ellipse(X(-54.3), Z(0), 5.6 * m, 5.6 * mz, 0, 0, 7); k.stroke();
  k.beginPath(); k.moveTo(X(-68.5), Z(0)); k.lineTo(X(-41), Z(0)); k.stroke();
  k.strokeRect(X(-68.6), Z(-6.6), 27.4 * m, 13.2 * mz);
  k.lineWidth = 24; k.beginPath(); k.moveTo(X(-47), Z(-6.4)); k.lineTo(X(-47), Z(6.4)); k.stroke();
  k.setLineDash([52, 40]); k.lineWidth = 12; k.strokeStyle = '#d3a226'; k.beginPath(); k.moveTo(X(-43.4), Z(-6.6)); k.lineTo(X(-43.4), Z(6.6)); k.stroke(); k.setLineDash([]);
  // Rejilla de anclaje: ahí engancha el arpón del helicóptero
  disco(1.32, '#d3a226'); disco(1.2, '#3a3f41'); k.save(); k.beginPath(); k.ellipse(X(-54.3), Z(0), 1.14 * m, 1.14 * mz, 0, 0, 7); k.clip(); k.fillStyle = '#0c0f10'; for (let i = -14; i < 15; i++) for (let j = -13; j < 14; j++) { k.beginPath(); k.arc(X(-54.3) + (i + (j & 1) / 2) * 12.4, Z(0) + j * 11, 4.3, 0, 7); k.fill(); } k.restore();
  k.save(); k.translate(X(-65.8), Z(0)); k.rotate(-Math.PI / 2); k.font = '800 184px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = FONDO; k.fillRect(-120, -88, 240, 176); k.fillStyle = '#eef0ea'; k.fillText('AR', 0, 8); k.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
