/* PAMPA STAR · EL GOL DEL CINE Y EL DEL JUGADÓN TAMBIÉN SON REMATES (nov 2026)
   Auditoría jugando: partido 1 a 2 con un gol tuyo y el final decía
   "Remates: tu equipo ninguno". El remate de frente al arco que termina en
   gol estalla en planoDesenlace sin pasar por desenlaceRemate (que es quien
   cuenta), y el súper tiro del jugadón tampoco contaba.
     [1] en planoDesenlace, el gol tuyo se cuenta antes de anotarse, una vez
     [2] el súper tiro del jugadón cuenta su remate, sea gol, atajada o afuera
     [3] contarRemate: el gol y la atajada van al arco, el afuera no
   node phaser/test/remates_gol_cine.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var leer = function (f) { return fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"); };

var M = leer("scenes/match.js");
var i = M.indexOf("const hastaLaExplosion = this.golPropio() || 0;");
assert(i > 0, "[1] match.js tiene el gol del cine");
var antes = M.slice(i - 400, i);
assert(/window\.PampaPartido\.contarRemate\(this\.st, "gol"\);\s*$/.test(antes), "[1] SÍNTOMA: el gol del cine no cuenta su remate");
var d0 = M.lastIndexOf("  planoDesenlace(", i), d1 = M.indexOf("\n  }\n", i);
assert(d0 > 0 && (M.slice(d0, d1).match(/contarRemate\(/g) || []).length === 1, "[1] y lo cuenta una sola vez en todo el plano (los otros desenlaces van por desenlaceRemate)");

var J = leer("scenes/jugadon_ui.js");
var j0 = J.indexOf("jugadonTirar("), j1 = J.indexOf("this.SFX && this.SFX.kickFuerte", j0);
assert(j0 > 0 && j1 > j0 && (J.slice(j0, j1).match(/PampaPartido\.contarRemate\(st, /g) || []).length === 1, "[2] SÍNTOMA: el súper tiro del jugadón no cuenta su remate");

var P = require("../logic/partido.js");
var st = { rematesMios: 0, alArcoMios: 0 };
P.contarRemate(st, "gol"); P.contarRemate(st, "atajada"); P.contarRemate(st, "afuera");
assert(st.rematesMios === 3 && st.alArcoMios === 2, "[3] tres remates, dos al arco (" + st.rematesMios + ", " + st.alArcoMios + ")");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
