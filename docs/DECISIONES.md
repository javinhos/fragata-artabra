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

**Las puertas estancas, solo donde se puede llegar andando.** La primera versión las repartía por los costados, que caen a pico sobre el agua. Ahora están en las paredes que dan a una cubierta, con su farol, su manguera y su cuadro cerca. En los costados quedan portas enrasadas y pates.

**Las rejillas se dibujan en el sombreador.** Con lamas de verdad salían miles de triángulos que de lejos parpadeaban. Ahora son un dibujo en la pintura que se promedia con la distancia: de cerca hay lamas y hueco, y de lejos un tono medio.

**Lo fino nunca mide menos de un píxel.** Barandillas, drizas, antenas y redes engordan con la distancia lo justo para no romperse en puntos. Tampoco reciben sombra de contacto, y la malla de las redes no proyecta sombra.

**La matrícula es pintura.** Sigue las mismas soldaduras que la chapa que tiene debajo y se gasta en vertical, como la lava la lluvia. La primera versión parecía un rótulo de letras sueltas.

**Los cristales del puente son uno por ventana.** Cada uno tiene una inclinación algo distinta y refleja otro trozo de cielo. Detrás hay una lámina pintada con consolas y gente a contraluz; de noche, esa misma lámina se enciende.

**De noche, los faroles alumbran.** Quince luces cortas (puertas, focos del hangar, navegación y alcance) se calculan dentro de la pintura, sin sombras. Con luces de three.js, cada una habría encarecido todos los materiales. Solo en calidad alta.

**De noche mandan las lámparas.** La luz general baja a la mitad y los focos del hangar, los faroles y los portillos suben. Antes el casco se veía más claro que el cielo, como en un día nublado teñido de azul.

**El helicóptero va rotulado en gris.** Lleva el nombre del buque, el indicativo 01 y dos avisos. Son inventados, como el buque. Los rótulos, el óxido y los calados comparten una sola lámina pintada.

**El margen de las sombras era de 15 cm.** Lo que tocaba el casco enseñaba una franja de sol justo en la unión, y parecía que no llegaba. Ahora son 5 cm; en calidad baja sigue el margen antiguo, porque su mapa de sombras es más basto.

**El mar se dibuja con dos familias de olas.** Las largas mueven la malla y las cortas solo cambian la luz. Cada una corre a la velocidad que le toca en agua profunda. Las que no caben en un píxel no se dibujan: se cuentan como rugosidad, y así el agua lejana no parpadea.

**El buque mueve el agua.** La ola de proa, las que se abren en cuña y la estela crecen con la velocidad que marca el simulador. La cuña sigue el modelo de Kelvin, que fija hasta dónde llega: 19,5 grados a cada lado.

**La espuma envejece.** Recién hecha es blanca y tapa el agua. Después se vuelve gris, se cala y se deshace en hebras. En la roda y en los costados tiene cuerpo: es una tira de malla que sube por el casco.

**El mar usa la forma exacta del casco.** La copia de la forma del buque que usa el mar era aproximada, y dejaba una rendija turquesa y una mancha rojiza junto al costado. Ahora calcula lo mismo que `mediaManga()`. De paso se comprobó el hueco que parecía haber en el casco bajo el agua, a popa: era esa rendija, no un agujero.

**El agua se ve distinta desde cada sitio.** Desde arriba es turbia y tapa pronto la obra viva. A través de la pared del bloque es clara, para que se vea el buque entero. Desde abajo, la superficie es una ventana de luz.

**De noche, las luces de costado se reflejan en su sector.** La verde solo se ve desde estribor y la roja desde babor, como en un buque de verdad.

**El interior se alumbra con sus lámparas.** El sol entraba por el corte y dejaba las salas planas. Ahora dentro casi no llega: la luz sale de las lámparas del techo, cae hacia el suelo y se pierde en los rincones. No son luces de verdad, que costarían demasiado, sino una lámina calculada al arrancar que dice cuánta luz recibe cada punto de cada sala.

**Lo cortado lleva un perfil rojo.** Suelos, mamparos y casco se remarcan donde los corta el plano, como en un dibujo técnico. Se dibuja liso y mate: con la textura de chapa soltaba puntos blancos al verlo de lejos.

**El equipo de estribor se quita si solo estorba.** Los soportes, las bancadas y las tuberías de la banda cortada colgaban en el aire por delante del corte. El motor eléctrico y la línea de eje de estribor sí se dejan enteros, a propósito: son piezas que se pueden elegir y tienen su ficha. Por eso el motor azul tapa un trozo de la cubierta.

**En las salas hay gente y pertrechos.** Taquillas, carretes, estantes y marineros llenan los huecos y dan la escala. No son piezas: no se señalan, no se averían y no tienen ficha.

