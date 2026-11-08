/* PAMPA STAR · test del DESCUENTO (balance.descuento)
   Pedido de Rodri del 7/nov, "Sí, aplicalo" (modelo Tsubasa del 7/nov): en
   el Tsubasa II de NES el árbitro marca el descuento y el partido termina
   en cualquier momento sin que sepas cuándo.

     [1] el reloj del descuento dice 45+ o 90+, sin minutos ni segundos
     [2] el anuncio: pitazo, cartel sin decir cuánto, Pichi y la tribuna por
         el marcador (perdiendo: perdiendo_final), una sola vez, y si el
         salto ya pasó el descuento entero no se anuncia
     [3] el tema del tramo final entra con el descuento aunque su umbral
         sea más tarde
     [4] con descuento.activo: el largo sale de la semilla (misma semilla,
         mismo largo; semillas distintas, largos distintos), el momento que
         cruza el 90 se queda en el 90 y el árbitro espera la jugada
     [5] con descuento.activo: el rival que no gana ataca más rápido en el
         descuento; el que gana, no

   ANTES Y DESPUÉS, medido el 7/nov con la lógica de te_atacan.test.js (40
   partidos por división, CORTO y LARGO, defendiendo bien y mal), goles por
   partido de los dos sumados: CORTO 2,42 y 3,11 con activo false; 2,40 y
   3,42 con true. LARGO 4,44 y 5,70; 4,57 y 6,06. Goles en el descuento del
   segundo tiempo (a favor y en contra), CORTO defendiendo bien: 0,16 y 0,03
   con false; 0,36 y 0,11 con true. El 8/nov Rodri lo prendió ("decidí todo
   vos"); los controles comparan contra una copia apagada (OFF).
   Corré:  node phaser/test/descuento.test.js */
"use strict";
var PM = require("./_partido_de_mentira.js");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function jug(i, rival) {
  return { nombre: (rival ? "R" : "M") + i, numero: i + 1, x: 400, y: 300, ax: 400, banda: [100, 500], aguante: 800, pos: i === 0 ? "ARQ" : i < 5 ? "DEF" : i < 8 ? "VOL" : "ATA",
    esVos: !rival && i === 9, esRival: !!rival, stats: {} };
}
/* el HUD que arma create(), como deudas_ola1.test.js */
function conHUD(E) {
  var s = E.s, W = E.W;
  W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.st.mios = []; s.st.rivales = [];
  for (var i = 0; i < 11; i++) { s.st.mios.push(jug(i, false)); s.st.rivales.push(jug(i, true)); }
  s.st.ctrl = 9; s.st.portadorRival = 9; s.st.posesion = "mia";
  function txt(x, y) { var t = s.add.text(x, y, "", {}); t.setColor = function () { return t; }; return t; }
  s.txtMarcador = txt(480, 14); s.txtDivision = txt(480, 26); s.txtReloj = txt(900, 14);
  s.gutsG = s.add.graphics(); s.envionG = s.add.graphics();
  s.lblGuts = txt(754, 522); s.txtGuts = txt(948, 522);
  s.lblEnvion = txt(754, 500); s.txtEnvion = txt(948, 500); s.txtEnvionEstado = txt(838, 480);
  s.MEDIDORES = { xEtq: 754, xBarra: 820, xNum: 948, yEnvion: 500, yGuts: 522, wBarra: 84 };
  s._division = { n: "PRIMERA B" };
  s._btnAccionCont = s.add.container(838, 456);
  s._hintEspacio = txt(838, 428);
  s._btnPulso = { paused: true, pause: function () { this.paused = true; }, resume: function () { this.paused = false; } };
  s.estado = "LIBRE";
  s._descuentoAnunciado = 0; s._urgente = false;
  s.relatos = [];
  s.relatar = function (k) { s.relatos.push(k); };
  s.pitazos = 0;
  s.SFX.whistle = function () { s.pitazos++; };
  return s;
}
function refrescar(E) { return E.W.PampaMatch.prototype.refrescarHUD.call(E.s); }

