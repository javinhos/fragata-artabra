// Fotografía el buque siempre desde los mismos sitios y mide lo que cuesta dibujarlo.
//   node herramientas/vistas.mjs antes                 guarda capturas/antes/
//   node herramientas/vistas.mjs despues antes         guarda capturas/despues/ y lo pone al lado de «antes»
//   node herramientas/vistas.mjs prueba --solo=proa,mastil
// El mar está parado y la cámara fija: si algo cambia entre dos tandas, lo has cambiado tú.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { abrirNavegador, abrirServidor } from './navegador.mjs';

// [posición de la cámara, a dónde mira, casco abierto, de noche]
const VISTAS = {
  general:     [[104, 42, 140], [3, 4, 0]],
  'a-ras':     [[118, 7, 62], [12, 9, 0]],
  proa:        [[98, 9, 30], [58, 4, 0]],
  ancla:       [[74, 7, 20], [63, 5, 4]],
  castillo:    [[60, 16, 20], [45, 7, 0]],
  puente:      [[56, 20, 30], [22, 12, 0]],
  mastil:      [[42, 30, 34], [11, 22, 0]],
  centro:      [[2, 18, 40], [-8, 10, 4]],
  popa:        [[-88, 16, 34], [-45, 8, 0]],
  helicoptero: [[-42, 11, 19], [-55, 8.6, 0]],
  helices:     [[-82, -3, 20], [-62, -3.6, 2]],
  interior:    [[12, 30, 186], [0, 6, 0], true],
  noche:       [[104, 30, 110], [6, 8, 0], false, true],
};

const [nombre = 'prueba', contra] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const solo = process.argv.find(a => a.startsWith('--solo='))?.slice(7).split(',');
const raiz = fileURLToPath(new URL('../capturas', import.meta.url)), carpeta = join(raiz, nombre);
mkdirSync(carpeta, { recursive: true });

const servidor = await abrirServidor(5200 + process.pid % 700), nav = await abrirNavegador();
try {
  const p = await nav.newPage({ viewport: { width: 1400, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  // Direct3D avisa de redondeos sin importancia (X4122) al traducir los sombreadores de three.js: no son errores.
  const redondeo = t => /Program Info Log/.test(t) && !/error/i.test(t) && t.split('\n').every(l => !l.trim() || /warning X4122|Program Info Log/.test(l) || /^\s*\x00?\s*$/.test(l));
  p.on('console', m => { if (redondeo(m.text())) return; if (m.type() === 'error' || /THREE|WebGL.*(error|invalid)/i.test(m.text()) && !/GPU stall/i.test(m.text())) errores.push(m.text().slice(0, 400)); });
  await p.goto(servidor.url + '?ver=3d'); await p.waitForFunction(() => window.lista, null, { timeout: 60000 });
  await p.evaluate(() => {
    const m = app.mundo; m.parar(); m.calma = true;
    m.lienzo.parentElement.style.cssText = 'position:fixed;inset:0;width:1400px;height:900px;z-index:99';
    m.medir(); m.margen(0);
  });
  const nombres = Object.keys(VISTAS).filter(v => !solo || solo.includes(v)), datos = { vistas: {} };
  for (const v of nombres) {
    const [pos, mira, abierto = false, noche = false] = VISTAS[v];
    const r = await p.evaluate(([pos, mira, abierto, noche]) => {
      const m = app.mundo; if (m.oscuro !== noche) m.tema(noche);
      m.corte = m.corteMeta = abierto ? 1 : 0; m.sucio = true; m.volar(pos, mira, 0);
      const info = m.render.info; info.autoReset = false;
      m.fotograma(); info.reset(); m.fotograma(); const llamadas = info.render.calls, triangulos = info.render.triangles; info.autoReset = true;
      const png = m.lienzo.toDataURL('image/png');
      const gl = m.render.getContext(), px = new Uint8Array(4), t = performance.now();
      for (let i = 0; i < 12; i++) { m.fotograma(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      return { png, llamadas, triangulos, ms: +((performance.now() - t) / 12).toFixed(1) };
    }, [pos, mira, abierto, noche]);
    writeFileSync(join(carpeta, `${v}.png`), Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; datos.vistas[v] = r;
  }
  // Con --solo se conservan las medidas de las vistas que no se repiten.
  if (solo && existsSync(join(carpeta, 'datos.json'))) datos.vistas = { ...JSON.parse(readFileSync(join(carpeta, 'datos.json'), 'utf8')).vistas, ...datos.vistas };
  datos.grafica = await p.evaluate(() => { const gl = app.mundo.render.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; });
  datos.descargaKB = await p.evaluate(async () => { await document.fonts.ready; return Math.round(['navigation', 'resource'].flatMap(t => performance.getEntriesByType(t)).reduce((a, e) => a + e.decodedBodySize, 0) / 1024); }); datos.errores = errores;
  writeFileSync(join(carpeta, 'datos.json'), JSON.stringify(datos, null, 1));

  const antes = contra && existsSync(join(raiz, contra, 'datos.json')) ? JSON.parse(readFileSync(join(raiz, contra, 'datos.json'), 'utf8')) : null;
  if (contra && !antes) console.log(`No hay capturas en capturas/${contra}: guardo estas sin comparar.`);
  if (antes) await Promise.all(nombres.map(async v => { // las mediciones ya están hechas: las comparadas se pueden montar todas a la vez
    const ruta = c => join(raiz, c, `${v}.png`); if (!existsSync(ruta(contra))) return;
    const img = c => `data:image/png;base64,${readFileSync(ruta(c)).toString('base64')}`, q = await nav.newPage({ viewport: { width: 1800, height: 620 } });
    await q.setContent(`<body style="margin:0;display:flex;font:600 20px system-ui;background:#fff">${[contra, nombre].map(c => `<div style="width:900px"><div style="height:41px;padding:0 12px;line-height:41px"></div><img src="${img(c)}" style="width:900px;display:block"></div>`).join('')}`);
    await q.evaluate(t => document.querySelectorAll('div > div').forEach((d, i) => { d.textContent = t[i]; }), [`${contra}: ${v}`, `${nombre}: ${v}`]);
    await q.waitForFunction(() => [...document.images].every(i => i.complete)); await q.screenshot({ path: join(carpeta, `${v}-comparada.png`) }); await q.close();
  }));
  console.table(Object.fromEntries(nombres.map(v => { const d = datos.vistas[v], a = antes?.vistas[v]; return [v, a ? { llamadas: `${a.llamadas} → ${d.llamadas}`, triangulos: `${a.triangulos} → ${d.triangulos}`, ms: `${a.ms} → ${d.ms}` } : d]; })));
  console.log(`Descarga: ${antes ? antes.descargaKB + ' → ' : ''}${datos.descargaKB} KB. Gráfica: ${datos.grafica}`);
  console.log(errores.length ? `ERRORES:\n${errores.join('\n')}` : 'Sin errores en la consola.'); console.log(`Capturas en capturas/${nombre}/`);
  if (errores.length) process.exitCode = 1;
} finally { await nav.close(); servidor.cerrar(); }
