---
name: nueva-pieza
description: Añade una pieza nueva al buque, con su explicación, sus dependencias y su forma 3D. Úsala cuando pidan añadir, separar o sustituir un equipo del buque.
---

# Añadir una pieza al buque

1. **Datos.** En `web/datos/piezas.js`, dentro de su sistema, añade un objeto con `id` (minúsculas y guiones), `nombre`, `sistema`, `local` (de `locales.js`, o `null` si está fuera), `resumen` (110 letras como mucho), `que`, `falla` y `dato`. Comprueba los hechos antes de escribirlos.
2. **Dependencias.** En `necesita` pon solo lo real: `kw` y `cuadro` si gasta luz, `doble` si tiene reserva, `prioridad` 1 a 3, `sai`, `red` con `nodo`, `frio`, `todas`, `alguna`. El simulador lo lee de ahí. Si sube mucho el consumo, revisa que `npm test` siga dando una carga razonable en marcha normal.
3. **Forma 3D.** En `web/escena/exterior.js` o `interior.js`:
   ```js
   const x = P('mi-pieza');
   x.caja('gris', [largo, alto, ancho], [x, y, z]);
   x.cil('acero', radio, largo, [x, y, z], 'x');
   g['mi-pieza'] = x.fin();
   ```
   Materiales en `materiales.js`. En el interior, colócala en `z < 0,6` y dentro de los límites de su sala.
4. **Cámara.** Si queda mal encuadrada, ajusta `ENCUADRE` o `DIRECCION` en `web/escena/explorador.js`.
5. **Comprueba.** `npm test`, abre `http://localhost:4040/#mi-pieza` y mira que se ilumina, que la etiqueta sale al pasar el cursor y que las líneas van a donde deben. Averíala en el simulador y mira qué arrastra.
