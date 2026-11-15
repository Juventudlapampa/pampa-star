/* PAMPA STAR · LA HINCHADA DEL GOL Y LA ATAJADA, EN TINTA (15/nov)
   Rodri: "fijate los muñequitos atrás que saltan, eso quedó mal". Era una
   banda azul de 96 px arriba del cine con redondeles y rectángulos de
   colores. Ahora es la hinchada de las jugadas (onda_ui.js, tribuna): en
   tinta, en primer plano, brazos arriba, quieta con movimiento suave.
     [1] tribunaSaltando ya no dibuja la banda ni los redondeles
     [2] usa PampaOnda.tribunaDeFestejo, que respeta el movimiento suave
   node phaser/test/tribuna_festejo.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
function leer(f) { return fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"); }
var M = leer("scenes/match.js"), O = leer("scenes/onda_ui.js");
var i = M.indexOf("  tribunaSaltando() {"), t = M.slice(i, M.indexOf("\n  }\n", i));
assert(i > 0 && !/fillRect\(0, 0, 960, 96\)/.test(t) && !/add\.circle/.test(t), "[1] SÍNTOMA: la banda azul con redondeles");
assert(/window\.PampaOnda\.tribunaDeFestejo\(this\)/.test(t), "[2] la hinchada de las jugadas");
assert(/tribunaDeFestejo: function \(sc\) \{\n\s*tribuna\(sc, true, \{ quieto: sc\.movimientoSuave\(\) \}\);/.test(O), "[2] a favor y con el movimiento suave");
if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
