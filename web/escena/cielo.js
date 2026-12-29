// El cielo: una fotografía de fondo y su luz, que es lo que reflejan el buque y el mar.
// Las imágenes son de Poly Haven (CC0). Ver docs/FUENTES.md.
import * as THREE from 'three';
import { VERTICE_PANTALLA, pasada } from './sombreado.js';

const GIRO = 0.0523; // vueltas que se gira la foto para que su sol quede donde está la luz de Mundo (17,5° + lo que ya traía)
const RUTA = new URL('../texturas/', import.meta.url).href;
const TEMAS = {
  dia:   { archivo: 'cielo-dia',   bruma: '#a6c3d4', suelo: '#c3ced1', mar: '#223a40', gana: 1.75, luz: 1, viveza: 1.15, vivezaLuz: 0.16, tinte: [0.9, 1, 1.0], filo: [-2.5, 0.8], brillo: 0.35, calima: 1 },
  noche: { archivo: 'cielo-noche', bruma: '#1c2d36', suelo: '#0a1519', mar: '#04090c', gana: 0.05, luz: 0.13, viveza: 0.7, vivezaLuz: 0.5, tinte: [0.62, 0.95, 1.2], filo: [-16, 14], brillo: 0, calima: 0 },
};
export const UC = { uCieloLuz: { value: null }, uFoto: { value: null }, uBruma: { value: new THREE.Color() }, uSuelo: { value: new THREE.Color() }, uGana: { value: 1 }, uViveza: { value: 1 }, uTinte: { value: new THREE.Vector3(1, 1, 1) }, uFilo: { value: new THREE.Vector2(-1, 2) }, uBrilloSuelo: { value: 0.5 }, uCalima: { value: 1 } };

// Dirección → color del cielo. «borroso» es el nivel de desenfoque.
export const GLSL_CIELO = /* glsl */`
  uniform sampler2D uCieloLuz;
  vec3 cieloDe(vec3 d, float borroso){ return textureLod(uCieloLuz, vec2(atan(d.z,d.x)*.15915494+.5, asin(clamp(d.y,-1.,1.))*.31830989+.5), borroso).rgb; }`;

export class Cielo {
  constructor(render, baja) {
    this.render = render; this.baja = baja; this.fotos = {}; this.pm = new THREE.PMREMGenerator(render); this.entornos = {};
    // La luz viene comprimida en logaritmo dentro de un JPG; aquí se despliega, y bajo el horizonte se pone el color del mar.
    this.despliega = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uLuz: { value: 1 }, uMar: { value: new THREE.Color() }, uViv: { value: 1 } }, vertexShader: VERTICE_PANTALLA, fragmentShader: /* glsl */`
      uniform sampler2D t; uniform float uLuz, uViv; uniform vec3 uMar; varying vec2 vUv;
      void main(){ vec3 v = texture2D(t, vec2(vUv.x+${GIRO}, vUv.y)).rgb; vec3 c = (exp2(v*log2(193.))-1.)/16.; float g = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(g), c, uViv);
        float e = (vUv.y-.5)*3.14159; vec3 bajo = uMar*(1.+.6*smoothstep(-.5,0.,e)); c = mix(bajo, c*uLuz, smoothstep(-.03,.015,e)); gl_FragColor = vec4(c,1.); }` });
    this.cupula = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: UC, vertexShader: /* glsl */`
      varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.); gl_Position = p.xyww; }`, fragmentShader: /* glsl */`
      uniform sampler2D uFoto; uniform vec3 uBruma, uSuelo, uTinte; uniform vec2 uFilo; uniform float uGana, uViveza, uBrilloSuelo, uCalima; varying vec3 vD;
      ${GLSL_CIELO}
      void main(){ vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y,-1.,1.)));
        vec2 uv = vec2(atan(d.z,d.x)*.15915494+.5+${GIRO}, clamp((el+3.)/42., .002, .998));
        vec3 c = textureLod(uFoto, uv, 0.).rgb; float g = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(g), c, uViveza)*uGana*uTinte; c *= 1.+.35*smoothstep(.35,1.1,g);
        // Cerca del horizonte la bruma se come el color, pero no la forma de las nubes.
        c = mix(uBruma*clamp(dot(c, vec3(.2126,.7152,.0722))/dot(uBruma, vec3(.2126,.7152,.0722)), .8, 1.7), c, smoothstep(0., 15., el)*uCalima+1.-uCalima); c = mix(uBruma, c, smoothstep(uFilo.x, uFilo.y, el)*smoothstep(-7., -1., el)*.96);
        // Bajo el horizonte, la mesa pulida donde se apoya la peana: refleja el cielo, borroso.
        vec3 mesa = mix(uSuelo, cieloDe(normalize(vec3(d.x, abs(d.y)+.05, d.z)), 4.2)*uTinte, uBrilloSuelo); c = mix(mesa, c, smoothstep(mix(-34., -20., uCalima), -.5, el)); // de noche se oscurece poco a poco: si es de golpe, sale una banda negra
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    this.cupula.frustumCulled = false; this.cupula.renderOrder = -10; this.cupula.raycast = () => {}; this.cupula.name = 'cielo';
  }
  // Descarga solo las imágenes del tema que se va a ver. Si faltan, se queda un cielo liso y la web funciona igual.
  async cargar(oscuro) {
    const t = TEMAS[oscuro ? 'noche' : 'dia']; if (this.fotos[t.archivo]) return this.fotos[t.archivo];
    const trae = async (nombre, srgb) => { const x = await new THREE.TextureLoader().loadAsync(RUTA + nombre + '.jpg'); x.wrapS = THREE.RepeatWrapping; if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; return x; };
    try { const [foto, luz] = await Promise.all([trae(t.archivo + (this.baja || this.render.capabilities.maxTextureSize < 8192 ? '-baja' : ''), true), trae(t.archivo + '-luz', false)]); return this.fotos[t.archivo] = { foto, luz }; } catch { return null; }
  }
  tiene(oscuro) { return !!this.fotos[TEMAS[oscuro ? 'noche' : 'dia'].archivo]; }
  // Pone el cielo del tema y devuelve el entorno que reflejan los materiales.
  poner(oscuro) {
    const t = TEMAS[oscuro ? 'noche' : 'dia'], f = this.fotos[t.archivo] ?? (this.liso ??= liso());
    if (!this.entornos[t.archivo]?.bueno) {
      const rt = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping }), u = this.despliega.uniforms;
      u.t.value = f.luz; u.uLuz.value = t.luz; u.uMar.value.set(t.mar); u.uViv.value = t.vivezaLuz; pasada(this.render, this.despliega, rt); rt.texture.mapping = THREE.EquirectangularReflectionMapping;
      this.entornos[t.archivo]?.rt.dispose(); this.entornos[t.archivo]?.pm.dispose(); this.entornos[t.archivo] = { rt, pm: this.pm.fromEquirectangular(rt.texture), bueno: f !== this.liso };
    }
    const e = this.entornos[t.archivo]; UC.uCieloLuz.value = e.rt.texture; UC.uFoto.value = f.foto; UC.uBruma.value.set(t.bruma); UC.uSuelo.value.set(t.suelo); UC.uGana.value = t.gana; UC.uViveza.value = t.viveza; UC.uTinte.value.set(...t.tinte); UC.uFilo.value.set(...t.filo); UC.uBrilloSuelo.value = t.brillo; UC.uCalima.value = t.calima;
    return e.pm.texture;
  }
}
function liso() {
  const x = c => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; }; return { foto: x([190, 206, 214, 255]), luz: x([110, 116, 124, 255]) };
}
