// Todo lo que se ve desde fuera: superestructura, mástil, armas, cubierta de vuelo, hélices…
// Es un diseño propio: una fragata genérica que no copia ninguna en servicio.
import * as THREE from 'three';
import { Pieza3D, caras, CARAS_CAJA } from './constructor.js';
import { Pintura } from './materiales.js';
import { mediaManga, cubiertaAlta, losa } from './casco.js';

const C = { corta: true };

export function crearExterior() {
  const g = {};
  const P = id => new Pieza3D(id);

  // ── Estructura (forma parte del casco) ──
  const e = P('casco');
  e.mas('cubierta', losa(6, -70.59, 71.6, { alturaDe: x => cubiertaAlta(x) + 0.02, margen: 0.02 }), C);
  // Bloque de proa, inclinado
  const T = { corta: true, techo: 'cubierta' };
  e.poliedro('gris', [[3, 6, -8], [33, 6, -7.74], [33, 6, 7.74], [3, 6, 8], [3, 11.8, -7.3], [31, 11.8, -7.3], [31, 11.8, 7.3], [3, 11.8, 7.3]], CARAS_CAJA, { ...T, bisel: 0.07 }); // la proa del bloque se cierra un poco para no volar sobre el costado
  // Puente: paredes con la franja de ventanas aparte
  e.tronco('gris', [17, 30.4, -7.3, 7.3, 11.8], [17, 30.0, -7.2, 7.2, 12.9], C);
  e.tronco('gris', [17, 28.9, -6.9, 6.9, 14.0], [17, 28.6, -6.8, 6.8, 14.8], T);
  e.tronco('grisClaro', [16.8, 29.3, -7.15, 7.15, 13.95], [16.8, 29.3, -7.15, 7.15, 14.08], C);
  // Caseta central y zócalo del mástil
  e.tronco('gris', [-19, 3, -8.0, 8.0, 6], [-19, 3, -7.6, 7.6, 9.4], T);
  // Rompeolas a proa
  for (const s of [1, -1]) e.mas('gris', caras([[46.5, 6.4, 0], [44, 6.4, 6 * s], [44, 7.3, 6 * s], [46.5, 7.3, 0]], [[0, 1, 2, 3], [3, 2, 1, 0]]), {});
  // Barandillas
  const poste = (x, z, y) => e.cil('grisClaro', 0.035, 1.05, [x, y + 0.52, z], 'y', { seg: 5 });
  for (const s of [1, -1]) {
    for (const [a, b] of [[31, 70]]) {
      let ant = null;
      for (let x = a; x <= b; x += 2.4) {
        const y = cubiertaAlta(x), z = s * Math.max(0.1, mediaManga(x, y) - 0.15);
        poste(x, z, y);
        if (ant) for (const h of [0.55, 1.05]) e.tubo('grisClaro', [[ant[0], ant[1] + h, ant[2]], [x, y + h, z]], 0.022, { seg: 4 });
        ant = [x, y, z];
      }
    }
  }
  // Puertas y detalles de los costados de la superestructura
  for (const s of [1, -1]) {
    for (const x of [6, 13, 24]) e.caja('grisClaro', [0.95, 1.9, 0.08], [x, 7.05, s * 7.93], { rot: [s * -0.12, 0, 0], ...C });
    for (const x of [-16, -6]) e.caja('oscuro', [1.7, 0.9, 0.08], [x, 8, s * 7.82], { rot: [s * -0.115, 0, 0], ...C });
    for (let x = 6; x < 30; x += 3.4) e.cil('vidrio', 0.2, 0.1, [x, 10.4, s * 7.5], 'z', { seg: 12, ...C });
  }
  g.casco = e.fin();

  // ── Puente: cristales y alerones ──
  const pu = P('puente');
  pu.tronco('vidrio', [17.2, 29.95, -7.12, 7.12, 12.9], [17.2, 28.95, -6.88, 6.88, 14.0], C);
  for (let i = -5; i <= 5; i++) pu.mas('gris', new THREE.BoxGeometry(0.12, 1.5, 0.14), { pos: [29.47, 13.45, i * 1.22], rot: [0, 0, 0.74], ...C });
  for (const s of [1, -1]) for (let x = 19; x < 29; x += 1.9) pu.caja('gris', [0.12, 1.15, 0.1], [x, 13.45, s * 7.02], C);
  g.puente = pu.fin();

  // ── Mástil integrado ──
  const m = P('mastil');
  m.tronco('gris', [4.4, 17, -5.4, 5.4, 11.8], [5.2, 16.6, -4.6, 4.6, 14.8]);
  m.tronco('gris', [5.2, 16.6, -4.6, 4.6, 14.8], [7.6, 14.2, -2.5, 2.5, 24.2]);
  m.caja('oscuro', [1.0, 1.95, 0.08], [10.8, 12.8, 5.24], { rot: [-0.26, 0, 0] });
  m.tronco('grisClaro', [7.5, 14.3, -2.6, 2.6, 24.2], [7.5, 14.3, -2.6, 2.6, 24.5]);
  m.tronco('oscuro', [9.2, 12.8, -1.5, 1.5, 24.5], [9.6, 12.4, -1.1, 1.1, 27.2]);
  m.cil('grisClaro', 0.16, 5.2, [11, 29.6, 0]);
  m.caja('grisClaro', [0.18, 0.18, 4.6], [11, 29.4, 0]);
  m.caja('grisClaro', [0.12, 0.12, 2.6], [11, 31, 0]);
  g.mastil = m.fin();

  // ── Radar de caras fijas: cuatro paneles pegados al mástil ──
  const r = P('radar-aire');
  const panel = (cx, cy, cz, rx, ry, w, h) => {
    const q = new THREE.Euler(rx, ry, 0, 'YXZ'), M = new THREE.Matrix4().makeRotationFromEuler(q).setPosition(cx, cy, cz);
    const pon = (mat, geo) => { geo.applyMatrix4(M); r.mas(mat, geo); };
    const oct = (w, h, d, c) => { const s = new THREE.Shape(); s.moveTo(-w + c, -h); s.lineTo(w - c, -h); s.lineTo(w, -h + c); s.lineTo(w, h - c); s.lineTo(w - c, h); s.lineTo(-w + c, h); s.lineTo(-w, h - c); s.lineTo(-w, -h + c); const x = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); return x; };
    pon('oscuro', oct(w, h, 0.22, 0.45));
    const cara = oct(w * 0.88, h * 0.88, 0.06, 0.4); cara.translate(0, 0, 0.22); pon('grisClaro', cara);
    for (let i = -3; i <= 3; i++) { const l = new THREE.BoxGeometry(w * 1.7, 0.025, 0.02); l.translate(0, i * h * 0.24, 0.29); pon('gris', l); }
  };
  const incX = Math.atan((16.6 - 14.2) / 9.4), incZ = Math.atan((4.6 - 2.5) / 9.4);
  const yp = 20.6, fr = (yp - 14.8) / 9.4;
  panel(16.6 - 2.4 * fr, yp, 0, -incX, Math.PI / 2, 2.0, 2.0);
  panel(5.2 + 2.4 * fr, yp, 0, -incX, -Math.PI / 2, 2.0, 2.0);
  panel(10.9, yp, 4.6 - 2.1 * fr, -incZ, 0, 2.0, 2.0);
  panel(10.9, yp, -(4.6 - 2.1 * fr), -incZ, Math.PI, 2.0, 2.0);
  g['radar-aire'] = r.fin();

  // ── Escucha, identificación, radar de navegación, cámaras ──
  const es = P('escucha');
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; es.caja('negro', [0.5, 0.85, 0.5], [11 + Math.cos(a) * 1.75, 25.6, Math.sin(a) * 1.55], { rot: [0, -a, 0] }); es.bola('grisClaro', 0.2, [11 + Math.cos(a) * 2.0, 25.6, Math.sin(a) * 1.8], { seg: 10, seg2: 8 }); }
  es.cil('grisClaro', 0.55, 0.9, [11, 32.7, 0], 'y', { r2: 0.4 });
  g.escucha = es.fin();

  const id = P('identificacion');
  id.cil('blanco', 1.35, 0.5, [11, 27.45, 0], 'y', { seg: 24 });
  id.cil('blanco', 0.07, 2.2, [11, 32.2, 1.2]); id.cil('blanco', 0.05, 1.8, [11, 30.4, -2.2]);
  g.identificacion = id.fin();

  const rn = P('radar-nav');
  rn.cil('grisClaro', 0.16, 2.0, [20.5, 15.8, 0]); rn.caja('blanco', [0.7, 0.5, 0.7], [20.5, 17, 0]);
  g['radar-nav'] = rn.fin();
  const giro = P('radar-nav'); giro.caja('blanco', [0.28, 0.22, 3.4], [0, 0, 0]); giro.caja('rojo', [0.3, 0.1, 0.5], [0, 0, 1.5]);
  const gg = giro.fin(); gg.position.set(20.5, 17.4, 0); gg.name = 'giro-radar'; g['radar-nav'].add(gg);

  const op = P('optronico');
  op.cil('gris', 0.5, 0.7, [26, 15.1, 0]); op.caja('gris', [0.5, 1.2, 1.9], [26, 15.9, 0]);
  op.bola('grisClaro', 0.72, [26, 16.2, 0]);
  op.cil('vidrio', 0.26, 0.2, [26.68, 16.35, 0.22], 'x'); op.cil('vidrio', 0.18, 0.2, [26.7, 16.3, -0.28], 'x'); op.cil('vidrio', 0.12, 0.2, [26.72, 15.95, 0], 'x');
  g.optronico = op.fin();

  const sat = P('satelite');
  sat.dosBandas(s => { sat.cil('gris', 0.55, 1.1, [6.4, 12.3, s * 6.2]); sat.bola('blanco', 1.25, [6.4, 13.7, s * 6.2], { seg: 24, seg2: 18 }); sat.cil('grisClaro', 1.02, 0.18, [6.4, 12.95, s * 6.2]); });
  g.satelite = sat.fin();

  const ra = P('radios');
  ra.dosBandas(s => {
    ra.cil('blanco', 0.05, 6.4, [18, 18, s * 6.4], 'y', { r2: 0.02, rot: [s * 0.16, 0, 0], seg: 8 });
    ra.cil('blanco', 0.05, 7.4, [-20.5, 16.4, s * 6.4], 'y', { r2: 0.02, rot: [s * 0.2, 0, 0], seg: 8 });
    ra.cil('blanco', 0.05, 7.4, [-38.5, 16.4, s * 6.2], 'y', { r2: 0.02, rot: [s * 0.2, 0, 0], seg: 8 });
    ra.cil('grisClaro', 0.12, 1.3, [11, 30, s * 2.2]);
  });
  g.radios = ra.fin();

  // ── Luces de navegación ──
  const lu = P('luces');
  lu.caja('luzRoja', [0.4, 0.34, 0.22], [23, 14.6, -7.0]); lu.caja('luzVerde', [0.4, 0.34, 0.22], [23, 14.6, 7.0]);
  lu.caja('negro', [0.12, 0.7, 0.4], [22.7, 14.6, -7.05]); lu.caja('negro', [0.12, 0.7, 0.4], [22.7, 14.6, 7.05]);
  lu.bola('luzBlanca', 0.2, [11.4, 28.8, 0], { seg: 10 }); lu.bola('luzBlanca', 0.2, [24.5, 15.3, 0], { seg: 10 }); lu.bola('luzBlanca', 0.22, [-70.6, 5.4, 0], { seg: 10 });
  g.luces = lu.fin();

  // ── Chimenea ──
  const ch = P('chimenea');
  ch.tronco('gris', [-10.4, 0.6, -3.9, 3.9, 9.4], [-9.2, -1.4, -2.7, 2.7, 16.8]);
  ch.tronco('negro', [-9.25, -1.35, -2.75, 2.75, 16.8], [-9.1, -1.6, -2.6, 2.6, 17.6]);
  for (const [x, z, q] of [[-7.4, 0, 0.95], [-4.4, -1.2, 0.5], [-4.4, 1.2, 0.5], [-3, -1.2, 0.5], [-3, 1.2, 0.5]]) ch.cil('oscuro', q, 1.1, [x, 17.7, z], 'y', { seg: 20 });
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) ch.caja('oscuro', [5.6, 0.16, 0.1], [-5, 11 + i * 0.42, s * (3.72 - i * 0.068)], {});
  g.chimenea = ch.fin();

  // ── Hangar ──
  const h = P('hangar');
  h.tronco('gris', [-40, -19, -7.8, 7.8, 6], [-39.6, -19, -7.1, 7.1, 12.7], { corta: true, techo: 'cubierta' });
  h.caja('grisClaro', [0.12, 5.2, 9.6], [-39.95, 8.75, 0], C);
  for (let i = 0; i < 9; i++) h.caja('gris', [0.16, 0.07, 9.6], [-40.02, 6.5 + i * 0.58, 0], C);
  h.caja('vidrio', [1.2, 0.7, 2.2], [-39.6, 13.3, -4.6], {}); h.caja('gris', [1.6, 0.6, 2.6], [-39.4, 12.9, -4.6], {});
  g.hangar = h.fin();

  // ── Cubierta de vuelo ──
  const cv = P('cubierta-vuelo');
  const f = new THREE.Group(); f.userData.pieza = f.name = 'cubierta-vuelo';
  const gPlaca = losa(6.06, -69.6, -40.4, { margen: 0.35, grueso: 0.03 }), placa = new THREE.Mesh(gPlaca, new Pintura({ map: marcasDeVuelo(), roughness: 0.95, marcas: { MARCAS: 1 } }));
  placa.userData = { pieza: 'cubierta-vuelo', corta: true, mat: 'marcas' }; placa.receiveShadow = true;
  cv.dosBandas(s => {
    for (let x = -68; x < -41; x += 3.4) { const b = mediaManga(x + 1.5, 6); cv.caja('oscuro', [3.1, 0.05, 1.3], [x + 1.5, 5.92, s * (b + 0.6)], { rot: [s * -0.16, 0, 0] }); cv.caja('grisClaro', [0.06, 0.06, 1.35], [x, 5.93, s * (b + 0.6)], { rot: [s * -0.16, 0, 0] }); }
  });
  for (const x of [-68, -62, -50, -44]) cv.dosBandas(s => cv.bola('luzVerde', 0.1, [x, 6.14, s * 5.4], { seg: 8 }));
  f.add(placa, ...cv.fin().children); g['cubierta-vuelo'] = f;

  // ── Helicóptero ──
  const he = P('helicoptero'), hx = -55, hy = 6.1;
  he.bola('gris', 1, [hx + 1.6, hy + 2.15, 0], { esc: [3.5, 1.28, 1.2], seg: 26, seg2: 18 });
  he.bola('vidrio', 1, [hx + 3.4, hy + 2.35, 0], { esc: [1.75, 0.9, 1.05], seg: 22, seg2: 14 });
  he.bola('gris', 1, [hx + 0.6, hy + 3.35, 0], { esc: [2.2, 0.62, 0.75] });
  he.cil('gris', 0.62, 6.4, [hx - 4.4, hy + 2.65, 0], 'x', { r2: 0.24, rot: [0, 0, Math.PI / 2 - 0.05] });
  he.tronco('gris', [hx - 8.6, hx - 7.0, -0.12, 0.12, hy + 2.7], [hx - 9.4, hx - 8.4, -0.08, 0.08, hy + 5.0]);
  he.caja('gris', [0.9, 0.1, 2.6], [hx - 7.8, hy + 2.8, 0]);
  he.cil('oscuro', 0.16, 0.9, [hx + 0.7, hy + 4.1, 0]);
  he.dosBandas(s => { he.cil('negro', 0.34, 0.26, [hx + 3.2, hy + 0.32, s * 0.5], 'z'); he.cil('negro', 0.42, 0.3, [hx - 0.4, hy + 0.4, s * 1.5], 'z'); he.tubo('acero', [[hx - 0.4, hy + 0.5, s * 1.4], [hx, hy + 1.4, s * 0.9]], 0.08); he.caja('vidrio', [1.1, 0.7, 0.06], [hx + 0.8, hy + 2.5, s * 1.17]); });
  g.helicoptero = he.fin();
  const rot = P('helicoptero'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; rot.caja('oscuro', [7.4, 0.07, 0.42], [Math.cos(a) * 3.7, 0, Math.sin(a) * 3.7], { rot: [0, -a, -0.02] }); } rot.cil('oscuro', 0.3, 0.3, [0, 0, 0]);
  const rg = rot.fin(); rg.position.set(hx + 0.7, hy + 4.6, 0); rg.name = 'rotor'; g.helicoptero.add(rg);
  const rc = P('helicoptero'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; rc.caja('oscuro', [1.1, 0.16, 0.05], [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], { rot: [0, 0, a] }); }
  const rcg = rc.fin(); rcg.position.set(hx - 8.9, hy + 4.7, 0.2); rcg.name = 'rotor-cola'; g.helicoptero.add(rcg);

  // ── Embarcaciones ──
  const em = P('embarcaciones');
  em.dosBandas(s => {
    const x = -15, y = 10.35, z = s * 5.9;
    em.tronco('oscuro', [x - 3.1, x + 2.6, z - 0.5, z + 0.5, y - 0.6], [x - 3.2, x + 3.2, z - 0.9, z + 0.9, y]);
    for (const q of [1, -1]) em.tubo('naranja', [[x - 3.4, y + 0.1, z + q * 0.95], [x + 1.8, y + 0.1, z + q * 0.95], [x + 3.7, y + 0.35, z]], 0.32, { seg: 12 });
    em.caja('grisClaro', [1.0, 1.0, 0.8], [x - 0.4, y + 0.5, z]); em.caja('oscuro', [0.7, 1.0, 0.9], [x - 3.2, y + 0.5, z]);
    em.caja('oscuro', [0.3, 0.7, 1.4], [x - 2, y - 0.7, z]); em.caja('oscuro', [0.3, 0.7, 1.4], [x + 1.6, y - 0.7, z]);
    em.cil('grisClaro', 0.28, 4.2, [x + 4.3, 11.5, s * 6.2]); em.tubo('grisClaro', [[x + 4.3, 13.4, s * 6.2], [x - 0.4, 14.0, s * 6.4]], 0.2); em.tubo('negro', [[x - 0.4, 13.9, s * 6.4], [x - 0.4, y + 1, s * 6]], 0.035, { seg: 5 });
  });
  g.embarcaciones = em.fin();

  // ── Balsas ──
  const ba = P('balsas');
  ba.dosBandas(s => { for (let i = 0; i < 5; i++) { const x = -5.2 + i * 1.95; ba.cil('blanco', 0.42, 1.45, [x, 10.05, s * 6.9], 'x', { seg: 16 }); ba.cil('rojo', 0.43, 0.08, [x, 10.05, s * 6.9], 'x', { seg: 16 }); ba.caja('grisClaro', [1.1, 0.28, 0.6], [x, 9.55, s * 6.9]); } });
  g.balsas = ba.fin();

  // ── Defensa ──
  const ca = P('canon'), cy = cubiertaAlta(51);
  ca.cil('gris', 2.1, 0.5, [51, cy + 0.25, 0], 'y', { seg: 28 });
  ca.tronco('grisClaro', [48.8, 53.3, -1.75, 1.75, cy + 0.5], [49.4, 51.7, -1.0, 1.0, cy + 3.2]);
  ca.cil('oscuro', 0.2, 1.4, [53, cy + 2.0, 0], 'x', { rot: [0, 0, -Math.PI / 2 + 0.06] }); ca.cil('gris', 0.115, 5.6, [56.0, cy + 2.2, 0], 'x', { rot: [0, 0, -Math.PI / 2 + 0.06] });
  g.canon = ca.fin();

  const la = P('lanzadores');
  la.caja('gris', [10.6, 0.5, 6.4], [38.2, 6.3, 0]);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
    const x = 34.4 + i * 2.55;
    la.caja('oscuro', [2.2, 0.12, 2.6], [x, 6.6, s * 1.6]);
    for (const a of [-0.53, 0.53]) for (const b of [-0.62, 0.62]) la.caja('grisClaro', [0.86, 0.1, 1.05], [x + a, 6.7, s * 1.6 + b]);
  }
  // celdas bajo cubierta
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) for (const a of [-0.55, 0.55]) la.caja(i % 2 ? 'maquina2' : 'grisClaro', [0.95, 7.6, 2.3], [34.4 + i * 2.55 + a, 2.2, s * 1.6]);
  la.caja('oscuro', [10.6, 0.3, 6.2], [38.2, -1.75, 0]);
  g.lanzadores = la.fin();

  const dc = P('defensa-cercana');
  dc.cil('gris', 1.15, 0.6, [-25, 13, 0], 'y', { seg: 24 }); dc.tronco('grisClaro', [-26.1, -23.9, -1.0, 1.0, 13.3], [-25.8, -24.5, -0.7, 0.7, 15.0]);
  dc.bola('blanco', 0.62, [-25.1, 15.5, 0]); dc.cil('oscuro', 0.16, 2.4, [-23, 14.25, 0], 'x', { rot: [0, 0, -Math.PI / 2 + 0.05] });
  g['defensa-cercana'] = dc.fin();

  const se = P('senuelos');
  se.dosBandas(s => { se.caja('gris', [1.9, 0.5, 1.5], [1.6, 9.65, s * 5]); for (let i = 0; i < 4; i++) for (const k of [0, 1]) se.cil('oscuro', 0.13, 1.25, [1.0 + i * 0.4, 10.3, s * (4.75 + k * 0.42)], 'y', { rot: [s * 0.7, 0, 0], seg: 10 }); });
  g.senuelos = se.fin();

  // ── Ancla y molinete ──
  const an = P('ancla');
  an.dosBandas(s => {
    const z = s * (mediaManga(63.6, 4.4) + 0.12);
    an.caja('oscuro', [0.26, 1.9, 0.22], [63.6, 4.4, z]); an.caja('oscuro', [1.7, 0.3, 0.3], [63.6, 3.5, z]); an.tronco('oscuro', [62.6, 63.0, z - 0.12, z + 0.12, 3.5], [62.5, 62.6, z - 0.06, z + 0.06, 4.4]); an.tronco('oscuro', [64.2, 64.6, z - 0.12, z + 0.12, 3.5], [64.6, 64.7, z - 0.06, z + 0.06, 4.4]);
    const y = cubiertaAlta(60) + 0.1; an.cil('gris', 0.55, 0.9, [59.6, y + 0.45, s * 1.0]); an.cil('oscuro', 0.75, 0.25, [59.6, y + 0.25, s * 1.0]);
    for (let i = 0; i < 9; i++) an.caja('oscuro', [0.34, 0.1, 0.2], [60.4 + i * 0.36, y + 0.12 + i * 0.03, s * (1.0 + i * 0.02)], { rot: [i % 2 ? 0.8 : 0, 0, 0] });
  });
  // caja de cadenas
  for (let i = 0; i < 26; i++) an.mas('oscuro', new THREE.TorusGeometry(0.3, 0.09, 6, 10), { pos: [60 + (i % 5) * 0.62, -1.9 + Math.floor(i / 5) * 0.32, -1.6 + (i % 3) * 0.5], rot: [i, i * 1.7, 0] });
  an.tubo('oscuro', [[60.6, 0, -1], [60.2, 7.8, -1]], 0.1);
  g.ancla = an.fin();

  // ── Obra viva: timones, aletas, hélices, ejes, sónar ──
  const ti = P('timones');
  ti.dosBandas(s => { ti.tronco('minio', [-67.6, -64.9, s * 3.8 - 0.14, s * 3.8 + 0.14, -4.9], [-67.9, -64.5, s * 3.8 - 0.24, s * 3.8 + 0.24, -1.6]); ti.cil('acero', 0.2, 2.4, [-65.8, -0.8, s * 3.8]); });
  g.timones = ti.fin();

  const al = P('aletas');
  al.dosBandas(s => {
    const M = new THREE.Matrix4().makeRotationX(s * 0.72).setPosition(1, -3.55, s * 7.2);
    const v = [[-1.6, -0.17, 0], [1.6, -0.17, 0], [1.6, 0.17, 0], [-1.6, 0.17, 0], [-1.3, -0.07, s * 3.5], [0.9, -0.07, s * 3.5], [0.9, 0.07, s * 3.5], [-1.3, 0.07, s * 3.5]];
    const q = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]].map(c => s > 0 ? c : [...c].reverse());
    const ge = caras(v, q); ge.applyMatrix4(M); al.mas('minio', ge); al.caja('acero', [1.3, 0.8, 0.8], [1, -3.4, s * 6.5]);
  });
  g.aletas = al.fin();

  const ej = P('ejes');
  ej.dosBandas(s => {
    ej.tubo('acero', [[-17, -2.05, s * 3.6], [-61.2, -4.1, s * 3.8]], 0.26, { seg: 14 });
    for (const x of [-27, -37, -47]) { const y = -2.05 - 2.05 * (-17 - x) / 44.2; ej.caja('maquina', [1, 1.1, 1.1], [x, y - 0.1, s * 3.7]); }
    ej.caja('minio', [0.5, 2.1, 0.22], [-58.2, -3.0, s * 3.4], { rot: [s * 0.35, 0, 0] }); ej.caja('minio', [0.5, 2.1, 0.22], [-58.2, -3.0, s * 4.2], { rot: [s * -0.35, 0, 0] });
  });
  g.ejes = ej.fin();

  g.helices = new THREE.Group(); g.helices.name = g.helices.userData.pieza = 'helices';
  for (const s of [1, -1]) {
    const h2 = P('helices'); h2.cil('bronce', 0.52, 1.1, [0, 0, 0], 'x', { r2: 0.42 }); h2.bola('bronce', 0.44, [-0.6, 0, 0], { esc: [1.5, 1, 1] });
    for (let i = 0; i < 5; i++) { const pala = geoPala(s), M = new THREE.Matrix4().makeRotationX(i * Math.PI * 2 / 5); pala.applyMatrix4(M); h2.mas('bronce', pala); }
    const q = h2.fin(); q.position.set(-61.9, -4.13, s * 3.8); q.scale.setScalar(0.86); q.name = 'helice' + (s > 0 ? 'E' : 'B'); g.helices.add(q);
  }

  const so = P('sonar-casco');
  so.bola('oscuro', 1, [57.6, -5.7, 0], { esc: [5.4, 1.55, 1.75], seg: 30, seg2: 20 });
  so.cil('grisClaro', 1.05, 1.2, [58.2, -5.75, 0], 'y', { seg: 24 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; so.caja('amarillo', [0.1, 1.1, 0.16], [58.2 + Math.cos(a) * 1.08, -5.75, Math.sin(a) * 1.08], { rot: [0, -a, 0] }); }
  g['sonar-casco'] = so.fin();

  return g;
}

