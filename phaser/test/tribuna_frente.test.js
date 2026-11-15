/* PAMPA STAR · LA TRIBUNA NO HABLA ENCIMA DEL FRENTE AL ARCO (15/nov)
   Visto en el panel: en tu penal los globos de la tribuna (Nelda, el Tuli)
   tapaban el botón 1·FUERTE. frenteAbrir los callaba, pero el comentario que
   llegaba después (el relato del penal) los volvía a mostrar: comentar() solo
   esperaba en CINE, TOQUE y ESCENA.
     [1] frente al arco (FRENTE) y eligiendo con tu arquero (ARQUERO) el
         comentario queda pendiente, como en el cine
     [2] con la pelota en juego (LIBRE) se sigue diciendo
   node phaser/test/tribuna_frente.test.js */
"use strict";
global.window = { PF: { texto: "texto" } };
require("../scenes/tribuna_ui.js");
var T = window.PampaTribunaUI;
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function escena(estado) {
  return { estado: estado, _tribuna: { data: { dialogos: [] }, orden: {}, ronda: {}, ultimo: {}, dichos: {}, pendiente: null } };
}
["FRENTE", "ARQUERO", "CINE"].forEach(function (e) {
  var sc = escena(e);
  var dijo = T.comentar(sc, "penal", null);
  assert(dijo === false && sc._tribuna.pendiente && sc._tribuna.pendiente.evento === "penal", "[1] SÍNTOMA: en " + e + " la tribuna hablaba encima");
});
var sl = escena("LIBRE");
T.comentar(sl, "penal", null);
assert(sl._tribuna.pendiente === null, "[2] en juego no queda pendiente: se dice (o no hay qué decir)");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
