/* PAMPA STAR · EL PASE DEL RIVAL SE VE EN LA VIÑETA (15/nov)
   Rodri: "veo que ellos pueden dar pases y no hay animación cuando la hacen".
   Su pase solo se veía viajar en el mapa (pase_rival_viaja.test.js), que en
   pantalla partida casi no se mira.
     [1] el pase que deja al receptor en tu último tercio
         (ataque_rival.peligro_desde) abre la viñeta del pase, uno por pelota,
         y la lógica del pase no cambia (es solo lo que se ve)
     [2] escenaPase con deEllos: el que la toca y el que la recibe con las
         figuras del rival, el que se tira de los tuyos, y el cartel en rojo
         si salió (malo para vos)
   node phaser/test/pase_rival_se_ve.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
function leer(f) { return fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"); }
var M = leer("scenes/match.js"), V9 = leer("scenes/escenas_v9.js"), P = leer("logic/partido.js"), B = JSON.parse(leer("data/balance.json"));

var AT = B.partido.ataque_rival;
assert(AT.peligro_desde > 0 && AT.peligro_desde < 0.5, "[1] peligro_desde es tu último tercio o menos (" + AT.peligro_desde + ")");
assert(/else if \(paseDesde && !this\._paseRivalVisto && this\.estado === "LIBRE" && this\.hayEscenas\(\) && this\.escenaPase\n\s*&& st\.rivales\[st\.portadorRival\]\.x < st\.W \* window\.PampaPartido\.ataqueRival\(st\)\.peligro_desde\)/.test(M), "[1] SÍNTOMA: el pase de ellos a tu tercio no se veía");
assert(/if \(st\.posesion === "mia"\) this\._paseRivalVisto = false;/.test(M) && /\n    this\._paseRivalVisto = false;/.test(M), "[1] uno por pelota, y se limpia al arrancar");
assert(!/peligro_desde/.test(P), "[1] la lógica del pase (paseRival) no se toca");
var i = M.indexOf("  verPaseRival(de, a) {"), vr = M.slice(i, M.indexOf("\n  }\n", i));
assert(/deEllos: true/.test(vr) && /win: true/.test(vr) && /alFinal: \(\) => this\.reanudarLibre\(\)/.test(vr) && /st\.modo = "congelado";/.test(vr), "[1] la viñeta congela el partido y lo devuelve al terminar");

assert(/figuraDePlano\("pared", cfg\.pateador, ellos,/.test(V9) && /figuraDePlano\("corriendo", cfg\.receptor, ellos,/.test(V9) && /figuraDePlano\("barrida", cfg\.cortador, !ellos,/.test(V9), "[2] figuras de cada bando");
assert(/bueno = ellos \? !cfg\.win : !!cfg\.win/.test(V9) && (V9.match(/bueno \? 0x7ee08a : 0xe3503e/g) || []).length === 2, "[2] el color del cartel es el de tu lado");
assert(/aFavor: bueno/.test(V9), "[2] la onda (tinta o negativo) también");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
