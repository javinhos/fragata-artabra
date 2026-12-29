// Cada escenario se puede ganar con su solución y no se gana sin hacer nada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulacion } from '../web/sim/motor.js';
import { ESCENARIOS, ESCENARIO } from '../web/datos/escenarios.js';
import { decidir } from '../web/sim/piloto.js';

function jugar(esc, resolver, minutos = 60) {
  const s = new Simulacion(); s.cargarEscenario(esc);
  const plan = resolver ? [...esc.solucion] : [], rechazos = [];
  while (s.estado.tiempo < minutos * 60 && s.resultado() === 'en curso') {
    while (plan.length && plan[0].t <= s.estado.tiempo) { const o = plan.shift(), r = s.orden(o.orden, typeof o.datos === 'function' ? o.datos(s.estado) : o.datos); if (!r.ok) rechazos.push(`${o.t}s ${o.orden}: ${r.motivo}`); }
    s.paso(1);
  }
  return { resultado: s.resultado(), rechazos, tiempo: s.estado.tiempo };
}

for (const esc of ESCENARIOS.filter(e => e.solucion)) {
  test(`${esc.nombre}: la solución de referencia lo resuelve`, () => {
    const r = jugar(esc, true); assert.deepEqual(r.rechazos, []); assert.equal(r.resultado, 'logrado');
  });
  test(`${esc.nombre}: sin hacer nada no se resuelve`, () => {
    assert.notEqual(jugar(esc, false).resultado, 'logrado');
  });
}

// El piloto automático juega sin conocer el guion: solo mira el estado, como una persona.
function pilotar(esc, semilla, minutos = 90) {
  const s = new Simulacion(); s.cargarEscenario(esc, { semilla });
  while (s.estado.tiempo < minutos * 60 && s.resultado() === 'en curso') {
    if (s.estado.tiempo % 3 === 0) { const o = decidir(s); if (o) { const r = s.orden(...o); assert.ok(r.ok, `el piloto pide algo imposible: ${o[0]} ${JSON.stringify(o[1])}: ${r.motivo}`); } }
    s.paso(1);
  }
  return s;
}
test('el piloto automático resuelve todos los escenarios escritos', () => {
  for (const e of ESCENARIOS.filter(x => x.solucion)) assert.equal(pilotar(e).resultado(), 'logrado', e.id);
});
test('60 guardias sorpresa distintas: todas tienen arreglo', () => {
  const mal = [];
  for (let i = 1; i <= 60; i++) { const s = pilotar(ESCENARIO.sorpresa, i); if (s.resultado() !== 'logrado') mal.push(`semilla ${i}: ${s.resultado()} ${JSON.stringify(s.estado.danos)}`); }
  assert.deepEqual(mal, []);
});
test('una guardia sorpresa se repite igual con la misma semilla y cambia con otra', () => {
  const g = n => { const s = new Simulacion(); s.cargarEscenario(ESCENARIO.sorpresa, { semilla: n }); return JSON.stringify(s.estado.guion); };
  assert.equal(g(5), g(5)); assert.notEqual(g(5), g(6));
});
