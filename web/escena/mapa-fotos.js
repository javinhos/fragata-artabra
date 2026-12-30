// Lee el mapa de piezas que acompaña a cada foto. No usa three.js: así se puede probar sin navegador.
// El mapa viaja como tramos «número de pieza, cuántos puntos seguidos», en base64.
export function abrirMapa(texto, lado) {
  const b = Uint8Array.from(atob(texto), c => c.charCodeAt(0)), m = new Uint8Array(lado * lado); let i = 0, j = 0;
  while (j < b.length) { const id = b[j++]; let n = 0, k = 0; do { n |= (b[j] & 127) << k; k += 7; } while (b[j++] & 128); m.fill(id, i, i += n); }
  return m;
}
