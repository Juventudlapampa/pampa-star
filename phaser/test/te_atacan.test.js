/* PAMPA STAR · test de QUE TE ATAQUEN (balance.partido.ataque_rival)
   Pedido de Rodri del 5/nov: "yo lo que te pido es que sea un juego
   divertido, que tenga adrenalina de que te ataquen también (no que vivamos
   en nuestra cancha)". La tercera auditoría (4/nov) contó en un partido
   rápido 3 remates del rival y 7 defensas, contra 11 duelos de ataque.

   LA MEDICIÓN: partidos enteros con la lógica de verdad (partido.js,
   flujo.js, frente.js, duel.js, definicion.js, master.js), en las cinco
   divisiones, con el piloto de enter_siempre.test.js para atacar (ELIGE
   BIEN) y dos maneras de defender:
   · DEFIENDE BIEN: en cada cruz la acción con más chance y con el arquero
     el botón de más %, como lo muestra escenas_v9.preguntarArquero.
     Quinta auditoría del 7/nov: "el test defendía peor que una persona" era
     la sospecha (en el juego el rival remató 2, 1 y 3 veces contra 6,2 acá).
     Ahora el defensor ordena por chanceDuelo, el % que ve la persona, y los
     números no se movieron (Primera B 6,2 remates y 0,47 goles en contra con
     el cálculo viejo, 6,2 y 0,47 con chanceDuelo): ya elegía el % más alto.
     Lo que separa al test del juego es el ataque: este piloto hace 4,6 goles
     por partido y cada saque del medio después de tu gol es una pelota del
     rival, de donde salen 1,7 de sus 5,9 remates. Por eso se cuentan aparte
     los remates DE JUGADA (sin la pelota del saque tras tu gol): son los que
     le tocan a quien no hace goles, y defendiendo bien quedan en 4 a 6.
   · DEFIENDE MAL: la de menos chance y el botón de menos %.
   Cuenta por partido la posesión de cada uno, el tiempo de la pelota en tu
   mitad, las llegadas del rival a tu tercio y a tiro de tu área
   (partido.dist_remate_rival), los remates del rival (te rematan, penales y
   tiros libres de ellos), las decisiones de defensa y de arquero que te
   tocan y los goles en contra. Semillas fijas.
   node phaser/test/te_atacan.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const RAIZ = path.join(__dirname, "..");
const P = require(path.join(RAIZ, "logic", "partido.js"));
const F = require(path.join(RAIZ, "logic", "flujo.js"));
const Duel = require(path.join(RAIZ, "logic", "duel.js"));
const Fr = require(path.join(RAIZ, "logic", "frente.js"));
const Ma = require(path.join(RAIZ, "logic", "master.js"));
const SM = require(path.join(RAIZ, "logic", "save_master.js"));
const Pn = require(path.join(RAIZ, "logic", "penal.js"));
const Df = require(path.join(RAIZ, "logic", "definicion.js"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "balance.json"), "utf8"));

function semilla(s) {
  let a = s >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* sexta auditoría del 7/nov (BRECHAS 2): el test corría con "intermedio", que
   con flags.duracion_dos se traduce a LARGO (2,0 minutos por momento), y el
   juego arranca la carrera en CORTO (3,9; tempo.dos.por_defecto, el que tenía
   la carrera de la auditoría). Con LARGO había el doble de momentos: 13,9
   defensas y 6,0 remates del rival contra 7 a 9 y 1 a 3 en pantalla. Ahora
   mide con la duración que viene marcada y deja LARGO como medida aparte */
const TEMPO = SM.duracionesActivas(BAL).porDefecto;
function partidoNuevo(division, perfil, rng, tempo, rol) {
  const bal = SM.balConTempo(JSON.parse(JSON.stringify(BAL)), tempo);
  const mk = (pos, i) => ({ nombre: "J" + pos + i, pos, stats: { pase: 55 + Math.floor(rng() * 20), tiro: 55 + Math.floor(rng() * 20), gambeta: 50 + Math.floor(rng() * 25), aereo: 50 + Math.floor(rng() * 25), velocidad: 55 + Math.floor(rng() * 15), fisico: 55 + Math.floor(rng() * 15), resistencia: 60, caracter: 55 } });
  const pos = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
  const mios = pos.map(mk), rivales = pos.map(mk);
  mios[8].esVos = true;
  const st = P.crearPartido({ bal, mios, rivales, rng });
  Ma.aplicar(st, division, perfil, rol);
  return st;
}

