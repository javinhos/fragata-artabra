// Hace las fotos que se enseñan a quien no puede ver el 3D: npm run fotos
// De cada punto de vista salen una imagen (.webp) y un mapa de piezas (.txt). Repítelo cuando cambie el aspecto del buque o añadas una pieza.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { abrirNavegador, abrirServidor } from './navegador.mjs';

const VISTAS = ['exterior', 'interior', 'cubierta', 'agua', 'codigo'], LADO = 1000; // puntos por lado del mapa de piezas
const carpeta = fileURLToPath(new URL('../web/fotos', import.meta.url)); mkdirSync(carpeta, { recursive: true });
const servidor = await abrirServidor(5900 + process.pid % 90), nav = await abrirNavegador();

const enTramos = m => { const b = []; for (let i = 0; i < m.length;) { let j = i; while (j < m.length && m[j] === m[i]) j++; b.push(m[i]); let n = j - i; while (n > 127) { b.push(n & 127 | 128); n >>= 7; } b.push(n); i = j; } return Buffer.from(b).toString('base64'); };

try {
  const p = await nav.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' });
  p.setDefaultTimeout(240000); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
  await p.goto(servidor.url + '?ver=3d&calidad=alta'); await p.waitForFunction(() => window.lista);
  await p.evaluate(() => { const m = app.mundo; m.parar(); m.calma = true; m.lienzo.parentElement.style.cssText = 'position:fixed;inset:0;width:1000px;height:1000px;z-index:99'; m.medir(); m.margen(0); });
  const indice = { lado: LADO, vistas: {}, piezas: {} };
  for (const v of VISTAS) {
    const r = await p.evaluate(async ([v, N]) => {
      const THREE = await import('three'), m = app.mundo; if (v === 'codigo') app.modo('codigo'); else m.vista(v, 0);
      m.sucio = true; m.fotograma(); m.fotograma(); const foto = m.lienzo.toDataURL('image/webp', 0.84), c = m.camara;
      // El mapa: se dibuja otra vez con un color plano por pieza y se leen los colores. Lo que no se puede tocar en el modelo, aquí tampoco.
      const ids = [...app.exp.piezas.keys()], toca = new Set(app.exp.mallas), tapados = [], antes = new Map(), mats = [];
      m.escena.traverse(o => {
        if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
        if (!toca.has(o) || Object.hasOwn(o, 'raycast') || !app.exp.visible(o)) { tapados.push([o, o.layers.mask]); o.layers.mask = 0; return; }
        const x = new THREE.MeshBasicMaterial({ side: o.material.side, clippingPlanes: o.userData.corta ? [m.plano] : null, toneMapped: false }); x.color.setRGB((ids.indexOf(o.userData.id) + 1) / 255, 0, 0, THREE.LinearSRGBColorSpace); antes.set(o, o.material); o.material = x; mats.push(x);
      });
      const rt = new THREE.WebGLRenderTarget(N, N), g = m.render, px = new Uint8Array(N * N * 4), fondo = m.escena.background, sombras = g.shadowMap.enabled; m.escena.background = null; g.shadowMap.enabled = false;
      g.setRenderTarget(rt); g.setClearColor('#000000', 1); g.clear(); g.render(m.escena, c); g.readRenderTargetPixels(rt, 0, 0, N, N, px); g.setRenderTarget(null);
      m.escena.background = fondo; g.shadowMap.enabled = sombras; for (const [o, k] of tapados) o.layers.mask = k; for (const [o, k] of antes) o.material = k; mats.forEach(x => x.dispose()); rt.dispose();
      const mapa = new Array(N * N), n = {}; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = px[((N - 1 - y) * N + x) * 4]; mapa[y * N + x] = q; if (q) n[ids[q - 1]] = (n[ids[q - 1]] ?? 0) + 1; }
      const piezas = v === 'exterior' ? Object.fromEntries(ids.map(id => [id, { dentro: app.exp.estaDentro(id), centro: app.exp.ancla(id).toArray().map(q => +q.toFixed(1)) }])) : null;
      return { foto, mapa, n, ids, piezas, pos: c.position.toArray().map(q => +q.toFixed(3)), giro: c.quaternion.toArray().map(q => +q.toFixed(6)), fov: c.fov };
    }, [v, LADO]);
    writeFileSync(join(carpeta, v + '.webp'), Buffer.from(r.foto.split(',')[1], 'base64')); const t = enTramos(r.mapa); writeFileSync(join(carpeta, v + '.txt'), t);
    if (r.piezas) indice.piezas = r.piezas; indice.vistas[v] = { pos: r.pos, giro: r.giro, fov: r.fov, ids: r.ids, n: r.n };
    console.log(`${v}: foto de ${Math.round(r.foto.length * 0.75 / 1024)} KB, mapa de ${Math.round(t.length / 1024)} KB, ${Object.keys(r.n).length} piezas a la vista`);
  }
  // En qué foto se ve mejor cada pieza. Las de dentro, siempre con el casco abierto si salen ahí.
  for (const [id, x] of Object.entries(indice.piezas)) {
    const n = v => indice.vistas[v].n[id] ?? 0, fuera = ['exterior', 'cubierta', 'agua'].sort((a, b) => n(b) - n(a))[0];
    x.mejor = x.dentro ? (n('interior') ? 'interior' : fuera) : n('exterior') >= 0.5 * n(fuera) && n('exterior') ? 'exterior' : n(fuera) ? fuera : 'interior'; if (!n(x.mejor)) console.log(`Ojo: ${id} no se ve en ninguna foto`);
  }
  writeFileSync(join(carpeta, 'indice.json'), JSON.stringify(indice) + '\n');
} finally { await nav.close(); servidor.cerrar(); }
