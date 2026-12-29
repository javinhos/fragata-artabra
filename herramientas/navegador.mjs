// Abre un navegador para las herramientas que miran la web. Prueba lo que haya instalado: Chrome, Edge o el de Playwright.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const req = createRequire(import.meta.url);

export async function abrirNavegador() {
  let pw;
  for (const m of ['playwright', '/opt/npm-tools/node_modules/playwright']) { try { pw = req(m); break; } catch { /* siguiente */ } }
  if (!pw) { console.error('Falta Playwright. Ejecuta: npm install --no-save playwright'); process.exit(1); }
  // En Windows y Mac se usa la tarjeta gráfica. En un servidor Linux sin ella, se dibuja con el procesador.
  const args = ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' ? ['--use-angle=swiftshader'] : [])];
  // «chromium» es el Chromium completo de Playwright, que sí usa la gráfica; sin canal abre la versión reducida, que dibuja con el procesador.
  for (const channel of ['chrome', 'msedge', 'chromium', undefined]) { try { return await pw.chromium.launch({ channel, args }); } catch { /* siguiente */ } }
  console.error('No encuentro Chrome ni Edge. Ejecuta: npx playwright install chromium'); process.exit(1);
}

// Levanta el servidor del proyecto en un puerto aparte y espera a que conteste.
export async function abrirServidor(puerto = 4188) {
  const proceso = spawn(process.execPath, ['servidor.mjs'], { cwd: fileURLToPath(new URL('..', import.meta.url)), env: { ...process.env, PORT: String(puerto) }, stdio: 'ignore' });
  const url = `http://localhost:${puerto}/`;
  for (let i = 0; i < 40; i++) { try { if ((await fetch(url)).ok) return { url, cerrar: () => proceso.kill() }; } catch { /* aún no */ } await new Promise(r => setTimeout(r, 100)); }
  proceso.kill(); throw new Error(`El servidor no arranca en ${url}`);
}
