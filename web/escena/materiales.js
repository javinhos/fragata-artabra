// Pinturas del modelo. Casi todo comparte un solo material, «Pintura»: el color, el brillo y el tipo
// de superficie van en cada vértice, y así una pieza entera se dibuja de una vez.
// Cada pieza clona el material que usa, para poder iluminarla sin tocar a las demás.
import * as THREE from 'three';
import { U, GLSL_AGUA } from './sombreado.js';
import { LADO } from './texturas.js';

// Tipo de superficie: 0 liso, 1 chapa pintada, 2 antideslizante, 3 suelo interior, 4 metal o goma a la vista,
// 5 rejilla de lamas (en ellas «metalness» guarda la separación entre lamas, en medios metros)
const def = {
  gris:       { color: '#848f94', roughness: 0.5, metalness: 0, tipo: 1 },  // gris naval
  grisClaro:  { color: '#969fa2', roughness: 0.48, metalness: 0, tipo: 1 },
  lamasFinas: { color: '#848f94', roughness: 0.55, metalness: 0.18, tipo: 5 },
  lamas:      { color: '#848f94', roughness: 0.55, metalness: 0.3, tipo: 5 },
  lamasAnchas: { color: '#848f94', roughness: 0.55, metalness: 0.54, tipo: 5 },
  cubierta:   { color: '#4f5a5e', roughness: 0.93, metalness: 0, tipo: 2 },  // pintura antideslizante
  oscuro:     { color: '#30383b', roughness: 0.6,  metalness: 0, tipo: 1 },
  negro:      { color: '#15191b', roughness: 0.8,  metalness: 0, tipo: 4 },
  minio:      { color: '#8a3226', roughness: 0.7,  metalness: 0, tipo: 1 },  // imprimación roja: cortes y obra viva
  seccion:    { color: '#96321f', roughness: 1,    metalness: 0, tipo: 0 },  // el rojo del corte: liso, que de lejos la chapa soldada soltaba chispas
  interior:   { color: '#dcdfd8', roughness: 0.8,  metalness: 0, tipo: 1 },
  suelo:      { color: '#87938e', roughness: 0.85, metalness: 0, tipo: 3 },
  linoleo:    { color: '#6a848d', roughness: 0.6,  metalness: 0, tipo: 3 },
  maquina:    { color: '#5f8a80', roughness: 0.42, metalness: 0, tipo: 0 },
  maquina2:   { color: '#93aba2', roughness: 0.42, metalness: 0, tipo: 0 },
  acero:      { color: '#a9b0b2', roughness: 0.36, metalness: 0.85, tipo: 4 },
  bronce:     { color: '#b58a4c', roughness: 0.34, metalness: 0.95, tipo: 4 },
  cinc:       { color: '#75726a', roughness: 0.7, metalness: 0, tipo: 4 },   // ánodos: se gastan ellos para que no se oxide el casco
  cobre:      { color: '#bf6f45', roughness: 0.35, metalness: 0.9, tipo: 4 },
  blanco:     { color: '#e6e8e4', roughness: 0.5,  metalness: 0, tipo: 0 },
  rojo:       { color: '#b92e26', roughness: 0.45, metalness: 0, tipo: 0 },
  incendios:  { color: '#93291f', roughness: 0.55, metalness: 0, tipo: 0 },  // tomas de agua contra incendios
  azul:       { color: '#2c659e', roughness: 0.45, metalness: 0, tipo: 0 },
  verde:      { color: '#37775a', roughness: 0.5,  metalness: 0, tipo: 0 },
  amarillo:   { color: '#dca51a', roughness: 0.5,  metalness: 0, tipo: 0 },
  naranja:    { color: '#d2611f', roughness: 0.6,  metalness: 0, tipo: 0 },
  magenta:    { color: '#c23b8f', roughness: 0.5,  metalness: 0, tipo: 0 },
  madera:     { color: '#a87f50', roughness: 0.75, metalness: 0, tipo: 0 },
  tela:       { color: '#34506a', roughness: 0.95, metalness: 0, tipo: 4 },
  uniforme:   { color: '#27323f', roughness: 0.95, metalness: 0, tipo: 4 },
  piel:       { color: '#c0906e', roughness: 0.75, metalness: 0, tipo: 4 },
  goma:       { color: '#23282a', roughness: 0.72, metalness: 0, tipo: 4 },  // flotadores, juntas y ruedas
  cabo:       { color: '#8f8a78', roughness: 0.95, metalness: 0, tipo: 4 },  // estachas y cabos
  oxido:      { color: '#6d4a37', roughness: 0.9,  metalness: 0, tipo: 4 },
  vidrio:     { color: '#3d4d55', roughness: 0.06, metalness: 0.72, solo: true },
  pantalla:   { color: '#0b2b33', roughness: 0.3,  metalness: 0.1, emissive: '#3fc6c0', emissiveIntensity: 0.85, solo: true },
  luzBlanca:  { color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 1.6, solo: true },
  luzRoja:    { color: '#ff3a30', emissive: '#ff2a20', emissiveIntensity: 2, solo: true },
  luzVerde:   { color: '#2be08a', emissive: '#18e07a', emissiveIntensity: 1.6, solo: true },
  gasoil:     { color: '#d99a3a', roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.82, solo: true },
};
export const OPCIONES = { detalle: 1, huecos: '' }; // detalle 0 en calidad baja: menos lecturas de textura. huecos: aberturas del costado (las pone casco.js)

