/* PAMPA STAR · EN EL SAQUE LAS FICHAS DEL MAPA NO SE ENCIMAN (15/nov)
   Auditoría del 14/nov: en el saque, con los 22 juntos en el medio, las fichas
   quedaban encimadas. El separador hacía seis vueltas y recién después
   recortaba contra el borde del mapa, y el recorte volvía a juntar lo separado.
     [1] 22 fichas amontonadas en el medio quedan todas separadas
     [2] amontonadas contra un borde, también, y ninguna sale del mapa
     [3] dos fichas en el mismo punto exacto se separan
   node phaser/test/fichas_saque.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var M = fs.readFileSync(path.join(__dirname, "..", "scenes/match.js"), "utf8").replace(/\r\n/g, "\n");
var i = M.indexOf("    const sep = 2 * RF + 2;");
var fin = M.indexOf("if (!pisadas) break;\n    }", i);
assert(i > 0 && fin > i, "match.js separa las fichas con la cuenta de pisadas");
var CUERPO = M.slice(M.lastIndexOf("    fichas.forEach(f => {", i), fin + "if (!pisadas) break;\n    }".length);
var Phaser = { Math: { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } } };
var separar = new Function("fichas", "R", "RF", "Phaser", CUERPO);

var RF = 14, R = { x: 105, y: 322, w: 620, h: 198 };
function azar(semilla) { var s = semilla; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function peorPar(F) {
  var peor = Infinity;
  for (var a = 0; a < F.length; a++) for (var b = a + 1; b < F.length; b++) peor = Math.min(peor, Math.hypot(F[a].x - F[b].x, F[a].y - F[b].y));
  return peor;
}
function adentro(F) { return F.every(function (f) { return f.x >= R.x + RF - 0.01 && f.x <= R.x + R.w - RF + 0.01 && f.y >= R.y + RF - 0.01 && f.y <= R.y + R.h - RF + 0.01; }); }

for (var k = 1; k <= 20; k++) {
  var r = azar(k * 7919), F = [];
  for (var n = 0; n < 22; n++) F.push({ x: R.x + R.w / 2 + (r() - 0.5) * 120, y: R.y + R.h / 2 + (r() - 0.5) * 60 });
  separar(F, R, RF, Phaser);
  assert(peorPar(F) >= 2 * RF, "[1] SÍNTOMA: en el saque " + k + " dos fichas quedan a " + peorPar(F).toFixed(1) + " px (piden " + 2 * RF + ")");
  var G = [];
  for (n = 0; n < 22; n++) G.push({ x: R.x + (r()) * 40, y: R.y + R.h / 2 + (r() - 0.5) * 80 });
  separar(G, R, RF, Phaser);
  assert(peorPar(G) >= 2 * RF && adentro(G), "[2] contra el borde " + k + ": " + peorPar(G).toFixed(1) + " px");
}
var D = [{ x: 400, y: 420 }, { x: 400, y: 420 }, { x: R.x + R.w / 2, y: R.y + R.h / 2 }, { x: R.x + R.w / 2, y: R.y + R.h / 2 }];
separar(D, R, RF, Phaser);
assert(peorPar(D) >= 2 * RF, "[3] dos en el mismo punto se separan");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
