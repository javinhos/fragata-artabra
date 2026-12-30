// La calidad se elige según el aparato y se afloja si el dibujo va a tirones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { comoVer, elegirCalidad, Ritmo } from '../web/escena/calidad.js';

const gl = (grafica = 'ANGLE (Radeon)') => ({ getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }), getParameter: () => grafica });
const ventana = ({ busca = '', dedo = false, ancho = 1400, alto = 900, memoria = 8, nucleos = 8 } = {}) => ({
  location: { search: busca }, navigator: { deviceMemory: memoria, hardwareConcurrency: nucleos }, matchMedia: () => ({ matches: dedo }), innerWidth: ancho, innerHeight: alto,
});
const elige = (v, g) => elegirCalidad(gl(g), ventana(v)).nombre;
// Dibuja durante unos segundos a un ritmo que depende del escalón, y devuelve los cambios.
const dibujar = (r, segundos, dt) => { const cambios = []; for (let t = 0; t < segundos;) { const d = dt(r.n); t += d; const paso = r.mirar(d); if (paso) cambios.push(r.n); } return cambios; };

test('un ordenador lleva calidad alta, y un móvil o una gráfica floja, baja', () => {
  assert.equal(elige(), 'alta');
  assert.equal(elige({ dedo: true }), 'baja'); assert.equal(elige({ ancho: 390, alto: 844 }), 'baja');
  assert.equal(elige({ memoria: 2 }), 'baja'); assert.equal(elige({ nucleos: 2 }), 'baja'); assert.equal(elige({}, 'Google SwiftShader'), 'baja');
});
test('la dirección manda sobre el aparato, y un valor raro no rompe nada', () => {
  assert.equal(elegirCalidad(gl(), ventana({ busca: '?calidad=alta' })).forzada, true); assert.equal(elegirCalidad(gl(), ventana()).forzada, undefined);
  assert.equal(elige({ busca: '?calidad=alta', dedo: true }), 'alta'); assert.equal(elige({ busca: '?calidad=baja' }), 'baja');
  assert.equal(elige({ busca: '?calidad=toString' }), 'alta'); assert.equal(elige({ busca: '?calidad=' }), 'alta');
});
test('la calidad baja no lleva efectos de pantalla ni detalle pequeño, y usa texturas a la mitad', () => {
  const c = elegirCalidad(gl(), ventana({ dedo: true })); assert.equal(c.efectos, false); assert.equal(c.reflejo, false); assert.equal(c.detalle, 0); assert.equal(c.media, true);
});
test('si va suelto no se toca nada', () => {
  for (const nombre of ['alta', 'baja']) assert.deepEqual(dibujar(new Ritmo(nombre), 60, () => 1 / 60), []);
});
test('si va a tirones baja escalones hasta que el aparato llega, y ahí se queda', () => {
  const r = new Ritmo('baja'), c = dibujar(r, 60, n => [0.05, 0.038, 0.021, 0.018][n]);
  assert.deepEqual(c, [1, 2]); assert.ok(r.paso.escala < 1);
});
test('solo prueba a volver a subir una vez', () => {
  const r = new Ritmo('alta'), c = dibujar(r, 240, n => (n === 0 ? 0.04 : 1 / 60)); assert.deepEqual(c, [1, 0, 1]);
});
test('si bajar no sirve de nada, vuelve arriba y no insiste', () => {
  const r = new Ritmo('alta'), c = dibujar(r, 120, () => 1 / 30); assert.deepEqual(c, [1, 2, 3, 4, 0]); assert.equal(r.paso.efectos, true);
});
test('un parón suelto, como cambiar de pestaña, no cuenta', () => {
  const r = new Ritmo('alta'); let i = 0; assert.deepEqual(dibujar(r, 60, () => (++i % 40 ? 1 / 60 : 2)), []);
});

const navegador = (grafica, busca = '') => ({ location: { search: busca }, document: { createElement: () => ({ getContext: t => (grafica === null || t !== 'webgl2' ? null : { ...gl(grafica), getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1, loseContext() {} }) }) }) } });
test('sin 3D, o si lo dibuja el procesador, se enseñan fotos', () => {
  assert.deepEqual(comoVer(navegador('ANGLE (NVIDIA GeForce RTX 4060)')), { fotos: false, motivo: '' });
  assert.deepEqual(comoVer(navegador(null)), { fotos: true, motivo: 'sin-3d' });
  for (const g of ['Google SwiftShader', 'ANGLE (Microsoft, Microsoft Basic Render Driver)', 'llvmpipe (LLVM 20)']) assert.deepEqual(comoVer(navegador(g)), { fotos: true, motivo: 'lenta' });
});
test('se puede pedir una cosa u otra en la dirección', () => {
  assert.equal(comoVer(navegador('ANGLE (Radeon)', '?ver=fotos')).fotos, true); assert.equal(comoVer(navegador('Google SwiftShader', '?ver=3d')).fotos, false);
  assert.equal(comoVer(navegador('Google SwiftShader', '?calidad=baja')).fotos, false); assert.equal(comoVer(navegador('ANGLE (Radeon)', '?ver=otra')).fotos, false);
});
