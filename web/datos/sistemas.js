// Los ocho sistemas en los que se agrupan las piezas del buque.
// El color se usa igual en la lista, en el modelo 3D y en el simulador.

export const SISTEMAS = {
  casco:      { nombre: 'Casco y maniobra',       color: '#5b7f86', idea: 'Lo que hace que flote, gire y pueda recibir a un helicóptero.' },
  sensores:   { nombre: 'Sensores y antenas',     color: '#2a78d6', idea: 'Los ojos y los oídos: qué hay alrededor, encima y debajo.' },
  mando:      { nombre: 'Mando y red de datos',   color: '#c23b8f', idea: 'Donde los datos se juntan, viajan y se convierten en decisiones.' },
  energia:    { nombre: 'Energía',                color: '#e0a100', idea: 'Una pequeña central eléctrica. Sin ella no funciona nada más.' },
  propulsion: { nombre: 'Propulsión',             color: '#d8622a', idea: 'De quemar gasóleo a mover 5.800 toneladas.' },
  seguridad:  { nombre: 'Agua, aire y seguridad', color: '#d23a3a', idea: 'Lo que apaga fuegos, saca agua, enfría equipos y da de beber.' },
  defensa:    { nombre: 'Defensa',                color: '#6d7350', idea: 'Los sistemas de armas, explicados a nivel de museo.' },
  vida:       { nombre: 'Vida a bordo',           color: '#2f9566', idea: 'Unas 150 personas viven aquí durante meses.' },
};

export const ORDEN_SISTEMAS = Object.keys(SISTEMAS);
