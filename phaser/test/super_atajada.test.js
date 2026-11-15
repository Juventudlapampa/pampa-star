/* PAMPA STAR · LA SÚPER ATAJADA TIENE SU MOMENTO (15/nov)
   Rodri: "la súper atajada es igual que el resto, hacele cosas distintas".
   Se distinguía solo por el cartel: el plano era el de puños de siempre.
     [1] escenas_v9 le avisa al plano que fue súper (y no si fue gol o dividida)
     [2] planoDesenlace: va al ángulo, cuadro de impacto en tinta sobre papel
         (con cupo de destello y sin movimiento suave), se queda volando con
         la pelota y cae abrazado a ella; los tiempos en balance.epica
     [3] el cartel de la súper sale en amarillo y dice SÚPER ATAJADA con letras
   node phaser/test/super_atajada.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
function leer(f) { return fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"); }
var V9 = leer("scenes/escenas_v9.js"), M = leer("scenes/match.js"), B = JSON.parse(leer("data/balance.json"));

assert(/superAtajada: lectura\.eleccion === "super" && !res\.golRival && !res\.dividida,/.test(V9), "[1] SÍNTOMA: el plano no sabía que era la súper");

var i = M.indexOf("  planoDesenlace() {"), P = M.slice(i, M.indexOf("\n  }\n", i));
assert(/const superA = !!\(RR && RR\.superAtajada\);/.test(P) && /corner \|\| superA \? A\.w \/ 2 - 40 : 40/.test(P), "[2] la súper va al ángulo");
var s = P.slice(P.indexOf("if (superA) {"), P.indexOf("if (RR) {\n          /* tu arquero la despeja"));
assert(s.length > 0, "[2] la súper tiene su rama, antes que la de puños");
assert(/!this\.movimientoSuave\(\) && this\.cupoDestello\(\)/.test(s) && /arq\.setTintFill\(0x0a1f13\)/.test(s) && /arq\.clearTint\(\)/.test(s), "[2] cuadro de impacto en tinta, con cupo y sin movimiento suave");
assert(/EP\.super_impacto_ms/.test(s) && /EP\.super_vuelo_ms/.test(s) && /alPiso\(\)/.test(s) && /RR\.revelar\(\)/.test(s), "[2] se queda volando, cae y se revela");
assert(!/despeje_celeste/.test(s), "[2] la súper no usa la pose de puños");
assert(B.epica.super_impacto_ms > 0 && B.epica.super_impacto_ms <= 300 && B.epica.super_vuelo_ms > 0, "[2] los tiempos en balance.epica (impacto hasta 300 ms)");

assert(/"¡SÚPER ATAJADA!"/.test(V9) && /lectura\.eleccion === "super" && !res\.dividida \? 0xffd84d : 0x5bb8e8/.test(V9), "[3] el cartel de la súper, en amarillo y con letras");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
