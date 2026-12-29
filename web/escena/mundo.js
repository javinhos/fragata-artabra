// Escenario 3D: cámara, luces, mar, buque y el plano de corte que abre el casco.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/addons/OrbitControls.js';
import { crearCasco } from './casco.js';
import { crearExterior } from './exterior.js';
import { crearInterior, Z_CORTE } from './interior.js';
import { crearMar, BLOQUE } from './mar.js';
import { BUQUE } from '../datos/locales.js';

const TEMAS = {
  dia:   { arriba: '#f7f8f5', abajo: '#d9dfda', somero: '#4aa5a2', hondo: '#0f5560', cielo: '#eef5f1', espuma: '#ffffff', sol: '#fff3df', solI: 3.3, cieloI: 0.8, sueloH: '#7f938f', frente: 0.6, env: 0.42, expo: 1.0, luces: 1.2, peana: '#1a4d52', sombra: 0.5 },
  noche: { arriba: '#143036', abajo: '#081519', somero: '#1d6469', hondo: '#062a33', cielo: '#5f8f95', espuma: '#b9d6d6', sol: '#bcd6ff', solI: 0.95, cieloI: 0.42, sueloH: '#0a1c20', frente: 0.75, env: 0.28, expo: 1.05, luces: 3.2, peana: '#0b2226', sombra: 0.8 },
};

export const VISTAS = {
  exterior: { pos: [104, 42, 140], mira: [3, 4, 0], corte: 0 },
  interior: { pos: [12, 30, 186], mira: [0, 6, 0], corte: 1 },
  cubierta: { pos: [-30, 150, 60], mira: [0, 5, 0], corte: 0 },
  agua:     { pos: [-112, -4, 62], mira: [-48, -2, 0], corte: 0 },
};

export class Mundo {
  constructor(lienzo, { oscuro = false, calma = false } = {}) {
    this.lienzo = lienzo; this.calma = calma;
    const r = this.render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    r.localClippingEnabled = true; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    this.escena = new THREE.Scene();
    this.camara = new THREE.PerspectiveCamera(32, 1, 1, 1400); this.camara.position.set(...VISTAS.exterior.pos);
    const c = this.control = new OrbitControls(this.camara, lienzo);
    c.enableDamping = true; c.dampingFactor = 0.08; c.minDistance = 9; c.maxDistance = 420; c.maxPolarAngle = 1.72; c.target.set(...VISTAS.exterior.mira); c.zoomSpeed = 0.8; c.rotateSpeed = 0.65;
    c.addEventListener('start', () => { this.vuelo = null; });

    // Luces
    this.sol = new THREE.DirectionalLight(); this.sol.position.set(70, 95, 85); this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048); Object.assign(this.sol.shadow.camera, { left: -86, right: 86, top: 52, bottom: -52, near: 20, far: 280 }); this.sol.shadow.bias = -0.0006; this.sol.shadow.normalBias = 0.05;
    this.hemis = new THREE.HemisphereLight(); this.frente = new THREE.DirectionalLight('#fff6e8'); this.frente.position.set(10, 14, 100);
    this.escena.add(this.sol, this.sol.target, this.hemis, this.frente);

    // Buque
    this.buque = new THREE.Group(); this.escena.add(this.buque);
    this.plano = new THREE.Plane(); this.planoLocal = new THREE.Plane(new THREE.Vector3(0, 0, -1), 14);
    this.piezas = new Map(); // id -> grupos 3D
    const casco = crearCasco(BUQUE.numeral), ext = crearExterior(), int = crearInterior();
    this.interior = new THREE.Group(); this.corteGrupo = int.corte;
    for (const g of [casco, ...Object.values(ext)]) this.buque.add(g);
    for (const g of Object.values(int)) this.interior.add(g);
    this.buque.add(this.interior);
    this.buque.traverse(o => {
      if (!o.isMesh) return;
      if (o.userData.corta) { o.material.clippingPlanes = [this.plano]; o.material.clipShadows = true; }
    });
    for (const g of [casco, ...Object.values(ext), ...Object.values(int)]) { const id = g.userData.pieza; if (id) (this.piezas.get(id) ?? this.piezas.set(id, []).get(id)).push(g); }
    this.giratorios = { radar: this.buque.getObjectByName('giro-radar'), rotor: this.buque.getObjectByName('rotor'), cola: this.buque.getObjectByName('rotor-cola'), heliceE: this.buque.getObjectByName('heliceE'), heliceB: this.buque.getObjectByName('heliceB') };
    this.postura = { inmersion: 0, escora: 0, asiento: 0, velocidad: 15 };

