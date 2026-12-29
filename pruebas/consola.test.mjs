// La consola de red responde lo mismo que calcula el motor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulacion } from '../web/sim/motor.js';
import { ejecutar } from '../web/sim/consola.js';

const nueva = () => new Simulacion();
const di = (s, l) => ejecutar(s, l).join('\n');

test('ping y traceroute siguen el camino corto y dan la vuelta si se corta', () => {
  const s = nueva();
  assert.match(di(s, 'ping sw-puente'), /100 %/); assert.match(di(s, 'ping 10.40.0.3'), /Puente/);
  const antes = ejecutar(s, 'traceroute sw-maq-proa').length;
  s.suceso({ tipo: 'fibra', enlaces: ['f8'] }); s.avanzar(2);
  assert.match(di(s, 'ping sw-maq-proa'), /100 %/); assert.ok(ejecutar(s, 'traceroute sw-maq-proa').length > antes);
});
test('con dos cortes, el puente no responde', () => {
  const s = nueva(); s.suceso({ tipo: 'fibra', enlaces: ['f2', 'f4'] }); s.avanzar(2);
  assert.match(di(s, 'ping sw-puente'), /0 % recibidos/); assert.match(di(s, 'traceroute sw-puente'), /\* \* \*/);
  assert.match(di(s, 'show topology'), /partida en 2/); assert.match(di(s, 'sh int'), /f2 .*fibra cortada/);
});
test('shutdown y no shutdown cierran y abren un tramo', () => {
  const s = nueva(); di(s, 'interface f2 shutdown'); di(s, 'interface f4 shut'); s.avanzar(2);
  assert.equal(s.estado.red.llega['sw-puente'], false); assert.match(di(s, 'show interfaces'), /administratively down/);
  di(s, 'int f2 no shutdown'); s.avanzar(2); assert.equal(s.estado.red.llega['sw-puente'], true);
});
test('vlan y firewall cambian el simulador', () => {
  const s = nueva(); di(s, 'vlan administración isolate'); assert.ok(s.estado.red.segmentos.administracion.aislado);
  di(s, 'vlan admin connect'); assert.ok(!s.estado.red.segmentos.administracion.aislado);
  di(s, 'firewall off'); assert.equal(s.estado.red.segmentada, false); assert.match(di(s, 'show vlan'), /DESACTIVADO/);
});
test('nada de lo que se escriba rompe la consola', () => {
  const s = nueva();
  for (const l of ['', '   ', '?', 'help', 'show', 'show nada', 'ping', 'ping marte', 'interface', 'interface f99 shutdown', 'interface f1', 'vlan', 'vlan x y', 'firewall', '__proto__', 'constructor', 'show __proto__', 'ping constructor', 'á é í', 'x'.repeat(5000)]) assert.ok(Array.isArray(ejecutar(s, l)), l);
});
test('el dibujo del anillo no se descuadra', () => {
  const s = nueva(), t = ejecutar(s, 'show topology').slice(0, 9).filter((_, i) => i % 2 === 0); assert.equal(new Set(t.map(x => x.length)).size, 1, t.join('\n'));
});

test('en «Sigue el rastro» el registro señala al culpable, y se puede filtrar con | include', async () => {
  const { ESCENARIO } = await import('../web/datos/escenarios.js');
  for (let semilla = 1; semilla <= 50; semilla++) {
    const s = nueva(); s.cargarEscenario(ESCENARIO.rastro, { semilla }); s.avanzar(10); const r = s.estado.red.rastro;
    const negadas = ejecutar(s, 'show access-log | include deny'), de = {};
    for (const l of negadas) { const ip = l.split(/\s+/)[1]; (de[ip] ??= new Set()).add(l.split(/\s+/)[3]); }
    assert.equal(Object.keys(de).sort((a, b) => de[b].size - de[a].size)[0], r.culpable); assert.equal(Object.keys(de).length, 2);
    assert.match(di(s, 'quarantine ' + r.despistado), /estaba limpio/); assert.equal(s.resultado(), 'en curso');
    assert.match(di(s, 'quarantine ' + r.culpable), /encontrado/); s.avanzar(2); assert.equal(s.resultado(), 'logrado');
  }
});
test('tres equipos inocentes desconectados son una partida perdida', async () => {
  const { ESCENARIO } = await import('../web/datos/escenarios.js');
  const s = nueva(); s.cargarEscenario(ESCENARIO.rastro, { semilla: 4 }); s.avanzar(10);
  for (const ip of s.estado.red.rastro.ips.slice(1, 4)) di(s, 'quarantine ' + ip); assert.equal(s.resultado(), 'fallado');
  assert.match(di(s, 'quarantine 1.2.3.4'), /No hay ningún equipo/);
});
