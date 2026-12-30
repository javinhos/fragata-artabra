# Fragata Ártabra: guía para Claude Code

Web 3D y simulador de averías de una fragata ficticia. Módulos ES sin compilar, sin dependencias, en castellano (textos, nombres de variables y comentarios).

## Órdenes

- `npm start`: servidor local en http://localhost:4040
- `npm test`: obligatorio antes de dar algo por terminado. Tarda unos segundos.
- `npm run mapa`: regenera `web/datos/codigo.js`. Ejecútalo si añades, quitas o renombras un archivo.
- `npm run simular -- <escenario> [--resolver]`: el motor en la terminal.
- `npm run test:web`: recorrido completo en navegador (necesita Playwright).
- `npm run fotos`: rehace las fotos para navegadores sin 3D (`web/fotos`). Ejecútalo si cambia el aspecto del buque, añades una pieza o cambian los archivos. Unos dos minutos.
- `node herramientas/vistas.mjs <nombre> [comparar-con]`: fotos del buque desde sitios fijos y coste de dibujo.

## Reglas de arquitectura

1. **`web/datos` manda.** Las explicaciones y las dependencias viven en `piezas.js`. El panel las explica y el motor las calcula: no dupliques esa información en otro sitio.
2. **`web/sim` no importa nada de `web/escena` ni `web/ui`**, ni usa `window`, `document`, `Date` o `Math.random`. El azar sale de `this.azar`, que tiene semilla.
3. **Al motor solo se le habla con `sim.orden(tipo, datos)`**, que devuelve `{ ok, motivo }`. Si se rechaza algo, el motivo se enseña tal cual a la persona: escríbelo claro.
4. **Los números del modelo están en `web/sim/parametros.js`** con unidad y motivo. No metas constantes sueltas en la lógica.
5. **El identificador de una pieza es el mismo** en `piezas.js`, en el grupo 3D (`new Pieza3D('id')`) y en el enlace (`#id`).
6. **El texto entra como texto** (`h()` y `poner()` de `web/ui/dom.js`). Nada de `innerHTML`.
7. **Hay dos escenas con los mismos mandos:** `mundo.js`, `explorador.js` y `efectos.js` (3D) y `fotos.js` (sin aceleración gráfica). Si `web/ui` empieza a usar un mando nuevo, tiene que existir en las dos.
8. No se compila ni se minimiza. `web/vendor` no se edita.

## Coordenadas

Metros. `x` crece hacia proa, `y = 0` es la flotación, `z` crece hacia estribor. La vista interior corta por `z = 0,6`: lo que tenga que verse por dentro va en `z < 0,6`. Lo que deba cortarse lleva `{ corta: true }`.

## Tono de los textos

Castellano de España, tuteo, frases cortas, sin tecnicismos sin explicar. `resumen` cabe en una etiqueta (110 letras). Los hechos se comprueban antes de escribirlos. Las armas se explican a nivel de museo: para qué sirven, nunca cómo se fabrican, se apuntan o se mejoran. El simulador no incluye combate.

## Antes de terminar

`npm run mapa && npm test`, y mira la web a mano en claro, oscuro y a 390 px de ancho.

Hay skills para lo habitual: `/nueva-pieza`, `/nuevo-escenario`, `/revisar-web` y `/modelo-realista` (léela antes de tocar `web/escena`). Y tres agentes: `revisor-naval` (hechos), `probador-simulador` (jugar y buscar fallos) y `critico-visual` (juzgar el 3D por sus capturas).
