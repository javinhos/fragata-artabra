#!/usr/bin/env node
// Ejecuta un escenario en la terminal, sin navegador.
//   npm run simular                       lista de escenarios
//   npm run simular -- fuego              deja que pase, sin hacer nada
//   npm run simular -- fuego --resolver   aplica la solución de referencia
//   npm run simular -- fuego --minutos 20 --json
import { Simulacion } from '../web/sim/motor.js';
import { ESCENARIOS, ESCENARIO } from '../web/datos/escenarios.js';

const arg = process.argv.slice(2);
const id = arg.find(a => !a.startsWith('--') && !/^\d+$/.test(a));
const valor = n => { const i = arg.indexOf('--' + n); return i < 0 ? null : arg[i + 1]; };
if (!id || !ESCENARIO[id]) {
  console.log((id ? `No existe el escenario «${id}».\n\n` : '') + 'Escenarios:\n');
  for (const e of ESCENARIOS) console.log(`  ${e.id.padEnd(11)} ${e.resumen}`);
  console.log('\nEjemplo: npm run simular -- fuego --resolver');
  process.exit(id ? 1 : 0);
}

const json = arg.includes('--json');
const hora = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const color = { mal: 31, aviso: 33, bien: 32, info: 36 };
const pinta = (c, t) => process.stdout.isTTY ? `\x1b[${c}m${t}\x1b[0m` : t;
const sim = new Simulacion({ alAvisar: s => { if (!json) console.log(`${hora(s.t)}  ${pinta(color[s.tono], s.texto)}`); } });
const esc = ESCENARIO[id];
sim.cargarEscenario(esc);
if (!json) console.log(`\n${esc.nombre}. ${esc.resumen}\nMeta: ${esc.meta}\n`);

const plan = arg.includes('--resolver') ? [...(esc.solucion ?? [])] : [];
const limite = Number(valor('minutos') ?? 30) * 60;
while (sim.estado.tiempo < limite && sim.resultado() === 'en curso') {
  while (plan.length && plan[0].t <= sim.estado.tiempo) {
    const o = plan.shift(), r = sim.orden(o.orden, typeof o.datos === 'function' ? o.datos(sim.estado) : o.datos);
    if (!r.ok && !json) console.log(`${hora(sim.estado.tiempo)}  ${pinta(33, 'No se puede: ' + r.motivo)}`);
  }
  sim.paso(1);
}
const e = sim.estado;
if (json) console.log(JSON.stringify({ escenario: id, resultado: sim.resultado(), tiempo: e.tiempo, peor: e.peor, sucesos: e.sucesos }, null, 2));
else console.log(`\nResultado: ${sim.resultado()} a los ${hora(e.tiempo)}.
Velocidad ${e.propulsion.velocidad.toFixed(1)} nudos · Agua a bordo ${e.flotacion.aguaTotal.toFixed(0)} t · Escora máxima ${e.peor.escora.toFixed(1)}° · Temperatura máxima ${e.peor.temp.toFixed(0)} °C · Peor estado general ${(e.peor.capacidad * 100).toFixed(0)} %\n`);
