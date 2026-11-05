/* PAMPA STAR · test del CENTRO TUYO que cabecea un compañero (logic/flujo.js resolverCentro)
   Tercera auditoría del 4/nov, BRECHAS 2: los dos cabezazos de un compañero
   tras tu centro se resolvieron solos, sin decisión tuya. Si el centro lo
   tirás VOS y le cae de cabeza a un compañero en la zona de remate, el
   cabezazo se juega con EL TOQUE. Chilena, palomita, volea y taco siguen
   siendo su firulete, y si el centro lo tira otro, también el cabezazo
   (pedido de Rodri del 23/oct).
   node phaser/test/centro_tuyo.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const P = require(path.join(__dirname, "..", "logic", "partido.js"));
const F = require(path.join(__dirname, "..", "logic", "flujo.js"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));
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
  const mk = (pos, i, x, y) => ({ nombre: "J" + pos + i, pos, numero: i + 1, x, y, aguante: 1000,
    stats: { pase: 60, tiro: 60, gambeta: 60, aereo: 70, quite: 60, velocidad: 60, fisico: 60 } });
  const mios = [], rivales = [];
  [["ARQ", 30], ["DEF", 190], ["DEF", 190], ["DEF", 190], ["DEF", 190], ["VOL", 460], ["VOL", 460], ["VOL", 460], ["ATA", 730], ["ATA", 730], ["ATA", 730]].forEach(([pos, ax], i) => {
    mios.push(mk(pos, i, ax, 100 + (i % 5) * 110));
    rivales.push(mk(pos, i, 1050 - ax, 100 + (i % 5) * 110));
  });
  const st = P.crearPartido({ bal, mios, rivales, rng });
  st.mios.forEach((j, i) => { j.esVos = i === 8; });
  return st;
}
function centroA(st, pateadorIdx, s) {
  st.posesion = "mia"; st.modo = "juego"; st.ctrl = pateadorIdx;
  const pas = st.mios[pateadorIdx];
  pas.x = 820; pas.y = 80;
  st.mios.forEach((j, i) => { if (i !== pateadorIdx && j.pos !== "ARQ") { j.x = 300; j.y = 100 + (i % 5) * 110; } });
  const compa = st.mios.find((j, i) => !j.esVos && i !== pateadorIdx && j.pos === "ATA");
  compa.x = st.W - 110; compa.y = st.H / 2 + 30;
  st.rivales.forEach(r => { if (r.pos !== "ARQ") { r.x = 300; r.y = 600; } });
  const rec = F.receptorAereo(st);
  return { compa, rec, res: rec ? F.resolverCentro(st, rec.idx, 100, semilla(s)) : null };
}

let toques = 0;
for (let s = 1; s <= 6; s++) {
  const st = partido(semilla(s)), vos = st.mios.findIndex(j => j.esVos);
  const a = centroA(st, vos, s);
  assert(a.rec && st.mios[a.rec.idx] === a.compa && a.rec.zona, "tu centro busca al compañero en la zona de remate");
  assert(a.res && a.res.win && a.res.firulete !== "cabezazo" && !(a.res.toque && a.res.firulete),
    "SÍNTOMA: tu centro le cae de cabeza a un compañero en el área y el cabezazo se resuelve solo, sin EL TOQUE (" + JSON.stringify(a.res && { toque: a.res.toque, firulete: a.res.firulete }) + ")");
  if (a.res && a.res.toque) toques++;
  assert(st.mios[st.ctrl] === a.compa, "EL TOQUE lo juega el compañero que la recibe");

  const st2 = partido(semilla(s + 20)), otro = st2.mios.findIndex((j, i) => !j.esVos && j.pos === "VOL");
  const b = centroA(st2, otro, s + 20);
  assert(b.res && b.res.win && b.res.firulete && !b.res.toque, "si el centro lo tira otro, el compañero hace su firulete (" + JSON.stringify(b.res && b.res.firulete) + ")");
}

assert(toques >= 1, "de seis centros tuyos al área, alguno se cabecea con EL TOQUE (" + toques + ")");

console.log((mal ? "✗" : "✓") + " centro_tuyo: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
