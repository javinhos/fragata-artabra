// Lo que va bajo el agua: timones, aletas, ejes, hélices y sónar de casco.
import * as THREE from 'three';
import { caras } from './constructor.js';

export function crearObraViva(P) {
  const g = {};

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
