// Geometría interior: compartimentos estancos (A-J) y los locales que contienen.
// Unidades en metros. x crece hacia proa, y = 0 es la línea de flotación, z crece hacia estribor.
// El modelo 3D y el simulador leen los dos de aquí, así que nunca se contradicen.

export const BUQUE = {
  nombre: 'Ártabra',
  numeral: 'F-404',
  eslora: 142,          // m, de proa a popa
  esloraFlotacion: 132, // m
  manga: 17.6,          // m
  calado: 5.2,          // m
  francobordo: 6.0,     // m, de la flotación a la cubierta principal
  desplazamiento: 5800, // t
  gm: 1.4,              // m, altura metacéntrica con el buque intacto
  dotacion: 150,
};

// Mamparos estancos: planos verticales que parten el casco en diez cajas.
export const MAMPAROS = [-53, -39, -25, -11, 3, 17, 31, 45, 58];

export const COMPARTIMENTOS = [
  { id: 'A', nombre: 'Pique de proa',        x0: 58,  x1: 70,  mangaMedia: 4.0 },
  { id: 'B', nombre: 'Pañoles de proa',      x0: 45,  x1: 58,  mangaMedia: 8.5 },
  { id: 'C', nombre: 'Módulo de lanzadores', x0: 31,  x1: 45,  mangaMedia: 12.5 },
  { id: 'D', nombre: 'Mando y auxiliares',   x0: 17,  x1: 31,  mangaMedia: 15.5 },
  { id: 'E', nombre: 'Generadores de proa',  x0: 3,   x1: 17,  mangaMedia: 16.8 },
  { id: 'F', nombre: 'Turbina',              x0: -11, x1: 3,   mangaMedia: 17.2 },
  { id: 'G', nombre: 'Motores y reductora',  x0: -25, x1: -11, mangaMedia: 17.2 },
  { id: 'H', nombre: 'Generadores de popa',  x0: -39, x1: -25, mangaMedia: 17.0 },
  { id: 'I', nombre: 'Alojamientos y taller',x0: -53, x1: -39, mangaMedia: 16.4 },
  { id: 'J', nombre: 'Servo y sónar de popa',x0: -70, x1: -53, mangaMedia: 15.0 },
];

// Alturas de las cubiertas (suelo de cada nivel).
export const CUBIERTAS = { techoPuente: 14.8, puente: 11.8, c02: 8.9, c01: 6, c1: 6, c2: 3.1, c3: 0.2, c4: -2.6, plan: -4.2 };

// tipo: decide cómo arde (potencia máxima) y si tiene botellas de CO2.
export const LOCALES = [
  { id: 'pique',          nombre: 'Pique de proa',              comp: 'A', x0: 58,  x1: 68,  y0: -2.6, y1: 6,    tipo: 'panol' },
  { id: 'panol-proa',     nombre: 'Pañoles de proa',            comp: 'B', x0: 45,  x1: 58,  y0: 0.2,  y1: 6,    tipo: 'panol' },
  { id: 'modulo-vls',     nombre: 'Módulo de lanzadores',       comp: 'C', x0: 31,  x1: 45,  y0: -2.6, y1: 6,    tipo: 'panol' },
  { id: 'cic',            nombre: 'Centro de información y combate', comp: 'D', x0: 17, x1: 31, y0: 3.1, y1: 6,   tipo: 'electronica' },
  { id: 'aloj-proa',      nombre: 'Alojamientos de proa',       comp: 'D', x0: 17,  x1: 31,  y0: 0.2,  y1: 3.1,  tipo: 'habitable' },
  { id: 'auxiliares',     nombre: 'Máquinas auxiliares',        comp: 'D', x0: 17,  x1: 31,  y0: -4.2, y1: 0.2,  tipo: 'auxiliar' },
  { id: 'cpd-proa',       nombre: 'Sala de servidores de proa', comp: 'E', x0: 3,   x1: 17,  y0: 3.1,  y1: 6,    tipo: 'electronica' },
  { id: 'maq-proa',       nombre: 'Cámara de generadores de proa', comp: 'E', x0: 3, x1: 17, y0: -4.2, y1: 3.1,  tipo: 'maquinas' },
  { id: 'cocina',         nombre: 'Cocina y comedor',           comp: 'F', x0: -11, x1: 3,   y0: 3.1,  y1: 6,    tipo: 'habitable' },
  { id: 'cam-turbina',    nombre: 'Cámara de la turbina',       comp: 'F', x0: -11, x1: 3,   y0: -4.2, y1: 3.1,  tipo: 'maquinas' },
  { id: 'central',        nombre: 'Central de plataforma',      comp: 'G', x0: -25, x1: -11, y0: 3.1,  y1: 6,    tipo: 'electronica' },
  { id: 'cam-motores',    nombre: 'Cámara de motores y reductora', comp: 'G', x0: -25, x1: -11, y0: -4.2, y1: 3.1, tipo: 'maquinas' },
  { id: 'cpd-popa',       nombre: 'Sala de servidores de popa', comp: 'H', x0: -39, x1: -25, y0: 3.1,  y1: 6,    tipo: 'electronica' },
  { id: 'maq-popa',       nombre: 'Cámara de generadores de popa', comp: 'H', x0: -39, x1: -25, y0: -4.2, y1: 3.1, tipo: 'maquinas' },
  { id: 'aloj-popa',      nombre: 'Alojamientos de popa',       comp: 'I', x0: -53, x1: -39, y0: 3.1,  y1: 6,    tipo: 'habitable' },
  { id: 'taller',         nombre: 'Taller y tratamiento de aguas', comp: 'I', x0: -53, x1: -39, y0: -2.6, y1: 3.1, tipo: 'auxiliar' },
  { id: 'servo',          nombre: 'Local del servo',            comp: 'J', x0: -69, x1: -53, y0: 0.2,  y1: 6,    tipo: 'auxiliar' },
  { id: 'camarotes',      nombre: 'Enfermería y camarotes',     comp: null, x0: 4,  x1: 31,  y0: 6,    y1: 8.9,  tipo: 'habitable' },
  { id: 'comunicaciones', nombre: 'Comunicaciones y ventilación', comp: null, x0: 4, x1: 30, y0: 8.9,  y1: 11.8, tipo: 'electronica' },
  { id: 'puente',         nombre: 'Puente de gobierno',         comp: null, x0: 18, x1: 29,  y0: 11.8, y1: 14.8, tipo: 'electronica' },
  { id: 'hangar',         nombre: 'Hangar',                     comp: null, x0: -40, x1: -19, y0: 6,   y1: 12.6, tipo: 'maquinas' },
];

export const LOCAL = Object.fromEntries(LOCALES.map(l => [l.id, l]));

// Dos locales son vecinos si comparten mamparo o cubierta. Por ahí se propaga el calor.
export function vecinosDe(id) {
  const a = LOCAL[id];
  const roza = (p0, p1, q0, q1) => Math.min(p1, q1) - Math.max(p0, q0) > 0.5;   // se solapan
  const toca = (p0, p1, q0, q1) => Math.abs(p1 - q0) < 0.1 || Math.abs(p0 - q1) < 0.1; // están pegados
  return LOCALES.filter(b => b !== a && (
    (toca(a.x0, a.x1, b.x0, b.x1) && roza(a.y0, a.y1, b.y0, b.y1)) ||
    (toca(a.y0, a.y1, b.y0, b.y1) && roza(a.x0, a.x1, b.x0, b.x1))
  )).map(b => b.id);
}
