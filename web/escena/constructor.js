// Taller de geometría: junta cajas, cilindros y troncos en pocas mallas por pieza,
// para que el modelo entero se dibuje rápido también en un móvil.
// Todo sale con las aristas un poco matadas, como la chapa de verdad, y con UV en metros.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/BufferGeometryUtils.js';
import { MATERIALES, TINTA } from './materiales.js';

const EJE = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };
export const FINO = { nivel: 1 }; // 0 en calidad baja: menos lados y sin biseles pequeños
const lados = n => FINO.nivel ? n : Math.max(4, Math.ceil(n * 0.55));

// Piezas repetidas en las dos bandas: lo que está entero a estribor desaparece al abrir el casco, o quedaría flotando.
// El palo y la chimenea no se cortan, y de ejes, hélices, timones y aletas se dejan las dos bandas: son las que se explican.
const EN_BANDAS = new Set(['casco', 'satelite', 'radios', 'luces', 'embarcaciones', 'balsas', 'senuelos']), LADO = 0.6;
const aEstribor = g => { const p = g.attributes.position.array; for (let i = 2; i < p.length; i += 3) if (p[i] < LADO) return false; return true; };

export class Pieza3D {
  // seco: va dentro del buque, así que el agua del bloque no le afecta.
  constructor(id, { seco = false } = {}) { this.id = id; this.seco = seco; this.partes = new Map(); this.siembras = []; this.m = new THREE.Matrix4(); }

