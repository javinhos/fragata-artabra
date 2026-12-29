# El modelo: qué es de verdad y qué se simplifica

El motor avanza en pasos de un segundo. Los números están en `web/sim/parametros.js`.

## Electricidad (`electrica.js`)

Cuatro generadores de 2.800 kW en dos cuadros unidos por un acoplamiento. Cada pieza gasta lo que dice su ficha.

- Si no llega la potencia, primero se limita la de los motores eléctricos y luego se cortan cargas por prioridad. Es lo que hace un sistema real de gestión de potencia.
- Las baterías (110 kWh) sostienen 219 kW durante unos 30 minutos.
- Se simplifica: no hay tensión, frecuencia ni factor de potencia, y cambiar de cuadro es instantáneo.

## Propulsión (`propulsion.js`)

Potencia = 1,139 · v³ (kW, nudos). Sale de fijar 25.000 kW a 28 nudos. La ley cúbica es una buena aproximación para un casco de desplazamiento a velocidad moderada; cerca de la máxima, un buque real gasta todavía más.

## Inundación y estabilidad (`flotabilidad.js`)

- Entrada de agua: Q = Cd · A · √(2·g·h), con Cd = 0,6.
- Inmersión: peso del agua entre el área de flotación (1.800 m²) y la densidad.
- Asiento: momento longitudinal entre desplazamiento y altura metacéntrica longitudinal (150 m).
- Escora: arco tangente del momento transversal entre desplazamiento y altura metacéntrica.
- Superficie libre: se resta densidad · inercia / desplazamiento, con un factor de 0,35 porque la maquinaria y los tanques frenan el agua.
- Se simplifica: compartimentos rectangulares, equilibrio casi estático, sin olas que empujen.

## Incendio (`incendio.js`)

- Crecimiento Q = α·t², con las curvas habituales: rápida (0,047 kW/s²) en máquinas, media (0,012) en el resto y lenta (0,003) en electrónica.
- Temperatura de la sala: balance entre el calor que recibe (70 % de Q) y el que pierde por las paredes.
- Contagio: cada sala vecina acumula grados por segundo por encima de 250 °C y prende al llegar a un tope.
- Se simplifica: una temperatura por sala, sin capas de humo ni ventilación variable. Los ritmos de extinción están elegidos para que el juego enseñe, no medidos.

## Red (`red.js`)

Un anillo de diez conmutadores con una línea directa entre los dos centrales. Se busca el camino más corto (búsqueda en anchura). La intrusión es un modelo de contagio logístico: no representa ninguna técnica ni programa real.

## Refrigeración (`frio.js`)

Rampa lineal: de 21 a 42 °C en unos 8 minutos sin agua fría. El tiempo es verosímil para una sala pequeña y llena de equipos, pero depende mucho de cada caso.
