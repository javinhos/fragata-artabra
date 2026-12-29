// Motor de la simulación. No sabe nada de 3D ni de páginas web: por eso se puede
// probar solo (npm test) y ejecutar en la terminal (npm run simular).
//
//   const sim = new Simulacion({ semilla: 7 });
//   sim.orden('velocidad', { nudos: 20 });
//   sim.avanzar(60);            // un minuto de barco
//   sim.estado                  // todo lo que pasa, en un objeto normal
//
// Orden de cada paso (de un segundo): equipos → fuego → agua → daños → propulsión pide →
// electricidad reparte → frío → servicios → red → propulsión mueve → indicadores.

import { PIEZAS, PIEZA } from '../datos/piezas.js';
import { LOCAL, LOCALES, CUBIERTAS } from '../datos/locales.js';
import { P } from './parametros.js';
import { crearAzar } from './azar.js';
import { crearElectrica, pasoElectrica, arrancarOtro, impedimento, GENERADORES } from './electrica.js';
import { crearPropulsion, pedirPotencia, pasoPropulsion, VELOCIDAD_MAXIMA } from './propulsion.js';
import { crearFlotacion, pasoFlotacion, abrirBrecha } from './flotabilidad.js';
import { crearFuego, pasoFuego, prender, CON_CO2 } from './incendio.js';
import { crearFrio, pasoFrio } from './frio.js';
import { crearRastro } from './registros.js';
import { crearRed, pasoRed, activo, ENLACES, NODO, SEGMENTOS } from './red.js';

const PASO = 1; // s

// Capacidades del buque: lo que le importa al comandante, medido con las piezas que lo hacen posible.
export const CAPACIDADES = {
  navegar:   { nombre: 'Navegar',   piezas: ['helices', 'timones', 'puente', 'radar-nav'] },
  ver:       { nombre: 'Vigilar',   piezas: ['radar-aire', 'optronico', 'escucha', 'identificacion', 'sonar-casco', 'sonar-remolcado'] },
  hablar:    { nombre: 'Comunicar', piezas: ['radios', 'satelite'] },
  mandar:    { nombre: 'Mandar',    piezas: ['cic', 'central-plataforma', 'servidores-proa', 'servidores-popa'] },
  protegerse:{ nombre: 'Protegerse',piezas: ['bombas-incendio', 'niebla', 'bombas-achique', 'ventilacion'] },
  vivir:     { nombre: 'Vivir',     piezas: ['alojamientos', 'cocina', 'potabilizadora', 'enfermeria'] },
};

export class Simulacion {
  constructor({ semilla = 1, alAvisar = null } = {}) {
    this.azar = crearAzar(semilla);
    this.alAvisar = alAvisar;
    this.reiniciar();
  }

  reiniciar() {
    this.estado = {
      tiempo: 0,
      automatico: true,
      danos: {},                                   // id de pieza -> motivo de la avería
      servicios: Object.fromEntries(PIEZAS.map(p => [p.id, 'bien'])), // bien | tocado | caido
      motivos: {},                                 // id de pieza -> por qué no funciona
      electrica: crearElectrica(),
      propulsion: crearPropulsion(),
      flotacion: crearFlotacion(),
      fuego: crearFuego(),
      frio: crearFrio(),
      red: crearRed(),
      equipos: [
        { id: 1, nombre: 'Equipo de proa',   estado: 'libre', t: 0, tarea: null },
        { id: 2, nombre: 'Equipo de centro', estado: 'libre', t: 0, tarea: null },
        { id: 3, nombre: 'Equipo de popa',   estado: 'libre', t: 0, tarea: null },
      ],
      co2: P.fuego.descargasCo2,
      capacidades: Object.fromEntries(Object.keys(CAPACIDADES).map(k => [k, 1])),
      peor: { capacidad: 1, escora: 0, agua: 0, temp: 0, locales: 0 },
      sucesos: [],
      guion: [],                                   // sucesos programados por el escenario
      historia: [],                                // una muestra cada 5 s, para el gráfico final
    };
    this.silencio = true;
    for (let i = 0; i < 5; i++) this.paso(PASO);    // asienta los valores iniciales
    this.silencio = false;
    this.estado.tiempo = 0;
    this.estado.sucesos = [];
  }

