// Cada escenario se puede ganar con su solución y no se gana sin hacer nada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulacion } from '../web/sim/motor.js';
import { ESCENARIOS } from '../web/datos/escenarios.js';

function jugar(esc, resolver, minutos = 60) {
  const s = new Simulacion(); s.cargarEscenario(esc);
  const plan = resolver ? [...esc.solucion] : [], rechazos = [];
  while (s.estado.tiempo < minutos * 60 && s.resultado() === 'en curso') {
    while (plan.length && plan[0].t <= s.estado.tiempo) { const o = plan.shift(), r = s.orden(o.orden, o.datos); if (!r.ok) rechazos.push(`${o.t}s ${o.orden}: ${r.motivo}`); }
    s.paso(1);
  }
  return { resultado: s.resultado(), rechazos, tiempo: s.estado.tiempo };
}

for (const esc of ESCENARIOS.filter(e => e.objetivo)) {
  test(`${esc.nombre}: la solución de referencia lo resuelve`, () => {
    const r = jugar(esc, true); assert.deepEqual(r.rechazos, []); assert.equal(r.resultado, 'logrado');
  });
  test(`${esc.nombre}: sin hacer nada no se resuelve`, () => {
    assert.notEqual(jugar(esc, false).resultado, 'logrado');
  });
}