const VERTICE = /* glsl */`
  uniform float uPx;
  #if !defined(CALCO) && !defined(MARCAS)
    attribute vec4 aColor, aSup;
  #endif
  varying vec4 vPint, vSup; varying vec2 vUvM; varying vec3 vPosB, vPosM, vNorB;`;
const FRAGMENTO = () => /* glsl */`
  varying vec4 vPint, vSup; varying vec2 vUvM; varying vec3 vPosB, vPosM, vNorB;
  uniform sampler2D uChapa, uGrano, uCubierta, uMancha, uLocales; uniform float uLampara; uniform vec3 uSuma, uFaroCol[18]; uniform vec4 uFaro[18]; uniform float uT, uNoche; float rugP, metP, aoP; vec2 pendP;
  ${GLSL_AGUA}
  mat3 marcoUV(vec3 ojo, vec3 n, vec2 uv){ vec3 q0=dFdx(ojo), q1=dFdy(ojo); vec2 s0=dFdx(uv), s1=dFdy(uv);
    vec3 a=cross(q1,n), b=cross(n,q0), T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); float k = d==0.?0.:inversesqrt(d); return mat3(T*k,B*k,n); }
  bool hayHueco(vec3 p){ vec2 q; ${OPCIONES.huecos} return false; }
  // Obra viva, línea de flotación y suciedad del costado, por altura.
  vec3 pinturaCasco(vec3 p, vec2 uv, inout float rug, out float mugre){
    vec4 m1 = texture2D(uMancha, uv/27.), m2 = texture2D(uMancha, uv*vec2(.31,.11)+.2), m3 = texture2D(uMancha, uv/4.1+.4);
    float borde = (m3.r-.5)*.05; vec3 c = vec3(.231,.275,.296);
    float verdin = smoothstep(1.15+.5*m1.b, .5, p.y)*smoothstep(-.4,.55,p.y); mugre = verdin;
    c = mix(c, vec3(.17,.165,.125), verdin*(.12+.5*m2.g*m1.b));
    float sal = smoothstep(.52,.86,m2.g)*smoothstep(3.6,.8,p.y); c = mix(c, vec3(.47,.49,.48), sal*.1);
    vec3 faja = vec3(.0125,.0145,.016)*(1.+1.6*m3.b); float f1 = smoothstep(.012,-.012, p.y-.55-borde*.25);
    // Verdín en franjas tumbadas: lo deja la línea de agua al subir y bajar.
    vec4 m4 = texture2D(uMancha, uv*vec2(.035,.42)+.6); faja = mix(faja, vec3(.06,.066,.05), smoothstep(.35,.85,m4.r)*.7*smoothstep(-.3,.4,p.y)); c = mix(c, faja, f1);
    c = mix(c, vec3(.36,.38,.37), smoothstep(.75,.55,p.y)*smoothstep(.4,.55,p.y)*smoothstep(.3,.8,m4.b)*.5); rug = mix(rug, .42, f1);
    float f2 = smoothstep(.012,-.012, p.y+.35-borde*.3);
    // La suciedad de la obra viva se peina hacia popa y crece más cerca de la luz
    vec2 tuerce = uv+(m1.rg-.5)*vec2(.7,.07); vec4 m5 = texture2D(uMancha, tuerce*vec2(.045,.4)+.13), m6 = texture2D(uMancha, tuerce*vec2(.16,1.9)+.7);
    vec3 viva = vec3(.215,.043,.031)*(.84+.3*m1.r)*(.86+.28*m5.b); viva = mix(viva, vec3(.125,.082,.052), smoothstep(.3,1.05,m5.g*.5+m6.r*.5)*(.22+.42*smoothstep(-3.6,-.4,p.y)));
    c = mix(c, viva, f2); rug = mix(rug, .8, f2);
    float humedo = smoothstep(.5,-.05,p.y)*(1.-f2); rug = mix(rug, .16, humedo*.75);
    return c; }
  void pintar(inout vec4 dif){
    rugP = vSup.x; metP = vSup.y; aoP = vPint.a; pendP = vec2(0.); float tipo = floor(vSup.z*8.+.5), detalle = 1., vSupW = 1.; vec3 base = vPint.rgb*vPint.rgb; vec2 u = vUvM;
    vec2 dx = dFdx(u), dy = dFdy(u); float vert = 1.-abs(normalize(vNorB).y);
    #ifdef CASCO
      if (hayHueco(vPosB)) discard;
      float mugre; base = pinturaCasco(vPosB, u, rugP, mugre); tipo = 1.; vSupW = .7;
    #endif
    #ifdef MARCAS
      vec4 tm = texture2D(map, vMapUv); vec4 md = texture2D(uMancha, u/2.7), me = texture2D(uMancha, u/.83+.3), mf = texture2D(uCubierta, u/1.1); float linea = smoothstep(.12,.35,max(tm.r,tm.g)); // la pintura de las líneas se gasta
      base = mix(tm.rgb, vec3(.075,.095,.105), linea*smoothstep(.62,.98,md.r*.42+me.b*.34+mf.b*.42)*.7);
    #endif
    if (tipo > .5 && tipo < 1.5) {
      vec4 ch = textureGrad(uChapa, u/${LADO.chapa.toFixed(1)}, dx/${LADO.chapa.toFixed(1)}, dy/${LADO.chapa.toFixed(1)});
      vec4 ma = textureGrad(uMancha, u/19., dx/19., dy/19.), mb = textureGrad(uMancha, u/4.3+.37, dx/4.3, dy/4.3);
      float fuerza = vSup.w*vSupW;
      pendP = (ch.rg*2.-1.)/9.*(.15+1.1*smoothstep(.35,.8,ma.b))*fuerza*1.5;
      detalle += (ch.a-.5)*.022*fuerza + (ma.r-.5)*.1 + (mb.r-.5)*.045 - ch.b*.025*fuerza;
      rugP += (ma.b-.5)*.2 + (mb.b-.5)*.12 + ch.b*.08;
      vec4 ll = textureGrad(uMancha, u*vec2(.21,.052), dx*vec2(.21,.052), dy*vec2(.21,.052));
      float lluvia = smoothstep(.6,1.,ll.g)*vert*smoothstep(.35,.75,ma.b); detalle *= 1.-lluvia*.035; rugP += lluvia*.08;
      #if DETALLE > 0
        vec4 g = textureGrad(uGrano, u/${LADO.grano.toFixed(1)}, dx/${LADO.grano.toFixed(1)}, dy/${LADO.grano.toFixed(1)});
        pendP += (g.rg*2.-1.)/5.*.5; detalle += (g.b-.5)*.03; rugP += (g.a-.5)*.1;
      #endif
    } else if (tipo > 1.5 && tipo < 2.5) {
      vec4 cu = textureGrad(uCubierta, u/${LADO.cubierta.toFixed(1)}, dx/${LADO.cubierta.toFixed(1)}, dy/${LADO.cubierta.toFixed(1)});
      vec4 ma = textureGrad(uMancha, u/14., dx/14., dy/14.), mb = textureGrad(uMancha, u/3.1+.21, dx/3.1, dy/3.1), ch = textureGrad(uChapa, u/9.6+.13, dx/9.6, dy/9.6);
      pendP = (cu.rg*2.-1.)/2.2*.8 + (ch.rg*2.-1.)/9.*.7; float gasto = smoothstep(.55,.95,ma.r*.6+mb.b*.5);
      detalle += (cu.b-.35)*.36 + (ma.r-.5)*.1 + (mb.r-.5)*.07 - ch.b*.2; base = mix(base, base*1.25+.012, gasto*.6);
      float charco = smoothstep(.66,.9,ma.b); detalle *= 1.-charco*.05; rugP = mix(rugP-gasto*.12, .55, charco*.5);
    } else if (tipo > 2.5 && tipo < 3.5) {
      vec4 ma = textureGrad(uMancha, u/6., dx/6., dy/6.); detalle += (ma.r-.5)*.1; rugP += (ma.b-.5)*.2;
    } else if (tipo > 4.5) {
      // Lamas inclinadas hacia fuera: cara clara, sombra bajo la de encima y hueco negro. Se promedia lo que cabe en un píxel, y así de lejos no parpadea.
      float paso = vSup.y*.5, v = u.y/paso, an = length(vec2(dx.y,dy.y))/paso, hueco = clamp(.36-.5*normalize(cameraPosition-vPosM).y, .10, .62), lam = 0.; metP = 0.;
      for (int i=0;i<5;i++) { float t = fract(v+an*(float(i)-2.)*.24), cara = smoothstep(hueco, hueco+.05, t)*(1.-smoothstep(.97,1.,t)); lam += cara*mix(1.08,.42,smoothstep(hueco+.1,1.,t)); }
      lam = mix(lam*.2, (1.-hueco)*.76, smoothstep(.55,1.3,an)); vec4 mb = textureGrad(uMancha, u/2.3, dx/2.3, dy/2.3);
      detalle += (mb.r-.5)*.1; base *= mix(.035, .94, lam); pendP = vec2(0., .5*(1.-smoothstep(.5,1.4,an)*.4));
    } else {
      vec4 mb = textureGrad(uMancha, u/2.3, dx/2.3, dy/2.3); detalle += (mb.r-.5)*.09; rugP += (mb.b-.5)*.12;
    }
    #ifdef CALCO
      vec4 tx = texture2D(map, vMapUv); vec4 mc = texture2D(uMancha, u*vec2(1.7,.13)), md = texture2D(uMancha, u*vec2(5.3,.6)+.4);
      base = tx.rgb; dif.a *= tx.a*(1.-smoothstep(.66,.95,mc.g*.6+md.b*.4)*.2); detalle += (mc.b-.5)*.05; rugP = .55; metP = 0.; aoP = 1.; pendP *= .7; // la lluvia lava la pintura en vertical
    #endif
    dif.rgb = (base*dif.rgb + uSuma)*detalle; rugP = clamp(rugP,.04,1.);
  }`;