  avisar(tono, texto, pieza = null, local = null) {
    if (this.silencio) return;
    const s = { t: this.estado.tiempo, tono, texto, pieza, local };
    this.estado.sucesos.push(s);
    if (this.estado.sucesos.length > 400) this.estado.sucesos.shift();
    this.alAvisar?.(s);
  }

  avanzar(segundos) {
    for (let i = 0; i < Math.round(segundos / PASO); i++) this.paso(PASO);
  }

  paso(dt) {
    const e = this.estado;
    e.tiempo += dt;
    while (e.guion.length && e.guion[0].t <= e.tiempo) this.suceso(e.guion.shift());
    this.pasoEquipos(dt);
    pasoFuego(this, dt);
    pasoFlotacion(this, dt);
    this.danosPorEntorno();
    pedirPotencia(this, dt);
    pasoElectrica(this, dt);
    pasoFrio(this, dt);
    this.calcularServicios();
    pasoRed(this, dt);
    pasoPropulsion(this, dt);
    this.indicadores();
  }

  // ── Equipos de reparaciones ────────────────────────────────────────────────
  // Equipos que ya están trabajando en un local que cumpla la condición.
  equiposEn(cumple, tipo = null, objetivo = null) {
    return this.estado.equipos.filter(q => q.estado === 'trabajando' && q.tarea && cumple(LOCAL[q.tarea.local]) &&
      (!tipo || q.tarea.tipo === tipo) && (!objetivo || q.tarea.objetivo === objetivo));
  }

  pasoEquipos(dt) {
    const e = this.estado;
    for (const q of e.equipos) {
      if (q.estado === 'libre') continue;
      q.t += dt;
      if (q.estado === 'en camino' && q.t >= P.equipos.traslado) {
        q.estado = 'trabajando'; q.t = 0;
        this.avisar('info', `${q.nombre} llega a ${LOCAL[q.tarea.local].nombre.toLowerCase()}.`, 'trozos', q.tarea.local);
      }
      if (q.estado !== 'trabajando') continue;
      const { tipo, local, objetivo } = q.tarea;
      if (tipo === 'fuego' && !e.fuego[local].arde) this.liberar(q);
      if (tipo === 'taponar') {
        const c = e.flotacion.comps[LOCAL[local].comp];
        if (c.brecha === 0) { if (c.agua < 2) this.liberar(q); }
        else if ((c.brecha > 0.005 || !c.taponado) && (c.tapon = (c.tapon ?? 0) + dt) >= P.equipos.taponar) {
          c.brecha *= 1 - P.equipos.eficaciaTapon; c.taponado = true; c.tapon = 0;
          this.avisar('bien', `Vía de agua taponada en ${LOCAL[local].nombre.toLowerCase()}. Entra ya muy poca.`, 'trozos', local);
        }
        else if (c.taponado && c.agua < 2) { c.brecha = 0; c.taponado = false; this.avisar('bien', `Compartimento ${LOCAL[local].comp} seco y sellado.`, 'trozos', local); this.liberar(q); }
      }
      if (tipo === 'reparar' && q.t >= P.equipos.reparar) {
        delete e.danos[objetivo];
        if (objetivo === 'anillo') for (const x of ENLACES) e.red.enlaces[x.id] = true;
        this.avisar('bien', `Reparado: ${PIEZA[objetivo].nombre.toLowerCase()}.`, objetivo, local);
        this.liberar(q);
      }
      if (tipo === 'limpiar' && e.red.segmentos[objetivo].infectados === 0) this.liberar(q);
    }
  }
  liberar(q) { q.estado = 'libre'; q.t = 0; q.tarea = null; }

