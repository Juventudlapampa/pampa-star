/* ============================================================================
   PAMPA STAR · EL PASE DEL RIVAL SE VE VIAJAR (5/nov)

   Desde que el rival arma su ataque (balance.partido.ataque_rival, el pase
   de logic/partido.js paseRival) la pelota cambia de pie en un solo latido.
   En el mapa, scenes/match.js ponía el sprite en el lugar nuevo: un salto
   de hasta 280 px sin recorrido.

   LO QUE SE PRUEBA, con update() de scenes/match.js de verdad y la lógica de
   verdad sobre el partido de mentira (_partido_de_mentira.js):
     [1] en un pase del rival de más de 120 px el sprite NO se pone en el
         destino: arranca un viaje (tween) hacia la posición lógica, de
         ataque_rival.pase_viaje_ms y nunca más largo que un latido, tanto
         el sprite del mapa como el rombo del radar (pantalla partida);
     [2] al latido siguiente el viaje se corta y el sprite está donde dice
         la lógica: la pelota nunca queda atrás;
     [3] en MOVIMIENTO SUAVE el recorrido es el mismo;
     [4] fuera del pase (el rival corre con la pelota) el sprite sigue a la
         lógica latido a latido, sin tween.

   Corré:  node phaser/test/pase_rival_viaja.test.js
   ========================================================================== */
"use strict";
var PM = require("./_partido_de_mentira.js");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function sprite() {
  return {
    x: 0, y: 0, scale: 1, rotation: 0,
    setPosition: function (a, b) { this.x = a; this.y = b; return this; },
    setScale: function (v) { this.scale = v; return this; },
    setTexture: function () { return this; },
    setText: function () { return this; }
  };
}

/* el rival 9 con la pelota en x=700 y su compañero 10 libre, 200 px más
   adelante (hacia tu arco, -x): el pase sale en el primer latido */
function armar(suave) {
  var E = PM.escena(), s = E.s, st = s.st, P = E.W.PampaPartido;
  require("./_cuidado_de_mentira.js")(s, { suave: suave });
  s._split = false; s._esHeroico = false; s._prof = null;
  s.SX = 1; s.SY = 1; s._persp = null;
  s.sprPortador = sprite(); s.sprPelota = sprite(); s.marker = sprite();
  s.seguirPortador = function () { };
  s.cameras.main.panEffect = { isRunning: false };
  s.FLAGS.e4_arte = false;
  st.modo = "juego"; st.posesion = "rival"; st.cooldown = 9e9; st.esperaRival = 0;
  s._saqueHasta = 9e9;
  st.rivales.forEach(function (j, i) { j.x = 900; j.y = 40 + i * 20; });
  st.mios.forEach(function (j, i) { j.x = 60; j.y = 40 + i * 20; });
  st.portadorRival = 9;
  st.rivales[9].x = 700; st.rivales[9].y = 200;
  st.rivales[10].x = 520; st.rivales[10].y = 280;
  st.pelota.x = 688; st.pelota.y = 200;
  st._paseRivalT = st._t - 1e6;
  return { E: E, s: s, st: st, P: P };
}
function latir(C) {
  var lat = C.s.BAL.pulso.latido_juego_ms;
  C.s._pulsoAcum = 0;
  C.s.update(0, lat);
}
function viajes(C) { return C.E.tweens.filter(function (t) { return t.cfg.targets === C.s._pelotaVista && t.cfg.targets !== C.st.pelota; }); }
/* lo que se ve: en el mapa el sprite (render = simulación, SX = SY = 1, la
   pelota 34 px abajo del centro); en pantalla partida el rombo del radar,
   que lee _pelotaVista mientras viaja */
function seVe(C) {
  if (!C.s._split) return { x: C.s.sprPelota.x, y: C.s.sprPelota.y - 34 };
  var v = C.s._pelotaViaja ? C.s._pelotaVista : C.st.pelota;
  return { x: v.x, y: v.y };
}

