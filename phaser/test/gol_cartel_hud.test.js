/* PAMPA STAR · EL CARTEL DEL GOL SE VE ENTERO
   Revisión en pantalla del 5/nov: el gol explota adentro del cine y el HUD
   vuelve 1,4 s después; el cartel "¡GOL!" (3,5 s) se veía unos 1,7 s, con
   los globos de Pichi y de la tribuna encima. Ahora, con el HUD apagado, el
   partido queda quieto y el reloj del cartel arranca cuando vuelve; mientras
   está, el relato y la tribuna esperan.
   node phaser/test/gol_cartel_hud.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) { ok++; console.log("  ✓ " + m); } else { mal++; console.log("  ✗ " + m); } }
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8").replace(/\r\n/g, "\n"); }
function cuerpo(txt, firma) {
  var i = txt.indexOf(firma);
  if (i < 0) return "";
  var ind = txt.lastIndexOf("\n", i) + 1, sangria = txt.slice(ind, i);
  var fin = txt.indexOf("\n" + sangria + "}", i);
  return txt.slice(i, fin < 0 ? undefined : fin + sangria.length + 2);
}
var BAL = JSON.parse(leer("data/balance.json"));
var MATCH = leer("scenes/match.js");
var G = BAL.pausa_juego;

var callados = 0;
global.window = { PF: { display: "Press Start 2P", texto: "VT323" }, PampaTribunaUI: { callar: function () { callados++; } } };
function pieza() { var o = { setOrigin: function () { return o; }, setAlpha: function () { return o; }, destroy: function () {}, explode: function () {} }; return o; }

var ef = cuerpo(MATCH, "efectoGol(arcoIzquierdo) {");
assert(ef.length > 0, "match.js tiene efectoGol");
if (ef) {
  var M = eval("({" + ef + "})");
  var r = { tweens: [], frenos: [], eventos: [], diferidos: [] };
  var s = {
    FLAGS: { e6_cine: true }, BAL: BAL, nombreRival: "Rescoldo FC",
    st: { W: 1000, H: 600, golesMio: 1, golesRival: 0, goleador: 2, mios: [{}, {}, { nombre: "Juan", numero: 9 }] },
    aRender: function (x, y) { return { x: x, y: y }; },
    add: { particles: pieza, rectangle: pieza, text: pieza },
    mundoLayer: { add: function () {} }, hudLayer: { visible: false, add: function () {} },
    cameras: { main: { ignore: function () {} } },
    time: { now: 10000, delayedCall: function (ms, f) { r.diferidos.push(ms); },
      addEvent: function (cfg) { var e = { cfg: cfg, quitado: false, remove: function () { e.quitado = true; } }; r.eventos.push(e); return e; } },
    tweens: { add: function (t) { r.tweens.push(t); } },
    SFX: { festejo: function () {}, crowd: function () {}, golEnContra: function () {} },
    pedirMusica: function () {},
    frenarJuego: function (ms) { r.frenos.push(ms); },
    msV: function (x) { return x; }
  };
  M.efectoGol.call(s, false);
  assert(s._frenado === true, "con el HUD apagado el partido queda quieto desde la explosión");
  assert(r.frenos.length === 0 && r.tweens.length === 0, "el cartel todavía no corre su reloj ni aparece");
  assert(s._cartelGolHasta === Infinity, "el relato y la tribuna esperan mientras tanto");
  assert(r.eventos.length === 1, "espera a que vuelva el HUD");
  s.time.now = 11400;
  r.eventos[0].cfg.callback();
  assert(r.frenos.length === 0, "sin HUD, sigue esperando");
  s.hudLayer.visible = true;
  r.eventos[0].cfg.callback();
  assert(r.eventos[0].quitado, "con el HUD de vuelta deja de esperar");
  assert(r.frenos.length === 1 && r.frenos[0] === G.gol_ms, "el freno de gol_ms arranca cuando vuelve el HUD (" + r.frenos.join(",") + ")");
  var sale = r.tweens.filter(function (t) { return t.alpha === 0; })[0];
  assert(sale && sale.delay === G.gol_ms - 400, "el cartel se va a los gol_ms contados desde que se ve");
  assert(s._cartelGolHasta === 11400 + G.gol_ms, "el relato espera hasta que se va el cartel");
  assert(callados === 1, "los globos de la tribuna que estaban se callan");
}

/* 5/nov: si el HUD no vuelve nunca (el partido terminó en el cine), a los 4 s el cartel arranca igual */
if (ef) {
  var M2 = eval("({" + ef + "})");
  var r2 = { tweens: [], frenos: [], eventos: [] };
  var s3 = Object.assign({}, { FLAGS: { e6_cine: true }, BAL: BAL, nombreRival: "Rescoldo FC",
    st: { W: 1000, H: 600, golesMio: 1, golesRival: 0, goleador: 2, mios: [{}, {}, { nombre: "Juan", numero: 9 }] },
    aRender: function (x, y) { return { x: x, y: y }; }, add: { particles: pieza, rectangle: pieza, text: pieza },
    mundoLayer: { add: function () {} }, hudLayer: { visible: false, add: function () {} }, cameras: { main: { ignore: function () {} } },
    time: { now: 20000, delayedCall: function () {}, addEvent: function (cfg) { var e = { cfg: cfg, quitado: false, remove: function () { e.quitado = true; } }; r2.eventos.push(e); return e; } },
    tweens: { add: function (t) { r2.tweens.push(t); } }, SFX: { festejo: function () {}, crowd: function () {}, golEnContra: function () {} },
    pedirMusica: function () {}, frenarJuego: function (ms) { r2.frenos.push(ms); }, msV: function (x) { return x; } });
  M2.efectoGol.call(s3, false);
  s3.time.now = 23900; r2.eventos[0].cfg.callback();
  assert(r2.frenos.length === 0, "a los 3,9 s sin HUD sigue esperando");
  s3.time.now = 24000; r2.eventos[0].cfg.callback();
  assert(r2.eventos[0].quitado && r2.frenos.length === 1, "a los 4 s sin HUD el cartel arranca igual y el juego no queda frenado");
}

var rel = cuerpo(MATCH, "relatar(situacion, ctx) {");
assert(rel.length > 0, "match.js tiene relatar");
if (rel) {
  var R = eval("({" + rel + "})");
  var dif = [], tocado = 0;
  var s2 = { _cartelGolHasta: 12000, time: { now: 11000, delayedCall: function (ms, f) { dif.push(ms); } },
    _tribuna: {}, get REL() { tocado++; return null; } };
  window.PampaTribunaUI.comentar = function () { tocado++; };
  R.relatar.call(s2, "gol", {});
  assert(dif.length === 1 && dif[0] <= 250 && tocado === 0, "con el cartel arriba, Pichi y la tribuna no hablan: se vuelve a probar en " + dif[0] + " ms");
}

console.log("\ngol_cartel_hud: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
