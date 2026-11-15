/* PAMPA STAR · EL FINAL DICE CUÁNTO REMATÓ TU EQUIPO (15/nov)
   Auditoría del 14/nov: el final del partido no tenía estadísticas. Ahora
   cada remate de tu equipo que llega a desenlaceRemate se cuenta, y el final
   dice cuántos fueron y cuántos al arco (el afuera y el palo no van al arco).
     [1] sin remates, el final lo dice
     [2] gol, atajada, córner y afuera: 4 remates, 3 al arco
     [3] el remate del rival que vuelve por el mismo plano (RR) no cuenta
     [4] la cuenta es de ESTE partido: init() la vuelve a cero
   node phaser/test/remates_final.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function partido(remates, rival) {
  var E = PM.escena({ logica: ["phaser/logic/semana.js", "phaser/logic/save_master.js"] });
  var s = E.s;
  E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.nombreRival = "ESPEJO DE SAL";
  s.festejarGolPropio = function () { return 0; };
  s.anotarGolPropio = function () { };
  s._afueraDichos = {};
  if (rival) s._remRival = {};
  remates.forEach(function (o) { s.desenlaceRemate({ outcome: o, keeperWins: o !== "gol" }, { diferir: true }); });
  s._remRival = null;
  s.st.minuto = 90;
  s.finDelPartido();
  return E.textos().filter(function (x) { return /^Tu equipo /.test(x); })[0] || "";
}

var t1 = partido([]);
assert(t1 === "Tu equipo no remató en todo el partido", "[1] sin remates (\"" + t1 + "\")");
var t2 = partido(["gol", "atajada", "corner", "afuera"]);
assert(t2 === "Tu equipo remató 4 veces, 3 al arco", "[2] SÍNTOMA: el final sin cómo se jugó (\"" + t2 + "\")");
var t3 = partido(["atajada", "gol"], true);
assert(t3 === "Tu equipo no remató en todo el partido", "[3] el remate del rival no es tuyo (\"" + t3 + "\")");
var M = fs.readFileSync(path.join(__dirname, "..", "scenes", "match.js"), "utf8");
var init = M.slice(M.indexOf("  init() {"), M.indexOf("  init() {") + 1200);
assert(/this\._rematesMios = \{ total: 0, alArco: 0 \}/.test(init), "[4] init() vuelve la cuenta a cero");
console.log("[1-4] " + t2);

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