// De noche, cada farol alumbra la chapa y la cubierta que tiene cerca. Sin sombras: son luces cortas y su alcance acaba pronto.
const FAROS = /* glsl */`
  #if DETALLE > 0 && !defined(SECO)
    if (uNoche > .5) { vec3 nb = normalize(vNorB)*(gl_FrontFacing ? 1. : -1.);
      for (int i=0;i<18;i++) { vec3 d = uFaro[i].xyz-vPosB; float r = uFaro[i].w, q = dot(d,d); if (q < r*r) { float l = sqrt(q)+.001, k = 1.-q/(r*r); reflectedLight.directDiffuse += uFaroCol[i]*k*k/(.6+q*.35)*max(0., dot(nb,d/l)*.9+.1)*diffuseColor.rgb; } } }
  #endif
  `;

// Dentro del buque no entra el sol por el corte: la luz sale de las lámparas del techo, cae hacia el suelo y se pierde en los rincones.
const SIN_SOL = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef SECO\nif (vPosB.z < .5) directLight.color *= UNROLLED_LOOP_INDEX == 0 ? .04 : .3;\n#endif');
const LAMPARAS = /* glsl */`
  #ifdef SECO
    if (vPosB.z < .5) { vec2 lc = texture2D(uLocales, (vPosB.xy+vec2(72.,6.))/vec2(144.,22.)).rg; vec3 nb = normalize(vNorB)*(gl_FrontFacing ? 1. : -1.);
      #ifdef FLIP_SIDED
        nb = -nb;
      #endif
      float cara = .5+.5*nb.y; cara = mix(.14, 1., cara*(.35+.65*cara)); float fondo = .5+.5*exp(-pow(vPosB.z+1.8, 2.)/11.);
      reflectedLight.indirectDiffuse *= lc.g*.62; reflectedLight.directDiffuse *= .4+.6*lc.g; reflectedLight.indirectSpecular *= .35+.65*lc.g;
      reflectedLight.directDiffuse += uLampara*vec3(1.,.92,.78)*pow(lc.r, 1.35)*2.6*cara*fondo*(1.-.8*metP)*(.4+.6*aoP)*diffuseColor.rgb; }
  #endif
  `;

