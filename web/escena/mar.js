// El mar como un bloque de resina, igual que en un diorama: se ve la parte sumergida del buque
// y, en la vista interior, el bloque se corta por el mismo plano que el casco.
import * as THREE from 'three';
import { GLSL_CASCO } from './casco.js';
import { U, BLOQUE, GLSL_AGUA } from './sombreado.js';
import { UC, GLSL_CIELO } from './cielo.js';

export { BLOQUE };
export const CAPA_REFLEJO = 1; // lo que esté en esta capa se refleja en el agua

// ── Olas del viento ──
// Largo (m), altura media (m), rumbo respecto al viento (grados) y desfase. Las cortas son las que dan la escala.
// Cada una corre a la velocidad que le toca en agua profunda: ω = √(g·k).
const VIENTO = 199, LARGAS = [[24, 0.045, 0, 0.4], [17, 0.07, 18, 2.1], [12, 0.085, -14, 4.4], [8.5, 0.065, 32, 1.2], [6, 0.045, -38, 5.3]], CORTAS = [[4.2, 0.03, 10, 0.9], [3, 0.02, 55, 3.6], [2.1, 0.013, -60, 2.2]];
const n = v => { const s = v.toFixed(5); return s.includes('.') ? s : s + '.'; };
const sumar = olas => olas.map(([l, a, r, f]) => { const k = 2 * Math.PI / l, d = (VIENTO + r) * Math.PI / 180, x = k * Math.cos(d), z = k * Math.sin(d);
  return `f = ${n(x)}*w.x+${n(z)}*w.y-${n(Math.sqrt(9.81 * k))}*uT+${n(f)}; o += vec3(${n(a)}*sin(f), ${n(a * x)}*cos(f), ${n(a * z)}*cos(f));`; }).join('\n    ');

const comun = /* glsl */`
  uniform float uT, uVel, uOla, uAvance;
  ${GLSL_CASCO}
  // Altura y pendiente de las olas del viento. El agua pasa hacia popa según avanza el buque.
  vec3 olasLargas(vec2 p){ vec2 w = p+vec2(uAvance,0.); float f; vec3 o = vec3(0.); ${sumar(LARGAS)} return o*uOla; }
  vec3 olasCortas(vec2 p){ vec2 w = p+vec2(uAvance,0.); float f; vec3 o = vec3(0.); ${sumar(CORTAS)} return o*uOla; }
  // Cuña de Kelvin: las olas que arrastra el buque. Para cada punto se halla qué ola divergente y qué ola
  // transversal llegan hasta él; fuera de 19,5 grados no llega ninguna. x: metros a popa del origen; y: metros a crujía.
  vec2 kelvin(vec2 r){
    if (r.x < .3) return vec2(0.);
    float V = max(2.5, uVel*.514), K = 9.81/(V*V), t = max(.03, r.y/r.x), q = 1.-8.*t*t, raiz = sqrt(max(0.,q)), a = 4.*t;
    float td = (1.+raiz)/a, tt = (1.-raiz)/a, sd = sqrt(1.+td*td), st = sqrt(1.+tt*tt), kd = K*sd*sd;
    float cuna = smoothstep(-.7,.15,q)*smoothstep(0.,9.,r.x)/sqrt(1.+r.x*.09), fd = sin(K*sd*(r.x+r.y*td)+.6), ft = sin(K*st*(r.x+r.y*tt)+.6);
    float viva = exp(-kd*kd*.75); return vec2(cuna*(viva*fd+.3*ft), cuna*viva*fd);
  }
  // Altura del agua que mueve el buque: montón en la roda, cuña de proa, cuña de popa y lomo de la estela.
  float barco(vec2 p){
    float k = uVel/28., s = 66.-p.x, az = abs(p.y), d = az-max(0.,mangaFlot(p.x)), po = -69.6-p.x; if (k < .02) return 0.;
    float h = min(1.1, 1.75*k*k)*kelvin(vec2(s+3., max(0.,az-3.2*smoothstep(0.,26.,s)))).x + .55*k*k*kelvin(vec2(po+6., az)).x*smoothstep(-6.,4.,po);
    h += 1.15*k*k*exp(-max(0.,d)/1.5)*smoothstep(-2.4,1.2,s)*exp(-max(0.,s-1.)/5.);
    if (po > -1.) { float q = az/(7.+5.5*smoothstep(0.,20.,po)); h += k*(.5*exp(-pow((po-11.)/6.,2.))*exp(-q*q*2.6)-.2*exp(-max(0.,po)/3.2)*smoothstep(1.1,.7,q)*smoothstep(-1.,.2,po)+.12*exp(-pow((q-.93)/.16,2.))*smoothstep(0.,5.,po)); }
    return h;
  }
  float ola(vec2 p){ return olasLargas(p).x + barco(p); }
`;
// Luz que recibe la espuma, que es mate: sol con la sombra del buque y claridad del cielo.
const LUZ_ESPUMA = /* glsl */`
  vec3 luzEspuma(float cara, float sol){ return uEspuma*(uAguaLuz*vec3(.50,.56,.61)*(.7+.42*cara)+uSolCol*mix(1.,.72,uNoche)*(.12+.62*sol)*cara); }`;

