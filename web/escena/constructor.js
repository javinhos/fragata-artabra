// Taller de geometría: junta cajas, cilindros y troncos en pocas mallas por pieza,
// para que el modelo entero se dibuje rápido también en un móvil.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/BufferGeometryUtils.js';
import { MATERIALES } from './materiales.js';

const EJE = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };

export class Pieza3D {
  constructor(id) { this.id = id; this.partes = new Map(); this.m = new THREE.Matrix4(); }

  // Añade una geometría cualquiera. `corta` = la secciona el plano de corte de la vista interior.
  mas(mat, geo, { pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1], corta = false } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    this.m.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...esc));
    g.applyMatrix4(this.m);
    if (this.m.determinant() < 0) invertir(g);
    const k = mat + (corta ? '|corta' : '');
    if (!this.partes.has(k)) this.partes.set(k, []);
    this.partes.get(k).push(g);
    return this;
  }
  caja(mat, [w, h, d], [x, y, z], o = {}) { return this.mas(mat, new THREE.BoxGeometry(w, h, d), { ...o, pos: [x, y, z] }); }
  cil(mat, r, largo, [x, y, z], eje = 'y', o = {}) {
    return this.mas(mat, new THREE.CylinderGeometry(o.r2 ?? r, r, largo, o.seg ?? 18, 1, o.abierto ?? false), { ...o, pos: [x, y, z], rot: o.rot ?? EJE[eje] });
  }
  bola(mat, r, [x, y, z], o = {}) { return this.mas(mat, new THREE.SphereGeometry(r, o.seg ?? 18, o.seg2 ?? 12, 0, Math.PI * 2, 0, o.medio ? Math.PI / 2 : Math.PI), { ...o, pos: [x, y, z] }); }

  // Tronco de pirámide: base y techo rectangulares distintos. Es la forma de casi todo lo «furtivo».
  tronco(mat, base, techo, o = {}) {
    const [x0, x1, z0, z1, y0] = base, [X0, X1, Z0, Z1, y1] = techo;
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [X0, y1, Z0], [X1, y1, Z0], [X1, y1, Z1], [X0, y1, Z1]];
    return this.mas(mat, caras(v, [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4], [0, 1, 2, 3]]), o);
  }
  // Tubería que pasa por una lista de puntos.
  tubo(mat, puntos, r = 0.12, o = {}) {
    const c = new THREE.CurvePath();
    const p = puntos.map(q => new THREE.Vector3(...q));
    for (let i = 1; i < p.length; i++) c.add(new THREE.LineCurve3(p[i - 1], p[i]));
    for (let i = 1; i < p.length; i++) {
      const d = new THREE.Vector3().subVectors(p[i], p[i - 1]), l = d.length();
      const g = new THREE.CylinderGeometry(r, r, l + r * 0.9, o.seg ?? 10);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      const m = p[i - 1].clone().add(p[i]).multiplyScalar(0.5);
      this.mas(mat, g, { ...o, pos: m.toArray() });
    }
    return this;
  }
  // Repite lo mismo a babor y a estribor: fn recibe +1 y -1.
  dosBandas(fn) { fn(1); fn(-1); return this; }

  fin() {
    const grupo = new THREE.Group();
    grupo.name = this.id; grupo.userData.pieza = this.id;
    for (const [k, geos] of this.partes) {
      const [mat, corta] = k.split('|');
      const mesh = new THREE.Mesh(mergeGeometries(geos), MATERIALES[mat].clone());
      mesh.userData = { pieza: this.id, corta: !!corta, mat };
      mesh.castShadow = !mat.startsWith('luz'); mesh.receiveShadow = true;
      grupo.add(mesh);
      geos.forEach(g => g.dispose());
    }
    return grupo;
  }
}

// Geometría de caras planas a partir de vértices y polígonos convexos (sentido antihorario visto desde fuera).
export function caras(v, polis) {
  const pos = [];
  for (const p of polis) for (let i = 1; i < p.length - 1; i++) pos.push(...v[p[0]], ...v[p[i]], ...v[p[i + 1]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function invertir(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) {
    [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
    [n[i + 3 + k], n[i + 6 + k]] = [n[i + 6 + k], n[i + 3 + k]];
  }
}
