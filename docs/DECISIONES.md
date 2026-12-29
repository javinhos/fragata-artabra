# Decisiones

**Una fragata, y no un arma o un juego de guerra.** Reúne en un solo objeto electricidad, redes, motores, física y organización. Se centra en mantener el buque a flote y funcionando. No se simula combate, y las armas se explican a nivel de museo.

**Un buque inventado.** Permite explicar sin copiar el diseño de ninguno real ni acercarse a datos sensibles. El numeral F-404 es un guiño a «no encontrado».

**Las averías en cadena son la idea central.** Leer «el radar necesita agua fría» se olvida. Romper las enfriadoras y ver apagarse el radar ocho minutos después, no.

**Los datos se escriben una vez.** La ficha que lees y la dependencia que se calcula salen del mismo objeto.

**Sin compilar y sin dependencias.** Se abre con Node y ya está. Dentro de un año seguirá funcionando igual. El precio es no tener TypeScript; se compensa con pruebas.

**Modelo 3D hecho con código.** Pesa muy poco, se corta por cualquier sitio y cada pieza tiene nombre propio. Un modelo comprado o descargado sería más realista, pero no se podría explorar así.

**El corte del casco en rojo.** Es como se pintan las máquinas seccionadas en los museos técnicos. El rojo de la barra lateral es el minio, la imprimación de los astilleros.

**La consola de red imita a Cisco.** Es lo que se estudia y lo que se encuentra en muchos trabajos. Las respuestas salen del estado real de la simulación, no están escritas de antemano.

## El modelo realista (diciembre de 2026)

**Una sola pintura para casi todo.** El color, el brillo y el tipo de superficie van en cada vértice, no en el material. Así una pieza con siete pinturas se dibuja de una vez, y la vista interior pasa de 326 llamadas a 136. El tinte al señalar o averiar se suma aparte, para no tapar esos colores.

**Texturas pintadas por la gráfica.** La chapa, el antideslizante, las olas y la espuma son fórmulas que se calculan al abrir. No pesan nada y se miden en metros, así que el grano es igual en todo el buque.

**El cielo sí es una foto.** Un cielo inventado se nota en cada reflejo. Son dos fotos libres de Poly Haven y suman menos de medio mega.

**Sombra de contacto por profundidad.** Oscurece los rincones a partir de lo ya dibujado, sin volver a dibujar el buque. Por eso respeta el corte del casco, cosa que el efecto GTAO de three.js no hace.

**Curva de revelado AgX, con algo más de contraste.** La anterior (ACES) dejaba las cubiertas negras y las sombras azules.

**El sol se ha movido hacia proa.** Antes daba de frente al costado y lo aplanaba. La altura es la misma.

**La popa tenía dos agujeros.** El fondo de los costados no llegaba a juntarse, con hasta 2,4 m de hueco, y el espejo medía otras alturas que el forro. Además, la cubierta terminaba 60 cm antes que el casco. Los tres están cerrados.

**La superestructura de proa es 26 cm más estrecha por banda.** Seguía recta mientras el casco se estrechaba, y volaba sobre el agua. Las medidas del buque no cambian.

**Los huecos del costado son huecos de verdad.** El escobén y las bocas de amarre se recortan en el sombreador, y detrás hay un nicho con sus paredes. El ancla queda alojada dentro. Abrirlos en la malla del casco habría obligado a retocarla también en la vista interior.

**La superestructura tiene forro por dentro.** Con el casco abierto se veía el cielo a través del hangar y el revés de las rejillas. Ahora se ven paredes.

**Lo que no se ve no se dibuja.** El forro interior y la caja de cadenas solo se dibujan con el casco abierto. La vista general ahorra así unos 50.000 triángulos, que se gastan en detalle.

**El exterior se reparte en siete archivos.** `exterior.js` solo junta las partes; cada una (superestructura, fondeo, armamento, botes, helicóptero y obra viva) se puede cambiar sin tocar a las demás.

**Las fotos de prueba usan el Chromium completo de Playwright.** El reducido dibuja con el procesador, y los milisegundos no valían.

**Notas del crítico.** El agente `critico-visual` puntúa cada vista de 0 a 10 después de cada fase. El objetivo es 7.

| Vista | Fase 1 (tres rondas) | Fase 2 (dos rondas) |
|---|---|---|
| general | 5,5 · 6 · 6 | 6,5 · 6,5 |
| a-ras | 6,5 · 7 · 7 | 7,5 · 7,5 |
| proa | 6 · 6,5 · 6,5 | 7 · 7,5 |
| ancla | 5 · 6 · 6 | 6,5 · 7 |
| castillo | 6 · 6,5 · 6,5 | 6 · 6 |
| puente | 5,5 · 6 · 6,5 | 6,5 · 7 |
| mastil | 5 · 5,5 · 6 | 7 · 7 |
| centro | 4,5 · 5,5 · 5,5 | 6,5 · 6,5 |
| popa | 6 · 6,5 · 7 | 7 · 7,5 |
| helicoptero | 4 · 4,5 · 4,5 | 5 · 5 |
| helices | 4 · 5 · 5,5 | 5,5 · 5,5 |
| interior | 5 · 5 · 5 | 4,5 · 5,5 |
| noche | 4,5 · 5 · 5,5 | 5,5 · 6 |
| **media** | **5,2 · 5,8 · 6,0** | **6,2 · 6,5** |

En la fase 1 casi ninguna vista llega a 7, y el motivo es el mismo en todas: lo que falta es forma, no pintura. El ancla no tiene escobén, las puertas son rectángulos y el helicóptero son elipsoides. Son las fases 2, 3 y 4.

En la fase 2 se quedan por debajo de 7 las vistas que dependen de algo que llega después: castillo y general, del detalle a escala humana (fase 3); centro, helicoptero y helices, de las piezas protagonistas (fase 4); interior, de la fase 6; y noche, de los focos y los faroles (fase 3). Los fallos que señaló el crítico en la segunda ronda (motas en el costado, cartelas que asomaban por la plataforma, restos sin cortar) se arreglaron antes de cerrar.
