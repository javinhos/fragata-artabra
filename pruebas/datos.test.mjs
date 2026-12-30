// Comprueba que los datos del buque son coherentes entre sí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PIEZAS, PIEZA, fuentesDe, dependientesDe } from '../web/datos/piezas.js';
import { SISTEMAS } from '../web/datos/sistemas.js';
import { LOCALES, LOCAL, COMPARTIMENTOS, MAMPAROS, vecinosDe } from '../web/datos/locales.js';
import { NODO } from '../web/sim/red.js';

test('los identificadores de las piezas no se repiten y sirven como enlace', () => {
  assert.equal(new Set(PIEZAS.map(p => p.id)).size, PIEZAS.length);
  for (const p of PIEZAS) assert.match(p.id, /^[a-z0-9-]+$/);
});

test('cada pieza está explicada del todo', () => {
  for (const p of PIEZAS) {
    for (const k of ['nombre', 'resumen', 'que', 'falla', 'dato']) assert.ok(p[k]?.length > 3, `${p.id}: falta «${k}»`);
    assert.ok(p.resumen.length <= 110, `${p.id}: el resumen tiene ${p.resumen.length} letras y no cabe en la etiqueta`);
    assert.ok(SISTEMAS[p.sistema], `${p.id}: sistema desconocido`);
  }
});

test('las dependencias apuntan a piezas, locales y conmutadores que existen', () => {
  for (const p of PIEZAS) {
    if (p.local) assert.ok(LOCAL[p.local], `${p.id}: local ${p.local}`);
    const n = p.necesita ?? {};
    for (const x of [...(n.todas ?? []), ...(n.alguna ?? [])]) assert.ok(PIEZA[x], `${p.id} depende de ${x}, que no existe`);
    if (n.red) assert.ok(NODO[n.nodo], `${p.id}: conmutador ${n.nodo}`);
    if (n.kw) assert.ok(['proa', 'popa'].includes(n.cuadro), `${p.id}: gasta luz pero no tiene cuadro`);
  }
});

test('ninguna pieza depende de sí misma, ni dando un rodeo por «todas»', () => {
  const visita = (id, camino) => {
    assert.ok(!camino.includes(id), 'círculo: ' + [...camino, id].join(' → '));
    for (const x of PIEZA[id].necesita?.todas ?? []) visita(x, [...camino, id]);
  };
  for (const p of PIEZAS) visita(p.id, []);
});

test('«depende de» y «de ella dependen» cuentan lo mismo visto desde los dos lados', () => {
  for (const p of PIEZAS) for (const f of fuentesDe(p.id)) {
    if (f.startsWith('cuadro-') && f !== 'cuadro-' + p.necesita?.cuadro) continue; // el cuadro de reserva no se lista
    if (p.id.startsWith('motor-') && f.startsWith('cuadro-')) continue;
    assert.ok(dependientesDe(f).includes(p.id), `${p.id} depende de ${f}, pero ${f} no lo sabe`);
  }
});

test('los compartimentos cubren el casco sin huecos y coinciden con los mamparos', () => {
  const orden = [...COMPARTIMENTOS].sort((a, b) => a.x0 - b.x0);
  for (let i = 1; i < orden.length; i++) assert.equal(orden[i].x0, orden[i - 1].x1);
  assert.deepEqual(orden.slice(1).map(c => c.x0), MAMPAROS);
});

test('ser vecinos es recíproco, y las dos salas de servidores no lo son', () => {
  for (const l of LOCALES) for (const v of vecinosDe(l.id)) assert.ok(vecinosDe(v).includes(l.id), `${l.id} y ${v}`);
  assert.ok(!vecinosDe('cpd-proa').includes('cpd-popa'));
  assert.ok(vecinosDe('maq-proa').includes('cpd-proa'));
});

test('cada pieza sale en alguna de las fotos para navegadores sin 3D, y los mapas cuadran con el índice', async () => {
  const { readFileSync } = await import('node:fs'), { abrirMapa } = await import('../web/escena/mapa-fotos.js'), leer = f => readFileSync(new URL('../web/fotos/' + f, import.meta.url), 'utf8');
  const { lado, vistas, piezas } = JSON.parse(leer('indice.json')); assert.deepEqual(Object.keys(piezas).sort(), PIEZAS.map(p => p.id).sort(), 'Ejecuta «npm run fotos»');
  for (const [id, p] of Object.entries(piezas)) assert.ok(vistas[p.mejor].n[id] > 0, id);
  for (const [v, x] of Object.entries(vistas)) { const n = {}; for (const q of abrirMapa(leer(v + '.txt'), lado)) if (q) n[x.ids[q - 1]] = (n[x.ids[q - 1]] ?? 0) + 1; assert.deepEqual(n, x.n, v); }
});
test('cada archivo del proyecto está explicado en el mapa del código, y al revés', async () => {
  const { MODULOS } = await import('../web/datos/modulos.js');
  const { CODIGO } = await import('../web/datos/codigo.js');
  assert.deepEqual(MODULOS.map(m => m.archivo).sort(), Object.keys(CODIGO).sort(), 'Ejecuta «npm run mapa» y añade o quita la explicación en web/datos/modulos.js');
  assert.equal(new Set(MODULOS.map(m => m.id)).size, MODULOS.length);
});
test('el recorrido y los escenarios solo nombran piezas y locales que existen', async () => {
  const { RECORRIDO } = await import('../web/datos/recorrido.js');
  const { ESCENARIOS } = await import('../web/datos/escenarios.js');
  for (const p of RECORRIDO) assert.ok(PIEZA[p.pieza], p.pieza);
  const azar = () => 0.42;
  for (const e of ESCENARIOS) for (const s of [...(typeof e.guion === 'function' ? e.guion(azar) : e.guion), ...(e.preparar ?? [])]) { if (s.local) assert.ok(LOCAL[s.local]); if (s.id) assert.ok(PIEZA[s.id]); }
});
