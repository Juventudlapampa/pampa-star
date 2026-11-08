/* ============================================================================
   PAMPA STAR · LO QUE DICE PICHI AL FINAL (sexta auditoría del 7/nov, brecha 6)

   Visto jugando: después de un 4-0, "A la ducha fría, como siempre", y "El
   fútbol pampeano no perdona ni regala" en tres partidos, dos ganados. El
   relator se creaba en cada partido y su bolsa empezaba de cero.
     [1] la data trae una lista por resultado, de cuatro frases o más
     [2] relatar("final") elige la lista por el marcador: goleada, ganado,
         empate, perdido y goleada en contra
     [3] con la memoria (la de la sesión o la de la temporada) una frase no se
         repite entre partidos hasta que se agotan, y al agotarse no repite la última
     [4] conectado: match.js le pasa la memoria al relator y la devuelve con
         el resultado; master.js la guarda por temporada y el save la valida

   Corré:  node phaser/test/relator_final.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var R = require("../logic/relator.js"), SM = require("../logic/save_master.js");
var REL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "data", "relatos.json"), "utf8"));
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var CASOS = ["final_goleada", "final_gana", "final_empate", "final_pierde", "final_goleada_contra"];

/* [1] */
CASOS.forEach(function (k) { assert(Array.isArray(REL.relator[k]) && REL.relator[k].length >= 4, "[1] " + k + " con cuatro frases o más"); });
assert(!(REL.relator.final_goleada || []).concat(REL.relator.final_gana || []).some(function (f) { return /ducha fría|no perdona/.test(f); }), "[1] ganando no se manda a la ducha fría");

/* [2] */
function finalCon(mio, rival) {
  var E = PM.escena({});
  var s = E.s;
  s.relatar = E.W.PampaMatch.prototype.relatar;
  s.REL = E.W.PampaRelator ? E.W.PampaRelator.crear(REL, {}) : R.crear(REL, {});
  s.tickerTxt = {}; s._cartelGolHasta = 0; s.time = { now: 0, delayedCall: function () { } };
  s.FLAGS = s.FLAGS || {};
  var dicho = null;
  s.vinietaRelator = function (f) { dicho = f; };
  s.anunciarEnTicker = function (f) { dicho = f; };
  s.st.golesMio = mio; s.st.golesRival = rival;
  s.relatar("final");
  return dicho;
}
var nom = "ESPEJO DE SAL";
var de = function (k) { return REL.relator[k].map(function (f) { return f.replace(/\{rival\}/g, nom).replace(/\{pueblo\}/g, "La Pampa"); }); };
[[4, 0, "final_goleada"], [3, 0, "final_goleada"], [2, 1, "final_gana"], [1, 1, "final_empate"], [0, 1, "final_pierde"], [1, 4, "final_goleada_contra"]].forEach(function (c) {
  var f = finalCon(c[0], c[1]);
  assert(f && de(c[2]).indexOf(f) >= 0, "[2] SÍNTOMA DE LA DUCHA FRÍA CON 4-0: con " + c[0] + "-" + c[1] + " sale de " + c[2] + " (" + f + ")");
});
console.log("[2] 4-0: " + finalCon(4, 0) + " | 1-1: " + finalCon(1, 1) + " | 0-1: " + finalCon(0, 1));

/* [3] */
var mem = {}; CASOS.forEach(function (k) { mem[k] = []; });
var dichas = [];
for (var p = 0; p < 9; p++) dichas.push(R.crear(REL, { memoria: mem }).frase("final_gana"));
var n = REL.relator.final_gana.length;
assert(new Set(dichas.slice(0, n)).size === n, "[3] en " + n + " partidos ganados, " + n + " frases distintas (" + new Set(dichas.slice(0, n)).size + ")");
assert(dichas.every(function (x, i) { return i === 0 || x !== dichas[i - 1]; }), "[3] al agotarse, nunca la misma dos partidos seguidos");
var sinMem = R.crear(REL, { rng: function () { return 0; } });
assert(sinMem.frase("final_gana") && R.crear(REL, { rng: function () { return 0.5; }, memoria: { final_gana: [] } }).frase("saque"), "[3] las demás situaciones siguen con su bolsa de siempre");

/* [4] */
var MJ = fs.readFileSync(path.join(__dirname, "..", "scenes", "match.js"), "utf8");
var MS = fs.readFileSync(path.join(__dirname, "..", "scenes", "master.js"), "utf8");
assert(/PampaRelator\.crear\([^)]*memoria/.test(MJ), "[4] match.js le pasa la memoria al relator");
assert(/registry\.(get|set)\("relator_final"/.test(MJ), "[4] fuera del Master, la memoria vive en la sesión");
assert(/relator: this\._memFinal/.test(MJ), "[4] y vuelve con el resultado del Master");
assert(/this\.save\.relator = \{ temporadaN: res\.temporadaN, usados: res\.relator \}/.test(MS) && /relator: this\.save\.relator && this\.save\.relator\.temporadaN === c\.temporadaN/.test(MS), "[4] master.js la guarda por temporada y la manda a la fecha");
var T = require("../logic/temporada.js"), Ma = require("../logic/master.js");
var DIV = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "data", "divisiones.json"), "utf8"));
var ids = Ma.DIVISIONES.map(function (x) { return x.id; }), rivalesDe = function (d) { return DIV.divisiones[d].rivales; };
var base = { v: SM.VERSION, club: "Atlético Toay", pueblo: "Toay", division: "regional", temporadaN: 2, titulos: [],
  temporada: T.crear({ division: "regional", miClub: "Atlético Toay", rivales: rivalesDe("regional"), semilla: 7 }) };
var bueno = { temporadaN: 2, usados: { final_gana: [1, 3] } };
var r1 = SM.sanear(JSON.stringify(Object.assign({}, base, { relator: bueno })), ids, { rivalesDe: rivalesDe });
assert(r1.save && JSON.stringify(r1.save.relator) === JSON.stringify(bueno), "[4] sanear conserva lo que Pichi ya dijo");
var r2 = SM.sanear(JSON.stringify(Object.assign({}, base, { relator: { temporadaN: 2, usados: { final_gana: "x" } } })), ids, { rivalesDe: rivalesDe });
assert(r2.save && r2.save.relator === undefined, "[4] y borra lo que no tiene forma");

console.log(mal ? "✗ " + mal + " FALLARON (" + ok + " ok)" : "✓ lo que dice Pichi al final: " + ok + " ok");
process.exit(mal ? 1 : 0);