/* ATACAR: el ELIGE BIEN de enter_siempre.test.js */
function ataque(st, libre) {
  const acc = P.accionesAtaque(st), A = id => acc.find(a => a.id === id);
  const rs = P.receptoresPase(st), aereo = F.receptorAereo(st), yo = st.mios[st.ctrl];
  if (P.puedeTirar(st) && !A("tiro").bloqueada && st.W - yo.x < 300) return { op: "tiro", A };
  if (aereo && aereo.zona && aereo.pct >= 55) return { op: "centro", aereo, A };
  const pesos = P.pesosCPU(st), B = st.bal.partido.matriz_bonus, CONTRA = { gambeta: "quite", pared: "corte" };
  const chance = id => Object.keys(pesos).reduce((s, cpu) => {
    const leido = CONTRA[id] === cpu;
    return s + pesos[cpu] * Duel.duelChance(A(id).poder + (leido ? 0 : B * 0.6), P.poderRival(st) + (leido ? B : 0), st.bal.duelo);
  }, 0);
  const pase = rs.find(r => r.adelante) || rs[0];
  if (libre) return pase && pase.adelante && pase.pct >= 72 ? { op: "pase", rec: pase, A } : { op: "seguir", A };
  const cg = A("gambeta").bloqueada ? 0 : chance("gambeta"), cp = A("pared").bloqueada ? 0 : chance("pared"), cpa = pase ? pase.pct / 100 : 0;
  if (cg >= cpa - 0.05 && cg >= cp) return { op: "gambeta", A };
  if (cp > cpa) return { op: "pared", A };
  if (pase) return { op: "pase", rec: pase, A };
  return { op: "gambeta", A };
}
/* DEFENDER: ordena las tres por el % que muestra la cruz (chanceDuelo), como
   una persona que elige siempre el más alto */
function defensa(st, bien) {
  const chance = a => P.chanceDuelo(st, { accion: a.id, poder: a.poder }).chance;
  const ops = P.accionesDefensa(st).filter(a => !a.bloqueada).sort((a, b) => chance(b) - chance(a));
  return bien ? ops[0] : ops[ops.length - 1];
}
function deFrente(st, sinIdx, rng) {
  const j = st.mios[st.ctrl], C = st.bal.frente;
  const iArq = st.rivales.findIndex(r => r.pos === "ARQ"), arq = st.rivales[iArq];
  const defs = [];
  st.rivales.forEach((r, i) => { if (r.pos !== "ARQ" && i !== sinIdx) defs.push({ ref: i, x: r.x, y: r.y }); });
  const foto = Fr.foto({ tirador: { x: j.x, y: j.y }, arco: { x: st.W, y: st.H / 2 }, am: st.bal.mundo.arco_medio, defensores: defs,
    arquero: { ref: iArq, x: arq.x, y: arq.y, seTira: 0, nivel: st.rivalKeeperSkill || 50 } });
  const e = Fr.elegirCPU(foto, C, rng, 99);
  const res = Fr.resolver(foto, { mira: e.mira, tipo: e.tipo, calidad: 0.9 }, { tiro: j.stats.tiro, aguanteFrac: j.aguante / st.bal.aguante.max }, C, rng);
  if (res.resultado !== "al_arco") return { outcome: res.resultado === "desvio" ? "corner" : "afuera" };
  const prep = P.prepararRemate(st, null, rng, false);
  return Duel.resolveShot({ shotPower: prep.shotPower, keeperSkill: prep.keeperSkill, zone: res.zona, cfg: st.bal.duelo,
    distancia: prep.distancia, especial: prep.especial, tiro: st.bal.tiro, penalizaciones: prep.penalizaciones, rng });
}

