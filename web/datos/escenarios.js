// Escenarios del simulador.
//
// preparar  sucesos que se aplican antes de empezar (no salen en el diario)
// guion     lo que pasa y en qué segundo
// objetivo  función que dice si está resuelto
// fallo     cuándo ya no tiene remedio (si) y qué ha pasado (texto, o función que lo devuelve)
// solucion  una forma de resolverlo; la usan el botón «Resolver solo» y las pruebas,
//           que comprueban que cada escenario se puede ganar. «datos» puede ser una función del estado

const sinFuego = e => Object.values(e.fuego).every(f => !f.arde);
const agua = (e, max) => e.flotacion.aguaTotal < max;
const taponado = e => Object.values(e.flotacion.comps).every(c => c.brecha < 0.01);
const conLuz = e => e.electrica.vivo.proa && e.electrica.vivo.popa && Object.keys(e.electrica.cortadas).length === 0;
const redEntera = e => Object.values(e.red.llega).every(Boolean);

export const ESCENARIOS = [
  { id: 'calma', nombre: 'Navegación tranquila', dificultad: 0,
    resumen: 'Todo funciona. Rompe lo que quieras y mira qué arrastra.',
    aprende: 'Toca una pieza del buque y pulsa «Averiar». Verás en rojo todo lo que dependía de ella.',
    meta: 'No hay meta: es un banco de pruebas.',
    guion: [] },

  { id: 'apagon', nombre: 'Apagón', dificultad: 1,
    resumen: 'Es de noche, estás parado en la mar con un solo generador en marcha, y se para.',
    aprende: 'Qué aguanta con baterías, qué se apaga al instante y por qué nunca se navega sin reserva.',
    meta: 'Devuelve la corriente a los dos cuadros y a todas las cargas.',
    pista: 'El automático está quitado: arranca tú los generadores 2 y 3.',
    preparar: [
      { tipo: 'orden', orden: 'automatico', datos: { valor: false } },
      { tipo: 'orden', orden: 'velocidad', datos: { nudos: 0 } },
      { tipo: 'orden', orden: 'parar-generador', datos: { id: 'generador-4' } },
      { tipo: 'orden', orden: 'parar-generador', datos: { id: 'generador-3' } },
    ], asentar: 200,
    guion: [{ t: 8, tipo: 'averia', id: 'generador-1', motivo: 'Se para por falta de presión de aceite.' }],
    objetivo: conLuz, minimo: 20,
    fallo: { si: e => e.electrica.saiKwh <= 0, texto: 'Las baterías se han agotado: la red, los servidores y las radios se han apagado de golpe.' },
    solucion: [
      { t: 16, orden: 'arrancar-generador', datos: { id: 'generador-2' } },
      { t: 18, orden: 'arrancar-generador', datos: { id: 'generador-3' } },
    ] },

  { id: 'fuego', nombre: 'Fuego en máquinas', dificultad: 2,
    resumen: 'Una fuga de gasóleo prende en la cámara de generadores de proa.',
    aprende: 'Cómo un fuego quita electricidad, y por qué los primeros minutos deciden todo.',
    meta: 'Apaga el fuego sin que salte a otro local.',
    pista: 'Abre la niebla cuanto antes. Si crece demasiado, CO₂, pero sin gente dentro.',
    guion: [{ t: 6, tipo: 'fuego', local: 'maq-proa', q: 150 }],
    objetivo: sinFuego, minimo: 30,
    fallo: { si: e => e.peor.locales > 1, texto: 'El calor ha atravesado el mamparo y ha prendido otro local.' },
    solucion: [
      { t: 25, orden: 'niebla', datos: { local: 'maq-proa', valor: true } },
      { t: 30, orden: 'enviar', datos: { tipo: 'fuego', local: 'maq-proa' } },
    ] },

  { id: 'agua', nombre: 'Vía de agua', dificultad: 2,
    resumen: 'Un golpe abre un agujero de 25 cm en la cámara de motores.',
    aprende: 'Por qué se tapona antes de achicar, y cuánto baja y se inclina el buque.',
    meta: 'Tapona el agujero y deja menos de 60 toneladas de agua a bordo.',
    pista: 'Las bombas solas no pueden: manda un equipo a taponar y otro a ayudar con el achique.',
    guion: [{ t: 6, tipo: 'brecha', comp: 'G', area: 0.05, y: -3, lado: 1 }],
    objetivo: e => taponado(e) && agua(e, 60), minimo: 60,
    fallo: { si: e => e.flotacion.comps.G.nivel > -3 && e.danos['motor-electrico-babor'], texto: 'El agua ha cubierto los motores eléctricos y las bombas de achique, que estaban en ese mismo compartimento.' },
    solucion: [
      { t: 15, orden: 'enviar', datos: { tipo: 'taponar', local: 'cam-motores' } },
      { t: 17, orden: 'enviar', datos: { tipo: 'taponar', local: 'cam-motores' } },
    ] },

  { id: 'puertas', nombre: 'Puertas abiertas', dificultad: 3,
    resumen: 'Un agujero más grande, y alguien ha dejado abiertas las puertas estancas.',
    aprende: 'Para qué sirven los mamparos: con las puertas abiertas, un problema se convierte en tres.',
    meta: 'Cierra, tapona y deja menos de 150 toneladas de agua a bordo.',
    pista: 'Lo primero, las puertas. Luego tapona.',
    preparar: [{ tipo: 'orden', orden: 'puertas', datos: { valor: 'abiertas' } }],
    guion: [{ t: 6, tipo: 'brecha', comp: 'F', area: 0.3, y: -3, lado: -1 }],
    objetivo: e => taponado(e) && agua(e, 150) && e.flotacion.puertas === 'cerradas', minimo: 60,
    fallo: { si: e => e.flotacion.aguaTotal > 1200, texto: 'Hay más de 1.200 toneladas de agua repartidas por varios compartimentos.' },
    solucion: [
      { t: 14, orden: 'puertas', datos: { valor: 'cerradas' } },
      { t: 16, orden: 'enviar', datos: { tipo: 'taponar', local: 'cam-turbina' } },
      { t: 18, orden: 'enviar', datos: { tipo: 'taponar', local: 'cam-turbina' } },
      { t: 20, orden: 'enviar', datos: { tipo: 'taponar', local: 'cam-turbina' } },
    ] },

  { id: 'fibra', nombre: 'Dos cortes en la fibra', dificultad: 1,
    resumen: 'Se corta el anillo de datos por un punto. Un minuto después, por otro.',
    aprende: 'Un anillo aguanta un corte sin que nadie lo note. Dos en el mismo lado, no.',
    meta: 'Devuelve la conexión al puente y al mástil.',
    pista: 'Un equipo puede empalmar la fibra. Mira en el diario qué zonas se han quedado sueltas.',
    guion: [{ t: 8, tipo: 'fibra', enlaces: ['f2'] }, { t: 60, tipo: 'fibra', enlaces: ['f4'] }],
    objetivo: redEntera, minimo: 65,
    solucion: [{ t: 70, orden: 'enviar', datos: { tipo: 'reparar', local: 'puente', objetivo: 'anillo' } }] },

  { id: 'intrusion', nombre: 'Intruso en la red', dificultad: 2,
    resumen: 'Un portátil infectado se conecta en un camarote, y la segmentación está quitada por obras.',
    aprende: 'Por qué se separan las redes, y por qué aislar pronto cuesta menos que limpiar tarde.',
    meta: 'Deja las tres redes limpias, conectadas y con la segmentación puesta.',
    pista: 'Primero corta el paso: segmentación y aislamiento. Después limpia, y al final reconecta.',
    preparar: [{ tipo: 'orden', orden: 'segmentacion', datos: { valor: false } }],
    guion: [{ t: 5, tipo: 'intrusion', segmento: 'administracion' }],
    objetivo: e => e.red.segmentada && Object.values(e.red.segmentos).every(s => s.infectados === 0 && !s.aislado), minimo: 60,
    fallo: { si: e => !e.red.segmentos.plataforma.fiable && !e.red.segmentos.plataforma.aislado, texto: 'La infección ha tomado la red de plataforma: ya no te puedes fiar de lo que dicen las máquinas.' },
    solucion: [
      { t: 150, orden: 'segmentacion', datos: { valor: true } },
      { t: 152, orden: 'aislar', datos: { segmento: 'administracion', valor: true } },
      { t: 155, orden: 'enviar', datos: { tipo: 'limpiar', local: 'cpd-proa', objetivo: 'administracion' } },
      { t: 157, orden: 'enviar', datos: { tipo: 'limpiar', local: 'cpd-proa', objetivo: 'plataforma' } },
      { t: 159, orden: 'enviar', datos: { tipo: 'limpiar', local: 'cpd-popa', objetivo: 'mando' } },
      { t: 900, orden: 'aislar', datos: { segmento: 'administracion', valor: false } },
    ] },

  { id: 'rastro', nombre: 'Sigue el rastro', dificultad: 2,
    resumen: 'Un equipo de administración se porta raro. Aislar la red entera deja sin datos a la enfermería: encuentra cuál es.',
    aprende: 'A leer un registro. El que más tráfico hace no es el sospechoso: lo es el que llama a muchas puertas que no son suyas y se las encuentra cerradas.',
    meta: 'Pon en cuarentena solo al equipo infectado, antes de que contagie a los demás.',
    pista: 'Abre la consola y escribe «show access-log | include deny». Mira quién lo intenta con muchas direcciones distintas, no quién insiste con una.',
    guion: [{ t: 5, tipo: 'rastro' }, { t: 420, tipo: 'rastro-crece' }],
    objetivo: e => !!e.red.rastro?.aislado && e.red.segmentos.administracion.infectados === 0 && !e.red.segmentos.administracion.aislado, minimo: 6,
    fallo: { si: e => e.red.segmentos.administracion.infectados > 30 || e.red.rastro?.errores > 2, texto: e => e.red.rastro.errores > 2 ? 'Has desconectado a tres personas que no tenían nada que ver. Hay que mirar antes de cortar.' : 'La infección se ha extendido por la red de administración antes de que dieras con el equipo.' },
    solucion: [{ t: 40, orden: 'cuarentena', datos: e => ({ ip: e.red.rastro.culpable }) }] },

  { id: 'calor', nombre: 'Sin agua fría', dificultad: 1,
    resumen: 'Se paran las enfriadoras. De momento parece que no pasa nada.',
    aprende: 'Que una avería silenciosa en una bomba de agua puede apagar el radar y los servidores.',
    meta: 'Repara las enfriadoras y evita que se apaguen las salas de servidores.',
    pista: 'Tienes unos ocho minutos de barco. Un equipo tarda cinco en llegar y repararlas.',
    guion: [{ t: 8, tipo: 'averia', id: 'enfriadoras', motivo: 'Se rompe la bomba de circulación.' }],
    objetivo: e => !e.danos.enfriadoras && Object.values(e.frio.salas).every(s => !s.apagada && s.temp < 30), minimo: 30,
    fallo: { si: e => ['cic', 'cpd-proa', 'cpd-popa'].some(s => e.frio.salas[s].apagada), texto: 'Los servidores se han apagado por calor.' },
    solucion: [{ t: 30, orden: 'enviar', datos: { tipo: 'reparar', local: 'auxiliares', objetivo: 'enfriadoras' } }] },

  { id: 'todo', nombre: 'Todo a la vez', dificultad: 4,
    resumen: 'Fuego a proa, agua a popa y la red tocada. Tres equipos para cuatro problemas.',
    aprende: 'A decidir el orden: flotar, luego moverse, luego todo lo demás.',
    meta: 'Sin fuego, sin vías de agua, con luz en los dos cuadros y toda la red conectada.',
    pista: 'La niebla no necesita gente. Úsala para el fuego y guarda los equipos para el agua.',
    guion: [
      { t: 5,  tipo: 'mensaje', tono: 'mal', texto: 'Colisión. Informes de daños de varias zonas.' },
      { t: 6,  tipo: 'brecha', comp: 'H', area: 0.07, y: -3, lado: 1 },
      { t: 12, tipo: 'fuego', local: 'maq-proa', q: 150 },
      { t: 25, tipo: 'fibra', enlaces: ['f2', 'f4'] },
      { t: 60, tipo: 'averia', id: 'cuadro-proa', motivo: 'Cortocircuito en las barras.' },
    ],
    objetivo: e => sinFuego(e) && taponado(e) && agua(e, 150) && conLuz(e) && redEntera(e), minimo: 90,
    fallo: { si: e => e.peor.locales > 2 || e.danos['generador-3'], texto: e => e.danos['generador-3'] ? 'Se ha perdido la cámara de generadores de popa, que era la que quedaba.' : 'El fuego ha saltado a más salas de las que tres equipos pueden atender.' },
    solucion: [
      { t: 16, orden: 'niebla', datos: { local: 'maq-proa', valor: true } },
      { t: 18, orden: 'enviar', datos: { tipo: 'taponar', local: 'maq-popa' } },
      { t: 19, orden: 'enviar', datos: { tipo: 'taponar', local: 'maq-popa' } },
      { t: 30, orden: 'enviar', datos: { tipo: 'fuego', local: 'maq-proa' } },
      { t: 420, orden: 'enviar', datos: { tipo: 'reparar', local: 'maq-proa', objetivo: 'cuadro-proa' } },
      { t: 900, orden: 'enviar', datos: { tipo: 'reparar', local: 'puente', objetivo: 'anillo' } },
    ] },

  { id: 'sorpresa', nombre: 'Guardia sorpresa', dificultad: 3, azar: true,
    resumen: 'Tres problemas elegidos al azar, en un momento que no sabes. Cada partida es distinta.',
    aprende: 'A no aprenderte la respuesta: mirar qué falla, pensar qué arrastra y decidir el orden.',
    meta: 'Deja el buque sin fuego, sin vías de agua, sin averías, con luz y con toda la red conectada.',
    pista: 'Primero lo que no necesita gente (niebla, generadores, puertas, aislar redes). Después reparte los equipos.',
    guion: azar => {
      const uno = l => l[Math.floor(azar() * l.length)], entre = (a, b) => a + azar() * (b - a);
      const catalogo = [
        t => [{ t, tipo: 'fuego', local: uno(['maq-proa', 'cam-turbina', 'maq-popa', 'cocina', 'auxiliares', 'taller', 'aloj-popa']), q: Math.round(entre(40, 160)) }],
        t => [{ t, tipo: 'brecha', comp: uno(['B', 'D', 'E', 'F', 'G', 'H', 'I']), area: Math.round(entre(3, 8)) / 100, y: -2.4, lado: azar() < 0.5 ? 1 : -1 }],
        t => { const i = Math.floor(entre(1, 9)); return [{ t, tipo: 'fibra', enlaces: ['f' + i] }, { t: t + Math.round(entre(20, 60)), tipo: 'fibra', enlaces: ['f' + (i + 2)] }]; },
        t => [{ t, tipo: 'averia', id: uno(['enfriadoras', 'cuadro-proa', 'cuadro-popa', 'bombas-incendio', 'generador-1', 'servidores-proa', 'nucleo-popa', 'servotimon', 'radar-aire']), motivo: 'Se avería sin previo aviso.' }],
        t => [{ t, tipo: 'intrusion', segmento: 'administracion' }],
      ];
      for (let i = catalogo.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [catalogo[i], catalogo[j]] = [catalogo[j], catalogo[i]]; }
      return catalogo.slice(0, 3).flatMap((c, i) => c(Math.round(8 + i * 45 + entre(0, 40))));
    },
    objetivo: e => sinFuego(e) && taponado(e) && agua(e, 100) && conLuz(e) && redEntera(e) && Object.keys(e.danos).length === 0 && Object.values(e.red.segmentos).every(s => s.infectados === 0 && !s.aislado), minimo: 180,
    fallo: { si: e => e.peor.locales > 3, texto: 'El fuego ha saltado de una sala a otra hasta quedar fuera de control.' } },
];
export const ESCENARIO = Object.fromEntries(ESCENARIOS.map(e => [e.id, e]));
