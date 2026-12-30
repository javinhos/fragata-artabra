// Arranque y pegamento: une el modelo 3D, la lista, el panel, el simulador y el mapa del código.
import { h, poner, $, avisar } from './dom.js';

const app = window.app = { modoActual: 'explorar', elegida: null };
const avance = v => new Promise(r => { $('avance').value = v; requestAnimationFrame(() => setTimeout(r)); });

try {
  // El numeral del casco y los rótulos se pintan con la letra de la web: hay que esperarla.
  await Promise.race([Promise.all([document.fonts.load('800 60px "Sofia Sans Extra Condensed"'), document.fonts.load('500 16px "Sofia Sans"')]), new Promise(r => setTimeout(r, 2500))]);
  await avance(20);
  // Sin aceleración gráfica se enseñan fotos del modelo, con los mismos mandos.
  const { comoVer } = await import('../escena/calidad.js'); let ver = comoVer(), escena3d = null;
  if (!ver.fotos) { const [a, b, c] = await Promise.all([import('../escena/mundo.js'), import('../escena/explorador.js'), import('../escena/efectos.js')]); escena3d = { Mundo: a.Mundo, Explorador: b.Explorador, Efectos: c.Efectos }; }
  const [{ Marcas }, { PIEZA, PIEZAS, fuentesDe, dependientesDe }, { SISTEMAS }, { RECORRIDO }, ficha, { crearLista }, { crearSimulador }, { crearVistaCodigo }, { crearExamen }] = await Promise.all([
    import('../escena/marcas.js'), import('../datos/piezas.js'), import('../datos/sistemas.js'), import('../datos/recorrido.js'), import('./ficha.js'), import('./lista.js'), import('./simulador.js'), import('./codigo.js'), import('./examen.js')]);
  await avance(55);

  const oscuro = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mundo = null; if (escena3d) try { mundo = new escena3d.Mundo($('lienzo'), { oscuro: oscuro(), calma }); } catch (e) { if (!/webgl/i.test(e.message)) throw e; ver = { fotos: true, motivo: 'sin-3d' }; }
  if (!mundo) {
    const f = await import('../escena/fotos.js'), l = $('lienzo'), nuevo = l.cloneNode(); l.replaceWith(nuevo); escena3d = { Explorador: f.ExploradorFotos, Efectos: f.EfectosFotos }; // un lienzo que ha intentado el 3D ya no sirve para 2D
    nuevo.setAttribute('aria-label', 'Foto del buque. Arrastra para moverte, rueda para acercar, toca una pieza para ver qué hace. La misma información está en la lista.');
    mundo = new f.MundoFotos(nuevo, { oscuro: oscuro(), calma }); mundo.medir();
  }
  app.mundo = mundo; app.fotos = ver.fotos ? ver.motivo : null; $('app').dataset.ver = ver.fotos ? 'fotos' : '3d';
  await mundo.cargar(); await avance(80);
  const repintarTema = () => { if (mundo.oscuro !== oscuro()) { mundo.tema(oscuro()); app.exp.soltarBordes(); app.exp.pintar(); } };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repintarTema);
  new MutationObserver(repintarTema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const color = Object.fromEntries(PIEZAS.map(p => [p.id, { sistema: p.sistema, color: SISTEMAS[p.sistema].color }]));
  app.colorPiezas = color;
  const etiqueta = $('etiqueta'), panel = $('panel');

  // ── Señalar ──
  function alPasar(id, x, y) {
    const d = id && !app.examen?.activo && (app.modoActual === 'codigo' ? app.codigo.datos(id) : { nombre: PIEZA[id].nombre, resumen: PIEZA[id].resumen, color: color[id].color });
    if (!d) { etiqueta.hidden = true; return; }
    if (etiqueta.dataset.id !== id || etiqueta.hidden) {
      const st = app.modoActual === 'simular' && app.simulador.sim?.estado.servicios[id];
      etiqueta.dataset.id = id; etiqueta.style.setProperty('--c', d.color);
      poner(etiqueta, h('b', {}, d.nombre), d.resumen, st && st !== 'bien' && h('em', {}, st === 'caido' ? 'No funciona' : 'Funciona a medias'));
      etiqueta.hidden = false;
    }
    const r = $('escena').getBoundingClientRect(), p = x == null ? app.exp.enPantalla(id) : [x - r.left, y - r.top];
    if (!p) { etiqueta.hidden = true; return; }
    const w = etiqueta.offsetWidth, a = etiqueta.offsetHeight;
    const px = Math.max(8, Math.min(r.width - w - 8, p[0] + 18)), py = p[1] + a + 26 > r.height ? p[1] - a - 14 : p[1] + 18;
    etiqueta.style.transform = `translate(${px}px, ${Math.max(8, py)}px)`;
  }
  // El modelo se centra en el hueco libre que dejan los instrumentos.
  app.margen = () => { const i = $('instrumentos'); mundo.margen(i.hidden ? 0 : i.offsetTop + i.offsetHeight); };
  new ResizeObserver(() => app.margen()).observe($('instrumentos'));
  const exp = app.exp = new escena3d.Explorador(mundo, { alPasar, alElegir: (id, o) => app.elegir(id, o) });
  exp.usar(mundo.piezas, color);
  app.marcas = new Marcas($('marcas'), mundo); app.efectos = new escena3d.Efectos(mundo);
  app.lista = crearLista(app); app.simulador = crearSimulador(app); app.codigo = crearVistaCodigo(app); app.examen = crearExamen(app);

  // ── Elegir ──
  app.elegir = (id, { desde3d = false } = {}) => {
    if (id && app.modoActual !== 'codigo' && !Object.hasOwn(PIEZA, id)) return;
    if (id && id === app.elegida && desde3d) return;
    if (app.examen.activo) { if (desde3d) { app.examen.tocada(id); return; } app.examen.terminar(); }
    if (id && app.modoActual === 'simular' && !app.simulador.sim) app.simulador.cargar('calma');
    app.elegida = id; if (!desde3d) exp.pasar(null); etiqueta.hidden = true; app.cerrarRiel();
    if (app.modoActual === 'codigo') { app.codigo.elegir(id, desde3d); marcarHash(id); return; }
    exp.elegir(id); app.efectos.veFibra = id === 'anillo' || exp.filtro === 'mando';
    if (id) { exp.conectar(fuentesDe(id), dependientesDe(id)); if (!desde3d) exp.enfocar(id); }
    if (app.modoActual === 'simular') app.simulador.elegir(id);
    else { app.parada = null; app.lista.marcar(id); poner(panel, id ? ficha.fichaPieza(id, app) : exp.filtro ? ficha.fichaSistema(exp.filtro, app) : ficha.bienvenida(app)); panel.scrollTop = 0; }
    marcarHash(id);
  };
  const marcarHash = app.marcarHash = id => { const v = id ?? (app.modoActual === 'explorar' ? '' : app.modoActual === 'simular' ? 'simulador' : 'codigo'); if (location.hash.slice(1) !== v) history.replaceState(null, '', v ? '#' + v : location.pathname + location.search); };

  app.filtrar = sistema => {
    app.examen.terminar();
    exp.filtro = sistema; if (app.elegida || app.parada != null) { app.elegida = null; app.parada = null; exp.elegir(null); marcarHash(null); }
    poner(panel, sistema ? ficha.fichaSistema(sistema, app) : ficha.bienvenida(app)); panel.scrollTop = 0;
    app.efectos.veFibra = sistema === 'mando' || app.elegida === 'anillo'; exp.pintar();
    if (sistema && ['mando', 'energia', 'propulsion', 'vida', 'seguridad'].includes(sistema) && mundo.corteMeta !== 1) app.vista('interior');
    else if (sistema && ['casco', 'sensores', 'defensa'].includes(sistema) && (mundo.corteMeta === 1 || mundo.vistaActual !== 'exterior')) app.vista('exterior');
  };
  app.vista = v => { mundo.vista(v); pintarVistas(); };
  const pintarVistas = () => { for (const b of $('vistas').children) b.setAttribute('aria-pressed', String(b.dataset.vista === (mundo.corteMeta === 1 ? 'interior' : mundo.vistaActual === 'interior' ? 'exterior' : mundo.vistaActual))); };
  mundo.alPintar.push(() => { if (pintarVistas.antes !== mundo.corteMeta) { pintarVistas.antes = mundo.corteMeta; pintarVistas(); } });

  app.averiarEnSimulador = id => { app.modo('simular'); app.simulador.averiar(id); app.elegir(id); if (exp.estaDentro(id) === false) app.vista('interior'); };

  // ── Recorrido ──
  app.recorrido = i => {
    app.examen.terminar();
    if (app.modoActual !== 'explorar') app.modo('explorar');
    const p = RECORRIDO[i]; app.elegida = p.pieza; exp.filtro = null; exp.elegir(p.pieza); exp.conectar(fuentesDe(p.pieza), dependientesDe(p.pieza)); exp.enfocar(p.pieza, 1.8);
    app.efectos.veFibra = p.pieza === 'anillo'; app.lista.marcar(p.pieza); app.parada = i; etiqueta.hidden = true;
    poner(panel, ficha.fichaRecorrido(p, i, RECORRIDO.length, app)); panel.scrollTop = 0; panel.focus({ preventScroll: true });
  };

  // ── Modos ──
  app.modo = m => {
    if (m === app.modoActual && app.listo) return;
    app.examen.terminar();
    if (app.listo) ({ simular: () => app.simulador.salir(), codigo: () => app.codigo.salir(), explorar: () => { app.lista.cerrar(); exp.filtro = null; } })[app.modoActual]();
    app.modoActual = m; app.elegida = null; app.parada = null; $('app').dataset.modo = m; exp.elegir(null); etiqueta.hidden = true;
    for (const b of $('modos').children) b.dataset.modo === m ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    $('vistas').hidden = m === 'codigo'; app.efectos.veFibra = false;
    if (m === 'explorar') { poner($('riel'), app.lista.nodo); app.lista.pintar(); poner(panel, ficha.bienvenida(app)); if (mundo.vistaActual !== 'exterior' || mundo.corteMeta) app.vista('exterior'); }
    if (m === 'simular') { app.simulador.entrar(); app.vista('interior'); }
    if (m === 'codigo') app.codigo.entrar();
    exp.pintar(); panel.scrollTop = 0; $('riel').scrollTop = 0; marcarHash(null);
  };

  // ── Botones y teclado ──
  $('modos').addEventListener('click', e => { const m = e.target.dataset?.modo; if (m && m === app.modoActual) { if (m === 'explorar') { app.lista.cerrar(); exp.filtro = null; app.vista('exterior'); } app.elegir(null); } else if (m) app.modo(m); });
  $('vistas').addEventListener('click', e => { const v = e.target.dataset?.vista; if (v) app.vista(v); });
  $('mas').onclick = () => mundo.acercar(0.72); $('menos').onclick = () => mundo.acercar(1.38);
  const riel = $('riel'), bRiel = $('abrir-riel');
  app.cerrarRiel = () => { if (!riel.classList.contains('abierto')) return; riel.classList.remove('abierto'); bRiel.setAttribute('aria-expanded', 'false'); };
  bRiel.onclick = () => { const a = riel.classList.toggle('abierto'); bRiel.setAttribute('aria-expanded', String(a)); if (a) (matchMedia('(pointer: coarse)').matches ? riel : riel.querySelector('button, input'))?.focus({ preventScroll: true }); };
  document.addEventListener('pointerdown', e => { if (!riel.contains(e.target) && e.target !== bRiel) app.cerrarRiel(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (riel.classList.contains('abierto')) { app.cerrarRiel(); bRiel.focus(); } else if (app.elegida) app.elegir(null); else if (exp.filtro && app.modoActual === 'explorar') { app.lista.cerrar(); app.filtrar(null); } }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (app.parada != null && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const n = app.parada + (e.key === 'ArrowRight' ? 1 : -1); if (RECORRIDO[n]) app.recorrido(n); }
    if (e.key === ' ' && app.modoActual === 'simular' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SUMMARY') { e.preventDefault(); app.simulador.alternarPausa(); }
  });
  const irAHash = () => { const x = location.hash.slice(1); if (x === 'simulador') app.modo('simular'); else if (x === 'codigo' || x.startsWith('mod-')) { app.modo('codigo'); if (x !== 'codigo') app.elegir(x); } else if (Object.hasOwn(PIEZA, x)) { if (app.modoActual !== 'explorar') app.modo('explorar'); app.elegir(x); } else if (app.modoActual !== 'explorar' || !app.listo) app.modo('explorar'); };
  addEventListener('hashchange', irAHash);

  const inicial = location.hash; mundo.vista('exterior', 0); app.modo('explorar'); app.listo = true;
  if (inicial) { history.replaceState(null, '', inicial); irAHash(); }
  mundo.fotograma(); await avance(100);
  $('cargando').remove(); mundo.empezar();
  document.addEventListener('visibilitychange', () => document.hidden ? mundo.parar() : mundo.empezar());
  window.lista = true;
} catch (e) {
  console.error(e);
  const c = $('cargando');
  if (c) c.replaceChildren(h('p', {}, 'No se puede enseñar el buque'), h('small', {}, 'Ha fallado algo al cargar. Recarga la página; si sigue igual, el detalle está en la consola: ' + e.message));
  else avisar('Ha fallado algo: ' + e.message);
}