  // ── Averías que causan el calor y el agua ──────────────────────────────────
  localPerdido(id) {
    const l = LOCAL[id], f = this.estado.fuego[id];
    if (!l) return false;
    if (f.temp > P.fuego.danoElectronica + 15) return true;
    if (!l.comp) return false;
    const nivel = this.estado.flotacion.comps[l.comp].nivel;
    return nivel > l.y0 + 1.2;
  }

  danosPorEntorno() {
    const e = this.estado;
    for (const p of PIEZAS) {
      if (e.danos[p.id] || !p.local || p.enExterior) continue;
      const l = LOCAL[p.local], f = e.fuego[p.local];
      const aguanta = l.tipo === 'maquinas' || l.tipo === 'auxiliar' ? P.fuego.danoMaquina : P.fuego.danoElectronica;
      if (f.temp > aguanta) this.romper(p.id, 'Fuera de servicio por el fuego.', p.local);
      else if (l.comp && p.id !== 'trozos' && p.id !== 'ancla') {
        const nivel = e.flotacion.comps[l.comp].nivel;
        if (nivel > l.y0 + 1.2 && l.y1 - l.y0 > 0) this.romper(p.id, 'Está bajo el agua.', p.local);
      }
    }
    for (const x of ENLACES) {
      const a = NODO[x.a].local, b = NODO[x.b].local;
      if (e.red.enlaces[x.id] && (e.fuego[a].temp > 220 || e.fuego[b].temp > 220)) {
        e.red.enlaces[x.id] = false;
        this.avisar('aviso', `El fuego corta la fibra entre ${NODO[x.a].nombre} y ${NODO[x.b].nombre}.`, 'anillo');
      }
    }
  }

  romper(id, motivo = 'Avería.', local = null) {
    if (this.estado.danos[id]) return;
    this.estado.danos[id] = motivo;
    this.avisar('mal', `${PIEZA[id].nombre}: ${motivo.charAt(0).toLowerCase()}${motivo.slice(1)}`, id, local);
  }

  // ── Averías en cadena ──────────────────────────────────────────────────────
  // Repite el cálculo hasta que nada cambia: si A tumba a B y B tumba a C, C cae en este mismo paso.
  calcularServicios() {
    const e = this.estado, s = {}, m = {};
    for (const p of PIEZAS) { s[p.id] = 'bien'; }
    for (let vuelta = 0; vuelta < 8; vuelta++) {
      let cambia = false;
      for (const p of PIEZAS) {
        const r = this.evaluar(p, s);
        if (r.estado !== s[p.id]) { s[p.id] = r.estado; cambia = true; }
        m[p.id] = r.motivo;
      }
      if (!cambia) break;
    }
    e.servicios = s; e.motivos = m;
  }

