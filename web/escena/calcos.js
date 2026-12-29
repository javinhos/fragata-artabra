// Calcomanías: rótulos, calados y chorretones que se pegan sobre cualquier superficie.
// Todas salen de una sola lámina pintada, así que se dibujan de una vez.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/BufferGeometryUtils.js';
import { Pintura } from './materiales.js';

const W = 2048, H = 1024, LETRA = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
// Dónde está cada dibujo dentro de la lámina: [x, y, ancho, alto] en píxeles.
const SITIO = { numeral: [0, 0, 1200, 384], nombre: [0, 400, 1200, 180], calados: [1240, 0, 96, 984], helicoptero: [0, 600, 900, 170], indicativo: [920, 600, 280, 170], aviso: [0, 790, 900, 80], noPisar: [0, 890, 500, 80] };
for (let i = 0; i < 5; i++) SITIO['chorro' + i] = [1360 + i * 134, 0, 128, 1000];

let hoja = null; // la lámina se pinta una vez, con el casco, y la comparten todas las piezas
export class Calcos {
  constructor(numeral, nombre) { this.geos = []; this.lamina = hoja ??= lamina(numeral, nombre); }

  // Pega un dibujo centrado en (a, b). «superficie» da el punto 3D de cada (a, b); se separa 1,2 cm para que no parpadee.
  // «sin»: qué parte del dibujo se deja fuera por abajo, de 0 a 1.
  pegar(que, superficie, a, b, ancho, alto, { lado = 1, separa = 0.012, sin = 0 } = {}) {
    b += alto * sin / 2; alto *= 1 - sin; let [px, py, pw, ph] = SITIO[que]; ph *= 1 - sin; const na = Math.max(1, Math.ceil(ancho / 1.2)), nb = Math.max(1, Math.ceil(alto / 0.5)), pos = [], uv = [], idx = [], e = 0.05;
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) {
      const A = a + (i / na - 0.5) * ancho, B = b + (j / nb - 0.5) * alto, p = new THREE.Vector3(...superficie(A, B));
      const ta = new THREE.Vector3(...superficie(A + e, B)).sub(new THREE.Vector3(...superficie(A - e, B))), tb = new THREE.Vector3(...superficie(A, B + e)).sub(new THREE.Vector3(...superficie(A, B - e)));
      p.addScaledVector(ta.cross(tb).normalize(), separa * lado); pos.push(p.x, p.y, p.z);
      uv.push((px + 1 + (lado > 0 ? i / na : 1 - i / na) * (pw - 2)) / W, 1 - (py + 1 + (1 - j / nb) * (ph - 2)) / H);
    }
    const n = nb + 1; for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const q = i * n + j, r = q + n; lado > 0 ? idx.push(q, r, q + 1, r, r + 1, q + 1) : idx.push(q, q + 1, r, r, q + 1, r + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.geos.push(g); return this;
  }

  fin(pieza, corta = true) {
    const m = new THREE.Mesh(mergeGeometries(this.geos), new Pintura({ color: '#ffffff', map: this.lamina, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, marcas: { CALCO: 1 } }));
    m.userData = { pieza, corta, mat: 'casco', sinBordes: true, calco: true }; m.receiveShadow = true; m.renderOrder = 1; m.raycast = () => {}; return m;
  }
}

function lamina(numeral, nombre) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d'), azar = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  const escribe = (que, texto, tam, sombra, color = '#e2e5e1') => {
    const [x, y, w, h] = SITIO[que]; k.font = `800 ${tam}px ${LETRA}`; k.textAlign = 'center'; k.textBaseline = 'alphabetic';
    const m = k.measureText(texto), alto = m.actualBoundingBoxAscent, esc = Math.min(1, (w - 30) / m.width); k.save(); k.translate(x + w / 2, y + h / 2 + alto / 2); k.scale(esc, 1);
    if (sombra) { k.fillStyle = 'rgba(16,20,22,1)'; for (let i = 1; i <= sombra; i++) k.fillText(texto, i, i); }
    k.fillStyle = color; k.fillText(texto, 0, 0); k.restore();
  };
  escribe('numeral', numeral, 480, 6); escribe('nombre', nombre.toUpperCase(), 210, 0);
  // El helicóptero va rotulado en gris, como todo lo que no quiere verse de lejos
  escribe('helicoptero', nombre.toUpperCase(), 190, 0, '#4b555a'); escribe('indicativo', '01', 190, 0, '#4b555a'); escribe('aviso', 'PELIGRO · ROTOR DE COLA', 84, 0, '#8e3024'); escribe('noPisar', 'NO PISAR', 84, 0, '#4b555a');
  // Calados: metros y decímetros pares, como en los barcos de verdad. La lámina cubre 4,3 m, de 2,1 a 6,4 m de calado.
  { const [x, y, w, h] = SITIO.calados; k.fillStyle = '#e6e8e2'; k.textAlign = 'center'; k.textBaseline = 'alphabetic'; for (let d = 22; d <= 62; d += 2) { const py = y + h * (1 - (d / 10 - 2.1) / 4.3); k.font = `800 ${d % 10 ? 44 : 54}px ${LETRA}`; k.fillText(d % 10 ? String(d % 10) : d / 10 + 'M', x + w / 2, py); } }
  // Chorretones: vetas finas que nacen juntas y se deshacen hacia abajo. Tres de óxido y dos de agua sucia.
  for (let v = 0; v < 5; v++) {
    const [x, y, w, h] = SITIO['chorro' + v], oxido = v < 3; k.save(); k.beginPath(); k.rect(x, y, w, h); k.clip();
    for (let i = 0; i < 46; i++) {
      const r = azar(i + v * 50), s = azar(i * 3.1 + v * 17), cx = x + w * (0.5 + (r - 0.5) * (0.35 + 0.5 * s)), l = h * (0.25 + 0.75 * azar(i * 7.7 + v)) * (1 - Math.abs(r - 0.5)), g = k.createLinearGradient(0, y, 0, y + l), a = (oxido ? 0.05 + 0.16 * s : 0.03 + 0.09 * s);
      const col = oxido ? (s > 0.6 ? '104,52,26' : '134,84,50') : '52,54,48'; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.03, `rgba(${col},${a * 1.6})`); g.addColorStop(0.35, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      k.strokeStyle = g; k.lineWidth = 1.5 + 9 * azar(i * 1.7 + v); k.lineCap = 'round'; k.beginPath(); k.moveTo(cx, y + 6); for (let q = 1; q <= 8; q++) k.lineTo(cx + (azar(i * 9 + q + v) - 0.5) * 7, y + 6 + l * q / 8); k.stroke();
    }
    k.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
