---
name: nuevo-escenario
description: Crea o ajusta un escenario del simulador de averías. Úsala cuando pidan un reto nuevo, cambiar la dificultad o añadir un tipo de suceso.
---

# Crear un escenario

1. Escribe en una frase **qué enseña**. Si no enseña nada distinto de los que ya hay, propón otra idea.
2. Añádelo en `web/datos/escenarios.js` con `id`, `nombre`, `dificultad` (0 a 4), `resumen`, `aprende`, `meta`, `pista`, `guion`, `objetivo`, `minimo`, `fallo` y `solucion`.
   - Sucesos disponibles (método `suceso` de `web/sim/motor.js`): `fuego`, `brecha`, `averia`, `fibra`, `intrusion`, `orden`, `mensaje`.
   - `preparar` y `asentar` dejan el buque en su situación de partida sin que salga en el diario.
   - `solucion` es obligatoria salvo que `azar` sea `true`.
3. Pruébalo en la terminal: `npm run simular -- mi-escenario` y con `--resolver`.
4. Ajusta hasta que: sin hacer nada se pierda o no se resuelva; con la solución se gane; y quede margen para dudar un poco. Una persona tarda entre 15 y 40 segundos de barco en reaccionar.
5. `npm test`: los escenarios se juegan solos, con la solución, sin tocar nada y con el piloto automático.
6. Si necesitas un suceso nuevo, añádelo en `suceso()` con su aviso, y una prueba en `pruebas/sim.test.mjs`.
