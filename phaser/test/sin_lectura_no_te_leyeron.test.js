/* ============================================================================
   PAMPA STAR · SI NO HUBO LECTURA, EL RELATO NO DICE "TE LEYERON" (quinta
   auditoría del 7/nov, brecha 10)

   Visto jugando: "CIRO te está estudiando el BLOQUEO", cambiaste a CORTE,
   perdiste y la escena dijo "te leyeron la jugada". La CPU no te leyó nada:
   eligió la contra de tu jugada por azar (matriz "leyeron"/"teEngano" sin
   repetida). Leer de verdad es repetir lo que te estaban estudiando, y eso
   ya tiene su cartel ("¡TE VIERON VENIR!", te_estudian.test.js).

     [1] porQueDuelo: con la matriz en contra y sin repetida, la línea no
         habla de lectura; con repetida, sí
     [2] las escenas de la gambeta, la pared, el tiro, la combinada y la defensa perdidas
         sin repetida no dicen te leyeron, sabían ni estudiado, ni en el
         título, ni en el renglón de abajo, ni en la frase del relator
     [3] con repetida sigue el cartel de TE VIERON VENIR

   Corré:  node phaser/test/sin_lectura_no_te_leyeron.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var RAIZ = path.join(__dirname, "..", "..");
var RELATOS = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "relatos.json"), "utf8")).relator;

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var LEE = /ley|leí|sabía|estudiad|adivin/i;

function escena(res) {
  var E = PM.escena({ mixins: ["phaser/scenes/escenas_v9.js"] });
  var s = E.s, st = s.st, W = E.W;
  var vio = { cine: [], bloqueo: [], resol: [], relato: [] };
  W.PampaPartido.resolverDuelo = function () { return res; };
  W.PampaPartido.perderPelota = function () { };
  W.PampaPartido.perderDefensa = function () { };
  s.cobrarFalta = function () { return false; };
  s.hayEscenas = function () { return true; };
  s.escenaCine = function (c) { vio.cine.push(c); if (c.alFinal) c.alFinal(); };
  s.escenaDelBloqueo = function (j, c) { vio.bloqueo.push(c); s.relatar(c.relato); };
  s.mostrarResolucion = function (t) { vio.resol.push(t); };
  s.relatar = function (k) { vio.relato.push(k); };
  st.posesion = "mia";
  var i = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  st.ctrl = i; st.mios[i].esVos = true;
  st.portadorRival = st.rivales.findIndex(function (j) { return j.pos === "ATA"; });
  return { s: s, vio: vio };
}
function textos(v) {
  var out = [];
  v.cine.concat(v.bloqueo).forEach(function (c) { out.push(c.titulo || "", c.sub || ""); });
  v.resol.forEach(function (t) { out.push(t); });
  v.relato.forEach(function (k) { (RELATOS[k] || []).forEach(function (f) { out.push(k + ": " + f); }); });
  return out;
}
var CASOS = [
  ["la gambeta", function (s) { s.resolverAccionAtaque({ id: "gambeta", poder: 50, costo: 0 }, 1); }, "leyeron"],
  ["la pared", function (s) { s.resolverAccionAtaque({ id: "pared", poder: 50, costo: 0 }, 1); }, "leyeron"],
  ["el tiro", function (s) { s.resolverTiro(false, 1, false); }, "leyeron"],
  ["el corte", function (s) { s.st.posesion = "rival"; s.resolverAccionDefensa({ id: "corte", poder: 50, costo: 0 }); }, "teEngano"],
  ["la combinada", function (s) { s.secuenciaCombinada(); }, "leyeron"],
  ["el bloqueo", function (s) { s.st.posesion = "rival"; s.resolverAccionDefensa({ id: "bloqueo", poder: 50, costo: 0 }); }, "teEngano"]
];

/* [1] */
(function () {
  var E = escena(null), s = E.s;
  ["leyeron", "teEngano"].forEach(function (m) {
    var sin = s.porQueDuelo({ win: false, matriz: m, repetida: false, motivo: "lectura" });
    assert(sin && !LEE.test(sin), "[1] SÍNTOMA DEL 'TE LEYERON LA JUGADA' SIN LECTURA (" + m + "): la línea dice \"" + sin + "\"");
    var con = s.porQueDuelo({ win: false, matriz: m, repetida: true, motivo: "lectura" });
    assert(/siempre lo mismo/.test(con), "[1] repitiendo, sí te leyeron (" + con + ")");
  });
})();
console.log("[1] la línea del por qué");

/* [2] */
CASOS.forEach(function (c) {
  var E = escena({ win: false, matriz: c[2], repetida: false, motivo: "lectura", chancePct: 60, roll: 0.9, accionRival: "quite" });
  c[1](E.s);
  var t = textos(E.vio);
  assert(t.length > 0, "[2] control: perder " + c[0] + " se cuenta");
  var malos = t.filter(function (x) { return LEE.test(x); });
  assert(!malos.length, "[2] perder " + c[0] + " sin repetir no dice que te leyeron: " + malos.slice(0, 3).join(" / "));
});
console.log("[2] perder sin lectura no se cuenta como lectura");

/* [3] */
CASOS.forEach(function (c) {
  var E = escena({ win: false, matriz: c[2], repetida: true, motivo: "lectura", chancePct: 60, roll: 0.9, accionRival: "quite" });
  c[1](E.s);
  var tit = E.vio.cine.concat(E.vio.bloqueo).map(function (x) { return x.titulo; });
  assert(tit.indexOf("¡TE VIERON VENIR!") >= 0, "[3] perder " + c[0] + " por repetir tiene su cartel (" + tit.join(" / ") + ")");
});
console.log("[3] repetir sigue teniendo su cartel");

console.log((mal ? "✗" : "✓") + " sin_lectura_no_te_leyeron: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
