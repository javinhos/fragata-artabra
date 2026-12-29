// Recorrido completo en un navegador de verdad: npm run test:web
// Necesita Playwright (ver README). Levanta su propio servidor.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { try { pw = req(process.env.PLAYWRIGHT ?? 'playwright'); } catch { console.log('Falta Playwright. Ejecuta: npm install --no-save playwright && npx playwright install chromium'); process.exit(1); } }

const servidor = spawn(process.execPath, ['servidor.mjs'], { env: { ...process.env, PORT: '4199' }, stdio: 'ignore' });
const opciones = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.CANAL ? { channel: process.env.CANAL } : {}) };
const nav = await pw.chromium.launch(opciones);
const errores = []; let n = 0;
const paso = async (nombre, fn) => { const t = Date.now(); await fn(); n++; console.log(`ok  ${nombre} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };

try {
  await new Promise(r => setTimeout(r, 600));
  const abrir = async (o = {}) => { const c = await nav.newContext({ viewport: { width: 1200, height: 760 }, reducedMotion: 'reduce', ...o }), p = await c.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('console', m => m.type() === 'error' && errores.push(m.text())); await p.goto('http://localhost:4199/'); await p.waitForFunction(() => window.lista, null, { timeout: 60000 }); return p; };
  const p = await abrir();

  await paso('todas las piezas tienen forma 3D y ficha', async () => {
    const r = await p.evaluate(async () => { const { PIEZAS } = await import('./datos/piezas.js'); const mal = []; for (const x of PIEZAS) { app.elegir(x.id); if (!app.mundo.piezas.has(x.id)) mal.push(x.id + ': sin 3D'); if (document.querySelector('#panel h2').textContent !== x.nombre) mal.push(x.id + ': ficha'); const c = app.exp.caja(x.id); if (!Number.isFinite(c.min.x)) mal.push(x.id + ': caja vacía'); } app.elegir(null); return mal; });
    assert.deepEqual(r, []);
  });
  await paso('señalar con el ratón enseña la etiqueta, y hacer clic abre la ficha', async () => {
    await p.evaluate(() => app.vista('exterior')); await p.waitForTimeout(600);
    const [x, y] = await p.evaluate(() => { const r = document.getElementById('escena').getBoundingClientRect(), q = app.exp.enPantalla('mastil'); return [r.left + q[0], r.top + q[1] + 50]; });
    await p.mouse.move(x - 4, y); await p.mouse.move(x, y); await p.waitForSelector('#etiqueta:not([hidden])', { timeout: 15000 });
    await p.mouse.click(x, y); await p.waitForFunction(() => app.elegida, null, { timeout: 15000 });
  });
  await paso('el buscador no distingue tildes', async () => { await p.fill('#buscar', 'sonar'); assert.ok(await p.locator('#riel li button').count() >= 2); await p.fill('#buscar', ''); });
  await paso('el recorrido llega al final', async () => { await p.evaluate(() => app.recorrido(0)); for (let i = 0; i < 14; i++) await p.click('#panel >> text=Siguiente'); await p.waitForSelector('text=Probar el simulador'); });
  await paso('el examen llega hasta la nota', async () => {
    const r = await p.evaluate(async () => { const espera = () => new Promise(r => setTimeout(r)); app.elegir(null); app.examen.empezar(); for (let i = 0; i < 10; i++) { const b = document.querySelector('.opcion') ?? [...document.querySelectorAll('#panel button')].find(x => /No lo encuentro/.test(x.textContent)); b.click(); await espera(); [...document.querySelectorAll('#correccion button')].at(-1).click(); await espera(); } return document.querySelector('#panel h2').textContent; });
    assert.match(r, /^\d+ de 10$/);
  });
  await p.evaluate(() => app.recorrido(14));
  await paso('un escenario se gana desde la interfaz', async () => {
    await p.click('text=Probar el simulador'); await p.click('#esc-apagon'); await p.click('text=Pausa'); const correr = s => p.evaluate(s => { for (let i = 0; i < s; i++) app.simulador.sim.paso(1); app.simulador.refrescar(); }, s);
    await correr(12); await p.waitForSelector('text=Apagón general'); await p.click('text=Arrancar el 2'); await correr(1); await p.click('#m-generador-3'); await correr(45); await p.click('text=Seguir'); await p.waitForSelector('text=Buque a salvo', { timeout: 30000 });
  });
  await paso('la consola de red responde', async () => { await p.click('#esc-fibra'); await p.click('#abrir-consola'); await p.fill('#consola-orden', 'sh int'); await p.keyboard.press('Enter'); await p.waitForSelector('text=Central de proa y CIC'); await p.keyboard.press('Escape'); });
  await paso('averiar una pieza enseña lo que arrastra', async () => { await p.evaluate(() => app.averiarEnSimulador('cuadro-popa')); await p.evaluate(() => { for (let i = 0; i < 5; i++) app.simulador.sim.paso(1); app.simulador.refrescar(); }); await p.waitForSelector('text=han dejado de funcionar'); });
  await paso('la primera pieza que se toca en Simular no se pierde, y el final se ve aunque haya una ficha abierta', async () => {
    const q = await abrir(); await q.evaluate(() => { app.modo('simular'); app.elegir('radar-aire', { desde3d: true }); }); assert.equal(await q.evaluate(() => app.elegida), 'radar-aire'); assert.equal(await q.locator('#panel h2').textContent(), 'Radar de vigilancia');
    await q.evaluate(() => { app.simulador.cargar('calor'); app.elegir('cic'); for (let i = 0; i < 470; i++) app.simulador.sim.paso(1); }); await q.click('text=×20'); await q.waitForSelector('text=Esta vez no', { timeout: 40000 });
  });
  await paso('ir y volver del mapa del código no acumula objetos', async () => {
    const q = await abrir(); const cuenta = () => q.evaluate(() => { let n = 0; app.mundo.escena.traverse(() => n++); return n; }); const vuelta = () => q.evaluate(() => { for (const id of ['cic', 'turbina', 'mastil']) app.elegir(id); app.modo('codigo'); app.elegir('mod-motor'); app.modo('explorar'); });
    await vuelta(); const a = await cuenta(); for (let i = 0; i < 4; i++) await vuelta(); assert.equal(await cuenta(), a);
  });
  await paso('el mapa del código abre y vuelve al buque', async () => { await p.click('#modos >> text=Código'); await p.evaluate(() => app.elegir('mod-motor')); await p.waitForSelector('text=web/sim/motor.js'); await p.click('#modos >> text=Explorar'); assert.ok(await p.evaluate(() => app.mundo.buque.visible)); });
  await paso('en un móvil de 360 px nada se sale por los lados', async () => { const m = await abrir({ viewport: { width: 360, height: 700 }, isMobile: true, hasTouch: true }); for (const f of ['null', "'cic'"]) { await m.evaluate(`app.elegir(${f})`); assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); } await m.evaluate(() => app.simulador && app.modo('simular')); assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); });
  assert.deepEqual(errores, [], 'errores en la consola del navegador'); console.log(`\n${n} comprobaciones, sin errores en el navegador`);
} finally { await nav.close(); servidor.kill(); }
