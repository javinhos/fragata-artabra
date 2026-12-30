// El buque en fotos, para navegadores que no pueden dibujar 3D. Cada foto lleva un mapa que dice
// qué pieza hay en cada punto, así que se puede señalar, elegir, filtrar y averiar igual que en el modelo.
// Tiene los mismos mandos que Mundo, Explorador y Efectos: el resto de la web no nota la diferencia.
// Las fotos se hacen con: npm run fotos
import * as THREE from 'three';
import { abrirMapa } from './mapa-fotos.js';

const RUTA = new URL('../fotos/', import.meta.url);
const suave = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const AMARILLO = rgb('#ffc629'), MAGENTA = rgb('#ff2fae'), GRIS = rgb('#d3dad7'), ROJO = rgb('#e02d22'), AMBAR = rgb('#f0a30a');
const GRANDES = new Set(['casco', 'mamparos', 'anillo', 'ejes']), SUAVES = new Set(['casco', 'mamparos']);
const ZOOM = 5; // más allá, la foto se ve borrosa

export class MundoFotos {
  constructor(lienzo, { oscuro = false, calma = false } = {}) {
    Object.assign(this, { lienzo, oscuro, calma, corte: 0, corteMeta: 0, apagon: 0, vistaActual: 'exterior', alPintar: [], margenArriba: 0, fotos: new Map(), foto: null, vuelo: null, sucio: true });
    this.k = lienzo.getContext('2d'); this.escena = new THREE.Scene(); this.buque = new THREE.Group(); this.mar = { grupo: new THREE.Group() };
    this.camara = new THREE.PerspectiveCamera(32, 1, 1, 1400); // no dibuja nada: sirve para saber en qué punto de la foto cae cada cosa
    this.x = this.y = 0.5; this.z = 1; this.capa = document.createElement('canvas'); this.alDibujar = [];
    new ResizeObserver(() => this.medir()).observe(lienzo.parentElement); this.enlazar();
  }
  async cargar() {
    const r = await fetch(new URL('indice.json', RUTA)); if (!r.ok) throw new Error('faltan las fotos del modelo'); this.indice = await r.json();
    this.piezas = new Map(Object.keys(this.indice.piezas).map(id => [id, []])); await this.traer('exterior'); this.traer('interior').catch(() => {});
  }
  traer(nombre) {
    if (!this.fotos.has(nombre)) {
      const v = this.indice.vistas[nombre], img = new Image(); img.src = new URL(nombre + '.webp', RUTA);
      const hecho = Promise.all([img.decode(), fetch(new URL(nombre + '.txt', RUTA)).then(r => { if (!r.ok) throw new Error(nombre); return r.text(); })]).then(([, t]) => {
        const N = this.indice.lado, mapa = abrirMapa(t, N), cajas = new Map();
        for (let i = 0; i < mapa.length; i++) if (mapa[i]) { const id = v.ids[mapa[i] - 1], x = i % N, y = i / N | 0; let c = cajas.get(id); if (!c) cajas.set(id, c = { n: 0, x0: x, x1: x, y0: y, y1: y }); c.n++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y > c.y1) c.y1 = y; }
        return { nombre, img, mapa, cajas, ids: v.ids, v };
      });
      hecho.catch(() => this.fotos.delete(nombre)); this.fotos.set(nombre, hecho);
    }
    return this.fotos.get(nombre);
  }

  // ── Encuadre: qué parte de la foto se ve ──
  medir() {
    const p = this.lienzo.parentElement; this.ancho = Math.max(1, p.clientWidth); this.alto = Math.max(1, p.clientHeight);
    this.px = Math.min(devicePixelRatio || 1, 2); this.lienzo.width = Math.round(this.ancho * this.px); this.lienzo.height = Math.round(this.alto * this.px); this.encuadrar(); this.dibujar();
  }
  encuadrar() {
    const lado = this.lado = this.ancho * this.z, hueco = this.margenArriba / 2 / lado, medio = [this.ancho / 2 / lado, this.alto / 2 / lado];
    this.x = medio[0] >= 0.5 ? 0.5 : limitar(this.x, medio[0], 1 - medio[0]); this.y = medio[1] >= 0.5 ? 0.5 : limitar(this.y, medio[1] - hueco, 1 - medio[1] + hueco);
    this.ox = this.ancho / 2 - this.x * lado; this.oy = this.alto / 2 + this.margenArriba / 2 - this.y * lado;
    this.camara.setViewOffset(lado, lado, -this.ox, -this.oy, this.ancho, this.alto); this.sucio = true;
  }
  margen(px) { this.margenArriba = px; if (this.ancho) this.encuadrar(); }
  // Lleva un punto de la foto (de 0 a 1) al centro de la pantalla.
  ir(x, y, z, s = 0.9) {
    if (this.calma || s === 0) { this.vuelo = null; Object.assign(this, { x, y, z }); this.encuadrar(); return; }
    this.vuelo = { t: 0, s, a: [this.x, this.y, this.z], b: [x, y, z] };
  }
  punto(pos) { const v = new THREE.Vector3(...pos).applyMatrix4(this.buque.matrixWorld).project(this.camara); return v.z > 1 ? null : [((v.x + 1) / 2 * this.ancho - this.ox) / this.lado, ((1 - v.y) / 2 * this.alto - this.oy) / this.lado]; }
  volar(pos, mira, s = 1) { if (this.vistaActual === 'codigo') { this.ir(0.5, 0.5, 1, s); return; } const hacer = () => { const p = this.punto(mira.isVector3 ? mira.toArray() : mira); if (p) this.ir(p[0], p[1], 2.4, s); }; this.cambio ? this.cambio.then(hacer) : hacer(); }
  acercar(k) { this.ir(this.x, this.y, limitar(this.z / k, 1, ZOOM), 0.3); }

  // ── Fotos ──
  vista(nombre, s = 0.5) { this.vistaActual = nombre; this.corte = this.corteMeta = nombre === 'interior' ? 1 : 0; this.ir(0.5, 0.5, 1, this.foto?.nombre === nombre ? s : 0); return this.poner(nombre); }
  poner(nombre) {
    if (this.foto?.nombre === nombre) { this.pedida = nombre; return Promise.resolve(); }
    this.pedida = nombre;
    const c = this.cambio = this.traer(nombre).then(f => {
      if (this.pedida !== nombre) return; this.foto = f; const { pos, giro, fov } = f.v; this.camara.fov = fov; this.camara.position.set(...pos); this.camara.quaternion.set(...giro); this.camara.updateMatrixWorld();
      if (this.ancho) this.encuadrar(); for (const fn of this.alDibujar) fn('foto'); this.sucio = true;
    }).catch(e => { console.warn('No llega la foto', nombre, e.message); }).finally(() => { if (this.cambio === c) this.cambio = null; });
    return c;
  }
  abrir(si) { if (!!si !== (this.corteMeta === 1)) this.vista(si ? 'interior' : 'exterior'); }
  tema(oscuro) { this.oscuro = oscuro; this.sucio = true; }

  // ── Ratón y dedos: arrastrar para moverse, rueda o dos dedos para acercar ──
  enlazar() {
    const l = this.lienzo, dedos = new Map(); let gesto = null;
    const aqui = e => { const r = l.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const zoomEn = ([px, py], z) => { const x = (px - this.ox) / this.lado, y = (py - this.oy) / this.lado; this.z = limitar(z, 1, ZOOM); const lado = this.ancho * this.z; this.x = x + (this.ancho / 2 - px) / lado; this.y = y + (this.alto / 2 + this.margenArriba / 2 - py) / lado; this.encuadrar(); };
    l.addEventListener('wheel', e => { e.preventDefault(); this.vuelo = null; zoomEn(aqui(e), this.z * Math.exp(-limitar(e.deltaY, -240, 240) * 0.0022)); }, { passive: false });
    const empezar = () => { const p = [...dedos.values()]; gesto = p.length === 2 ? { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), z: this.z } : null; };
    l.addEventListener('pointerdown', e => { l.setPointerCapture(e.pointerId); dedos.set(e.pointerId, aqui(e)); this.vuelo = null; empezar(); });
    l.addEventListener('pointermove', e => {
      if (!dedos.has(e.pointerId)) return; const a = dedos.get(e.pointerId), b = aqui(e); dedos.set(e.pointerId, b); const n = dedos.size;
      this.x -= (b[0] - a[0]) / this.lado / n; this.y -= (b[1] - a[1]) / this.lado / n; this.encuadrar();
      if (n === 2 && gesto?.d) { const p = [...dedos.values()]; zoomEn([(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], gesto.z * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / gesto.d); }
    });
    for (const t of ['pointerup', 'pointercancel']) l.addEventListener(t, e => { dedos.delete(e.pointerId); empezar(); });
  }

  // ── Dibujo: solo cuando algo cambia ──
  fotograma(dt = 0) {
    if (this.vuelo) { const v = this.vuelo; v.t = Math.min(1, v.t + dt / v.s); const k = suave(v.t); [this.x, this.y, this.z] = v.a.map((a, i) => a + (v.b[i] - a) * k); if (v.t === 1) this.vuelo = null; this.encuadrar(); }
    for (const fn of this.alPintar) fn(dt, performance.now() / 1000);
    if (this.sucio) this.dibujar();
  }
  dibujar() {
    if (!this.foto || !this.ancho) return; this.sucio = false;
    const { k, px, ox, oy, lado, ancho, alto } = this, i = this.foto.img, W = i.naturalWidth, H = i.naturalHeight;
    k.setTransform(px, 0, 0, px, 0, 0); k.imageSmoothingQuality = 'high';
    // Si la pantalla es más alta que la foto, se alarga su borde: el cielo sigue siendo cielo.
    if (oy > 0) k.drawImage(i, 0, 0, W, 2, ox, 0, lado, oy + 1); if (oy + lado < alto) k.drawImage(i, 0, H - 2, W, 2, ox, oy + lado - 1, lado, alto - oy - lado + 1);
    k.drawImage(i, ox, oy, lado, lado);
    const sombra = (this.oscuro ? 0.24 : 0) + this.apagon * 0.4; if (sombra) { k.fillStyle = `rgba(4,18,22,${sombra})`; k.fillRect(0, 0, ancho, alto); }
    if (this.capa.width > 1) k.drawImage(this.capa, ox, oy, lado, lado);
    for (const fn of this.alDibujar) fn('encima', k);
  }
  empezar() { let antes = performance.now(); const paso = t => { this.turno = requestAnimationFrame(paso); const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000)); antes = t; this.fotograma(dt); }; cancelAnimationFrame(this.turno); this.turno = requestAnimationFrame(paso); }
  parar() { cancelAnimationFrame(this.turno); }
}