  evaluar(p, s) {
    const e = this.estado, n = p.necesita, caido = motivo => ({ estado: 'caido', motivo });
    if (e.danos[p.id]) return caido(e.danos[p.id]);
    if (p.id.startsWith('generador-')) {
      const freno = impedimento(this); if (freno) return caido(freno);
      return { estado: 'bien', motivo: e.electrica.generadores[p.id].estado === 'parado' ? 'Parado y listo para arrancar.' : null };
    }
    if (p.id.startsWith('cuadro-')) return e.electrica.vivo[p.id.slice(7)] ? OK : caido('No recibe corriente de ningún generador.');
    if (p.id === 'baterias') return e.electrica.saiKwh <= 0 ? caido('Agotadas.') : OK;
    if (p.id === 'anillo') {
      const rotos = ENLACES.filter(x => !activo(e.red, x.id)).length;
      return e.red.grupos > 1 ? { estado: 'tocado', motivo: 'Está partido: hay zonas que no se ven entre sí.' }
        : rotos ? { estado: 'tocado', motivo: `Tiene ${rotos === 1 ? 'un tramo cortado' : rotos + ' tramos cortados'}, pero los datos dan la vuelta por el otro lado.` } : OK;
    }
    if (p.id === 'co2' && e.co2 === 0) return caido('Ya se han usado las dos descargas.');
    if (!n) return OK;

    const falta = n.todas?.find(x => s[x] === 'caido');
    if (falta) return caido(`Depende de: ${PIEZA[falta].nombre.toLowerCase()}, que no funciona.`);
    if (n.alguna && n.alguna.every(x => s[x] === 'caido')) return caido(`Necesita al menos uno de estos y no queda ninguno: ${n.alguna.map(x => PIEZA[x].nombre.toLowerCase()).join(', ')}.`);
    if (n.kw && !e.electrica.alimentadas[p.id]) return caido(e.electrica.cortadas[p.id] ? 'Cortada para ahorrar electricidad.' : 'Sin electricidad.');
    if (p.id.startsWith('motor-') && !(e.electrica.vivo.proa || e.electrica.vivo.popa)) return caido('Sin electricidad.');
    if (n.frio && p.local && e.frio.salas[p.local]?.apagada) return caido('Apagada por exceso de calor: no llega agua fría.');
    if (p.id === 'radar-aire' && e.frio.salas.comunicaciones.apagada) return caido('Apagado por exceso de calor: no llega agua fría.');

    // La red: sin ella un equipo de mando no sirve; uno de máquinas se puede llevar a mano.
    if (n.red) {
      const seg = e.red.segmentos[n.red];
      const conectado = e.red.llega[n.nodo] !== false;
      if (!conectado || !seg.fiable) {
        const motivo = !conectado ? 'Sin conexión con los servidores.' : seg.aislado ? `La red de ${SEGMENTOS[n.red].nombre.toLowerCase()} está aislada.` : `La red de ${SEGMENTOS[n.red].nombre.toLowerCase()} está infectada.`;
        const imprescindible = n.red === 'mando' || p.id === 'central-plataforma';
        return imprescindible ? caido(motivo) : { estado: 'tocado', motivo: motivo + ' Se maneja a mano.' };
      }
    }
    if (n.sai && e.electrica.alimentadas[p.id] === 'sai') return { estado: 'tocado', motivo: 'Funciona con baterías.' };
    if (n.alguna && n.alguna.length > 1 && n.alguna.some(x => s[x] === 'caido')) return { estado: 'tocado', motivo: `Ha perdido un respaldo: ${PIEZA[n.alguna.find(x => s[x] === 'caido')].nombre.toLowerCase()}.` };
    if (n.doble && n.kw && e.electrica.alimentadas[p.id] !== n.cuadro) return { estado: 'tocado', motivo: `Alimentada por el cuadro de ${e.electrica.alimentadas[p.id]}, su reserva.` };
    return OK;
  }

  indicadores() {
    const e = this.estado;
    for (const [k, c] of Object.entries(CAPACIDADES)) {
      e.capacidades[k] = c.piezas.reduce((a, id) => a + (e.servicios[id] === 'bien' ? 1 : e.servicios[id] === 'tocado' ? 0.75 : 0), 0) / c.piezas.length;
    }
    const v = Object.values(e.capacidades);
    e.general = v.reduce((a, b) => a + b, 0) / v.length;
    e.peor.capacidad = Math.min(e.peor.capacidad, e.general);
    e.peor.escora = Math.max(e.peor.escora, Math.abs(e.flotacion.escora));
    e.peor.agua = Math.max(e.peor.agua, e.flotacion.aguaTotal);
    if (e.tiempo % 5 === 0 && !this.silencio && e.historia.length < 2000) e.historia.push([e.tiempo, Math.round(e.general * 1000) / 10]);
    e.peor.temp = Math.max(e.peor.temp, ...LOCALES.map(l => e.fuego[l.id].temp));
  }

