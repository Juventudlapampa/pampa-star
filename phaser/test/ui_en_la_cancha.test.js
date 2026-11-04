/* PAMPA STAR · EN LA CANCHA SUENA LA PELOTA, NO EL MENÚ
   Segunda auditoría jugando (4/nov, brecha 7): un partido corto dio 82
   ui:cerrar, 54 ui:confirmar y 31 ui:abrir contra 18 patadas. La cruz se abre
   y se cierra sola en cada jugada (abrirMenuCruz, limpiarMenu) y cada vez
   sonaba. Ahora en la cancha la interfaz suena solo cuando elegís
   (confirmar) y cuando vos abrís o cerrás la PAUSA. La mezcla del Master y
   del título no se toca: esto es scenes/match.js.
   node phaser/test/ui_en_la_cancha.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));
var ok = 0, mal = 0;
function assert(c, m) { if (c) { ok++; console.log("  ✓ " + m); } else { mal++; console.log("  ✗ " + m); } }

var E = PM.escena({
  logicaAntes: ["phaser/logic/duel.js", "phaser/logic/lectura.js"],
  logica: ["phaser/logic/cartas.js", "phaser/logic/jugadon.js", "phaser/logic/piel.js", "phaser/logic/tiro.js"],
  mixins: ["phaser/scenes/cartas_ui.js", "phaser/scenes/jugadon_ui.js", "phaser/scenes/toque_ui.js", "phaser/scenes/frente_ui.js"]
});
var s = E.s, st = s.st;
E.W.PF = { texto: BAL.tipografia.texto, display: BAL.tipografia.display };
E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
s.add.image = function (x, y) { var o = s.add.rectangle(x, y, 132, 132); o.type = "Image"; return o; };
s.retratoKey = function () { return "retrato"; };
s.materializarDuelo = function () { };
s.hayEscenas = function () { return true; };
s.cameras.main.ignore = function () { };
s.resolverNoMoverse = function () { this.limpiarMenu(); };

/* diez cruces de defensa, cada una elegida con un toque y resuelta */
var i = st.mios.findIndex(function (j) { return j.pos === "DEF"; });
for (var n = 0; n < 10; n++) {
  st.ctrl = i; st.posesion = "rival"; st.portadorRival = 9; st.mios[i].aguante = 1000; st.aguanteRival = 1000;
  s._nivelCarrera = 1;
  s.abrirMenuDefensa();
  E.tocar(s._menuBtns.S);
}
var cuenta = {};
E.ui.forEach(function (k) { cuenta[k] = (cuenta[k] || 0) + 1; });
console.log("  diez cruces elegidas suenan: " + JSON.stringify(cuenta));
assert(cuenta.confirmar === 10, "cada elección suena una vez (confirmar: " + cuenta.confirmar + ")");
assert(!cuenta.abrir, "SÍNTOMA: la cruz que se abre sola suena a abrir (" + (cuenta.abrir || 0) + ")");
assert(!cuenta.cerrar, "SÍNTOMA: la cruz que se cierra sola suena a cerrar (" + (cuenta.cerrar || 0) + ")");

/* la pausa la abrís vos: esa sí suena */
E.ui.length = 0;
s.estado = "LIBRE";
s.abrirPausa();
s.cerrarPausa();
assert(E.ui.join(",") === "abrir,cerrar", "la PAUSA, que la pedís vos, suena al abrir y al cerrar (" + E.ui.join(",") + ")");

console.log("\nui_en_la_cancha: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