export class ExploradorFotos {
  constructor(mundo, { alPasar, alElegir }) {
    Object.assign(this, { mundo, alPasar, alElegir, encima: null, elegida: null, filtro: null, estados: null, activo: true, color: {}, lineas: [] });
    mundo.alDibujar.push((q, k) => q === 'foto' ? this.pintar() : this.dibujarLineas(k));
    const l = mundo.lienzo; let abajo = null;
    l.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons && this.activo) this.pasar(this.apuntar(e.clientX, e.clientY), e.clientX, e.clientY); });
    l.addEventListener('pointerleave', () => this.pasar(null));
    l.addEventListener('pointerdown', e => { abajo = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; if (e.pointerType === 'mouse') this.pasar(null); });
    l.addEventListener('pointerup', e => { if (!abajo || !this.activo || e.button > 0) return; const quieto = Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) < 7 && performance.now() - abajo[2] < 600; abajo = null; if (quieto) this.alElegir(this.apuntar(e.clientX, e.clientY), { desde3d: true }); });
  }
  usar(piezas, color, raiz = this.mundo.buque) { this.elegir(null, { callado: true }); this.pasar(null); this.filtro = null; this.color = color; if (raiz !== this.mundo.buque) this.mundo.vista('codigo'); this.pintar(); }

  // La pieza que hay en un punto de la pantalla. Si justo ahí no hay nada, vale una que esté a un par de puntos: una antena es finísima.
  apuntar(cx, cy) {
    const m = this.mundo, f = m.foto; if (!f) return null; const N = m.indice.lado, r = m.lienzo.getBoundingClientRect(), x = Math.floor((cx - r.left - m.ox) / m.lado * N), y = Math.floor((cy - r.top - m.oy) / m.lado * N);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const v = f.mapa[b * N + a]; if (v) return f.ids[v - 1]; }
    return null;
  }
  pasar(id, x, y) { if (id !== this.encima) { this.encima = id; this.mundo.lienzo.style.cursor = id ? 'pointer' : ''; this.pintar(); } this.alPasar?.(id, x, y); }
  elegir(id, { callado = false } = {}) { if (id === this.elegida) return; this.elegida = id; this.lineas = []; if (!callado) this.pintar(); }
  estaDentro(id) { return this.mundo.indice.piezas[id]?.dentro ?? false; }
  soltarBordes() {}

  // Se acerca a la pieza en la foto donde mejor se vea.
  async enfocar(id) {
    const m = this.mundo, p = m.indice.piezas[id]; if (!p) return; const turno = this.turno = (this.turno ?? 0) + 1;
    const vale = m.indice.vistas[m.pedida]?.n[id] > 0.6 * (m.indice.vistas[p.mejor]?.n[id] ?? 0) && (m.corteMeta === 1) === p.dentro; if (!vale) m.vista(p.mejor); await m.cambio; if (turno !== this.turno || !m.foto) return;
    const c = m.foto.cajas.get(id), N = m.indice.lado; if (GRANDES.has(id) || !c) { m.ir(0.5, 0.5, 1); return; }
    const w = (c.x1 - c.x0 + 1) / N, a = (c.y1 - c.y0 + 1) / N, libre = (m.alto - m.margenArriba) / m.ancho; m.ir((c.x0 + c.x1 + 1) / 2 / N, (c.y0 + c.y1 + 1) / 2 / N, limitar(Math.min(0.42 / w, 0.42 * libre / a), 1, 3.4));
  }

  // Colores encima de la foto, con las mismas reglas que en el modelo.
  pintar() {
    const m = this.mundo, f = m.foto; if (!f) return; const N = m.indice.lado, capa = m.capa;
    const tono = f.ids.map(id => {
      const s = this.color[id], e = this.estados?.[id], fondo = SUAVES.has(id);
      if (id === this.elegida) return id === 'anillo' ? [MAGENTA, 0.95] : [AMARILLO, fondo ? 0.34 : 0.62]; if (id === this.encima) return id === 'anillo' ? [MAGENTA, 0.8] : [AMARILLO, fondo ? 0.18 : 0.42];
      if (e === 'caido' && id !== 'casco') return [ROJO, 0.66]; if (e === 'tocado' && !fondo) return [AMBAR, 0.55];
      if (this.filtro) return s?.sistema === this.filtro ? [rgb(s.color), id === 'casco' ? 0.35 : 0.62] : [GRIS, fondo ? 0.3 : 0.62];
      return this.elegida ? [GRIS, fondo ? 0.16 : 0.4] : null;
    });
    if (!tono.some(Boolean)) { if (capa.width > 1) capa.width = capa.height = 1; m.sucio = true; return; }
    if (capa.width !== N) capa.width = capa.height = N; const k = capa.getContext('2d'), d = k.createImageData(N, N), p = d.data, mapa = f.mapa, yo = f.ids.indexOf(this.elegida ?? this.encima) + 1;
    for (let i = 0, j = 0; i < mapa.length; i++, j += 4) {
      const v = mapa[i], t = v && tono[v - 1]; if (!t) continue; p[j] = t[0][0]; p[j + 1] = t[0][1]; p[j + 2] = t[0][2]; p[j + 3] = t[1] * 255;
      if (v === yo && (mapa[i - 1] !== v || mapa[i + 1] !== v || mapa[i - N] !== v || mapa[i + N] !== v) && !SUAVES.has(f.ids[v - 1])) { p[j] *= 0.45; p[j + 1] *= 0.36; p[j + 2] *= 0.3; p[j + 3] = 190; } // el borde, para que se distinga su forma
    }
    k.putImageData(d, 0, 0); m.sucio = true;
  }

  // ── Líneas de dependencia ──
  conectar(fuentes, dependientes) { this.lineas = this.elegida ? [...fuentes.map(id => [id, '#e0a100', true]), ...dependientes.map(id => [id, '#2a78d6', false])].filter(([id]) => id !== this.elegida) : []; this.mundo.sucio = true; }
  // Dónde está una pieza en la pantalla: el centro de lo que se ve de ella o, si no sale en la foto, su sitio en el buque.
  sitio(id) {
    const m = this.mundo, c = m.foto?.cajas.get(id), N = m.indice.lado; if (c) return [m.ox + (c.x0 + c.x1 + 1) / 2 / N * m.lado, m.oy + (c.y0 + c.y1 + 1) / 2 / N * m.lado];
    const p = m.vistaActual !== 'codigo' && m.indice.piezas[id] && m.punto(m.indice.piezas[id].centro); return p ? [m.ox + p[0] * m.lado, m.oy + p[1] * m.lado] : null;
  }
  dibujarLineas(k) {
    const a = this.elegida && this.sitio(this.elegida); if (!a) return;
    for (const [id, color] of this.lineas) {
      const b = this.sitio(id); if (!b) continue; const alto = 18 + Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.22;
      for (const [grueso, c] of [[5, '#ffffffb0'], [2.5, color]]) { k.lineWidth = grueso; k.strokeStyle = c; k.beginPath(); k.moveTo(...a); k.quadraticCurveTo((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - alto, ...b); k.stroke(); }
      k.fillStyle = color; k.beginPath(); k.arc(...b, 5, 0, 7); k.fill(); k.lineWidth = 1.5; k.strokeStyle = '#fff'; k.stroke();
    }
  }
  enPantalla(id) { const m = this.mundo, c = m.foto?.cajas.get(id), N = m.indice.lado; return c ? [m.ox + (c.x0 + c.x1 + 1) / 2 / N * m.lado, m.oy + (GRANDES.has(id) ? (c.y0 + c.y1) / 2 : c.y0) / N * m.lado] : null; }
}

// En una foto no hay llamas ni agua: lo cuentan las etiquetas y los colores. Los apagones sí se notan.
export class EfectosFotos {
  constructor(mundo) { this.mundo = mundo; this.estado = null; this.veFibra = false; mundo.alPintar.push(dt => { const v = this.estado?.electrica.vivo, meta = v && !v.proa && !v.popa ? 1 : 0; if (Math.abs(meta - mundo.apagon) > 0.01) { mundo.apagon += (meta - mundo.apagon) * Math.min(1, dt * 5); mundo.sucio = true; } }); }
  poner(estado) { this.estado = estado; if (!estado) { this.mundo.apagon = 0; this.mundo.sucio = true; } }
}
