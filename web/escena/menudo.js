// El detalle a escala humana: puertas, barandillas, escalas, bitas, focos y algo de gente.
// Es lo que dice al ojo que el buque mide 142 metros. Lo que se repite se dibuja una vez y se siembra.
import * as THREE from 'three';
import { FINO, marcoEn, piel } from './constructor.js';
import { mediaManga, cubiertaAlta, enCostado, IMBORNALES } from './casco.js';
import { engordar } from './materiales.js';
import { pared } from './superestructura.js';

const C = { corta: true }, S = { silueta: null }, BANDAS = [['estribor', 1], ['babor', -1]];
const M4 = (pos, rot = [0, 0, 0], esc = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...(esc.length ? esc : [esc, esc, esc])));

// Chapa de esquinas redondas, con un hueco si hace falta y los cantos matados.
function redonda(w, h, r, n = 3) { const p = []; for (const [sx, sy, g] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (g + i / n) * Math.PI / 2; p.push(new THREE.Vector2(sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r)); } return p; }
function chapa(w, h, r, d, b = 0, hueco = null) { const s = new THREE.Shape(redonda(w, h, r)); if (hueco) s.holes.push(new THREE.Path(redonda(...hueco))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, bevelOffset: -b, curveSegments: 1 }); }

// ── Moldes. Ejes: X a lo largo de la pared, Y hacia arriba y Z hacia fuera ──
function volante(p, r, [x, y, z], mat, o = {}) {
  p.mas(mat, new THREE.TorusGeometry(r, r * 0.1, 5, 16), { pos: [x, y, z], ...S, ...o }); for (let i = 0; i < 3; i++) p.caja(mat, [r * 1.9, r * 0.13, r * 0.1], [x, y, z], { rot: [0, 0, i * Math.PI / 3], ...S, ...o }); p.cil(mat, r * 0.2, z * 0.9, [x, y, z * 0.55], 'z', { seg: 8, ...S, ...o });
}
function puerta(p, { ventana = false } = {}) {
  p.mas('gris', chapa(1.06, 2.04, 0.22, 0.055, 0.015, [0.86, 1.84, 0.15]), S); p.mas('negro', chapa(0.88, 1.86, 0.16, 0.02), S);
  p.mas('grisClaro', chapa(0.81, 1.79, 0.13, 0.05, 0.015), S);
  for (const x of [-0.27, 0.27]) p.caja('grisClaro', [0.045, 1.5, 0.035], [x, 0, 0.065], S); for (const y of [-0.66, ventana ? -0.1 : 0.05, 0.66]) p.caja('grisClaro', [0.5, 0.035, 0.025], [0, y, 0.06], S);
  for (const y of [-0.6, 0.6]) { p.cil('gris', 0.03, 0.17, [-0.47, y, 0.07], 'y', { seg: 8, ...S }); p.caja('gris', [0.2, 0.06, 0.03], [-0.36, y, 0.075], S); }
  for (const [x, y] of [[0.4, -0.62], [0.4, 0], [0.4, 0.62], [0, -0.86], [0, 0.86]]) p.caja('oscuro', x ? [0.13, 0.04, 0.05] : [0.04, 0.13, 0.05], [x, y, 0.075], S);
  volante(p, 0.15, [0, ventana ? -0.36 : -0.12, 0.14], 'oscuro');
  if (ventana) { p.mas('gris', chapa(0.42, 0.46, 0.1, 0.03, 0.01, [0.32, 0.36, 0.07]), { pos: [0, 0.4, 0.055], ...S }); p.mas('vidrio', chapa(0.33, 0.37, 0.07, 0.01), { pos: [0, 0.4, 0.058], ...S }); }
  p.caja('gris', [1.16, 0.035, 0.13], [0, 1.1, 0.065], { rot: [0.25, 0, 0], ...S }); p.caja('oscuro', [0.95, 0.04, 0.2], [0, -1.09, 0.1], S);  // vierteaguas y peldaño
  p.caja('gris', [0.24, 0.32, 0.1], [0.72, 0.15, 0.05], S); p.caja('amarillo', [0.2, 0.12, 0.012], [0.72, 0.52, 0.008], S);
}
// Porta de embarque: chapa enrasada con el costado, sin nada que sobresalga. Es lo que hay donde no se puede andar.
function porta(p) { p.mas('gris', chapa(1.16, 2.06, 0.16, 0.03, 0.01, [1.06, 1.96, 0.13]), S); p.mas('gris', chapa(1.02, 1.92, 0.12, 0.022, 0.006), { ...S, ao: 0.92 }); p.mas('negro', chapa(1.06, 1.96, 0.13, 0.004), S); for (const y of [-0.6, 0.6]) p.cil('gris', 0.028, 0.16, [-0.55, y, 0.035], 'y', { seg: 6, ...S }); p.caja('oscuro', [0.16, 0.09, 0.012], [0.32, 0, 0.026], S); p.caja('gris', [1.2, 0.03, 0.07], [0, 1.08, 0.035], S); }
// Peldaño hundido en la pared: se sube por él sin que sobresalga una escala
function estribo(p) { p.mas('oscuro', chapa(0.33, 0.12, 0.05, 0.008), { ...S, ao: 0.5 }); p.cil('gris', 0.018, 0.34, [0, -0.015, 0.03], 'x', { seg: 5, ...S }); }
function imbornal(p) { p.mas('gris', chapa(0.36, 0.17, 0.08, 0.02, 0.006, [0.27, 0.09, 0.04]), S); p.mas('negro', chapa(0.29, 0.11, 0.05, 0.008), S); }
const VANO = 1.5; // metros entre candeleros
function candelero(p) { p.cil('gris', 0.026, 1.06, [0, 0.53, 0], 'y', { seg: 6, abierto: true, ...S }); p.caja('gris', [0.13, 0.02, 0.13], [0, 0.01, 0], S); }
function tramo(p) {
  candelero(p);
  for (const [y, r, n] of [[1.05, 0.021, 5], [0.7, 0.012, 3], [0.36, 0.012, 3]]) p.cil('gris', r, VANO, [VANO / 2, y, 0], 'x', { seg: n, abierto: true, ...S });
}
function bita(p) { p.caja('oscuro', [1.05, 0.05, 0.4], [0, 0.025, 0], S); for (const x of [-0.29, 0.29]) p.torno('oscuro', [[0.15, 0.05], [0.12, 0.1], [0.12, 0.42], [0.17, 0.46], [0.17, 0.52], [0.1, 0.55], [0, 0.55]], [x, 0, 0], 'y', { seg: 12, ...S }); }
function guia(p) {
  p.caja('gris', [1.0, 0.07, 0.28], [0, 0.035, 0], S); for (const x of [-0.2, 0.2]) p.torno('acero', [[0.1, 0.07], [0.075, 0.12], [0.075, 0.26], [0.1, 0.31], [0, 0.32]], [x, 0, 0], 'y', { seg: 10, ...S });
  for (const s of [1, -1]) p.poliedro('gris', [[s * 0.34, 0.05, -0.1], [s * 0.5, 0.05, -0.1], [s * 0.5, 0.05, 0.1], [s * 0.34, 0.05, 0.1], [s * 0.2, 0.44, -0.06], [s * 0.36, 0.42, -0.06], [s * 0.36, 0.42, 0.06], [s * 0.2, 0.44, 0.06]], [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4]], { bisel: 0, ...S });
}
function escotilla(p) { // el molde está de pie: se siembra tumbado, con Z hacia arriba
  p.mas('gris', chapa(1.02, 1.02, 0.18, 0.26), S); p.mas('grisClaro', chapa(1.12, 1.12, 0.22, 0.07, 0.02), { pos: [0, 0, 0.27], ...S });
  for (const x of [-0.3, 0.3]) { p.caja('grisClaro', [0.05, 0.9, 0.03], [x, 0, 0.36], S); p.cil('gris', 0.035, 0.22, [x, -0.59, 0.33], 'x', { seg: 8, ...S }); }
  volante(p, 0.17, [0, 0.05, 0.46], 'oscuro'); for (const [x, y] of [[-0.5, 0.2], [0.5, 0.2], [0, 0.52]]) p.caja('oscuro', [0.09, 0.09, 0.1], [x, y, 0.32], S);
}
function seta(p) { p.torno('gris', [[0.24, 0], [0.24, 0.05], [0.16, 0.08], [0.16, 0.52]], [0, 0, 0], 'y', { seg: 14, ...S }); p.torno('gris', [[0.3, 0.5], [0.34, 0.54], [0.33, 0.66], [0.2, 0.75], [0, 0.77]], [0, 0, 0], 'y', { seg: 14, ...S }); p.torno('negro', [[0.3, 0.51], [0, 0.51]], [0, 0, 0], 'y', { seg: 14, ...S }); } // cerrada por abajo, o la sombra saldría hueca
function rejilla(p) { p.mas('gris', chapa(0.86, 0.62, 0.05, 0.09, 0.012, [0.72, 0.48, 0.02]), S); p.caja('lamasFinas', [0.72, 0.48, 0.02], [0, 0, 0.025], { ao: 0.85, bisel: 0, ...S }); }
// Cuadro eléctrico: los cables suben y entran en la pared por su pasamuros
function cajetin(p) { p.mas('gris', chapa(0.42, 0.56, 0.04, 0.17, 0.015), S); p.caja('grisClaro', [0.34, 0.47, 0.015], [0, 0, 0.18], S); p.caja('oscuro', [0.05, 0.1, 0.03], [0.13, 0, 0.19], S); for (const x of [-0.1, 0.08]) p.cil('gris', 0.022, 0.86, [x, 0.7, 0.07], 'y', { seg: 6, ...S }); p.caja('gris', [0.34, 0.16, 0.13], [-0.01, 1.18, 0.06], S); p.caja('blanco', [0.16, 0.05, 0.01], [0, 0.17, 0.19], S); }
function manguera(p) {
  // La manguera va adujada en su percha, a la vista; en rojo solo la toma de agua y su volante
  p.caja('gris', [0.66, 0.05, 0.2], [0, 0.34, 0.1], S); p.caja('gris', [0.66, 0.7, 0.02], [0, 0, 0.01], S); for (let i = 0; i < 6; i++) { const x = -0.26 + i * 0.104; p.caja('cabo', [0.075, 0.66 - (i % 2) * 0.05, 0.05], [x, -0.0 + (i % 2) * 0.02, 0.09], { bisel: 0.02, ...S }); p.caja('cabo', [0.075, 0.6 - (i % 3) * 0.05, 0.05], [x, 0.02, 0.15], { bisel: 0.02, ...S }); }
  p.cil('incendios', 0.045, 0.9, [0.52, -0.05, 0.1], 'y', { seg: 8, ...S }); p.cil('incendios', 0.055, 0.2, [0.52, 0.05, 0.19], 'z', { seg: 8, ...S }); p.cil('bronce', 0.055, 0.1, [0.52, 0.05, 0.33], 'z', { seg: 10, ...S }); p.mas('incendios', new THREE.TorusGeometry(0.1, 0.016, 4, 12), { pos: [0.52, 0.44, 0.1], rot: [Math.PI / 2, 0, 0], ...S });
  p.torno('bronce', [[0.03, -0.18], [0.03, 0], [0.045, 0.06], [0.03, 0.2]], [-0.42, 0, 0.1], 'y', { seg: 8, ...S }); p.caja('incendios', [0.2, 0.14, 0.012], [0, 0.5, 0.01], S);
}
function salvavidas(p) {
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; p.mas('naranja', new THREE.TorusGeometry(0.3, 0.062, 7, 4, 1.12), { rot: [0, 0, a + 0.225], pos: [0, 0, 0.09], esc: [1, 1, 0.8], ...S }); p.mas('blanco', new THREE.TorusGeometry(0.3, 0.066, 7, 2, 0.451), { rot: [0, 0, a - 0.2255], pos: [0, 0, 0.09], esc: [1, 1, 0.8], ...S }); }
  for (const x of [-0.17, 0.17]) p.caja('gris', [0.04, 0.74, 0.02], [x, 0.09, 0.012], S); for (const y of [0.3, -0.12]) p.caja('gris', [y > 0 ? 0.5 : 0.66, 0.045, 0.03], [y > 0 ? 0 : 0.16, y, 0.02], S);
  p.cil('amarillo', 0.045, 0.24, [0.44, -0.12, 0.07], 'y', { seg: 8, ...S });
}
function foco(p) { // apunta hacia fuera y un poco hacia abajo
  p.caja('gris', [0.34, 0.03, 0.12], [0, 0.17, 0.06], S); for (const x of [-0.17, 0.17]) p.caja('gris', [0.02, 0.24, 0.07], [x, 0.06, 0.14], S);
  p.mas('gris', chapa(0.31, 0.25, 0.04, 0.15, 0.02), { pos: [0, 0, 0.08], rot: [0.75, 0, 0], ...S }); p.mas('luzBlanca', chapa(0.26, 0.2, 0.03, 0.012), { pos: [0, -0.115, 0.187], rot: [0.75, 0, 0], ...S });
}
function farol(p) { p.caja('gris', [0.12, 0.16, 0.05], [0, 0, 0.025], S); p.cil('gris', 0.07, 0.05, [0, 0.09, 0.12], 'y', { seg: 8, ...S }); p.cil('luzBlanca', 0.05, 0.13, [0, 0, 0.12], 'y', { seg: 8, ...S }); }
function limpia(p) { p.caja('oscuro', [0.12, 0.1, 0.1], [0, 0, 0.05], S); p.caja('negro', [0.022, 0.78, 0.022], [0, -0.38, 0.09], S); p.caja('negro', [0.025, 0.62, 0.05], [0.035, -0.62, 0.06], S); }
function trinca(p) { p.torno('grisClaro', [[0.14, 0], [0.13, 0.012], [0.1, 0.012], [0.095, 0.002]], [0, 0, 0], 'y', { seg: 12, ...S }); p.cil('negro', 0.1, 0.004, [0, 0.002, 0], 'y', { seg: 10, ...S }); p.caja('acero', [0.19, 0.014, 0.024], [0, 0.008, 0], S); p.caja('acero', [0.024, 0.014, 0.19], [0, 0.008, 0], S); }

