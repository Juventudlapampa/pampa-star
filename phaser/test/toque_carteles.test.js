/* PAMPA STAR · EL CABEZAZO PIFIADO NO PISA EL CARTEL QUE SIGUE (15/nov)
   Rodri, con captura: "¡LA PIFIASTE!" y "de cabeza · pifiada, el anillo
   quedó corto" seguían arriba cuando salía "¡LA RECUPERÓ EL 3!": dos carteles
   grandes a la vez. Sin contacto, la cancha de EL TOQUE se queda para ver
   adónde va la pelota, pero los textos del contacto ya se leyeron (1,2 s).
     [1] toqueResolver guarda el porqué (tq.porque)
     [2] toqueCerrar sin contacto apaga la lectura y el porqué y deja la cancha
   node phaser/test/toque_carteles.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var T = fs.readFileSync(path.join(__dirname, "..", "scenes/toque_ui.js"), "utf8").replace(/\r\n/g, "\n");
assert(/this\.cineContent\.add\(t2\);\n\s*tq\.porque = t2;/.test(T), "[1] el porqué queda guardado");
var i = T.indexOf("    toqueCerrar(salida) {"), c = T.slice(i, T.indexOf("\n    },\n", i));
assert(/else \{[\s\S]*tq\.lectura\.setVisible\(false\);\n\s*tq\.porque\.setVisible\(false\);\n\s*this\._tqSigue = tq;/.test(c), "[2] SÍNTOMA: sin contacto, ¡LA PIFIASTE! quedaba debajo del cartel siguiente");
assert(/if \(salida\.res\.contacto\) this\.limpiarContenido\(\);/.test(c), "[2] con contacto se limpia todo, como antes");
if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