    this.mar = crearMar(); this.escena.add(this.mar.grupo);
    this.apagon = 0; this.corte = 0; this.corteMeta = 0; this.vuelo = null; this.t = 0; this.alPintar = [];
    this.tema(oscuro);
    this.reloj = new THREE.Timer();
    new ResizeObserver(() => this.medir()).observe(lienzo.parentElement);
    this.medir();
  }

  tema(oscuro) {
    const t = TEMAS[oscuro ? 'noche' : 'dia']; this.oscuro = oscuro;
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const k = c.getContext('2d'), g = k.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, t.arriba); g.addColorStop(1, t.abajo); k.fillStyle = g; k.fillRect(0, 0, 4, 256);
    this.escena.background?.dispose?.(); this.escena.background = new THREE.CanvasTexture(c); this.escena.background.colorSpace = THREE.SRGBColorSpace;
    this.sol.color.set(t.sol); this.sol.intensity = t.solI; this.hemis.color.set(t.cielo); this.hemis.groundColor.set(t.sueloH); this.hemisBase = t.cieloI; this.frenteBase = t.frente;
    const u = this.mar.u; u.uSomero.value.set(t.somero); u.uHondo.value.set(t.hondo); u.uCielo.value.set(t.cielo); u.uEspuma.value.set(t.espuma);
    this.mar.peana.material.color.set(t.peana); this.mar.sombra.material.opacity = t.sombra; this.render.toneMappingExposure = t.expo;
    this.entorno?.dispose(); this.entorno = this.crearEntorno(t); this.escena.environment = this.entorno.texture; this.escena.environmentIntensity = t.env;
    // De noche se encienden las luces de navegación y los portillos.
    const emitir = (o, i, col) => { const m = o.material; if (col) m.emissive.set(col); m.emissiveIntensity = i; if (o.userData.base) { o.userData.base.emi = m.emissive.clone(); o.userData.base.emiI = i; } };
    for (const g of this.piezas.get('luces') ?? []) g.traverse(o => { if (o.isMesh && o.userData.mat?.startsWith('luz')) emitir(o, t.luces); });
    for (const g of this.piezas.get('casco') ?? []) g.traverse(o => { if (o.isMesh && o.userData.mat === 'vidrio') emitir(o, oscuro ? 2.2 : 0, '#ffcf87'); });
    this.halos ??= this.crearHalos(); for (const h of this.halos) { h.material.opacity = oscuro ? 0.95 : 0.35; h.scale.setScalar(oscuro ? h.userData.r : h.userData.r * 0.45); }
    this.sucio = true;
  }

  // Resplandor de las luces de navegación.
  crearHalos() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    return [['#ff3426', 23, 14.6, -7.3, 6], ['#19f08a', 23, 14.6, 7.3, 6], ['#fff1cf', 11.4, 28.8, 0.5, 6], ['#fff1cf', 24.8, 15.4, 0.3, 4.5], ['#fff1cf', -71, 5.4, 0, 5]].map(([col, x, y, z, r]) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); s.userData.r = r; s.raycast = () => {}; s.renderOrder = 15; this.buque.add(s); return s;
    });
  }

  // Un cielo sencillo para que el metal y los cristales tengan algo que reflejar.
  crearEntorno(t) {
    const e = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.render);
    const luz = (col, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
    e.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: new THREE.Color(t.cielo).multiplyScalar(0.75) })));
    const suelo = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: t.hondo })); suelo.rotation.x = -Math.PI / 2; suelo.position.y = -3; e.add(suelo);
    luz('#ffffff', 4, 26, 10, [10, 30, 22]); luz('#ffffff', 2, 12, 18, [-34, 12, 10]); luz('#dfeef0', 1.6, 20, 12, [30, 10, -26]);
    const rt = pm.fromScene(e, 0.03); pm.dispose(); e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return rt;
  }

  medir() {
    const p = this.lienzo.parentElement, w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.render.setPixelRatio(Math.min(devicePixelRatio || 1, w < 720 ? 1.75 : 2)); this.render.setSize(w, h, false);
    this.ancho = w; this.alto = h; this.camara.aspect = w / h; this.margen(this.margenArriba ?? 0);
  }
  // Baja el centro de la imagen para dejar sitio a los instrumentos de arriba.
  margen(px) { this.margenArriba = px; this.camara.setViewOffset(this.ancho, this.alto, 0, -px / 2, this.ancho, this.alto); this.camara.updateProjectionMatrix(); }

  // En pantallas estrechas hay que alejarse para que quepan los 142 m.
  ajustar(pos, mira) {
    const k = Math.max(0.68, Math.min(2.8, 1.42 / this.camara.aspect)), m = new THREE.Vector3(...mira);
    return [new THREE.Vector3(...pos).sub(m).multiplyScalar(k).add(m), m];
  }
  volar(pos, mira, s = 1.2) {
    const [p, m] = [pos, mira].map(v => v.isVector3 ? v.clone() : new THREE.Vector3(...v));
    if (this.calma || s === 0) { this.camara.position.copy(p); this.control.target.copy(m); this.control.update(); this.vuelo = null; return; }
    this.vuelo = { t: 0, s, p0: this.camara.position.clone(), m0: this.control.target.clone(), p, m };
  }
  vista(nombre, s = 1.4) { const v = VISTAS[nombre]; this.corteMeta = v.corte; if (this.calma || s === 0) this.corte = v.corte; this.volar(...this.ajustar(v.pos, v.mira), s); this.vistaActual = nombre; }
  abrir(si) { this.corteMeta = si ? 1 : 0; if (this.calma) this.corte = this.corteMeta; }

  fotograma() {
    const dt = Math.min(0.05, this.reloj.update().getDelta()), mov = this.calma ? 0 : dt; this.t += mov;
    const suave = x => x * x * (3 - 2 * x);
    if (this.vuelo) {
      const v = this.vuelo; v.t = Math.min(1, v.t + dt / v.s); const k = suave(v.t);
      this.camara.position.lerpVectors(v.p0, v.p, k); this.control.target.lerpVectors(v.m0, v.m, k); if (v.t === 1) this.vuelo = null;
    }
    this.control.update();
    if (this.corte !== this.corteMeta) { const d = Math.sign(this.corteMeta - this.corte) * dt / 1.3; this.corte = Math.abs(this.corteMeta - this.corte) <= Math.abs(d) ? this.corteMeta : this.corte + d; this.sucio = true; }
    const k = suave(this.corte), zc = this.corte === 0 ? 40 : 11 + (Z_CORTE - 11) * k;
    this.planoLocal.constant = zc;
    this.mar.u.uFrente.value = BLOQUE.z + (Z_CORTE - BLOQUE.z) * k;
    this.interior.visible = this.corte > 0.02; this.corteGrupo.visible = this.corte > 0.97;
    this.frente.intensity = this.frenteBase * (0.12 + 0.88 * k) * (1 - 0.8 * this.apagon);
    this.hemis.intensity = this.hemisBase * (1 - 0.45 * this.apagon * k);

    // Postura del buque: olas suaves más lo que diga el simulador
    const p = this.postura, t = this.t, ola = this.mar.u.uOla.value, b = this.buque;
    b.position.y = -p.inmersion + 0.06 * ola * Math.sin(t * 0.7);
    b.rotation.x = p.escora * Math.PI / 180 + 0.006 * ola * Math.sin(t * 0.55);
    b.rotation.z = -p.asiento / BUQUE.esloraFlotacion + 0.0016 * ola * Math.sin(t * 0.8 + 1);
    b.updateMatrixWorld();
    this.plano.copy(this.planoLocal).applyMatrix4(b.matrixWorld);
    this.mar.u.uInv.value.copy(b.matrixWorld).invert(); this.mar.u.uT.value = t; this.mar.u.uVel.value = p.velocidad;
    const g = this.giratorios, rpm = p.velocidad / 28 * 9;
    g.radar.rotation.y -= mov * 2.4; g.rotor.rotation.y += mov * (this.rotorEnMarcha ?? 0); g.heliceE.rotation.x += mov * rpm; g.heliceB.rotation.x -= mov * rpm;

    for (const fn of this.alPintar) fn(dt, this.t);
    if (this.sucio) { this.render.shadowMap.needsUpdate = true; this.sucio = false; }
    this.render.render(this.escena, this.camara);
  }
  empezar() { this.render.setAnimationLoop(() => this.fotograma()); }
  parar() { this.render.setAnimationLoop(null); }
}
