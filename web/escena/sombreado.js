// Lo que comparten todos los sombreadores: los valores comunes, el agua del bloque
// y una pantalla completa para dibujar texturas y efectos.
import * as THREE from 'three';

// Revelado de la foto: la curva AgX, que no quema los blancos ni ciega las sombras, con algo más de contraste y color.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/, /* glsl */`
  vec3 CustomToneMapping(vec3 color){ vec3 c = pow(AgXToneMapping(color), vec3(1.32))*1.16; float l = dot(c, vec3(.2126,.7152,.0722)); return clamp(mix(vec3(l), c, 1.34), 0., 1.); }`);

// El corte del casco se comprueba dentro de lo que de verdad se ve de cada triángulo. Si no, al suavizar los bordes,
// lo que está casi de canto se saltaba el plano y salpicaba de puntos blancos el perfil rojo.
for (const k of ['clipping_planes_pars_vertex', 'clipping_planes_pars_fragment']) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace('varying vec3 vClipPosition', 'centroid varying vec3 vClipPosition');

export const BLOQUE = { x: 98, z: 33, fondo: -11 };

// Un solo objeto para todos los materiales: se cambia aquí y se enteran todos.
export const U = {
  uT: { value: 0 }, uFrente: { value: BLOQUE.z }, uTurbio: { value: 1 }, uSol: { value: new THREE.Vector3(0.5, 0.67, 0.55) },
  uPx: { value: 0.0006 }, // metros que mide un píxel a un metro de la cámara
  uFaro: { value: Array.from({ length: 18 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFaroCol: { value: Array.from({ length: 18 }, () => new THREE.Color(0, 0, 0)) }, // luces de noche: sitio y alcance, y color
  uAguaCol: { value: new THREE.Color('#1d5f66') }, uAguaLuz: { value: 1 }, uNoche: { value: 0 },
  uLocales: { value: null }, uLampara: { value: 0.6 }, // luz de dentro: plano del buque con lo que alumbra cada lámpara, y fuerza
  uChapa: { value: null }, uGrano: { value: null }, uCubierta: { value: null }, uMancha: { value: null }, uEspumaTex: { value: null }, uOndas: { value: null },
};

// Agua entre la cámara y un punto. Se calcula qué tramo de la visual pasa por dentro del bloque:
// cuanto más largo, más se pierde el color (el rojo, primero) y más se ve el del agua.
export const GLSL_AGUA = /* glsl */`
  uniform float uFrente, uTurbio, uAguaLuz; uniform vec3 uAguaCol;
  // Desde arriba el agua es turbia y tapa pronto la obra viva. A través de la pared de resina es más clara: se ve el buque entero.
  const vec3 ABSORBE_ARRIBA = vec3(1.15, .34, .30), ABSORBE_PARED = vec3(.085, .026, .021);
  const float APAGA = .07; // cuánta luz del cielo se pierde por metro de fondo
  float tramoAgua(vec3 cam, vec3 d, float largo, out float t0) {
    vec3 mn = vec3(-${BLOQUE.x.toFixed(1)}, ${BLOQUE.fondo.toFixed(1)}, -${BLOQUE.z.toFixed(1)}), mx = vec3(${BLOQUE.x.toFixed(1)}, 0., uFrente);
    vec3 dd = mix(d, vec3(1e-5), lessThan(abs(d), vec3(1e-5)));
    vec3 a = (mn-cam)/dd, b = (mx-cam)/dd, lo = min(a,b), hi = max(a,b);
    t0 = max(0., max(lo.x, max(lo.y, lo.z)));
    return max(0., min(largo, min(hi.x, min(hi.y, hi.z))) - t0);
  }
  vec3 conAgua(vec3 c, vec3 P, vec3 cam) {
    vec3 d = P - cam; float largo = length(d), t0; d /= largo;
    float s = tramoAgua(cam, d, largo, t0); if (s <= 0.) return c;
    float h0 = max(0., -(cam.y + d.y*t0)), hP = max(0., -P.y), arriba = step(.001,t0)*smoothstep(.12,.02,h0); vec3 e = mix(ABSORBE_PARED, ABSORBE_ARRIBA, arriba)*uTurbio;
    s *= mix(1., smoothstep(.4,.75,hP), arriba); // el agua baja de cero en el valle de cada ola: lo que asoma ahí está seco
    vec3 e2 = max(e - APAGA*d.y, vec3(.004));
    vec3 brillo = uAguaCol*uAguaLuz*exp(-APAGA*h0) * e*(1.-exp(-e2*s))/e2;
    return c*exp(-e*s)*exp(-APAGA*hP*.6) + brillo;
  }
`;

// Ruido que se repite cada «p» celdas, para texturas sin costura.
export const GLSL_RUIDO = /* glsl */`
  float azar(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  vec2 azar2(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
  float ruidoP(vec2 x, vec2 p){ vec2 i = floor(x), f = fract(x); f = f*f*f*(f*(f*6.-15.)+10.);
    return mix(mix(azar(mod(i,p)), azar(mod(i+vec2(1,0),p)), f.x), mix(azar(mod(i+vec2(0,1),p)), azar(mod(i+vec2(1,1),p)), f.x), f.y); }
  float nubeP(vec2 x, vec2 p){ float s = 0., a = .5; for (int i=0;i<5;i++){ s += a*ruidoP(x,p); x = x*2.+17.; p *= 2.; a *= .5; } return s/.97; }
  vec2 celdaP(vec2 x, vec2 p){ vec2 i = floor(x), f = fract(x); float a = 9., b = 9.;
    for (int j=-1;j<=1;j++) for (int k=-1;k<=1;k++){ vec2 g = vec2(k,j), r = g + azar2(mod(i+g,p)) - f; float d = dot(r,r); if (d<a){ b=a; a=d; } else if (d<b) b=d; }
    return sqrt(vec2(a,b)); }
`;

// Un triángulo que cubre la pantalla. Lo usan las texturas y los efectos de imagen.
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const lamina = new THREE.Mesh(tri); lamina.frustumCulled = false;
export const VERTICE_PANTALLA = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// Manda compilar un material de pantalla sin esperar a que termine: así se preparan varios a la vez.
export function preparar(render, material, destino = null) {
  const antes = render.getRenderTarget(); lamina.material = material; render.setRenderTarget(destino); render.compile(lamina, cam); render.setRenderTarget(antes);
}
export function pasada(render, material, destino = null) {
  const antes = render.getRenderTarget(), auto = render.shadowMap.autoUpdate, lista = render.shadowMap.needsUpdate;
  render.shadowMap.needsUpdate = false; render.shadowMap.autoUpdate = false;
  lamina.material = material; render.setRenderTarget(destino); render.render(lamina, cam); render.setRenderTarget(antes);
  render.shadowMap.autoUpdate = auto; render.shadowMap.needsUpdate = lista;
}
