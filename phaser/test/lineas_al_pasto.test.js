/* PAMPA STAR · LAS LÍNEAS DE CAL NO CRUZAN EL CIELO (15/nov)
   Rodri, con captura del viaje de un remate de costado: dos líneas blancas
   que salían del pasto y cruzaban el cielo en diagonal. En la pintura
   "profunda" (cine_arte.js) la cancha gira alrededor del arco (LG.giro) y la
   línea de gol va de -W a 2W: girada, se metía arriba del horizonte.
     [1] las líneas se pintan recortadas al pasto (clip debajo del horizonte),
         antes del giro
   node phaser/test/lineas_al_pasto.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var A = fs.readFileSync(path.join(__dirname, "..", "scenes/cine_arte.js"), "utf8").replace(/\r\n/g, "\n");
var i = A.indexOf("    profunda: function (c, pal, r, o) {"), p = A.slice(i, A.indexOf("\n    },\n", i));
var clip = p.indexOf("c.rect(0, yHor - 7, W, H); c.clip();"), giro = p.indexOf("c.rotate(giro)");
assert(clip > 0 && giro > clip, "[1] SÍNTOMA: las líneas giradas cruzaban el cielo");
assert(p.indexOf("c.restore();", giro) > giro, "[1] y el recorte se suelta antes de los palos");
if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
