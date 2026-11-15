/* PAMPA STAR · EL FINAL DICE CUÁNTO REMATÓ CADA EQUIPO (15/nov)
   Auditoría del 14/nov: el final del partido no tenía estadísticas. Ahora
   los remates de los dos equipos y las atajadas de tu arquero se cuentan en
   el estado del partido (partido.contarRemate, resolverAtajada) y el final
   lo dice en un renglón.
     [1] sin remates, el final lo dice
     [2] gol, atajada, córner y afuera tuyos: 4 remates, 3 al arco
     [3] el remate del rival que vuelve por el mismo plano (RR) no es tuyo
     [4] los del rival: resolverAtajada cuenta cada uno al arco; el bloqueado,
         el afuera y el palo los cuentan escenaRemateRival, la Definición y el
         frente, sin ir al arco
     [5] la cuenta arranca en cero; retomar un partido guardado la conserva y
         una foto sin remates arranca de cero
   node phaser/test/remates_final.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var leer = function (f) { return fs.readFileSync(path.join(__dirname, "..", f), "utf8"); };

function partido(remates, rr, antes) {
  var E = PM.escena({ logica: ["phaser/logic/semana.js", "phaser/logic/save_master.js"] });
  var s = E.s;
  E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.nombreRival = "ESPEJO DE SAL";
  s.festejarGolPropio = function () { return 0; };
  s.anotarGolPropio = function () { };
  s._afueraDichos = {};
  if (antes) antes(s.st, E.W.PampaPartido);
  if (rr) s._remRival = {};
  remates.forEach(function (o) { s.desenlaceRemate({ outcome: o, keeperWins: o !== "gol" }, { diferir: true }); });
  s._remRival = null;
  s.st.minuto = 90;
  s.finDelPartido();
  return E.textos().filter(function (x) { return /^Remates: /.test(x); })[0] || "";
}

var t1 = partido([]);
assert(t1 === "Remates: tu equipo ninguno, ESPEJO DE SAL ninguno", "[1] sin remates (\"" + t1 + "\")");
var t2 = partido(["gol", "atajada", "corner", "afuera"]);
assert(t2 === "Remates: tu equipo 4 (3 al arco), ESPEJO DE SAL ninguno", "[2] SÍNTOMA: el final sin cómo se jugó (\"" + t2 + "\")");
var t3 = partido(["atajada"], true);
assert(t3 === "Remates: tu equipo ninguno, ESPEJO DE SAL ninguno", "[3] el plano del rival no suma a tu equipo (\"" + t3 + "\")");

var t4 = partido(["afuera"], false, function (st, P) {
  P.resolverAtajada(st, "atajar", function () { return 0.5; }, 0, false);
  P.resolverAtajada(st, "atajar", function () { return 0.5; }, 0, false);
  P.resolverAtajada(st, "atajar", function () { return 0.5; }, 0, true);
  P.contarRemate(st, "bloqueado", true); P.contarRemate(st, "palo", true);
});
assert(t4 === "Remates: tu equipo 1 (0 al arco), ESPEJO DE SAL 5 (3 al arco). Tu arquero atajó 2", "[4] los del rival y las atajadas (\"" + t4 + "\")");
var V9 = leer("scenes/escenas_v9.js"), DF = leer("scenes/definicion_ui.js"), FR = leer("scenes/frente_ui.js");
assert(/if \(lectura\.bloqueado\) P\.contarRemate\(st, "bloqueado", true\)/.test(V9), "[4] el bloqueo del remate rival cuenta");
assert(/P\.contarRemate\(st, "bloqueado", true\)/.test(DF) && /P\.contarRemate\(st, res\.outcome\)/.test(DF), "[4] la Definición cuenta los dos lados");
assert(/PampaPartido\.contarRemate\(st, res\.resultado, true\)/.test(FR), "[4] el afuera y el palo del rival en el frente cuentan");

var E = PM.escena({ logica: ["phaser/logic/save_master.js"] }), P = E.W.PampaPartido, st = E.s.st;
assert(st.rematesMios === 0 && st.alArcoMios === 0 && st.rematesRival === 0 && st.alArcoRival === 0 && st.atajadasTuArquero === 0, "[5] el partido nuevo arranca en cero");
P.contarRemate(st, "bloqueado"); P.contarRemate(st, "gol");
st.rematesRival = 4; st.alArcoRival = 3; st.atajadasTuArquero = 2; st.golesMio = 1; st.minuto = 30;
var SM = E.W.PampaSaveMaster, mp = { temporadaN: 1, fecha: 2, rival: "TOAY" };
var foto = JSON.parse(JSON.stringify(SM.fotoDelPartido(st, mp, [])));
var st2 = P.crearPartido({ bal: st.bal, mios: [], rivales: [], rng: function () { return 0.5; } });
assert(SM.retomarPartido(st2, mp, foto) && st2.rematesMios === 2 && st2.alArcoMios === 1 && st2.rematesRival === 4 && st2.alArcoRival === 3 && st2.atajadasTuArquero === 2, "[5] retomar conserva la cuenta");
delete foto.remates;
var st3 = P.crearPartido({ bal: st.bal, mios: [], rivales: [], rng: function () { return 0.5; } });
assert(SM.retomarPartido(st3, mp, foto) && st3.rematesMios === 0 && st3.rematesRival === 0, "[5] la foto sin remates arranca de cero");
console.log("[1-5] " + t2 + " | " + t4);

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