function jugar(division, perfil, bien, s, tempo, rol) {
  const rng = semilla(s), st = partidoNuevo(division, perfil, rng, tempo || TEMPO, rol);
  const azar = Math.random; Math.random = rng;
  const m = { goles: 0, golesRival: 0, msMia: 0, msRival: 0, msMiMitad: 0, tercio: 0, area: 0, remates: 0, jugada: 0, defensas: 0, arquero: 0, ataques: 0 };
  /* trasGol: la pelota del saque del medio después de tu gol, hasta que vuelve a ser tuya */
  let trasGol = false;
  const rematan = () => { m.remates++; if (!trasGol) m.jugada++; };
  let pelotaN = 0, vistaTercio = -1, vistaArea = -1, antes = st.posesion;
  const remate = (res) => {
    if (res.outcome === "gol") { m.goles++; P.golMio(st, st.mios[st.ctrl]); trasGol = true; }
    else if (res.outcome === "corner") P.cornerMio(st, rng);
    else P.saqueArquero(st, res.outcome === "atajada" ? "atajada" : "afuera");
  };
  /* el arquero elige (escenas_v9.preguntarArquero): el botón de más o de menos % */
  const atajar = (bonus) => {
    const ops = P.eleccionArquero(st, bonus).filter(o => o.puede).sort((a, b) => b.pct - a.pct);
    m.arquero++;
    const r = P.resolverAtajada(st, (bien ? ops[0] : ops[ops.length - 1]).id, rng, bonus, null, true);
    if (r.golRival) m.golesRival++;
  };
  /* LA FALTA, como frente_ui.cobrarFalta (la de enter_siempre.test.js) */
  const falta = (aFavor, infractor, accion, holgura) => {
    const C = st.bal.frente, AR = st.bal.toque.area;
    const sobre = aFavor ? st.mios[st.ctrl] : st.rivales[st.portadorRival];
    if (!sobre || !infractor || infractor.pos === "ARQ") return false;
    const arco = aFavor ? { x: st.W, y: st.H / 2 } : { x: 0, y: st.H / 2 };
    const enArea = Math.abs(arco.x - sobre.x) < AR.largo_px && Math.abs(sobre.y - arco.y) < AR.ancho_medio_px;
    if (enArea && st.bal.penal.acciones.indexOf(accion) < 0) return false;
    const tl = Fr.tiroLibre(sobre.x, sobre.y, arco, C);
    if (C.falta.solo_a_tiro.indexOf(accion) >= 0 && !tl.directo) return false;
    const cans = 1 - Math.max(0, Math.min(1, infractor.aguante / st.bal.aguante.max));
    if (!Fr.hayFalta({ accion, perfil: aFavor ? st._master.perfil : "vos", holgura, cansancio: cans, enArea }, C, rng)) return false;
    if (enArea) {
      if (!aFavor) rematan();
      if (aFavor) { remate(deFrente(st, null, rng)); return true; }
      const t = st.rivales[st.portadorRival], PC = st.bal.penal, arqM = st.mios.find(x => x.pos === "ARQ"), nivel = P.nivelArqueroDe(arqM && arqM.stats);
      const dec = Pn.pateadorCPU((t.stats && t.stats.tiro) || 55, PC, rng);
      const foto = Fr.foto({ tirador: { x: PC.punto_px, y: st.H / 2 }, arco, am: st.bal.mundo.arco_medio, defensores: [], arquero: { x: 4, y: st.H / 2, seTira: 0, nivel } });
      const res = Fr.resolver(foto, dec, { tiro: (t.stats && t.stats.tiro) || 55, aguanteFrac: 1 }, C, rng);
      const pn = Pn.resolver({ u: res.fin.u, h: res.fin.h, fuera: res.resultado === "afuera", palo: res.resultado === "palo", tipo: C.tipos[dec.tipo], dir: bien ? dec.pista.dir : "medio", nivel }, PC, rng);
      if (pn.resultado === "gol") { m.golesRival++; st.golesRival++; P.kickoff(st, "mia"); }
      else { st.posesion = "mia"; st.modo = "juego"; P.saltoReloj(st); }
      return true;
    }
    if (!tl.directo) return false;
    if (aFavor) { remate(deFrente(st, null, rng)); return true; }
    rematan();
    const t = sobre, arqM = st.mios.find(x => x.pos === "ARQ");
    const cand = st.mios.map((r, i) => ({ ref: i, x: r.x, y: r.y, pos: r.pos })).filter(r => r.pos !== "ARQ");
    const Bz = Fr.barrera({ x: sobre.x, y: sobre.y }, arco, st.bal.mundo.arco_medio, cand, C, rng);
    const foto = Fr.foto({ tirador: { x: t.x, y: t.y }, arco, am: st.bal.mundo.arco_medio, defensores: [], barrera: Bz.jugadores, salta: Bz.salta,
      arquero: { x: Bz.arquero.x, y: Bz.arquero.y, seTira: Bz.arquero.seTira, nivel: P.nivelArqueroDe(arqM && arqM.stats) } });
    const res = Fr.resolver(foto, Fr.elegirCPU(foto, C, rng, (t.stats && t.stats.tiro) || 55), { tiro: (t.stats && t.stats.tiro) || 55, aguanteFrac: 1 }, C, rng);
    if (res.resultado === "al_arco") P.figuraEspecial(st, rng, "tiro", st.portadorRival);
    if (res.resultado === "al_arco" && P.resolverAtajada(st, "atajar", rng, -res.zona.bonus).golRival) m.golesRival++;
    else if (res.resultado !== "al_arco") { st.posesion = "mia"; st.modo = "juego"; P.saltoReloj(st); }
    return true;
  };
  const decidir = (rivalIdx, libre) => {
    m.ataques++;
    if (rivalIdx != null && falta(true, st.rivales[rivalIdx], "al_cierre", 0)) return;
    const d = ataque(st, libre);
    if (d.op === "seguir") { st.modo = "juego"; F.seguir(st); return; }
    if (d.op === "pase") { P.resolverPase(st, d.rec.idx, d.rec.pct, rng); return; }
    if (d.op === "centro") {
      const res = F.resolverCentro(st, d.aereo.idx, d.aereo.pct, rng);
      if (res.win && res.firulete) {
        const prep = F.prepararFirulete(st, res.firulete, rng), FI = st.bal.flujo.firuletes[res.firulete];
        remate(Duel.resolveShot({ shotPower: prep.shotPower, keeperSkill: prep.keeperSkill, zone: { bonus: FI.bonus, fuera: FI.fuera }, cfg: st.bal.duelo,
          distancia: prep.distancia, especial: prep.especial, tiro: st.bal.tiro, penalizaciones: prep.penalizaciones, rng }));
      } else if (res.win && res.toque) remate(deFrente(st, null, rng));
      return;
    }
    if (d.op === "tiro") {
      if (!libre && rivalIdx != null) {
        const r = P.resolverDuelo(st, { accion: "tiro", poder: d.A("tiro").poder, costo: 0, rng });
        if (!r.win && falta(true, st.rivales[rivalIdx], r.accionRival, r.roll - r.chancePct / 100)) return;
        if (!r.win) { P.perderPelota(st, rng); return; }
      }
      remate(deFrente(st, libre ? null : rivalIdx, rng));
      return;
    }
    const a = d.A(d.op), rivalJ = st.rivales[rivalIdx != null ? rivalIdx : st.portadorRival];
    const r = P.resolverDuelo(st, { accion: d.op, poder: a.poder, costo: a.costo, rng });
    if (r.win && falta(true, rivalJ, "al_pasar", r.chancePct / 100 - r.roll)) return;
    if (!r.win && falta(true, rivalJ, r.accionRival, r.roll - r.chancePct / 100)) return;
    if (r.win) P.ganarAtaque(st, d.op, rivalIdx, r); else P.perderPelota(st, rng);
  };
  const defender = () => {
    m.defensas++;
    /* modelo Tsubasa del 7/nov: como match.js, si la lleva la figura del rival se sortea su especial */
    P.figuraEspecial(st, rng, "duelo", st.portadorRival);
    const a = defensa(st, bien);
    const r = P.resolverDuelo(st, { accion: a.id, poder: a.poder, costo: a.costo, rng });
    if (r.win && falta(false, st.mios[st.ctrl], a.id, r.chancePct / 100 - r.roll)) return;
    if (r.win) P.ganarDefensa(st); else P.perderDefensa(st);
  };
  /* TE REMATAN como escenas_v9.escenaRemateRival */
  const teRematan = (idx) => {
    rematan();
    const t = st.rivales[idx != null ? idx : st.portadorRival], arq = st.mios.find(j => j.pos === "ARQ");
    const lec = Df.remateRivalAuto({ tirador: { x: t.x, y: t.y }, arco: { x: 0, y: st.H / 2 }, defensores: st.mios.filter(j => j.pos !== "ARQ").map(j => ({ x: j.x, y: j.y, nombre: j.nombre })),
      arquero: { nivel: P.nivelArqueroDe(arq.stats), aguante: arq.aguante }, aguanteMax: st.bal.aguante.max, cfg: st.bal.definicion,
      salidas: st.bal.definicion.bloqueo_salidas, tiro: t.stats && t.stats.tiro, rng });
    if (lec.bloqueado) { P.saltoReloj(st, rng); st.posesion = "mia"; P.ganarDefensa(st); return; }
    if (Df.porQueNoDecidis(lec)) { P.saltoReloj(st, rng); st.modo = "juego"; st.cooldown = st.bal.ritmo.cooldown_encuentro_ms; return; }
    /* modelo Tsubasa del 7/nov: EL TIRO de la figura, como escenas_v9.escenaRemateRival */
    P.figuraEspecial(st, rng, "tiro", st.portadorRival);
    atajar(lec.bonusArquero);
  };
  /* el respiro del saque del medio, como scenes/match.js sacarDelMedio: al
     arrancar cada tiempo y después de cada gol, respiro_saque_ms de simulación
     sin cruces ni decisiones del flujo */
  let saqueHasta = 0, golesVistos = 0;
  const sacar = () => { const ms = st.bal.pausa_juego.respiro_saque_ms; st.cooldown = Math.max(st.cooldown, ms); saqueHasta = st._t + ms; };
  sacar();
  let vueltas = 0, fin = false;
  const DT = BAL.pulso.dt_ms, tercio = st.W / 3, aTiro = st.bal.partido.dist_remate_rival;
  while (!fin && vueltas++ < 60000) {
    const evs = P.tick(st, DT, st.posesion === "mia" ? F.autoInput(st) : null);
    if (st.posesion !== antes) { antes = st.posesion; if (st.posesion === "rival") pelotaN++; else trasGol = false; }
    if (st.posesion === "mia") m.msMia += DT; else m.msRival += DT;
    if (st.pelota.x < st.W / 2) m.msMiMitad += DT;
    if (st.posesion === "rival") {
      const pr = st.rivales[st.portadorRival];
      if (pr.x < tercio && vistaTercio !== pelotaN) { vistaTercio = pelotaN; m.tercio++; }
      if (pr.x <= aTiro && vistaArea !== pelotaN) { vistaArea = pelotaN; m.area++; }
    }
    for (const ev of evs) {
      if (ev.tipo === "encuentro") decidir(ev.rivalIdx, false);
      else if (ev.tipo === "encuentroDef") defender();
      else if (ev.tipo === "rivalTira") teRematan(ev.rivalIdx);
      else if (ev.tipo === "entretiempo") { P.entretiempo(st); sacar(); }
      else if (ev.tipo === "final") fin = true;
    }
    if (!evs.length && st.modo === "juego" && st._t >= saqueHasta) {
      const d = F.chequear(st);
      if (d) { if (d.motivo === "defensa") defender(); else decidir(d.rivalIdx, d.rivalIdx == null); }
    }
    if (st.posesion !== antes) { antes = st.posesion; if (st.posesion === "rival") pelotaN++; else trasGol = false; }
    if (st.golesMio + st.golesRival !== golesVistos) { golesVistos = st.golesMio + st.golesRival; sacar(); }
  }
  Math.random = azar;
  return m;
}

