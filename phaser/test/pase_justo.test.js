/* PAMPA STAR · test de que EL PORCENTAJE DEL PASE DIGA LA VERDAD
   Auditoría del 4/nov, tercera, brecha 6: "los porcentajes se sienten
   mentirosos: 3 de 4 pases de entre 69 y 76% cortados, y encima con burla".
   1) Miles de pases con formaciones al azar (semilla fija): por rango de
      porcentaje MOSTRADO (receptoresPase), la tasa con que el pase SALE
      (resolverPase) tiene que caer en el mismo número, con tolerancia de
      cuatro errores estándar. Igual con el pase al vacío, cuyo número la
      pantalla calcula aparte.
   2) El corte con porcentaje alto se cuenta como mala suerte, sin burla.
   node phaser/test/pase_justo.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const vm = require("vm");
const P = require(path.join(__dirname, "..", "logic", "partido.js"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const RAIZ = path.join(__dirname, "..", "..");
const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "phaser", "data", "balance.json"), "utf8"));
const REL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "relatos.json"), "utf8")).relator;
const MATCH = fs.readFileSync(path.join(RAIZ, "phaser", "scenes", "match.js"), "utf8");
const V9 = fs.readFileSync(path.join(RAIZ, "phaser", "scenes", "escenas_v9.js"), "utf8");

function semilla(s) {
  let a = s >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* una formación al azar con la pelota tuya: cada muestra es un partido nuevo */
function formacion(rng) {
  const W = BAL.mundo.ancho, H = BAL.mundo.alto;
  const mk = (pos, i, esMio) => ({ nombre: "J" + i, pos, numero: i + 1, aguante: 1000, vinculo: esMio ? Math.floor(rng() * 60) : 0,
    x: pos === "ARQ" ? (esMio ? 30 : W - 30) : 60 + rng() * (W - 120), y: 40 + rng() * (H - 80),
    stats: { pase: 40 + Math.floor(rng() * 50), tiro: 60, gambeta: 60, aereo: 60, quite: 60, velocidad: 60, fisico: 60 } });
  const pos = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
  const st = P.crearPartido({ bal: BAL, mios: pos.map((p, i) => mk(p, i, true)), rivales: pos.map((p, i) => mk(p, i, false)), rng });
  st.mios.forEach((j, i) => { j.x = pos[i] === "ARQ" ? 30 : 60 + rng() * (st.W - 120); j.y = 40 + rng() * (st.H - 80); });
  st.rivales.forEach((r, i) => { r.x = pos[i] === "ARQ" ? st.W - 30 : 60 + rng() * (st.W - 120); r.y = 40 + rng() * (st.H - 80); });
  st.posesion = "mia"; st.modo = "juego";
  st.ctrl = 1 + Math.floor(rng() * 10);
  return st;
}