  // ¿Se puede entrar a reparar en un local?
  puedeEntrar(id) {
    const f = this.estado.fuego[id], l = LOCAL[id], c = this.estado.flotacion.comps[l.comp], no = motivo => ({ ok: false, motivo });
    if (f.arde) return no('Primero hay que apagar el fuego de ese local.');
    if (f.temp > 90) return no('El local sigue demasiado caliente para entrar.');
    if (c && c.nivel > l.y0 + 0.8) return no('El local está inundado. Primero hay que achicar.');
    return { ok: true };
  }

  // ── Órdenes: lo único que puede tocar quien juega ──────────────────────────
  // Devuelve { ok, motivo }. Si no se puede, explica por qué.
  orden(tipo, a = {}) {
    const e = this.estado, no = motivo => ({ ok: false, motivo }), si = { ok: true };
    const g = e.electrica.generadores;
    switch (tipo) {
      case 'velocidad': if (!Number.isFinite(a.nudos)) return no('La velocidad tiene que ser un número.'); e.propulsion.orden = Math.max(0, Math.min(Math.floor(VELOCIDAD_MAXIMA), a.nudos)); return si;
      case 'rumbo': if (!Number.isFinite(a.grados)) return no('El rumbo tiene que ser un número.'); e.propulsion.ordenRumbo = ((a.grados % 360) + 360) % 360; return si;
      case 'automatico': e.automatico = a.valor; this.avisar('info', a.valor ? 'Automático conectado.' : 'Automático desconectado: ahora mandas tú.', 'central-plataforma'); return si;
      case 'arrancar-generador': {
        const s = g[a.id];
        if (s.estado === 'averiado') return no('Está averiado. Hay que repararlo antes.');
        if (s.estado !== 'parado') return no('Ya está en marcha.');
        const freno = impedimento(this); if (freno) return no(freno);
        s.estado = 'arrancando'; s.t = 0; this.avisar('info', `Arrancando ${PIEZA[a.id].nombre.toLowerCase()}.`, a.id); return si;
      }
      case 'parar-generador': {
        const s = g[a.id];
        if (s.estado !== 'en-linea' && s.estado !== 'arrancando') return no('No está en marcha.');
        s.estado = 'parado'; s.t = 0; this.avisar('info', `${PIEZA[a.id].nombre} parado.`, a.id); return si;
      }
      case 'acoplamiento': e.electrica.acoplado = a.valor; this.avisar('info', a.valor ? 'Cuadros de proa y popa unidos.' : 'Cuadros separados: cada mitad va por su cuenta.', 'cuadro-proa'); return si;
      case 'puertas': e.flotacion.puertas = a.valor; this.avisar(a.valor === 'cerradas' ? 'bien' : 'aviso', a.valor === 'cerradas' ? 'Puertas estancas cerradas.' : 'Puertas estancas abiertas.', 'mamparos'); return si;
      case 'segmentacion': e.red.segmentada = a.valor; this.avisar(a.valor ? 'bien' : 'aviso', a.valor ? 'Segmentación de red activada.' : 'Segmentación de red desactivada: todo ve a todo.', 'cortafuegos'); return si;
      case 'aislar': {
        const s = e.red.segmentos[a.segmento]; s.aislado = a.valor;
        this.avisar('info', a.valor ? `Red de ${SEGMENTOS[a.segmento].nombre.toLowerCase()} aislada.` : `Red de ${SEGMENTOS[a.segmento].nombre.toLowerCase()} conectada de nuevo.`, 'cortafuegos'); return si;
      }
      case 'tramo': {
        if (!ENLACES.some(x => x.id === a.id)) return no('Ese tramo no existe.');
        if (a.valor) delete e.red.apagados[a.id]; else e.red.apagados[a.id] = true;
        this.avisar('info', `Tramo de fibra ${a.id} ${a.valor ? 'abierto' : 'cerrado'} desde la consola.`, 'anillo'); return si;
      }
      case 'cuarentena': {
        const r = e.red.rastro;
        if (!r) return no('Ahora mismo no hay ningún equipo bajo sospecha.');
        if (r.aislado) return no('Ese equipo ya está en cuarentena.');
        if (!r.ips.includes(a.ip)) return no(`No hay ningún equipo de administración con la dirección ${a.ip || 'vacía'}.`);
        if (a.ip !== r.culpable) { r.errores++; this.avisar('mal', `${a.ip} estaba limpio: has dejado sin red a alguien que trabajaba.`, 'cortafuegos'); return si; }
        r.aislado = a.ip; e.red.segmentos.administracion.infectados = Math.max(0, e.red.segmentos.administracion.infectados - 1);
        this.avisar('bien', `${a.ip} en cuarentena. Era el que llamaba a las puertas de la red de plataforma.`, 'cortafuegos'); return si;
      }
      case 'niebla': {
        if (e.servicios.niebla === 'caido') return no('Sin presión: las bombas contraincendios no funcionan.');
        e.fuego[a.local].niebla = a.valor; this.avisar('info', a.valor ? `Niebla abierta en ${LOCAL[a.local].nombre.toLowerCase()}.` : 'Niebla cerrada.', 'niebla', a.local); return si;
      }
      case 'co2': {
        const f = e.fuego[a.local];
        if (!CON_CO2.includes(a.local)) return no('Solo hay CO₂ en las cámaras de máquinas.');
        if (e.co2 <= 0) return no('No quedan descargas.');
        if (f.co2 !== 0) return no('Ya se ha ordenado.');
        if (e.danos.co2) return no('El sistema de CO₂ está averiado.');
        if (e.equipos.some(q => q.tarea?.local === a.local)) return no('Hay un equipo dentro o de camino. Retíralo antes: el CO₂ también asfixia a las personas.');
        e.co2--; f.co2 = P.fuego.avisoCo2; this.avisar('aviso', `Alarma de CO₂ en ${LOCAL[a.local].nombre.toLowerCase()}: evacuando, 30 segundos.`, 'co2', a.local); return si;
      }
      case 'enviar': {
        const q = a.equipo ? e.equipos.find(x => x.id === a.equipo) : e.equipos.find(x => x.estado === 'libre');
        if (!q) return no('No queda ningún equipo libre.');
        const f = e.fuego[a.local];
        if (f && f.co2 !== 0 && LOCAL[a.local].tipo === 'maquinas' && a.tipo !== 'limpiar') {
          if (f.arde || f.co2 > 0) return no('El local está inundado de CO₂. Espera a que se apague.');
        }
        if (a.tipo === 'fuego' && !f.arde) return no('Ahí no hay fuego.');
        const inundado = e.flotacion.comps[LOCAL[a.local].comp];
        if (a.tipo === 'taponar' && !(inundado?.brecha > 0 || inundado?.agua > 2)) return no('Ahí no hay ninguna vía de agua.');
        if (a.tipo === 'reparar') {
          if (!e.danos[a.objetivo] && !(a.objetivo === 'anillo' && ENLACES.some(x => !e.red.enlaces[x.id]))) return no('No está averiado.');
          const r = this.puedeEntrar(a.local); if (!r.ok) return r;
        }
        if (f?.co2 === -1) f.co2 = 0; // apagado: se ventila y se puede entrar
        q.estado = 'en camino'; q.t = 0; q.tarea = { tipo: a.tipo, local: a.local, objetivo: a.objetivo ?? null };
        this.avisar('info', `${q.nombre} sale hacia ${LOCAL[a.local].nombre.toLowerCase()}.`, 'trozos', a.local); return si;
      }
      case 'retirar': {
        const q = e.equipos.find(x => x.id === a.equipo);
        if (q.estado === 'libre') return no('Ya está libre.');
        this.liberar(q); this.avisar('info', `${q.nombre} se retira.`, 'trozos'); return si;
      }
      // Averías a propósito, para probar qué depende de qué
      case 'averiar': this.romper(a.id, 'Averiada a propósito para la prueba.'); if (a.id === 'anillo') { delete e.danos.anillo; this.suceso({ tipo: 'fibra', enlaces: ['f2', 'f4'] }); } return si;
      case 'arreglar': delete e.danos[a.id]; if (a.id === 'anillo') for (const x of ENLACES) e.red.enlaces[x.id] = true;
        this.avisar('bien', `${PIEZA[a.id].nombre}: reparación inmediata.`, a.id); return si;
      default: return no('Orden desconocida: ' + tipo);
    }
  }

