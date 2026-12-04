/* PAMPA STAR · LA VIÑETA DE LA SEMANA CON JUGADORAS (4/dic)
   Rodri, jugando de jugadora: "es chica y se pelean chicos". El evento con
   "vineta_jugadora" muestra esa viñeta cuando la carrera es de jugadora; si
   no la tiene, la de siempre.
     [1] cada vineta_jugadora existe, es WebP, mide 640 x 320 y no es la misma
         que la de siempre
     [2] está en el precache del service worker (se juega sin red)
     [3] vistaEvento la elige con PampaGenero.esFemenino sobre el save
   node phaser/test/vinetas_jugadora.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var E = require(path.join(RAIZ, "data/eventos_temporada.json"));
var SW = fs.readFileSync(path.join(RAIZ, "phaser/sw.js"), "utf8");
E.eventos.filter(function (e) { return e.vineta_jugadora; }).forEach(function (e) {
  var f = path.join(RAIZ, "assets/vinetas", e.vineta_jugadora + ".webp");
  var b = fs.existsSync(f) ? fs.readFileSync(f) : null;
  assert(b && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP", "[1] " + e.id + ": " + e.vineta_jugadora + ".webp existe y es WebP");
  if (b && b.toString("ascii", 12, 16) === "VP8 ") {
    var w = b.readUInt16LE(26) & 0x3fff, h = b.readUInt16LE(28) & 0x3fff;
    assert(w === 640 && h === 320, "[1] " + e.id + ": 640 x 320 (" + w + " x " + h + ")");
  }
  assert(e.vineta_jugadora !== e.vineta, "[1] " + e.id + ": la de jugadora no es la misma que la de siempre");
  assert(SW.indexOf('"assets/vinetas/' + e.vineta_jugadora + '.webp"') >= 0, "[2] " + e.id + ": " + e.vineta_jugadora + ".webp está en el precache de sw.js");
});
var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/master.js"), "utf8").replace(/\r\n/g, "\n");
var i = M.indexOf("  vistaEvento(rival, alSeguir) {"), cuerpo = M.slice(i, M.indexOf("\n  }\n", i));
assert(/ev0\.vineta_jugadora && window\.PampaGenero\.esFemenino\(this\.save\) \? Object\.assign\(\{\}, ev0, \{ vineta: ev0\.vineta_jugadora \}\) : ev0/.test(cuerpo), "[3] vistaEvento usa la viñeta de jugadora cuando la carrera es de jugadora");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
