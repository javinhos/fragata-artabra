// Saca capturas de la web para revisarla a ojo.  node herramientas/foto.mjs <url> <salida.png> [ancho] [alto]
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = req('/opt/npm-tools/node_modules/playwright'); }
const [url, salida, w = 1440, h = 860] = process.argv.slice(2);
const b = await pw.chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
p.on('pageerror', e => console.log('ERROR', e.message, e.stack?.split('\n')[1]));
await p.goto(url); await p.waitForFunction(() => document.title.startsWith('ok') || window.lista, null, { timeout: 25000 }).catch(() => console.log('sin respuesta'));
await p.waitForTimeout(400); await p.screenshot({ path: salida }); console.log(await p.title()); await b.close();
