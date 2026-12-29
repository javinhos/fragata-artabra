// Lee los archivos del proyecto y apunta cuántas líneas tienen y qué importan de verdad.
// Con eso se dibuja el mapa 3D del código. Ejecutar tras añadir o quitar archivos: npm run mapa
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const CARPETAS = ['web/datos', 'web/sim', 'web/escena', 'web/ui', 'pruebas', 'cli'];
const archivos = [...CARPETAS.flatMap(c => readdirSync(join(RAIZ, c)).filter(f => /\.m?js$/.test(f)).map(f => `${c}/${f}`)), 'servidor.mjs'].filter(f => f !== 'web/datos/codigo.js').sort();

const r = {};
for (const f of archivos) {
  const t = readFileSync(join(RAIZ, f), 'utf8');
  const usa = [...t.matchAll(/(?:from\s+|import\s*\(\s*)['"](\.[^'"]+)['"]/g)].map(m => posix.normalize(posix.join(posix.dirname(f), m[1]))).filter(x => archivos.includes(x));
  r[f] = { lineas: t.split('\n').length - 1, usa: [...new Set(usa)] };
}
writeFileSync(join(RAIZ, 'web/datos/codigo.js'), '// Generado por herramientas/analizar-codigo.mjs. No editar a mano: npm run mapa\nexport const CODIGO = ' + JSON.stringify(r, null, 1) + ';\n');
console.log(`${archivos.length} archivos, ${Object.values(r).reduce((a, b) => a + b.lineas, 0)} líneas`);
