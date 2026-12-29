// El mar como un bloque de resina, igual que en un diorama: se ve la parte sumergida del buque
// y, en la vista interior, el bloque se corta por el mismo plano que el casco.
import * as THREE from 'three';
import { GLSL_CASCO } from './casco.js';

export const BLOQUE = { x: 98, z: 33, fondo: -11 };

const comun = /* glsl */`
  uniform float uT, uFrente, uVel, uHundido, uOla;
  ${GLSL_CASCO}
  float ola(vec2 p){
    return uOla*(.20*sin(p.x*.16+uT*.8) + .13*sin(p.x*.09-p.y*.21+uT*.6) + .08*sin(p.x*.33+p.y*.27+uT*1.3) + .04*sin(p.y*.61-uT*1.1));
  }
  float azar(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(azar(i),azar(i+vec2(1,0)),f.x), mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x), f.y); }
`;

export function crearMar() {
  const u = {
    uT: { value: 0 }, uFrente: { value: BLOQUE.z }, uVel: { value: 0 }, uHundido: { value: 0 }, uOla: { value: 1 },
    uSomero: { value: new THREE.Color('#3f9c9b') }, uHondo: { value: new THREE.Color('#0f5560') }, uCielo: { value: new THREE.Color('#e8f0ec') }, uEspuma: { value: new THREE.Color('#ffffff') },
    uInv: { value: new THREE.Matrix4() },
  };
  const grupo = new THREE.Group(); grupo.name = 'mar';

  const sup = new THREE.PlaneGeometry(BLOQUE.x * 2, 1, 200, 64); sup.rotateX(-Math.PI / 2); // z local de -0,5 a 0,5
  const mSup = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: comun + /* glsl */`
      varying vec3 vP; varying vec3 vN;
      void main(){
        vec3 p = position; p.z = mix(-${BLOQUE.z.toFixed(1)}, uFrente, position.z + .5);
        p.y = ola(p.xz);
        float e=.4; vN = normalize(vec3(ola(p.xz-vec2(e,0))-ola(p.xz+vec2(e,0)), 2.*e, ola(p.xz-vec2(0,e))-ola(p.xz+vec2(0,e))));
        vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: comun + /* glsl */`
      uniform vec3 uSomero, uHondo, uCielo, uEspuma; uniform mat4 uInv; varying vec3 vP; varying vec3 vN;
      void main(){
        vec3 b = (uInv * vec4(vP,1.)).xyz;
        float media = mangaFlot(b.x);
        float d = abs(b.z) - media;                      // distancia al costado
        if (media > 0. && d < -.12) discard;             // dentro del buque no hay mar
        vec3 v = normalize(cameraPosition - vP);
        vec2 q = vec2(vP.x*.55, vP.z*1.15);
        float r1 = ruido(q*1.3+uT*.5)*.5 + ruido(q*3.1-uT*.7)*.3 + ruido(q*6.7+uT*.9)*.2;
        vec3 n = normalize(vN + vec3(r1-.5, 0., ruido(q.yx*2.3-uT*.5)-.5)*.42);
        float fr = pow(1.-max(0.,abs(dot(n,v))), 3.2);
        vec3 c = mix(uHondo, uSomero, .30 + .8*vP.y + .30*ruido(vP.xz*.05+uT*.03) + .22*(r1-.5));
        c += uCielo * pow(max(0., r1-.62), 1.5) * .9;
        c = mix(c, uCielo, fr*.62);
        float k = uVel/28.;
        // espuma pegada al casco, bigotes de proa y estela
        float esp = 0.;
        if (media > 0.) esp = smoothstep(.55+1.3*k, 0., d) * (.35+.65*k) * smoothstep(.25,.7, ruido(vec2(b.x*.55+uT*(1.5+uVel*.25), b.z*1.6)));
        float popa = -70. - b.x;
        if (popa > 0.) { float an = 7.+popa*.1; esp += k*1.3*smoothstep(an, an*.35, abs(b.z))*exp(-popa*.035)*smoothstep(.32,.72, ruido(vec2(b.x*.35+uT*(1.5+uVel*.3), b.z*.8))); }
        float bg = 62.-b.x;
        if (bg > 0.) { float w = abs(abs(b.z)-(1.5+bg*.34)); esp += k*k*1.2*smoothstep(1.4,0.,w)*exp(-bg*.02)*smoothstep(.3,.75, ruido(vec2(b.x*.5+uT*(1.+uVel*.25), b.z))); }
        c = mix(c, uEspuma, clamp(esp,0.,.92));
        gl_FragColor = vec4(c, clamp(.66 + fr*.25 + esp*.4, 0., .97));
        #include <colorspace_fragment>
      }`,
  });
  const superficie = new THREE.Mesh(sup, mSup); superficie.renderOrder = 5; superficie.frustumCulled = false;
  grupo.add(superficie);

  // Paredes del bloque: frente, fondo y los dos extremos
  const mPared = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.FrontSide,
    vertexShader: comun + /* glsl */`
      attribute float aTipo; varying vec3 vP; varying float vTipo;
      void main(){
        vec3 p = position; p.z = p.z < 0. ? -${BLOQUE.z.toFixed(1)} : uFrente;
        if (p.y > -.5) p.y = ola(p.xz);
        vP = p; vTipo = aTipo; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: comun + /* glsl */`
      uniform vec3 uSomero, uHondo, uCielo; uniform mat4 uInv; varying vec3 vP; varying float vTipo;
      void main(){
        if (vTipo > .5) { vec3 b = (uInv * vec4(vP,1.)).xyz; if (b.x > -70.4 && b.x < rodaBaja(b.y) && b.y > quilla(b.x) && abs(b.z) < 9.) discard; }
        float h = clamp(-vP.y/11., 0., 1.);
        vec3 c = mix(uSomero, uHondo, pow(h,.7));
        c = mix(c, uCielo, smoothstep(.022, .0, h)*.6);
        gl_FragColor = vec4(c, mix(.42, .74, h));
        #include <colorspace_fragment>
      }`,
  });
  const lado = (a, b, tipo) => { // tira vertical entre dos puntos (x, signo de z)
    const n = 120, pos = [], idx = [], t = [];
    for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; pos.push(x, BLOQUE.fondo, z, x, 0, z); t.push(tipo, tipo); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute(t, 1)); g.setIndex(idx); return g;
  };
  const X = BLOQUE.x;
  const extremo = s => { const g = lado([s * X, s > 0 ? 1 : -1], [s * X, s > 0 ? 1 : -1], 0); // se rehace como dos esquinas
    const pos = [s * X, BLOQUE.fondo, s, s * X, 0, s, s * X, BLOQUE.fondo, -s, s * X, 0, -s]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute([0, 0, 0, 0], 1)); g.setIndex([0, 2, 1, 2, 3, 1]); return g; };
  for (const [g, o] of [[lado([-X, 1], [X, 1], 1), 7], [lado([X, -1], [-X, -1], 0), 3], [extremo(1), 6], [extremo(-1), 6]]) {
    const m = new THREE.Mesh(g, mPared); m.renderOrder = o; m.frustumCulled = false; grupo.add(m);
  }

  // Peana
  const peana = new THREE.Mesh(new THREE.BoxGeometry(X * 2 + 5, 2.6, BLOQUE.z * 2 + 5), new THREE.MeshStandardMaterial({ color: '#123b40', roughness: 0.55 }));
  peana.position.y = BLOQUE.fondo - 1.32; peana.receiveShadow = true; peana.name = 'peana'; grupo.add(peana);
  const chapa = new THREE.Mesh(new THREE.PlaneGeometry(46, 2.0), new THREE.MeshStandardMaterial({ map: letrero(), roughness: 0.35, metalness: 0.5 }));
  chapa.position.set(0, BLOQUE.fondo - 1.32, BLOQUE.z + 2.56); grupo.add(chapa);

  // Sombra suave bajo la peana
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d');
  k.filter = 'blur(14px)'; k.fillStyle = 'rgba(0,0,0,.55)'; k.fillRect(34, 30, 188, 68);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(X * 2.75, BLOQUE.z * 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.5 }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = BLOQUE.fondo - 3.2; sombra.renderOrder = -1; grupo.add(sombra);

  return { grupo, u, peana, sombra, altura: (x, z, t, o) => o * (.20 * Math.sin(x * .16 + t * .8) + .13 * Math.sin(x * .09 - z * .21 + t * .6) + .08 * Math.sin(x * .33 + z * .27 + t * 1.3) + .04 * Math.sin(z * .61 - t * 1.1)) };
}

function letrero() {
  const c = document.createElement('canvas'); c.width = 1472; c.height = 64; const k = c.getContext('2d');
  k.fillStyle = '#c9a45c'; k.fillRect(0, 0, 1472, 64); k.fillStyle = '#1c2a2b'; k.font = '700 42px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillText('Fragata Ártabra F-404, un buque que no existe', 736, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
