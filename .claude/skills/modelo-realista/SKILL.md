---
name: modelo-realista
description: Guía para mejorar el aspecto del buque 3D (geometría, materiales, luz, mar) sin romper la selección de piezas, el corte ni el móvil. Úsala antes de tocar web/escena.
---

# Mejorar el modelo 3D

## Cómo ver lo que haces

`node herramientas/vistas.mjs <nombre> [con-qué-comparar] [--solo=proa,mastil]` fotografía el buque desde 13 sitios fijos, con el mar parado, y mide llamadas de dibujo, triángulos, milisegundos y descarga. Con un segundo nombre genera además `<vista>-comparada.png`, el antes y el después juntos.

Antes de empezar: `node herramientas/vistas.mjs antes`. Después de cada cambio, abre las imágenes con Read y míralas de verdad. Un cambio que no se nota en la foto no está hecho. Si dudas, llama al agente `critico-visual`.

Necesita Playwright (`npm install --no-save playwright`) y Chrome o Edge. No añadas dependencias a `package.json`.

## Presupuesto

| | Partida | Tope |
|---|---|---|
| Triángulos por fotograma, vista general | 66.000 | 350.000 |
| Llamadas de dibujo, vista general | 109 | 200 |
| Llamadas de dibujo, interior | 326 | 400 |
| Descarga total, sin comprimir | 1.235 KB | 5 MB |

En móvil, menos: calidad `baja` sin efectos de pantalla, texturas a la mitad y sin detalles pequeños. Los milisegundos solo valen si `vistas.mjs` dice que la gráfica es la de verdad y no «llvmpipe» o «SwiftShader».

## Trampas de este código

- **Las piezas no tienen UV.** `Pieza3D.mas()` borra todos los atributos menos posición y normal. Para usar texturas, genera las UV ahí, después de aplicar la matriz: proyección de caja en metros según la normal dominante. Así el grano mide lo mismo en todo el buque.
- **El color de un material no es fijo.** `Explorador.pintar()` reescribe `color` y `emissive` al señalar, elegir, filtrar o averiar. El detalle va en `map` (casi neutro, porque se multiplica), `normalMap`, `roughnessMap` y color por vértice.
- **Cada malla clona su material.** Las texturas se comparten; `onBeforeCompile` no se copia con `clone()`. Si lo usas, vuelve a ponerlo en `Pieza3D.fin()` y define `customProgramCacheKey`.
- **El corte es un plano por material** (`userData.corta`). Lo que atraviese `z = 0,6` y no lo lleve se verá flotando en el interior. Los efectos que redibujan la escena con otro material (GTAO, contornos) no respetan ese plano: úsalos solo con `corte === 0`, o calcula la oclusión por vértice.
- **Al elegir una pieza se dibujan sus aristas** con `EdgesGeometry` a 32°. Con biseles y remaches se llena de rayas. Marca las mallas de detalle con `userData.sinBordes` y haz que `crearBordes()` las salte.
- **Cada malla debe pertenecer a una pieza** o llevar `userData.sinTocar` y `raycast` vacío. Si usas `InstancedMesh`, `Explorador.caja()` calcula mal su recuadro: usa el de la malla instanciada.
- **El casco está escrito dos veces:** en `mediaManga()` y en `GLSL_CASCO`, que usa el mar para no entrar en el buque. Si cambias uno, cambia el otro. Los mamparos, los suelos y el agua embarcada salen también de `mediaManga()`.
- **Las sombras no se recalculan solas.** Pon `mundo.sucio = true` cuando algo se mueva.
- **`Mundo.fotograma()` es la única entrada de dibujo** y `Mundo.medir()` la única que cambia tamaños. Si añades un compositor, que entre por ahí; `vistas.mjs` depende de ello.
- **Los complementos de three.js** se copian a `web/vendor/three/addons` desde la misma versión (0.184.0), con sus dependencias. Nada de CDN.

## Qué no cambia

Las medidas de `BUQUE`, los identificadores de las piezas, las 63 fichas, los textos y `web/sim`. El buque sigue siendo inventado: las fotos de barcos reales sirven para entender cómo es una puerta estanca o una soldadura, no para copiar una clase concreta. Las armas, a nivel de maqueta de museo.

Texturas y cielos: hechos con código o CC0 (Poly Haven, ambientCG), apuntados en `docs/FUENTES.md`.