  // ── Sucesos: lo que provoca un escenario ───────────────────────────────────
  suceso(s) {
    switch (s.tipo) {
      case 'fuego': return prender(this, s.local, s.q);
      case 'brecha':
        abrirBrecha(this, s.comp, s.area, s.y, s.lado);
        return this.avisar('mal', `Vía de agua en el compartimento ${s.comp}.`, 'casco', LOCALES.filter(l => l.comp === s.comp).at(-1).id);
      case 'averia': return this.romper(s.id, s.motivo ?? 'Avería.', PIEZA[s.id].local);
      case 'fibra':
        for (const id of s.enlaces) {
          if (!this.estado.red.enlaces[id]) continue;
          this.estado.red.enlaces[id] = false;
          const x = ENLACES.find(y => y.id === id);
          this.avisar('aviso', `Fibra cortada entre ${NODO[x.a].nombre} y ${NODO[x.b].nombre}.`, 'anillo');
        }
        return;
      case 'rastro':
        this.estado.red.rastro = crearRastro(this.azar);
        return this.avisar('aviso', 'El cortafuegos ha bloqueado llamadas extrañas desde la red de administración.', 'cortafuegos');
      case 'rastro-crece': // si nadie lo ha encontrado, empieza a contagiar
        if (!this.estado.red.rastro.aislado) this.suceso({ tipo: 'intrusion', segmento: 'administracion' });
        return;
      case 'intrusion':
        this.estado.red.segmentos[s.segmento].infectados = Math.max(1, this.estado.red.segmentos[s.segmento].infectados);
        return;
      case 'orden': return this.orden(s.orden, s.datos);
      case 'mensaje': return this.avisar(s.tono ?? 'info', s.texto, s.pieza ?? null, s.local ?? null);
      default: throw new Error('Suceso desconocido: ' + s.tipo);
    }
  }

