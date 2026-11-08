/* PAMPA STAR · test de QUE QUIEN JUEGA SEA PROTAGONISTA (logic/flujo.js, balance.flujo.protagonista)
   Sexta auditoría del 7/nov, BRECHA 3: "el volante que elige bien no juega su
   partido". Con el criterio de la auditoría (en cada cruce el % más alto, sin
   PASE) los goles los hacían JUAN, VALEN y MATEO de cabeza tras tus centros, y
   en dos fechas VOS tuvo 0 remates propios y 0 EL TOQUE.
   LA MEDICIÓN: partidos enteros con la lógica de verdad y VOS de DEF, de VOL y
   de ATA, con dos pilotos:
   · EL % MÁS ALTO: el bot de la auditoría.
   · ELIGE BIEN: el de enter_siempre.test.js (patea cerca del arco, centra a
     la zona, gambetea o pasa según la chance).
   Cuenta por partido tus remates, tus EL TOQUE y tus goles, y los goles de
   los compañeros (que el delantero no lo haga todo solo).
   node phaser/test/protagonista.test.js */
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
const PUESTO = { DEF: 2, VOL: 6, ATA: 8 };
function partidoNuevo(vosIdx, rng) {
  const bal = SM.balConTempo(JSON.parse(JSON.stringify(BAL)), "intermedio");
  const mk = (pos, i) => ({ nombre: "J" + pos + i, pos, stats: { pase: 55 + Math.floor(rng() * 20), tiro: 55 + Math.floor(rng() * 20), gambeta: 50 + Math.floor(rng() * 25), aereo: 50 + Math.floor(rng() * 25), velocidad: 55 + Math.floor(rng() * 15), fisico: 55 + Math.floor(rng() * 15), resistencia: 60, caracter: 55 } });
  const pos = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
  const mios = pos.map(mk), rivales = pos.map(mk);
  mios[vosIdx].esVos = true;
  /* la 10 de la auditoría: buen tiro y buen pase */
  mios[vosIdx].stats.tiro = 72; mios[vosIdx].stats.pase = 70;
  const st = P.crearPartido({ bal, mios, rivales, rng });
  Ma.aplicar(st, Ma.DIVISIONES[0], Ma.PERFILES[0]);
  return st;
}