export function crearMar(calidad) {
  const u = { ...U, ...UC, uVel: { value: 0 }, uOla: { value: 1 }, uAvance: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uBuque: { value: new THREE.Matrix4() }, uSolCol: { value: new THREE.Color('#fff3df') }, uCuerpo: { value: new THREE.Color('#0d3b40') }, uEspuma: { value: new THREE.Color('#e9f1f0') }, tReflejo: { value: null }, uMatReflejo: { value: new THREE.Matrix4() }, uHayReflejo: { value: 0 } };
  const conSombra = { ...u, ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights) }; // la sombra del buque cae también sobre el agua
  const grupo = new THREE.Group(); grupo.name = 'mar';
  const VARIA = /* glsl */`varying vec3 vP; varying vec2 vG;
    #include <common>
    #include <shadowmap_pars_vertex>
    void alMundo(vec3 p){ vP = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ]*vec4(p,1.);
      #endif
    }`;
  const SOMBRA = /* glsl */`
    #include <common>
    #include <packing>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>`;

  const sup = new THREE.PlaneGeometry(BLOQUE.x * 2, 1, ...calidad.malla); sup.rotateX(-Math.PI / 2); // z local de -0,5 a 0,5
  const mSup = new THREE.ShaderMaterial({
    uniforms: conSombra, lights: true, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: { REFLEJO: calidad.reflejo ? 1 : 0, FINO: calidad.detalle ? 1 : 0 },
    vertexShader: `uniform float uFrente; ${VARIA} ${comun}` + /* glsl */`
      void main(){ vec3 p = position; p.z = mix(-${BLOQUE.z.toFixed(1)}, uFrente, position.z + .5); vec3 o = olasLargas(p.xz); float e = .45, h = barco(p.xz);
        p.y = o.x+h; vG = o.yz+vec2(barco(p.xz+vec2(e,0.))-h, barco(p.xz+vec2(0.,e))-h)/e; alMundo(p); }`,
    fragmentShader: SOMBRA + GLSL_AGUA + comun + GLSL_CIELO + /* glsl */`
      uniform vec3 uSolCol, uCuerpo, uEspuma, uSol; uniform mat4 uInv, uMatReflejo; uniform sampler2D uOndas, uEspumaTex, tReflejo, uMancha; uniform float uHayReflejo, uNoche; varying vec3 vP; varying vec2 vG;
      ${LUZ_ESPUMA}
      const mat2 G1 = mat2(.906,.423,-.423,.906), G2 = mat2(.45,-.893,.893,.45);
      // Dibujo de la espuma: celdas anchas de lado a lado, otras menores y burbujas. De 0 (hueco) a 1 (borde).
      float encaje(vec2 w, out vec4 a){ a = texture2D(uEspumaTex, w*vec2(1.,.62)/24.); vec4 b = texture2D(uEspumaTex, G2*w/8.3+.3); return clamp(a.r*.5+b.r*.34+a.a*.3+b.a*.16-.12, 0., 1.); }
      // Reflejo de una luz pequeña en agua rizada.
      float destello(vec3 L, vec3 v, vec2 g, float var, float cn){ vec3 l = L-vP; float r2 = dot(l,l); vec3 h = normalize(v+l/sqrt(r2)); vec2 z = -h.xz/max(.05,h.y)-g; float va = var+.0022;
        return min(.75, 50./r2*exp(-dot(z,z)/(2.*va))/(6.2832*va)*(.02+.98*pow(1.-max(0.,dot(v,h)),5.))/(4.*max(.12,cn)*pow(max(.3,h.y),4.))); }
      void main(){
        vec3 b = (uInv*vec4(vP,1.)).xyz; float media = mangaEn(b.x, b.y), d = abs(b.z)-max(0.,media);  // d: distancia al costado
        if (d < -.12) discard;                                                                         // dentro del buque no hay mar
        vec3 v = cameraPosition-vP; float lejos = length(v); v /= lejos; float k = uVel/28.; bool abajo = cameraPosition.y < vP.y;
        vec2 w = vP.xz+vec2(uAvance, 0.); float pix = sqrt(length(dFdx(w))*length(dFdy(w)))+1e-4;    // metros que ocupa un píxel

        // ── Pendiente del agua ── La que no cabe en un píxel no se dibuja: se cuenta como rugosidad.
        vec2 g = vG; float fc = smoothstep(1.6,.35,pix), calma = .72+.56*smoothstep(.25,.75,texture2D(uMancha, w/130.).r);
        g += olasCortas(vP.xz).yz*fc;
        vec4 o1 = texture2D(uOndas, G1*w/24.+uT*vec2(.010,.004)); vec2 s1 = (o1.rg*2.-1.)/1.5*G1;
        g -= s1*calma*uOla;
        #if FINO
          vec4 o2 = texture2D(uOndas, G2*w/6.7-uT*vec2(.05,.02)); g -= (o2.rg*2.-1.)/1.5*G2*calma*.95;
          g -= (texture2D(uOndas, G1*G2*w/1.7-uT*vec2(.09,.05)).rg*2.-1.)/1.5*(G1*G2)*smoothstep(.06,.012,pix)*.8; // rizo de cerca
        #else
          vec4 o2 = o1;
        #endif
        float lg = log2(pix), var = .0016+.0085*calma*smoothstep(-3.6,.6,lg)+.011*calma*smoothstep(-5.5,-1.,lg);

        // ── Espuma ──
        float s0 = 66.-b.x, po = -69.6-b.x, az = abs(b.z), lado = sign(b.z), cubre = 0., burbujas = 0., borde = 0.;
        float m1 = texture2D(uMancha, w/41.).b, m2 = texture2D(uMancha, w/11.+.37).b;
        if (k > .02) {
          // Lengua de la roda: nace en el filo, se abre hacia fuera y se deshace hacia popa.
          { float an = .2+(.5+1.9*k)*smoothstep(-.5,7.,s0); cubre = max(cubre, 1.35*smoothstep(-.9,.3,s0)*exp(-max(0.,s0-2.5)/(3.5+6.*k))*smoothstep(0.,.3,k)*smoothstep(an*1.6,an*.2,d+(m2-.5)*.7*an)); }
          // Hilo del costado: casi nada a proa, cada vez más ancho hacia popa, con calvas y sin un borde fijo.
          { float an = .2+(.3+2.3*k)*smoothstep(12.,132.,s0)*(.25+1.2*m1)*(.6+.8*m2), hay = smoothstep(.25,.6,texture2D(uMancha, vec2(w.x/31.,lado*.31)).b+.4*smoothstep(60.,130.,s0)+.08); if (po < 0.) cubre = max(cubre, (.45+.75*k)*smoothstep(an*1.8,0.,d)*(.5+1.*m2)*mix(.4,1.,hay)*smoothstep(4.,22.,s0)); }
          // La ola de proa rompe suelta, lejos del casco: dos o tres manchas en diagonal.
          { vec2 q = kelvin(vec2(s0+3., max(0.,az-3.2*smoothstep(0.,26.,s0)))); float rompe = smoothstep(-.12,.42,q.y)*smoothstep(9.,17.,s0)*smoothstep(78.,40.,s0)*smoothstep(.36,.74,m1*.5+m2*.5);
            cubre = max(cubre, rompe*(.2+1.1*k)); burbujas = max(burbujas, rompe*k); }
          // Rastro de lo que ya rompió: vetas sueltas que se quedan atrás.
          { float resto = smoothstep(1.2,.0,abs(az-(6.+.27*s0))/(2.+.05*s0))*smoothstep(30.,55.,s0)*smoothstep(135.,80.,s0); cubre = max(cubre, k*.62*resto*smoothstep(.42,.75,m1)); }
          // Estela: se abre de golpe en los primeros veinte metros y luego casi nada.
          if (po > -.8) { float an = 8.1+5.6*smoothstep(-2.,21.,po)*(.55+.45*smoothstep(.1,.5,k))+.03*po, q = az/an+(m2-.5)*.3+(m1-.5)*.2, dentro = smoothstep(1.22,.86,q), carril = exp(-pow((az-3.9-.06*po)/2.1,2.));
            float vida = exp(-max(0.,po-4.)/(10.+38.*k)); borde = smoothstep(.8,.97,q)*dentro; burbujas = max(burbujas, dentro*exp(-max(0.,po)/70.)*smoothstep(0.,.3,k));
            cubre = max(cubre, dentro*(vida*(.62+.5*carril)+.28*borde+.1)*(.55+1.05*min(1.,k*1.6))); }
        }
        // Con mala mar rompen también las olas del viento.
        cubre = max(cubre, smoothstep(1.25,2.6,uOla)*.8*smoothstep(.12,.4,vP.y/max(1.,uOla)+(o1.b-.5)*.5)*smoothstep(.45,.75,m1));
        vec4 f1; float dib = encaje(w, f1), roce = smoothstep(5.,0.,d)*step(po,0.)*step(4.,s0); // pegada al casco la espuma se estira en hebras
        if (roce > 0.) dib = mix(dib, clamp(texture2D(uEspumaTex, vec2(w.x/9.,d/2.6)+.13).r*.75+texture2D(uEspumaTex, vec2(w.x/3.7,d/1.3)+.57).a*.55-.08,0.,1.), roce*.7);
        float umbral = 1.-cubre, masa = smoothstep(umbral-.02, umbral+.34, dib)*smoothstep(.02,.2,cubre);
        float densa = smoothstep(.85,1.3,cubre), fresca = smoothstep(.35,1.1,cubre); masa = max(masa, densa*.92);
        g = mix(g, g*.5, clamp(burbujas*.8,0.,.7)); // la estela aplana el rizo

        vec3 nn = normalize(vec3(-g.x, 1., -g.y)); vec3 col; float alfa, sombra = getShadowMask();
        if (abajo) { vec2 vh0 = normalize(v.xz+1e-5); // la superficie vista desde el agua: una ventana de luz arriba y espejo en los bordes
          float c0 = max(0., dot(nn, -v)), luz = smoothstep(.5,.8,c0+(o1.b-.5)*.3); col = mix(uAguaCol*uAguaLuz*1.25, cieloDe(normalize(vec3(-v.x,max(.25,-v.y),-v.z)), 5.)*1.15+uAguaCol*.4, luz); col *= 1.+1.6*dot(g, vh0); float nube = smoothstep(0.,1.1,cubre)*(.45+.55*dib)*(.7+.6*m2); col = mix(col, uEspuma*uAguaLuz*(.5+.35*dib), min(.8,nube*.8)); alfa = 1.; col = conAgua(col, vP, cameraPosition);
        } else {
          // Reflejo medio de una superficie rizada (Bruneton): con viento, el agua lejana refleja menos que un espejo.
          vec2 vh = normalize(v.xz+1e-5); float cn = max(.015, dot(nn,v)), sg = sqrt(var), F = .02+.98*pow(1.-cn, 5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5)); F = min(F,1.);
          vec3 r = reflect(-v,nn); r.y = sqrt(r.y*r.y+2.*var+.0012); r = normalize(r); vec3 ref = cieloDe(r, clamp(log2(330.*sg), 3., 6.))*vec3(.94,1.,1.03);
          #if REFLEJO
            // El costado reflejado se deshace en jirones: más cuanto más alto está lo que se refleja.
            vec4 q = uMatReflejo*vec4(vP.x, 0., vP.z, 1.); vec2 uvr = q.xy/q.w, tuerce = vec2(g.x*.5-g.y*.25, -abs(g.y)*.9-abs(g.x)*.5)*min(1.,55./lejos); vec4 bq = vec4(0.);
            for (int i=0;i<4;i++){ float fi = float(i); bq += textureLod(tReflejo, clamp(uvr+tuerce*vec2(.2,.34)*(.4+.4*fi)-vec2(0.,sg*.16*fi*min(1.,60./lejos)),.001,.999), 1.2+.7*fi)*.25; }
            ref = mix(ref, bq.rgb/max(.05,bq.a), bq.a*uHayReflejo*.75);
          #endif
          // Brillos del sol, repartidos según la rugosidad que no se dibuja.
          vec3 h = normalize(v+uSol); vec2 zeta = -h.xz/max(.05,h.y)-g; float va = var+.0008, bri = exp(-dot(zeta,zeta)/(2.*va))/(6.2832*va)*(.02+.98*pow(1.-max(0.,dot(v,h)),5.))/(4.*max(.12,cn)*pow(max(.3,h.y),4.)); bri = min(bri*.9, 9.)*sombra;
          // Color propio: casi negro mirando hacia abajo, verdoso en las crestas a contraluz y turquesa donde hay burbujas.
          float cresta = smoothstep(-.12,.5, vP.y+(o1.b-.5)*.25), contra = pow(max(0.,dot(v,-normalize(vec3(uSol.x,0.,uSol.z)))*.5+.5),2.);
          vec3 cuerpo = uCuerpo*uAguaLuz*(.42+.55*cresta+.45*contra*cresta)*(.72+.28*sombra);
          float turq = clamp(burbujas*(.35+.5*f1.b)+.22*masa+.3*k*smoothstep(2.5,0.,d)*step(0.,media)*smoothstep(40.,120.,s0),0.,.85); cuerpo = mix(cuerpo, (uAguaCol*1.15+uEspuma*.05)*uAguaLuz*(.7+.3*sombra), turq);
          float tapa = mix(.7, .93, clamp(cresta*.3+burbujas+cubre*.4,0.,1.)); tapa = mix(max(tapa,.985), tapa, smoothstep(1.5,9.,length(vec2(max(0.,max(-s0,po)), max(0.,d)))));
          col = cuerpo*tapa*(1.-F)+ref*F*(1.-.5*turq)+uSolCol*bri*(1.-masa); alfa = 1.-(1.-tapa)*(1.-F);
          #if FINO
            // De noche, las luces de costado y de popa se alargan en el agua. Cada una solo alumbra su sector.
            if (uNoche > .5) col += (vec3(.05,1.,.42)*destello(vec3(23.,14.6,7.6), v, g, var, cn)*step(0.,vP.z)*smoothstep(-.42,-.3,normalize(vP.xz-vec2(23.,7.6)).x)
              +vec3(1.,.1,.06)*destello(vec3(23.,14.6,-7.6), v, g, var, cn)*step(vP.z,0.)*smoothstep(-.42,-.3,normalize(vP.xz-vec2(23.,-7.6)).x)+vec3(1.,.86,.6)*destello(vec3(-71.,5.4,0.), v, g, var, cn)*smoothstep(-71.,-73.,vP.x))*(1.-masa);
          #endif
          // La espuma es mate y tiene cuerpo: se ilumina por la cara que mira al sol.
          vec4 f2; float lee = encaje(w+normalize(uSol.xz)*.22, f2), cara = clamp(.62+(dib-lee)*1.5+.35*(dot(nn,uSol)-uSol.y), .2, 1.15);
          vec3 blanca = luzEspuma(cara, sombra)*(.8+.2*smoothstep(.2,.8,dib))*mix(vec3(.70,.80,.83),vec3(1.),fresca); float opaca = masa*mix(.5,.97,max(densa,fresca*.75)); // la vieja es gris y deja ver el agua
          col = mix(col, blanca, opaca); alfa = mix(alfa, 1., opaca);
        }
        gl_FragColor = vec4(col, alfa);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const superficie = new THREE.Mesh(sup, mSup); superficie.renderOrder = 5; superficie.frustumCulled = false; superficie.receiveShadow = true; superficie.raycast = () => {};
  grupo.add(superficie);

  // Espuma con cuerpo a lo largo de la flotación: el agua que sube por la roda y el cordón del costado.
  const tira = new THREE.Mesh(cordonFlotacion(calidad.detalle ? 290 : 100, calidad.detalle ? 7 : 4), new THREE.ShaderMaterial({
    uniforms: conSombra, lights: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `${VARIA} ${comun}` + /* glsl */`
      uniform mat4 uBuque, uInv; uniform sampler2D uMancha, uEspumaTex; varying vec4 vC;
      void main(){ // position: x en la eslora, y de 0 (casco) a 1 (fuera), z la banda
        float k = uVel/28., s = 66.-position.x, u = position.y, lado = position.z; vec2 w = vec2(position.x+uAvance, lado*7.);
        // Texturas desenfocadas: con todo su detalle, la cresta salía a picos.
        float r1 = textureLod(uMancha, w/vec2(23.,30.), 3.).b, r2 = textureLod(uEspumaTex, w/6., 5.).a, r3 = textureLod(uMancha, vec2(w.x/4.3, lado*.3+u*.05), 4.).b, hay = smoothstep(.25,.6,texture2D(uMancha, vec2(w.x/31.,lado*.31)).b+.4*smoothstep(60.,130.,s)+.08);
        // La ola nace en el filo de la roda, sube pegada al casco y cae redonda, sin quiebros.
        float t = max(0.,s+.55)/(1.7+2.6*k), lengua = t*exp(1.-t)*smoothstep(0.,.3,k), hilo = smoothstep(8.,60.,s)*mix(.35,1.,hay)*smoothstep(0.,.25,k);
        float ancho = .12+lengua*(.5+1.9*k)+hilo*(.16+(.2+.9*k)*smoothstep(30.,132.,s)*(.4+1.2*r3)), alto = lengua*(.14+2.5*k*k)*(.6+.45*r1+.45*r3)+hilo*(.04+.3*k*k)*(.3+.8*r2+.6*r3);
        // Primera fila: gotas que saltan por encima de la cresta. Las demás: lomo y lámina que se extiende.
        float salto = max(0., 1.-u*7.), c = max(0., (u-.143)/.857), perfil = 1.-smoothstep(0.,.8,c)+salto*(.12+.3*r2+.3*r3)*lengua;
        float m0 = max(0., mangaFlot(position.x)); vec2 pie = (uBuque*vec4(position.x,0.,lado*m0,1.)).xz; float media = max(0., mangaEn(position.x, clamp((uInv*vec4(pie.x, ola(pie)+alto*perfil, pie.y, 1.)).y, -4., 6.)));
        vec3 p = (uBuque*vec4(position.x+lengua*.25*c, 0., lado*(media-.02+ancho*c*(.85+.4*r3)), 1.)).xyz; p.y = ola(p.xz)+alto*perfil+.07-.045*c; vC = vec4(s, u, max(lengua, hilo*.8), lengua); vG = vec2(0., lado*alto/max(.2,ancho)); alMundo(p);
        vec4 cerca = projectionMatrix*viewMatrix*vec4(p+normalize(cameraPosition-p)*.45, 1.); gl_Position.z = cerca.z/cerca.w*gl_Position.w; } // un poco por delante: el mar tiene la malla más basta y la mordía a triángulos`,
    fragmentShader: SOMBRA + /* glsl */`
      uniform float uAguaLuz, uNoche, uAvance, uFrente; uniform vec3 uSolCol, uEspuma, uSol; uniform sampler2D uEspumaTex, uMancha; varying vec3 vP; varying vec4 vC; varying vec2 vG;
      ${LUZ_ESPUMA}
      void main(){ if (vP.z > uFrente || cameraPosition.y < 0.) discard; vec2 w = vP.xz+vec2(uAvance,0.); float sube = vC.y*2.6+vC.x*.1; vec2 q = vec2(w.x, sube); vec4 a = texture2D(uEspumaTex, q/5.2), c = texture2D(uEspumaTex, vec2(q.x+q.y*.5, q.y)/1.7+.4), e = texture2D(uEspumaTex, q/.71+.2);
        // El agua sube lisa y se rompe en encaje por el borde de arriba y por el de fuera.
        float dib = clamp(a.r*.30+c.r*.30+a.a*.42+c.a*.24+e.a*.16-.2,0.,1.), filo = smoothstep(0.,.17,vC.y)*(1.-vC.y*vC.y), suelta = 1.-vC.w, hay = vC.z*(.3+1.25*filo)*mix(1., .45+.9*c.g, suelta), m = smoothstep(1.-hay, 1.45-hay, dib+.12)*smoothstep(0.,.12,vC.z);
        m = max(m, .5*vC.w*filo*smoothstep(.1,.5,vC.w)); m *= mix(1., .8, suelta); if (m < .02) discard; // un velo de agua blanca entre el encaje
        float bulto = (a.a-.5)*.9+(c.a-.5)*.9+(e.a-.5)*.5; vec3 n = normalize(vec3((c.g-.35)*.8, .9, sign(vG.y)*min(1.3,abs(vG.y))+(c.a-.5)*1.4)); float cara = clamp(.12+.85*max(0.,dot(n,uSol))+bulto*.75, .1, 1.12);
        gl_FragColor = vec4(luzEspuma(cara, getShadowMask())*(.74+.26*dib)*mix(vec3(.80,.90,.92),vec3(1.),smoothstep(.2,.8,m)), m*.94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  tira.renderOrder = 6; tira.frustumCulled = false; tira.receiveShadow = true; tira.raycast = () => {}; grupo.add(tira);

  // El agua del fondo: las caras del bloque vistas por dentro. Lo que no tape el buque se pierde en el azul.
  const caja = new THREE.BoxGeometry(BLOQUE.x * 2, -BLOQUE.fondo, 1).translate(0, BLOQUE.fondo / 2, 0);
  const fondo = new THREE.Mesh(caja, new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: `uniform float uFrente; varying vec3 vP; varying vec3 vN; void main(){ vec3 p = position; vN = normal; if (p.y > -.5) p.y = 2.5; p.z = mix(-${BLOQUE.z.toFixed(1)}, uFrente, p.z+.5); vP = p; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `${GLSL_AGUA} ${comun} uniform sampler2D uEspumaTex; varying vec3 vP, vN; void main(){ if (vN.y > .5 || (vP.y > -1.5 && vP.y > ola(vP.xz))) discard; // las paredes llegan justo hasta la ola
      float h = max(0., -vP.y), suelo = step(vN.y,-.5);
      // Red de luz que las olas dibujan en el suelo del bloque.
      float ca = texture2D(uEspumaTex, vP.xz/34.+uT*.004).r*texture2D(uEspumaTex, vP.zx/27.-uT*.005).a;
      vec3 c = uAguaCol*uAguaLuz*exp(-APAGA*h)*mix(.95, 1.25+1.1*ca, suelo)*(abs(vN.x) > .5 ? .82 : 1.); gl_FragColor = vec4(conAgua(c, vP, cameraPosition), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); fondo.frustumCulled = false; fondo.raycast = () => {}; fondo.renderOrder = -5; grupo.add(fondo);

  // Lo que remueven las hélices: dos mangas de burbujas que se retuercen y se abren hacia popa.
  const mangas = new THREE.Mesh(mangasDeHelice(calidad.detalle ? 20 : 10), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.FrontSide,
    vertexShader: `uniform mat4 uBuque; varying vec3 vP, vN, vQ; void main(){ vQ = vec3(uv, position.x); vP = (uBuque*vec4(position,1.)).xyz; vN = mat3(uBuque)*normal; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${GLSL_AGUA} uniform float uVel, uAvance, uT; uniform sampler2D uMancha, uEspumaTex; uniform vec3 uEspuma; varying vec3 vP, vN, vQ; void main(){ if (vP.z > uFrente || vP.y > .1) discard; float k = uVel/28., x = -vQ.z-62.4, giro = vQ.x+vQ.y*x*.05;
      vec2 q = vec2((vQ.z+uAvance*.75)/13., giro*2.); float nu = texture2D(uMancha,q).b*.55+texture2D(uMancha,q*vec2(2.7,2.)+.4).b*.45, fina = texture2D(uEspumaTex,q*vec2(4.,3.)).a, canto = pow(abs(dot(normalize(vN),normalize(cameraPosition-vP))),2.2);
      float a = canto*smoothstep(.34,.95,nu+.3*fina)*smoothstep(0.,3.,x)*exp(-x/(9.+16.*k))*smoothstep(.05,.6,k)*.34; if (a < .01) discard;
      gl_FragColor = vec4(conAgua((uEspuma*.62+uAguaCol*.6)*uAguaLuz*(.75+.5*fina), vP, cameraPosition), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); mangas.renderOrder = 1; mangas.frustumCulled = false; mangas.raycast = () => {}; grupo.add(mangas);

  // Paredes del bloque, como resina pulida: reflejo del cielo, filo del agua, aristas y la nube de burbujas de la estela.
  const mPared = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.FrontSide,
    vertexShader: `uniform float uFrente; ${comun}` + /* glsl */`
      attribute vec4 aTipo; varying vec3 vP; varying vec4 vTipo; varying float vH;
      void main(){ vec3 p = position; p.z = abs(aTipo.x) > .5 ? mix(-${BLOQUE.z.toFixed(1)}, uFrente, p.z) : p.z < 0. ? -${BLOQUE.z.toFixed(1)} : uFrente; vH = ola(p.xz); if (p.y > -.5) p.y = vH; vP = p; vTipo = aTipo; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL_AGUA + `uniform float uT, uVel, uAvance; ${GLSL_CASCO}` + GLSL_CIELO + /* glsl */`
      uniform mat4 uInv; uniform sampler2D uMancha, uEspumaTex; uniform vec3 uEspuma; varying vec3 vP; varying vec4 vTipo; varying float vH;
      void main(){
        if (vTipo.w > .5) { vec3 b = (uInv*vec4(vP,1.)).xyz; if (b.x > -70.4 && b.x < rodaBaja(b.y) && b.y > quilla(b.x) && abs(b.z) < 9.) discard; }
        vec3 v = normalize(cameraPosition-vP), n = vTipo.xyz; float h = vH-vP.y, F = .04+.7*pow(1.-max(0.,dot(n,v)),5.), punta = abs(n.x), s = punta > .5 ? vP.z : vP.x;
        vec3 r = reflect(-v,n); vec3 c = cieloDe(r, 2.5)*F; float a = F;
        vec3 agua = uAguaCol*uAguaLuz*(punta > .5 ? .78 : 1.05);
        // Bajo el filo, la cara inferior de la superficie hace de espejo: una franja más intensa y desigual.
        float ru = texture2D(uMancha, vec2(s/17., .2)).b, ru2 = texture2D(uMancha, vec2(s/3.1, .7)).b, espejo = smoothstep(.5+.7*ru, .0, h); c = mix(c, agua*(.72+.25*ru), espejo*.8); a = mix(a, .97, espejo*.8);
        // Haces de sol que entran por la superficie y se abren hacia el fondo.
        float hp = max(0.,-vP.y); vec2 q = vec2((s+hp*.75)/46.+uT*.0016, .3+hp/400.);
        float haz = texture2D(uMancha,q).r*.6+texture2D(uMancha,q*vec2(3.3,1.)+.4).b*.4; c += uAguaCol*uAguaLuz*smoothstep(.35,1.,haz)*exp(-hp*.2)*.2;
        // Corte de la nube de burbujas en la pared de popa, blanca arriba y deshilachada abajo.
        if (n.x < -.5) { float k = uVel/28., az = abs(vP.z), an = 14.5; vec2 qb = vec2(vP.z/9., vP.y/6.); float nu = texture2D(uMancha,qb).r*.6+texture2D(uMancha,qb*2.7+.3).b*.4, hondo = 3.6*(1.-pow(min(1.,az/an),3.))*(.45+.9*nu);
          float nube = smoothstep(hondo, hondo*.15, h)*smoothstep(an,an-2.5,az)*smoothstep(.05,.4,k); c = mix(c, (uAguaCol*.7+uEspuma*.42)*uAguaLuz*(.75+.4*nu), nube*.82); a = mix(a, .96, nube*.82); }
        // Menisco: filo blanco, fino y partido.
        float grueso = .03+.085*ru2*ru2, fil = smoothstep(grueso, grueso*.2, h)*smoothstep(.15,.6,ru+.25*ru2); c = mix(c, uEspuma*uAguaLuz*.8, fil*.8); a = max(a, fil*.85);
        // Arista del bloque y filo de luz al pie.
        float ar = smoothstep(.16,.03, punta > .5 ? min(${BLOQUE.z.toFixed(1)}+vP.z, uFrente-vP.z) : ${BLOQUE.x.toFixed(1)}-abs(vP.x)), pie = smoothstep(.22,.04, vP.y-(${BLOQUE.fondo.toFixed(1)})); c = mix(c, (uAguaCol*1.4+.22)*uAguaLuz, max(ar*.7,pie*.45)); a = max(a, max(ar*.75,pie*.5));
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
  const X = BLOQUE.x; // los extremos llegan hasta el corte con tramos que se reparten entre una pared y la otra
  const extremo = s => { const N = 56, pos = [], t = [], idx = []; for (let i = 0; i <= N; i++) { pos.push(s * X, BLOQUE.fondo, i / N, s * X, 0, i / N); t.push(s, 0, 0, 0, s, 0, 0, 0); if (i < N) { const k = i * 2; idx.push(...(s > 0 ? [k, k + 1, k + 2, k + 2, k + 1, k + 3] : [k, k + 2, k + 1, k + 2, k + 3, k + 1])); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute(t, 4)); g.setIndex(idx); return g; };
  for (const [g, o] of [[lado([-X, 1], [X, 1], [0, 0, 1], 1), 7], [lado([X, -1], [-X, -1], [0, 0, -1], 0), 3], [extremo(1), 6], [extremo(-1), 6]]) {
    const m = new THREE.Mesh(g, mPared); m.renderOrder = o; m.frustumCulled = false; m.raycast = () => {}; grupo.add(m);
  }

  // Peana de moldura, lacada y satinada, con su placa.
  const y0 = BLOQUE.fondo, peana = new THREE.Mesh(moldura(X, BLOQUE.z, [[0.01, -0.03], [0.05, 0], [0.5, 0], [0.58, -0.07], [0.58, -0.3], [0.66, -0.38], [1, -0.42], [1.35, -0.58], [1.55, -0.84], [1.62, -1.02], [2.1, -1.08], [2.22, -1.18], [2.22, -3.1], [2.16, -3.2], [-1, -3.2]].map(([s, y]) => [s, y0 + y])), new THREE.MeshPhysicalMaterial({ color: '#123b40', roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.18 }));
  peana.receiveShadow = true; peana.name = 'peana'; grupo.add(peana);
  // La tapa: solo se ve al abrir el casco, cuando se retira medio bloque de mar
  const tapa = new THREE.Mesh(new THREE.PlaneGeometry(X * 2 + 0.04, BLOQUE.z * 2 + 0.04).rotateX(-Math.PI / 2).translate(0, y0 - 0.02, 0), new THREE.MeshStandardMaterial({ color: '#0f3035', roughness: 0.9, envMapIntensity: 0.4 })); peana.add(tapa);
  const rotulo = letrero(), chapa = new THREE.Mesh(new THREE.PlaneGeometry(42, 1.6), new THREE.MeshStandardMaterial({ map: rotulo, emissiveMap: rotulo, emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.32, metalness: 0.85 }));
  chapa.position.set(0, y0 - 2.14, BLOQUE.z + 2.24); grupo.add(chapa);

  // Sombra suave bajo la peana
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d');
  k.filter = 'blur(14px)'; k.fillStyle = 'rgba(8,26,32,.55)'; k.fillRect(34, 30, 188, 68);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(X * 2.75, BLOQUE.z * 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.5 }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = y0 - 3.25; sombra.renderOrder = -6; grupo.add(sombra);

  return { grupo, u, peana, chapa, sombra, reflejar: calidad.reflejo ? crearReflejo(u) : () => {} };
}

// Tira que recorre la flotación por las dos bandas, con más puntos hacia proa.
function cordonFlotacion(n, m) {
  const pos = [], idx = [];
  for (const lado of [1, -1]) { const base = pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n; pos.push(66.9 - 136.4 * (0.12 * t + 0.88 * t * t), j / m, lado); if (i < n && j < m) { const a = base + i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
// Dos tubos que se abren hacia popa desde cada hélice. En uv van la vuelta y el sentido de giro.
function mangasDeHelice(n) {
  const pos = [], nor = [], uv = [], idx = [], X0 = -62.4, X1 = -97;
  for (const s of [1, -1]) { const base = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= 16; j++) { const t = i / n, a = j / 16 * 2 * Math.PI, r = 1.55 + 1.5 * t; pos.push(X0 + (X1 - X0) * t, -4.13 + 1.3 * t + r * Math.sin(a) * 0.95, s * (3.8 + 0.6 * t) + r * Math.cos(a)); nor.push(0, Math.sin(a), Math.cos(a)); uv.push(j / 16, s); if (i < n && j < 16) { const k = base + i * 17 + j; idx.push(k, k + 1, k + 17, k + 1, k + 18, k + 17); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// Moldura en marco: un perfil [cuánto sobresale, altura] que da la vuelta al bloque con las esquinas a inglete.
function moldura(x, z, perfil) {
  const pos = [], idx = [];
  for (const [ax, az, bx, bz] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) for (let i = 1; i < perfil.length; i++) { const k = pos.length / 3;
    for (const [s, y] of [perfil[i - 1], perfil[i]]) pos.push(ax * (x + s), y, az * (z + s), bx * (x + s), y, bz * (z + s)); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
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
    plano.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.3, 0)).applyMatrix4(cam.matrixWorldInverse); corte.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
    const P = cam.projectionMatrix, e = P.elements; q.set((Math.sign(corte.x) + e[8]) / e[0], (Math.sign(corte.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); corte.multiplyScalar(2 / corte.dot(q)); e[2] = corte.x; e[6] = corte.y; e[10] = corte.z + 1; e[14] = corte.w;
    const turbio = U.uTurbio.value, antes = render.getRenderTarget(), alfa = render.getClearAlpha(); render.getClearColor(claro); U.uTurbio.value = 0;
    // Sin sombras nuevas en esta pasada: esta cámara solo ve las formas grandes, y lo demás se quedaría sin la suya.
    const s = render.shadowMap, pendientes = s.needsUpdate; s.needsUpdate = false;
    render.setClearColor(0x000000, 0); render.setRenderTarget(rt); render.clear(); render.render(escena, cam); render.setRenderTarget(antes); s.needsUpdate = pendientes; render.setClearColor(claro, alfa); U.uTurbio.value = turbio;
  };
}

function letrero() {
  const c = document.createElement('canvas'); c.width = 1680; c.height = 64; const k = c.getContext('2d');
  k.fillStyle = '#c4a468'; k.fillRect(0, 0, 1680, 64); k.strokeStyle = '#3a3222'; k.lineWidth = 2; k.strokeRect(5, 5, 1670, 54); k.fillStyle = '#57492c'; for (const x of [20, 1660]) { k.beginPath(); k.arc(x, 32, 7, 0, 7); k.fill(); } k.fillStyle = '#1c2224'; k.font = '700 44px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillText('Fragata Ártabra F-404, un buque que no existe', 840, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
