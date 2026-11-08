/* ============================================================================
   PAMPA STAR · EL TIRO DICE CONTRA QUIÉN ES EL DUELO (sexta auditoría del
   7/nov, brecha 5)

   Visto jugando: en el primer cruce, recién sacado del medio, el TIRO decía
   "mejor, 90 aguante · 82%" y se leía como la chance de gol. Es el duelo con
   el que te marca (bloqueo > tiro); las dos veces terminó en córner. Ahora la
   bajada arranca por el rival y lleva la distancia y qué se gana.
     [1] con marca y lejos del área: "contra NOMBRE 82% · de lejos · si ganás, pateás · 90 aguante"
         con el % de chanceDuelo, sin tocarlo
     [2] en el teléfono (740x360) el corte de encajarTexto deja el nombre del rival
     [3] sin marca sigue como estaba (aguante y desde dónde, sin %)

   Corré:  node phaser/test/tiro_contra_quien.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var MET = require("./_metricas.js");
var PIEL = require("../logic/piel.js");
var BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function escena(x) {
  var E = PM.escena({
    logicaAntes: ["phaser/logic/duel.js", "phaser/logic/lectura.js"],
    logica: ["phaser/logic/cartas.js", "phaser/logic/jugadon.js", "phaser/logic/piel.js", "phaser/logic/tiro.js"],
    mixins: ["phaser/scenes/cartas_ui.js", "phaser/scenes/jugadon_ui.js", "phaser/scenes/toque_ui.js", "phaser/scenes/frente_ui.js"]
  });
  var s = E.s, st = s.st, W = E.W;
  W.PF = { texto: BAL.tipografia.texto, display: BAL.tipografia.display };
  W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.materializarDuelo = function () { };
  s.avisarSiTeEstudian = function () { };
  s.hayEscenas = function () { return true; };
  s.megaDisponible = function () { return null; };
  var vio = { cruz: null };
  s.abrirMenuCruz = function (c) { vio.cruz = c; };
  var i = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  st.ctrl = i; st.posesion = "mia"; st.mios[i].esVos = true; st.mios[i].aguante = 1000; st.mios[i].x = x; st.mios[i].y = st.H / 2;
  st.rivales[1].nombre = "Ramiro";
  return { s: s, st: st, W: W, vio: vio };
}

/* [1] */
var K = escena(0);
K.st.mios[K.st.ctrl].x = K.st.W / 2 + 40;
K.s.abrirMenuAtaque(1, false);
var E = K.vio.cruz && K.vio.cruz.opciones.E;
var tir = K.W.PampaPartido.accionesAtaque(K.st).find(function (a) { return a.id === "tiro"; });
var pct = Math.round(100 * K.W.PampaPartido.chanceDuelo(K.st, { accion: "tiro", poder: tir.poder, bonusRival: 0 }).chance);
var sub = (E && E.sub) || "";
assert(K.W.PampaPartido.puedeTirar(K.st) && !K.s.toqueEnArea(), "[1] control: de mitad de cancha rival se puede tirar y no es EL TOQUE");
assert(/^contra RAMIRO /.test(sub), "[1] SÍNTOMA DEL % LEÍDO COMO CHANCE DE GOL: la bajada arranca por el rival (" + sub + ")");
assert(sub.indexOf(pct + "%") >= 0 && sub.indexOf(pct + "%") < sub.indexOf(" · "), "[1] el % es el de chanceDuelo y va pegado al rival (" + pct + "%)");
assert(/ · de (lejos|cerca|media distancia) · /.test(sub), "[1] dice desde dónde");
assert(/si ganás, pateás/.test(sub) && sub.indexOf(BAL.aguante.costo_tiro + " aguante") > 0, "[1] dice qué se gana y lo que cuesta");
console.log("[1] " + sub);

/* [2] */
var L = BAL.legibilidad, CZ = L.cruz, ancho = CZ.E[2] - 2 * CZ.aire;
[[960, 540], [740, 360]].forEach(function (p) {
  var f = PIEL.factorTexto(Math.min(p[0] / 960, p[1] / 540), L.telefono), px = PIEL.tamTexto(L.texto_decision_min, f, L.telefono);
  var mide = function (t) { return Math.ceil(MET.ancho(t, { fuente: "texto", px: px }) + (t.length - 1) * BAL.tipografia.letras); };
  var t = sub;
  while (mide(t) > ancho && t.indexOf(" · ") > 0) t = t.slice(0, t.lastIndexOf(" · "));
  assert(mide(t) <= ancho && /^contra RAMIRO/.test(t), "[2] " + p.join("x") + ": entra en el botón y queda el rival (" + t + ", " + mide(t) + " de " + ancho + ")");
  console.log("[2] " + p.join("x") + ": " + t);
});

/* [3] */
var S = escena(0);
S.st.mios[S.st.ctrl].x = S.st.W / 2 + 40;
S.s.abrirMenuAtaque(null, true);
var sl = (S.vio.cruz && S.vio.cruz.opciones.E.sub) || "";
assert(!/%|contra/.test(sl) && sl.indexOf(BAL.aguante.costo_tiro + " aguante") === 0, "[3] sin marca sigue diciendo el aguante y desde dónde (" + sl + ")");

console.log(mal ? "✗ " + mal + " FALLARON (" + ok + " ok)" : "✓ el TIRO dice contra quién: " + ok + " ok");
process.exit(mal ? 1 : 0);
