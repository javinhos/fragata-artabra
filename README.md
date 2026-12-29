# Fragata Ártabra

**Verla funcionando:** <https://fragata-artabra.vercel.app>

Gemelo digital de una fragata **ficticia**. Tiene dos partes que comparten los mismos datos:

- **Una web en 3D** para explorar el buque pieza a pieza: pasas el cursor o tocas algo y te explica qué hace, qué pasa si falla y de qué depende.
- **Un simulador de averías** (apagones, incendios, vías de agua, cortes de red, intrusiones) con un motor propio que también funciona en la terminal.

No simula combate ni contiene información operativa de armas. Los números del buque son inventados; las fórmulas son las de verdad, simplificadas (ver `docs/MODELO.md`).

## Ponerlo en marcha

Solo hace falta [Node](https://nodejs.org) 20 o posterior. No hay que instalar dependencias ni compilar nada.

```bash
npm start          # abre http://localhost:4040
npm test           # pruebas del motor, los datos, los escenarios y la consola
npm run simular    # lista de escenarios en la terminal
npm run simular -- fuego --resolver
```

`npm start` es necesario: si abres `web/index.html` con doble clic, el navegador bloquea los módulos.

## Qué hay en cada carpeta

| Carpeta | Qué contiene |
|---|---|
| `web/datos` | Las piezas con sus textos, las salas, los escenarios y el recorrido. **Casi todo se cambia aquí.** |
| `web/sim` | El motor: electricidad, red, propulsión, agua, fuego, frío, consola y piloto. No sabe nada de pantallas. |
| `web/escena` | El 3D. Todo el modelo se genera con código; no hay archivos de modelo. Solo el cielo es una foto (`web/texturas`). |
| `web/ui` | Lista, panel, simulador, terminal y mapa del código. |
| `web/vendor` | three.js 0.184 y las letras, guardados para que funcione sin internet. No se tocan. |
| `pruebas`, `cli`, `herramientas` | Pruebas automáticas, simulador de terminal y utilidades. |
| `docs` | Decisiones, modelo matemático y siguientes pasos. |

La pestaña **Código** de la web enseña este mismo mapa en 3D, archivo por archivo.

## Prueba completa en navegador (opcional)

```bash
npm install --no-save playwright
npx playwright install chromium
npm run test:web
```

## Publicarla

Vercel sirve la carpeta `web` tal cual, sin compilar (`vercel.json`). El repositorio está conectado: cada `git push` a `main` actualiza <https://fragata-artabra.vercel.app>.

## Licencias

three.js: MIT. Sofia Sans: SIL Open Font License. Los textos de licencia están junto a cada una en `web/vendor`.
