// Todos los números del modelo en un solo sitio, con su unidad y su porqué.
// Si algo del simulador te parece demasiado fácil o difícil, se ajusta aquí.

export const P = {
  energia: {
    potenciaGenerador: 2800,   // kW por generador
    arranque: 20,              // s de parado a dar corriente
    margenMotores: 0.95,       // los motores eléctricos nunca llevan los generadores por encima del 95 %
    umbralArranqueAuto: 0.88,  // carga a partir de la cual el automático arranca otro generador
    umbralReconexion: 0.85,    // solo se reconecta lo cortado si después queda por debajo de esto
    esperaReconexion: 10,      // s de margen estable antes de reconectar
    saiKwh: 110,               // kWh de baterías: unos 30 min con los 219 kW que cuelgan de ellas
  },
  propulsion: {
    k: 1.139,                  // kW por nudo³. Sale de 25.000 kW a 28 nudos (ley cúbica)
    motor: 2500,               // kW por motor eléctrico
    turbina: 22000,            // kW
    arranqueTurbina: 120,      // s
    rendimientoElectrico: 0.92,
    inercia: 70,               // s: constante de tiempo con la que cambia la velocidad
    consumoDiesel: 0.205,      // kg por kWh
    consumoTurbina: 0.245,     // kg por kWh
    combustible: 550000,       // kg
  },
  flotacion: {
    densidad: 1.025,           // t/m³ del agua de mar
    awp: 1800,                 // m² de superficie de flotación
    gml: 150,                  // m, altura metacéntrica longitudinal
    permeabilidad: 0.8,        // parte de un compartimento que se puede llenar de agua
    superficieLibre: 0.35,     // cuánto cuenta el agua suelta: la maquinaria y los tanques la frenan
    cd: 0.6,                   // coeficiente de descarga de un orificio
    g: 9.81,
    achique: 300,              // m³/h de las bombas fijas, a repartir
    achiquePortatil: 100,      // m³/h extra por equipo destinado al compartimento
    pasoPuertas: 1.2,          // m² de hueco por mamparo con las puertas abiertas
    umbralPuertas: 0.2,        // m: altura del suelo donde están las puertas
  },
  fuego: {
    alfa: { maquinas: 0.047, habitable: 0.012, electronica: 0.003, auxiliar: 0.012, panol: 0.012 }, // kW/s²: curvas t² «rápida», «media» y «lenta»
    carga: { maquinas: 9000, habitable: 4500, electronica: 2000, auxiliar: 3500, panol: 4000 },     // MJ que hay para quemar
    maximo: { maquinas: 6000, habitable: 2500, electronica: 1200, auxiliar: 2500, panol: 2000 }, // kW
    conveccion: 0.7,           // parte del calor que calienta el local
    capacidadPorM3: 5,         // kJ/K por m³: aire, muebles y acero de alrededor
    perdidasPorM2: 0.011,      // kW/K por m² de paredes
    ambiente: 22,              // °C
    contagio: 250,             // °C a partir de los que un vecino empieza a calentarse de verdad
    dosisContagio: 24000,      // °C·s acumulados para que prenda el local de al lado
    danoElectronica: 65,       // °C que aguanta un equipo electrónico
    danoMaquina: 140,          // °C que aguanta una máquina
    kNiebla: 1 / 75,           // 1/s: ritmo al que la niebla baja la potencia del fuego
    kEquipo: 1 / 110,          // 1/s por equipo con manguera
    kCo2: 1 / 18,              // 1/s
    avisoCo2: 30,              // s de alarma previa para evacuar
    aguaEquipo: 24,            // m³/h que deja a bordo una manguera
    aguaNiebla: 5,             // m³/h
    descargasCo2: 2,
  },
  frio: {
    normal: 21,                // °C de una sala de servidores
    subida: 0.045,             // °C/s sin agua fría: de 21 a 42 °C en unos 8 minutos
    bajada: 0.09,              // °C/s al recuperar el frío
    aviso: 32,
    apagado: 42,               // °C: los equipos se protegen apagándose
    rearme: 34,
  },
  red: {
    contagio: 1 / 95,          // 1/s: ritmo al que un equipo infecta a otro de su segmento
    saltoSinCortafuegos: 1 / 220, // 1/s: paso entre segmentos si nada los separa
    limpieza: 1 / 60,          // equipos por segundo que limpia un trozo
    deteccion: 4,              // equipos infectados que delatan al intruso
    perdida: 0.35,             // con más de esta parte infectada, el segmento deja de ser fiable
  },
  equipos: {
    traslado: 60,              // s en llegar a cualquier punto del buque
    taponar: 150,              // s para taponar una vía de agua
    eficaciaTapon: 0.92,       // parte del agujero que se cierra
    reparar: 240,              // s para reparar un equipo
  },
};
