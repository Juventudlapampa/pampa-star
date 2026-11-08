/* ============================================================================
   PAMPA STAR · EL FINAL DEL PARTIDO TIENE PESO (quinta auditoría del 7/nov,
   brecha 8)

   Visto jugando: el final era igual ganaras o perdieras. "GANASTE" chico y
   el marcador, sin quién hizo los goles ni que fue tu primer gol de la
   carrera.

     [1] cada gol queda anotado con quién y en qué minuto (anotarGoles, que
         corre en el update y otra vez al pitazo), y la pantalla FINAL los
         dice por equipo, con su rótulo (no por color): VOS con tu número
     [2] el resultado va grande: el título a 18 px o más y la cifra a 28 o más
     [3] con la carrera a la vista, si fue tu primer gol o tu primera
         victoria de la carrera, una línea lo dice. Se mira el save antes de
         la fecha (golesTuyosTemporada, historial, la tabla); si el save no
         sabe (golesTuyosTemporada null), no se afirma nada
     [4] sin carrera (amistoso) no hay línea de hito

   Corré:  node phaser/test/final_con_peso.test.js
   ========================================================================== */
"use strict";
var PM = require("./_partido_de_mentira.js");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function partido(save) {
  var E = PM.escena({ logica: ["phaser/logic/semana.js", "phaser/logic/save_master.js"] });
  var s = E.s, st = s.st;
  E.W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.nombreRival = "ESPEJO DE SAL";
  var vos = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  st.mios[vos].esVos = true; st.mios[vos].numero = 9;
  var compa = st.mios.findIndex(function (j, i) { return j.pos === "VOL" && i !== vos; });
  st.mios[compa].nombre = "Lucho"; st.mios[compa].numero = 7;
  var riv = st.rivales.findIndex(function (j) { return j.pos === "ATA"; });
  st.rivales[riv].nombre = "Ramiro";
  if (save) {
    E.ls.setItem("pampa_master_v1", JSON.stringify(save));
    s._masterPartido = { temporadaN: save.temporadaN, fecha: save.temporada.fecha };
  }
  /* los tres goles, como entran en el partido: el estado cambia y el update anota */
  s.anotarGoles && s.anotarGoles();
  st.minuto = 23.4; st.goleador = compa; st.golesMio = 1; s.anotarGoles && s.anotarGoles();
  st.minuto = 51.2; st.portadorRival = riv; st.golesRival = 1; s.anotarGoles && s.anotarGoles();
  st.minuto = 75.6; st.goleador = vos; st.golesMio = 2; st.hiceGol = true; st.golesVos = 1; s.anotarGoles && s.anotarGoles();
  st.minuto = 90;
  s.finDelPartido();
  return E;
}
function saveDeCarrera(golesTemporada, historial, ganados) {
  return {
    temporadaN: 1, golesTuyosTemporada: golesTemporada, historial: historial,
    temporada: { fecha: 3, miClub: "TOAY", tabla: [{ equipo: "TOAY", pj: 3, g: ganados, e: 1, p: 2 - ganados, gf: 1, gc: 4, pts: 3 * ganados + 1 }] }
  };
}

/* [1] */
(function () {
  var E = partido(null), t = E.textos();
  var mios = t.filter(function (x) { return /^De tu equipo:/.test(x); })[0] || "";
  var suyos = t.filter(function (x) { return /^De ESPEJO DE SAL:/.test(x); })[0] || "";
  assert(/LUCHO \(7\) 24'/.test(mios) && /VOS \(la 9\) 76'/.test(mios), "[1] SÍNTOMA DEL FINAL SIN GOLEADORES: tus goles con quién y el minuto (\"" + mios + "\" en " + t.join(" | ") + ")");
  assert(mios.indexOf("LUCHO") < mios.indexOf("VOS"), "[1] en el orden en que entraron");
  assert(/RAMIRO 52'/.test(suyos), "[1] los del rival, con su rótulo (\"" + suyos + "\")");
})();
console.log("[1] los goleadores, por equipo");

/* [2] */
(function () {
  var E = partido(null);
  var vivos = E.s.menuLayer.list.filter(function (o) { return o.type === "Text" && !o.destruido; });
  var tit = vivos.filter(function (o) { return o.text === "GANASTE"; })[0];
  var cifra = vivos.filter(function (o) { return /^VOS 2 - 1 ESPEJO DE SAL$/.test(o.text); })[0];
  var px = function (o) { return parseInt(o && o.style && o.style.fontSize, 10) || 0; };
  assert(tit && px(tit) >= 18, "[2] SÍNTOMA DEL 'GANASTE' CHICO: el título va a 18 px o más (" + px(tit) + ")");
  assert(cifra && px(cifra) >= 28, "[2] la cifra a 28 px o más (" + px(cifra) + ")");
})();
console.log("[2] el resultado, grande");

/* [3] */
(function () {
  var hito = function (E) { return E.textos().filter(function (x) { return /de la carrera/.test(x); }); };
  var a = hito(partido(saveDeCarrera(0, [], 0)));
  assert(a.length === 1 && /primer gol/.test(a[0]) && /primera victoria/.test(a[0]), "[3] SÍNTOMA DEL PRIMER GOL SIN FESTEJO: primer gol y primera victoria de la carrera (" + a.join(" / ") + ")");
  var b = hito(partido(saveDeCarrera(0, [], 1)));
  assert(b.length === 1 && /primer gol/.test(b[0]) && !/victoria/.test(b[0]), "[3] con una victoria antes, solo el primer gol (" + b.join(" / ") + ")");
  var c = hito(partido(saveDeCarrera(0, [{ temporada: 1, division: "x", g: 4, golesTuyos: 2 }], 0)));
  assert(c.length === 0, "[3] con goles y victorias en otra temporada, nada (" + c.join(" / ") + ")");
  var d = hito(partido(saveDeCarrera(null, [], 1)));
  assert(d.length === 0, "[3] si el save no contó tus goles, no se afirma el primero (" + d.join(" / ") + ")");
  var e = hito(partido(saveDeCarrera(2, [], 0)));
  assert(e.length === 1 && /primera victoria/.test(e[0]) && !/gol/.test(e[0]), "[3] con goles antes, solo la primera victoria (" + e.join(" / ") + ")");
})();
console.log("[3] el hito de la carrera, en una línea");

/* [4] */
(function () {
  var t = partido(null).textos();
  assert(!t.some(function (x) { return /de la carrera/.test(x); }), "[4] el amistoso no tiene hito de carrera");
})();
console.log("[4] el amistoso, sin hito");

console.log((mal ? "✗" : "✓") + " final_con_peso: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
