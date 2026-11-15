/* PAMPA STAR · CADA CLUB RIVAL CON SU PLANTEL, TAMBIÉN EN EL PARTIDO RÁPIDO (15/nov)
   Auditoría del 14/nov ("todos los rivales con la misma cara"). Medido en el
   panel: en el partido rápido Cardo Ruso, Alpataco y Espejo de Sal salían con
   los mismos once (1 Tomi, 2 Eze, 3 Lucho...), y con los mismos nombres, las
   mismas caras. El Master ya sacaba los rivales del pozo según el club desde
   el 23/oct (masterPartido.rival); el partido rápido no tiene masterPartido y
   el rival viene en partidoRapido.rival.
     [1] la semilla del plantel rival sale del club, del Master o del rápido
     [2] la regla del pozo, corrida: dos clubes distintos dan once distintos
   node phaser/test/rivales_por_club.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8").replace(/\r\n/g, "\n");

/* [1] */
assert(/const prR = mpE \? null : this\.game\.registry\.get\("partidoRapido"\);/.test(M), "[1] el partido rápido lee su rival");
assert(/const clubR = \(mpE && mpE\.rival\) \|\| \(prR && prR\.rival\);/.test(M), "[1] SÍNTOMA: el plantel rival no dependía del club en el partido rápido");
assert(/const semR = clubR \? String\(clubR\)/.test(M), "[1] la semilla sale del club");

/* [2] la misma regla que armarPlanteles, sobre el roster de verdad */
var R = require(path.join(RAIZ, "data/roster_pampeano.json"));
var slots = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
function plantel(club) {
  var pool = R.jugadores.slice();
  var semR = String(club).split("").reduce(function (a, c) { return (a * 31 + c.charCodeAt(0)) >>> 0; }, 7);
  return slots.map(function (s, i) {
    var cand = pool.reduce(function (arr, j, q) { if (j.posicion_motor === s) arr.push(q); return arr; }, []);
    var k = cand.length ? cand[(semR + i * 7) % cand.length] : -1;
    return k >= 0 ? pool.splice(k, 1)[0].nombre : null;
  }).join(",");
}
var a = plantel("Cardo Ruso FC"), b = plantel("Espejo de Sal");
assert(a !== b, "[2] dos clubes, dos planteles (" + a + " / " + b + ")");
assert(plantel("Cardo Ruso FC") === a, "[2] el mismo club, el mismo plantel");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
