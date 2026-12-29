// Etiquetas HTML que siguen a un punto del modelo 3D.
import * as THREE from 'three';
export class Marcas {
  constructor(nodo, mundo) { this.nodo = nodo; this.mundo = mundo; this.m = new Map(); this.v = new THREE.Vector3(); mundo.alPintar.push(() => this.colocar()); }
  // lista: [{ id, clase, texto, pos: [x, y, z], raiz }]
  poner(lista) {
    const vistas = new Set();
    for (const x of lista) {
      vistas.add(x.id);
      let o = this.m.get(x.id);
      if (!o) { o = { n: document.createElement('div') }; this.nodo.append(o.n); this.m.set(x.id, o); }
      if (o.texto !== x.texto) o.n.textContent = o.texto = x.texto;
      o.n.className = 'marca ' + x.clase; o.pos = x.pos; o.raiz = x.raiz ?? this.mundo.buque;
    }
    for (const [id, o] of this.m) if (!vistas.has(id)) { o.n.remove(); this.m.delete(id); }
  }
  colocar() {
    const puestas = [];
    for (const o of this.m.values()) {
      const v = this.v.set(...o.pos).applyMatrix4(o.raiz.matrixWorld).project(this.mundo.camara);
      const fuera = v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1;
      let x = (v.x + 1) / 2 * this.mundo.ancho, y = (1 - v.y) / 2 * this.mundo.alto;
      o.an ??= o.n.offsetWidth; if (o.n.textContent.length !== o.largo) { o.largo = o.n.textContent.length; o.an = o.n.offsetWidth; }
      if (!fuera) { // si dos se pisan, la segunda sube un poco
        for (let k = 0; k < 6 && puestas.some(p => Math.abs(p.x - x) < (p.an + o.an) / 2 + 6 && Math.abs(p.y - y) < 27); k++) y -= 14;
        x = Math.max(o.an / 2 + 6, Math.min(this.mundo.ancho - o.an / 2 - 6, x)); puestas.push({ x, y, an: o.an });
      }
      o.n.style.visibility = fuera ? 'hidden' : 'visible';
      o.n.style.transform = `translate(${(x - o.an / 2).toFixed(1)}px, ${(y - 30).toFixed(1)}px)`;
    }
  }
}
