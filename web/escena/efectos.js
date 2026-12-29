// Lo que el simulador hace ver en el modelo: llamas, humo, agua dentro del casco,
// luces que se apagan, escora y datos corriendo por la fibra.
import * as THREE from 'three';
import { COMPARTIMENTOS, LOCALES, LOCAL } from '../datos/locales.js';
import { volumenComp, mediaManga } from './casco.js';
import { Z_CORTE, rutaAnillo } from './interior.js';

const AZAR = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Efectos {
  constructor(mundo) {
    this.mundo = mundo; this.grupo = new THREE.Group(); mundo.buque.add(this.grupo); this.grupo.visible = false;
    this.estado = null; this.veFibra = false;

    // Agua en los compartimentos
    this.agua = COMPARTIMENTOS.map(c => {
      const nivel = new THREE.Plane(new THREE.Vector3(0, -1, 0), -9), mundoNivel = new THREE.Plane();
      const mat = new THREE.MeshStandardMaterial({ color: '#1b87a8', transparent: true, opacity: 0.62, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [mundo.plano, mundoNivel] });
      const v = new THREE.Mesh(volumenComp(c.x0, c.x1), mat); v.renderOrder = 8; v.raycast = () => {};
      const tapa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#5cc0d6', transparent: true, opacity: 0.75, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false })); tapa.rotation.x = -Math.PI / 2; tapa.renderOrder = 9; tapa.raycast = () => {};
      const frente = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#1f93b3', transparent: true, opacity: 0.45, depthWrite: false })); frente.renderOrder = 10; frente.raycast = () => {};
      v.visible = tapa.visible = frente.visible = false; this.grupo.add(v, tapa, frente);
      return { c, v, tapa, frente, nivel, mundoNivel, y: -9 };
    });

    // Fuegos: un conjunto de partículas por local, creado la primera vez que hace falta
    this.fuegos = new Map(); this.tiempo = { value: 0 };
    this.luces = [0, 1].map(() => { const l = new THREE.PointLight('#ff7a22', 0, 15, 1.4); this.grupo.add(l); return l; });

    // Datos por la fibra
    this.rutas = rutaAnillo().map(r => { const c = new THREE.CurvePath(), p = r.puntos.map(q => new THREE.Vector3(...q)); for (let i = 1; i < p.length; i++) c.add(new THREE.LineCurve3(p[i - 1], p[i])); return { id: r.id, c, largo: c.getLength() }; });
    this.paquetes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 60); this.paquetes.raycast = () => {}; this.paquetes.frustumCulled = false;
    this.red = new THREE.Group(); this.red.add(this.paquetes); mundo.buque.add(this.red);
    this.cortes = new Map(this.rutas.map(r => { const m = new THREE.Group(), p = r.c.getPoint(0.5); for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: '#e02d22' })); q.rotation.z = s * Math.PI / 4; q.raycast = () => {}; m.add(q); } m.position.copy(p); m.position.z += 0.3; m.visible = false; this.red.add(m); return [r.id, m]; }));
    mundo.alPintar.push((dt, t) => this.fotograma(dt, t));
  }

  crearFuego(l) {
    const N = 90, pos = new Float32Array(N * 3), sem = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { pos[i * 3] = l.x0 + 1.5 + AZAR(i + l.x0) * (l.x1 - l.x0 - 3); pos[i * 3 + 1] = l.y0 + 0.4; pos[i * 3 + 2] = -5.5 + AZAR(i * 3.3) * 5.7; sem[i * 2] = AZAR(i * 7.7); sem[i * 2 + 1] = AZAR(i * 1.9); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSem', new THREE.BufferAttribute(sem, 2));
    const u = { uT: this.tiempo, uQ: { value: 0 }, uHumo: { value: 0 }, uAlto: { value: l.y1 - l.y0 }, uPx: { value: 1 }, uTipo: { value: 0 }, uFuera: { value: 0 }, uTecho: { value: (l.comp ? (l.x0 >= 3 && l.x1 <= 31 ? 12 : l.x0 >= -40 && l.x1 <= 3 ? 10 : 6.5) : l.y1) } };
    const vs = /* glsl */`
      uniform float uT,uQ,uHumo,uAlto,uPx,uTipo,uFuera,uTecho; attribute vec2 aSem; varying float vA; varying float vV; varying float vS;
      void main(){
        vec3 p = position; vS = aSem.x; float s;
        if (uTipo < .5) { float v = fract(uT*(.55+aSem.y*.6)+aSem.x); vV=v; p.y += v*min(uAlto*.85, 1.2+uQ*uAlto); p.x += sin(uT*3.+aSem.x*30.)*.25*v; s = (1.5+aSem.y*1.6)*(1.-v*.55)*(.35+uQ); vA = step(aSem.y, .15+uQ)*(1.-v*v); }
        else if (uFuera < .5) { float v = fract(uT*(.10+aSem.y*.08)+aSem.x); vV=v; p.y += min(uAlto*.92, v*uAlto*1.6); p.x += sin(uT*.6+aSem.x*20.)*1.2; s = 3.2+aSem.y*2.2; vA = uHumo*.5*smoothstep(0.,.2,v)*smoothstep(1.,.8,v); }
        else { float v = fract(uT*(.05+aSem.y*.035)+aSem.x); vV=v; p.y = uTecho + v*26.; p.x = mix(p.x, p.x-24.*v, v); p.z = p.z*.6 + sin(uT*.4+aSem.x*20.)*2.*v; s = 2.5+v*9.; vA = uHumo*.42*smoothstep(0.,.08,v)*(1.-v); }
        vec4 m = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = s*uPx/-m.z;
      }`;
    const fs = /* glsl */`
      uniform float uTipo; varying float vA; varying float vV; varying float vS;
      void main(){
        float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,.15,d)*vA; if (a < .01) discard;
        vec3 c = uTipo < .5 ? mix(vec3(1.,.83,.32), vec3(.93,.23,.05), clamp(vV*1.3+d*.35,0.,1.)) : vec3(.17+.08*vS);
        gl_FragColor = vec4(c, a*(uTipo<.5 ? .92 : 1.));
      }`;
    const hacer = tipo => { const uu = { ...u, uTipo: { value: tipo } }; const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: uu, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false })); p.frustumCulled = false; p.renderOrder = tipo ? 12 : 11; p.raycast = () => {}; this.grupo.add(p); return p; };
    const f = { l, u, llama: hacer(0), humo: hacer(1) }; this.fuegos.set(l.id, f); return f;
  }

  // Copia lo que necesita del simulador. Con null, el buque vuelve a la normalidad.
  poner(estado) {
    this.estado = estado; this.grupo.visible = !!estado;
    if (!estado) { Object.assign(this.mundo.postura, { inmersion: 0, escora: 0, asiento: 0, velocidad: 15 }); this.mundo.apagon = 0; this.luces.forEach(l => { l.intensity = 0; }); for (const m of this.cortes.values()) m.visible = false; }
  }

  fotograma(dt, t) {
    const m = this.mundo, e = this.estado; this.tiempo.value = t;
    this.red.visible = m.corte > 0.5 && (this.veFibra || !!e);
    if (this.red.visible) {
      const M = new THREE.Matrix4(); let k = 0;
      for (const r of this.rutas) { const vivo = !e || e.red.enlaces[r.id]; this.cortes.get(r.id).visible = !vivo; const n = Math.max(1, Math.round(r.largo / 14)); for (let i = 0; i < n && k < 60; i++) { if (!vivo) continue; const p = r.c.getPointAt(((t * 9 / r.largo) + i / n) % 1); M.makeTranslation(p.x, p.y, p.z + 0.08); this.paquetes.setMatrixAt(k++, M); } }
      this.paquetes.count = k; this.paquetes.instanceMatrix.needsUpdate = true;
    }
    if (!e) return;
    const f = e.flotacion, p = m.postura, s = Math.min(1, dt * 1.6);
    p.inmersion += (f.inmersion - p.inmersion) * s; p.escora += (f.escora - p.escora) * s; p.asiento += (f.asiento - p.asiento) * s; p.velocidad += (e.propulsion.velocidad - p.velocidad) * s;
    const aOscuras = !e.electrica.vivo.proa && !e.electrica.vivo.popa; m.apagon += ((aOscuras ? 1 : 0) - m.apagon) * Math.min(1, dt * 5);

    for (const a of this.agua) {
      const k = f.comps[a.c.id], hay = k.agua > 1; a.v.visible = a.tapa.visible = hay; a.frente.visible = hay && m.corte > 0.9;
      if (!hay) { a.y = -5.1; continue; }
      a.y += (k.nivel - a.y) * s; a.nivel.constant = a.y; a.mundoNivel.copy(a.nivel).applyMatrix4(m.buque.matrixWorld);
      const xm = (a.c.x0 + a.c.x1) / 2, b = mediaManga(xm, Math.min(5.8, a.y)) - 0.2, z1 = Math.min(b, m.planoLocal.constant), ancho = a.c.x1 - a.c.x0 - 0.3;
      a.tapa.position.set(xm, a.y, (z1 - b) / 2); a.tapa.scale.set(ancho, b + z1, 1);
      a.frente.position.set(xm, (a.y - 5.1) / 2, Z_CORTE); a.frente.scale.set(ancho, Math.max(0.01, a.y + 5.1), 1);
    }
    const px = m.alto * m.render.getPixelRatio() / Math.tan(m.camara.fov * Math.PI / 360) / 2; let peor = [];
    for (const l of LOCALES) {
      const x = e.fuego[l.id]; let g = this.fuegos.get(l.id);
      if (!x.arde && x.humo < 0.02) { if (g) g.llama.visible = g.humo.visible = false; continue; }
      g ??= this.crearFuego(l);
      const q = Math.min(1, Math.sqrt(x.q / 3000)); g.u.uQ.value += (q - g.u.uQ.value) * s; g.u.uHumo.value = x.humo; g.u.uPx.value = px; g.u.uFuera.value = m.corte > 0.5 ? 0 : 1;
      g.llama.visible = x.arde && m.corte > 0.5; g.humo.visible = true; if (x.arde) peor.push([x.q, l]);
    }
    peor.sort((a, b) => b[0] - a[0]);
    this.luces.forEach((luz, i) => { const o = peor[i]; const meta = o && m.corte > 0.5 ? (120 + 500 * Math.min(1, o[0] / 3000)) * (0.85 + 0.15 * Math.sin(t * 17 + i) * Math.sin(t * 11.3)) : 0; luz.intensity += (meta - luz.intensity) * Math.min(1, dt * 8); if (o) luz.position.set((o[1].x0 + o[1].x1) / 2, o[1].y0 + 1.6, 0.5); });
  }

  // Dónde poner la etiqueta de un local o de un compartimento.
  static ancla(id) { const l = LOCAL[id]; return [(l.x0 + l.x1) / 2, l.y1 - 0.4, 0.4]; }
}
