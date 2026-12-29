// El mar como un bloque de resina, igual que en un diorama: se ve la parte sumergida del buque
// y, en la vista interior, el bloque se corta por el mismo plano que el casco.
import * as THREE from 'three';
import { GLSL_CASCO } from './casco.js';
import { U, BLOQUE, GLSL_AGUA } from './sombreado.js';
import { UC, GLSL_CIELO } from './cielo.js';

export { BLOQUE };
export const CAPA_REFLEJO = 1; // lo que esté en esta capa se refleja en el agua

const comun = /* glsl */`
  uniform float uT, uVel, uOla;
  ${GLSL_CASCO}
  // Ola de proa: la cresta sale de la roda y se abre hacia popa.
  float crestaProa(vec2 p){ float s = 66.-p.x; if (s < -3. || s > 60.) return 0.; float k = uVel/28., y = max(0., mangaFlot(p.x))+.5+.16*max(0.,s); float q = (abs(p.y)-y)/(1.1+.05*max(0.,s));
    return k*k*2.6*exp(-q*q)*exp(-max(0.,s)/17.)*smoothstep(-3.,2.5,s); }
  float ola(vec2 p){
    return uOla*(.20*sin(p.x*.16+uT*.8) + .13*sin(p.x*.09-p.y*.21+uT*.6) + .08*sin(p.x*.33+p.y*.27+uT*1.3) + .04*sin(p.y*.61-uT*1.1)) + crestaProa(p);
  }
`;

