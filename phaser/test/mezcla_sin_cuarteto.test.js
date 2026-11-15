/* PAMPA STAR · LA MEZCLA DE FÁBRICA NO PONE EL CUARTETO (15/nov)
   Rodri jugando: "la música pasó de salsa a rock. Me gustó el rock, no la
   salsa". La salsa es el cuarteto. balance.musica.mezcla.fuera lo saca de
   la rotación de fábrica; marcado a mano entre tus estilos, vuelve.
     [1] sin gustos, cien rotaciones y ninguna cae en el cuarteto
     [2] los otros tres siguen rotando
     [3] con el cuarteto entre tus gustos, suena
   node phaser/test/mezcla_sin_cuarteto.test.js */
"use strict";
var path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var O = require(path.join(RAIZ, "phaser/logic/opciones.js"));
var BAL = require(path.join(RAIZ, "phaser/data/balance.json"));
var AUD = require(path.join(RAIZ, "data/audio.json"));
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
function storage(gustos) {
  var m = { pampa_opciones_v1: JSON.stringify(Object.assign(O.porDefecto(BAL), { estilo: "mezcla", gustos: gustos })) };
  return { getItem: function (k) { return m[k] == null ? null : m[k]; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
}
var semilla = 7;
function rng() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }

var s = storage([]), vistos = {};
for (var t = 0; t < 100; t++) vistos[O.rotarMezcla(s, BAL, AUD, t, rng)] = true;
assert(!vistos.cuarteto, "[1] SÍNTOMA: la mezcla de fábrica ponía el cuarteto (" + Object.keys(vistos) + ")");
assert(vistos.rock && vistos.folklore && vistos.rap, "[2] rock, folklore y rap siguen rotando (" + Object.keys(vistos) + ")");

var g = storage(["cuarteto", "rock"]), vistosG = {};
for (var u = 0; u < 40; u++) vistosG[O.rotarMezcla(g, BAL, AUD, u, rng)] = true;
assert(vistosG.cuarteto, "[3] marcado a mano, el cuarteto suena (" + Object.keys(vistosG) + ")");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
