// Generado por herramientas/analizar-codigo.mjs. No editar a mano: npm run mapa
export const CODIGO = {
 "cli/simular.mjs": {
  "lineas": 41,
  "usa": [
   "web/sim/motor.js",
   "web/datos/escenarios.js"
  ]
 },
 "pruebas/consola.test.mjs": {
  "lineas": 38,
  "usa": [
   "web/sim/motor.js",
   "web/sim/consola.js"
  ]
 },
 "pruebas/datos.test.mjs": {
  "lineas": 72,
  "usa": [
   "web/datos/piezas.js",
   "web/datos/sistemas.js",
   "web/datos/locales.js",
   "web/sim/red.js",
   "web/datos/modulos.js",
   "web/datos/recorrido.js",
   "web/datos/escenarios.js"
  ]
 },
 "pruebas/escenarios.test.mjs": {
  "lineas": 47,
  "usa": [
   "web/sim/motor.js",
   "web/datos/escenarios.js",
   "web/sim/piloto.js"
  ]
 },
 "pruebas/sim.test.mjs": {
  "lineas": 201,
  "usa": [
   "web/sim/motor.js",
   "web/sim/propulsion.js",
   "web/sim/flotabilidad.js",
   "web/sim/parametros.js"
  ]
 },
 "pruebas/web.e2e.mjs": {
  "lineas": 47,
  "usa": []
 },
 "servidor.mjs": {
  "lineas": 20,
  "usa": []
 },
 "web/datos/escenarios.js": {
  "lineas": 164,
  "usa": []
 },
 "web/datos/locales.js": {
  "lineas": 73,
  "usa": []
 },
 "web/datos/modulos.js": {
  "lineas": 64,
  "usa": []
 },
 "web/datos/piezas.js": {
  "lineas": 486,
  "usa": []
 },
 "web/datos/recorrido.js": {
  "lineas": 18,
  "usa": []
 },
 "web/datos/sistemas.js": {
  "lineas": 15,
  "usa": []
 },
 "web/escena/casco.js": {
  "lineas": 197,
  "usa": []
 },
 "web/escena/constructor.js": {
  "lineas": 84,
  "usa": [
   "web/escena/materiales.js"
  ]
 },
 "web/escena/efectos.js": {
  "lineas": 104,
  "usa": [
   "web/datos/locales.js",
   "web/escena/casco.js",
   "web/escena/interior.js"
  ]
 },
 "web/escena/explorador.js": {
  "lineas": 178,
  "usa": []
 },
 "web/escena/exterior.js": {
  "lineas": 291,
  "usa": [
   "web/escena/constructor.js",
   "web/escena/casco.js"
  ]
 },
 "web/escena/interior.js": {
  "lineas": 302,
  "usa": [
   "web/escena/constructor.js",
   "web/escena/casco.js",
   "web/datos/locales.js",
   "web/sim/red.js"
  ]
 },
 "web/escena/mapa-codigo.js": {
  "lineas": 42,
  "usa": [
   "web/datos/modulos.js"
  ]
 },
 "web/escena/mar.js": {
  "lineas": 122,
  "usa": [
   "web/escena/casco.js"
  ]
 },
 "web/escena/marcas.js": {
  "lineas": 32,
  "usa": []
 },
 "web/escena/materiales.js": {
  "lineas": 41,
  "usa": []
 },
 "web/escena/mundo.js": {
  "lineas": 156,
  "usa": [
   "web/escena/casco.js",
   "web/escena/exterior.js",
   "web/escena/interior.js",
   "web/escena/mar.js",
   "web/datos/locales.js"
  ]
 },
 "web/sim/azar.js": {
  "lineas": 12,
  "usa": []
 },
 "web/sim/consola.js": {
  "lineas": 89,
  "usa": [
   "web/sim/red.js"
  ]
 },
 "web/sim/electrica.js": {
  "lineas": 202,
  "usa": [
   "web/sim/parametros.js",
   "web/datos/piezas.js"
  ]
 },
 "web/sim/flotabilidad.js": {
  "lineas": 116,
  "usa": [
   "web/sim/parametros.js",
   "web/datos/locales.js"
  ]
 },
 "web/sim/frio.js": {
  "lineas": 30,
  "usa": [
   "web/sim/parametros.js"
  ]
 },
 "web/sim/incendio.js": {
  "lineas": 92,
  "usa": [
   "web/sim/parametros.js",
   "web/datos/locales.js"
  ]
 },
 "web/sim/motor.js": {
  "lineas": 384,
  "usa": [
   "web/datos/piezas.js",
   "web/datos/locales.js",
   "web/sim/parametros.js",
   "web/sim/azar.js",
   "web/sim/electrica.js",
   "web/sim/propulsion.js",
   "web/sim/flotabilidad.js",
   "web/sim/incendio.js",
   "web/sim/frio.js",
   "web/sim/red.js"
  ]
 },
 "web/sim/parametros.js": {
  "lineas": 79,
  "usa": []
 },
 "web/sim/piloto.js": {
  "lineas": 47,
  "usa": [
   "web/datos/locales.js",
   "web/datos/piezas.js",
   "web/sim/red.js"
  ]
 },
 "web/sim/propulsion.js": {
  "lineas": 86,
  "usa": [
   "web/sim/parametros.js"
  ]
 },
 "web/sim/red.js": {
  "lineas": 140,
  "usa": [
   "web/sim/parametros.js"
  ]
 },
 "web/ui/app.js": {
  "lineas": 132,
  "usa": [
   "web/ui/dom.js",
   "web/escena/mundo.js",
   "web/escena/explorador.js",
   "web/escena/marcas.js",
   "web/escena/efectos.js",
   "web/datos/piezas.js",
   "web/datos/sistemas.js",
   "web/datos/recorrido.js",
   "web/ui/ficha.js",
   "web/ui/lista.js",
   "web/ui/simulador.js",
   "web/ui/codigo.js",
   "web/ui/examen.js"
  ]
 },
 "web/ui/codigo.js": {
  "lineas": 47,
  "usa": [
   "web/ui/dom.js",
   "web/datos/modulos.js",
   "web/escena/mapa-codigo.js"
  ]
 },
 "web/ui/dom.js": {
  "lineas": 28,
  "usa": []
 },
 "web/ui/examen.js": {
  "lineas": 64,
  "usa": [
   "web/ui/dom.js",
   "web/ui/ficha.js",
   "web/datos/piezas.js",
   "web/sim/motor.js"
  ]
 },
 "web/ui/ficha.js": {
  "lineas": 67,
  "usa": [
   "web/ui/dom.js",
   "web/datos/piezas.js",
   "web/datos/sistemas.js",
   "web/datos/locales.js",
   "web/sim/red.js"
  ]
 },
 "web/ui/lista.js": {
  "lineas": 37,
  "usa": [
   "web/ui/dom.js",
   "web/datos/piezas.js",
   "web/datos/sistemas.js"
  ]
 },
 "web/ui/simulador.js": {
  "lineas": 236,
  "usa": [
   "web/ui/dom.js",
   "web/sim/motor.js",
   "web/sim/incendio.js",
   "web/sim/red.js",
   "web/datos/escenarios.js",
   "web/datos/piezas.js",
   "web/datos/locales.js",
   "web/escena/efectos.js",
   "web/ui/ficha.js",
   "web/sim/piloto.js",
   "web/ui/terminal.js"
  ]
 },
 "web/ui/terminal.js": {
  "lineas": 38,
  "usa": [
   "web/ui/dom.js",
   "web/sim/consola.js",
   "web/sim/red.js"
  ]
 }
};