// Un marinero de pie. Mide 1,76 m y mira hacia +Z. codos y manos: a dónde llegan. cabeza: cuánto la gira.
function marinero(p, marco, { ropa = 'uniforme', chaleco = null, gorra = 'uniforme', codos = [[0.29, 1.14, -0.02], [-0.29, 1.14, -0.02]], manos = [[0.27, 0.87, 0.1], [-0.27, 0.87, 0.1]], paso = 0, cabeza = 0.2, gafas = false, extra = null, o = {} }) {
  const O = { marco, ...S, ...o }, T = (mat, a, b, r, r2, q = O) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), 9); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); p.mas(mat, g, { ...q, pos: A.add(B).multiplyScalar(0.5).toArray() }); };
  const bola = (mat, r, pos, esc = [1, 1, 1], q = O) => p.mas(mat, new THREE.SphereGeometry(r, 12, 9), { ...q, pos, esc });
  // Sección del cuerpo: un óvalo algo cuadrado, más ancho que hondo
  const aro = (y, a, b, z = 0) => Array.from({ length: 14 }, (_, i) => { const t = i / 14 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = v => Math.sign(v) * Math.abs(v) ** 0.82; return [e(c) * a, y, z + e(s) * b]; });
  for (const s of [1, -1]) {
    const z = s * paso, dobla = 0.02 + Math.abs(paso) * 0.25; T(ropa, [s * 0.088, 0.9, 0], [s * 0.1, 0.5, z * 0.6 + dobla], 0.094, 0.07); bola(ropa, 0.071, [s * 0.1, 0.5, z * 0.6 + dobla]); T(ropa, [s * 0.1, 0.5, z * 0.6 + dobla], [s * 0.102, 0.13, z], 0.07, 0.066);
    p.cil('negro', 0.056, 0.12, [s * 0.102, 0.11, z], 'y', { ...O, seg: 9 }); p.caja('negro', [0.096, 0.085, 0.26], [s * 0.104, 0.043, z + 0.052], { ...O, bisel: 0.03 });
  }
  p.mas(ropa, piel([aro(0.83, 0.15, 0.1), aro(0.93, 0.17, 0.118), aro(1.04, 0.156, 0.108), aro(1.2, 0.174, 0.12, 0.005), aro(1.33, 0.176, 0.118), aro(1.43, 0.132, 0.096), aro(1.495, 0.074, 0.064)]), O); p.mas('negro', piel([aro(0.965, 0.176, 0.123), aro(1.005, 0.171, 0.12)]), O);
  if (chaleco) { // el chaleco es un cuerpo aparte, abierto por el cuello y con dos cintas reflectantes
    p.mas(chaleco, piel([aro(1.02, 0.172, 0.13), aro(1.05, 0.186, 0.148, 0.004), aro(1.2, 0.194, 0.16, 0.008), aro(1.33, 0.184, 0.152, 0.008), aro(1.42, 0.14, 0.124, 0.004), aro(1.465, 0.105, 0.09)]), O);
    for (const [y, a, b] of [[1.115, 0.193, 0.156], [1.275, 0.196, 0.16]]) p.mas('blanco', piel([aro(y - 0.02, a, b, 0.007), aro(y + 0.02, a, b, 0.007)], { tapas: false }), { ...O, ao: 0.9 });
    p.caja('negro', [0.012, 0.36, 0.01], [0, 1.22, 0.168], { ...O, bisel: 0 });
  }
  for (const i of [0, 1]) { const s = i ? -1 : 1; bola(ropa, 0.068, [s * 0.202, 1.37, 0], [1, 1, 0.95]); T(ropa, [s * 0.208, 1.37, 0], codos[i], 0.06, 0.047); bola(ropa, 0.047, codos[i]); T(ropa, codos[i], manos[i], 0.047, 0.034); const m = new THREE.Vector3(...manos[i]), d = m.clone().sub(new THREE.Vector3(...codos[i])).normalize(); bola('piel', 0.042, m.addScaledVector(d, 0.045).toArray(), [0.85, 1.05, 0.85]); }
  // La cabeza gira sola: una fila de gente mirando de frente parece un juego de bolos
  const Q = { ...O, marco: marco.clone().multiply(new THREE.Matrix4().makeRotationY(cabeza)) };
  T('piel', [0, 1.45, -0.005], [0, 1.58, 0.012], 0.054, 0.05); bola('piel', 0.1, [0, 1.668, 0.01], [0.79, 1.02, 0.96], Q); bola('piel', 0.066, [0, 1.6, 0.035], [0.86, 0.85, 0.9], Q); p.caja('piel', [0.022, 0.042, 0.03], [0, 1.642, 0.108], { ...Q, bisel: 0 }); for (const s of [1, -1]) bola('piel', 0.022, [s * 0.08, 1.645, 0.005], [0.5, 1, 0.8], Q);
  if (gorra) { p.torno(gorra, [[0.1, 0], [0.105, 0.05], [0.087, 0.1], [0, 0.118]], [0, 1.68, 0.004], 'y', { ...Q, seg: 14 }); p.caja(gorra, [0.13, 0.014, 0.1], [0, 1.695, 0.125], { ...Q, rot: [0.15, 0, 0] }); } else p.torno('negro', [[0.092, 0], [0.098, 0.04], [0.08, 0.085], [0, 0.102]], [0, 1.675, -0.008], 'y', { ...Q, seg: 12 });
  if (gafas) { p.caja('negro', [0.15, 0.05, 0.05], [0, 1.675, 0.085], { ...Q, bisel: 0.02 }); for (const s of [1, -1]) p.cil('oscuro', 0.045, 0.042, [s * 0.088, 1.642, 0.005], 'x', { ...Q, seg: 12 }); } else p.caja('oscuro', [0.1, 0.012, 0.02], [0, 1.678, 0.094], { ...Q, bisel: 0 });
  extra?.(T, O);
}

