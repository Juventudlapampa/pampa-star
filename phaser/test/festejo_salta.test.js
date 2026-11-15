/* PAMPA STAR · EL QUE FESTEJA SALTA (15/nov)
   Rodri: "no hay festejos, algún salto, alguna animación". En la revelación
   del gol la pose de festejo quedaba quieta.
     [1] con festejo (o festejo de espaldas), dos saltos cortos con tween
     [2] quieto con movimiento suave; los números en balance.feel
   node phaser/test/festejo_salta.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var M = fs.readFileSync(path.join(__dirname, "..", "scenes/match.js"), "utf8").replace(/\r\n/g, "\n");
var B = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data/balance.json"), "utf8"));
assert(/if \(\/\^festejo\/\.test\(finId \|\| ""\) && !this\.movimientoSuave\(\)\) \{\n\s*this\.tweens\.add\(\{ targets: sp, y: sp\.y - FS\.festejo_salto_px, duration: this\.msV\(FS\.festejo_salto_ms\), ease: "Quad\.easeOut", yoyo: true, repeat: 1 \}\);/.test(M), "[1] SÍNTOMA: el festejo quedaba quieto");
assert(B.feel.festejo_salto_px > 0 && B.feel.festejo_salto_px <= 60 && B.feel.festejo_salto_ms >= 100, "[2] el salto en balance.feel, corto");
if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