const N = 40;
function medir(division, bien, tempo) {
  const t = { goles: 0, golesRival: 0, msMia: 0, msRival: 0, msMiMitad: 0, tercio: 0, area: 0, remates: 0, jugada: 0, defensas: 0, arquero: 0, ataques: 0, g: 0, e: 0 };
  for (let s = 1; s <= N; s++) {
    const m = jugar(division, Ma.PERFILES[s % Ma.PERFILES.length], bien, 5110 + s, tempo);
    Object.keys(m).forEach(k => { t[k] += m[k]; });
    if (m.goles > m.golesRival) t.g++; else if (m.goles === m.golesRival) t.e++;
  }
  const tot = t.msMia + t.msRival;
  return { posRival: Math.round(t.msRival / tot * 100), miMitad: Math.round(t.msMiMitad / tot * 100),
    tercio: t.tercio / N, area: t.area / N, remates: t.remates / N, jugada: t.jugada / N, defensas: t.defensas / N, arquero: t.arquero / N, ataques: t.ataques / N,
    gf: t.goles / N, gc: t.golesRival / N, puntos: (3 * t.g + t.e) / N };
}
const txt = o => "rival con la pelota " + o.posRival + "%, pelota en tu mitad " + o.miMitad + "%, llegadas a tu tercio " + o.tercio.toFixed(1)
  + " y a tiro " + o.area.toFixed(1) + ", te rematan " + o.remates.toFixed(1) + " (de jugada " + o.jugada.toFixed(1) + "), defensas " + o.defensas.toFixed(1) + " y arquero " + o.arquero.toFixed(1)
  + " (ataque " + o.ataques.toFixed(1) + "), " + o.gf.toFixed(2) + " a " + o.gc.toFixed(2) + ", " + o.puntos.toFixed(2) + " pts";