**Hay dos calidades y las elige el aparato.** La alta es para ordenadores. La baja, para móviles, pantallas pequeñas y gráficas flojas: sin efectos de imagen, con las texturas a la mitad y sin detalles pequeños. Con `?calidad=alta` o `?calidad=baja` en la dirección se fuerza una de las dos, y entonces se queda fija.

**Si va a tirones, se afloja sola.** La web mide cuánto tarda cada fotograma. Si baja de 40 por segundo, quita nitidez y, al final, los efectos de imagen. Prueba a volver a subir una sola vez. Si aflojar no sirve de nada, la culpa no es del dibujo, así que vuelve arriba y no insiste.

**Los sombreadores se preparan todos a la vez.** Los programas de la gráfica se compilaban de uno en uno, según hacían falta, y la carga tardaba 12,6 segundos en el equipo de pruebas. Ahora se mandan juntos mientras se ve la pantalla de carga: 4,2 segundos en calidad baja y 4,5 en alta, frente a los 3,1 de antes de empezar. Abrir el casco por primera vez ya no da un tirón.

**En calidad baja, las luces de noche se suman aparte.** Sin efectos de imagen, los halos se oscurecían y el buque parecía apagado en el móvil. Ahora se ven, aunque los faroles siguen sin alumbrar la chapa: eso solo pasa en la alta.

**Cada luz de navegación se ve solo desde su lado.** La verde, por estribor; la roja, por babor; la del palo, por delante, y la de popa, por detrás. Es así en los barcos de verdad: por los colores se sabe hacia dónde va el otro. Antes los halos se veían desde cualquier sitio, también a través del casco.

**La noche no tiene línea de horizonte.** El bloque de mar está en una sala, no en el océano. El cielo se funde poco a poco con el suelo, y la peana deja una sombra más oscura que el fondo. Con un corte seco salía una banda negra detrás del buque.

**El perfil rojo se dibuja un pelo por delante de lo que remarca.** Los dos ocupan el mismo plano, y la gráfica dudaba entre uno y otro: de ahí salían puntos blancos.

**La espera de los sombreadores tiene un tope de cinco segundos.** Si la gráfica está muy ocupada, la web arranca igual y termina de prepararlos sobre la marcha. Sin ese tope, al abrir muchas páginas a la vez alguna se quedaba en la pantalla de carga.

**Notas del crítico.** El agente `critico-visual` puntúa cada vista de 0 a 10 después de cada fase. El objetivo es 7.

| Vista | Fase 1 (tres rondas) | Fase 2 (dos rondas) | Fase 3 (dos rondas) | Fase 4 | Fase 5 | Fase 6 | Final |
|---|---|---|---|---|---|---|---|
| general | 5,5 · 6 · 6 | 6,5 · 6,5 | 7 · 7 | 7 | 7,5 | 7,5 | 7,5 |
| a-ras | 6,5 · 7 · 7 | 7,5 · 7,5 | 8 · 8 | 8 | 8 | 8 | 8 |
| proa | 6 · 6,5 · 6,5 | 7 · 7,5 | 8 · 8 | 8 | 8 | 8 | 8 |
| ancla | 5 · 6 · 6 | 6,5 · 7 | 7,5 · 7,5 | 7,5 | 7,5 | 7,5 | 7 |
| castillo | 6 · 6,5 · 6,5 | 6 · 6 | 7 · 7,5 | 7,5 | 7,5 | 7,5 | 7,5 |
| puente | 5,5 · 6 · 6,5 | 6,5 · 7 | 7,5 · 7,5 | 7,5 | 7,5 | 7,5 | 7,5 |
| mastil | 5 · 5,5 · 6 | 7 · 7 | 7,5 · 8 | 8 | 8 | 8 | 8 |
| centro | 4,5 · 5,5 · 5,5 | 6,5 · 6,5 | 7 · 8 | 8 | 8 | 8 | 8 |
| popa | 6 · 6,5 · 7 | 7 · 7,5 | 7,5 · 8 | 8 | 8,5 | 8,5 | 8,5 |
| helicoptero | 4 · 4,5 · 4,5 | 5 · 5 | 5,5 · 8 | 8 | 8 | 8 | 8 |
| helices | 4 · 5 · 5,5 | 5,5 · 5,5 | 5,5 · 7 | 7 | 7,5 | 7,5 | 7 |
| interior | 5 · 5 · 5 | 4,5 · 5,5 | 5,5 · 5,5 | 5,5 | 5,5 | 7 · 7,5 | 7,5 |
| noche | 4,5 · 5 · 5,5 | 5,5 · 6 | 6,5 · 6,5 | 6,5 | 7 | 7,5 | 7 |
| **media** | **5,2 · 5,8 · 6,0** | **6,2 · 6,5** | **6,9 · 7,4** | **7,4** | **7,6** | **7,8** | **7,7** |

