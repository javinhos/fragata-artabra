// Registro de accesos inventado para el escenario «Sigue el rastro».
// Mezcla tráfico normal, dos despistes inocentes y un equipo que se comporta de forma sospechosa:
// llama a muchas puertas de una red que no es la suya. Es un ejercicio de lectura de registros;
// no describe ninguna técnica real.

const NORMAL = [['10.40.0.1', 'correo'], ['10.40.0.6', 'correo'], ['10.40.0.1', 'dns'], ['10.40.0.1', 'archivos'], ['10.40.0.6', 'peliculas'], ['10.40.0.6', 'archivos']];
const hora = t => `${String(Math.floor(t / 3600) % 24).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

export function crearRastro(azar) {
  const uno = l => l[Math.floor(azar() * l.length)], ips = [];
  while (ips.length < 16) { const ip = `10.40.30.${20 + Math.floor(azar() * 90)}`; if (!ips.includes(ip)) ips.push(ip); }
  const [culpable, despistado, cinefilo] = ips, base = 3 * 3600 + 7 * 60 + Math.floor(azar() * 600), filas = [];
  for (let i = 0; i < 44; i++) { const [a, s] = uno(NORMAL); filas.push([Math.floor(azar() * 900), uno(ips), a, s, 'permit']); }
  for (let i = 0; i < 9; i++) filas.push([Math.floor(azar() * 900), cinefilo, '10.40.0.6', 'peliculas', 'permit']);     // mucho tráfico, pero normal
  for (let i = 0; i < 3; i++) filas.push([300 + i * 7, despistado, '10.40.20.15', 'impresora', 'deny']);                // insiste con una dirección mal puesta
  for (let i = 0; i < 11; i++) filas.push([420 + i * 4 + Math.floor(azar() * 3), culpable, `10.40.20.${11 + i * 3 + Math.floor(azar() * 3)}`, 'control', 'deny']);
  filas.sort((a, b) => a[0] - b[0]);
  return { culpable, despistado, cinefilo, ips, filas: filas.map(([t, de, a, servicio, accion]) => ({ hora: hora(base + t), de, a, servicio, accion })), aislado: null, errores: 0 };
}

export const lineaRegistro = f => `${f.hora}  ${f.de.padEnd(13)} > ${f.a.padEnd(12)} ${f.servicio.padEnd(10)} ${f.accion}`;

export function resumenRegistro(r) {
  const n = {}; for (const f of r.filas) { const x = n[f.de] ??= { permit: 0, deny: 0, destinos: new Set() }; x[f.accion]++; x.destinos.add(f.a); }
  return ['Equipo         permit  deny  destinos', ...Object.entries(n).sort((a, b) => b[1].permit + b[1].deny - a[1].permit - a[1].deny).slice(0, 8).map(([ip, x]) => `${ip.padEnd(15)}${String(x.permit).padEnd(8)}${String(x.deny).padEnd(6)}${x.destinos.size}`)];
}