export class Pintura extends THREE.MeshStandardMaterial {
  constructor(p = {}) {
    const { marcas = {}, ...resto } = p; super(resto);
    this.marcas = { ...marcas }; this.suma = { value: new THREE.Color(0, 0, 0) }; // «suma»: tinte que se añade al pintar
  }
  copy(o) { super.copy(o); this.marcas = { ...o.marcas }; this.suma = { value: o.suma.value.clone() }; return this; }
  customProgramCacheKey() { return 'pintura:' + Object.keys(this.marcas).sort().join() + OPCIONES.detalle; }
  onBeforeCompile(s) {
    for (const k of ['uChapa', 'uGrano', 'uCubierta', 'uMancha', 'uFrente', 'uTurbio', 'uAguaLuz', 'uAguaCol', 'uT', 'uPx', 'uNoche', 'uFaro', 'uFaroCol', 'uLocales', 'uLampara']) s.uniforms[k] = U[k];
    s.uniforms.uSuma = this.suma;
    const D = Object.keys(this.marcas).map(k => `#define ${k}\n`).join('') + `#define DETALLE ${OPCIONES.detalle}\n`;
    s.vertexShader = D + s.vertexShader.replace('#include <common>', '#include <common>\n' + VERTICE).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      #ifdef PAREJA // la misma luz en todo el cabo: con la de cada cara, uno de un píxel alternaría puntos claros y oscuros
        objectNormal = vec3(.35, .2, .9);
      #endif`).replace('#include <project_vertex>', /* glsl */`
      #ifdef PAREJA
        #define ENGORDE .3
      #else
        #define ENGORDE .45
      #endif
      #ifdef MENUDO // cables, barandillas y escalas: nunca más finos que un píxel, para que de lejos no se rompan en puntos
        #ifdef USE_INSTANCING
          transformed += normal*uPx*ENGORDE*max(0., -(modelViewMatrix*instanceMatrix*vec4(transformed,1.)).z);
        #else
          transformed += normal*uPx*ENGORDE*max(0., -(modelViewMatrix*vec4(transformed,1.)).z);
        #endif
      #endif
      #include <project_vertex>
      vec4 pL = vec4(transformed, 1.); vec3 nL = normal;
      #ifdef USE_INSTANCING
        pL = instanceMatrix*pL; nL = mat3(instanceMatrix)*nL;
      #endif
      vPosB = pL.xyz; vPosM = (modelMatrix*pL).xyz; vNorB = nL; vUvM = uv;
      #if defined(CALCO) || defined(MARCAS)
        vPint = vec4(1.); vSup = vec4(.93, 0., .25, 1.); vUvM = pL.xz;
        #ifdef CALCO // lo rotulado sigue las mismas chapas y soldaduras que el casco que tiene debajo
          vSup.z = .125; vUvM = abs(nL.x) > .7 ? pL.zy : vec2(pL.x, pL.y > 3. ? 3.+(pL.y-3.)*1.02 : pL.y);
        #endif
      #else
        vPint = aColor; vSup = aSup;
      #endif`);
    s.fragmentShader = D + s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + FRAGMENTO())
      .replace('#include <color_fragment>', 'pintar(diffuseColor);').replace('#include <lights_fragment_begin>', SIN_SOL)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rugP;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metP;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(marcoUV(-vViewPosition, normal, vUvM)*vec3(pendP, 1.));')
      .replace('#include <aomap_fragment>', FAROS + 'reflectedLight.indirectDiffuse *= aoP; reflectedLight.indirectSpecular *= aoP*aoP; reflectedLight.directDiffuse *= .5+.5*aoP;\n' + LAMPARAS + '\n#ifndef SECO\nreflectedLight.indirectDiffuse += diffuseColor.rgb*(1.-.75*metP)*uAguaLuz*vec3(.62,.68,.66)*smoothstep(0.,-.8,vPosM.y);\n#endif')
      .replace('#include <tonemapping_fragment>', `
        #ifndef SECO
          gl_FragColor.rgb = conAgua(gl_FragColor.rgb, vPosM, cameraPosition);
        #endif
        #include <tonemapping_fragment>`);
  }
}