  // Añade una geometría cualquiera. `corta` = la secciona el plano de corte de la vista interior.
  // `silueta` = forma sencilla con la que se dibujan las aristas al elegir la pieza (null = ninguna). `ao` = sombra propia, de 0 a 1.
  mas(mat, geo, { pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1], corta = false, silueta, fina = false, ao = 1, relieve, marco = null, techo = null } = {}) {
    this.m.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...esc)); if (marco) this.m.premultiply(marco);
    const t = TINTA[mat], g = preparar(geo, this.m), k = (t.solo ? mat : 'pintura') + (corta || EN_BANDAS.has(this.id) && aEstribor(g) ? '|corta' : '');
    if (!t.solo) { teñir(g, t, ao, relieve ?? (esPlancha(g) ? 1 : 0)); if (techo) teñirTecho(g, TINTA[techo]); }
    if (!this.partes.has(k)) this.partes.set(k, { geos: [], siluetas: [] });
    const p = this.partes.get(k); p.geos.push(g);
    if (silueta !== null && !fina) p.siluetas.push(silueta ? preparar(silueta, this.m, true) : g);
    return this;
  }
  caja(mat, [w, h, d], [x, y, z], o = {}) {
    const lisa = new THREE.BoxGeometry(w, h, d), b = o.bisel ?? bisel(Math.min(w, h, d));
    if (!b) return this.mas(mat, lisa, { ...o, pos: [x, y, z] });
    const [a, e, f] = [w / 2, h / 2, d / 2], v = [[-a, -e, -f], [a, -e, -f], [a, -e, f], [-a, -e, f], [-a, e, -f], [a, e, -f], [a, e, f], [-a, e, f]];
    return this.mas(mat, convexo(v, CARAS_CAJA, b), { ...o, pos: [x, y, z], silueta: o.silueta === undefined ? lisa : o.silueta });
  }
  cil(mat, r, largo, [x, y, z], eje = 'y', o = {}) {
    const r2 = o.r2 ?? r, n = lados(o.seg ?? 18), b = o.abierto || Math.min(r, r2, largo) < 0.09 ? 0 : o.bisel ?? Math.min(0.04, Math.min(r, r2, largo / 2) * 0.18);
    const lisa = new THREE.CylinderGeometry(r2, r, largo, n, 1, o.abierto ?? false), h = largo / 2;
    const g = b ? torno([[0, -h], [r - b, -h], [r, -h + b], [r2, h - b], [r2 - b, h], [0, h]], n, true) : lisa;
    return this.mas(mat, g, { ...o, pos: [x, y, z], rot: o.rot ?? EJE[eje], silueta: o.silueta === undefined && b ? lisa : o.silueta });
  }
  bola(mat, r, [x, y, z], o = {}) { return this.mas(mat, new THREE.SphereGeometry(r, lados(o.seg ?? 18), lados(o.seg2 ?? 12), 0, Math.PI * 2, 0, o.medio ? Math.PI / 2 : Math.PI), { ...o, pos: [x, y, z] }); }

  // Tronco de pirámide: base y techo rectangulares distintos. Es la forma de casi todo lo «furtivo».
  tronco(mat, base, techo, o = {}) {
    const [x0, x1, z0, z1, y0] = base, [X0, X1, Z0, Z1, y1] = techo;
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [X0, y1, Z0], [X1, y1, Z0], [X1, y1, Z1], [X0, y1, Z1]];
    return this.poliedro(mat, v, o.caras ?? CARAS_CAJA, { bisel: bisel(Math.min(x1 - x0, y1 - y0, z1 - z0, X1 - X0, Z1 - Z0)), ...o });
  }
  // Cuerpo convexo cualquiera, con las aristas matadas.
  poliedro(mat, v, polis, o = {}) {
    const lisa = caras(v, haciaFuera(v, polis)), b = o.bisel ?? 0.05;
    return this.mas(mat, b ? convexo(v, polis, b) : lisa, { ...o, silueta: o.silueta === undefined ? lisa : o.silueta });
  }
  // Perfil [radio, altura] girado alrededor de un eje.
  torno(mat, perfil, [x, y, z], eje = 'y', o = {}) { return this.mas(mat, torno(perfil, lados(o.seg ?? 24), o.aristas), { ...o, pos: [x, y, z], rot: o.rot ?? EJE[eje] }); }

  // Tubería que pasa por una lista de puntos.
  tubo(mat, puntos, r = 0.12, o = {}) {
    const p = puntos.map(q => new THREE.Vector3(...q));
    for (let i = 1; i < p.length; i++) {
      const d = new THREE.Vector3().subVectors(p[i], p[i - 1]), l = d.length();
      const g = new THREE.CylinderGeometry(r, r, l + (p.length > 2 ? r * 0.9 : 0), lados(o.seg ?? 10), 1, r < 0.05);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      this.mas(mat, g, { ...o, pos: p[i - 1].clone().add(p[i]).multiplyScalar(0.5).toArray(), silueta: r < 0.05 ? null : o.silueta });
    }
    return this;
  }
  // Repite lo mismo a babor y a estribor: fn recibe +1 y -1.
  dosBandas(fn) { fn(1); fn(-1); return this; }

  // Repite un molde (otra Pieza3D) en muchos sitios sin repetir la geometría. sitios: matrices o { pos, rot, esc }.
  // soloAbierto: está dentro del casco y no hace falta dibujarlo mientras no se abre.
  sembrar(molde, sitios, { corta = false, soloAbierto = false, sombra = true } = {}) {
    const M = sitios.map(aMatriz), fuera = !corta && EN_BANDAS.has(this.id) ? M.filter(m => m.elements[14] > LADO) : [], resto = fuera.length ? M.filter(m => m.elements[14] <= LADO) : M;
    if (resto.length) this.siembras.push({ molde, sitios: resto, corta, soloAbierto, sombra }); if (fuera.length) this.siembras.push({ molde, sitios: fuera, corta: true, soloAbierto, sombra }); return this;
  }

  // Lo mismo, pero copiando la geometría: sale a cuenta con pocas copias, porque no añade ninguna llamada de dibujo.
  copiar(molde, sitios, { corta = false } = {}) {
    for (const s of sitios) { const m = aMatriz(s); for (const [k, { geos }] of molde.partes) for (const geo of geos) { const g = geo.clone().applyMatrix4(m), q = k.split('|')[0] + (corta || EN_BANDAS.has(this.id) && aEstribor(g) ? '|corta' : ''); if (!this.partes.has(q)) this.partes.set(q, { geos: [], siluetas: [] }); this.partes.get(q).geos.push(g); } }
    return this;
  }

  fin() {
    const grupo = new THREE.Group();
    grupo.name = this.id; grupo.userData.pieza = this.id;
    const poner = (k, malla, corta, aristas) => {
      malla.userData = { pieza: this.id, corta, mat: k, aristas };
      malla.castShadow = !k.startsWith('luz'); malla.receiveShadow = true; grupo.add(malla);
    };
    const material = k => MATERIALES[k === 'pintura' && this.seco ? 'seco' : k].clone();
    for (const [k, { geos, siluetas }] of this.partes) {
      const [mat, corta] = k.split('|');
      poner(mat, new THREE.Mesh(mergeGeometries(geos), material(mat)), !!corta, siluetas.map(g => g.attributes.position.array));
    }
    for (const { molde, sitios, corta, soloAbierto, sombra } of this.siembras) for (const [k, { geos }] of molde.partes) {
      const mat = k.split('|')[0], malla = new THREE.InstancedMesh(molde.unida?.get(k) ?? (molde.unida ??= new Map()).set(k, mergeGeometries(geos)).get(k), material(mat), sitios.length);
      sitios.forEach((m, i) => malla.setMatrixAt(i, m)); malla.computeBoundingBox(); malla.computeBoundingSphere();
      poner(mat, malla, corta, null); malla.userData.sinBordes = true; if (soloAbierto) malla.userData.soloAbierto = true; if (!sombra) malla.castShadow = false;
    }
    return grupo;
  }
}