export function crearMar(calidad) {
  const u = { ...U, ...UC, uVel: { value: 0 }, uOla: { value: 1 }, uInv: { value: new THREE.Matrix4() }, uSolCol: { value: new THREE.Color('#fff3df') }, uCuerpo: { value: new THREE.Color('#0d3b40') }, uEspuma: { value: new THREE.Color('#e9f1f0') }, tReflejo: { value: null }, uMatReflejo: { value: new THREE.Matrix4() }, uHayReflejo: { value: 0 } };
  const grupo = new THREE.Group(); grupo.name = 'mar';

  const sup = new THREE.PlaneGeometry(BLOQUE.x * 2, 1, ...calidad.malla); sup.rotateX(-Math.PI / 2); // z local de -0,5 a 0,5
  const mSup = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: { REFLEJO: calidad.reflejo ? 1 : 0 },
    vertexShader: `uniform float uFrente; ${comun}` + /* glsl */`
      varying vec3 vP;
      void main(){ vec3 p = position; p.z = mix(-${BLOQUE.z.toFixed(1)}, uFrente, position.z + .5); p.y = ola(p.xz); vP = p; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL_AGUA + comun + GLSL_CIELO + /* glsl */`
      uniform vec3 uSolCol, uCuerpo, uEspuma, uSol; uniform mat4 uInv, uMatReflejo; uniform sampler2D uOndas, uEspumaTex, tReflejo, uMancha; uniform float uHayReflejo; varying vec3 vP;
      vec2 pend(vec2 p, float t){ return (textureLod(uOndas, p, t).rg*2.-1.)/1.5; }
      void main(){
        vec3 b = (uInv*vec4(vP,1.)).xyz; float media = mangaFlot(b.x), d = abs(b.z)-media;  // d: distancia al costado
        if (media > 0. && d < -.12) discard;                                                // dentro del buque no hay mar
        vec3 v = cameraPosition-vP; float lejos = length(v); v /= lejos; float k = uVel/28.; bool abajo = cameraPosition.y < vP.y;
        vec2 w = vP.xz+vec2(uT*uVel*.514, 0.);                                              // el agua pasa hacia popa
        float e = .5; vec2 g = vec2(ola(vP.xz+vec2(e,0.))-ola(vP.xz-vec2(e,0.)), ola(vP.xz+vec2(0.,e))-ola(vP.xz-vec2(0.,e)))/(2.*e);
        vec2 a1 = w/24.+uT*vec2(.021,.008), a2 = mat2(.8,.6,-.6,.8)*w/9.1-uT*vec2(.031,.017), a3 = mat2(.6,-.8,.8,.6)*w/67.+uT*vec2(.006,.009);
        vec4 o1 = texture2D(uOndas,a1), o2 = texture2D(uOndas,a2), o3 = texture2D(uOndas,a3);
        float calma = .75+.5*smoothstep(.3,.7,texture2D(uMancha, w/150.).r);
        vec2 s = ((o1.rg*2.-1.)*.85+(o2.rg*2.-1.)*.5+(o3.rg*2.-1.)*.75)/1.5*calma;

        // Espuma: ola de proa, costado, estela y borreguitos
        float s0 = 66.-b.x, popa = -70.-b.x, az = abs(b.z), cubre = 0., estela = 0.;
        vec4 f1 = texture2D(uEspumaTex, w/11.), f2 = texture2D(uEspumaTex, mat2(.8,.6,-.6,.8)*w/4.3+.3);
        if (media > 0. && s0 > 0.) { float an = .16+k*(.5+.021*s0); cubre = max(cubre, (.3+.75*k)*exp(-max(0.,d)/an)*(.65+.6*f1.b)); }
        if (s0 > -2. && s0 < 70.) { float c0 = max(0.,media)+.35+.16*max(0.,s0), an = 1.+.085*max(0.,s0), q = (az-c0)/an, frente = smoothstep(1.,.1,q)*smoothstep(-2.4,-.4,q); cubre = max(cubre, k*2.05*frente*exp(-max(0.,s0)/27.)*smoothstep(-2.,1.5,s0)*(.6+.7*f1.b)); }
        if (popa > 0.) { float an = 7.6+popa*.09, q = az/an; estela = k*smoothstep(1.15,.55,q)*exp(-popa*.022)*smoothstep(0.,1.5,popa+.8); cubre = max(cubre, estela*(1.05+.35*smoothstep(.55,.95,q)*step(q,1.1))*(.45+.85*f1.b)); }
        { float brazo = abs(az-(6.5+(62.-b.x)*.335)); cubre = max(cubre, k*k*.7*smoothstep(1.6,0.,brazo)*smoothstep(0.,20.,s0)*exp(-max(0.,s0)/75.)*f1.b); }
        cubre = max(cubre, smoothstep(.66,.95, o1.b*.55+o3.b*.6)*.55*smoothstep(.5,.8,texture2D(uMancha,w/47.).b));
        float encaje = f1.r*.62+f2.r*.3+f2.a*.25+f1.a*.12, esp = smoothstep(1.02-cubre, 1.32-cubre, encaje+.18)*smoothstep(.02,.12,cubre);
        s = mix(s, s*.45, clamp(estela*1.2,0.,.8)); s += (f1.rg-.5)*esp*.35;

        vec3 n = normalize(vec3(-g.x+s.x*-1.*-1., 1., -g.y+s.y)); vec3 col; float alfa;
        if (abajo) { // la superficie vista desde el agua: una ventana de luz arriba y espejo en los bordes
          float c0 = max(0., dot(n, -v)), luz = smoothstep(.55,.82,c0+ (o1.b-.5)*.35); col = mix(uAguaCol*uAguaLuz*1.25, cieloDe(normalize(vec3(-v.x,max(.25,-v.y),-v.z)), 5.)*.95+uAguaCol*.4, luz); col = mix(col, uEspuma*uAguaLuz*.5, esp*.5); alfa = 1.; col = conAgua(col, vP, cameraPosition);
        } else {
          float cn = max(.02, dot(n,v)), rug = clamp(lejos/420.,0.,1.); float F = .02+.98*pow(1.-cn, 5.)*(1.-.35*rug);
          vec3 r = reflect(-v,n); r.y = sqrt(r.y*r.y+.02+.05*rug); r = normalize(r); vec3 ref = cieloDe(r, 3.+2.*rug)*vec3(.92,1.,1.05);
          #if REFLEJO
            vec4 q = uMatReflejo*vec4(vP.x, 0., vP.z, 1.); vec2 uvr = q.xy/q.w+vec2(s.x-g.x, abs(s.y-g.y)*-.35)*vec2(.11,.5)*min(1.,40./lejos); vec4 bq = textureLod(tReflejo, clamp(uvr,.001,.999), 1.2+2.*rug); ref = mix(ref, bq.rgb, bq.a*uHayReflejo);
          #endif
          vec3 h = normalize(v+uSol); float nh = max(0.,dot(n,h)), bri = pow(nh, mix(900.,220.,rug))*mix(26.,6.,rug)*(.02+.98*pow(1.-max(0.,dot(v,h)),5.));
          float cresta = smoothstep(-.2,.55, vP.y+(o1.b-.5)*.5+(o3.b-.5)*.4), contra = pow(max(0.,dot(v,-normalize(vec3(uSol.x,0.,uSol.z)))*.5+.5),2.);
          vec3 cuerpo = uCuerpo*uAguaLuz*(.55+.75*cresta+.35*contra); cuerpo = mix(cuerpo, uAguaCol*uAguaLuz*1.5+uEspuma*uAguaLuz*.05, clamp(estela*.75+.25*k*smoothstep(3.5,0.,d)*step(0.,media),0.,.8));
          float tapa = mix(.62, .9, clamp(cresta*.3+estela+cubre*.4,0.,1.)); tapa = mix(max(tapa,.9), tapa, smoothstep(0.,4.,d));
          col = cuerpo*tapa*(1.-F)+ref*F+uSolCol*bri; alfa = 1.-(1.-tapa)*(1.-F);
          float sombraE = .72+.28*f2.g+.12*(f1.a-.5); vec3 blanca = uEspuma*uAguaLuz*sombraE*(.78+.3*max(0.,dot(n,uSol))); col = mix(col, blanca, esp*.93); alfa = mix(alfa, 1., esp*.93);
        }
        gl_FragColor = vec4(col, alfa);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const superficie = new THREE.Mesh(sup, mSup); superficie.renderOrder = 5; superficie.frustumCulled = false; superficie.raycast = () => {};
  grupo.add(superficie);

  // El agua del fondo: las caras del bloque vistas por dentro. Lo que no tape el buque se pierde en el azul.
  const caja = new THREE.BoxGeometry(BLOQUE.x * 2, -BLOQUE.fondo, 1).translate(0, BLOQUE.fondo / 2, 0);
  const fondo = new THREE.Mesh(caja, new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: `uniform float uFrente; varying vec3 vP; varying float vTapa; void main(){ vec3 p = position; vTapa = normal.y; p.z = mix(-${BLOQUE.z.toFixed(1)}, uFrente, p.z+.5); vP = p; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `${GLSL_AGUA} varying vec3 vP; varying float vTapa; void main(){ if (vTapa > .5) discard; float h = max(0., -vP.y); vec3 c = uAguaCol*uAguaLuz*exp(-APAGA*h)*(vTapa < -.5 ? .7 : .95); gl_FragColor = vec4(conAgua(c, vP, cameraPosition), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); fondo.frustumCulled = false; fondo.raycast = () => {}; fondo.renderOrder = -5; grupo.add(fondo);

  // Paredes del bloque, como cristal: reflejo, borde de la superficie y nada más.
  const mPared = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.FrontSide,
    vertexShader: `uniform float uFrente; ${comun}` + /* glsl */`
      attribute vec4 aTipo; varying vec3 vP; varying vec4 vTipo;
      void main(){ vec3 p = position; p.z = p.z < 0. ? -${BLOQUE.z.toFixed(1)} : uFrente; float y0 = p.y; if (p.y > -.5) p.y = ola(p.xz); vP = p; vTipo = aTipo; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL_AGUA + comun + GLSL_CIELO + /* glsl */`
      uniform mat4 uInv; uniform sampler2D uMancha; varying vec3 vP; varying vec4 vTipo;
      void main(){
        if (vTipo.w > .5) { vec3 b = (uInv*vec4(vP,1.)).xyz; if (b.x > -70.4 && b.x < rodaBaja(b.y) && b.y > quilla(b.x) && abs(b.z) < 9.) discard; }
        vec3 v = normalize(cameraPosition-vP), n = vTipo.xyz; float h = ola(vP.xz)-vP.y, F = .03+.6*pow(1.-max(0.,dot(n,v)),4.);
        vec3 r = reflect(-v,n); vec3 c = cieloDe(r, 4.5)*F; float a = F;
        float menisco = smoothstep(.16,.03,h), alta = smoothstep(1.1,0.,vP.y+.45+h*0.);                   // filo claro donde el agua toca el cristal
        float banda = 1.-smoothstep(-.35, .05, -vP.y); vec3 agua = uAguaCol*uAguaLuz*1.12; c = mix(c, agua, banda); a = mix(a, .96, banda);
        c = mix(c, agua*1.9+vec3(.05)*uAguaLuz, menisco*.75); a = max(a, menisco*.85);
        // Haces de sol que entran por la superficie y se abren hacia el fondo.
        float s = abs(n.x) > .5 ? vP.z : vP.x, hp = max(0.,-vP.y); vec2 q = vec2((s+hp*.75)/46.+uT*.0016, .3+hp/400.);
        float haz = texture2D(uMancha,q).r*.6+texture2D(uMancha,q*vec2(3.3,1.)+.4).b*.4; c += uAguaCol*uAguaLuz*smoothstep(.35,1.,haz)*exp(-hp*.2)*.24;
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const lado = (a, b, n0, corta) => { // tira vertical entre dos esquinas [x, signo de z], con su normal
    const n = a[0] === b[0] ? 40 : 240, pos = [], idx = [], t = [];
    for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; pos.push(x, BLOQUE.fondo, z, x, 0, z); t.push(...n0, corta, ...n0, corta); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute(t, 4)); g.setIndex(idx); return g;
  };
  const X = BLOQUE.x; // los extremos llegan hasta el corte con dos tramos: sus puntos intermedios caen en una u otra pared
  const extremo = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * X, BLOQUE.fondo, s, s * X, 0, s, s * X, BLOQUE.fondo, -s, s * X, 0, -s], 3)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [s, 0, 0, 0]), 4)); g.setIndex([0, 2, 1, 2, 3, 1]); return g; };
  for (const [g, o] of [[lado([-X, 1], [X, 1], [0, 0, 1], 1), 7], [lado([X, -1], [-X, -1], [0, 0, -1], 0), 3], [extremo(1), 6], [extremo(-1), 6]]) {
    const m = new THREE.Mesh(g, mPared); m.renderOrder = o; m.frustumCulled = false; m.raycast = () => {}; grupo.add(m);
  }

  // Peana
  const peana = new THREE.Mesh(new THREE.BoxGeometry(X * 2 + 5, 2.6, BLOQUE.z * 2 + 5), new THREE.MeshStandardMaterial({ color: '#123b40', roughness: 0.42 }));
  peana.position.y = BLOQUE.fondo - 1.32; peana.receiveShadow = true; peana.name = 'peana'; grupo.add(peana);
  const chapa = new THREE.Mesh(new THREE.PlaneGeometry(46, 2.0), new THREE.MeshStandardMaterial({ map: letrero(), roughness: 0.35, metalness: 0.5 }));
  chapa.position.set(0, BLOQUE.fondo - 1.32, BLOQUE.z + 2.56); grupo.add(chapa);

  // Sombra suave bajo la peana
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d');
  k.filter = 'blur(14px)'; k.fillStyle = 'rgba(0,0,0,.55)'; k.fillRect(34, 30, 188, 68);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(X * 2.75, BLOQUE.z * 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.5 }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = BLOQUE.fondo - 3.2; sombra.renderOrder = -6; grupo.add(sombra);

  return { grupo, u, peana, sombra, reflejar: calidad.reflejo ? crearReflejo(u) : () => {} };
}

