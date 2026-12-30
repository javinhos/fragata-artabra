// Mapa 3D del código: un bloque por archivo, agrupados por capa. Más líneas, bloque más alto.
import * as THREE from 'three';
import { MODULOS, CAPAS } from '../datos/modulos.js';
import { CODIGO } from '../datos/codigo.js';

const AN = 15, FO = 9.5, HUECO = 2.2;
const FILAS = [[['datos', 2], ['sim', 4], ['fuera', 3]], [['escena', 7], ['ui', 3]]]; // capas de cada fila, con sus columnas
const PASILLO = 14; // entre la fila de atrás y la de delante

export function crearMapaCodigo() {
  const raiz = new THREE.Group(), piezas = new Map(), ancho = f => f.reduce((a, [, c]) => a + c * (AN + HUECO) + HUECO + 6, -6);
  FILAS.forEach((fila, nf) => { let x = -ancho(fila) / 2; for (const [capa, cols] of fila) {
    const suyos = MODULOS.filter(m => m.capa === capa).sort((a, b) => CODIGO[b.archivo].lineas - CODIGO[a.archivo].lineas);
    const filas = Math.ceil(suyos.length / cols), w = cols * (AN + HUECO) + HUECO, f = filas * (FO + HUECO) + HUECO + 6;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, f), new THREE.MeshStandardMaterial({ color: new THREE.Color(CAPAS[capa].color).multiplyScalar(0.55), roughness: 0.8 }));
    const z0 = (nf ? 1 : -1) * (PASILLO + f) / 2; // cada fila crece hacia fuera: por muchos archivos que haya, no tapa a la otra
    base.position.set(x + w / 2, -0.6, z0); base.receiveShadow = true; raiz.add(base);
    const rot = letra(CAPAS[capa].nombre, w - 2, 4.4, { tinta: '#ffffff', fondo: null, tam: 0.8 }); rot.rotation.x = -Math.PI / 2; rot.position.set(x + w / 2, 0.03, z0 + f / 2 - 3); raiz.add(rot);
    suyos.forEach((m, i) => {
      const alto = 1.6 + CODIGO[m.archivo].lineas / 26, g = new THREE.Group();
      const c = new THREE.Mesh(new THREE.BoxGeometry(AN, alto, FO), new THREE.MeshStandardMaterial({ color: CAPAS[capa].color, roughness: 0.55 })); c.position.y = alto / 2; c.castShadow = c.receiveShadow = true; c.userData.mat = 'bloque'; g.add(c);
      const t = letra(m.nombre, AN - 1, FO - 1, { tinta: '#13282b', fondo: '#ffffff' }); t.rotation.x = -Math.PI / 2; t.position.y = alto + 0.04; g.add(t); t.userData.sinTocar = true;
      g.position.set(x + HUECO + AN / 2 + (i % cols) * (AN + HUECO), 0, z0 - f / 2 + HUECO + FO / 2 + Math.floor(i / cols) * (FO + HUECO));
      g.userData.pieza = m.id; raiz.add(g); piezas.set(m.id, [g]);
    });
    x += w + 6;
  } });
  raiz.updateMatrixWorld(true);
  return { raiz, piezas };
}

// Rótulo pintado en un plano, partido en dos líneas si no cabe.
function letra(texto, w, h, { tinta, fondo, tam = 0.36 }) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const k = c.getContext('2d');
  if (fondo) { k.fillStyle = fondo; k.beginPath(); k.roundRect(0, 0, c.width, c.height, 18); k.fill(); }
  let px = Math.round(c.height * tam); const pon = () => { k.font = `800 ${px}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`; }; pon();
  let lineas = [texto];
  if (k.measureText(texto).width > c.width * 0.9 && texto.includes(' ') && fondo) { const p = texto.split(' '), mitad = Math.ceil(p.length / 2); lineas = [p.slice(0, mitad).join(' '), p.slice(mitad).join(' ')]; }
  while (px > 20 && Math.max(...lineas.map(l => k.measureText(l).width)) > c.width * 0.92) { px -= 4; pon(); }
  k.fillStyle = tinta; k.textAlign = 'center'; k.textBaseline = 'middle'; lineas.forEach((l, i) => k.fillText(l, c.width / 2, c.height / 2 + (i - (lineas.length - 1) / 2) * px * 0.95 + px * 0.04));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
}
