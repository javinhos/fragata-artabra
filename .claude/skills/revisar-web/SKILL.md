---
name: revisar-web
description: Revisa la web a ojo y con pruebas antes de publicar o de dar un cambio por bueno. Úsala al terminar cualquier cambio visible.
---

# Revisar la web

1. `npm run mapa && npm test`.
2. Con `npm start` en marcha, saca capturas: `node herramientas/foto.mjs http://localhost:4040/ capturas/a.png 1440 860` y otra a `390 760`. Añade `#cic`, `#simulador` o `#codigo` a la dirección para ir a otra parte.
3. Mira cada captura y comprueba: textos cortados o encima de otros, botones de menos de 40 px en móvil, contraste en claro y en oscuro, que nada obligue a desplazarse de lado.
4. A mano: señalar y elegir una pieza, buscar «agua», hacer el recorrido entero, resolver un escenario, abrir la consola de red y escribir `show topology`, cambiar entre las tres pestañas y volver.
5. Mira la consola del navegador: no debe haber errores.
6. Cuenta lo que has visto, con lo que falla primero. No des por bueno lo que no hayas mirado.