/* ---------- [1] el reloj ---------- */
(function () {
  var E = PM.escena({}), s = conHUD(E), st = s.st;
  st.tiempo = 2; st.desc2 = 4; st.minuto = 80.5; refrescar(E);
  assert(s.txtReloj.text.replace("» ", "") === "80:30 2T", "control: antes del descuento el reloj tiene minutos y segundos (" + s.txtReloj.text + ")");
  [90, 91.3, 93.9].forEach(function (m) {
    st.minuto = m; refrescar(E);
    assert(s.txtReloj.text.replace("» ", "") === "90+ 2T", "en el " + m + " el reloj dice 90+ sin los minutos del descuento (" + s.txtReloj.text + ")");
  });
  var E1 = PM.escena({}), s1 = conHUD(E1);
  s1.st.tiempo = 1; s1.st.desc1 = 3; s1.st.minuto = 46.7; refrescar(E1);
  assert(s1.txtReloj.text === "45+ 1T", "en el descuento del primer tiempo dice 45+ (" + s1.txtReloj.text + ")");
  console.log("[1] el reloj del descuento no dice cuánto va");
})();

/* ---------- [2] el anuncio ---------- */
(function () {
  var E = PM.escena({}), s = conHUD(E), st = s.st, cartel = s.BAL.descuento.cartel;
  assert(cartel === "SE JUEGA EL DESCUENTO" && !/\d/.test(cartel), "el cartel es SE JUEGA EL DESCUENTO, sin números");
  st.tiempo = 2; st.desc2 = 4; st.golesMio = 0; st.golesRival = 1;
  st.minuto = 84.5; refrescar(E);
  assert(!E.avisos.some(function (a) { return a.t === cartel; }) && s.pitazos === 0, "control: en el 84 no hay anuncio");
  /* un momento saltó del 84 al descuento: los últimos minutos callan */
  st.minuto = 90.4; refrescar(E);
  assert(E.avisos.filter(function (a) { return a.t === cartel; }).length === 1, "al entrar al descuento sale el cartel");
  assert(s.pitazos === 1, "con un pitazo");
  assert(s.relatos.indexOf("descuento") >= 0, "y habla Pichi del descuento");
  assert(!E.avisos.some(function (a) { return a.t === "¡ÚLTIMOS MINUTOS!"; }) && s.relatos.indexOf("urgente") < 0, "si el salto cayó en el descuento, no se suman los últimos minutos");
  for (var k = 0; k < 20; k++) { st.minuto += 0.1; refrescar(E); }
  assert(E.avisos.filter(function (a) { return a.t === cartel; }).length === 1 && s.pitazos === 1, "se anuncia una sola vez");
  /* el salto que pasó el descuento entero: pita el final, sin anuncio */
  var E2 = PM.escena({}), s2 = conHUD(E2);
  s2.st.tiempo = 2; s2.st.desc2 = 2; s2.st.minuto = 93.5; refrescar(E2);
  assert(!E2.avisos.some(function (a) { return a.t === cartel; }) && s2.pitazos === 0, "con el descuento ya cumplido no se anuncia (pita el final)");
  /* la tribuna habla por el marcador: relatar de verdad, con la tribuna antes de callarla */
  var oidos = [];
  E.W.PampaTribunaUI = { comentar: function (sc, ev) { oidos.push(ev); }, callar: function () { } };
  [[0, 1, "perdiendo_final"], [1, 0, "ganando_final"], [1, 1, "empate"]].forEach(function (c) {
    var E3 = PM.escena({}), s3 = conHUD(E3);
    E3.W.PampaTribunaUI = E.W.PampaTribunaUI;
    s3.relatar = E3.W.PampaMatch.prototype.relatar; s3._tribuna = {}; s3.REL = null; s3._cartelGolHasta = 0;
    s3.st.tiempo = 2; s3.st.desc2 = 3; s3.st.golesMio = c[0]; s3.st.golesRival = c[1]; s3.st.minuto = 90.2;
    oidos.length = 0; refrescar(E3);
    assert(oidos.indexOf(c[2]) >= 0, "con " + c[0] + "-" + c[1] + " en el descuento la tribuna dice " + c[2] + " (" + oidos.join(",") + ")");
  });
  var REL = require(require("path").join(PM.RAIZ, "data", "relatos.json"));
  ["ganando", "perdiendo", "empatando"].forEach(function (k) {
    var l = REL.relator["descuento_" + k];
    assert(Array.isArray(l) && l.length >= 3 && l.every(function (f) { return !/\d/.test(f); }), "Pichi tiene frases de descuento_" + k + " y ninguna dice cuánto falta");
  });
  assert(s.BAL.relator.fuertes.indexOf("descuento") >= 0, "el relato del descuento sale en viñeta grande");
  console.log("[2] el anuncio: pitazo, cartel, Pichi y la tribuna, una vez");
})();

