// Señalar, elegir y colorear piezas. Sirve igual para el buque que para el mapa del código:
// solo necesita saber qué grupos 3D corresponden a cada identificador.
import * as THREE from 'three';

const AMARILLO = new THREE.Color('#ffc629'), NEUTRO = new THREE.Color('#c4cbc8'), NEUTRO_N = new THREE.Color('#3b4b4e');
const ROJO = new THREE.Color('#e02d22'), AMBAR = new THREE.Color('#f0a30a');
const GRANDES = new Set(['casco', 'mamparos', 'anillo', 'combustible', 'niebla', 'bombas-incendio', 'bombas-achique', 'ventilacion', 'alojamientos', 'ejes']);
const DENTRO = new Set(['ejes', 'helices', 'timones', 'aletas', 'sonar-casco']);
const DIRECCION = { helices: [-0.75, 0.12, 1], timones: [-0.75, 0.1, 1], aletas: [0.6, 0.0, 1], 'sonar-casco': [0.7, 0.02, 1], helicoptero: [0.8, 0.45, 1], 'cubierta-vuelo': [-0.5, 0.75, 0.9], lanzadores: [0.5, 0.8, 1], hangar: [-0.95, 0.4, 0.9], canon: [0.9, 0.35, 1], ancla: [0.9, 0.12, 1], luces: [0.5, 0.3, 1], embarcaciones: [0.35, 0.5, 1], balsas: [0.2, 0.4, 1], casco: [0.7, 0.32, 1] };

export class Explorador {
  constructor(mundo, { alPasar, alElegir }) {
    Object.assign(this, { mundo, alPasar, alElegir, encima: null, elegida: null, filtro: null, estados: null, activo: true });
    this.rayo = new THREE.Raycaster(); this.raton = new THREE.Vector2(); this.pendiente = null;
    this.grupoLineas = new THREE.Group(); this.raiz = mundo.buque;
    this.bordes = new Map(); this.color = {};
    this.usar(mundo.piezas, {});
    this.enlazar();
    mundo.alPintar.push((dt, t) => this.fotograma(dt, t));
  }

