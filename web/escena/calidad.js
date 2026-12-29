// Elige cuánto detalle aguanta el aparato: «alta» en ordenadores, «baja» en móviles y gráficas flojas.
// Se puede forzar con ?calidad=alta o ?calidad=baja en la dirección; entonces se queda como se pide y no se afloja sola.
const NIVELES = {
  alta: { nombre: 'alta', efectos: true,  reflejo: true,  detalle: 1, media: false, sombra: 4096, malla: [300, 100], maxPx: 2 },
  baja: { nombre: 'baja', efectos: false, reflejo: false, detalle: 0, media: true,  sombra: 1024, malla: [120, 44],  maxPx: 1.75 },
};
// Lo que se va soltando si, aun así, el aparato no llega: primero nitidez y, al final, los efectos de imagen.
const ESCALONES = {
  alta: [{ escala: 1, efectos: true }, { escala: 0.8, efectos: true }, { escala: 0.65, efectos: true }, { escala: 0.8, efectos: false }, { escala: 0.6, efectos: false }],
  baja: [{ escala: 1 }, { escala: 0.82 }, { escala: 0.68 }, { escala: 0.55 }],
};
const LENTO = 1 / 40, SOBRADO = 1 / 57; // segundos por fotograma: por encima del primero se nota a tirones; por debajo del segundo va con holgura
const TANDA = 45, CALMA = 12;           // fotogramas que se promedian, y tandas buenas seguidas que hacen falta para volver a subir

// Vigila el ritmo de dibujo y dice cuándo cambiar de escalón. Solo se vuelve a subir una vez: si no aguanta, se queda abajo.
// Si ni en el último escalón mejora, la culpa no es del dibujo (el navegador limita a 30 para ahorrar batería, por ejemplo): vuelve arriba y no insiste.
export class Ritmo {
  constructor(nombre) { this.pasos = ESCALONES[nombre]; this.n = 0; this.subidas = 0; this.buenas = 0; this.alEmpezar = 0; this.fijo = false; this.reiniciar(TANDA); }
  get paso() { return this.pasos[this.n]; }
  reiniciar(espera = 0) { this.suma = 0; this.cuenta = -espera; } // tras un cambio se dejan pasar unos fotogramas, que siempre van lentos
  // dt: segundos desde el fotograma anterior. Devuelve el escalón nuevo si hay que cambiar, o null.
  mirar(dt) {
    if (this.fijo) return null;
    if (dt > 0.4) { this.reiniciar(10); return null; }  // la pestaña estaba escondida o se ha cargado algo: no cuenta
    if (++this.cuenta <= 0) return null;
    this.suma += dt; if (this.cuenta < TANDA) return null;
    const media = this.suma / this.cuenta; this.reiniciar();
    if (media > LENTO && this.n === this.pasos.length - 1 && media > this.alEmpezar * 0.92) { this.n = 0; this.fijo = true; return this.paso; }
    if (media > LENTO && this.n < this.pasos.length - 1) { if (this.n === 0) this.alEmpezar = media; this.n++; this.buenas = 0; this.reiniciar(TANDA); return this.paso; }
    this.buenas = media < SOBRADO ? this.buenas + 1 : 0;
    if (this.n > 0 && this.buenas >= CALMA && this.subidas < 1) { this.subidas++; this.n--; this.buenas = 0; this.reiniciar(TANDA); return this.paso; }
    return null;
  }
}
export function elegirCalidad(gl, ventana = globalThis) {
  const pedida = new URLSearchParams(ventana.location?.search ?? '').get('calidad'); if (Object.hasOwn(NIVELES, pedida ?? '')) return { ...NIVELES[pedida], forzada: true };
  const n = ventana.navigator ?? {}, e = gl.getExtension('WEBGL_debug_renderer_info'), grafica = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
  const dedo = ventana.matchMedia?.('(pointer: coarse)').matches ?? false, estrecha = Math.min(ventana.innerWidth ?? 9999, ventana.innerHeight ?? 9999) < 600;
  const floja = /swiftshader|llvmpipe|software|basic render/i.test(grafica) || (n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency ?? 8) < 4;
  return { ...NIVELES[dedo || estrecha || floja ? 'baja' : 'alta'] };
}