/* ---------- [3] el tema del tramo final ---------- */
(function () {
  var E = PM.escena({}), s = conHUD(E), st = s.st;
  s.BAL = JSON.parse(JSON.stringify(s.BAL)); s.BAL.musica.final_tramo_min = 99; s.BAL.musica.final_perdiendo_min = 99;
  s.SFX.hayArchivo = function () { return true; };
  s._temaFinalPuesto = false; s._musicaTrabada = false;
  st.tiempo = 2; st.desc2 = 3; st.minuto = 89;
  E.W.PampaMatch.prototype.chequearTramoFinal.call(s);
  assert(E.musica.indexOf("partido_final") < 0, "control: con el umbral en 99, en el 89 no entra");
  st.minuto = 90.1;
  E.W.PampaMatch.prototype.chequearTramoFinal.call(s);
  assert(E.musica.indexOf("partido_final") >= 0, "con el descuento del segundo tiempo entra el tema del tramo final");
  console.log("[3] el descuento trae el tema del tramo final");
})();

/* ---------- [4] y [5] la simulación con descuento.activo ---------- */
var path = require("path");
var P = require(path.join(PM.RAIZ, "phaser", "logic", "partido.js"));
var BAL = JSON.parse(require("fs").readFileSync(path.join(PM.RAIZ, "phaser", "data", "balance.json"), "utf8"));
var ON = JSON.parse(JSON.stringify(BAL)); ON.descuento.activo = true;
var OFF = JSON.parse(JSON.stringify(BAL)); OFF.descuento.activo = false;
assert(BAL.descuento.activo === true, "el descuento con ataque del rival va prendido en el juego (8/nov, Rodri)");
function semilla(n) {
  var a = n >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function plantel() {
  var pos = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
  return pos.map(function (p, i) { return { nombre: "J" + i, pos: p, esVos: i === 9, stats: { pase: 60, tiro: 60, gambeta: 60, aereo: 60, velocidad: 60, fisico: 60, resistencia: 60, caracter: 55 } }; });
}
function partido(bal, n) { return P.crearPartido({ bal: bal, mios: plantel(), rivales: plantel(), rng: semilla(n) }); }

(function () {
  var D = ON.descuento, largos = {};
  for (var n = 1; n <= 30; n++) {
    var a = partido(ON, n), b = partido(ON, n);
    assert(a.desc2 === b.desc2, "semilla " + n + ": misma semilla, mismo descuento");
    assert(a.desc2 >= D.minutos_min && a.desc2 <= D.minutos_max, "semilla " + n + ": el descuento entre " + D.minutos_min + " y " + D.minutos_max + " (" + a.desc2 + ")");
    largos[a.desc2] = true;
  }
  assert(Object.keys(largos).length >= 3, "con semillas distintas el descuento cambia (" + Object.keys(largos).join(", ") + " minutos)");
  /* apagado: los mismos sorteos de antes */
  var viejo = partido(OFF, 7), nuevo = partido(ON, 7);
  assert(viejo.desc1 === nuevo.desc1, "el primer tiempo sortea igual con el bloque prendido o apagado");
  /* el momento que cruza el 90 se queda ahí, y en el descuento cada momento gasta lo suyo */
  var st = partido(ON, 3);
  st.tiempo = 2; st.minuto = 88.7;
  P.saltoReloj(st, semilla(1));
  assert(Math.abs(st.minuto - 90) < 1e-9, "el momento que cruza el 90 se queda en el 90 (" + st.minuto.toFixed(2) + ")");
  P.saltoReloj(st, semilla(2));
  assert(Math.abs(st.minuto - 90 - D.minutos_por_momento) < 1e-9, "en el descuento el momento gasta minutos_por_momento (" + st.minuto.toFixed(2) + ")");
  var apagado = partido(OFF, 3);
  apagado.tiempo = 2; apagado.minuto = 88.7;
  P.saltoReloj(apagado, semilla(1));
  assert(apagado.minuto > 90, "control: apagado, el momento salta por encima del 90 como antes (" + apagado.minuto.toFixed(2) + ")");
  /* cumplido el tiempo, el rival en tu último tramo termina su jugada, hasta espera_jugada_ms */
  var e = partido(ON, 4);
  e.tiempo = 2; e.minuto = 90 + e.desc2 + 0.01; e.posesion = "rival"; e.pelota.x = e.W * D.espera_tramo * 0.5;
  assert(P.chequearTiempo(e) === null, "con el rival atacando en tu último tramo, el árbitro espera");
  e._t += D.espera_jugada_ms + 1;
  assert(P.chequearTiempo(e) === "final", "pasado espera_jugada_ms, pita igual");
  var f = partido(ON, 4);
  f.tiempo = 2; f.minuto = 90 + f.desc2 + 0.01; f.posesion = "rival"; f.pelota.x = f.W * 0.8;
  assert(P.chequearTiempo(f) === "final", "con la pelota lejos de un arco, pita en el acto");
  console.log("[4] el largo sale de la semilla, el 90 no se saltea y el árbitro espera la jugada");
})();

(function () {
  /* el mismo arranque del rival en el 80, en el 91 sin ganar y en el 91 ganando:
     cuánto tarda en llegar a rematar */
  function hastaRemate(minuto, golesRival) {
    var st = partido(ON, 11);
    st.tiempo = 2; st.minuto = minuto; st.desc2 = 5; st.golesRival = golesRival; st.golesMio = 1;
    P.kickoff(st, "rival"); st.esperaRival = 0;
    st.mios.forEach(function (j) { if (j.pos !== "ARQ") { j.x = st.W - 20; } });
    st.cooldown = 9e9;
    for (var ms = 0; ms < 60000; ms += 50) {
      var ev = P.tick(st, 50, null);
      if (ev.some(function (x) { return x.tipo === "rivalTira"; })) return ms;
      st.modo = "juego"; st.cooldown = 9e9; st.minuto = minuto;
    }
    return 60000;
  }
  var e80 = hastaRemate(80, 1), eDesc = hastaRemate(91, 1), gana = hastaRemate(91, 2);
  assert(eDesc < e80 * 0.9, "empatando, en el descuento el rival llega a rematar más rápido (" + eDesc + " ms contra " + e80 + " en el 80)");
  assert(gana === e80, "ganando, el rival no se apura (" + gana + " ms contra " + e80 + ")");
  var st = partido(ON, 12); st.tiempo = 2; st.minuto = 91; st.golesMio = 2; st.golesRival = 1;
  var AT = P.ataqueRival(st), base = partido(ON, 12); base.tiempo = 2; base.minuto = 80;
  assert(AT.vel_mult > P.ataqueRival(base).vel_mult && AT.defensa_bonus < P.ataqueRival(base).defensa_bonus, "perdiendo, en el descuento el rival corre más y te cuesta más defender");
  var off = partido(OFF, 12); off.tiempo = 2; off.minuto = 91; off.golesMio = 2;
  assert(P.ataqueRival(off).vel_mult === P.ataqueRival(base).vel_mult, "control: con el bloque apagado no hay empuje");
  console.log("[5] el rival que no gana se va al ataque en el descuento");
})();

if (mal) { console.log("\n✗ descuento: " + ok + " ok, " + mal + " mal"); process.exit(1); }
console.log("\n✓ descuento: " + ok + " asserts");
process.exit(0);
