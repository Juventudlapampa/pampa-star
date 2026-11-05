/* PAMPA STAR · SE JUEGA MÁS DE LO QUE SE MIRA
   Tercera auditoría del 4/nov (brecha 3): cada duelo traía unos 4,5 s de
   ACCIÓN en el mapa sin nada que hacer. Es flujo.cada_ms (3200 ms de
   simulación sin rival cerca) pasado a reloj real con el latido de 440 ms
   por cada 300 ms simulados: 4,7 s. El recorte va en el latido del juego
   (balance.pulso.latido_juego_ms) y no en flujo: la simulación corre igual
   latido por latido, así que los goles, las decisiones por partido y el
   reloj del partido no cambian; solo pasa más rápido en la pantalla. El
   latido de siempre (latido_ms) sigue marcando el pulso del cursor y la
   zancada del panel.
   node phaser/test/espera_accion.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) { ok++; console.log("  ✓ " + m); } else { mal++; console.log("  ✗ " + m); } }
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8").replace(/\r\n/g, "\n"); }

var BAL = JSON.parse(leer("data/balance.json"));
var PU = BAL.pulso, FL = BAL.flujo;
var real = function (simMs) { return simMs * PU.latido_juego_ms / PU.dt_ms / 1000; };

assert(PU.latido_juego_ms >= 200 && PU.latido_juego_ms < PU.latido_ms, "balance.pulso.latido_juego_ms existe, es jugable y más corto que latido_ms (" + PU.latido_juego_ms + ")");
assert(real(FL.cada_ms) <= 3, "sin rival cerca, la ACCIÓN en el mapa dura 3 s o menos (" + real(FL.cada_ms).toFixed(2) + " s; era 4,7)");
assert(real(FL.min_ms) >= 1.5, "y alcanza para leer la jugada: al menos 1,5 s entre decisiones con un rival cerca (" + real(FL.min_ms).toFixed(2) + " s)");
assert(PU.dt_ms === 300 && FL.cada_ms === 3200 && FL.min_ms === 2500, "la simulación no se tocó: mismo dt y mismos tiempos del flujo (mismo balance de goles)");
assert(1000 / PU.latido_ms <= 3, "el cursor sigue respirando a 3 veces por segundo o menos (latido_ms " + PU.latido_ms + ")");

var MATCH = leer("scenes/match.js");
assert(/const latido = PU\.latido_juego_ms;/.test(MATCH), "el update del partido late con latido_juego_ms");
var FLU = leer("test/flujo.test.js");
assert(/const LATIDO = BAL\.pulso\.latido_juego_ms/.test(FLU), "la medición de flujo.test.js usa el mismo latido que el juego");

console.log("\nespera_accion: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