  cargarEscenario(esc, { semilla = null } = {}) {
    if (semilla != null) this.azar = crearAzar(semilla);
    this.reiniciar();
    this.escenario = esc;
    this.silencio = true;
    for (const o of esc.preparar ?? []) this.suceso(o);
    this.avanzar(esc.asentar ?? 0);
    this.silencio = false;
    this.estado.tiempo = 0; this.estado.sucesos = []; this.estado.historia = [];
    this.estado.peor = { capacidad: 1, escora: 0, agua: 0, temp: 0, locales: 0 };
    this.estado.guion = [...(typeof esc.guion === 'function' ? esc.guion(this.azar) : esc.guion)].sort((a, b) => a.t - b.t).map(x => ({ ...x }));
  }

  // 'en curso' | 'logrado' | 'fallado' (la meta ya no se puede cumplir) | 'perdido' (el buque)
  resultado() {
    if (this.estado.flotacion.perdido) return 'perdido';
    const esc = this.escenario;
    if (!esc?.objetivo) return 'en curso';
    if (esc.fallo?.si(this.estado)) return 'fallado';
    return (this.estado.guion.length === 0 || (esc.id === 'rastro' && this.estado.red.rastro?.aislado)) && this.estado.tiempo > (esc.minimo ?? 60) && esc.objetivo(this.estado) ? 'logrado' : 'en curso';
  }
}

const OK = Object.freeze({ estado: 'bien', motivo: null });
export { GENERADORES, arrancarOtro, CUBIERTAS };
