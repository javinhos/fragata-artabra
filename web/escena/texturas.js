// Texturas hechas con código en la propia tarjeta gráfica: no se descarga nada.
// Todas se repiten sin costura y miden lo mismo en todo el buque, porque las UV van en metros.
import * as THREE from 'three';
import { U, GLSL_RUIDO, VERTICE_PANTALLA, pasada, preparar } from './sombreado.js';

export const LADO = { chapa: 9.6, grano: 1.2, cubierta: 1.6 }; // metros que cubre cada una

// Las que llevan relieve calculan una altura y guardan su pendiente en rojo y verde.
const relieve = (altura, resto, k) => /* glsl */`
  ${altura}
  void main(){ float e = 1./uLado; float h = alto(vUv);
    vec2 g = vec2(alto(vUv+vec2(e,0.))-alto(vUv-vec2(e,0.)), alto(vUv+vec2(0.,e))-alto(vUv-vec2(0.,e))) / (2.*e*uMetros);
    vec2 pend = clamp(-g*${k.toFixed(1)}, -1., 1.); ${resto} }`;

const RECETAS = {
  // Chapa soldada: hundida entre cuadernas (0,6 m) y longitudinales (0,8 m), con cordones cada plancha.
  chapa: { metros: LADO.chapa, lado: 1024, fs: relieve(/* glsl */`
    const vec2 N = vec2(16., 12.);
    float junta(vec2 m, out float id){ float fila = floor(m.y/2.4), dx = mod(fila,2.)*2.4; float x = mod(m.x+dx, 4.8), y = mod(m.y, 2.4);
      id = azar(vec2(floor(mod(m.x+dx, 9.6)/4.8), fila)+3.7); return min(min(x, 4.8-x), min(y, 2.4-y)); }
    float alto(vec2 uv){ uv = fract(uv); vec2 c = uv*N, i = floor(c), f = fract(c); float id;
      float a = .55 + .3*azar(i+.5), panza = pow(sin(3.14159*f.x), .75)*pow(sin(3.14159*f.y), .75);
      float d = junta(uv*uMetros, id);
      return -a*panza*.0042 - .006*nubeP(uv*4., vec2(4.)) + .0024*exp(-d*d/.00028); }`,
    /* glsl */`float id; float d = junta(fract(vUv)*uMetros, id); gl_FragColor = vec4(pend*.5+.5, exp(-d*d/.00035), id);`, 9) },
  // Grano fino de la pintura a rodillo.
  grano: { metros: LADO.grano, lado: 512, fs: relieve(/* glsl */`
    float alto(vec2 uv){ return .0011*nubeP(uv*48., vec2(48.)) + .0006*ruidoP(uv*140., vec2(140.)); }`,
    /* glsl */`gl_FragColor = vec4(pend*.5+.5, ruidoP(vUv*200., vec2(200.)), nubeP(vUv*10.+5., vec2(10.)));`, 5) },
  // Antideslizante: gravilla de sílice en la pintura.
  cubierta: { metros: LADO.cubierta, lado: 512, fs: relieve(/* glsl */`
    float alto(vec2 uv){ vec2 c = celdaP(uv*120., vec2(120.)); return .0032*smoothstep(.62,.05,c.x) + .0022*nubeP(uv*30., vec2(30.)); }`,
    /* glsl */`vec2 c = celdaP(vUv*120., vec2(120.)); gl_FragColor = vec4(pend*.5+.5, smoothstep(.6,.1,c.x)*(.5+.5*azar(floor(vUv*120.))), nubeP(vUv*6., vec2(6.)));`, 2.2) },
  // Mar rizado: cuarenta trenes de olas cortas que se repiten sin costura.
  ondas: { metros: 24, lado: 1024, fs: relieve(/* glsl */`
    float alto(vec2 uv){ float h = 0.; uv += .034*vec2(nubeP(uv*7., vec2(7.))-.5, nubeP(uv*7.+31., vec2(7.))-.5); for (int i=0;i<60;i++){ float f = float(i); vec2 r = azar2(vec2(f*1.7+.3, 3.1)); float k = 3.+pow(r.x,1.5)*66., a = (r.y-.5)*3.; vec2 v = floor(k*vec2(cos(a),sin(a))+.5); float q = max(1.,length(v));
      h += .118/q*exp(1.5*(cos(6.2831853*(dot(v,uv)+azar(vec2(f,7.3))))-1.)); } return h; }`,
    /* glsl */`gl_FragColor = vec4(pend*.5+.5, clamp(alto(vUv)*1.35-.05,0.,1.), 1.);`, 1.5) },
  // Espuma: encaje, burbujas y calvas.
  espuma: { metros: 11, lado: 1024, fs: /* glsl */`
    void main(){ vec2 w = vec2(nubeP(vUv*6., vec2(6.)), nubeP(vUv*6.+31., vec2(6.)))-.5; vec2 a = celdaP(vUv*13.+w*2.2, vec2(13.)), b = celdaP(vUv*31.+w*3.4, vec2(31.)), c = celdaP(vUv*84.+w*3., vec2(84.));
      float red = max(smoothstep(.2,.0,a.y-a.x), .85*smoothstep(.24,.0,b.y-b.x)), fina = smoothstep(.3,.0,c.y-c.x);
      gl_FragColor = vec4(clamp(red*.75+fina*.35,0.,1.), fina, smoothstep(.25,.75,nubeP(vUv*7.+3., vec2(7.))), nubeP(vUv*24., vec2(24.))); }` },
  // Manchas: nubes grandes, chorreo vertical, nubes medias y salpicadura.
  mancha: { metros: 1, lado: 512, fs: /* glsl */`
    void main(){ float ch = nubeP(vec2(vUv.x*48., vUv.y*3.), vec2(48.,3.)); ch = mix(ch, ruidoP(vec2(vUv.x*150., vUv.y*4.), vec2(150.,4.)), .35);
      vec2 c = celdaP(vUv*22., vec2(22.));
      gl_FragColor = vec4(smoothstep(.2,.8,nubeP(vUv*5., vec2(5.))), smoothstep(.25,.8,ch), smoothstep(.2,.8,nubeP(vUv*9.+4., vec2(9.))), smoothstep(.34,.08,c.x)*step(.55,azar(floor(vUv*22.)+9.))); }` },
};

export function crearTexturas(render, media = false) {
  const aniso = Math.min(8, render.capabilities.getMaxAnisotropy()), fuera = {};
  const tareas = Object.entries(RECETAS).map(([nombre, r]) => {
    const lado = media ? r.lado / 2 : r.lado;
    const rt = new THREE.WebGLRenderTarget(lado, lado, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso });
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uLado: { value: lado }, uMetros: { value: r.metros } }, vertexShader: VERTICE_PANTALLA, fragmentShader: `uniform float uLado, uMetros; varying vec2 vUv; ${GLSL_RUIDO} ${r.fs}` });
    preparar(render, m, rt); return { nombre, m, rt };
  });
  for (const { nombre, m, rt } of tareas) { pasada(render, m, rt); m.dispose(); fuera[nombre] = rt.texture; }
  U.uChapa.value = fuera.chapa; U.uGrano.value = fuera.grano; U.uCubierta.value = fuera.cubierta; U.uMancha.value = fuera.mancha; U.uOndas.value = fuera.ondas; U.uEspumaTex.value = fuera.espuma;
  return fuera;
}