function geoPala(s) {
  const n = 7, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = 0.4 + 1.75 * t, w = 0.62 * Math.sin(Math.PI * (0.16 + 0.8 * t)) + 0.1, a = (1.05 - 0.62 * t) * s, sk = 0.35 * t * t * s;
    for (const q of [-1, 0, 1]) { const c = q * w; pos.push(Math.sin(a) * c * 0.75 + (q === 0 ? 0.05 : 0), r * Math.cos(sk + c * Math.cos(a) / r), r * Math.sin(sk + c * Math.cos(a) / r)); }
  }
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const a = i * 3 + k, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1, a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const q = g.toNonIndexed(); q.computeVertexNormals(); return q;
}

const FONDO = '#5b6163'; // antideslizante de la cubierta de vuelo
function marcasDeVuelo() {
  const W = 2048, H = 1280, c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d');
  // u: popa → proa (x de -69,6 a -40,4); v: babor → estribor (18 m)
  const X = x => (x + 69.6) / 29.2 * W, Z = z => H / 2 + z / 18 * H, m = W / 29.2, mz = H / 18;
  k.fillStyle = FONDO; k.fillRect(0, 0, W, H);
  k.strokeStyle = '#eef0ea'; k.lineWidth = 14;
  k.beginPath(); k.ellipse(X(-54.3), Z(0), 5.6 * m, 5.6 * mz, 0, 0, 7); k.stroke();
  k.beginPath(); k.moveTo(X(-68.5), Z(0)); k.lineTo(X(-41), Z(0)); k.stroke();
  k.strokeRect(X(-68.6), Z(-6.6), 27.4 * m, 13.2 * mz);
  k.lineWidth = 24; k.beginPath(); k.moveTo(X(-47), Z(-6.4)); k.lineTo(X(-47), Z(6.4)); k.stroke();
  k.setLineDash([52, 40]); k.lineWidth = 12; k.strokeStyle = '#e9b21c'; k.beginPath(); k.moveTo(X(-43.4), Z(-6.6)); k.lineTo(X(-43.4), Z(6.6)); k.stroke(); k.setLineDash([]);
  k.fillStyle = '#e9b21c'; k.beginPath(); k.ellipse(X(-54.3), Z(0), 0.85 * m, 0.85 * mz, 0, 0, 7); k.fill();
  k.save(); k.translate(X(-65.8), Z(0)); k.rotate(-Math.PI / 2); k.font = '800 184px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = FONDO; k.fillRect(-120, -88, 240, 176); k.fillStyle = '#eef0ea'; k.fillText('AR', 0, 8); k.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