/* las opciones de la cruz de ataque con el % que muestra la escena */
function cruz(st, rivalIdx, libre) {
  const acc = P.accionesAtaque(st), A = id => acc.find(a => a.id === id);
  const aereo = F.receptorAereo(st), rs = P.receptoresPase(st);
  const ch = id => P.chanceDuelo(st, { accion: id, poder: A(id).poder }).chance;
  return { A, aereo, rs, ch, tiro: P.puedeTirar(st) && !A("tiro").bloqueada };
}
function masAlto(st, rivalIdx, libre) {
  const c = cruz(st, rivalIdx, libre), yo = st.mios[st.ctrl];
  if (libre) {
    if (c.tiro && st.W - yo.x < 300) return { op: "tiro", A: c.A };
    if (c.aereo) return { op: "centro", aereo: c.aereo, A: c.A };
    return { op: "seguir", A: c.A };
  }
  const ops = [];
  if (!c.A("gambeta").bloqueada) ops.push({ op: "gambeta", p: c.ch("gambeta") });
  if (!c.A("pared").bloqueada) ops.push({ op: "pared", p: c.ch("pared") });
  if (c.tiro) ops.push({ op: "tiro", p: c.ch("tiro") });
  if (c.aereo) ops.push({ op: "centro", p: c.aereo.pct / 100 });
  if (!ops.length) return { op: "seguir", A: c.A };
  ops.sort((a, b) => b.p - a.p);
  return { op: ops[0].op, aereo: c.aereo, A: c.A };
}
function eligeBien(st, rivalIdx, libre) {
  const c = cruz(st, rivalIdx, libre), yo = st.mios[st.ctrl];
  if (c.tiro && st.W - yo.x < 300) return { op: "tiro", A: c.A };
  if (c.aereo && c.aereo.zona && c.aereo.pct >= 55) return { op: "centro", aereo: c.aereo, A: c.A };
  const pase = c.rs.find(r => r.adelante) || c.rs[0];
  if (libre) {
    if (pase && pase.adelante && pase.pct >= 72) return { op: "pase", rec: pase, A: c.A };
    return { op: "seguir", A: c.A };
  }
  const cg = c.A("gambeta").bloqueada ? 0 : c.ch("gambeta"), cp = c.A("pared").bloqueada ? 0 : c.ch("pared"), cpa = pase ? pase.pct / 100 : 0;
  if (cg >= cpa - 0.05 && cg >= cp) return { op: "gambeta", A: c.A };
  if (cp > cpa) return { op: "pared", A: c.A };
  if (pase) return { op: "pase", rec: pase, A: c.A };
  return { op: "gambeta", A: c.A };
}
function buenaDefensa(st) {
  return P.accionesDefensa(st).filter(a => !a.bloqueada)
    .sort((a, b) => P.chanceDuelo(st, { accion: b.id, poder: b.poder }).chance - P.chanceDuelo(st, { accion: a.id, poder: a.poder }).chance)[0];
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

function jugar(puesto, politica, s) {
  const rng = semilla(s), st = partidoNuevo(PUESTO[puesto], rng);
  const azar = Math.random; Math.random = rng;
  const m = { remVos: 0, toqueVos: 0, golVos: 0, golCompa: 0, toques: 0 };
  const remate = (res) => {
    const yo = st.mios[st.ctrl];
    if (yo.esVos) m.remVos++;
    if (res.outcome === "gol") { if (yo.esVos) m.golVos++; else m.golCompa++; P.golMio(st, yo); }
    else if (res.outcome === "corner") P.cornerMio(st, rng);
    else P.saqueArquero(st, res.outcome === "atajada" ? "atajada" : "afuera");
  };
  const decidir = (rivalIdx, libre) => {
    const d = politica === "alto" ? masAlto(st, rivalIdx, libre) : eligeBien(st, rivalIdx, libre);
    if (d.op === "seguir") { st.modo = "juego"; F.seguir(st); return; }
    if (d.op === "pase") { P.resolverPase(st, d.rec.idx, d.rec.pct, rng); return; }
    if (d.op === "centro") {
      const res = F.resolverCentro(st, d.aereo.idx, d.aereo.pct, rng);
      if (res.win && res.firulete) {
        const prep = F.prepararFirulete(st, res.firulete, rng), FI = st.bal.flujo.firuletes[res.firulete];
        remate(Duel.resolveShot({ shotPower: prep.shotPower, keeperSkill: prep.keeperSkill, zone: { bonus: FI.bonus, fuera: FI.fuera }, cfg: st.bal.duelo,
          distancia: prep.distancia, especial: prep.especial, tiro: st.bal.tiro, penalizaciones: prep.penalizaciones, rng }));
      } else if (res.win && res.toque) {
        m.toques++;
        if (st.mios[st.ctrl].esVos) m.toqueVos++;
        remate(deFrente(st, null, rng));
      }
      return;
    }
    if (d.op === "tiro") {
      if (!libre && rivalIdx != null) {
        const r = P.resolverDuelo(st, { accion: "tiro", poder: d.A("tiro").poder, costo: 0, rng });
        if (!r.win) { P.perderPelota(st, rng); return; }
      }
      remate(deFrente(st, libre ? null : rivalIdx, rng));
      return;
    }
    const a = d.A(d.op);
    const r = P.resolverDuelo(st, { accion: d.op, poder: a.poder, costo: a.costo, rng });
    if (r.win) P.ganarAtaque(st, d.op, rivalIdx, r); else P.perderPelota(st, rng);
  };
  const defender = () => {
    const a = buenaDefensa(st);
    const r = P.resolverDuelo(st, { accion: a.id, poder: a.poder, costo: a.costo, rng });
    if (r.win) P.ganarDefensa(st); else P.perderDefensa(st);
  };
  let vueltas = 0, fin = false;
  while (!fin && vueltas++ < 60000) {
    const evs = P.tick(st, BAL.pulso.dt_ms, st.posesion === "mia" ? F.autoInput(st) : null);
    for (const ev of evs) {
      if (ev.tipo === "encuentro") decidir(ev.rivalIdx, false);
      else if (ev.tipo === "encuentroDef") defender();
      else if (ev.tipo === "rivalTira") {
        const t = st.rivales[ev.rivalIdx != null ? ev.rivalIdx : st.portadorRival], arq = st.mios.find(j => j.pos === "ARQ");
        const lec = Df.remateRivalAuto({ tirador: { x: t.x, y: t.y }, arco: { x: 0, y: st.H / 2 }, defensores: st.mios.filter(j => j.pos !== "ARQ").map(j => ({ x: j.x, y: j.y })),
          arquero: { nivel: P.nivelArqueroDe(arq.stats), aguante: arq.aguante }, aguanteMax: st.bal.aguante.max, cfg: st.bal.definicion, rng });
        if (lec.bloqueado) { P.saltoReloj(st, rng); P.ganarDefensa(st); }
        else P.resolverAtajada(st, "atajar", rng, lec.bonusArquero);
      }
      else if (ev.tipo === "entretiempo") P.entretiempo(st);
      else if (ev.tipo === "final") fin = true;
    }
    if (!evs.length && st.modo === "juego") {
      const d = F.chequear(st);
      if (d) { if (d.motivo === "defensa") defender(); else decidir(d.rivalIdx, d.rivalIdx == null); }
    }
  }
  Math.random = azar;
  return m;
}

const N = 30;
function medir(puesto, politica) {
  const t = { remVos: 0, toqueVos: 0, golVos: 0, golCompa: 0, toques: 0, sinNada: 0 };
  for (let s = 1; s <= N; s++) {
    const m = jugar(puesto, politica, 9100 + s);
    Object.keys(m).forEach(k => { t[k] += m[k]; });
    if (!m.remVos && !m.toqueVos) t.sinNada++;
  }
  const o = {};
  Object.keys(t).forEach(k => { o[k] = t[k] / N; });
  o.sinNada = Math.round(t.sinNada / N * 100);
  return o;
}
const txt = o => "remates tuyos " + o.remVos.toFixed(2) + ", EL TOQUE tuyos " + o.toqueVos.toFixed(2) + ", goles tuyos " + o.golVos.toFixed(2)
  + ", de compañeros " + o.golCompa.toFixed(2) + ", sin remate ni toque " + o.sinNada + "%";
const R = {};
["DEF", "VOL", "ATA"].forEach(p => {
  R[p] = { alto: medir(p, "alto"), bien: medir(p, "bien") };
  console.log("MEDIDA " + p + " · EL % MÁS ALTO: " + txt(R[p].alto) + " · ELIGE BIEN: " + txt(R[p].bien));
});

["alto", "bien"].forEach(k => {
  const n = k === "alto" ? "con el % más alto" : "eligiendo bien";
  assert(R.VOL[k].remVos >= 1.5, "VOL " + n + ": al menos un remate y medio tuyo por partido (" + R.VOL[k].remVos.toFixed(2) + ")");
  assert(R.VOL[k].toqueVos >= 0.4, "VOL " + n + ": EL TOQUE te llega a vos (" + R.VOL[k].toqueVos.toFixed(2) + " por partido)");
  assert(R.VOL[k].sinNada <= 20, "VOL " + n + ": a lo sumo uno de cada cinco partidos sin remate ni toque tuyo (" + R.VOL[k].sinNada + "%)");
  assert(R.DEF[k].remVos + R.DEF[k].toqueVos < R.VOL[k].remVos + R.VOL[k].toqueVos, "el DEF " + n + " remata menos que el VOL");
  /* con ELIGE BIEN el ATA la pasa cuando va libre y remata menos que con el
     % más alto (1,83 contra 5,87): el orden VOL-ATA se pide solo con el bot
     de la auditoría */
  if (k === "alto") assert(R.VOL[k].remVos + R.VOL[k].toqueVos <= R.ATA[k].remVos + R.ATA[k].toqueVos, "el VOL " + n + " no remata más que el ATA");
  ["DEF", "VOL", "ATA"].forEach(p => {
    const tot = R[p][k].golVos + R[p][k].golCompa;
    assert(tot > 0 && R[p][k].golCompa / tot >= 0.3, p + " " + n + ": los compañeros hacen al menos el 30% de los goles (" + R[p][k].golCompa.toFixed(2) + " de " + tot.toFixed(2) + ")");
  });
});

console.log((mal ? "✗" : "✓") + " protagonista: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
