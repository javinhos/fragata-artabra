// Todo lo que se puede tocar en el buque, con su explicación.
//
// resumen  una línea: lo que sale al pasar el cursor
// que      qué hace, en lenguaje llano
// falla    qué pasa si deja de funcionar
// dato     una cifra o detalle para recordarla
// necesita de qué depende. Lo lee el simulador para calcular las averías en cadena:
//   kw          potencia que gasta (kilovatios)
//   cuadro      de qué cuadro eléctrico cuelga ('proa' o 'popa')
//   doble       true si puede cambiarse al otro cuadro cuando el suyo cae
//   prioridad   1 vital, 2 importante, 3 se corta primero si falta energía
//   sai         true si aguanta un rato con baterías
//   red         segmento de red por el que trabaja ('mando', 'plataforma' o 'administracion')
//   nodo        conmutador al que va enchufada
//   frio        true si necesita agua fría para no recalentarse
//   todas       piezas que hacen falta todas
//   alguna      piezas de las que basta con una

export const PIEZAS = [

  // ───────────────────────── Casco y maniobra
  { id: 'casco', nombre: 'Casco', sistema: 'casco', local: null,
    resumen: 'La caja de acero que flota. Pesa lo mismo que el agua que aparta.',
    que: 'Es la piel y el esqueleto del buque. Flota porque aparta 5.800 toneladas de agua, justo lo que pesa. Los costados van inclinados a propósito: así el eco de un radar ajeno sale rebotado hacia otro lado y no de vuelta.',
    falla: 'Un agujero de 25 centímetros a tres metros de profundidad mete más de 800 toneladas de agua por hora. Por eso el interior está partido en compartimentos.',
    dato: 'El numeral F-404 es un guiño: 404, «no encontrado». Esta fragata no existe.' },

  { id: 'mamparos', nombre: 'Mamparos estancos', sistema: 'casco', local: null,
    resumen: 'Paredes que parten el casco en diez cajas para que el agua no pase de una a otra.',
    que: 'Funcionan como los separadores de una cubitera: si se inunda un hueco, los demás siguen secos y el buque flota. También frenan el fuego y el humo. Solo sirven si las puertas estancas están cerradas.',
    falla: 'Con las puertas abiertas, una sola vía de agua acaba llenando varios compartimentos y el buque puede perderse.',
    dato: 'Hay nueve mamparos y diez compartimentos, de la A (proa) a la J (popa).' },

  { id: 'ancla', nombre: 'Ancla y molinete', sistema: 'casco', local: 'pique',
    resumen: 'Sujeta el buque al fondo. El molinete es el motor que recoge la cadena.',
    que: 'El ancla agarra porque queda tumbada y la cadena tira de ella en horizontal. Por eso se suelta mucha más cadena que la profundidad que hay: el peso de la cadena apoyada en el fondo es parte del agarre.',
    falla: 'Sin ancla no hay forma de quedarse quieto cerca de la costa si además se pierde la propulsión.',
    dato: 'Las anclas se calculan contando con soltar entre 6 y 10 veces la profundidad. Con menos cadena agarran peor.',
    necesita: { kw: 40, cuadro: 'proa', prioridad: 3 } },

  { id: 'puente', nombre: 'Puente de gobierno', sistema: 'casco', local: 'puente',
    resumen: 'Desde aquí se conduce el buque: rumbo, velocidad y vigilancia por la ventana.',
    que: 'Reúne el timón, el mando de máquinas, la carta electrónica y el radar de navegación. Siempre hay un oficial de guardia y serviolas mirando fuera, porque un radar no ve igual de bien una boya, una red o a una persona en el agua.',
    falla: 'Se gobierna desde un puesto de reserva junto al servomotor, con órdenes por teléfono autoexcitado, que funciona sin electricidad.',
    dato: 'Ojo: puente no es lo mismo que CIC. En el puente se navega; en el CIC se dirige la misión.',
    necesita: { kw: 20, cuadro: 'proa', doble: true, prioridad: 1, sai: true, red: 'plataforma', nodo: 'sw-puente' } },

  { id: 'timones', nombre: 'Timones', sistema: 'casco', local: null,
    resumen: 'Dos palas detrás de las hélices que desvían el agua para girar.',
    que: 'Al girar la pala, el chorro de la hélice sale desviado y empuja la popa hacia el lado contrario. Lo primero que se mueve es la popa, no la proa: es como conducir un coche marcha atrás.',
    falla: 'Aún se puede girar a trompicones dando más potencia a una hélice que a la otra.',
    dato: 'Un timón pierde eficacia al ir despacio: sin corriente de agua no hay nada que desviar.',
    necesita: { todas: ['servotimon'] } },

  { id: 'servotimon', nombre: 'Servomotor del timón', sistema: 'casco', local: 'servo',
    resumen: 'Los cilindros hidráulicos que mueven las palas del timón.',
    que: 'La rueda del puente es solo un mando pequeño: envía una orden eléctrica y aquí unos cilindros hidráulicos hacen la fuerza de verdad. Está duplicado, con dos bombas alimentadas por cuadros distintos.',
    falla: 'Queda una bomba de mano. Es lenta y agotadora, pero permite poner el timón a la vía, es decir, recto.',
    dato: 'Las normas civiles piden llevar el timón de 35° a una banda a 30° a la otra en 28 segundos como mucho.',
    necesita: { kw: 45, cuadro: 'popa', doble: true, prioridad: 1 } },

  { id: 'aletas', nombre: 'Aletas estabilizadoras', sistema: 'casco', local: null,
    resumen: 'Dos alas bajo el agua que contrarrestan el balanceo.',
    que: 'Unos sensores miden cuánto se inclina el buque y las aletas giran al revés para compensarlo, como un equilibrista que mueve los brazos. Importan mucho para que un helicóptero pueda posarse con mala mar.',
    falla: 'El buque navega igual, pero balancea más: hay más mareos, se trabaja peor y el helicóptero deja de volar antes.',
    dato: 'Necesitan velocidad para funcionar, igual que las alas de un avión.',
    necesita: { kw: 60, cuadro: 'proa', prioridad: 2, red: 'plataforma', nodo: 'sw-maq-proa' } },

  { id: 'luces', nombre: 'Luces de navegación', sistema: 'casco', local: null,
    resumen: 'Rojo a babor, verde a estribor, blanco en los palos y a popa.',
    que: 'De noche dicen a los demás hacia dónde vas. Si ves la luz roja de otro buque, estás viendo su costado de babor. Si ves la roja y la verde a la vez, viene derecho hacia ti.',
    falla: 'Hay que encender las de reserva, con batería. Navegar sin luces es peligroso y va contra el reglamento.',
    dato: 'Cada luz de costado cubre 112,5°, desde la proa hasta algo más atrás del través.',
    necesita: { kw: 4, cuadro: 'proa', doble: true, prioridad: 1, sai: true } },

  { id: 'cubierta-vuelo', nombre: 'Cubierta de vuelo', sistema: 'casco', local: null,
    resumen: 'El helipuerto de popa, con marcas y luces para posarse sobre un suelo que se mueve.',
    que: 'El piloto se coloca al costado, iguala la velocidad del buque y espera unos segundos de calma para bajar. Un sistema de anclaje sujeta el helicóptero nada más tocar, antes de que la siguiente ola lo mueva.',
    falla: 'Sin luces ni anclaje, solo se opera de día y con buena mar.',
    dato: 'La red gris de los bordes está para recoger a una persona que se caiga, no para adornar.',
    necesita: { kw: 10, cuadro: 'popa', prioridad: 2 } },

  { id: 'hangar', nombre: 'Hangar', sistema: 'casco', local: 'hangar',
    resumen: 'El garaje y taller del helicóptero, a cubierto de la sal.',
    que: 'Guarda el helicóptero con las palas plegadas y tiene grúa, herramientas y repuestos para revisarlo en la mar. La sal corroe rápido, así que después de volar se lava con agua dulce.',
    falla: 'El helicóptero queda a la intemperie y pierde horas de vuelo por mantenimiento.',
    dato: 'Por cada hora de vuelo hacen falta varias horas de trabajo en el hangar.',
    necesita: { kw: 45, cuadro: 'popa', prioridad: 3 } },

  { id: 'helicoptero', nombre: 'Helicóptero', sistema: 'casco', local: null,
    resumen: 'Sube, y desde arriba ve mucho más mar que el buque.',
    que: 'Busca náufragos, traslada heridos, lleva piezas y vigila zonas que el buque tardaría horas en recorrer. A 300 metros de altura el horizonte queda a más de 60 kilómetros; desde el puente, a unos 13.',
    falla: 'El buque pierde su brazo largo y vuelve a depender de lo que ve desde el mástil.',
    dato: 'Puede bajar un sónar colgado de un cable y escuchar bajo el agua mientras flota en el aire.',
    necesita: { todas: ['cubierta-vuelo'] } },

  { id: 'embarcaciones', nombre: 'Embarcaciones rápidas', sistema: 'casco', local: null,
    resumen: 'Dos lanchas semirrígidas para rescates, inspecciones y traslados.',
    que: 'Tienen fondo rígido y flotadores de goma, así que pueden pegarse a otro barco sin romperse. Se bajan con una grúa a cada banda y sirven para recoger náufragos o visitar un mercante.',
    falla: 'A una persona en el agua habría que recogerla maniobrando con el buque entero o con el helicóptero.',
    dato: 'Se conocen como RHIB, siglas en inglés de «bote hinchable de casco rígido».',
    necesita: { kw: 12, cuadro: 'popa', prioridad: 3 } },

  // ───────────────────────── Sensores y antenas
  { id: 'mastil', nombre: 'Mástil integrado', sistema: 'sensores', local: null,
    resumen: 'Una torre cerrada que reúne radares y antenas lo más alto posible.',
    que: 'Antes cada antena iba en su palo y se estorbaban unas a otras. Aquí van integradas en una sola torre, con los equipos justo debajo y protegidos de la sal. Cuanto más alto, más lejos queda el horizonte para el radar.',
    falla: 'Es el punto débil de juntarlo todo: un daño aquí deja ciegos varios sensores a la vez.',
    dato: 'La Tierra es redonda también para el radar: con la antena a 25 m, un objeto a 10 m de altura aparece a unos 34 km.' },

  { id: 'radar-aire', nombre: 'Radar de vigilancia', sistema: 'sensores', local: 'comunicaciones', enExterior: true,
    resumen: 'Cuatro caras fijas que miran a la vez en todas direcciones, sin girar.',
    que: 'Cada cara tiene muchas antenas pequeñas. Si unas emiten una pizca antes que otras, el haz se tuerce solo, sin mover nada: apunta donde haga falta en microsegundos. Así sigue muchos objetos a la vez mientras continúa buscando.',
    falla: 'El buque solo ve lo que alcanzan el radar de navegación, las cámaras y otros barcos que le pasen datos.',
    dato: 'Es de los mayores consumidores eléctricos y se calienta mucho: sin agua fría hay que apagarlo.',
    necesita: { kw: 350, cuadro: 'proa', doble: true, prioridad: 1, red: 'mando', nodo: 'sw-mastil', frio: true, todas: ['mastil'] } },

  { id: 'radar-nav', nombre: 'Radar de navegación', sistema: 'sensores', local: null,
    resumen: 'La barra que gira: costa, boyas y tráfico cercano.',
    que: 'Es el mismo tipo de radar que lleva un mercante. Da una vuelta cada dos o tres segundos y dibuja la costa y los barcos alrededor. Siguiendo cada eco durante unos minutos se calcula a qué distancia va a pasar.',
    falla: 'Se navega con carta, GPS, AIS y vigilancia visual, y se baja la velocidad si hay niebla.',
    dato: 'Trabaja con ondas de unos 3 cm: dan buen detalle, aunque la lluvia fuerte las tapa.',
    necesita: { kw: 5, cuadro: 'proa', doble: true, prioridad: 1, red: 'plataforma', nodo: 'sw-puente' } },

  { id: 'optronico', nombre: 'Cámaras optrónicas', sistema: 'sensores', local: null,
    resumen: 'Cámara de día, cámara térmica y telémetro láser en una torreta estabilizada.',
    que: 'El radar dice que hay algo; la cámara dice qué es. La térmica ve el calor, así que de noche distingue un motor caliente o a una persona en el agua. La torreta compensa el balanceo para que la imagen no baile.',
    falla: 'Identificar un contacto obliga a acercarse más o a mandar el helicóptero.',
    dato: 'No emite nada, salvo el láser cuando mide distancias: mirar no delata al que mira.',
    necesita: { kw: 8, cuadro: 'proa', doble: true, prioridad: 2, red: 'mando', nodo: 'sw-puente' } },

  { id: 'escucha', nombre: 'Antenas de escucha', sistema: 'sensores', local: null,
    resumen: 'Oyen los radares de los demás sin emitir nada.',
    que: 'Se llaman ESM. Cada modelo de radar tiene su propia «voz»: frecuencia, ritmo y duración de los pulsos. Al compararla con una biblioteca se sabe qué tipo de equipo la emite y desde qué dirección.',
    falla: 'Se pierde el aviso más temprano, porque un radar se oye desde más lejos de lo que ese radar alcanza a ver.',
    dato: 'La señal del radar tiene que ir y volver; a quien escucha le basta con la ida.',
    necesita: { kw: 15, cuadro: 'proa', doble: true, prioridad: 2, red: 'mando', nodo: 'sw-mastil', todas: ['mastil'] } },

  { id: 'identificacion', nombre: 'AIS e IFF', sistema: 'sensores', local: null,
    resumen: 'El AIS escucha qué barco es cada uno; el IFF pregunta a los aviones.',
    que: 'El AIS es una especie de matrícula por radio: los barcos difunden nombre, rumbo y velocidad. El IFF pregunta a un avión con una señal en clave: si contesta bien, es amigo; si no contesta, solo se sabe que no ha contestado.',
    falla: 'Muchos puntos del radar se quedan sin nombre y hay que identificarlos por radio, con las cámaras o a la vista.',
    dato: 'El AIS es obligatorio en mercantes grandes, pero lo rellena el propio barco: puede estar mal o ser falso.',
    necesita: { kw: 3, cuadro: 'proa', doble: true, prioridad: 1, red: 'mando', nodo: 'sw-mastil', todas: ['mastil'] } },

  { id: 'satelite', nombre: 'Antenas de satélite', sistema: 'sensores', local: null,
    resumen: 'Dos cúpulas que mantienen el enlace con tierra desde casi cualquier mar, menos cerca de los polos.',
    que: 'Dentro de cada cúpula hay una parabólica sobre motores que sigue apuntando al satélite aunque el buque cabecee. Hay dos porque el mástil hace sombra: cuando una queda tapada, trabaja la otra.',
    falla: 'Quedan las radios HF, que llegan lejos pero mueven muy pocos datos.',
    dato: 'Un satélite geoestacionario está a 36.000 km: ida y vuelta de un mensaje, alrededor de medio segundo.',
    necesita: { kw: 12, cuadro: 'proa', doble: true, prioridad: 2, red: 'mando', nodo: 'sw-mastil', alguna: ['cortafuegos'] } },

  { id: 'radios', nombre: 'Antenas de radio', sistema: 'sensores', local: 'comunicaciones', enExterior: true,
    resumen: 'Látigos y dipolos para hablar cerca (VHF y UHF) y muy lejos (HF).',
    que: 'VHF y UHF van en línea recta: sirven hasta el horizonte. La HF rebota en una capa alta de la atmósfera, la ionosfera, y puede llegar al otro lado del océano sin satélites.',
    falla: 'Quedan las señales con banderas y con luces, que se siguen practicando justo por esto.',
    dato: 'El canal 16 de VHF es el de socorro y llamada: hay que tenerlo siempre a la escucha.',
    necesita: { kw: 20, cuadro: 'proa', doble: true, prioridad: 1, sai: true, red: 'mando', nodo: 'sw-mastil' } },

  { id: 'sonar-casco', nombre: 'Sónar de casco', sistema: 'sensores', local: null,
    resumen: 'El bulbo de la proa: escucha bajo el agua y puede emitir su propio «ping».',
    que: 'Bajo el agua las ondas de radio casi no avanzan, pero el sonido sí. En modo activo emite un pulso y mide lo que tarda el eco; en modo pasivo solo escucha. Va en la proa, lejos del ruido de las hélices.',
    falla: 'El buque queda sordo por la proa y depende del sónar remolcado y del helicóptero.',
    dato: 'En el agua el sonido va a unos 1.500 m/s, más de cuatro veces más rápido que en el aire.',
    necesita: { kw: 90, cuadro: 'proa', prioridad: 2, red: 'mando', nodo: 'sw-cic', frio: true } },

  { id: 'sonar-remolcado', nombre: 'Sónar remolcado', sistema: 'sensores', local: 'servo',
    resumen: 'Un cable largo con micrófonos que se arrastra por detrás del buque.',
    que: 'El mar tiene capas de distinta temperatura que doblan el sonido, como una lente dobla la luz, y dejan zonas donde no se oye. Este sónar baja por debajo de esas capas y, además, se aleja del ruido propio. En esta sala están el carrete y la trampilla por donde sale.',
    falla: 'Se pierde la escucha a larga distancia y bajo la capa.',
    dato: 'Mientras está fuera, el buque evita giros cerrados y dar atrás para no enredar el cable.',
    necesita: { kw: 70, cuadro: 'popa', prioridad: 2, red: 'mando', nodo: 'sw-hangar' } },

  // ───────────────────────── Mando y red
  { id: 'cic', nombre: 'Centro de información y combate', sistema: 'mando', local: 'cic',
    resumen: 'La sala a oscuras donde se junta lo que ven todos los sensores.',
    que: 'Radar, sónar, cámaras y radio llegan aquí y se funden en un único mapa. Si tres sensores ven lo mismo, en pantalla sale un solo punto con todos sus datos. Con ese mapa, el comandante decide.',
    falla: 'Los sensores siguen funcionando, pero cada uno por su lado y sin nadie que componga la foto completa.',
    dato: 'Está en el interior del casco, sin ventanas, porque es de las zonas más protegidas.',
    necesita: { kw: 60, cuadro: 'proa', doble: true, prioridad: 1, sai: true, red: 'mando', nodo: 'sw-cic', frio: true, alguna: ['servidores-proa', 'servidores-popa'] } },

  { id: 'servidores-proa', nombre: 'Servidores de proa', sistema: 'mando', local: 'cpd-proa',
    resumen: 'Media nube privada del buque. La otra media está a popa.',
    que: 'Aquí corren los programas del buque: el mapa táctico, el control de máquinas y el correo. Todo está copiado en la sala de popa, a unos 40 metros, para que un mismo incendio no pueda llevarse las dos.',
    falla: 'La sala de popa asume el trabajo. Si caen las dos, el CIC se queda sin sistema.',
    dato: 'Es el mismo principio que tener dos centros de datos en ciudades distintas, pero dentro de un barco.',
    necesita: { kw: 45, cuadro: 'proa', doble: true, prioridad: 1, sai: true, frio: true, todas: ['nucleo-proa'] } },

  { id: 'servidores-popa', nombre: 'Servidores de popa', sistema: 'mando', local: 'cpd-popa',
    resumen: 'La copia gemela de los servidores, lejos de la primera.',
    que: 'Trabaja a la vez que la sala de proa y las dos se vigilan. Cuando una deja de responder, la otra se queda con todos los servicios sin que nadie tenga que mover un cable.',
    falla: 'No se nota nada, y ese es el peligro: el buque se ha quedado sin copia y hay que repararla cuanto antes.',
    dato: 'Tener copia no basta: tiene que estar en otra zona, con otra energía y otro camino de red.',
    necesita: { kw: 45, cuadro: 'popa', doble: true, prioridad: 1, sai: true, frio: true, todas: ['nucleo-popa'] } },

  { id: 'nucleo-proa', nombre: 'Conmutador central de proa', sistema: 'mando', local: 'cpd-proa',
    resumen: 'Uno de los dos cruces principales por los que pasa la red.',
    que: 'Es un conmutador grande: recibe cada paquete de datos y lo manda por el camino correcto. Todos los demás conmutadores del buque llegan aquí o a su gemelo de popa a través del anillo de fibra.',
    falla: 'El tráfico da la vuelta hasta el conmutador de popa. Pero con él caen los servidores de proa y el cortafuegos, y sin cortafuegos no hay enlace por satélite.',
    dato: 'Si has montado una red con dos conmutadores centrales redundantes, esto es exactamente eso.',
    necesita: { kw: 4, cuadro: 'proa', doble: true, prioridad: 1, sai: true, frio: true } },

  { id: 'nucleo-popa', nombre: 'Conmutador central de popa', sistema: 'mando', local: 'cpd-popa',
    resumen: 'El segundo cruce principal de la red.',
    que: 'Hace lo mismo que el de proa y está unido a él por una línea directa, además de por el anillo. Los dos reparten el tráfico en marcha normal.',
    falla: 'El de proa se queda con todo. Si caen los dos, la red se parte en trozos que no se ven entre sí.',
    dato: 'Cada conmutador central cuelga de un cuadro eléctrico distinto, para no caer a la vez.',
    necesita: { kw: 4, cuadro: 'popa', doble: true, prioridad: 1, sai: true, frio: true } },

  { id: 'anillo', nombre: 'Anillo de fibra', sistema: 'mando', local: null,
    resumen: 'La carretera circular de datos que recorre todo el buque.',
    que: 'Une todos los conmutadores en círculo. La gracia del círculo es que siempre hay dos caminos: si se corta por un punto, los datos llegan por el otro lado. Los dos lados van por costados y alturas diferentes.',
    falla: 'Un corte no se nota. Dos cortes en el mismo lado dejan aislado lo que quede entre ellos.',
    dato: 'Se usa fibra y no cobre porque no le afectan las interferencias de los radares ni conduce la electricidad.' },

  { id: 'cortafuegos', nombre: 'Cortafuegos y segmentación', sistema: 'mando', local: 'cpd-proa',
    resumen: 'Separa la red en zonas y decide qué puede pasar de una a otra.',
    que: 'Hay tres redes que comparten cables pero no se ven: mando, plataforma (máquinas) y administración (correo, cine, portátiles). Entre ellas solo pasa lo que está permitido por escrito. Es el equivalente digital de los mamparos estancos.',
    falla: 'Sin segmentación, un portátil infectado en un camarote podría llegar hasta el control de los motores.',
    dato: 'En una fábrica o una central eléctrica se hace igual: la red de oficina y la de máquinas van separadas.',
    necesita: { kw: 2, cuadro: 'proa', doble: true, prioridad: 1, sai: true, todas: ['nucleo-proa'] } },

  { id: 'central-plataforma', nombre: 'Central de plataforma', sistema: 'mando', local: 'central',
    resumen: 'La sala de control de todo lo que no es combate: motores, luz, agua y fuego.',
    que: 'Desde estas consolas se arrancan generadores, se abren válvulas, se vigilan miles de sensores y se dirige la lucha contra incendios e inundaciones. El simulador de esta web imita justo este sistema, llamado IPMS.',
    falla: 'Las máquinas siguen en marcha, pero cada una se maneja a mano, a pie de equipo y con órdenes por teléfono.',
    dato: 'Gracias a esta automatización, una fragata de hoy lleva bastante menos dotación que una de hace 40 años.',
    necesita: { kw: 15, cuadro: 'popa', doble: true, prioridad: 1, sai: true, red: 'plataforma', nodo: 'sw-central', alguna: ['servidores-proa', 'servidores-popa'] } },

  // ───────────────────────── Energía
  { id: 'generador-1', nombre: 'Generador diésel 1', sistema: 'energia', local: 'maq-proa',
    resumen: 'Un motor diésel que hace girar un alternador: 2.800 kW.',
    que: 'Quema gasóleo para mover un alternador, como el de un coche, pero más de mil veces más potente. Va montado sobre muelles y dentro de una cabina para que su ruido no pase al agua.',
    falla: 'Los que están en marcha reparten la carga. Si no llegan, se corta lo menos importante hasta que arranque el de reserva.',
    dato: 'A plena carga, uno solo da la electricidad que gastan de media más de 6.000 viviendas.' },

  { id: 'generador-2', nombre: 'Generador diésel 2', sistema: 'energia', local: 'maq-proa',
    resumen: 'Pareja del 1. Comparten cámara y cuadro eléctrico.',
    que: 'En navegación tranquila suele quedarse parado y listo. Un generador diésel gasta menos trabajando cerca de su carga ideal, así que interesa más tener pocos bien cargados que muchos a medio gas.',
    falla: 'Se pierde la reserva de proa, pero quedan los dos de popa.',
    dato: 'De parado a dar corriente tarda unos 20 segundos en este simulador.' },

  { id: 'generador-3', nombre: 'Generador diésel 3', sistema: 'energia', local: 'maq-popa',
    resumen: 'La mitad de popa de la central eléctrica.',
    que: 'Es igual que los de proa, pero está tres compartimentos más atrás. Separarlos hace muy difícil que un mismo incendio o inundación apague los cuatro.',
    falla: 'El generador 4 cubre el cuadro de popa, o se cierra el acoplamiento y ayuda proa.',
    dato: 'Entre las dos cámaras de generadores hay 28 metros y tres mamparos estancos.' },

  { id: 'generador-4', nombre: 'Generador diésel 4', sistema: 'energia', local: 'maq-popa',
    resumen: 'El último de los cuatro: da margen para que otro pueda estar parado.',
    que: 'Permite navegar aunque otro esté desmontado por mantenimiento. En situación de riesgo se arrancan los cuatro, aunque se gaste más: se prefiere que sobre energía a tener que esperar.',
    falla: 'Nada inmediato: se pierde margen.',
    dato: 'Los cuatro juntos dan 11.200 kW.' },

  { id: 'cuadro-proa', nombre: 'Cuadro eléctrico de proa', sistema: 'energia', local: 'maq-proa',
    resumen: 'Recibe la corriente de los generadores 1 y 2 y la reparte.',
    que: 'Es el cuadro de la luz de casa a lo grande: barras de cobre, interruptores y protecciones. Un acoplamiento lo une al cuadro de popa. Si uno tiene un cortocircuito, se separan y el otro sigue vivo.',
    falla: 'Lo vital cambia solo al cuadro de popa. Lo que solo cuelga de aquí se apaga.',
    dato: 'Cuando falta energía, corta por orden: primero cocina y lavandería, al final timón y bombas.' },

  { id: 'cuadro-popa', nombre: 'Cuadro eléctrico de popa', sistema: 'energia', local: 'maq-popa',
    resumen: 'El gemelo del cuadro de proa, para los generadores 3 y 4.',
    que: 'Alimenta la mitad de popa y es el camino de reserva para lo vital de proa. Los equipos importantes tienen dos cables, uno de cada cuadro, tendidos por costados distintos.',
    falla: 'Proa asume lo vital de popa. El resto espera a la reparación.',
    dato: 'Es la misma idea que en un centro de datos: dos acometidas, la A y la B.' },

  { id: 'baterias', nombre: 'Baterías (SAI)', sistema: 'energia', local: 'cpd-proa',
    resumen: 'Sostienen la red, los servidores y las radios mientras arranca un generador.',
    que: 'Un SAI es una batería colocada entre el enchufe y el equipo. Si hay un apagón, la corriente no llega a faltar ni un instante. No mueve el buque: solo sostiene lo que no puede apagarse de golpe.',
    falla: 'Un microcorte puede bastar para reiniciar los servidores y dejar al CIC a oscuras unos minutos.',
    dato: 'En este buque aguantan unos 30 minutos con todo lo que cuelga de ellas.' },

  // ───────────────────────── Propulsión
  { id: 'turbina', nombre: 'Turbina de gas', sistema: 'propulsion', local: 'cam-turbina',
    resumen: 'Un motor de avión adaptado al mar para correr de verdad: 22.000 kW.',
    que: 'Aspira aire, lo comprime, quema combustible y los gases hacen girar unas palas. Da muchísima potencia con poco peso y arranca en un par de minutos, pero gasta mucho. Por eso solo se usa para ir rápido.',
    falla: 'El buque sigue navegando con los motores eléctricos, a unos 16 nudos como mucho.',
    dato: '22.000 kW son unos 30.000 caballos.',
    necesita: { kw: 40, cuadro: 'popa', doble: true, prioridad: 2, red: 'plataforma', nodo: 'sw-central', todas: ['reductora', 'chimenea', 'combustible'] } },

  { id: 'motor-electrico-babor', nombre: 'Motor eléctrico de babor', sistema: 'propulsion', local: 'cam-motores',
    resumen: 'Mueve la hélice de babor en silencio y con poco gasto.',
    que: 'Toma la corriente de los generadores diésel y hace girar el eje. Al no tener explosiones ni engranajes trabajando fuerte, apenas suena, y eso importa cuando se está escuchando con el sónar.',
    falla: 'Se navega con el otro eje, corrigiendo con el timón, o se enciende la turbina.',
    dato: 'La mezcla de motores eléctricos y turbina se llama CODLAG.',
    necesita: { cuadro: 'proa', doble: true, prioridad: 2, red: 'plataforma', nodo: 'sw-central', frio: true, todas: ['ejes'] } },

  { id: 'motor-electrico-estribor', nombre: 'Motor eléctrico de estribor', sistema: 'propulsion', local: 'cam-motores',
    resumen: 'El gemelo de estribor: 2.500 kW sobre su propio eje.',
    que: 'Cada hélice tiene su motor, así que se puede ir avante con una y atrás con la otra. El buque gira entonces casi sobre sí mismo, algo muy útil para entrar en puerto.',
    falla: 'Queda el motor de babor. Con uno solo se alcanzan unos 13 nudos.',
    dato: 'Con los dos a tope se llega a unos 16 nudos, unos 30 km/h.',
    necesita: { cuadro: 'popa', doble: true, prioridad: 2, red: 'plataforma', nodo: 'sw-central', frio: true, todas: ['ejes'] } },

  { id: 'reductora', nombre: 'Reductora', sistema: 'propulsion', local: 'cam-motores',
    resumen: 'La caja de engranajes entre la turbina, que gira rapidísimo, y las hélices, que van despacio.',
    que: 'Una turbina gira a miles de vueltas por minuto y una hélice grande rinde mejor a poco más de cien. La reductora cambia velocidad por fuerza, como la marcha corta de una bici, y reparte la potencia entre los dos ejes.',
    falla: 'La turbina no puede mover las hélices. Quedan los motores eléctricos, que van directos al eje.',
    dato: 'Aquí, unas 24 vueltas de turbina son una vuelta de hélice.',
    necesita: { kw: 30, cuadro: 'popa', doble: true, prioridad: 1, todas: ['ejes'] } },

  { id: 'ejes', nombre: 'Líneas de ejes', sistema: 'propulsion', local: null,
    resumen: 'Dos barras de acero de decenas de metros que llevan el giro hasta las hélices.',
    que: 'Atraviesan varios compartimentos y salen del casco por la bocina, un cierre que deja girar el eje sin que entre el mar. Tienen que estar perfectamente alineados para no vibrar.',
    falla: 'Se para esa hélice. Si falla el cierre, además entra agua.',
    dato: 'También transmiten el empuje: la hélice empuja al eje, y el eje empuja al buque a través de un cojinete especial.' },

  { id: 'helices', nombre: 'Hélices', sistema: 'propulsion', local: null,
    resumen: 'Empujan agua hacia atrás para que el buque vaya hacia delante.',
    que: 'Las palas pueden cambiar de ángulo mientras giran. Así se pasa de avante a atrás sin parar el eje, igual que un avión cambia el paso de su hélice. Son grandes y lentas para hacer menos ruido.',
    falla: 'Sin hélices no hay propulsión ni gobierno: el buque queda a la deriva.',
    dato: 'Si giran demasiado rápido el agua hierve en frío junto a la pala. Se llama cavitación y mete mucho ruido.',
    necesita: { alguna: ['motor-electrico-babor', 'motor-electrico-estribor', 'turbina'], todas: ['ejes'] } },

  { id: 'chimenea', nombre: 'Chimenea', sistema: 'propulsion', local: null,
    resumen: 'Saca los gases calientes, mezclados con aire fresco para que se noten menos.',
    que: 'Los gases de la turbina salen a unos 500 °C. Antes de soltarlos se mezclan con aire frío para bajar la temperatura, porque un chorro así se ve desde muy lejos con una cámara térmica.',
    falla: 'Si se obstruye, hay que parar turbina y generadores: un motor que no puede soltar humo no funciona.',
    dato: 'Está algo a popa para que el humo no llegue al mástil ni al puente.' },

  { id: 'combustible', nombre: 'Tanques de combustible', sistema: 'propulsion', local: null,
    resumen: 'Unas 550 toneladas de gasóleo repartidas por el fondo del buque.',
    que: 'Van abajo, repartidas en muchos tanques. Al gastarse, el buque se aligera por el fondo y pierde estabilidad, así que se compensa con agua de lastre. Antes de llegar a los motores, el gasóleo se limpia en depuradoras.',
    falla: 'Un combustible contaminado con agua puede parar todos los motores a la vez.',
    dato: 'A 15 nudos dan para algo menos de 6.000 millas náuticas; a 28 nudos, para menos de la mitad.' },

  // ───────────────────────── Agua, aire y seguridad
  { id: 'enfriadoras', nombre: 'Enfriadoras de agua', sistema: 'seguridad', local: 'auxiliares',
    resumen: 'Fabrican agua a unos 7 °C que recorre el buque enfriando equipos y personas.',
    que: 'Son como el compresor de una nevera gigante. El agua fría va por tuberías hasta los servidores, el radar y el aire acondicionado, recoge el calor y vuelve. El calor acaba en el mar.',
    falla: 'En pocos minutos las salas de servidores se recalientan y los equipos se apagan solos para no quemarse.',
    dato: 'Todo el mundo teme quedarse sin luz. Quedarse sin frío tarda unos minutos más, pero apaga los mismos equipos.',
    necesita: { kw: 520, cuadro: 'proa', doble: true, prioridad: 1, red: 'plataforma', nodo: 'sw-maq-proa', autonoma: true } },

  { id: 'potabilizadora', nombre: 'Potabilizadora', sistema: 'seguridad', local: 'auxiliares',
    resumen: 'Convierte agua de mar en agua dulce para beber, cocinar y ducharse.',
    que: 'Empuja el agua de mar a unas 60 atmósferas contra una membrana tan fina que pasa el agua y se queda la sal. Se llama ósmosis inversa. También surte a los equipos y al lavado del helicóptero.',
    falla: 'Hay reservas para unos días. Lo primero que se corta son las duchas largas y la lavandería.',
    dato: 'Unas 25 toneladas al día en este buque: unos 165 litros por persona.',
    necesita: { kw: 30, cuadro: 'proa', prioridad: 3 } },

  { id: 'bombas-incendio', nombre: 'Bombas contraincendios', sistema: 'seguridad', local: 'maq-popa', otroLocal: 'maq-proa',
    resumen: 'Meten agua de mar a presión en la tubería roja que recorre el buque.',
    que: 'Cogen agua del mar, que nunca se acaba, y mantienen la red de mangueras siempre a presión. Hay bombas a proa y a popa, y la tubería es un anillo con válvulas: si se rompe un tramo, se aísla y el agua llega por el otro lado.',
    falla: 'Se queda sin agua tanto la manguera como el sistema de niebla. Un fuego pequeño pasa a ser un problema enorme.',
    dato: 'Casi toda el agua que se echa para apagar un fuego se queda dentro del buque y hay que sacarla.',
    necesita: { kw: 180, cuadro: 'popa', doble: true, prioridad: 1 } },

  { id: 'niebla', nombre: 'Agua nebulizada', sistema: 'seguridad', local: null,
    resumen: 'Boquillas en el techo que echan una niebla finísima sobre el fuego.',
    que: 'Las gotas diminutas se evaporan enseguida, y al hacerlo roban calor y desplazan el aire que alimenta la llama. Apaga con mucha menos agua que una manguera, y es bastante segura si aún hay gente dentro.',
    falla: 'Hay que entrar con mangueras y equipo de respiración, que es más lento y más peligroso.',
    dato: 'Un litro de agua convertido en vapor ocupa unos 1.700 litros.',
    necesita: { kw: 45, cuadro: 'popa', doble: true, prioridad: 1, todas: ['bombas-incendio'] } },

  { id: 'co2', nombre: 'Botellas de CO₂', sistema: 'seguridad', local: null, lugar: 'Cuarto propio, encima de la cámara de la turbina',
    resumen: 'El último recurso en las cámaras de máquinas: ahogar el fuego quitándole el oxígeno.',
    que: 'Se cierra la cámara, se para la ventilación, suena una alarma para que salga todo el mundo y se suelta el gas. El fuego se apaga porque se queda sin aire. No moja, así que no estropea los equipos eléctricos.',
    falla: 'Queda la niebla y la manguera. Si se descarga con la cámara abierta, el gas se escapa y no sirve.',
    dato: 'Mata igual al fuego que a las personas. Por eso hay alarma previa y recuento antes de disparar, y las botellas van en un cuarto propio, cerrado y ventilado.' },

  { id: 'bombas-achique', nombre: 'Bombas de achique', sistema: 'seguridad', local: 'cam-motores',
    resumen: 'Sacan el agua que entra y la devuelven al mar: 300 toneladas por hora.',
    que: 'Una tubería con válvulas llega a todos los compartimentos, y desde la central se elige de cuál se aspira. Casi nunca ganan ellas solas a un agujero grande: dan tiempo para que alguien lo tapone.',
    falla: 'El agua que entra se queda. El buque se hunde un poco más, se inclina y pierde estabilidad, y el compartimento se va llenando hasta casi el nivel del mar.',
    dato: 'Primero taponar y luego achicar: cerrar nueve décimas partes de un agujero de 25 cm evita unas 750 toneladas por hora, más del doble de lo que sacan estas bombas.',
    necesita: { kw: 90, cuadro: 'popa', doble: true, prioridad: 1 } },

  { id: 'trozos', nombre: 'Trozos de reparaciones', sistema: 'seguridad', local: 'central',
    resumen: 'Los equipos de marineros que apagan fuegos y taponan agujeros.',
    que: 'Toda la dotación recibe formación en seguridad interior. Hay tres equipos repartidos, con trajes, respiradores, mangueras, puntales y cuñas de madera. Las cuñas siguen ahí porque la madera se hincha al mojarse y sella mejor.',
    falla: 'Ningún sistema automático sustituye a alguien que entra, mira y decide.',
    dato: 'En el simulador puedes mandar a cada uno de los tres equipos a donde haga falta.' },

  { id: 'ventilacion', nombre: 'Ventilación y ciudadela', sistema: 'seguridad', local: 'comunicaciones',
    resumen: 'Renueva el aire y puede convertir el buque en una burbuja cerrada.',
    que: 'En condiciones normales mete aire fresco. Ante una nube tóxica, cierra las entradas, pasa el aire por filtros y mantiene la presión interior un poco más alta que fuera: si hay una rendija, el aire sale y no entra.',
    falla: 'El ambiente se carga de calor y humo, y se pierde la protección frente a gases.',
    dato: 'Basta una sobrepresión de unos 5 milibares, medio centenar de kilos por metro cuadrado.',
    necesita: { kw: 260, cuadro: 'proa', prioridad: 2 } },

  { id: 'balsas', nombre: 'Balsas salvavidas', sistema: 'seguridad', local: null,
    resumen: 'Los barriles blancos de los costados: se lanzan al agua y se inflan al tirar de su cabo.',
    que: 'Dentro de cada barril hay una balsa plegada con toldo, agua, bengalas y botiquín. Si nadie llega a soltarla y el buque se hunde, la presión del agua abre un cierre, el barril sube solo y, al tensarse el cabo, la balsa se infla.',
    falla: 'Por eso hay más plazas que personas, repartidas en las dos bandas.',
    dato: 'Ese cierre automático salta entre 1,5 y 4 metros de profundidad.' },

  // ───────────────────────── Defensa
  { id: 'canon', nombre: 'Cañón de proa', sistema: 'defensa', local: null,
    resumen: 'El arma más visible. Se carga y apunta sin nadie dentro.',
    que: 'La torreta va vacía: recibe las órdenes del CIC y la munición sube sola desde un pañol bajo cubierta. En tiempo de paz sirve sobre todo para ejercicios y, si hace falta, disparos de aviso. Las salvas de saludo suelen hacerse con cañones pequeños aparte.',
    falla: 'La misión se replantea, pero el buque sigue navegando sin problema.',
    dato: 'Las caras de la torreta están inclinadas por la misma razón que el casco: devolver menos eco al radar.',
    necesita: { kw: 45, cuadro: 'proa', prioridad: 2, red: 'mando', nodo: 'sw-cic', todas: ['cic'] } },

  { id: 'lanzadores', nombre: 'Lanzadores verticales', sistema: 'defensa', local: 'modulo-vls',
    resumen: 'Una rejilla de tubos bajo cubierta para misiles, sobre todo antiaéreos.',
    que: 'Los misiles van de pie, cada uno en su celda y con su tapa. Como salen hacia arriba y giran después, no hace falta orientar ningún lanzador hacia el objetivo. En una fragata de escolta como esta, su función principal es proteger al grupo de buques al que acompaña.',
    falla: 'La protección pasa a depender de otros buques y de la defensa cercana.',
    dato: 'Es uno de los compartimentos más vigilados: temperatura, humo y agua se miden sin parar.',
    necesita: { kw: 35, cuadro: 'proa', prioridad: 2, red: 'mando', nodo: 'sw-cic', todas: ['cic'] } },

  { id: 'defensa-cercana', nombre: 'Defensa cercana', sistema: 'defensa', local: null,
    resumen: 'La última barrera: un montaje automático de corto alcance.',
    que: 'Protege la zona que queda más cerca del buque cuando todo lo demás ha fallado. Combina un sensor propio y un arma ligera de tiro rápido, y va estabilizado para no perder la referencia con el balanceo.',
    falla: 'Se pierde la última capa. Por eso la defensa se piensa por capas y nunca con un solo sistema.',
    dato: 'La defensa por capas es la misma idea que en ciberseguridad: ninguna barrera es perfecta.',
    necesita: { kw: 30, cuadro: 'popa', prioridad: 2, red: 'mando', nodo: 'sw-hangar', todas: ['cic'] } },

  { id: 'senuelos', nombre: 'Lanzadores de señuelos', sistema: 'defensa', local: null,
    resumen: 'Tubos que lanzan una nube para engañar: un blanco falso lejos del buque.',
    que: 'Unos sueltan tiras metálicas finísimas que en el radar parecen un barco; otros, fuentes de calor. El buque se aparta mientras tanto. Es defensa pasiva: no destruye nada, solo confunde.',
    falla: 'Queda maniobrar y confiar en las otras capas de defensa.',
    dato: 'La idea de las tiras metálicas es de la Segunda Guerra Mundial y se sigue usando.',
    necesita: { kw: 5, cuadro: 'proa', prioridad: 2, red: 'mando', nodo: 'sw-mastil', alguna: ['cic', 'puente'] } },

  // ───────────────────────── Vida a bordo
  { id: 'alojamientos', nombre: 'Alojamientos', sistema: 'vida', local: 'aloj-proa', otroLocal: 'aloj-popa',
    resumen: 'Camarotes compartidos, con litera, taquilla y cortina.',
    que: 'Aquí duerme la dotación por turnos: como el buque no para nunca, siempre hay alguien durmiendo y alguien de guardia. Están repartidos entre proa y popa para no perder a toda la gente de un oficio en un solo golpe.',
    falla: 'Sin luz ni ventilación se puede dormir, pero mal, y una dotación cansada comete errores.',
    dato: 'Turno típico: cuatro horas de guardia y ocho libres, que en realidad se llenan de trabajo.',
    necesita: { kw: 190, cuadro: 'popa', prioridad: 3 } },

  { id: 'cocina', nombre: 'Cocina y comedor', sistema: 'vida', local: 'cocina',
    resumen: 'Unas 600 comidas al día, también con mala mar.',
    que: 'Sirve desayuno, comida, cena y un tentempié para la guardia de noche. Los fogones llevan barras para que las ollas no salgan volando. Es también la sala donde la gente se junta y ve una película.',
    falla: 'Es de lo primero que se apaga si falta electricidad. Se tira de comida fría.',
    dato: 'Las freidoras son uno de los focos de incendio más habituales, y por eso tienen extinción propia.',
    necesita: { kw: 220, cuadro: 'proa', prioridad: 3 } },

  { id: 'enfermeria', nombre: 'Enfermería', sistema: 'vida', local: 'camarotes',
    resumen: 'Consulta, camas y una sala donde operar si no queda otra.',
    que: 'En alta mar el hospital puede estar a días. Aquí se atienden desde una gripe hasta una fractura, se estabiliza a un herido y se habla por videollamada con médicos en tierra mientras llega el helicóptero.',
    falla: 'Hay que adelantar la evacuación o cambiar el rumbo hacia el puerto más cercano.',
    dato: 'También se usa para náufragos y personas rescatadas en la mar.',
    necesita: { kw: 18, cuadro: 'proa', doble: true, prioridad: 1, red: 'administracion', nodo: 'sw-vida' } },

  { id: 'aguas-residuales', nombre: 'Tratamiento de residuos', sistema: 'vida', local: 'taller',
    resumen: 'Una depuradora y un punto limpio en miniatura.',
    que: 'Las bacterias limpian el agua de baños y cocina antes de devolverla al mar. La basura se separa y se compacta hasta llegar a puerto. El plástico no se tira al mar nunca, en ningún sitio.',
    falla: 'Los tanques aguantan unos días. Después hay que vaciarlos lejos de la costa, donde la norma lo permite, o ir a puerto.',
    dato: 'Las reglas vienen del convenio MARPOL. A los buques de guerra no les obliga, pero los países se comprometen a que lo sigan en lo posible.',
    necesita: { kw: 40, cuadro: 'popa', prioridad: 3 } },

  { id: 'taller', nombre: 'Taller', sistema: 'vida', local: 'taller',
    resumen: 'Torno, fresadora, soldadura y cada vez más impresión 3D.',
    que: 'A mil millas de la costa no hay ferretería. Aquí se fabrican o se arreglan piezas para que una avería pequeña no obligue a volver. Los repuestos críticos van en pañoles repartidos por el buque.',
    falla: 'Las reparaciones se limitan a cambiar piezas enteras, mientras queden.',
    dato: 'Ya se imprimen piezas a bordo: en 2022, la marina de Estados Unidos instaló una impresora 3D de metal en uno de sus buques.',
    necesita: { kw: 40, cuadro: 'popa', prioridad: 3 } },
];