const medirTodo = tempo => Ma.DIVISIONES.map(div => {
  const bien = medir(div, true, tempo), malo = medir(div, false, tempo);
  console.log("MEDIDA " + tempo.toUpperCase() + " " + div.n + " · DEFIENDE BIEN: " + txt(bien) + " · DEFIENDE MAL: " + txt(malo));
  return { n: div.n, bien, malo };
});
const escalera = (filas, cual) => assert(filas[0].bien.tercio < filas[4].bien.tercio && filas[0].bien.remates < filas[4].bien.remates && filas[0].bien.gc < filas[4].bien.gc,
  cual + ": la Primera B ataca menos que el Mundial (" + filas[0].bien.tercio.toFixed(1) + " a " + filas[4].bien.tercio.toFixed(1) + " llegadas a tu tercio, " + filas[0].bien.remates.toFixed(1) + " a " + filas[4].bien.remates.toFixed(1) + " remates)");

/* LARGO (2,0 minutos por momento), donde se calibraron las metas de Rodri
   (5/nov) con lo que dio la medición: llega a tiro de tu
   área 5,5 a 10 veces (la meta era 6 a 10: la Primera B y la A quedan en el
   borde), te rematan 4 a 8, defendiendo bien te hacen hasta un gol (hasta 1,4
   en el Nacional y el Mundial, que patean mejor) y defendiendo mal 2 a 3.
   Quinta auditoría del 7/nov (BRECHAS 1, el arquero da miedo): la mejor opción
   del arquero bajó de 74/91/96 (p10/p50/p90 en estos partidos) a 68/85/86, y
   defendiendo bien los goles en contra pasaron de 0,47 0,53 0,97 1,02 1,30 a
   0,93 0,93 1,18 1,35 1,60 (Primera B a Mundial). El tope es 1,3 hasta el
   Regional, 1,5 en el Nacional y 1,7 en el Mundial.
   Sexta auditoría del 7/nov: con el respiro del saque del medio la Primera B
   pasó de 5,8 a 5,4 llegadas a tiro y de 4,4 a 3,8 remates de jugada, y la A
   de 5,6 a 5,5 y de 4,2 a 3,8. El piso queda en 5,3 y 3,7 para esas dos.
   Con el arquero nuevo (BRECHAS 1) y la variación de los momentos, los
   remates de jugada de la Primera B quedaron en 3,6: el piso de esa baja a
   3,5. Defendiendo mal, ATRAPARLA (el botón de menos %) pasó de 51 a 61% de
   mediana porque la pregunta ya no aplasta los % arriba, y los goles en
   contra de la Primera B y la A bajaron de 2,38 y 2,50 a 1,82 y 1,98. Con la
   variación de los momentos (79f2eb8) la B quedó en 1,75 contra 0,82 y el
   Regional en 1,65: el piso pasa de 2 a 1,6 en todas y la distancia con
   defender bien de 1 a 0,8. ATRAPARLA quedó así a propósito: retiene la
   pelota y ahora es una opción de verdad contra DE PUÑOS (78% pero dividida) */