[[false, false], [true, false], [false, true], [true, true]].forEach(function (caso) {
  var suave = caso[0], split = caso[1];
  var modo = (split ? " (pantalla partida, radar)" : " (mapa, sprite)") + (suave ? " (MOVIMIENTO SUAVE)" : "");
  var C = armar(suave), s = C.s, st = C.st;
  s._split = split;
  var AT = C.P.ataqueRival(st), lat = s.BAL.pulso.latido_juego_ms;
  assert(AT && typeof AT.pase_viaje_ms === "number", "ataque_rival.pase_viaje_ms existe en balance.json" + modo);
  var antes = { x: st.pelota.x, y: st.pelota.y };
  var pr0 = st.portadorRival;
  latir(C);
  var dest = { x: st.pelota.x, y: st.pelota.y };
  var salto = Math.hypot(dest.x - antes.x, dest.y - antes.y);
  assert(pr0 !== st.portadorRival, "control: en el latido el rival se la pasó (portador " + pr0 + " → " + st.portadorRival + ")" + modo);
  assert(salto > 120, "control: el pase mide más de 120 px (" + Math.round(salto) + ")" + modo);
  /* [1] */
  var ve = seVe(C);
  assert(Math.abs(ve.x - antes.x) < 0.01 && Math.abs(ve.y - antes.y) < 0.01,
    "SÍNTOMA: la pelota se teletransportó " + Math.round(salto) + " px en un latido (se ve en " + ve.x + "," + ve.y + ")" + modo);
  var v = viajes(C);
  assert(v.length === 1, "el pase del rival pide UN recorrido de la pelota (" + v.length + ")" + modo);
  if (v.length) {
    var c = v[0].cfg;
    assert(Math.abs(c.x - dest.x) < 0.01 && Math.abs(c.y - dest.y) < 0.01,
      "el recorrido termina en la posición lógica (" + c.x + "," + c.y + " contra " + dest.x + "," + dest.y + ")" + modo);
    assert(c.duration === Math.min(AT.pase_viaje_ms, lat) && c.duration > 0,
      "dura pase_viaje_ms y no más que un latido (" + c.duration + " ms, latido " + lat + ")" + modo);
  }
  /* [2] el latido siguiente: se ve donde dice la lógica */
  st._paseRivalT = st._t;
  C.E.tweens.length = 0;
  latir(C);
  ve = seVe(C);
  assert(Math.abs(ve.x - st.pelota.x) < 0.01 && Math.abs(ve.y - st.pelota.y) < 0.01,
    "SÍNTOMA: al latido siguiente la pelota quedó atrás (" + ve.x + "," + ve.y + " contra " + st.pelota.x + "," + st.pelota.y + ")" + modo);
  /* [4] sin pase, latido a latido y sin tween */
  assert(viajes(C).length === 0, "sin pase no hay recorrido: la pelota sigue al pie (" + viajes(C).length + ")" + modo);
  latir(C);
  ve = seVe(C);
  assert(Math.abs(ve.x - st.pelota.x) < 0.01 && Math.abs(ve.y - st.pelota.y) < 0.01, "sin pase sigue a la lógica" + modo);
});

/* el rombo del radar dibuja la pelota que viaja (dibujarRadar está de
   mentira en la escena de prueba: se mira en el código) */
var SRC = PM.leer("phaser/scenes/match.js");
var iRadar = SRC.indexOf("  dibujarRadar() {");
var radar = SRC.slice(iRadar, SRC.indexOf("ROMBO blanco con borde negro", iRadar) + 400);
assert(radar.indexOf("const pel = this._pelotaViaja ? this._pelotaVista : st.pelota;") >= 0 && radar.indexOf("const bx = mx(pel.x), by = my(pel.y);") >= 0,
  "el rombo del radar se dibuja con la pelota que viaja (_pelotaVista)");

console.log(mal ? "\n✗ " + mal + " FALLARON (" + ok + " ok)" : "✓ el pase del rival viaja (" + ok + " ok)");
process.exit(mal ? 1 : 0);