export const PIEZA = Object.fromEntries(PIEZAS.map(p => [p.id, p]));

// Quién depende directamente de cada pieza (al revés que «necesita»).
export function dependientesDe(id) {
  return PIEZAS.filter(p => {
    if (/^(generador|cuadro)-/.test(p.id)) return fuentesDe(p.id).includes(id);
    const n = p.necesita;
    if (!n) return false;
    if (n.todas?.includes(id) || n.alguna?.includes(id)) return true;
    if (id === 'cuadro-proa') return n.kw && (n.cuadro === 'proa');
    if (id === 'cuadro-popa') return n.kw && (n.cuadro === 'popa');
    if (id === 'enfriadoras') return !!n.frio;
    if (id === 'baterias') return !!n.sai;
    if (id === 'anillo') return !!n.red;
    return false;
  }).map(p => p.id);
}

// De qué depende directamente una pieza, traducido a otras piezas del buque.
export function fuentesDe(id) {
  if (id.startsWith('generador-')) return ['combustible', 'chimenea'];
  if (id === 'cuadro-proa') return ['generador-1', 'generador-2'];
  if (id === 'cuadro-popa') return ['generador-3', 'generador-4'];
  const n = PIEZA[id]?.necesita;
  if (!n) return [];
  const f = [...(n.todas ?? []), ...(n.alguna ?? [])];
  if (n.cuadro) f.push('cuadro-' + n.cuadro);
  if (n.doble) f.push(n.cuadro === 'proa' ? 'cuadro-popa' : 'cuadro-proa');
  if (n.sai) f.push('baterias');
  if (n.red) f.push('anillo');
  if (n.frio) f.push('enfriadoras');
  return [...new Set(f)];
}