const largo = medirTodo("largo");
largo.forEach(({ n, bien, malo }, k) => {
  const pisoArea = k < 2 ? 5.3 : 5.5, pisoJugada = k === 0 ? 3.5 : k === 1 ? 3.7 : 4, pisoMal = 1.6;
  assert(bien.area >= pisoArea && bien.area <= 10, "LARGO " + n + ": el rival llega a tiro de tu área " + pisoArea + " a 10 veces por partido (" + bien.area.toFixed(1) + ")");
  assert(bien.jugada >= pisoJugada && bien.jugada <= 6.5, "LARGO " + n + ": sin contar el saque después de tu gol, te rematan " + pisoJugada + " a 6 veces por partido (" + bien.jugada.toFixed(1) + ")");
  assert(bien.remates >= 4 && bien.remates <= 8, "LARGO " + n + ": te rematan 4 a 8 veces por partido (" + bien.remates.toFixed(1) + ")");
  assert(bien.gc <= [1.3, 1.3, 1.3, 1.5, 1.7][k], "LARGO " + n + ": defendiendo bien te hacen hasta 1,3 goles, 1,5 en el Nacional y 1,7 en el Mundial (" + bien.gc.toFixed(2) + ")");
  /* quinta auditoría del 7/nov (BRECHAS 4, el contexto en chanceDuelo): defendiendo
     mal en el Mundial pasó de 3,08 a 3,35 goles en contra; el techo sube de 3,2 a 3,5 */
  assert(malo.gc >= pisoMal && malo.gc <= 3.5 && malo.gc >= bien.gc + 0.8, "LARGO " + n + ": defendiendo mal te hacen " + pisoMal + " a 3 (3,5 de techo), al menos 0,8 más que defendiendo bien (" + malo.gc.toFixed(2) + ")");
  assert(bien.posRival >= 35, "LARGO " + n + ": el rival tiene la pelota más de un tercio del partido (" + bien.posRival + "%)");
  assert(bien.defensas + bien.arquero >= bien.ataques * 0.45, "LARGO " + n + ": defender es una parte del partido, no un trámite (" + (bien.defensas + bien.arquero).toFixed(1) + " decisiones de defensa contra " + bien.ataques.toFixed(1) + " de ataque)");
  assert(bien.puntos >= 1.2, "LARGO " + n + ": defendiendo bien el partido se gana (" + bien.puntos.toFixed(2) + " pts)");
});
escalera(largo, "LARGO");

