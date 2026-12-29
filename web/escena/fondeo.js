// Anclas, cadenas y molinete.
import * as THREE from 'three';
import { CARAS_CAJA, marcoEn } from './constructor.js';
import { cubiertaAlta, enCostado, HUECOS } from './casco.js';

const C = { corta: true }, SIN = { silueta: null };

export function crearFondeo(P) {
  const g = {}, an = P('ancla'), e = HUECOS[0];

  // El ancla recogida: la caña entra en el escobén y las uñas quedan apoyadas en el costado
  an.dosBandas(s => {
    const M = marcoEn(enCostado(s), s, e.a, e.y), o = { ...C, marco: M };
    // cruz y uñas: dos palas anchas que acaban en punta, con su nervio
    an.poliedro('oscuro', [[-0.82, -0.98, -0.5], [0.82, -0.98, -0.5], [0.72, -1.0, -0.06], [-0.72, -1.0, -0.06], [-0.86, -0.62, -0.5], [0.86, -0.62, -0.5], [0.74, -0.6, 0.02], [-0.74, -0.6, 0.02]], CARAS_CAJA, { ...o, bisel: 0.06 });
    for (const q of [1, -1]) {
      an.poliedro('oscuro', [[q * 0.2, -0.66, -0.4], [q * 0.86, -0.66, -0.42], [q * 0.84, -0.66, -0.16], [q * 0.22, -0.66, -0.1], [q * 0.6, 0.78, -0.24], [q * 0.74, 0.78, -0.24], [q * 0.73, 0.78, -0.18], [q * 0.61, 0.78, -0.17]], CARAS_CAJA, { ...o, bisel: 0.035 });
      an.poliedro('oscuro', [[q * 0.46, -0.6, -0.14], [q * 0.62, -0.6, -0.16], [q * 0.62, -0.6, -0.02], [q * 0.5, -0.6, 0], [q * 0.64, 0.5, -0.19], [q * 0.68, 0.5, -0.19], [q * 0.68, 0.5, -0.15], [q * 0.65, 0.5, -0.15]], CARAS_CAJA, { ...o, ...SIN, bisel: 0 });
    }
    // La caña sube inclinada y se pierde en el tubo del escobén
    an.poliedro('oscuro', [[-0.13, -0.8, -0.42], [0.13, -0.8, -0.42], [0.13, -0.8, -0.18], [-0.13, -0.8, -0.18], [-0.09, 0.72, -0.98], [0.09, 0.72, -0.98], [0.09, 0.8, -0.84], [-0.09, 0.8, -0.84]], CARAS_CAJA, { ...o, bisel: 0.03 });
    an.torno('gris', [[0.44, 0], [0.44, 0.06], [0.36, 0.09], [0.32, 0.03]], [0, 0.62, -0.84], 'z', { ...o, ...SIN, seg: 20 }); an.cil('negro', 0.33, 0.02, [0, 0.62, -0.82], 'z', { ...o, ...SIN, seg: 18, ao: 0.25 });
    an.cil('oscuro', 0.12, 0.6, [0, -0.8, 0.0], 'x', { ...o, ...SIN, seg: 12 });
  });

  // En cubierta: cabrestante, estopor y la cadena hasta el agujero del escobén
  const y = x => cubiertaAlta(x) + 0.03, eslabon = P('ancla'); eslabon.mas('oscuro', new THREE.TorusGeometry(0.1, 0.034, 5, 10), { esc: [1.55, 1, 1.05] });
  const cadena = [];
  an.dosBandas(s => {
    const x = 59.2, z = s * 1.05, b = y(x);
    an.torno('gris', [[0.86, 0], [0.86, 0.1], [0.74, 0.16], [0.7, 0.3], [0.52, 0.34], [0.52, 0.42]], [x, b, z], 'y', { ...C, seg: 26 });
    an.torno('oscuro', [[0.52, 0.4], [0.62, 0.42], [0.5, 0.5], [0.5, 0.56], [0.62, 0.64], [0.5, 0.66]], [x, b, z], 'y', { ...C, seg: 20 });   // barbotén, donde encajan los eslabones
    an.torno('grisClaro', [[0.46, 0.66], [0.36, 0.8], [0.34, 1.0], [0.42, 1.14], [0.5, 1.2], [0.5, 1.27], [0.4, 1.32], [0, 1.34]], [x, b, z], 'y', { ...C, seg: 24 });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; an.caja('grisClaro', [0.05, 0.3, 0.06], [x + Math.sin(a) * 0.37, b + 0.95, z + Math.cos(a) * 0.37], { ...C, ...SIN, rot: [0, a, 0] }); }
    an.caja('gris', [0.5, 0.42, 0.4], [x - 1.15, b + 0.2, z + s * 0.35], { ...C, bisel: 0.05 }); an.cil('gris', 0.035, 0.75, [x - 1.15, b + 0.75, z + s * 0.35], 'y', { ...C, ...SIN, seg: 8 }); an.mas('rojo', new THREE.TorusGeometry(0.21, 0.022, 6, 18), { ...C, ...SIN, pos: [x - 1.15, b + 1.13, z + s * 0.35], rot: [Math.PI / 2, 0, 0] });
    an.caja('gris', [0.62, 0.2, 0.5], [61.3, y(61.3) + 0.1, z * 1.02], { ...C, bisel: 0.04 }); for (const q of [1, -1]) an.caja('gris', [0.5, 0.34, 0.08], [61.3, y(61.3) + 0.3, z * 1.02 + q * 0.17], { ...C, ...SIN, bisel: 0.02 });
    an.torno('gris', [[0.4, 0], [0.4, 0.1], [0.32, 0.16], [0.24, 0.12]], [63.1, y(63.1) + 0.02, z * 1.06], 'y', { ...C, seg: 20 }); an.cil('negro', 0.27, 0.05, [63.1, y(63.1) + 0.07, z * 1.06], 'y', { ...C, ...SIN, seg: 18, ao: 0.4 });
    for (let i = 0; i < 15; i++) { const X = x + 0.5 + i * 0.235, q = Math.min(1, (X - x - 0.5) / 0.6); cadena.push({ pos: [X, y(X) + (1 - q) * 0.52 + q * (X > 61 && X < 61.6 ? 0.3 : 0.11) - (X > 62.9 ? 0.05 : 0), z * (1.02 + 0.04 * i / 15) + s * (1 - q) * 0.02], rot: [i % 2 ? Math.PI / 2 : 0.25, 0, X > 62.9 ? -0.6 : 0.05] }); }
  });
  an.sembrar(eslabon, cadena, C);

  // Bajo cubierta, la caja de cadenas (se ve con el casco abierto)
  const monton = [], azar = i => { const s = Math.sin(i * 57.3) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < 80; i++) { const r = Math.sqrt(azar(i + 0.3)) * 1.25, a = azar(i * 1.9) * 6.28; monton.push({ pos: [60.35 + r * Math.cos(a), -2.42 + azar(i + 0.5) * 1.35 * (1 - (r / 1.35) ** 2), -0.75 + 0.75 * r * Math.sin(a)], rot: [azar(i * 2.3) * 6, azar(i * 3.1) * 6, azar(i * 4.7) * 6], esc: [2.1, 2.1, 2.1] }); }
  const cae = []; for (let i = 0; i < 28; i++) cae.push({ pos: [60.6 - i * 0.012, -1 + i * 0.3, -1], rot: [0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2], esc: [1.35, 1.35, 1.35] }); an.sembrar(eslabon, [...monton, ...cae], { soloAbierto: true });
  g.ancla = an.fin();
  return g;
}
