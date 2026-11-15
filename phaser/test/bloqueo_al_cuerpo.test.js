/* PAMPA STAR · LA QUE BLOQUEAN VA AL CUERPO (15/nov)
   Rodri, con captura: "bloqueo raro... le pega en el costado" y el arquero
   estirado cortado contra el borde derecho. escenaRemateRival mandaba la
   pelota a un punto fijo (560, H/2) y ponía al arquero en x 840 sin mirar lo
   que mide la estirada.
     [1] la que frenan va al pecho de la figura del que bloquea
     [2] el arquero del fondo entra entero en la pantalla
   node phaser/test/bloqueo_al_cuerpo.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var V = fs.readFileSync(path.join(__dirname, "..", "scenes/escenas_v9.js"), "utf8").replace(/\r\n/g, "\n");
assert(/var f0 = figs\[0\], destino = frena && f0 \? \{ x: f0\.x - f0\.displayWidth \* 0\.12, y: f0\.y - f0\.displayHeight \* 0\.12 \}/.test(V), "[1] SÍNTOMA: la pelota iba a un punto fijo y le pegaba de costado");
assert(/targets: bola, x: destino\.x, y: destino\.y/.test(V) && !/var destinoX = frena \? 560 : 830;/.test(V), "[1] el vuelo usa ese destino");
assert(/if \(arqSpr\) arqSpr\.x = Math\.min\(arqSpr\.x, W - arqSpr\.displayWidth \/ 2 - 8\);/.test(V), "[2] el arquero no se corta en el borde");
if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