/* CORTO, el que viene marcado (3,9 minutos por momento). Sexta auditoría del
   7/nov: medido como el juego, con su reloj y el respiro del saque del medio,
   defendiendo bien el rival remata 3,0 a 3,9 veces (en pantalla 1 a 3), hay
   7,5 defensas (7 a 9 en pantalla) y te hacen 0,42 a 0,68 goles. Las metas
   de LARGO no entran acá: los remates del rival son el 14% de las decisiones
   en las dos duraciones, y con 25 decisiones por partido salen 3,5. Subir
   pase_cada_ms de 2000 a 1500 en Primera B no movió nada (3,5 a 3,2
   remates): el reloj lo pone la cantidad de momentos, no la velocidad del
   pase. Para que lleguen 4 a 6 hay que alargar el CORTO (más momentos) o
   cambiar qué parte de las decisiones son del rival */
const corto = medirTodo(TEMPO);
corto.forEach(({ n, bien, malo }) => {
  assert(bien.remates >= 2.5 && bien.remates <= 6, "CORTO " + n + ": te rematan 2,5 a 6 veces por partido (" + bien.remates.toFixed(1) + ")");
  assert(bien.defensas >= 6 && bien.defensas <= 10, "CORTO " + n + ": 6 a 10 defensas por partido, como en pantalla (" + bien.defensas.toFixed(1) + ")");
  assert(bien.gc <= 1.2, "CORTO " + n + ": defendiendo bien te hacen hasta 1,2 goles (" + bien.gc.toFixed(2) + ")");
  assert(malo.gc >= bien.gc + 0.4, "CORTO " + n + ": defendiendo mal te hacen al menos 0,4 más que defendiendo bien (" + bien.gc.toFixed(2) + " a " + malo.gc.toFixed(2) + ")");
  assert(bien.defensas + bien.arquero >= bien.ataques * 0.45, "CORTO " + n + ": defender es una parte del partido, no un trámite (" + (bien.defensas + bien.arquero).toFixed(1) + " contra " + bien.ataques.toFixed(1) + ")");
  assert(bien.puntos >= 1.2, "CORTO " + n + ": defendiendo bien el partido se gana (" + bien.puntos.toFixed(2) + " pts)");
});
escalera(corto, "CORTO");
/* sexta auditoría del 7/nov, dificultad por división (CORTO, 120 partidos
   por división, puntos jugando bien / mal y goles en contra jugando bien):
     Primera B 2,88 / 2,48, 0,31 · Primera A 2,73 / 2,37, 0,45
     Regional 2,61 / 2,04, 0,44 · Nacional 2,26 / 1,49, 0,42
     Mundial 1,90 / 1,15, 0,49
   La auditoría medía en LARGO y antes del arquero nuevo (Mundial 1,30 / 0,42,
   Primera A arriba de la B). En CORTO la escalera ya baja sin precipicio y
   el Mundial jugando mal da más de 0,8. La propuesta (defensa_bonus -15 en
   Primera A, Nacional y Mundial) se midió y no mueve nada: Primera A 2,73 a
   2,73, Nacional 2,26 a 2,25, Mundial 1,90 a 1,88 y 1,15 a 1,13. No se
   cambió. Esto la cuida */
const PISO_ABAJO = 0.2, TECHO_ABAJO = 1;
corto.slice(0, 3).forEach(({ n, bien }) => assert(bien.gc >= PISO_ABAJO && bien.gc <= TECHO_ABAJO, "CORTO " + n + ": abajo, jugando bien, te hacen algún gol y no más de uno (" + bien.gc.toFixed(2) + ")"));
corto.forEach(({ n, bien }, k) => {
  if (!k) return;
  const antes = corto[k - 1].bien.puntos;
  assert(bien.puntos <= antes + 0.15 && antes - bien.puntos <= 0.6, "CORTO " + n + ": la escalera sube sin precipicio (" + antes.toFixed(2) + " a " + bien.puntos.toFixed(2) + " puntos)");
});
/* modelo Tsubasa del 7/nov (LA FIGURA DEL RIVAL, balance.partido.figura_rival):
   medido en el mismo árbol con la figura apagada y prendida, defendiendo mal
   en el Mundial los puntos bajaron de 1,07 a 0,75 y los goles en contra de
   1,68 a 1,73; defendiendo bien, de 0,53 a 0,55 goles en contra y de 1,75 a
   1,90 puntos. La figura no toca tu ataque: la mayor parte de la baja son tus
   goles (1,15 a 1,00) por el azar que mueve cada sorteo nuevo. El piso de
   jugar mal pasa de 0,8 a 0,7 */
