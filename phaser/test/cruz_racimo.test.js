/* ============================================================================
   PAMPA STAR · LA CRUZ CONTESTA Y SEGUIR VA CON LAS DEMÁS
   (tercera auditoría del 4/nov, brecha 9)

   Visto jugando: sin nadie que te marque, GAMBETA sale rayada con "nadie te
   marca" y tocarla no hacía nada, ni sonido; y "✕ SEGUIR corriendo" estaba
   arriba a la derecha, lejos de las otras opciones.

     [1] tocar una opción rayada suena el "no" y dice por qué en palabras
     [2] SEGUIR corriendo va en el racimo, abajo a la derecha de PARED, y
         tocarlo sigue la corrida; con un rival encima no está

   Corré:  node phaser/test/cruz_racimo.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function escena() {
  var E = PM.escena({
    logicaAntes: ["phaser/logic/duel.js", "phaser/logic/lectura.js"],
    logica: ["phaser/logic/cartas.js", "phaser/logic/jugadon.js", "phaser/logic/piel.js", "phaser/logic/tiro.js"],
    mixins: ["phaser/scenes/cartas_ui.js", "phaser/scenes/jugadon_ui.js", "phaser/scenes/toque_ui.js", "phaser/scenes/frente_ui.js"]
  });
  var s = E.s;
  E.W.PF = { texto: BAL.tipografia.texto, display: BAL.tipografia.display };
  E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.add.image = function (x, y) { var o = s.add.rectangle(x, y, 132, 132); o.type = "Image"; return o; };
  s.retratoKey = function () { return "retrato"; };
  s.materializarDuelo = function () { };
  s.hayEscenas = function () { return true; };
  s.cameras.main.ignore = function () { };
  s.seguidas = 0;
  s.reanudarLibre = function () { this.seguidas++; };
  return E;
}
function ataque(s, rivalIdx, libre) {
  var st = s.st, i = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  st.ctrl = i; st.posesion = "mia"; st.mios[i].esVos = true; st.mios[i].aguante = 1000; st.mios[i].x = 500; st.mios[i].y = st.H / 2;
  s._nivelCarrera = 1;
  s.abrirMenuAtaque(rivalIdx, libre);
}
var CZ = BAL.legibilidad.cruz;

/* [1] */
(function () {
  var E = escena(), s = E.s;
  ataque(s, null, true);
  var N = s._menuOps.N, r = s._menuBtns.N;
  assert(N && N.texto === "GAMBETA" && N.bloqueada && N.motivo === "nadie te marca", "[1] (sin marca, GAMBETA sale rayada con su motivo)");
  E.ui.length = 0; E.avisos.length = 0;
  E.tocar(r);
  assert(E.ui.indexOf("bloqueado") >= 0, "[1] SÍNTOMA DE LA GAMBETA MUDA: tocar la opción rayada suena el 'no' (" + E.ui.join(",") + ")");
  assert(E.avisos.some(function (a) { return a.t === "✗ nadie te marca"; }), "[1] y dice por qué en palabras (" + E.avisos.map(function (a) { return a.t; }).join(" / ") + ")");
  assert(s.estado === "MENU" && s.seguidas === 0, "[1] y no hace otra cosa: la cruz sigue abierta");
  console.log("[1] la opción rayada contesta");
})();

/* [2] */
(function () {
  var E = escena(), s = E.s;
  ataque(s, null, true);
  var SE = s._menuOps.SE, r = s._menuBtns.SE;
  assert(SE && SE.texto === "✕ SEGUIR" && SE.sub === "corriendo", "[2] sin rival, SEGUIR corriendo es una opción de la cruz");
  var izq = CZ.SW[0] - CZ.SW[2] / 2, der = 782;   // entre los dos retratos (legibilidad._cruz)
  assert(r && r.x - r.width / 2 >= izq && r.x + r.width / 2 <= der && r.y === CZ.S[1],
    "[2] SÍNTOMA DEL SEGUIR ESCONDIDO: va en el racimo, entre los retratos y a la altura de PARED (x " + (r && r.x) + ", y " + (r && r.y) + ")");
  var sueltos = s.menuLayer.list.filter(function (o) { return o.type === "Rectangle" && !o.destruido && o.x > der && o.y < CZ.N[1]; });
  assert(!sueltos.length, "[2] y no queda nada arriba a la derecha, fuera de la cruz");
  var se = CZ.SE, s0 = CZ.S;
  assert(se && se[0] - se[2] / 2 >= s0[0] + s0[2] / 2 && se[0] + se[2] / 2 <= 782,
    "[2] su lugar (legibilidad.cruz.SE) no pisa PARED ni el retrato de la derecha");
  E.tocar(r);
  assert(s.seguidas === 1, "[2] tocarlo sigue la corrida");
  ataque(s, null, true);
  s._menuVolver();
  assert(s.seguidas === 2, "[2] ESC también");
  ataque(s, 1, false);
  assert(!s._menuOps.SE, "[2] con un rival encima no hay corrida que seguir");
  console.log("[2] SEGUIR va con las demás");
})();

/* [3] revisión jugando del 5/nov: AL AIRE decía "a MATEO · 68%" y a la vez
   traía "NADIE PARA RECIBIRLA". El motivo va solo con la opción rayada */
(function () {
  var E = escena(), s = E.s;
  ataque(s, null, true);
  ["W", "SW"].forEach(function (d) {
    var op = s._menuOps[d];
    if (!op) return;
    assert(op.bloqueada ? !!op.motivo : op.motivo == null, "[3] " + op.texto + ": motivo solo si está rayada (bloqueada " + !!op.bloqueada + ", motivo " + op.motivo + ")");
  });
  console.log("[3] la opción abierta no trae motivo de cerrada");
})();

console.log((mal ? "✗" : "✓") + " cruz_racimo: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
