// Pruebas del motor: física básica, averías en cadena y órdenes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Simulacion } from '../web/sim/motor.js';
import { potenciaPara, velocidadCon, VELOCIDAD_ELECTRICA, VELOCIDAD_MAXIMA } from '../web/sim/propulsion.js';
import { caudal } from '../web/sim/flotabilidad.js';
import { P } from '../web/sim/parametros.js';

const cerca = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m ?? ''} esperaba ${b} ± ${tol} y salió ${a}`);
const nueva = () => new Simulacion({ semilla: 3 });
const averia = (s, ...ids) => ids.forEach(id => s.suceso({ tipo: 'averia', id }));

// ── Física ──
test('ir el doble de rápido pide ocho veces más potencia', () => {
  cerca(potenciaPara(20) / potenciaPara(10), 8, 1e-9);
  cerca(velocidadCon(potenciaPara(17)), 17, 1e-9);
});
test('velocidades máximas: unos 16 nudos en eléctrico y más de 28 con turbina', () => {
  cerca(VELOCIDAD_ELECTRICA, 16.4, 0.2); assert.ok(VELOCIDAD_MAXIMA > 28 && VELOCIDAD_MAXIMA < 30);
});
test('un agujero de 0,05 m² a 3 m mete unas 830 m³/h (fórmula de Torricelli)', () => {
  cerca(caudal(0.05, -3, 0, -4.2) * 3600, 829, 5);
});
test('el agua deja de entrar cuando el nivel se iguala, y sale si dentro hay más', () => {
  assert.equal(caudal(0.05, -3, 0, 0), 0);
  assert.ok(caudal(0.05, -3, 0, 1) < 0);
});

// ── En marcha normal ──
test('en navegación normal todo funciona y la carga eléctrica es razonable', () => {
  const s = nueva(); s.avanzar(600);
  const e = s.estado;
  const mal = Object.entries(e.servicios).filter(([, v]) => v !== 'bien');
  assert.deepEqual(mal, []);
  cerca(e.propulsion.velocidad, 15, 0.1);
  assert.ok(e.electrica.demanda / e.electrica.capacidad > 0.6 && e.electrica.demanda / e.electrica.capacidad < 0.9);
  assert.equal(e.sucesos.length, 0, 'no debería avisar de nada');
});
test('la autonomía a 15 nudos y a 28 cuadra con lo que cuenta la ficha del combustible', () => {
  const s = nueva(); s.avanzar(300); cerca(s.estado.propulsion.autonomia, 5700, 200);
  s.orden('velocidad', { nudos: 28 }); s.avanzar(900);
  assert.ok(s.estado.propulsion.autonomia < 5700 / 2);
});
test('misma semilla y mismas órdenes, mismo resultado', () => {
  const corre = () => { const s = nueva(); s.suceso({ tipo: 'fuego', local: 'cocina' }); s.suceso({ tipo: 'brecha', comp: 'C', area: 0.03, y: -2, lado: 1 }); s.avanzar(900); return JSON.stringify(s.estado); };
  assert.equal(corre(), corre());
});

// ── Electricidad ──
test('sin generadores se apaga todo menos lo que tiene batería', () => {
  const s = nueva(); s.orden('automatico', { valor: false });
  averia(s, 'generador-1', 'generador-3', 'generador-4'); s.avanzar(3);
  const v = s.estado.servicios;
  assert.equal(v['radar-aire'], 'caido'); assert.equal(v.cocina, 'caido');
  assert.equal(v['servidores-proa'], 'tocado'); assert.equal(v.radios, 'tocado'); assert.equal(v.puente, 'tocado');
  assert.ok(s.estado.electrica.saiEnUso);
});
test('las baterías duran unos 30 minutos y luego cae el CIC', () => {
  const s = nueva(); s.orden('automatico', { valor: false });
  averia(s, 'generador-1', 'generador-2', 'generador-3', 'generador-4');
  s.avanzar(25 * 60); assert.ok(s.estado.electrica.saiKwh > 0);
  s.avanzar(12 * 60); assert.equal(s.estado.electrica.saiKwh, 0); assert.equal(s.estado.servicios.cic, 'caido');
});
test('con el automático puesto, un apagón se resuelve solo en menos de un minuto', () => {
  const s = nueva(); averia(s, 'generador-1', 'generador-3', 'generador-4'); s.avanzar(60);
  assert.ok(s.estado.electrica.vivo.proa && s.estado.electrica.vivo.popa);
});
test('si falta potencia se corta antes la cocina que el timón', () => {
  const s = nueva(); s.orden('automatico', { valor: false }); s.orden('velocidad', { nudos: 0 });
  averia(s, 'generador-3', 'generador-4'); s.avanzar(5);
  const c = s.estado.electrica.cortadas;
  assert.ok(Object.keys(c).length > 0, 'debería cortar algo');
  assert.ok(!c.servotimon && !c['bombas-incendio'] && !c['radar-aire']);
  assert.ok(s.estado.electrica.demanda <= s.estado.electrica.capacidad);
});
test('lo cortado vuelve cuando entra otro generador', () => {
  const s = nueva(); s.orden('automatico', { valor: false }); s.orden('velocidad', { nudos: 0 });
  averia(s, 'generador-3', 'generador-4'); s.avanzar(5);
  s.orden('arrancar-generador', { id: 'generador-2' }); s.avanzar(120);
  assert.equal(Object.keys(s.estado.electrica.cortadas).length, 0);
});
test('al perder un cuadro, lo vital se pasa al otro y lo demás se apaga', () => {
  const s = nueva(); averia(s, 'cuadro-popa'); s.avanzar(40);
  assert.equal(s.estado.electrica.alimentadas.servotimon, 'proa');
  assert.equal(s.estado.servicios.servotimon, 'tocado');
  assert.equal(s.estado.servicios.alojamientos, 'caido');
});
test('sin chimenea o sin combustible no funciona ningún generador, y al arreglarlo vuelve la luz', () => {
  for (const id of ['chimenea', 'combustible']) {
    const s = nueva(); averia(s, id); s.avanzar(5);
    assert.equal(s.estado.electrica.capacidad, 0, id); assert.equal(s.orden('arrancar-generador', { id: 'generador-2' }).ok, false);
    s.orden('arreglar', { id }); s.avanzar(300);
    assert.deepEqual(Object.entries(s.estado.servicios).filter(([, v]) => v !== 'bien'), [], id);
  }
});
test('la planta nunca reparte más de lo que genera, pase lo que pase', () => {
  const s = nueva(); const ids = ['generador-1', 'cuadro-popa', 'generador-4', 'turbina', 'generador-2'];
  s.orden('velocidad', { nudos: 28 });
  for (const id of ids) { averia(s, id); for (let i = 0; i < 90; i++) { s.paso(1); for (const x of s.estado.electrica.islas) if (x.capacidad) assert.ok(x.demanda <= x.capacidad + 1e-6, `${x.demanda} > ${x.capacidad}`); } }
});

// ── Red ──
test('un corte en el anillo no aísla a nadie; dos sí', () => {
  const s = nueva();
  s.suceso({ tipo: 'fibra', enlaces: ['f2'] }); s.avanzar(3); assert.equal(s.estado.red.cobertura, 1);
  s.suceso({ tipo: 'fibra', enlaces: ['f4'] }); s.avanzar(3);
  assert.equal(s.estado.red.llega['sw-puente'], false); assert.equal(s.estado.red.llega['sw-mastil'], false);
  assert.equal(s.estado.red.llega['sw-cic'], true); assert.equal(s.estado.servicios['radar-aire'], 'caido');
});
test('perder una sala de servidores no tumba el CIC; perder las dos, sí', () => {
  const s = nueva(); averia(s, 'servidores-proa'); s.avanzar(3); assert.equal(s.estado.servicios.cic, 'tocado');
  averia(s, 'servidores-popa'); s.avanzar(3); assert.equal(s.estado.servicios.cic, 'caido');
});
test('con segmentación, la infección no sale de administración; sin ella, sí', () => {
  const con = nueva(); con.suceso({ tipo: 'intrusion', segmento: 'administracion' }); con.avanzar(1200);
  assert.equal(con.estado.red.segmentos.plataforma.infectados, 0);
  const sin = nueva(); sin.orden('segmentacion', { valor: false }); sin.suceso({ tipo: 'intrusion', segmento: 'administracion' }); sin.avanzar(1200);
  assert.ok(sin.estado.red.segmentos.plataforma.infectados > 10);
});

// ── Frío ──
test('sin agua fría los servidores se apagan entre 6 y 10 minutos después', () => {
  const s = nueva(); averia(s, 'enfriadoras');
  s.avanzar(360); assert.equal(s.estado.frio.salas['cpd-proa'].apagada, false);
  s.avanzar(240); assert.equal(s.estado.frio.salas['cpd-proa'].apagada, true); assert.equal(s.estado.servicios.cic, 'caido');
});

// ── Agua ──
test('una vía de agua hunde un poco el buque, lo escora y le quita estabilidad', () => {
  const s = nueva(); s.suceso({ tipo: 'brecha', comp: 'G', area: 0.05, y: -3, lado: 1 }); s.avanzar(1200);
  const f = s.estado.flotacion;
  assert.ok(f.aguaTotal > 50 && f.inmersion > 0.02 && f.escora > 0.5 && f.gm < 1.4);
});
test('si entra agua a proa, el buque cabecea hacia proa', () => {
  const s = nueva(); s.suceso({ tipo: 'brecha', comp: 'B', area: 0.2, y: -2, lado: 1 }); s.avanzar(1800);
  assert.ok(s.estado.flotacion.asiento > 0);
});
test('con las puertas abiertas el agua pasa a los vecinos; cerradas, no', () => {
  const agua = puertas => { const s = nueva(); s.orden('puertas', { valor: puertas }); s.suceso({ tipo: 'brecha', comp: 'F', area: 0.5, y: -3, lado: 1 }); s.avanzar(3600); return s.estado.flotacion.comps.E.agua; };
  assert.equal(agua('cerradas'), 0); assert.ok(agua('abiertas') > 20);
});
test('aguanta tres compartimentos abiertos al mar, pero no seis', () => {
  const abre = comps => { const s = nueva(); for (const c of comps) s.suceso({ tipo: 'brecha', comp: c, area: 2, y: -3, lado: 1 }); s.avanzar(7200); return s.estado.flotacion.perdido; };
  assert.equal(abre(['E', 'F', 'G']), null);
  assert.ok(abre(['C', 'D', 'E', 'F', 'G', 'H']));
});
test('el agua embarcada nunca es negativa ni supera lo que cabe', async () => {
  const { COMP } = await import('../web/sim/flotabilidad.js');
  const s = nueva(); s.orden('puertas', { valor: 'abiertas' }); s.suceso({ tipo: 'brecha', comp: 'A', area: 5, y: -2, lado: 1 });
  for (let i = 0; i < 4000; i++) { s.paso(1); for (const c of COMP) { const a = s.estado.flotacion.comps[c.id].agua; assert.ok(a >= 0 && a <= c.volumen + 1e-6); } }
});

// ── Fuego ──
test('un fuego sin atender crece, estropea equipos y salta al local de al lado', () => {
  const s = nueva(); s.suceso({ tipo: 'fuego', local: 'maq-proa', q: 150 }); s.avanzar(1800);
  assert.ok(s.estado.danos['generador-1']); assert.ok(s.estado.peor.locales > 1);
});
test('la niebla apaga un fuego cogido a tiempo', () => {
  const s = nueva(); s.suceso({ tipo: 'fuego', local: 'maq-proa', q: 150 }); s.avanzar(30);
  assert.ok(s.orden('niebla', { local: 'maq-proa', valor: true }).ok); s.avanzar(300);
  assert.equal(s.estado.fuego['maq-proa'].arde, false); assert.equal(s.estado.danos['generador-1'], undefined);
});
test('un fuego acaba apagándose cuando no queda nada que quemar', () => {
  const s = nueva(); s.suceso({ tipo: 'fuego', local: 'pique' }); s.avanzar(4 * 3600);
  assert.equal(s.estado.fuego.pique.arde, false);
});
test('el CO₂ no se dispara con gente dentro ni fuera de máquinas, y avisa 30 segundos antes', () => {
  const s = nueva(); s.suceso({ tipo: 'fuego', local: 'maq-popa', q: 400 });
  assert.equal(s.orden('co2', { local: 'cocina' }).ok, false);
  s.orden('enviar', { tipo: 'fuego', local: 'maq-popa' }); s.avanzar(61);
  assert.equal(s.orden('co2', { local: 'maq-popa' }).ok, false);
  s.orden('retirar', { equipo: 1 }); assert.ok(s.orden('co2', { local: 'maq-popa' }).ok);
  s.avanzar(29); assert.ok(s.estado.fuego['maq-popa'].co2 > 0);
  s.avanzar(200); assert.equal(s.estado.fuego['maq-popa'].arde, false);
});
test('el agua de las mangueras se queda a bordo', () => {
  const s = nueva(); averia(s, 'bombas-achique'); s.suceso({ tipo: 'fuego', local: 'aloj-proa', q: 1500 });
  s.orden('enviar', { tipo: 'fuego', local: 'aloj-proa' }); s.avanzar(150);
  assert.ok(s.estado.flotacion.comps.D.agua > 0.3 || !s.estado.fuego['aloj-proa'].arde);
});

// ── Órdenes ──
test('una orden imposible se rechaza y dice por qué', () => {
  const s = nueva();
  for (const [o, d] of [['enviar', { tipo: 'fuego', local: 'cocina' }], ['enviar', { tipo: 'taponar', local: 'servo' }], ['enviar', { tipo: 'reparar', local: 'servo', objetivo: 'servotimon' }], ['arrancar-generador', { id: 'generador-1' }], ['inventada', {}]]) {
    const r = s.orden(o, d); assert.equal(r.ok, false, o); assert.ok(r.motivo.length > 5);
  }
});
test('solo hay tres equipos', () => {
  const s = nueva(); s.suceso({ tipo: 'fuego', local: 'cocina', q: 2000 });
  for (let i = 0; i < 3; i++) assert.ok(s.orden('enviar', { tipo: 'fuego', local: 'cocina' }).ok);
  assert.equal(s.orden('enviar', { tipo: 'fuego', local: 'cocina' }).ok, false);
});
test('averiar y arreglar una pieza deja el buque como estaba', () => {
  const s = nueva(); s.avanzar(60);
  for (const id of ['enfriadoras', 'cuadro-proa', 'anillo', 'mastil', 'ejes', 'reductora', 'bombas-incendio']) {
    s.orden('averiar', { id }); s.avanzar(30); s.orden('arreglar', { id }); s.avanzar(400);
    const mal = Object.entries(s.estado.servicios).filter(([, v]) => v !== 'bien');
    assert.deepEqual(mal, [], 'tras arreglar ' + id);
  }
});

// ── Fallos ya corregidos, para que no vuelvan ──
test('con un solo generador, la turbina cubre lo que no llega a los motores', () => {
  const s = nueva(); averia(s, 'generador-2', 'generador-3', 'generador-4'); s.avanzar(900);
  cerca(s.estado.propulsion.velocidad, 15, 0.5); assert.equal(s.estado.propulsion.turbina, 'en-marcha');
});
test('el automático también da luz al cuadro que se queda solo', () => {
  const s = nueva(); s.orden('acoplamiento', { valor: false }); s.orden('parar-generador', { id: 'generador-3' }); s.orden('parar-generador', { id: 'generador-4' });
  s.avanzar(60); assert.ok(s.estado.electrica.vivo.popa);
});
test('aislar y limpiar a tiempo deja la red limpia de verdad, sin restos que rebroten', () => {
  const s = nueva(); s.orden('segmentacion', { valor: false }); s.suceso({ tipo: 'intrusion', segmento: 'administracion' }); s.avanzar(139);
  s.orden('segmentacion', { valor: true }); s.orden('aislar', { segmento: 'administracion', valor: true });
  for (let i = 0; i < 3; i++) s.orden('enviar', { tipo: 'limpiar', local: 'cpd-proa', objetivo: 'administracion' });
  s.avanzar(300); s.orden('aislar', { segmento: 'administracion', valor: false }); s.avanzar(1800);
  for (const x of Object.values(s.estado.red.segmentos)) assert.equal(x.infectados, 0);
});
test('no se suelta CO₂ si hay un equipo de camino, ni si el sistema está averiado', () => {
  const s = nueva(); s.suceso({ tipo: 'fuego', local: 'maq-popa', q: 400 }); s.orden('enviar', { tipo: 'fuego', local: 'maq-popa' }); s.avanzar(25);
  assert.equal(s.orden('co2', { local: 'maq-popa' }).ok, false); s.orden('retirar', { equipo: 1 }); averia(s, 'co2'); assert.equal(s.orden('co2', { local: 'maq-popa' }).ok, false);
});
test('un compartimento sin agujero pero con agua se puede achicar con un equipo', () => {
  const s = nueva(); averia(s, 'bombas-achique'); s.estado.flotacion.comps.E.agua = 40; s.avanzar(1);
  assert.ok(s.orden('enviar', { tipo: 'taponar', local: 'maq-proa' }).ok); s.avanzar(2400);
  assert.ok(s.estado.flotacion.comps.E.agua < 2); assert.equal(s.estado.equipos[0].estado, 'libre');
});
test('una orden sin datos válidos se rechaza y no deja números rotos', () => {
  const s = nueva(); assert.equal(s.orden('velocidad', {}).ok, false); assert.equal(s.orden('rumbo', { grados: 'norte' }).ok, false); s.avanzar(5); assert.ok(Number.isFinite(s.estado.propulsion.velocidad));
});
