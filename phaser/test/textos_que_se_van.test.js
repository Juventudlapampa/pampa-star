/* ============================================================================
   PAMPA STAR · LOS TEXTOS QUE QUEDABAN PEGADOS (quinta auditoría del 7/nov,
   brecha 9)

   Visto jugando: "¡Llegás con +8 de TIRO, el aguante al 85% y el ánimo en
   60!" estuvo en el ticker del minuto 4:15 al 12:45, y la ayuda "Con ESPACIO
   abrís el menú" seguía arriba a la izquierda con el menú ya abierto.

   La llegada es una ficha (prioridad): cada cruz que se abría antes de que
   terminara su tiempo la apartaba, volvía a esperar y salía de nuevo con el
   tiempo entero. Con cruces seguidos no se iba nunca.

     [1] la ficha apartada una vez a media lectura vuelve (como siempre)
     [2] con cruces seguidos, la ficha se ve como mucho dos veces su tiempo
         en total y después no vuelve
     [3] al abrir la cruz, la ayuda de ACCIÓN se va, a la vista o en cola;
         los otros avisos quedan, también la leyenda del MAPA

   Corré:  node phaser/test/textos_que_se_van.test.js
   ========================================================================== */
"use strict";
var PM = require("./_partido_de_mentira.js");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var CRUZ = { titulo: "¡ESPEJO te sale al cruce!", opciones: { N: { texto: "GAMBETA", sub: "60%", cb: function () { } } } };
var LLEGA = "¡Llegás con +8 de TIRO, el aguante al 85% y el ánimo en 60!";

function escena() {
  var E = PM.escena(), s = E.s;
  E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.tickerTxt = s.add.text(480, E.BAL.relator.y, "", {}); s.tickerTxt.setAlpha(0);
  s.tweens.killTweensOf = function () { };
  s.estado = "LIBRE"; s.time.now = 1000;
  return E;
}

/* [1] */
(function () {
  var E = escena(), s = E.s, hold = E.BAL.relator.hold_ms;
  s.anunciarEnTicker(LLEGA, null, { prioridad: true });
  s.time.now += Math.round(hold * 0.8);
  s.abrirMenuCruz(CRUZ);
  assert(s._relPendiente === LLEGA && s._relPendientePrio === true, "[1] apartada a media lectura, la llegada vuelve a esperar con prioridad");
})();
console.log("[1] la ficha apartada una vez vuelve");

/* [2] */
(function () {
  var E = escena(), s = E.s, hold = E.BAL.relator.hold_ms;
  s.anunciarEnTicker(LLEGA, null, { prioridad: true });
  var visible = 0, vueltas = 0;
  for (var k = 0; k < 40; k++) {
    /* corre un rato con la frase a la vista y se abre otra cruz */
    var paso = Math.round(hold * 0.5);
    if (s.tickerTxt.text === LLEGA && s.tickerTxt.alpha > 0.05) visible += paso;
    s.time.now += paso;
    s.abrirMenuCruz(CRUZ);
    /* se resuelve y vuelve el juego */
    s.time.now += 400;
    s.limpiarMenu(); s.estado = "LIBRE";
    s.soltarRelatoPendiente();
    if (s.tickerTxt.text === LLEGA && s.tickerTxt.alpha > 0.05) vueltas++;
  }
  assert(visible <= 2 * hold, "[2] SÍNTOMA DEL '¡LLEGÁS CON +8 DE TIRO!' DEL 4:15 AL 12:45: con 40 cruces seguidos la llegada estuvo " + visible + " ms a la vista (tope " + (2 * hold) + ")");
  assert(vueltas < 40 && s._relPendiente !== LLEGA, "[2] y al final ya no vuelve (volvió " + vueltas + " veces)");
  assert(visible >= hold, "[2] control: se llegó a leer entera (" + visible + " ms)");
})();
console.log("[2] la llegada dura unos segundos y se va");

/* [3] */
(function () {
  var E = escena(), s = E.s;
  function obj() { var o = s.add.text(16, 270, "", {}); o.active = true; o.destroy = function () { this.active = false; }; return o; }
  var ayuda = { txt: "Con ESPACIO abrís el menú", clave: "tutorial_accion", obj: obj() };
  var leyenda = { txt: "En el MAPA, el círculo es tu equipo", clave: "tutorial_leyenda", obj: obj() };
  var otro = { txt: "Saque del medio: sacás vos", clave: null, obj: obj() };
  s._avisos = [ayuda, otro, leyenda];
  s._avisosCola = [{ txt: "Con ESPACIO abrís el menú", clave: "tutorial_accion" }, { txt: "Marcás con LUCHO", clave: "marca" }];
  s.abrirMenuCruz(CRUZ);
  assert(s._avisos.indexOf(ayuda) < 0 && !ayuda.obj.active, "[3] SÍNTOMA DEL 'CON ESPACIO ABRÍS EL MENÚ' CON EL MENÚ ABIERTO: la ayuda a la vista se va al abrir la cruz");
  assert(!s._avisosCola.some(function (a) { return a.clave === "tutorial_accion"; }), "[3] la ayuda que esperaba en cola tampoco sale con el menú abierto");
  assert(s._avisos.indexOf(otro) >= 0 && otro.obj.active && s._avisosCola.length === 1, "[3] los otros avisos quedan");
  assert(s._avisos.indexOf(leyenda) >= 0 && leyenda.obj.active, "[3] la leyenda del MAPA (otra ayuda, se ve una sola vez) no se borra con la cruz");
})();
console.log("[3] la ayuda se esconde con el menú abierto");

console.log((mal ? "✗" : "✓") + " textos_que_se_van: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