// Solo las chapas grandes llevan soldaduras y abombado; en una pieza pequeña quedarían fuera de escala.
function esPlancha(g) { g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => b - a); return s[1] > 2.3; }
// Lo que mira hacia arriba lleva otra pintura: el antideslizante de los techos por los que se camina.
function teñirTecho(g, t) { const n = g.attributes.normal.array, c = g.attributes.aColor.array, s = g.attributes.aSup.array; for (let i = 0; i < n.length / 3; i++) if (n[i * 3 + 1] > 0.94) { c.set(t.color, i * 4); s.set(t.sup.slice(0, 3), i * 4); } }

const aMatriz = s => s.isMatrix4 ? s : new THREE.Matrix4().compose(new THREE.Vector3(...s.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(s.rot ?? [0, 0, 0]))), new THREE.Vector3(...(s.esc ?? [1, 1, 1])));
const bisel = menor => menor < (FINO.nivel ? 0.14 : 0.9) ? 0 : Math.min(0.07, menor * 0.11);

// Deja una geometría lista para unirla: colocada, sin índices y con UV en metros.
function preparar(geo, m, soloPuntos = false) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
  g.applyMatrix4(m); if (m.determinant() < 0) invertir(g);
  if (!soloPuntos) uvEnMetros(g);
  return g;
}
// Proyección de caja: cada triángulo toma sus UV del plano al que más mira.
export function uvEnMetros(g) {
  const p = g.attributes.position.array, uv = new Float32Array(p.length / 3 * 2);
  for (let i = 0, u = 0; i < p.length; i += 9, u += 6) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    const nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx), [a, b] = ny > nx && ny > nz ? [0, 2] : nx > nz ? [2, 1] : [0, 1];
    for (let k = 0; k < 3; k++) { uv[u + k * 2] = p[i + k * 3 + a]; uv[u + k * 2 + 1] = p[i + k * 3 + b]; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
export function teñir(g, t, ao = 1, relieve = 1) {
  const n = g.attributes.position.count, col = new Uint8Array(n * 4), sup = new Uint8Array(n * 4), a = Math.round(ao * 255), r = Math.round(relieve * 255);
  for (let i = 0; i < n; i++) { col.set(t.color, i * 4); col[i * 4 + 3] = a; sup.set(t.sup, i * 4); sup[i * 4 + 3] = r; }
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('aSup', new THREE.BufferAttribute(sup, 4, true));
}

export const CARAS_CAJA = [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [7, 6, 5, 4], [0, 1, 2, 3]];

// Sitio y orientación sobre una pared: X va a lo largo (hacia la derecha, visto desde fuera), Y sube por ella y Z sale.
// «punto(a, b)» da el punto 3D; «sentido» es 1 o -1, para que Z salga hacia fuera.
export function marcoEn(punto, sentido, a, b, sep = 0) {
  const e = 0.02, V = q => new THREE.Vector3(...q), X = V(punto(a + e, b)).sub(V(punto(a - e, b))).multiplyScalar(sentido).normalize(), Z = X.clone().cross(V(punto(a, b + e)).sub(V(punto(a, b - e)))).normalize();
  return new THREE.Matrix4().makeBasis(X, Z.clone().cross(X), Z).setPosition(V(punto(a, b)).addScaledVector(Z, sep));
}
// Las cuatro paredes de un tronco de pirámide, como funciones para marcoEn.
export function enTronco([x0, x1, z0, z1, y0], [X0, X1, Z0, Z1, y1]) {
  const m = (a, b, y) => a + (b - a) * (y - y0) / (y1 - y0);
  return { estribor: (x, y) => [x, y, m(z1, Z1, y)], babor: (x, y) => [x, y, m(z0, Z0, y)], proa: (z, y) => [m(x1, X1, y), y, z], popa: (z, y) => [m(x0, X0, y), y, z] };
}
// Cordón redondo u ovalado que sigue una línea: regalas, labios de los escobenes, pasamanos.
// Con «pletina», en vez de redondo es una llanta plana de [ancho, alto] apoyada en la chapa: la cara de abajo no se dibuja.
export function cordon(puntos, r, { alto = r, lados: n = 6, cerrado = false, arriba = [0, 1, 0], pletina = null } = {}) {
  const P = puntos.map(q => new THREE.Vector3(...q)), N = P.length, U = new THREE.Vector3(...arriba), aros = [], pos = [], nor = [];
  let perfil = Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c * alto, s * r) || 1; return [c * r, s * alto, c * alto / l, s * r / l]; });
  if (pletina) { const [w, h] = [pletina[0] / 2, pletina[1] / 2], b = Math.min(w, h) * 0.45, d = Math.SQRT1_2; perfil = [[w, h - b, 1, 0], [w - b, h, 0, 1], [b - w, h, 0, 1], [-w, h - b, -1, 0], [-w, -h - 0.02, -1, 0], [w, -h - 0.02, 1, 0]]; n = 6; }
  P.forEach((p, i) => {
    const A = P[cerrado ? (i + N - 1) % N : Math.max(0, i - 1)], B = P[cerrado ? (i + 1) % N : Math.min(N - 1, i + 1)], t = new THREE.Vector3().subVectors(B, A).normalize(), s = new THREE.Vector3().crossVectors(t, U).normalize(), u = new THREE.Vector3().crossVectors(s, t);
    const inglete = A === p || B === p ? 1 : 1 / Math.max(0.6, Math.abs(t.dot(B.clone().sub(p).normalize())));   // en las esquinas, el corte a inglete no adelgaza la llanta
    aros.push(perfil.map(([a, b, na, nb]) => ({ p: p.clone().addScaledVector(s, a * inglete).addScaledVector(u, b), n: s.clone().multiplyScalar(na).addScaledVector(u, nb) })));
  });
  const tri = (...v) => { const f = new THREE.Vector3().subVectors(v[1].p, v[0].p).cross(new THREE.Vector3().subVectors(v[2].p, v[0].p)); if (f.dot(v[0].n) + f.dot(v[1].n) + f.dot(v[2].n) < 0) v = [v[0], v[2], v[1]]; for (const q of v) { pos.push(...q.p); nor.push(...q.n); } };
  for (let i = 0; i < (cerrado ? N : N - 1); i++) for (let k = 0; k < n; k++) { if (pletina && k === 4) continue; const a = aros[i], b = aros[(i + 1) % N], l = (k + 1) % n; tri(a[k], b[k], b[l]); tri(a[k], b[l], a[l]); }
  if (!cerrado) for (const [i, j] of [[0, 1], [N - 1, N - 2]]) { const d = P[i].clone().sub(P[j]).normalize(), c = aros[i].map(q => ({ p: q.p, n: d })); for (let k = 1; k < n - 1; k++) tri(c[0], c[k], c[k + 1]); }
  return conNormales(pos, nor);
}
// Gira los polígonos de un cuerpo convexo para que todos miren hacia fuera.
function haciaFuera(v, polis) {
  const c = [0, 1, 2].map(i => v.reduce((a, q) => a + q[i], 0) / v.length);
  return polis.map(p => { const n = [0, 0, 0]; p.forEach((q, i) => { const a = v[q], b = v[p[(i + 1) % p.length]]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }); return n.reduce((s, k, i) => s + k * (v[p[0]][i] - c[i]), 0) < 0 ? [...p].reverse() : p; });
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

// Cuerpo convexo con las aristas matadas a `b` metros. La normal gira a lo largo del bisel, y así coge luz como un canto redondeado.
export function convexo(v, polis, b) {
  const V = v.map(q => new THREE.Vector3(...q)), pos = [], nor = [], N = [], dentro = [], arista = new Map(), centro = V.reduce((a, q) => a.add(q), new THREE.Vector3()).divideScalar(V.length);
  const tri = (a, na, c, nc, d, nd) => { // endereza el triángulo si mira hacia dentro
    const n = new THREE.Vector3().subVectors(c, a).cross(new THREE.Vector3().subVectors(d, a)); if (n.lengthSq() < 1e-14) return;
    if (n.dot(new THREE.Vector3().add(na).add(nc).add(nd)) < 0) [c, nc, d, nd] = [d, nd, c, nc];
    for (const q of [a, c, d]) pos.push(q.x, q.y, q.z); for (const q of [na, nc, nd]) nor.push(q.x, q.y, q.z);
  };
  polis.forEach((p, f) => {
    const n = new THREE.Vector3(); for (let i = 0; i < p.length; i++) { const a = V[p[i]], c = V[p[(i + 1) % p.length]]; n.x += (a.y - c.y) * (a.z + c.z); n.y += (a.z - c.z) * (a.x + c.x); n.z += (a.x - c.x) * (a.y + c.y); }
    n.normalize(); if (n.dot(new THREE.Vector3().subVectors(V[p[0]], centro)) < 0) n.negate(); N.push(n);
    const d = new Map(); dentro.push(d);
    p.forEach((q, i) => {
      const a = V[q], e0 = new THREE.Vector3().subVectors(V[p[(i + p.length - 1) % p.length]], a).normalize(), e1 = new THREE.Vector3().subVectors(V[p[(i + 1) % p.length]], a).normalize(), s = Math.max(0.2, new THREE.Vector3().crossVectors(e0, e1).length());
      d.set(q, a.clone().addScaledVector(e0.add(e1), b / s));
      const r = p[(i + 1) % p.length], k = q < r ? q + '-' + r : r + '-' + q; (arista.get(k) ?? arista.set(k, []).get(k)).push([f, q, r]);
    });
    const c = p.map(q => d.get(q)); for (let i = 1; i < c.length - 1; i++) tri(c[0], n, c[i], n, c[i + 1], n);
  });
  for (const l of arista.values()) if (l.length === 2) {
    const [[f, q, r], [g]] = l, a = dentro[f].get(q), c = dentro[f].get(r), d = dentro[g].get(r), e = dentro[g].get(q);
    tri(a, N[f], c, N[f], d, N[g]); tri(a, N[f], d, N[g], e, N[g]);
  }
  V.forEach((q, i) => {
    const fs = polis.map((p, f) => f).filter(f => dentro[f].has(i)); if (fs.length < 3) return;
    const eje = fs.reduce((a, f) => a.add(N[f]), new THREE.Vector3()).normalize(), u = new THREE.Vector3(Math.abs(eje.y) < 0.9 ? 0 : 1, Math.abs(eje.y) < 0.9 ? 1 : 0, 0).cross(eje).normalize(), w = new THREE.Vector3().crossVectors(eje, u);
    fs.sort((f, g) => Math.atan2(N[f].dot(w), N[f].dot(u)) - Math.atan2(N[g].dot(w), N[g].dot(u)));
    for (let k = 1; k < fs.length - 1; k++) tri(dentro[fs[0]].get(i), N[fs[0]], dentro[fs[k]].get(i), N[fs[k]], dentro[fs[k + 1]].get(i), N[fs[k + 1]]);
  });
  return conNormales(pos, nor);
}

// Perfil [radio, altura] girado. `duras`: los tramos de más de 0,08 m quedan planos y solo el bisel es suave.
export function torno(perfil, n = 24, duras = false) {
  const pos = [], nor = [], T = perfil.slice(1).map(([r, y], i) => { const [q, w] = perfil[i], l = Math.hypot(r - q, y - w) || 1; return { n: [(y - w) / l, -(r - q) / l], l }; });
  const en = (i, k) => { // normal del punto k visto desde el tramo i
    const a = T[Math.max(0, k - 1)], c = T[Math.min(T.length - 1, k)], yo = T[i]; if (duras === 'plano') return yo.n;
    if (duras) { const otro = a === yo ? c : a; return yo.l < otro.l ? otro.n : yo.n; }
    const s = [a.n[0] + c.n[0], a.n[1] + c.n[1]], l = Math.hypot(...s) || 1; return a.n[0] * c.n[0] + a.n[1] * c.n[1] < 0.5 ? yo.n : [s[0] / l, s[1] / l];
  };
  for (let i = 0; i < T.length; i++) { const A = perfil[i], B = perfil[i + 1], na = en(i, i), nb = en(i, i + 1);
    for (let k = 0; k < n; k++) {
      const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, P = ([r, y], a) => [Math.sin(a) * r, y, Math.cos(a) * r], Q = ([x, y], a) => [Math.sin(a) * x, y, Math.cos(a) * x];
      if (A[0] > 1e-6) { pos.push(...P(A, a0), ...P(A, a1), ...P(B, a1)); nor.push(...Q(na, a0), ...Q(na, a1), ...Q(nb, a1)); }
      if (B[0] > 1e-6) { pos.push(...P(A, a0), ...P(B, a1), ...P(B, a0)); nor.push(...Q(na, a0), ...Q(nb, a1), ...Q(nb, a0)); }
    } }
  return conNormales(pos, nor);
}

// Piel tendida entre secciones con el mismo número de puntos: cascos de bote, fuselajes, palas. Normales suaves.
export function piel(secciones, { cerrada = true, tapas = true } = {}) {
  const m = secciones[0].length, pos = secciones.flat(2), idx = [], n = cerrada ? m : m - 1;
  for (let i = 0; i < secciones.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const s = g.toNonIndexed(); if (!cerrada || !tapas) return s;
  const tapa = (sec, alReves) => { const c = sec.reduce((a, q) => a.map((v, i) => v + q[i] / m), [0, 0, 0]), p = []; for (let j = 0; j < m; j++) { const a = sec[j], b = sec[(j + 1) % m]; p.push(...c, ...(alReves ? b : a), ...(alReves ? a : b)); } const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); t.computeVertexNormals(); return t; };
  return mergeGeometries([s, tapa(secciones[0], false), tapa(secciones.at(-1), true)]);
}

function conNormales(pos, nor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
function invertir(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) {
    [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
    [n[i + 3 + k], n[i + 6 + k]] = [n[i + 6 + k], n[i + 3 + k]];
  }
}
