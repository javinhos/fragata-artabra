// Escenario 3D: cámara, luces, mar, buque y el plano de corte que abre el casco.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/addons/OrbitControls.js';
import { crearCasco } from './casco.js';
import { crearExterior, LUCES, FAROS } from './exterior.js';
import { pared, PORTILLOS } from './superestructura.js';
import { crearInterior, Z_CORTE } from './interior.js';
import { crearMar, BLOQUE, CAPA_REFLEJO } from './mar.js';
import { U } from './sombreado.js';
import { crearTexturas } from './texturas.js';
import { OPCIONES } from './materiales.js';
import { FINO } from './constructor.js';
import { Cielo } from './cielo.js';
import { Posproceso } from './posproceso.js';
import { elegirCalidad, Ritmo } from './calidad.js';
import { BUQUE } from '../datos/locales.js';

const TEMAS = {
  dia:   { agua: '#3a7480', cuerpo: '#12333f', espuma: '#eef4f3', aguaLuz: 1, sol: '#fff0d9', solI: 4.6, cielo: '#e8f1f4', cieloI: 0.12, sueloH: '#5f7470', frente: 0.9, env: 1.1, expo: 1.4, luces: 1.2, peana: '#1b2a2d', sombra: 0.42, resplandor: 0.05 },
  noche: { agua: '#1c5a63', cuerpo: '#0b2c34', espuma: '#a9bccb', aguaLuz: 0.16, sol: '#b9d0ff', solI: 0.62, cielo: '#6f9aa6', cieloI: 0.3, sueloH: '#24465a', frente: 0.75, env: 0.22, expo: 1.8, luces: 5, peana: '#0a1719', sombra: 0.8, resplandor: 0.22 },
};

export const VISTAS = {
  exterior: { pos: [104, 42, 140], mira: [3, 4, 0], corte: 0 },
  interior: { pos: [12, 30, 186], mira: [0, 6, 0], corte: 1 },
  cubierta: { pos: [-8, 172, 62], mira: [0, 5, 0], corte: 0 },
  agua:     { pos: [-116, -5, 84], mira: [-30, -1, 0], corte: 0 },
};

const suave = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const REFLEJADAS = new Set(['casco', 'puente', 'mastil', 'chimenea', 'hangar', 'radar-aire']);