  // Cambia de colección: piezas del buque o módulos del código.
  usar(piezas, color, raiz = this.mundo.buque) {
    this.elegir(null, { callado: true }); this.pasar(null);
    for (const l of this.bordes.values()) l.visible = false;
    this.bordes = new Map(); this.raiz = raiz; raiz.add(this.grupoLineas); this.filtro = null;
    this.piezas = piezas; this.color = color; this.mallas = [];
    for (const [id, grupos] of piezas) for (const g of grupos) g.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const m = o.material; o.userData.base ??= { color: m.color.clone(), emi: m.emissive?.clone(), emiI: m.emissiveIntensity };
      o.userData.id = id; this.mallas.push(o);
    });
    this.pintar();
  }

  visible(o) { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; }

  apuntar(x, y) {
    const r = this.mundo.lienzo.getBoundingClientRect();
    this.raton.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.rayo.setFromCamera(this.raton, this.mundo.camara);
    const inv = this.mundo.buque.matrixWorld.clone().invert(), zc = this.mundo.planoLocal.constant, p = new THREE.Vector3();
    for (const h of this.rayo.intersectObjects(this.mallas.filter(o => this.visible(o)), false)) {
      if (h.object.userData.corta && p.copy(h.point).applyMatrix4(inv).z > zc + 0.01) continue; // esa parte está recortada
      return h.object.userData.id;
    }
    return null;
  }

  enlazar() {
    const l = this.mundo.lienzo; let abajo = null;
    l.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) this.pendiente = [e.clientX, e.clientY]; });
    l.addEventListener('pointerleave', () => { this.pendiente = null; this.pasar(null); });
    l.addEventListener('pointerdown', e => { abajo = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; this.pendiente = null; if (e.pointerType === 'mouse') this.pasar(null); });
    l.addEventListener('pointerup', e => {
      if (!abajo || !this.activo) return;
      const quieto = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 7 && performance.now() - abajo.t < 600; abajo = null;
      if (quieto) { const id = this.apuntar(e.clientX, e.clientY); this.alElegir(id, { desde3d: true }); }
    });
  }

  pasar(id, x, y) {
    if (id !== this.encima) { this.encima = id; this.mundo.lienzo.style.cursor = id ? 'pointer' : ''; this.pintar(); }
    this.alPasar?.(id, x, y);
  }

  elegir(id, { callado = false } = {}) {
    if (id === this.elegida) return;
    this.elegida = id; this.quitarLineas(); if (!callado) this.pintar();
  }

  // Recuadro de lo que ocupa una pieza, en metros y en ejes del buque.
  caja(id) {
    const b = new THREE.Box3(), inv = this.raiz.matrixWorld.clone().invert(), t = new THREE.Box3();
    for (const g of this.piezas.get(id) ?? []) g.traverse(o => { if (o.isMesh) { o.updateWorldMatrix(true, false); o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); b.union(t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } });
    return b;
  }
  centro(id) { return this.caja(id).getCenter(new THREE.Vector3()); }

  estaDentro(id) {
    if (DENTRO.has(id)) return true;
    const gs = this.piezas.get(id) ?? [];
    return gs.length > 0 && gs.every(g => { for (let p = g; p; p = p.parent) if (p === this.mundo.interior) return true; return false; });
  }

  enfocar(id, s = 1.3) {
    const m = this.mundo, dentro = this.estaDentro(id);
    if (dentro !== (m.corteMeta === 1)) m.abrir(dentro);
    if (GRANDES.has(id)) { m.vista(dentro ? 'interior' : 'exterior', s); return; }
    // Si la pieza está repartida por varios sitios, basta con encuadrar el grupo mayor.
    const b = this.caja(id), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
    const cam = m.camara, media = Math.tan(cam.fov * Math.PI / 360) * Math.min(1, cam.aspect);
    const d = Math.min(210, Math.max(dentro ? 26 : 30, r / media * 1.45));
    const dir = new THREE.Vector3(...(DIRECCION[id] ?? (dentro ? [0.16, 0.2, 1] : [0.6, 0.36, 1]))).normalize();
    m.volar(c.clone().addScaledVector(dir, d), c, s);
  }

  // ── Colores ──
  pintar() {
    if (!this.mallas) return;
    const osc = this.mundo.oscuro, neutro = osc ? NEUTRO_N : NEUTRO, col = new THREE.Color();
    for (const o of this.mallas) {
      const id = o.userData.id, m = o.material, b = o.userData.base, sis = this.color[id];
      if (o.userData.sinTocar) continue;
      col.copy(b.color);
      let emi = b.emi ? b.emi.clone() : null, emiI = b.emiI;
      if (this.filtro) {
        if (sis?.sistema === this.filtro) col.lerp(new THREE.Color(sis.color), o.userData.mat === 'casco' ? 0.35 : 0.72);
        else { col.lerp(neutro, o.userData.mat === 'casco' ? 0.25 : 0.86); emiI *= 0.1; }
      }
      const est = this.estados?.[id];
      if (est === 'caido' && id !== 'casco') { col.lerp(ROJO, 0.72); emi?.copy(ROJO); emiI = 0.34; }
      else if (est === 'tocado' && id !== 'mamparos') { col.lerp(AMBAR, 0.55); emi?.copy(AMBAR); emiI = 0.16; }
      const fuerte = id === this.elegida ? 0.42 : id === this.encima ? 0.26 : 0;
      if (fuerte && emi) { const suave = GRANDES.has(id) ? 0.4 : 1; emi.lerp(AMARILLO, 0.85); emiI = Math.max(emiI * 0.4, fuerte * suave); col.lerp(AMARILLO, 0.3 * suave); }
      m.color.copy(col); if (emi) { m.emissive.copy(emi); m.emissiveIntensity = emiI; }
    }
    for (const [id, l] of this.bordes) l.visible = id === this.elegida || id === this.encima;
    for (const id of [this.elegida, this.encima]) if (id && !this.bordes.has(id)) this.crearBordes(id);
  }

  crearBordes(id) {
    const lineas = [];
    for (const gr of this.piezas.get(id) ?? []) gr.traverse(o => {
      if (!o.isMesh || o.geometry.attributes.position.count > 60000 || o.userData.sinTocar) return;
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 32), new THREE.LineBasicMaterial({ color: this.mundo.oscuro ? '#ffd75e' : '#3a2a00', transparent: true, opacity: 0.55, clippingPlanes: o.userData.corta ? [this.mundo.plano] : null }));
      l.raycast = () => {}; o.add(l); lineas.push(l);
    });
    this.bordes.set(id, { get visible() { return lineas[0]?.visible; }, set visible(v) { for (const l of lineas) l.visible = v; } });
  }

  // ── Líneas de dependencia ──
  conectar(fuentes, dependientes) {
    this.quitarLineas(); if (!this.elegida) return;
    const a = this.ancla(this.elegida);
    const una = (id, color, haciaMi) => {
      if (!this.piezas.has(id) || id === this.elegida) return;
      const b = this.ancla(id), alto = 2 + a.distanceTo(b) * 0.16, m = a.clone().add(b).multiplyScalar(0.5); m.y += alto; m.z += 3 + alto * 0.5;
      const c = new THREE.QuadraticBezierCurve3(haciaMi ? b : a, m, haciaMi ? a : b);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthTest: false });
      const t = new THREE.Mesh(new THREE.TubeGeometry(c, 36, 0.11, 6), mat); t.renderOrder = 20; t.raycast = () => {};
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true })); p.renderOrder = 21; p.raycast = () => {}; p.userData = { c, f: Math.random() };
      const q = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), p.material); q.position.copy(b); q.renderOrder = 21; q.raycast = () => {};
      this.grupoLineas.add(t, p, q);
    };
    fuentes.forEach(id => una(id, '#e0a100', true)); dependientes.forEach(id => una(id, '#2a78d6', false));
  }
  ancla(id) { const c = this.centro(id); if (GRANDES.has(id)) { if (id === 'anillo') c.set(-9, 5.5, 0.3); if (id === 'combustible') c.set(-4, -4.7, 0); if (id === 'casco') c.set(40, 2, 6); if (id === 'niebla') c.set(-4, 2.8, -3); } return c; }
  quitarLineas() { for (const o of [...this.grupoLineas.children]) { o.geometry.dispose(); o.material.dispose(); this.grupoLineas.remove(o); } }

  // Punto de la pantalla donde está una pieza (para colgarle la etiqueta).
  enPantalla(id) {
    const b = this.caja(id), v = b.getCenter(new THREE.Vector3()); if (!GRANDES.has(id)) v.y = b.max.y;
    v.applyMatrix4(this.raiz.matrixWorld).project(this.mundo.camara);
    return v.z > 1 ? null : [(v.x + 1) / 2 * this.mundo.ancho, (1 - v.y) / 2 * this.mundo.alto];
  }

  fotograma(dt, t) {
    if (this.pendiente && this.activo) { const [x, y] = this.pendiente; this.pendiente = null; this.pasar(this.apuntar(x, y), x, y); }
    for (const o of this.grupoLineas.children) if (o.userData.c) o.position.copy(o.userData.c.getPoint((o.userData.f + t * 0.35) % 1));
  }
}