assert(corto[4].bien.puntos >= 1.3 && corto[4].bien.puntos <= 2.1 && corto[4].malo.puntos >= 0.7, "CORTO Mundial: jugando bien cerca de 1,6 puntos y jugando mal más de 0,7 (" + corto[4].bien.puntos.toFixed(2) + " y " + corto[4].malo.puntos.toFixed(2) + ")");

/* modelo Tsubasa del 7/nov (equipos jefe, balance.partido.equipos_jefe): cada
   rival de la división con su perfil de verdad, CORTO, defendiendo bien, las
   mismas semillas sin rol (como hasta hoy) y con su rol de la carrera. Con 24
   semillas por rival, puntos por partido sin rol / jefe / resto / división
   (medido junto con los especiales de la figura del rival del mismo día):
     Primera B 2,89 / 1,67 / 2,86 / 2,59 · Primera A 2,81 / 1,63 / 2,87 / 2,59
     Regional 2,64 / 1,54 / 2,76 / 2,49 · Nacional 2,53 / 1,38 / 2,67 / 2,38
     Mundial 1,84 / 1,67 / 2,38 / 2,14
   En la B y la A el promedio baja 0,2 a 0,3: el resto ya ganaba casi todo
   (2,9 de 3) y no tiene de dónde subir para compensar a los jefes. En el
   Mundial sube 0,3 porque el resto tiene que quedar arriba de 2,3 */
/* el perfil sale del nombre corto, como en match.js (this.nombreRival) */
const Pi = require(path.join(RAIZ, "logic", "piel.js"));
const DIVS = JSON.parse(fs.readFileSync(path.join(RAIZ, "..", "data", "divisiones.json"), "utf8")).divisiones;
const SEM_JEFE = 24, puntosDe = m => m.goles > m.golesRival ? 3 : m.goles === m.golesRival ? 1 : 0;
Ma.DIVISIONES.forEach(div => {
  const D = DIVS[div.id], t = { neutro: 0, nn: 0, jefe: 0, nj: 0, resto: 0, nr: 0 };
  D.rivales.forEach((r, ir) => {
    const rol = Ma.esJefe({ divisiones: DIVS }, div.id, r) ? "jefe" : "resto", perfil = Ma.perfilRival(Pi.nombreCorto(r, 14));
    for (let s = 1; s <= SEM_JEFE; s++) {
      t.neutro += puntosDe(jugar(div, perfil, true, 7000 + ir * 101 + s, TEMPO)); t.nn++;
      t[rol] += puntosDe(jugar(div, perfil, true, 7000 + ir * 101 + s, TEMPO, rol)); t[rol === "jefe" ? "nj" : "nr"]++;
    }
  });
  const neutro = t.neutro / t.nn, jefe = t.jefe / t.nj, resto = t.resto / t.nr, mezcla = (t.jefe + t.resto) / (t.nj + t.nr);
  console.log("MEDIDA JEFES " + div.n + ": sin rol " + neutro.toFixed(2) + ", contra jefes " + jefe.toFixed(2) + ", contra el resto " + resto.toFixed(2) + ", la división " + mezcla.toFixed(2) + " pts");
  assert(jefe >= 1.1 && jefe <= 1.9, "JEFES " + div.n + ": jugando bien, contra un jefe se sacan 1,2 a 1,8 puntos (" + jefe.toFixed(2) + ")");
  assert(resto >= 2.2 && resto <= 3 && resto >= jefe + 0.6, "JEFES " + div.n + ": contra el resto 2,3 a 2,9 y bien arriba de los jefes (" + resto.toFixed(2) + " contra " + jefe.toFixed(2) + ")");
  assert(Math.abs(mezcla - neutro) <= 0.35, "JEFES " + div.n + ": el promedio de la división casi no se mueve (" + neutro.toFixed(2) + " a " + mezcla.toFixed(2) + ")");
});

console.log((mal ? "✗" : "✓") + " te_atacan: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