export class Mundo {
  constructor(lienzo, { oscuro = false, calma = false } = {}) {
    this.lienzo = lienzo; this.calma = calma;
    const r = this.render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    r.localClippingEnabled = true; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.CustomToneMapping;
    const cal = this.calidad = elegirCalidad(r.getContext()); OPCIONES.detalle = cal.detalle; FINO.nivel = cal.detalle; crearTexturas(r, cal.media);
    this.pos = this.efectos = cal.efectos ? new Posproceso(r) : null;
    this.ritmo = new Ritmo(cal.nombre); this.escala = 1;
    this.escena = new THREE.Scene();
    this.camara = new THREE.PerspectiveCamera(32, 1, 1, 1400); this.camara.position.set(...VISTAS.exterior.pos);
    const c = this.control = new OrbitControls(this.camara, lienzo);
    c.enableDamping = true; c.dampingFactor = 0.08; c.minDistance = 9; c.maxDistance = 420; c.maxPolarAngle = 1.72; c.target.set(...VISTAS.exterior.mira); c.zoomSpeed = 0.8; c.rotateSpeed = 0.65;
    c.addEventListener('start', () => { this.vuelo = null; });

    // Luces
    this.sol = new THREE.DirectionalLight(); this.sol.position.set(92, 95, 60); this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(cal.sombra, cal.sombra); Object.assign(this.sol.shadow.camera, { left: -86, right: 86, top: 52, bottom: -52, near: 20, far: 280 }); this.sol.shadow.bias = cal.detalle ? -0.0002 : -0.0006; this.sol.shadow.normalBias = 0.05; this.sol.shadow.radius = 1.8; // con más margen, la luz se colaba 15 cm por debajo de lo que toca al casco
    this.hemis = new THREE.HemisphereLight(); this.frente = new THREE.DirectionalLight('#fff6e8'); this.frente.position.set(10, 14, 100);
    this.escena.add(this.sol, this.sol.target, this.hemis, this.frente); U.uSol.value.copy(this.sol.position).normalize();
    for (const l of [this.sol, this.hemis, this.frente]) l.layers.enable(CAPA_REFLEJO);
    this.cielo = new Cielo(r, cal.media); this.escena.add(this.cielo.cupula);

    // Buque
    this.buque = new THREE.Group(); this.escena.add(this.buque);
    this.plano = new THREE.Plane(); this.planoLocal = new THREE.Plane(new THREE.Vector3(0, 0, -1), 14);
    this.piezas = new Map(); // id -> grupos 3D
    const casco = crearCasco(BUQUE.numeral, BUQUE.nombre), ext = crearExterior(), int = crearInterior();
    this.interior = new THREE.Group(); this.corteGrupo = int.corte;
    for (const g of [casco, ...Object.values(ext)]) this.buque.add(g);
    for (const g of Object.values(int)) this.interior.add(g);
    this.buque.add(this.interior);
    this.buque.traverse(o => {
      if (!o.isMesh) return;
      if (o.userData.corta) { o.material.clippingPlanes = [this.plano]; o.material.clipShadows = true; }
    });
    // En el agua solo se reflejan las formas grandes; lo menudo no se distinguiría.
    for (const g of [casco, ...Object.values(ext)]) g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.calco && !o.userData.soloAbierto && !o.userData.menudo && REFLEJADAS.has(o.userData.pieza)) o.layers.enable(CAPA_REFLEJO); });
    // Lo que está dentro del casco pero pertenece a una pieza de fuera solo se dibuja con el casco abierto.
    this.soloAbierto = []; this.buque.traverse(o => { if (o.userData.soloAbierto) this.soloAbierto.push(o); });
    for (const g of [casco, ...Object.values(ext), ...Object.values(int)]) { const id = g.userData.pieza; if (id) (this.piezas.get(id) ?? this.piezas.set(id, []).get(id)).push(g); }
    FAROS.slice(0, U.uFaro.value.length).forEach(({ pos, alcance, color, fuerza }, i) => { U.uFaro.value[i].set(...pos, alcance); U.uFaroCol.value[i].set(color).multiplyScalar(fuerza); });
    this.giratorios = { radar: this.buque.getObjectByName('giro-radar'), rotor: this.buque.getObjectByName('rotor'), cola: this.buque.getObjectByName('rotor-cola'), heliceE: this.buque.getObjectByName('heliceE'), heliceB: this.buque.getObjectByName('heliceB') };
    this.postura = { inmersion: 0, escora: 0, asiento: 0, velocidad: 15 };

    this.mar = crearMar(cal); this.escena.add(this.mar.grupo);
    this.apagon = 0; this.corte = 0; this.corteMeta = 0; this.vuelo = null; this.t = 0; this.alPintar = [];
    this.tema(oscuro);
    this.reloj = new THREE.Timer();
    new ResizeObserver(() => this.medir()).observe(lienzo.parentElement);
    this.medir();
  }

  // Trae el cielo del tema. Hay que esperarla una vez antes de enseñar el buque.
  async cargar() { await this.cielo.cargar(this.oscuro); this.tema(this.oscuro); await this.calentar(); }
  // Prepara todos los sombreadores a la vez. De uno en uno, según se van usando, la carga tarda el triple y el casco da un tirón al abrirse.
  async calentar(pos = this.pos) {
    const r = this.render, nada = new THREE.Scene(), mallas = [[], []];
    this.escena.traverse(o => { if (o.material) mallas[o.material.clippingPlanes?.length ? 1 : 0].push(o); });
    r.setRenderTarget(pos?.rt ?? null); // el mismo material se compila distinto si pinta en la pantalla o para los efectos
    mallas.forEach((lista, planos) => {
      r.clippingPlanes = planos ? [this.plano] : []; r.render(nada, this.camara); // three solo cuenta los planos de corte al dibujar: se dibuja una escena vacía
      r.compile({ traverse: f => lista.forEach(f), traverseVisible() {} }, this.camara, this.escena);
    });
    r.clippingPlanes = []; r.setRenderTarget(null); pos?.calentar();
    // Con tope: en un aparato saturado la espera no se acababa nunca. Pasado ese tiempo se entra igual, y lo que falte se termina al dibujarlo.
    for (const tope = performance.now() + 5000; performance.now() < tope && !r.info.programs.every(p => p.isReady());) await new Promise(k => setTimeout(k, 15));
  }

  tema(oscuro) {
    const t = TEMAS[oscuro ? 'noche' : 'dia']; this.oscuro = oscuro;
    this.escena.environment = this.cielo.poner(oscuro); this.escena.environmentIntensity = t.env;
    if (!this.cielo.tiene(oscuro)) this.cielo.cargar(oscuro).then(f => { if (f && this.oscuro === oscuro) { this.escena.environment = this.cielo.poner(oscuro); this.sucio = true; } });
    this.sol.color.set(t.sol); this.sol.intensity = t.solI; this.hemis.color.set(t.cielo); this.hemis.groundColor.set(t.sueloH); this.hemisBase = t.cieloI; this.frenteBase = t.frente;
    const u = this.mar.u; u.uAguaCol.value.set(t.agua); u.uCuerpo.value.set(t.cuerpo); u.uEspuma.value.set(t.espuma); u.uAguaLuz.value = t.aguaLuz; u.uSolCol.value.set(t.sol).multiplyScalar(t.solI / 4.6); U.uNoche.value = oscuro ? 1 : 0; this.mar.chapa.material.emissiveIntensity = oscuro ? 0.09 : 0;
    // La sombra de la peana, negra de noche: el suelo es tan oscuro que su tono azulado lo aclaraba.
    this.mar.peana.material.color.set(t.peana); this.mar.sombra.material.opacity = t.sombra; this.mar.sombra.material.color.set(oscuro ? '#000000' : '#ffffff'); this.render.toneMappingExposure = t.expo; if (this.efectos) this.efectos.revelado.uniforms.uResplandor.value = t.resplandor;
    // De noche se encienden las luces de navegación y los portillos.
    const emitir = (o, i, col) => { const m = o.material; if (col) m.emissive.set(col); m.emissiveIntensity = i; if (o.userData.base) { o.userData.base.emi = m.emissive.clone(); o.userData.base.emiI = i; } };
    for (const g of this.piezas.get('luces') ?? []) g.traverse(o => { if (o.isMesh && o.userData.mat?.startsWith('luz')) emitir(o, t.luces); });
    for (const g of this.piezas.get('casco') ?? []) g.traverse(o => { if (o.isMesh && o.userData.mat === 'vidrio') emitir(o, oscuro ? 2.2 : 0, '#ffcf87'); });
    for (const g of this.piezas.get('puente') ?? []) g.traverse(o => { if (o.isMesh && o.userData.mat === 'vidrio') emitir(o, oscuro ? 1 : 0, '#ffffff'); }); // de noche se ve dentro una luz baja y las pantallas
    for (const g of this.piezas.get('hangar') ?? []) g.traverse(o => { if (o.isMesh && o.userData.mat === 'vidrio') emitir(o, oscuro ? 0.5 : 0, '#d9a25c'); }); // la cabina desde la que se guía al helicóptero
    // Faroles y focos repartidos por el buque: apagados de día, encendidos de noche.
    this.buque.traverse(o => { if (o.isMesh && o.userData.mat === 'luzBlanca' && o.userData.pieza && o.userData.pieza !== 'luces') emitir(o, oscuro ? 3.2 : 0.12); });
    this.halos ??= this.crearHalos(); for (const h of this.halos) { h.userData.fuerza = oscuro ? 0.8 : 0.3; h.scale.setScalar(oscuro ? h.userData.r : h.userData.r * 0.45); }
    this.portillos ??= this.crearPortillos(); this.portillos.visible = oscuro;
    this.sucio = true;
  }

  // Resplandor de las luces de navegación. Sin efectos de imagen, cada capa se revela por separado: esta se suma ya revelada y con el borde más suave, o de noche se apagaría.
  crearHalos() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [r, a] of [[0, 1], [0.06, 0.55], [0.16, 0.13], [0.45, 0.02], [1, 0]]) g.addColorStop(r, `rgba(255,255,255,${this.calidad.efectos ? a : a ** 0.55})`); k.fillStyle = g; k.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    // Cada luz se ve solo desde su sector: las de tope y las de costado, por la proa y los costados (la roja, por babor); la de alcance, por la popa.
    const delante = d => suave((d.x + 0.42) / 0.08), banda = l => d => delante(d) * suave((d.z * l + 0.03) / 0.08);
    return [['#ff3426', 23, 14.6, -7.6, 6, banda(-1)], ['#19f08a', 23, 14.6, 7.6, 6, banda(1)], ['#fff1cf', 11.56, 28.8, 0, 6, delante], ['#fff1cf', 24.8, 15.4, 0.3, 4.5, delante], ['#fff1cf', -71, 5.4, 0, 5, d => 1 - delante(d)]].map(([col, x, y, z, r, sector]) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); Object.assign(s.userData, { r, sector }); s.raycast = () => {}; s.renderOrder = 15; this.buque.add(s); return s;
    });
  }

  // La claridad que sale por los portillos, los faroles y los focos y mancha lo que tienen alrededor.
  crearPortillos() {
    const m = new THREE.MeshBasicMaterial({ map: this.halos[0].material.map, toneMapped: false, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: [this.plano] });
    const sitios = [...PORTILLOS.map(({ lado, x, y }) => ({ marco: pared('bloque', lado)(x, y, 0.12), radio: 2.1 })), ...LUCES], esc = new THREE.Matrix4();
    const p = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), m, sitios.length); sitios.forEach(({ marco, radio, color = '#ffb866' }, i) => { p.setMatrixAt(i, marco.clone().multiply(esc.makeScale(radio, radio, 1))); p.setColorAt(i, new THREE.Color(color)); });
    p.raycast = () => {}; p.renderOrder = 14; this.buque.add(p); return p;
  }

  medir() {
    const p = this.lienzo.parentElement, w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.render.setPixelRatio(Math.min(devicePixelRatio || 1, this.calidad.maxPx) * this.escala); this.render.setSize(w, h, false);
    const px = this.render.getPixelRatio(); this.pos?.medir(Math.round(w * px), Math.round(h * px));
    U.uPx.value = 2 * Math.tan(this.camara.fov * Math.PI / 360) / (h * px);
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
  // Con k menor que 1 se acerca; con k mayor, se aleja.
  acercar(k) { const c = this.control, v = this.camara.position.clone().sub(c.target), l = Math.max(c.minDistance, Math.min(c.maxDistance, v.length() * k)); this.volar(c.target.clone().add(v.setLength(l)), c.target.clone(), 0.35); }
  abrir(si) { this.corteMeta = si ? 1 : 0; if (this.calma) this.corte = this.corteMeta; }

  fotograma() {
    const dt = Math.min(0.05, this.reloj.update().getDelta()), mov = this.calma ? 0 : dt; this.t += mov;
    if (this.vuelo) {
      const v = this.vuelo; v.t = Math.min(1, v.t + dt / v.s); const k = suave(v.t);
      this.camara.position.lerpVectors(v.p0, v.p, k); this.control.target.lerpVectors(v.m0, v.m, k); if (v.t === 1) this.vuelo = null;
    }
    this.control.update();
    if (this.corte !== this.corteMeta) { const d = Math.sign(this.corteMeta - this.corte) * dt / 1.3; this.corte = Math.abs(this.corteMeta - this.corte) <= Math.abs(d) ? this.corteMeta : this.corte + d; this.sucio = true; }
    const k = suave(this.corte), zc = this.corte === 0 ? 40 : 11 + (Z_CORTE - 11) * k;
    this.planoLocal.constant = zc;
    this.mar.u.uFrente.value = BLOQUE.z + (Z_CORTE - BLOQUE.z) * k;
    this.interior.visible = this.corte > 0.02; for (const o of this.soloAbierto) o.visible = this.interior.visible; this.corteGrupo.visible = this.corte > 0.97;
    this.frente.intensity = this.frenteBase * (0.12 + 0.88 * k) * (1 - 0.8 * this.apagon);
    this.hemis.intensity = this.hemisBase * (1 - 0.45 * this.apagon * k); U.uLampara.value = (this.oscuro ? 0.42 : 0.9) * (1 - 0.92 * this.apagon);

    // Postura del buque: olas suaves más lo que diga el simulador
    const p = this.postura, t = this.t, ola = this.mar.u.uOla.value, b = this.buque;
    b.position.y = -p.inmersion + 0.06 * ola * Math.sin(t * 0.7);
    b.rotation.x = p.escora * Math.PI / 180 + 0.006 * ola * Math.sin(t * 0.55);
    b.rotation.z = -p.asiento / BUQUE.esloraFlotacion + 0.0016 * ola * Math.sin(t * 0.8 + 1);
    b.updateMatrixWorld();
    this.plano.copy(this.planoLocal).applyMatrix4(b.matrixWorld);
    const m = this.mar.u; m.uBuque.value.copy(b.matrixWorld); m.uInv.value.copy(b.matrixWorld).invert(); U.uT.value = t; m.uVel.value = p.velocidad; m.uAvance.value += mov * p.velocidad * 0.514; // metros de mar recorridos
    const g = this.giratorios, rpm = p.velocidad / 28 * 9;
    g.radar.rotation.y -= mov * 2.4; g.rotor.rotation.y += mov * (this.rotorEnMarcha ?? 0); g.heliceE.rotation.x += mov * rpm; g.heliceB.rotation.x -= mov * rpm;

    const ojo = this.camara.position.clone().applyMatrix4(m.uInv.value), d = new THREE.Vector3();
    for (const h of this.halos) { d.subVectors(ojo, h.position).setY(0).normalize(); h.material.opacity = h.userData.fuerza * h.userData.sector(d); }
    for (const fn of this.alPintar) fn(dt, this.t);
    if (this.sucio) { this.render.shadowMap.needsUpdate = true; this.sucio = false; }
    this.dibujar();
  }
  // En el mapa del código no hay agua ni cielo: se dibuja sin efectos.
  dibujar() {
    const buque = this.buque.visible, c = this.camara.position, dentro = c.y < 0 && Math.abs(c.x) < BLOQUE.x && Math.abs(c.z) < BLOQUE.z; this.cielo.cupula.visible = buque; this.render.setClearColor(this.oscuro ? '#0b1c20' : '#e7ebe7', 1);
    // Bajo el agua y con el casco abierto el agua es más clara, para que se vea lo que se está explicando.
    U.uTurbio.value = dentro ? 0.5 : 1 - 0.2 * this.corte;
    if (!this.pos || !buque) { this.render.render(this.escena, this.camara); return; }
    // El primer fotograma va sin reflejo: hasta que se dibuja el buque no existe el mapa de sombras.
    this.mar.reflejar(this.render, this.escena, this.camara, this.pos.w, this.pos.h, this.corte < 0.5 && !!this.sol.shadow.map); this.pos.dibujar(this.escena, this.camara);
  }
  empezar() {
    let antes = 0; this.ritmo.reiniciar(45);
    this.render.setAnimationLoop(ahora => { const paso = antes && this.buque.visible && !this.calidad.forzada ? this.ritmo.mirar((ahora - antes) / 1000) : null; antes = ahora; if (paso) this.aflojar(paso); this.fotograma(); });
  }
  // Cambia de escalón de calidad sin volver a cargar nada: nitidez y efectos de imagen. Mientras se preparan los sombreadores nuevos se sigue dibujando como antes.
  async aflojar({ escala, efectos }) {
    const pos = efectos ? this.efectos : null, turno = this.turno = (this.turno ?? 0) + 1;
    if (pos !== this.pos) { await this.calentar(pos); if (turno !== this.turno) return; }
    this.escala = escala; this.pos = pos; if (!pos) this.mar.u.uHayReflejo.value = 0; this.medir();
  }
  parar() { this.render.setAnimationLoop(null); }
}