// Dibuja las formas grandes del buque vistas desde debajo del agua, para que el mar las refleje.
function crearReflejo(u) {
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.PerspectiveCamera(), sesgo = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const plano = new THREE.Plane(), corte = new THREE.Vector4(), q = new THREE.Vector4(), claro = new THREE.Color(); cam.layers.set(CAPA_REFLEJO); u.tReflejo.value = rt.texture;
  return (render, escena, camara, w, h, activo) => {
    u.uHayReflejo.value = activo && camara.position.y > 0.6 ? 1 : 0; if (!u.uHayReflejo.value) return;
    const W = Math.round(w / 2), H = Math.round(h / 2); if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
    camara.updateMatrixWorld(); const p = camara.position, m = new THREE.Vector3(0, 0, -1).applyQuaternion(camara.quaternion).add(p), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camara.quaternion);
    cam.position.set(p.x, -p.y, p.z); cam.up.set(up.x, -up.y, up.z); cam.lookAt(m.x, -m.y, m.z); cam.near = camara.near; cam.far = camara.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camara.projectionMatrix); cam.projectionMatrixInverse.copy(camara.projectionMatrixInverse);
    u.uMatReflejo.value.multiplyMatrices(sesgo, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // El plano cercano se inclina hasta la superficie: así no se cuela la obra viva (Lengyel).
    plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -0.02, 0)).applyMatrix4(cam.matrixWorldInverse); corte.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
    const P = cam.projectionMatrix, e = P.elements; q.set((Math.sign(corte.x) + e[8]) / e[0], (Math.sign(corte.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); corte.multiplyScalar(2 / corte.dot(q)); e[2] = corte.x; e[6] = corte.y; e[10] = corte.z + 1; e[14] = corte.w;
    const turbio = U.uTurbio.value, antes = render.getRenderTarget(), alfa = render.getClearAlpha(); render.getClearColor(claro); U.uTurbio.value = 0;
    // Sin sombras nuevas en esta pasada: esta cámara solo ve las formas grandes, y lo demás se quedaría sin la suya.
    const s = render.shadowMap, pendientes = s.needsUpdate; s.needsUpdate = false;
    render.setClearColor(0x000000, 0); render.setRenderTarget(rt); render.clear(); render.render(escena, cam); render.setRenderTarget(antes); s.needsUpdate = pendientes; render.setClearColor(claro, alfa); U.uTurbio.value = turbio;
  };
}

function letrero() {
  const c = document.createElement('canvas'); c.width = 1472; c.height = 64; const k = c.getContext('2d');
  k.fillStyle = '#c9a45c'; k.fillRect(0, 0, 1472, 64); k.fillStyle = '#1c2a2b'; k.font = '700 42px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillText('Fragata Ártabra F-404, un buque que no existe', 736, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
