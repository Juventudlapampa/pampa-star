/* PAMPA STAR · EL FINAL DICE CUÁNTO REMATÓ TU EQUIPO (15/nov)
   Auditoría del 14/nov: el final del partido no tenía estadísticas. Ahora
   cada remate de tu equipo (desenlaceRemate y la Definición, con
   partido.contarRemate) y cada atajada de tu arquero (resolverAtajada) se
   cuentan en el estado del partido, y el final lo dice.
     [1] sin remates, el final lo dice
     [2] gol, atajada, córner y afuera: 4 remates, 3 al arco
     [3] el remate del rival que vuelve por el mismo plano (RR) no cuenta
     [4] la cuenta es del estado del partido: arranca en cero, la Definición
         también cuenta, y el arquero suma cuando ataja
     [5] retomar un partido guardado conserva la cuenta; una foto vieja sin
         remates no rompe nada
   node phaser/test/remates_final.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function partido(remates, rival, atajadas) {
  var E = PM.escena({ logica: ["phaser/logic/semana.js", "phaser/logic/save_master.js"] });
  var s = E.s;
  E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.nombreRival = "ESPEJO DE SAL";
  s.festejarGolPropio = function () { return 0; };
  s.anotarGolPropio = function () { };
  s._afueraDichos = {};
  if (rival) s._remRival = {};
  remates.forEach(function (o) { s.desenlaceRemate({ outcome: o, keeperWins: o !== "gol" }, { diferir: true }); });
  s._remRival = null;
  if (atajadas) s.st.atajadasTuArquero = atajadas;
  s.st.minuto = 90;
  s.finDelPartido();
  return E.textos().filter(function (x) { return /^Tu equipo /.test(x); })[0] || "";
}

var t1 = partido([]);
assert(t1 === "Tu equipo no remató en todo el partido", "[1] sin remates (\"" + t1 + "\")");
var t2 = partido(["gol", "atajada", "corner", "afuera"]);
assert(t2 === "Tu equipo remató 4 veces, 3 al arco", "[2] SÍNTOMA: el final sin cómo se jugó (\"" + t2 + "\")");
var t3 = partido(["atajada", "gol"], true);
assert(t3 === "Tu equipo no remató en todo el partido", "[3] el remate del rival no es tuyo (\"" + t3 + "\")");
var t4 = partido(["afuera"], false, 2);
assert(t4 === "Tu equipo remató 1 vez, 0 al arco. Tu arquero atajó 2", "[4] con las atajadas (\"" + t4 + "\")");
var E = PM.escena({ logica: ["phaser/logic/save_master.js"] }), P = E.W.PampaPartido, st = E.s.st;
assert(st.rematesMios === 0 && st.alArcoMios === 0 && st.atajadasTuArquero === 0, "[4] el partido nuevo arranca en cero");
var D = fs.readFileSync(path.join(__dirname, "..", "scenes", "definicion_ui.js"), "utf8");
assert(/P\.contarRemate\(st, res\.outcome\)/.test(D), "[4] la Definición también cuenta tu remate");
P.contarRemate(st, "bloqueado"); P.contarRemate(st, "gol");
assert(st.rematesMios === 2 && st.alArcoMios === 1, "[4] el bloqueado no va al arco");
st.atajadasTuArquero = 3; st.golesMio = 1; st.minuto = 30;
var SM = E.W.PampaSaveMaster, mp = { temporadaN: 1, fecha: 2, rival: "TOAY" };
var foto = JSON.parse(JSON.stringify(SM.fotoDelPartido(st, mp, [])));
var st2 = P.crearPartido({ bal: st.bal, mios: [], rivales: [], rng: function () { return 0.5; } });
assert(SM.retomarPartido(st2, mp, foto) && st2.rematesMios === 2 && st2.alArcoMios === 1 && st2.atajadasTuArquero === 3, "[5] retomar conserva la cuenta");
delete foto.remates;
var st3 = P.crearPartido({ bal: st.bal, mios: [], rivales: [], rng: function () { return 0.5; } });
assert(SM.retomarPartido(st3, mp, foto) && st3.rematesMios === 0, "[5] la foto vieja sin remates arranca de cero");
console.log("[1-5] " + t2 + " | " + t4);

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