// Engorda con la distancia lo que sería más fino que un píxel. Se llama antes del primer dibujo.
export function engordar(grupo) { grupo.traverse(o => { if (o.material instanceof Pintura) o.material.marcas = { ...o.material.marcas, MENUDO: 1 }; }); return grupo; }

// Lo que se guarda en los vértices para cada pintura: color (raíz cuadrada, para no perder los oscuros) y superficie.
const byte = v => Math.round(Math.max(0, Math.min(1, v)) * 255), c = new THREE.Color();
export const TINTA = Object.fromEntries(Object.entries(def).map(([k, v]) => { c.set(v.color); return [k, { color: [byte(Math.sqrt(c.r)), byte(Math.sqrt(c.g)), byte(Math.sqrt(c.b))], sup: [byte(v.roughness ?? 0.7), byte(v.metalness ?? 0), byte((v.tipo ?? 0) / 8), 255], solo: !!v.solo }]; }));

export const MATERIALES = { pintura: new Pintura({ color: '#ffffff' }), seco: new Pintura({ color: '#ffffff', marcas: { SECO: 1 } }) };
MATERIALES.pintura.name = 'pintura'; MATERIALES.seco.name = 'pintura';
for (const [k, { tipo, solo, ...v }] of Object.entries(def)) if (solo) { MATERIALES[k] = new THREE.MeshStandardMaterial(v); MATERIALES[k].name = k; }