/* ---------- 1) lo mostrado contra lo resuelto ---------- */
const rangos = {}, vacio = { n: 0, w: 0, sp: 0, distintos: 0 };
const rngForm = semilla(4112026), rngPase = semilla(7);
let muestras = 0;
for (let k = 0; k < 40000; k++) {
  const st = formacion(rngForm);
  const rs = P.receptoresPase(st);
  if (!rs.length) continue;
  const rec = rs[Math.floor(rngForm() * rs.length)];
  if (k % 4 === 0 && rec.adelante) {
    /* el vacío: el número de la cruz (match.js) contra el que resuelve */
    const mostrado = Math.max(10, rec.pct - BAL.partido.vacio_penal);
    const res = P.resolverPaseAlVacio(st, rec.idx, rec.pct, rngPase);
    vacio.n++; vacio.w += res.win ? 1 : 0; vacio.sp += mostrado;
    if (res.pct !== mostrado) vacio.distintos++;
    continue;
  }
  const res = P.resolverPase(st, rec.idx, rec.pct, rngPase);
  assert(res.pct === rec.pct, "el pase devuelve el mismo porcentaje que mostró el botón (" + rec.pct + " contra " + res.pct + ")");
  const b = Math.floor(rec.pct / 10) * 10;
  rangos[b] = rangos[b] || { n: 0, w: 0, sp: 0 };
  rangos[b].n++; rangos[b].w += res.win ? 1 : 0; rangos[b].sp += rec.pct;
  muestras++;
}
assert(muestras > 20000, "hay miles de pases medidos (" + muestras + ")");
const lineas = [];
Object.keys(rangos).sort((a, b) => a - b).forEach(b => {
  const r = rangos[b], mostrado = r.sp / r.n, real = 100 * r.w / r.n;
  lineas.push(b + "-" + (+b + 9) + "%: " + r.n + " pases, mostrado " + mostrado.toFixed(1) + ", salieron " + real.toFixed(1));
  if (r.n < 300) return;
  const se = 100 * Math.sqrt((mostrado / 100) * (1 - mostrado / 100) / r.n);
  assert(Math.abs(real - mostrado) <= 4 * se + 0.5,
    "pases mostrados de " + b + " a " + (+b + 9) + "%: salen " + real.toFixed(1) + "% y el botón dice " + mostrado.toFixed(1) + "% (tolerancia " + (4 * se + 0.5).toFixed(1) + ")");
});
assert(rangos[70] && rangos[70].n >= 1000, "el rango de la auditoría (70 a 79%) tiene al menos mil pases medidos");
assert(vacio.n > 2000 && vacio.distintos === 0, "el pase al vacío resuelve con el mismo número que dice la cruz (" + vacio.distintos + " distintos de " + vacio.n + ")");
const vMost = vacio.sp / vacio.n, vReal = 100 * vacio.w / vacio.n, vSe = 100 * Math.sqrt((vMost / 100) * (1 - vMost / 100) / vacio.n);
assert(Math.abs(vReal - vMost) <= 4 * vSe + 0.5, "el pase al vacío sale " + vReal.toFixed(1) + "% y la cruz dice " + vMost.toFixed(1) + "%");
/* el número que se toca es el que se juega: confirmarPase lo pasa tal cual */
assert(/P\.resolverPase\(st, rec\.idx, rec\.pct\)/.test(MATCH) && /P\.resolverPaseAlVacio\(st, rec\.idx, rec\.pct\)/.test(MATCH),
  "match.js resuelve el pase con el porcentaje del botón, sin tocarlo");

/* ---------- 2) el tono del relato ---------- */
const U = BAL.relator.corte_mala_suerte_desde;
assert(typeof U === "number" && U >= 50 && U <= 80, "balance.relator.corte_mala_suerte_desde existe y es un porcentaje razonable (" + U + ")");
const BURLA = /leyeron|leído|vio venir|vieron venir|alambrado|gracias|devor|regal|pensamiento|dormid|inventó/i;
const ms = REL.corte_mala_suerte || [];
assert(ms.length >= 4, "relatos.json trae al menos cuatro frases de corte con mala suerte (" + ms.length + ")");
ms.concat(REL.corte).forEach(f => assert(!BURLA.test(f), "la frase del corte no se burla: " + f));
assert(ms.some(f => /punta/.test(f)) && ms.some(f => /suerte/i.test(f)), "la mala suerte se nombra: la punta del pie y la suerte");
const elige = MATCH.match(/res\.pct >= this\.BAL\.relator\.corte_mala_suerte_desde \? "corte_mala_suerte" : "corte"/g) || [];
assert(elige.length >= 2, "el pase y el centro cortados eligen el relato de mala suerte con el porcentaje alto (" + elige.length + ")");
assert(/r\.pct >= this\.BAL\.relator\.corte_mala_suerte_desde \? "corte_mala_suerte"/.test(MATCH), "la pared especial cortada también");
assert(!/Leyeron el pase|leyeron la devolución/.test(MATCH), "el pase no dice que lo leyeron: no hay adivinanza en el pase");
/* el sub de la escena: con el número alto dice cuánto salía, no culpa */
const W = { PampaMatch: function () { } };
vm.runInNewContext(V9, { window: W, W: 960, H: 540, Phaser: {}, console });
const sc = Object.assign(Object.create(W.PampaMatch.prototype), { BAL });
const alto = sc.porQuePase({ win: false, pct: 76, motivo: "tapado" }, { nombre: "R" }, false, false);
assert(/76 de cada 100/.test(alto) && /punta/.test(alto) && !/estaba parado/.test(alto), "el corte de un pase de 76% dice cuánto salía: " + alto);
const bajo = sc.porQuePase({ win: false, pct: 40, motivo: "tapado" }, { nombre: "R" }, false, false);
assert(/línea de pase/.test(bajo), "el corte de un pase de 40% sigue diciendo por qué: " + bajo);

console.log("MEDIDA PASE · " + lineas.join(" · ") + " · AL VACÍO: " + vacio.n + " pases, mostrado " + vMost.toFixed(1) + ", salieron " + vReal.toFixed(1));
console.log((mal ? "✗" : "✓") + " pase_justo: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
