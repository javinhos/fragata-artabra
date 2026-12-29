// Elige cuánto detalle aguanta el aparato: «alta» en ordenadores, «baja» en móviles y gráficas flojas.
// Se puede forzar con ?calidad=alta o ?calidad=baja en la dirección.
const NIVELES = {
  alta: { nombre: 'alta', efectos: true,  reflejo: true,  detalle: 1, media: false, sombra: 4096, malla: [300, 100], maxPx: 2 },
  baja: { nombre: 'baja', efectos: false, reflejo: false, detalle: 0, media: true,  sombra: 1024, malla: [120, 44],  maxPx: 1.75 },
};
export function elegirCalidad(gl, ventana = globalThis) {
  const pedida = new URLSearchParams(ventana.location?.search ?? '').get('calidad'); if (Object.hasOwn(NIVELES, pedida ?? '')) return { ...NIVELES[pedida] };
  const n = ventana.navigator ?? {}, e = gl.getExtension('WEBGL_debug_renderer_info'), grafica = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
  const dedo = ventana.matchMedia?.('(pointer: coarse)').matches ?? false, estrecha = Math.min(ventana.innerWidth ?? 9999, ventana.innerHeight ?? 9999) < 600;
  const floja = /swiftshader|llvmpipe|software|basic render/i.test(grafica) || (n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency ?? 8) < 4;
  return { ...NIVELES[dedo || estrecha || floja ? 'baja' : 'alta'] };
}
