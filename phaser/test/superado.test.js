/* PAMPA STAR · test del DEFENSOR SUPERADO (logic/partido.js, balance.partido.superado_ms)
   Tercera auditoría del 4/nov, BRECHAS 5: el mismo defensor (LUCHO tres
   veces seguidas) volvía a cruzarte a los segundos de dejarlo atrás. El que
   perdió el duelo queda fuera de la jugada superado_ms: no te sale al cruce
   ni lo anuncia el flujo, y después vuelve a contar.
   node phaser/test/superado.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const P = require(path.join(__dirname, "..", "logic", "partido.js"));
const F = require(path.join(__dirname, "..", "logic", "flujo.js"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));
const MS = BAL.partido.superado_ms;
assert(typeof MS === "number" && MS >= 3000 && MS <= 12000, "balance.partido.superado_ms es una perilla razonable (" + MS + ")");

function semilla(s) {
  let a = s >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function partido(rng) {
  const bal = JSON.parse(JSON.stringify(BAL));
  bal.tempo.minutos_por_momento = bal.tempo.dos.presets.corto;
  const mk = (pos, i, x, y) => ({ nombre: "J" + pos + i, pos, numero: i + 1, x, y, aguante: 1000,
    stats: { pase: 60, tiro: 60, gambeta: 60, aereo: 60, quite: 60, velocidad: 60, fisico: 60 } });
  const mios = [], rivales = [];
  [["ARQ", 30], ["DEF", 190], ["DEF", 190], ["DEF", 190], ["DEF", 190], ["VOL", 460], ["VOL", 460], ["VOL", 460], ["ATA", 730], ["ATA", 730], ["ATA", 730]].forEach(([pos, ax], i) => {
    mios.push(mk(pos, i, ax, 100 + (i % 5) * 110));
    rivales.push(mk(pos, i, 1050 - ax, 100 + (i % 5) * 110));
  });
  const st = P.crearPartido({ bal, mios, rivales, rng });
  st.mios.forEach((j, i) => { j.esVos = i === 8; });
  return { st, bal };
}

/* el cruce que dejás atrás: solo, en el medio, con el resto lejos */
function dejarloAtras(st, rivalIdx) {
  st.posesion = "mia"; st.modo = "juego"; st._flujoPos = "mia";
  const c = st.mios[st.ctrl];
  c.x = 420; c.y = 340;
  st.rivales.forEach((r, i) => { if (r.pos !== "ARQ" && i !== rivalIdx) { r.x = 1040; r.y = i % 2 ? 30 : st.H - 30; } });
  const r = st.rivales[rivalIdx];
  r.x = c.x + 20; r.y = c.y;
  P.ganarAtaque(st, "gambeta", rivalIdx, { chancePct: 60, roll: 0.5, matriz: "zafaste" });
  st._flujoUlt = st._t; st._flujoCtrl = st.ctrl; st._flujoRecibe = 0;
}

let vuelve = 0, vuelveDespues = 0;
for (let s = 1; s <= 12; s++) {
  const { st, bal } = partido(semilla(s));
  const k = st.rivales.findIndex(r => r.pos === "DEF");
  dejarloAtras(st, k);
  /* lo pone donde volvería a molestar: adelante tuyo, en tu carril */
  const ponerAdelante = () => { const c = st.mios[st.ctrl], r = st.rivales[k]; r.x = Math.min(st.W - 60, c.x + 60); r.y = c.y; };
  ponerAdelante();
  let t = 0, cruzo = false;
  while (t < MS - 2 * bal.pulso.dt_ms) {
    const ev = P.tick(st, bal.pulso.dt_ms, F.autoInput(st));
    const dec = F.chequear(st);
    if (ev.some(e => e.tipo === "encuentro" && e.rivalIdx === k) || (dec && dec.rivalIdx === k)) { cruzo = true; break; }
    if (st.modo !== "juego") { st.modo = "juego"; st.cooldown = 0; }
    if (st.posesion !== "mia") break;
    ponerAdelante();
    t += bal.pulso.dt_ms;
  }
  if (cruzo) vuelve++;
  /* pasado el rato, vuelve a contar */
  if (st.posesion === "mia") {
    st._t += MS; st.cooldown = 0; st.modo = "juego"; st._flujoUlt = st._t - bal.flujo.min_ms;
    const c = st.mios[st.ctrl];
    c.x = 420; c.y = 340;
    st.rivales.forEach((r, i) => { if (r.pos !== "ARQ" && i !== k) { r.x = 1040; r.y = i % 2 ? 30 : st.H - 30; } });
    ponerAdelante();
    const ev = P.tick(st, bal.pulso.dt_ms, F.autoInput(st));
    const dec = F.chequear(st);
    if (ev.some(e => e.tipo === "encuentro" && e.rivalIdx === k) || (dec && dec.rivalIdx === k)) vuelveDespues++;
  }
}
assert(vuelve === 0, "SÍNTOMA: el defensor que dejaste atrás te vuelve a cruzar antes de superado_ms (" + vuelve + " de 12)");
assert(vuelveDespues >= 10, "pasado superado_ms, el mismo defensor vuelve a contar para el cruce (" + vuelveDespues + " de 12)");

console.log((mal ? "✗" : "✓") + " superado: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
