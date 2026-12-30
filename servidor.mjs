#!/usr/bin/env node
// Servidor mínimo para ver la web en local. Sin dependencias: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('./web', import.meta.url));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain' };
const puerto = Number(process.env.PORT) || 4040;

createServer(async (pide, da) => {
  try {
    const ruta = normalize(decodeURIComponent(new URL(pide.url, 'http://x').pathname));
    const f = join(RAIZ, ruta.endsWith(sep) ? join(ruta, 'index.html') : ruta);
    if (!f.startsWith(RAIZ + sep)) { da.writeHead(403).end('Prohibido'); return; }
    const cuerpo = await readFile(f);
    da.writeHead(200, { 'content-type': (TIPOS[extname(f)] ?? 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }).end(cuerpo);
  } catch { da.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No encontrado'); }
}).listen(puerto, '127.0.0.1', () => console.log(`Fragata Ártabra en http://localhost:${puerto}`));
