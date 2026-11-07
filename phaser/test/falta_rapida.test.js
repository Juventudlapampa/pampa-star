/* ============================================================================
   PAMPA STAR · LA FALTA EN CONTRA DE LEJOS NO ANUNCIA BARRERA (quinta
   auditoría del 7/nov, brecha 11)

   Visto jugando: falta en contra a 44 m, el relator dijo "A parar bien la
   barrera" y el juego siguió con "La juegan rápido". De lejos no hay escena
   de barrera en contra (solo el tiro libre directo la tiene, frenteRival):

     [1] la falta en contra lejos del arco relata con su lista propia, que no
         nombra la barrera, y la resolución dice que la juegan rápido
     [2] la falta en contra a tiro del arco sigue con la lista de siempre y
         con su escena (frenteRival)
     [3] la lista de la falta rápida no la comenta la tribuna (sus frases de
         la falta hablan de la barrera)

   Corré:  node phaser/test/falta_rapida.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var RAIZ = path.join(__dirname, "..", "..");
var RELATOS = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "relatos.json"), "utf8")).relator;
var SRC_M = fs.readFileSync(path.join(__dirname, "..", "scenes", "match.js"), "utf8").replace(/\r\n/g, "\n");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function falta(metros) {
  var E = PM.escena({ logica: ["phaser/logic/frente.js"], mixins: ["phaser/scenes/frente_ui.js"] });
  var s = E.s, st = s.st, W = E.W;
  W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  W.PampaFrente.hayFalta = function () { return true; };
  var vio = { relato: [], resol: [], frenteRival: 0 };
  s.relatar = function (k) { vio.relato.push(k); };
  s.mostrarResolucion = function (t) { vio.resol.push(t); };
  s.frenteRival = function () { vio.frenteRival++; };
  s.quitarDuelo = function () { }; s.limpiarMenu = function () { };
  st.posesion = "rival";
  var pr = st.rivales.findIndex(function (j) { return j.pos === "ATA"; });
  st.portadorRival = pr;
  var C = E.BAL.frente.tiro_libre;
  st.rivales[pr].x = metros * C.px_por_metro; st.rivales[pr].y = st.H / 2;
  var inf = st.mios.find(function (j) { return j.pos === "DEF"; });
  var hubo = s.cobrarFalta({ aFavor: false, infractor: inf, accion: "quite", holgura: 0.01 });
  return { hubo: hubo, vio: vio, tl: W.PampaFrente.tiroLibre(st.rivales[pr].x, st.H / 2, { x: 0, y: st.H / 2 }, E.BAL.frente) };
}

/* [1] */
(function () {
  var f = falta(44);
  assert(f.hubo && !f.tl.directo, "[1] control: a 44 m hay falta y no es tiro libre directo");
  var k = f.vio.relato[0];
  assert(k && k !== "falta_en_contra" && Array.isArray(RELATOS[k]) && RELATOS[k].length >= 3,
    "[1] SÍNTOMA DEL 'A PARAR BIEN LA BARRERA' A 44 m: la falta en contra de lejos relata con su lista propia (relató " + k + ")");
  var conBarrera = (RELATOS[k] || []).filter(function (x) { return /barrera/i.test(x); });
  assert(!conBarrera.length, "[1] ninguna frase de la falta rápida nombra la barrera (" + conBarrera.join(" / ") + ")");
  assert(f.vio.resol.length === 1 && /La juegan rápido/.test(f.vio.resol[0]) && !/barrera/i.test(f.vio.resol[0]), "[1] la resolución dice que la juegan rápido (" + f.vio.resol.join(" / ") + ")");
  assert(f.vio.frenteRival === 0, "[1] de lejos no hay escena de tiro libre");
})();
console.log("[1] la falta de lejos se cuenta como jugada rápida");

/* [2] */
(function () {
  var f = falta(18);
  assert(f.hubo && f.tl.directo, "[2] control: a 18 m es tiro libre directo");
  assert(f.vio.relato[0] === "falta_en_contra" && f.vio.frenteRival === 1, "[2] a tiro del arco sigue la falta de siempre, con su escena (" + f.vio.relato.join(",") + ")");
})();
console.log("[2] el tiro libre directo en contra no cambió");

/* [3] */
(function () {
  var i = SRC_M.indexOf("const MAPA = {"), mapa = SRC_M.slice(i, SRC_M.indexOf("};", i));
  assert(i > 0 && mapa.indexOf("falta_en_contra_rapida") < 0, "[3] la tribuna no comenta la falta rápida con sus frases de barrera");
})();
console.log("[3] la tribuna se calla en la falta rápida");

console.log((mal ? "✗" : "✓") + " falta_rapida: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