// Escala de gato: larguero, peldaños y, si es alta, aros de seguridad. «sitio(y)» da el marco de la pared a esa altura.
function escala(p, sitio, y0, y1, { aros = y1 - y0 > 4, o = {} } = {}) {
  const V = (y, x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(sitio(y)).toArray(), O = { ...S, ...o };
  for (const x of [-0.21, 0.21]) { p.tubo('gris', [V(y0, x, 0.18), V(y1 + 0.9, x, 0.18)], 0.022, { seg: 5, ...O }); for (let y = y0 + 0.4; y < y1; y += 1.8) p.tubo('gris', [V(y, x, 0), V(y, x, 0.18)], 0.018, { seg: 4, ...O }); }
  for (let y = y0 + 0.25; y < y1 + 0.1; y += 0.3) p.tubo('gris', [V(y, -0.21, 0.18), V(y, 0.21, 0.18)], 0.014, { seg: 4, ...O });
  if (aros) { const N = 8, arco = i => { const a = Math.PI * (i / N); return [Math.cos(a) * 0.36, 0.18 + Math.sin(a) * 0.62]; }; for (let y = y0 + 2.3; y <= y1 + 0.9; y += 0.95) for (let i = 0; i < N; i++) p.tubo('gris', [V(y, ...arco(i)), V(y, ...arco(i + 1))], 0.013, { seg: 4, ...O }); for (const i of [1.5, 4, 6.5]) p.tubo('gris', [V(y0 + 2.3, ...arco(i)), V(y1 + 0.9, ...arco(i))], 0.013, { seg: 4, ...O }); }
}

export function crearMenudo(P) {
  const fino = FINO.nivel > 0, g = {}, molde = (fn, o) => { const p = P('molde'); fn(p, o); return p; };
  const m = { puerta: molde(puerta), tramo: molde(tramo), rejilla: molde(rejilla), cajetin: molde(cajetin), manguera: molde(manguera), salvavidas: molde(salvavidas), escotilla: molde(escotilla), seta: molde(seta), farol: molde(farol), foco: molde(foco), porta: molde(porta) };
  const casco = P('casco'), hangar = P('hangar'), puente = P('puente'), mastil = P('mastil'), vuelo = P('cubierta-vuelo'), chimenea = P('chimenea'), drizas = P('mastil');
  const luces = [], faros = []; // para la noche: manchas de claridad { marco, radio } y luces que alumbran lo cercano { pos, alcance, color, fuerza }

  const poste = molde(candelero);
  // ── Barandillas: se tienden entre puntos y se ajusta el vano para que quede justo ──
  const barandas = (p, lineas, o = C) => {
    p.copiar(poste, lineas.map(l => M4(l.at(-1))), o);
    const sitios = []; for (const l of lineas) for (let i = 1; i < l.length; i++) {
      const A = new THREE.Vector3(...l[i - 1]), B = new THREE.Vector3(...l[i]), d = B.clone().sub(A), n = Math.max(1, Math.round(d.length() / VANO)), v = d.length() / n; d.normalize();
      const arriba = new THREE.Vector3(0, 1, 0), z = d.clone().cross(arriba).normalize(); for (let k = 0; k < n; k++) sitios.push(new THREE.Matrix4().makeBasis(d.clone().multiplyScalar(v / VANO), arriba, z).setPosition(A.clone().addScaledVector(d, k * v)));
    }
    p.sembrar(m.tramo, sitios, o);
  };
  const borde = (s, x0, x1) => { const p = [], n = Math.round((x1 - x0) / VANO); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = cubiertaAlta(x); p.push([x, y + 0.06, s * (mediaManga(x, y) - 0.13)]); } return p; };
  const aCubierta = [], techoCasco = [];
  for (const s of [1, -1]) {
    aCubierta.push(borde(s, 33.4, 35.4), borde(s, 36.9, 46.9), borde(s, 48.4, 56.0), borde(s, 57.5, 60.2));
    // La barandilla se interrumpe junto al radomo, que vuela por encima de ella
    techoCasco.push([[16.8, 11.84, s * 7.12], [7.75, 11.84, s * 7.12]], [[5.05, 11.84, s * 7.12], [3.2, 11.84, s * 7.12], [3.2, 11.84, s * 4.6]], [[-6.6, 9.44, s * 7.42], [-9.9, 9.44, s * 7.42]]);
  }
  barandas(casco, [...aCubierta, ...techoCasco]);
  barandas(hangar, [[[-39.35, 12.74, -2.7], [-39.35, 12.74, 6.92], [-19.2, 12.74, 6.92], [-19.2, 12.74, -3.6]], [[-19.2, 12.74, -4.9], [-19.2, 12.74, -6.92], [-37.8, 12.74, -6.92]]]);
  barandas(puente, [[[17.2, 14.84, 5.7], [17.2, 14.84, -6.66], [28.45, 14.84, -6.66], [28.45, 14.84, 6.66], [17.2, 14.84, 6.66]]]);
  const cuadro = (x0, x1, z, y) => [[x0, y, -z], [x1, y, -z], [x1, y, z], [x0, y, z], [x0, y, -z]]; barandas(mastil, [cuadro(5.0, 16.8, 4.9, 17.35), cuadro(6.8, 15.0, 3.2, 24.35)], {});

  // ── Puertas estancas, con su farol encima ──
  // Solo donde hay cubierta para llegar andando. En los costados, que caen a pico sobre el agua, van portas enrasadas.
  const puertas = { casco: [], hangar: [], mastil: [] }, faroles = [];
  const abrir = (de, M) => { puertas[de].push(M); const f = M.clone().multiply(M4([0, 1.32, 0])); if (de !== 'mastil') faroles.push(f); faros.push({ pos: new THREE.Vector3(0, 1.15, 0.5).applyMatrix4(M), alcance: 7.5, color: '#ffc27a', fuerza: 2 }); luces.push({ marco: M.clone().multiply(M4([0, 1.2, 0.16])), radio: 2.1 }, { marco: M.clone().multiply(M4([0, -1.02, 0.95], [-Math.PI / 2, 0, 0])), radio: 2 }); };
  for (const [l, s] of BANDAS) { abrir('casco', pared('bloque', 'proa')(s * 5.2, 7.18)); abrir('mastil', pared('pie', l)(12.8, 13.0)); }
  casco.sembrar(m.porta, BANDAS.flatMap(([l]) => [pared('bloque', l)(14.4, 7.3), pared('caseta', l)(-11.5, 7.3), pared('hangar', l)(-37.2, 7.3)]), C);
  abrir('casco', pared('bloque', 'popa')(-5.9, 10.6)); abrir('hangar', pared('hangar', 'popa')(6.72, 7.2)); abrir('hangar', pared('hangar', 'proa')(1.6, 10.6)); abrir('mastil', pared('torre', 'popa')(-2.6, 18.5));
  casco.sembrar(m.puerta, puertas.casco, C); hangar.sembrar(m.puerta, puertas.hangar, C); mastil.sembrar(m.puerta, puertas.mastil);
  for (const [l] of BANDAS) puente.caja('gris', [1.95, 1.2, 0.1], [0, 0, 0], { ...C, ...S, marco: pared('cristal', l)(21.75, 13.44, 0.0), relieve: 0 }); // paño ciego: la puerta no va sobre los cristales
  const acristalada = molde(puerta, { ventana: true }); puente.copiar(acristalada, BANDAS.map(([l]) => pared('cristal', l)(21.55, 12.98, 0.05).multiply(M4([0, 0, 0], [0, 0, 0], [0.94, 0.96, 1]))), C);

  // ── Escalas de gato ──
  const recta = (b, l, a) => y => pared(b, l)(a, y), O = { o: C };
  casco.sembrar(molde(estribo), BANDAS.flatMap(([l]) => [['bloque', 16.9, 11.5], ['hangar', -20.4, 12.3]].flatMap(([b, x, hasta]) => { const s = []; for (let y = 6.35; y < hasta; y += 0.32) s.push(pared(b, l)(x, y)); return s; })), C);
  // En la cubierta de vuelo no se ponen: quedarían justo debajo de las redes
  casco.sembrar(molde(imbornal), [1, -1].flatMap(s => IMBORNALES.filter(x => x > -42.8).map(x => marcoEn(enCostado(s), s, x, cubiertaAlta(x) - 0.26, 0.002))), C);
  escala(casco, recta('bloque', 'popa', 5.2), 9.45, 11.8, O); escala(hangar, recta('hangar', 'proa', -4.25), 9.45, 12.7, O); escala(hangar, recta('hangar', 'popa', -7.02), 6.1, 12.7, O);
  escala(puente, recta('puente', 'popa', 6.2), 11.85, 14.8, { ...O, aros: false }); escala(mastil, recta('pie', 'popa', 2.9), 11.9, 14.8, { aros: false }); escala(mastil, y => pared('torre', 'popa')(2.75 - (y - 15) * 0.075, y), 14.8, 24.3); escala(chimenea, y => pared('chimenea', 'popa')(2.75 - (y - 9.5) * 0.09, y), 9.5, 16.6);

  // ── Maniobra de amarre: bitas y guías por parejas ──
  const enBorde = (s, x, dentro) => { const y = cubiertaAlta(x), d = 0.5, z = q => mediaManga(q, cubiertaAlta(q)) - dentro; return new THREE.Matrix4().makeRotationY(Math.atan2(s * (z(x + d) - z(x - d)), -2 * d) + Math.PI * (s > 0 ? 1 : 1)).setPosition(x, y + (dentro > 0.4 ? 0.03 : 0.06), s * z(x)); };
  const amarres = [36.15, 47.65, 56.75]; casco.sembrar(molde(bita), [1, -1].flatMap(s => amarres.map(x => enBorde(s, x, 1.15))), C); casco.sembrar(molde(guia), [1, -1].flatMap(s => amarres.map(x => enBorde(s, x, 0.14))), C);

  // ── Escotillas y setas de ventilación ──
  const tapa = (x, y, z, giro = 0) => M4([x, y, z], [-Math.PI / 2, 0, giro]), cub = x => cubiertaAlta(x) + 0.03;
  casco.sembrar(m.escotilla, [tapa(54.9, cub(54.9), -2.4), tapa(47.9, cub(47.9), 3.4, Math.PI / 2), tapa(35.4, cub(35.4), 4.9), tapa(41.2, cub(41.2), -5.0), tapa(10.6, 11.82, 6.35), tapa(-8.2, 9.42, -5.9), tapa(-17.6, 9.42, 2.6)], C);
  hangar.copiar(m.escotilla, [tapa(-30.6, 12.72, -4.2), tapa(-33.4, 12.72, 4.6)], C); puente.copiar(m.escotilla, [tapa(22.6, 14.82, -4.4)], C);
  casco.sembrar(m.seta, [[44.6, cub(44.6), 5.7], [33.9, cub(33.9), -5.6], [56.3, cub(56.3), 2.5], [4.0, 11.82, 3.6], [14.9, 11.82, -6.5], [14.9, 11.82, 6.5], [-7.7, 9.42, 6.7], [-18.3, 9.42, 3.9], [-18.3, 9.42, -4.2]].map(pos => M4(pos, [0, 0, 0], [1.1, 1.1, 1.1])), C);
  hangar.copiar(m.seta, [[-28.2, 12.72, 5.9], [-29.3, 12.72, 5.9], [-35.8, 12.72, 1.4], [-20.6, 12.72, 0]].map(pos => M4(pos, [0, 0, 0], [1.2, 1.2, 1.2])), C); puente.copiar(m.seta, [[18.4, 14.82, 3.6], [18.4, 14.82, -3.2]].map(pos => M4(pos)), C);

  if (fino) {
    // ── Lo que cuelga de las paredes ──
    const w = pared, B = 'bloque', K = 'caseta', G = 'hangar', dos = fn => BANDAS.flatMap(([l]) => fn(l));
    casco.sembrar(m.rejilla, [...[-3.1, -1.5, 1.5, 3.1].map(z => w(B, 'proa')(z, 10.75)), ...dos(l => [w(B, l)(7.2, 7.0), w(B, l)(12.4, 8.1), w(B, l)(20.6, 7.0), w(B, l)(25.2, 7.2), w(K, l)(-3.2, 6.9), w(K, l)(-1.9, 6.9), w(K, l)(-14.2, 6.9)]), w(B, 'popa')(2.0, 11.0)], C);
    hangar.copiar(m.rejilla, [w(G, 'proa')(4.6, 11.7), w(G, 'proa')(5.7, 11.7), ...dos(l => [w(G, l)(-28.6, 7.1), w(G, l)(-27.5, 7.1)])], C); mastil.copiar(m.rejilla, dos(l => [w('pie', l)(7.6, 13.6), w('pie', l)(8.7, 13.6)]));
    casco.sembrar(m.cajetin, [w(B, 'proa')(3.6, 7.4), w(B, 'proa')(-3.9, 7.5), w(B, 'popa')(-3.8, 10.4)], C);
    hangar.copiar(m.cajetin, [w(G, 'popa')(-6.1, 7.55), w(G, 'proa')(-2.4, 10.6)], C); mastil.copiar(m.cajetin, [...dos(l => [w('pie', l)(10.4, 13.0), w('torre', l)(7.6, 18.6)]), w('torre', 'popa')(-1.2, 18.0)]);
    casco.sembrar(m.manguera, [w(B, 'proa')(2.3, 7.0), w(B, 'popa')(-1.6, 10.3)], C); hangar.copiar(m.manguera, [w(G, 'popa')(5.4, 7.15), w(G, 'proa')(-0.6, 10.45)], C);
    // ── Salvavidas: en barandillas, alerones y junto a la cubierta de vuelo ──
    const enBaranda = (s, x) => enBorde(s, x, 0.13).multiply(M4([0, 0.62, s > 0 ? 0.03 : 0.03]));
    casco.sembrar(m.salvavidas, [enBaranda(1, 43.2), enBaranda(-1, 43.2), ...BANDAS.map(([, s]) => M4([9.4, 12.44, s * 7.15], [0, s > 0 ? 0 : Math.PI, 0])), ...BANDAS.map(([, s]) => M4([-8.3, 10.05, s * 7.45], [0, s > 0 ? 0 : Math.PI, 0]))], C); puente.copiar(m.salvavidas, BANDAS.map(([, s]) => M4([22.2, 12.42, s * 8.77], [0, s > 0 ? 0 : Math.PI, 0])), C);
    // ── Focos y faroles ──
    const focosH = [-3.6, -0.4, 2.8].map(z => w(G, 'popa')(z, 12.5, 0.1).multiply(M4([0, 0, 0], [0, 0, 0], [1.5, 1.5, 1.5])));
    hangar.copiar(m.foco, focosH, C); for (const M of focosH) faros.push({ pos: new THREE.Vector3(0, -0.3, 0.9).applyMatrix4(M), alcance: 26, color: '#ffe6c4', fuerza: 12 }); for (const [x, z, radio] of [[-45.6, -3.4, 7], [-45.6, 2.8, 7], [-49.5, -0.3, 10]]) luces.push({ marco: M4([x, 6.12, z], [-Math.PI / 2, 0, 0]), radio, color: '#b9ab96' });
    mastil.copiar(m.foco, [M4([16.95, 17.3, 3.2], [0, Math.PI / 2, 0], [1.4, 1.4, 1.4]), M4([16.95, 17.3, -3.2], [0, Math.PI / 2, 0], [1.4, 1.4, 1.4]), M4([4.8, 17.3, 3.2], [0, -Math.PI / 2, 0], [1.4, 1.4, 1.4]), M4([4.8, 17.3, -3.2], [0, -Math.PI / 2, 0], [1.4, 1.4, 1.4])]);
    casco.sembrar(m.farol, faroles, C);
    // ── Limpiaparabrisas del puente ──
    const cf = w('cristal', 'proa'), paso = 13.7 / 9, L = molde(limpia); puente.copiar(L, [...Array.from({ length: 9 }, (_, i) => cf(-6.85 + (i + 0.5) * paso, 13.92, 0.06).multiply(M4([0, 0, 0], [0, 0, 0.32 - 0.06 * (i % 3)]))), ...dos(l => [23.2, 26.4, 28.0].map(x => w('cristal', l)(x, 13.92, 0.06).multiply(M4([0, 0, 0], [0, 0, l === 'estribor' ? -0.3 : 0.3]))))], C);
    // ── Trincas de la cubierta de vuelo: ahí se amarra el helicóptero ──
    const t = []; for (let x = -67.6; x < -41; x += 2.9) for (const z of [-5.7, -2.9, 2.9, 5.7]) if (Math.abs(x + 65.8) > 1.6 || Math.abs(z) > 3) t.push(M4([x, 6.075, z])); vuelo.sembrar(molde(trinca), t, C);
    // ── Drizas: los cabos por los que suben las banderas de señales. No dan sombra: rayaría los paneles del radar ──
    // Arriba salen del tornapuntas de proa de la verga, para no cruzar por delante de la antena; abajo se amarran a un cabillero.
    for (const s of [1, -1]) {
      for (const [t, x, z] of [[0.62, 17.65, 6.48], [0.47, 17.95, 6.32], [0.32, 18.25, 6.16], [0.17, 18.55, 6.0]]) { if (t === 0.62 || t === 0.32) drizas.tubo('blanco', [[12.6 - 1.6 * t, 24.48 + 0.3 * t, s * (3.1 + 2.5 * t)], [x, 15.5, s * z]], 0.013, { seg: 3, ...S }); puente.cil('acero', 0.018, 0.2, [x, 15.5, s * z], 'y', { seg: 6, ...C, ...S }); }
      puente.tubo('gris', [[17.45, 15.5, s * 6.58], [18.75, 15.5, s * 5.89]], 0.03, { seg: 6, ...C, ...S }); for (const [x, z] of [[17.5, 6.55], [18.7, 5.92]]) puente.tubo('gris', [[x, 14.82, s * z], [x, 15.5, s * z]], 0.03, { seg: 6, ...C, ...S });
    }
    // Tuberías de la cara de proa
    const fr = w(B, 'proa');
    for (const [z, y0, y1, r] of [[-6.9, 6.1, 11.6, 0.05], [-6.72, 6.1, 11.6, 0.035], [6.95, 6.1, 11.6, 0.05]]) { const a = y => new THREE.Vector3(0, 0, 0.09).applyMatrix4(fr(z, y)).toArray(); casco.tubo('gris', [a(y0), a(y1)], r, { seg: 6, ...C, ...S }); for (let y = y0 + 0.6; y < y1; y += 1.25) casco.caja('gris', [r * 3.4, 0.05, 0.13], [0, 0, 0.07], { marco: fr(z, y), ...C, ...S }); }

    // ── La dotación ──
    const pie = (x, y, z, mira) => new THREE.Matrix4().makeRotationY(mira).setPosition(x, y, z), D = { o: C };
    // Señalero: dirige al helicóptero desde delante del hangar
    marinero(vuelo, pie(-45.6, 6.08, 4.6, -Math.PI / 2 - 0.35), { ...D, chaleco: 'amarillo', gorra: 'amarillo', gafas: true, codos: [[0.42, 1.5, 0.05], [-0.42, 1.5, 0.05]], manos: [[0.36, 1.78, 0.1], [-0.36, 1.78, 0.1]], extra: (T) => { for (const s of [1, -1]) T('naranja', [s * 0.36, 1.78, 0.1], [s * 0.25, 2.14, 0.13], 0.022, 0.018); } });
    marinero(vuelo, pie(-42.4, 6.08, 5.9, -Math.PI / 2 + 0.2), { ...D, chaleco: 'verde', gorra: 'verde', gafas: true, paso: 0.05 });
    // Oficial en el alerón de estribor, con prismáticos
    marinero(puente, pie(24.3, 11.92, 8.15, 0.9), { ...D, codos: [[0.25, 1.32, 0.2], [-0.25, 1.32, 0.2]], manos: [[0.07, 1.63, 0.2], [-0.07, 1.63, 0.2]], extra: (T) => { for (const s of [1, -1]) T('negro', [s * 0.035, 1.66, 0.12], [s * 0.035, 1.66, 0.29], 0.026, 0.033); } });
    // Dos en el castillo: uno en el freno del molinete y otro que va hacia popa
    marinero(casco, pie(57.68, cub(57.68), 1.86, -0.5 + Math.PI), { ...D, chaleco: 'naranja', gorra: 'blanco', codos: [[0.28, 1.2, 0.14], [-0.28, 1.2, 0.14]], manos: [[0.12, 1.14, 0.38], [-0.12, 1.14, 0.38]] });
    marinero(casco, pie(45.9, cub(45.9), 5.15, -Math.PI / 2), { ...D, chaleco: 'naranja', gorra: 'blanco', paso: 0.2, manos: [[0.27, 0.9, 0.2], [-0.27, 0.9, -0.12]] });
  }
  // Asta de proa
  casco.tubo('gris', [[71.3, 8.35, 0], [71.75, 11.6, 0]], 0.03, { seg: 6, ...C, ...S }); casco.bola('grisClaro', 0.06, [71.76, 11.64, 0], { seg: 8, seg2: 6, ...C, ...S });

  for (const p of [casco, hangar, puente, mastil, vuelo, chimenea]) { const q = engordar(p.fin()); for (const o of q.children) o.userData.sinBordes = o.userData.menudo = true; g['menudo-' + p.id] = q; }
  if (fino) { const d = engordar(drizas.fin()); for (const o of d.children) {
    o.castShadow = false; o.userData.sinBordes = true; // luz pareja: con la de cada cara del tubo, un cabo de un píxel alternaría puntos claros y oscuros
    const n = o.geometry.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0.35, 0.2, 0.9); } g['menudo-drizas'] = d; }
  return { grupos: g, luces, faros };
}
