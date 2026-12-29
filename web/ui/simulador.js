// Modo Simular: escenarios, mandos, instrumentos, problemas abiertos y diario.
import { h, poner, num, reloj, minuscula, avisar, $ } from './dom.js';
import { Simulacion, CAPACIDADES } from '../sim/motor.js';
import { CON_CO2 } from '../sim/incendio.js';
import { ENLACES, NODO, SEGMENTOS } from '../sim/red.js';
import { ESCENARIOS, ESCENARIO } from '../datos/escenarios.js';
import { PIEZA, fuentesDe, dependientesDe } from '../datos/piezas.js';
import { LOCAL, LOCALES } from '../datos/locales.js';
import { Efectos } from '../escena/efectos.js';
import { deSistema } from './ficha.js';
import { decidir } from '../sim/piloto.js';
import { crearConsola } from './terminal.js';

const DIFICULTAD = ['Libre', 'Fácil', 'Media', 'Difícil', 'Muy difícil'];
const ESTADO = { bien: 'Funciona', tocado: 'Funciona a medias', caido: 'No funciona' };
const localDeComp = id => LOCALES.filter(l => l.comp === id).sort((a, b) => a.y0 - b.y0)[0].id;

export function crearSimulador(app) {
  let sim = null, esc = null, vel = 5, pausa = true, resto = 0, plan = null, final = null, firma = '', firmaMandos = '', veces = 0, piloto = false, semilla = 1;
  const riel = h('div'), zonaInst = $('instrumentos'), refs = {};

  // ── Órdenes ──
  const consola = crearConsola({ get simulador() { return app.simulador; } });
  const mandar = (tipo, datos) => { if (final) { avisar('La partida ha terminado. Repítela o elige otra.'); return false; } const r = sim.orden(tipo, datos); if (!r.ok) avisar(r.motivo); else if (pausa && (tipo === 'averiar' || tipo === 'arreglar')) sim.paso(1); refrescar(true); return r.ok; };
  // Mientras se pulsa un botón o se arrastra un mando no se repinta: el elemento desaparecería bajo el dedo.
  let pulsado = false; for (const z of ['panel', 'riel']) $(z).addEventListener('pointerdown', () => { pulsado = true; });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { pulsado = false; }, 80), true);

  function cargar(id, { resolver = false, misma = false } = {}) {
    esc = ESCENARIO[id]; sim = new Simulacion(); if (!misma) semilla = 1 + Math.floor(Math.random() * 9999);
    sim.cargarEscenario(esc, { semilla }); piloto = resolver && !esc.solucion; plan = resolver && esc.solucion ? [...esc.solucion] : null;
    resto = 0; final = null; pausa = false; firma = firmaMandos = ''; consola.limpiar();
    app.elegida = null; app.exp.elegir(null); app.exp.pasar(null); app.marcarHash(null); zonaInst.hidden = false; app.margen(); app.efectos.poner(sim.estado); app.cerrarRiel();
    if (app.mundo.vistaActual !== 'interior' || app.mundo.corteMeta !== 1) app.vista('interior');
    refrescar(true);
  }

  // ── Bucle ──
  app.mundo.alPintar.push(dt => {
    if (!sim || app.modoActual !== 'simular') return;
    if (!pausa) {
      resto = Math.min(resto + dt * vel, 40);
      while (resto >= 1) {
        resto -= 1;
        while (plan?.length && plan[0].t <= sim.estado.tiempo) { const o = plan.shift(), r = sim.orden(o.orden, typeof o.datos === 'function' ? o.datos(sim.estado) : o.datos); if (!r.ok) avisar(r.motivo); }
        if (piloto && sim.estado.tiempo % 6 === 0) { const o = decidir(sim); if (o) sim.orden(...o); }
        sim.paso(1);
        const r = sim.resultado(); if (r !== 'en curso' && !final) { final = r; pausa = true; resto = 0; anotar(); const t = sim.estado.tiempo; if (r === 'logrado') sim.avanzar(4); sim.estado.historia.push([sim.estado.tiempo, sim.estado.general * 100]); sim.estado.tiempo = t; // unos segundos más, para que se vea todo recuperado
          if (app.elegida) app.elegir(null); break; }
      }
    }
    if (++veces % 12 === 0) refrescar();
  });

  function refrescar(forzar = false) {
    if (!sim || app.modoActual !== 'simular') return;
    const e = sim.estado; app.exp.estados = e.servicios;
    const f1 = JSON.stringify([e.servicios, app.elegida]); if (f1 !== refrescar.antes || forzar) { refrescar.antes = f1; app.exp.pintar(); }
    instrumentos(); app.marcas.poner(marcas()); if (pulsado && !forzar) return; pintarRiel(forzar); if (!app.elegida) { panelSituacion(forzar); return; }
    const id = app.elegida, clave = JSON.stringify([id, e.motivos[id], [id, ...fuentesDe(id), ...dependientesDe(id)].map(x => e.servicios[x])]);
    if (forzar || refrescar.pieza !== clave) { refrescar.pieza = clave; const P = $('panel'), i = [...P.querySelectorAll('button')].indexOf(document.activeElement); poner(P, fichaEstado(id)); if (i >= 0) P.querySelectorAll('button')[i]?.focus({ preventScroll: true }); }
  }

  // Mejor tiempo de cada escenario, guardado solo en este navegador.
  let marca = null;
  function anotar() {
    marca = null; if (final !== 'logrado' || plan || piloto) return;
    try { const k = 'artabra-tiempos', t = JSON.parse(localStorage.getItem(k) ?? '{}'), antes = t[esc.id]; marca = { antes, nuevo: !antes || sim.estado.tiempo < antes }; if (marca.nuevo) { t[esc.id] = sim.estado.tiempo; localStorage.setItem(k, JSON.stringify(t)); } } catch { /* sin almacenamiento, se juega igual */ }
  }

  // ── Barra izquierda ──
  function pintarRiel(forzar) {
    const e = sim?.estado, g = e?.electrica.generadores;
    const nueva = e ? JSON.stringify([esc.id, Object.values(g).map(x => x.estado), e.automatico, e.electrica.acoplado, e.flotacion.puertas, e.red.segmentada, Object.values(e.red.segmentos).map(s => [s.aislado, s.detectado])]) : 'nada';
    if (nueva === firmaMandos && !forzar) return; firmaMandos = nueva;
    const foco = document.activeElement?.id, desliz = $('riel').scrollTop;
    const lista = h('ul', { class: 'escenarios' }, ESCENARIOS.map(x => h('li', {}, h('button', { id: 'esc-' + x.id, 'aria-current': esc?.id === x.id ? 'true' : null, onclick: () => cargar(x.id) }, h('b', {}, x.nombre, h('span', {}, DIFICULTAD[x.dificultad])), esc?.id === x.id || !esc ? h('small', {}, x.resumen) : null))));
    if (!e) { poner(riel, lista); return; }
    const fila = (id, t, sub, txt, on, act) => h('div', { class: 'fila' }, h('div', {}, t, sub && h('small', {}, sub)), h('button', { id, 'aria-pressed': on == null ? null : String(on), 'aria-label': `${t}: ${txt}`, onclick: act }, txt));
    const TXT = { parado: 'Parado', arrancando: 'Arrancando…', 'en-linea': 'En marcha', averiado: 'Averiado' };
    poner(riel, lista, h('div', { class: 'mandos' },
      h('h3', {}, 'Navegación'),
      h('label', { for: 'nudos' }, 'Velocidad pedida: ', h('b', { id: 'nudos-txt' }, `${e.propulsion.orden} nudos`)),
      h('input', { id: 'nudos', type: 'range', min: 0, max: 28, step: 1, value: e.propulsion.orden, oninput: ev => { sim.orden('velocidad', { nudos: +ev.target.value }); $('nudos-txt').textContent = ev.target.value + ' nudos'; } }),
      h('h3', {}, 'Electricidad'),
      fila('m-auto', 'Automático', 'Arranca otro generador si hace falta', e.automatico ? 'Puesto' : 'Quitado', e.automatico, () => mandar('automatico', { valor: !sim.estado.automatico })),
      Object.keys(g).map(id => fila('m-' + id, PIEZA[id].nombre, TXT[g[id].estado], g[id].estado === 'parado' ? 'Arrancar' : g[id].estado === 'averiado' ? 'Averiado' : 'Parar', null, () => { const st = sim.estado.electrica.generadores[id].estado; st === 'averiado' ? app.elegir(id) : mandar(st === 'parado' ? 'arrancar-generador' : 'parar-generador', { id }); })),
      fila('m-acopla', 'Unir los dos cuadros', 'Proa y popa comparten energía', e.electrica.acoplado ? 'Unidos' : 'Separados', e.electrica.acoplado, () => mandar('acoplamiento', { valor: !sim.estado.electrica.acoplado })),
      h('h3', {}, 'Casco'),
      fila('m-puertas', 'Puertas estancas', 'Cerradas, el agua no pasa', e.flotacion.puertas === 'cerradas' ? 'Cerradas' : 'Abiertas', e.flotacion.puertas === 'cerradas', () => mandar('puertas', { valor: sim.estado.flotacion.puertas === 'cerradas' ? 'abiertas' : 'cerradas' })),
      h('h3', {}, 'Red de datos'),
      fila('m-segm', 'Segmentación', 'Separa las tres redes', e.red.segmentada ? 'Puesta' : 'Quitada', e.red.segmentada, () => mandar('segmentacion', { valor: !sim.estado.red.segmentada })),
      Object.entries(SEGMENTOS).map(([id, s]) => fila('m-red-' + id, 'Red de ' + s.nombre.toLowerCase(), e.red.segmentos[id].aislado ? 'Aislada: no pasa nada' : 'Conectada', e.red.segmentos[id].aislado ? 'Conectar' : 'Aislar', e.red.segmentos[id].aislado, () => mandar('aislar', { segmento: id, valor: !sim.estado.red.segmentos[id].aislado }))),
    ));
    if (foco && riel.querySelector('#' + CSS.escape(foco))) $(foco).focus({ preventScroll: true }); $('riel').scrollTop = desliz;
  }

  // ── Instrumentos ──
  function instrumentos() {
    const e = sim.estado;
    if (!refs.hora) {
      const b = (t, et, fn, k) => (refs[k] = h('button', { 'aria-label': et, onclick: fn }, t));
      const lee = (k, t) => h('div', { class: 'lectura' }, h('span', {}, t), refs[k] = h('b'));
      poner(zonaInst, h('div', { class: 'reloj' }, refs.hora = h('time'), b('Pausa', 'Pausar o seguir', () => { if (final) return; pausa = !pausa; instrumentos(); }, 'pausa'), ...[1, 5, 20].map(v => b('×' + v, `Velocidad por ${v}`, () => { vel = v; if (!final) pausa = false; instrumentos(); }, 'v' + v)), h('button', { id: 'abrir-consola', 'aria-pressed': 'false', onclick: () => consola.alternar() }, 'Consola de red')),
        h('div', { class: 'lecturas' }, lee('nudos', 'Velocidad'), lee('luz', 'Energía'), lee('agua', 'Agua'), lee('escora', 'Escora'), lee('red', 'Red')),
        h('div', { class: 'capas' }, Object.entries(CAPACIDADES).map(([k, c]) => h('div', { class: 'capa' }, c.nombre, h('div', {}, refs['c-' + k] = h('i'))))));
    }
    const pon = (k, t, tono = '', cola = '') => { if (refs[k].dicho !== t + cola) { refs[k].dicho = t + cola; poner(refs[k], t, cola && h('small', {}, cola)); } const c = 'lectura ' + tono; if (refs[k].parentElement.className !== c) refs[k].parentElement.className = c; };
    refs.hora.textContent = reloj(e.tiempo); refs.pausa.textContent = pausa ? 'Seguir' : 'Pausa'; refs.pausa.disabled = !!final;
    for (const v of [1, 5, 20]) { refs['v' + v].setAttribute('aria-pressed', String(!pausa && vel === v)); refs['v' + v].disabled = !!final; }
    const carga = e.electrica.capacidad ? e.electrica.demanda / e.electrica.capacidad : 0, f = e.flotacion;
    pon('nudos', num(e.propulsion.velocidad, 1), e.propulsion.velocidad < e.propulsion.orden - 2 ? 'ojo' : '', ' nudos');
    pon('luz', e.electrica.capacidad ? `${num(carga * 100)} %` : 'Apagón', !e.electrica.capacidad ? 'mal' : carga > 0.95 ? 'ojo' : '', e.electrica.capacidad ? ' en uso' : '');
    pon('agua', `${num(f.aguaTotal)} t`, f.aguaTotal > 300 ? 'mal' : f.aguaTotal > 5 ? 'ojo' : '', ' a bordo');
    const es = Math.abs(f.escora); pon('escora', es < 0.05 ? '0°' : `${num(es, 1)}°`, es > 8 ? 'mal' : es > 2 ? 'ojo' : '', es < 0.05 ? '' : ` a ${f.escora > 0 ? 'estribor' : 'babor'}`);
    pon('red', `${num(e.red.cobertura * 100)} %`, e.red.cobertura < 0.5 ? 'mal' : e.red.cobertura < 1 ? 'ojo' : '');
    for (const k of Object.keys(CAPACIDADES)) { const v = e.capacidades[k], i = refs['c-' + k]; i.style.width = `${Math.max(2, v * 100)}%`; i.style.setProperty('--c', v > 0.8 ? '#2f9566' : v > 0.45 ? '#e0a100' : '#c92a1c'); }
  }

  // ── Problemas abiertos, cada uno con lo que se puede hacer ──
  function problemas() {
    const e = sim.estado, r = [], libres = e.equipos.filter(q => q.estado === 'libre').length;
    const enviar = (tipo, local, objetivo, txt) => ({ txt, dis: !libres, fn: () => mandar('enviar', { tipo, local, objetivo }) });
    const yendo = (tipo, local, objetivo = null) => e.equipos.filter(q => q.tarea?.tipo === tipo && (objetivo ? q.tarea.objetivo === objetivo : q.tarea.local === local)).length;
    for (const l of LOCALES) {
      const f = e.fuego[l.id]; if (!f.arde) continue;
      const n = yendo('fuego', l.id), b = [];
      if (!f.niebla) b.push({ txt: 'Abrir la niebla', fn: () => mandar('niebla', { local: l.id, valor: true }) });
      b.push(enviar('fuego', l.id, null, n ? 'Enviar otro equipo' : 'Enviar un equipo'));
      if (CON_CO2.includes(l.id) && f.co2 === 0) b.push({ txt: `CO₂ (quedan ${e.co2})`, dis: !e.co2, fn: () => mandar('co2', { local: l.id }) });
      r.push({ id: 'f' + l.id, grave: true, t: 'Fuego: ' + minuscula(l.nombre), v: `${num(f.temp)} °C`, s: [f.niebla && 'Niebla abierta.', f.co2 > 0 && `CO₂ en ${Math.ceil(f.co2 / 5) * 5} s.`, f.co2 === -1 && 'Inundado de CO₂.', n && `${n === 1 ? 'Un equipo asignado' : n + ' equipos asignados'}.`].filter(Boolean).join(' ') || 'Nadie lo está atacando.', b, ver: l.id });
    }
    for (const [id, c] of Object.entries(e.flotacion.comps)) {
      if (c.brecha <= 0 && c.agua < 15) continue;
      const l = localDeComp(id), n = yendo('taponar', l);
      r.push({ id: 'a' + id, grave: c.brecha > 0.01, t: `Agua: compartimento ${id}`, v: `${num(c.agua * 1.025)} t`, s: c.brecha > 0.01 ? `Entran ${num(Math.max(0, Math.round(c.entra / 10) * 10))} toneladas por hora.${n ? ` ${n === 1 ? 'Un equipo asignado' : n + ' equipos asignados'}.` : ''}` : `${c.taponado ? 'Taponada.' : c.brecha > 0 ? 'Casi no entra.' : 'El agua ha llegado de otro compartimento o de las mangueras.'} ${c.sale > 0 ? 'Se está achicando.' : 'Las bombas no achican.'}`, b: c.brecha > 0 || c.sale === 0 || n ? [enviar('taponar', l, null, n ? 'Enviar otro equipo' : c.brecha > 0 ? 'Taponar' : 'Achicar con bomba portátil')] : [], ver: l });
    }
    if (e.flotacion.puertas === 'abiertas') r.push({ id: 'puertas', grave: e.flotacion.aguaTotal > 1, t: 'Puertas estancas abiertas', v: '', s: 'Si entra agua, pasará de un compartimento a otro.', b: [{ txt: 'Cerrar las puertas', fn: () => mandar('puertas', { valor: 'cerradas' }) }], pieza: 'mamparos' });
    const el = e.electrica, parados = Object.keys(el.generadores).filter(id => el.generadores[id].estado === 'parado'), arrancando = Object.values(el.generadores).some(g => g.estado === 'arrancando');
    const muertos = ['proa', 'popa'].filter(c => !el.vivo[c] && !e.danos['cuadro-' + c]), cortadas = Object.keys(el.cortadas).length;
    if (muertos.length || cortadas) {
      const b = parados.filter(id => !e.danos['cuadro-' + (id < 'generador-3' ? 'proa' : 'popa')]).map(id => ({ txt: 'Arrancar el ' + id.slice(-1), fn: () => mandar('arrancar-generador', { id }) }));
      r.push({ id: 'luz', grave: muertos.length > 0, t: muertos.length === 2 ? 'Apagón general' : muertos.length ? `Sin corriente a ${muertos[0]}` : 'Falta potencia', v: muertos.length === 2 ? `${num(el.saiKwh / 1.1)} % de batería` : '', s: [muertos.length === 2 ? 'Solo aguanta lo que tiene batería.' : muertos.length ? 'Lo que cuelga de ese cuadro está apagado.' : `Hay ${cortadas} ${cortadas === 1 ? 'pieza cortada' : 'piezas cortadas'} para ahorrar.`, arrancando ? 'Hay un generador arrancando.' : b.length ? 'Tienes generadores parados que puedes arrancar.' : 'No queda ningún generador que arrancar: repara uno.'].join(' '), b, pieza: 'cuadro-' + (muertos[0] ?? 'proa') });
    }
    for (const [id, motivo] of Object.entries(e.danos)) {
      const p = PIEZA[id], l = p.local ?? 'central', n = yendo('reparar', l, id);
      r.push({ id: 'd' + id, grave: false, t: 'Avería: ' + minuscula(p.nombre), v: '', s: n ? 'Reparación en marcha.' : motivo, b: n ? [] : [enviar('reparar', l, id, 'Reparar')], pieza: id });
    }
    const rotos = ENLACES.filter(x => !e.red.enlaces[x.id]);
    if (rotos.length) { const l = NODO[rotos[0].a].local, n = yendo('reparar', l, 'anillo'); r.push({ id: 'fibra', grave: e.red.cobertura < 1, t: 'Fibra cortada', v: `${rotos.length} ${rotos.length === 1 ? 'tramo' : 'tramos'}`, s: n ? 'Empalme en marcha.' : e.red.cobertura < 1 ? 'Hay zonas aisladas del resto de la red.' : 'De momento los datos dan la vuelta por el otro lado.', b: n ? [] : [enviar('reparar', l, 'anillo', 'Empalmar la fibra')], pieza: 'anillo' }); }
    if (e.red.rastro && !e.red.rastro.aislado) r.push({ id: 'rastro', grave: true, t: 'Equipo sospechoso', v: e.red.rastro.errores ? `${e.red.rastro.errores} de 3 fallos` : '', s: 'Está en la red de administración, pero no se sabe cuál es. El registro de accesos lo dice, si sabes leerlo.', b: [{ txt: 'Ver el registro', fn: () => { consola.alternar(true); consola.correr('show access-log'); } }], pieza: 'cortafuegos' });
    for (const [id, s] of Object.entries(e.red.segmentos)) {
      if (!s.detectado) { if (s.aislado) r.push({ id: 'r' + id, t: `Red de ${SEGMENTOS[id].nombre.toLowerCase()} aislada`, v: '', s: 'Lo que depende de ella no recibe datos.', b: [{ txt: 'Volver a conectar', fn: () => mandar('aislar', { segmento: id, valor: false }) }], pieza: 'cortafuegos' }); continue; }
      const n = yendo('limpiar', null, id), b = [];
      if (!e.red.segmentada) b.push({ txt: 'Poner la segmentación', fn: () => mandar('segmentacion', { valor: true }) });
      b.push({ txt: s.aislado ? 'Reconectar' : 'Aislar esta red', fn: () => mandar('aislar', { segmento: id, valor: !sim.estado.red.segmentos[id].aislado }) }, enviar('limpiar', 'cpd-proa', id, n ? 'Enviar otro equipo' : 'Limpiar equipos'));
      r.push({ id: 'r' + id, grave: true, t: `Intruso: red de ${SEGMENTOS[id].nombre.toLowerCase()}`, v: `${Math.round(s.infectados)} de ${SEGMENTOS[id].equipos}`, s: [s.aislado ? 'Aislada: ya no se extiende.' : 'Se está extendiendo.', n && 'Limpieza en marcha.'].filter(Boolean).join(' '), b, pieza: 'cortafuegos' });
    }
    return r;
  }

  function panelSituacion(forzar) {
    const e = sim.estado, ps = problemas(), P = $('panel');
    const nueva = JSON.stringify([final, plan?.length != null, ps.map(p => [p.id, p.s, p.t, p.b.map(b => [b.txt, b.dis])]), e.equipos.map(q => [q.estado, q.tarea]), e.sucesos.length, e.sucesos.at(-1)]);
    for (const p of ps) { const v = P.querySelector(`[data-v="${p.id}"]`); if (v && v.textContent !== p.v) v.textContent = p.v; }
    if (nueva === firma && !forzar) return; const otra = firma === ''; firma = nueva;
    const act = document.activeElement?.dataset?.k, desliz = P.scrollTop;
    const TAREA = { fuego: 'fuego en', taponar: 'taponando en', reparar: 'reparando en', limpiar: 'limpiando la red en' };
    poner(P,
      final ? tarjetaFinal() : [
        h('h2', {}, esc.nombre), h('p', { class: 'entrada' }, esc.meta),
        (plan || piloto) && h('p', { class: 'estado tocado' }, 'Se está resolviendo solo. Fíjate en el diario.'),
        !plan && !piloto && esc.pista && h('details', { open: !otra && P.querySelector('details')?.open ? true : null }, h('summary', {}, 'Dame una pista'), h('p', {}, esc.pista))],
      h('section', {}, h('h3', {}, ps.length ? 'Lo que hay que atender' : 'Todo en orden'),
        ps.length ? h('div', { class: 'problemas' }, ps.map(p => h('div', { class: 'problema' + (p.grave ? ' grave' : '') }, h('h3', {}, p.t, h('span', { 'data-v': p.id }, p.v)), h('p', {}, p.s),
          h('div', { class: 'botones' }, p.b.map((b, i) => h('button', { class: 'boton', 'data-k': p.id + i, disabled: b.dis || !!final, title: b.dis ? 'No queda ningún equipo libre' : null, onclick: b.fn }, b.txt)), p.pieza && h('button', { class: 'boton dos', 'data-k': p.id + 'v', onclick: () => app.elegir(p.pieza) }, 'Qué es'), p.ver && h('button', { class: 'boton dos', 'data-k': p.id + 'z', onclick: () => irA(p.ver) }, 'Ir allí')))))
          : h('p', { class: 'tranquilo' }, esc.id === 'calma' ? 'Toca una pieza del buque y averíala: verás en rojo lo que deja de funcionar y en amarillo lo que sigue a medias.' : final ? 'No queda nada por atender.' : e.sucesos.some(s => s.tono === 'mal') ? 'Nada pendiente ahora mismo. Vigila el diario.' : 'De momento no pasa nada. No tardará.')),
      !final && h('div', { class: 'botones' }, !plan && !piloto && esc.objetivo && h('button', { class: 'boton dos', onclick: () => cargar(esc.id, { resolver: true, misma: true }) }, 'Ver cómo se resuelve'), h('button', { class: 'boton dos', onclick: () => cargar(esc.id, { misma: true }) }, 'Empezar de nuevo'), esc.azar && h('button', { class: 'boton dos', onclick: () => cargar(esc.id) }, 'Otra guardia distinta')),
      h('section', {}, h('h3', {}, 'Equipos de reparaciones'), h('div', { class: 'equipos' }, e.equipos.map(q => h('div', {}, h('b', {}, q.nombre), q.tarea ? h('span', {}, `${q.estado === 'en camino' ? 'de camino a' : TAREA[q.tarea.tipo]} ${minuscula(LOCAL[q.tarea.local].nombre)} `, h('button', { 'data-k': 'q' + q.id, onclick: () => mandar('retirar', { equipo: q.id }) }, 'Retirar')) : h('span', {}, 'libre'))))),
      h('section', {}, h('h3', {}, 'Diario'), e.sucesos.length ? h('ol', { class: 'diario' }, e.sucesos.slice(-40).reverse().map(s => h('li', {}, h('time', {}, reloj(s.t)), h('span', { class: s.tono }, s.texto)))) : h('p', {}, 'Todavía no hay nada apuntado.')));
    P.scrollTop = desliz; if (act) P.querySelector(`[data-k="${act}"]`)?.focus({ preventScroll: true });
  }

  function tarjetaFinal() {
    const e = sim.estado, bien = final === 'logrado';
    const porque = bien ? (plan || piloto ? `Resuelto en ${reloj(e.tiempo)}. Ahora te toca a ti.` : `Lo has resuelto en ${reloj(e.tiempo)}.${marca?.nuevo && marca.antes ? ` Has mejorado tu marca, que era ${reloj(marca.antes)}.` : marca?.antes && !marca.nuevo ? ` Tu mejor tiempo sigue siendo ${reloj(marca.antes)}.` : ''}`) : final === 'perdido' ? (e.flotacion.perdido === 'vuelco' ? 'El buque ha volcado: demasiada agua suelta moviéndose de lado a lado.' : 'El mar ha llegado a cubierta y el buque se hunde.') : typeof esc.fallo.texto === 'function' ? esc.fallo.texto(e) : esc.fallo.texto;
    return h('div', { class: 'resultado' + (bien ? '' : ' no') }, h('h2', {}, bien ? 'Buque a salvo' : final === 'perdido' ? 'Buque perdido' : 'Esta vez no'), h('p', {}, porque),
      h('p', {}, `En el peor momento, el buque estaba al ${num(e.peor.capacidad * 100)} %.${e.peor.escora > 0.5 ? ` Llegó a inclinarse ${num(e.peor.escora, 1)}°.` : ''}${e.peor.temp > 60 ? ` Hubo ${num(e.peor.temp)} °C.` : ''}`),
      grafico(e.historia),
      h('p', { style: 'margin-top:10px' }, h('b', {}, 'Lo que enseña: '), esc.aprende),
      h('div', { class: 'botones' }, h('button', { class: 'boton', onclick: () => cargar(esc.id, { misma: true }) }, 'Repetir'), esc.azar && h('button', { class: 'boton', onclick: () => cargar(esc.id) }, 'Otra guardia distinta'), !bien && h('button', { class: 'boton', onclick: () => cargar(esc.id, { resolver: true, misma: true }) }, 'Ver cómo se resuelve'), siguiente() && h('button', { class: 'boton', onclick: () => cargar(siguiente().id) }, 'Siguiente: ' + minuscula(siguiente().nombre))));
  }
  // Cómo ha ido el estado general del buque a lo largo de la partida.
  function grafico(datos) {
    if (datos.length < 4) return null;
    const W = 300, H = 84, fin = Math.max(...datos.map(d => d[0])), x = t => t / fin * W, y = v => 6 + (100 - v) / 100 * (H - 12), S = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(S, 'svg'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Estado del buque: empezó al 100 %, bajó hasta el ${Math.round(Math.min(...datos.map(d => d[1])))} % y acabó al ${Math.round(datos.at(-1)[1])} %`);
    const p = 'M' + datos.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('L');
    for (const [d, a] of [[`${p}L${W},${H}L0,${H}Z`, { fill: '#ffffff30' }], [p, { fill: 'none', stroke: '#fff', 'stroke-width': 2.5, 'vector-effect': 'non-scaling-stroke' }]]) { const q = document.createElementNS(S, 'path'); q.setAttribute('d', d); for (const k in a) q.setAttribute(k, a[k]); s.append(q); }
    return h('figure', { class: 'curva' }, h('figcaption', {}, 'Estado del buque durante la partida'), s, h('div', {}, h('span', {}, '00:00'), h('span', {}, reloj(sim.estado.tiempo))));
  }
  const siguiente = () => ESCENARIOS[ESCENARIOS.indexOf(esc) + 1];
  const irA = id => { const l = LOCAL[id], a = Efectos.ancla(id), d = Math.max(34, (l.x1 - l.x0) * 2.9) * Math.max(1, 1.1 / app.mundo.camara.aspect); app.mundo.abrir(true); app.mundo.volar([a[0] + 6, (l.y0 + l.y1) / 2 + d * 0.22, d], [a[0], (l.y0 + l.y1) / 2, 0]); };

  function marcas() {
    const e = sim.estado, r = [];
    for (const l of LOCALES) { const f = e.fuego[l.id]; if (f.arde) r.push({ id: 'f' + l.id, clase: 'fuego', texto: `Fuego ${num(f.temp)} °C`, pos: Efectos.ancla(l.id) }); }
    for (const [id, c] of Object.entries(e.flotacion.comps)) if (c.agua > 5) { const l = LOCAL[localDeComp(id)]; r.push({ id: 'a' + id, clase: 'agua', texto: `Agua ${num(c.agua * 1.025)} t`, pos: [(l.x0 + l.x1) / 2, -4, 0.7] }); }
    for (const q of e.equipos) if (q.estado === 'trabajando') { const a = Efectos.ancla(q.tarea.local); r.push({ id: 'q' + q.id, clase: 'equipo', texto: q.nombre, pos: [a[0], a[1] - 2.4, a[2]] }); }
    return r;
  }

  // ── Ficha de una pieza dentro del simulador ──
  function fichaEstado(id) {
    const e = sim.estado, p = PIEZA[id], st = e.servicios[id], roto = e.danos[id] || (id === 'anillo' && ENLACES.some(x => !e.red.enlaces[x.id]));
    const chips = ids => h('ul', { class: 'fichas' }, ids.map(x => h('li', {}, h('button', { color: { bien: '#2f9566', tocado: '#e0a100', caido: '#c92a1c' }[e.servicios[x]], title: ESTADO[e.servicios[x]], onclick: () => app.elegir(x) }, PIEZA[x].nombre))));
    const fu = fuentesDe(id), de = dependientesDe(id), caidas = de.filter(x => e.servicios[x] === 'caido').length;
    return [
      h('button', { class: 'volver', onclick: () => app.elegir(null) }, '← Volver a la situación'), deSistema(p), h('h2', {}, p.nombre),
      h('p', { class: 'estado ' + st }, ESTADO[st]), e.motivos[id] && h('p', { style: 'margin-top:8px' }, e.motivos[id]),
      h('p', { class: 'entrada', style: 'margin-top:12px' }, p.resumen),
      id !== 'casco' && h('div', { class: 'botones' }, roto ? h('button', { class: 'boton', onclick: () => { mandar('arreglar', { id }); } }, 'Arreglar al instante') : h('button', { class: 'boton rojo', onclick: () => { mandar('averiar', { id }); } }, 'Averiar')),
      h('section', {}, h('h3', {}, 'Si falla'), h('p', {}, p.falla)),
      fu.length > 0 && h('section', {}, h('h3', {}, 'Depende de'), chips(fu)),
      de.length > 0 && h('section', {}, h('h3', {}, 'De esto ' + (de.length === 1 ? 'depende' : 'dependen')), caidas > 0 && h('p', {}, caidas === 1 ? 'Una ha dejado de funcionar.' : `${caidas} han dejado de funcionar.`), chips(de)),
      h('section', {}, h('h3', {}, 'Qué hace'), h('p', {}, p.que)),
    ];
  }

  const presentacion = () => [
    h('h2', {}, 'Elige un problema'),
    h('p', { class: 'entrada' }, 'Estás en la central de plataforma. Algo va a ir mal y tienes tres equipos, unas bombas y poco tiempo.'),
    h('div', { class: 'botones' }, h('button', { class: 'boton', onclick: () => cargar('apagon') }, 'Empezar por el apagón'), h('button', { class: 'boton dos', onclick: () => cargar('calma') }, 'Romper cosas por mi cuenta')),
    h('section', {}, h('h3', {}, 'Cómo funciona'), h('ul', { class: 'ayuda' }, h('li', {}, 'Arriba tienes el reloj y el estado del buque. Puedes parar el tiempo cuando quieras.'), h('li', {}, 'Aquí saldrá cada problema con los botones para atenderlo.'), h('li', {}, 'Toca cualquier pieza para ver si funciona y por qué.'))),
    h('div', { class: 'apunte' }, h('h3', {}, 'Qué es real y qué no'), h('p', {}, 'Las fórmulas de potencia, inundación, estabilidad y crecimiento del fuego son las de verdad, simplificadas. Los números del buque son inventados, y no se simula ningún combate.')),
  ];

  return {
    entrar() { zonaInst.hidden = !sim; app.margen(); if (sim) { app.efectos.poner(sim.estado); refrescar(true); } else { pintarRiel(true); poner($('panel'), presentacion()); } poner($('riel'), riel); },
    salir() { zonaInst.hidden = true; app.margen(); consola.alternar(false); app.efectos.poner(null); app.exp.estados = null; app.marcas.poner([]); app.exp.pintar(); },
    elegir(id) { if (!sim) { if (id) cargar('calma'); else { poner($('panel'), presentacion()); return; } } if (id) { poner($('panel'), fichaEstado(id)); $('panel').scrollTop = 0; } else firma = ''; refrescar(true); },
    averiar(id) { if (!sim || esc.id !== 'calma' || final) cargar('calma'); pausa = false; sim.orden('averiar', { id }); },
    cargar, consola, refrescar: () => refrescar(true), get sim() { return sim; }, alternarPausa() { if (sim && !final) { pausa = !pausa; instrumentos(); } },
  };
}
