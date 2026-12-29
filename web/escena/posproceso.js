// Efectos de imagen de la calidad alta: sombras de contacto, resplandor de las luces y revelado final.
// La sombra de contacto sale de la profundidad ya dibujada: respeta el corte del casco sin redibujar el buque.
import * as THREE from 'three';
import { VERTICE_PANTALLA, pasada, preparar } from './sombreado.js';

const mat = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERTICE_PANTALLA, fragmentShader, ...o });
const LEJOS = /* glsl */`uniform sampler2D tProf; uniform mat4 uInvP; varying vec2 vUv;
  float prof(vec2 u){ return textureLod(tProf, u, 0.).r; }
  vec3 punto(vec2 u){ vec4 p = uInvP*vec4(vec3(u, prof(u))*2.-1., 1.); return p.xyz/p.w; }`;

export class Posproceso {
  constructor(render) {
    this.render = render; const n = () => ({ value: null });
    this.u = { tProf: n(), uInvP: { value: new THREE.Matrix4() }, uEsc: { value: 1 }, uPx: { value: new THREE.Vector2() } };
    this.oclusion = mat({ ...this.u, uFuerza: { value: 1 } }, /* glsl */`${LEJOS} uniform float uEsc; uniform vec2 uPx;
      float capa(vec3 P, vec3 N, float R, int n, float giro){ float px = min(R*uEsc/-P.z, 110.); if (px < 1.2) return 0.; float s = 0.;
        for (int i=0;i<n;i++){ float a = (float(i)+.5)/float(n), g = float(i)*2.399963+giro; vec2 o = vec2(cos(g),sin(g))*(px*sqrt(a)+.6)*uPx; vec3 v = punto(vUv+o)-P; float vv = dot(v,v), vn = dot(v,N)-.0011*-P.z*(.2+R*.18), f = max(R*R-vv,0.)/(R*R); s += f*f*max(vn/sqrt(vv+.0004),0.); }
        return s/float(n)*2.6; }
      void main(){ if (prof(vUv) > .99999) { gl_FragColor = vec4(1.); return; }
        vec3 P = punto(vUv), a = punto(vUv+vec2(uPx.x,0.))-P, b = P-punto(vUv-vec2(uPx.x,0.)), c = punto(vUv+vec2(0.,uPx.y))-P, d = P-punto(vUv-vec2(0.,uPx.y));
        vec3 N = normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(d.z)?c:d)); vec2 q = gl_FragCoord.xy; float giro = 6.28318*fract(52.9829189*fract(dot(q, vec2(.06711056,.00583715))));
        float o = capa(P,N,.55,10,giro)*.75 + capa(P,N,3.2,14,giro+1.7)*.85; gl_FragColor = vec4(clamp(1.-o,0.,1.),0.,0.,1.); }`);
    this.desenfoque = mat({ ...this.u, tAO: n(), uDir: { value: new THREE.Vector2() } }, /* glsl */`${LEJOS} uniform sampler2D tAO; uniform vec2 uDir;
      void main(){ float z = punto(vUv).z, s = 0., w = 0.; for (int i=-3;i<=3;i++){ vec2 u = vUv+uDir*float(i); float dz = abs(punto(u).z-z), k = exp(-float(i*i)*.12)*exp(-dz*dz*40./(1.+z*z*.0006)); s += textureLod(tAO, u, 0.).r*k; w += k; } gl_FragColor = vec4(s/w,0.,0.,1.); }`);
    this.brillo = mat({ tCol: n(), uCorte: { value: 1.4 } }, /* glsl */`uniform sampler2D tCol; uniform float uCorte; varying vec2 vUv; void main(){ vec3 c = texture2D(tCol, vUv).rgb; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(min(c*smoothstep(uCorte, uCorte*2., l), vec3(6.)), 1.); }`);
    this.revelado = mat({ ...this.u, tCol: n(), tAO: n(), tLuz: n(), uAO: { value: 1 }, uResplandor: { value: 0.06 }, uPxA: { value: new THREE.Vector2() } }, /* glsl */`${LEJOS} uniform sampler2D tCol, tAO, tLuz; uniform vec2 uPxA; uniform float uAO, uResplandor;
      void main(){ vec3 c = texture2D(tCol, vUv).rgb; float z = punto(vUv).z, s = 0., w = 0.;
        for (int i=0;i<5;i++){ vec2 u = vUv + (i==0?vec2(0.):i==1?vec2(1,0):i==2?vec2(-1,0):i==3?vec2(0,1):vec2(0,-1))*uPxA*.6; float dz = abs(punto(u).z-z), k = 1./(.02+dz); s += textureLod(tAO, u, 0.).r*k; w += k; }
        // Un cable o un pasamanos no tiene nada cerca que le dé sombra de contacto; con ella saldría a puntos.
        float fino = 0.; for (int i=0;i<4;i++){ vec2 o = (i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(.8,.8):vec2(.8,-.8))*uPxA*1.1; fino = max(fino, step(.35, min(z-punto(vUv+o).z, z-punto(vUv-o).z))); }
        float ao = mix(1., mix(s/w, 1., fino), uAO), l = dot(c, vec3(.2126,.7152,.0722)); ao = mix(ao, 1., smoothstep(.55,2.2,l)*.45); c *= ao;
        vec3 g = vec3(0.); for (int i=1;i<6;i++) g += textureLod(tLuz, vUv, float(i)).rgb*.2; c += g*uResplandor;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec2 q = vUv-.5; gl_FragColor.rgb *= 1.-dot(q,q)*.16; gl_FragColor.rgb += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))-.5)/255.;
      }`);
  }
  calentar() { const r = this.render; for (const [m, a] of [[this.oclusion, this.a], [this.desenfoque, this.b], [this.brillo, this.l], [this.revelado, null]]) preparar(r, m, a); }
  medir(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; for (const r of [this.rt, this.a, this.b, this.l]) r?.dispose();
    const prof = new THREE.DepthTexture(w, h, THREE.UnsignedIntType), m = (q, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w / q)), Math.max(1, Math.round(h / q)), { depthBuffer: false, ...o });
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: w * h > 3.2e6 ? 2 : 4, depthTexture: prof });
    this.a = m(2, { format: THREE.RedFormat }); this.b = m(2, { format: THREE.RedFormat }); this.l = m(4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  }
  dibujar(escena, camara) {
    const r = this.render, u = this.u; r.setRenderTarget(this.rt); r.render(escena, camara); r.setRenderTarget(null);
    u.tProf.value = this.rt.depthTexture; u.uInvP.value.copy(camara.projectionMatrixInverse); u.uEsc.value = camara.projectionMatrix.elements[5] * this.a.height / 2; u.uPx.value.set(1 / this.a.width, 1 / this.a.height);
    pasada(r, this.oclusion, this.a);
    const d = this.desenfoque.uniforms; d.tAO.value = this.a.texture; d.uDir.value.set(1 / this.a.width, 0); pasada(r, this.desenfoque, this.b); d.tAO.value = this.b.texture; d.uDir.value.set(0, 1 / this.a.height); pasada(r, this.desenfoque, this.a);
    this.brillo.uniforms.tCol.value = this.rt.texture; pasada(r, this.brillo, this.l);
    const f = this.revelado.uniforms; f.tCol.value = this.rt.texture; f.tAO.value = this.a.texture; f.tLuz.value = this.l.texture; f.uPxA.value.copy(u.uPx.value); pasada(r, this.revelado, null);
  }
}