En la fase 1 casi ninguna vista llega a 7, y el motivo es el mismo en todas: lo que falta es forma, no pintura. El ancla no tiene escobén, las puertas son rectángulos y el helicóptero son elipsoides. Son las fases 2, 3 y 4.

En la fase 2 se quedan por debajo de 7 las vistas que dependen de algo que llega después: castillo y general, del detalle a escala humana (fase 3); centro, helicoptero y helices, de las piezas protagonistas (fase 4); interior, de la fase 6; y noche, de los focos y los faroles (fase 3). Los fallos que señaló el crítico en la segunda ronda (motas en el costado, cartelas que asomaban por la plataforma, restos sin cortar) se arreglaron antes de cerrar.

La segunda ronda de la fase 3 ya incluye las piezas de la fase 4, y por eso suben helicoptero, helices y centro. Quedan dos vistas por debajo de 7. El interior es de la fase 6. La noche se quedó en 6,5 porque las luces tenían halo pero no alumbraban nada: después de esa ronda se añadieron los faroles que alumbran y los cristales encendidos, que puntúa la ronda siguiente.

La fase 4 casi no mueve las notas porque sus piezas ya se habían puntuado en la segunda ronda de la fase 3. Después de esta ronda se arreglaron sus tres primeros puntos (drizas, noche y rótulos del helicóptero), y también el brazo del arbotante, el bronce de las hélices y las manchas del fondo. Esos cambios los puntúa la ronda de la fase 5.

En la fase 5 solo queda el interior por debajo de 7, que es justo la fase siguiente. Después de la ronda se arreglaron sus tres primeros puntos: la ola de proa, la espuma de los costados y la estela, y la peana con el suelo de noche. También se quitaron una banda oscura delante de la proa, el reflejo rojizo de la obra viva y los puntos blancos que se veían bajo el agua, y las hélices ya dejan burbujas. Esos cambios los puntúa la ronda de la fase 6.

En la fase 6 se puntuaron todas las vistas una vez y el interior, dos. Con las otras doce ya por encima de 7, la segunda ronda fue solo para él. Después de esa ronda se arregló la luz plana de las salas altas y la cuña de sol del hangar: su forro usaba la pintura de fuera. Quedaron para la revisión final unas marcas claras, de pocos píxeles, en el perfil rojo de la quilla y debajo de él.

La revisión final puntúa todas las vistas una vez y ninguna baja de 7. La media queda una décima por debajo de la fase 6: ancla, helices y noche pierden medio punto cada una por los fallos que se cuentan aquí debajo. Las notas son de antes de los últimos arreglos, y no se ha hecho otra ronda para subirlas. Después se corrigieron estos fallos:

- La banda negra del horizonte y las franjas del suelo, de noche.
- Los halos de las luces de navegación, que se veían desde el lado contrario o cortados por la cubierta.
- La espuma de la proa, con picos, y el mar que la tapaba a trozos.
- Las drizas, que se veían a puntos, y la sombra hueca de los hongos de ventilación.
- Los puntos blancos del perfil rojo, que quedaban pendientes de la fase 6.
- Un tramo de fibra óptica que salía al aire libre, un tirante de la verga que no llegaba a la torre y una cuña blanca en la caja del ancla.

Quedan sin arreglar, por pequeños: una mota de luz en la sombra del alerón del puente, la línea blanca discontinua en el borde del bloque de agua y un tono rojizo muy leve en el agua junto a la proa. Tampoco se ha resuelto que el gris sea muy uniforme en las superficies grandes, que los marineros parezcan muñecos de cerca ni que la espuma se vea plana desde debajo del agua. La vista general está en 343.480 triángulos de 350.000, así que no cabe más detalle por fuera sin quitar otro.

## Sin aceleración gráfica

**Fotos con mapa, no un aviso.** Quien no podía dibujar en 3D se quedaba sin nada: ni lista ni explicaciones. Ahora ve cinco fotos del propio modelo. Cada una lleva un mapa que dice qué pieza hay en cada punto, y con él se señala, se elige, se filtra, se simula y se hace el examen. Pesan unos 900 KB entre todas y solo las descarga quien las necesita.

**El 3D dibujado por el procesador también cuenta como «sin 3D».** Funciona, pero a uno o dos fotogramas por segundo. Se detecta por el nombre de la gráfica (SwiftShader, llvmpipe, Microsoft Basic Render). Se puede entrar igualmente con «?ver=3d».

**Las fotos son siempre de día.** De noche se oscurecen un poco, pero no hay otro juego: aquí manda que se distingan las piezas.
