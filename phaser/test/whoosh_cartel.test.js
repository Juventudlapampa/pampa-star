/* ============================================================================
   PAMPA STAR · EL WHOOSH Y EL CARTEL DEL GOL (7/nov)

   La revisión jugando del 5/nov oyó un whoosh durante el freno del cartel
   del gol. Los de match.js ya esperaban al cartel, pero el silbido de la
   patada épica sale de un setTimeout de audio/sfx.js que la escena no ve.
   Ahora el que calla es el reproductor:
     [1] con el reproductor de verdad y un contexto de audio de mentira, el
         whoosh suena; con callarWhoosh(ms) no suena, tampoco el silbido de
         patadaEpica; pasado el tiempo, vuelve
     [2] efectoGol lo pide con el mismo ms del cartel, cuando el cartel sube

   Corré:  node phaser/test/whoosh_cartel.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

global.window = global;
global.localStorage = { getItem: function () { return null; }, setItem: function () { } };
var ctxs = [];
function Param(v) {
  return { value: v, setValueAtTime: function (x) { this.value = x; }, linearRampToValueAtTime: function (x) { this.value = x; },
    exponentialRampToValueAtTime: function (x) { this.value = x; }, setTargetAtTime: function () { }, cancelScheduledValues: function () { } };
}
function Nodo(tipo, c) { this.tipo = tipo; c.nodos.push(this); }
Nodo.prototype.connect = function (n) { return n; };
function FakeCtx() { this.nodos = []; this.state = "suspended"; this.currentTime = 0; this.sampleRate = 48000; this.destination = new Nodo("destino", this); ctxs.push(this); }
FakeCtx.prototype.createGain = function () { var n = new Nodo("gain", this); n.gain = Param(1); return n; };
FakeCtx.prototype.createBiquadFilter = function () { var n = new Nodo("filtro", this); n.frequency = Param(350); n.Q = Param(1); return n; };
FakeCtx.prototype.createDynamicsCompressor = function () {
  var n = new Nodo("limitador", this);
  n.threshold = Param(0); n.knee = Param(0); n.ratio = Param(1); n.attack = Param(0); n.release = Param(0);
  return n;
};
FakeCtx.prototype.createOscillator = function () { var n = new Nodo("osc", this); n.frequency = Param(440); n.start = function () { }; n.stop = function () { }; return n; };
FakeCtx.prototype.createBuffer = function () { return { getChannelData: function () { return []; } }; };
FakeCtx.prototype.createBufferSource = function () {
  var n = new Nodo("fuente", this); n.playbackRate = Param(1); n.start = function () { }; n.stop = function () { }; return n;
};
FakeCtx.prototype.resume = function () { this.state = "running"; };
FakeCtx.prototype.decodeAudioData = function (ab, bien) { bien({ ruta: ab.ruta, duration: 12 }); };
global.AudioContext = FakeCtx;
global.fetch = function (ruta) { return Promise.resolve({ ok: true, arrayBuffer: function () { return Promise.resolve({ ruta: ruta }); } }); };
function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms || 0); }); }

var S = require(path.join(RAIZ, "phaser/audio/sfx.js"));
var BAL = require(path.join(RAIZ, "phaser/data/balance.json"));
function whooshes() {
  return ctxs[0].nodos.filter(function (n) { return n.tipo === "fuente" && n.buffer && /viento_remate/.test(n.buffer.ruta); }).length;
}

(async function () {
  /* ---------- [1] el reproductor calla el whoosh mientras dura el cartel ---------- */
  S.configurarMezcla(BAL.audio_mezcla);
  S.kick();
  S.cargarMuestras("../assets/sonidos/");
  await esperar(); await esperar();
  S.whoosh();
  assert(whooshes() === 1, "sin cartel, el whoosh suena (" + whooshes() + ")");
  assert(typeof S.callarWhoosh === "function", "el reproductor tiene callarWhoosh");
  if (typeof S.callarWhoosh === "function") {
    S.callarWhoosh(150);
    S.whoosh();
    S.patadaEpica(BAL.patada_epica);
    await esperar(BAL.patada_epica.silbido_ms + 20);
    assert(whooshes() === 1, "con el cartel arriba no suena el whoosh ni el silbido de patadaEpica (" + whooshes() + ")");
    await esperar(150);
    S.whoosh();
    assert(whooshes() === 2, "cuando se va el cartel el whoosh vuelve (" + whooshes() + ")");
  }

  /* ---------- [2] efectoGol lo pide al subir el cartel ---------- */
  var MATCH = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8");
  var i = MATCH.indexOf("const arrancar = () => {"), arr = MATCH.slice(i, MATCH.indexOf("};", i));
  assert(i > 0 && /this\._cartelGolHasta = this\.time\.now \+ ms;/.test(arr) && /this\.SFX\.callarWhoosh\(ms\)/.test(arr),
    "efectoGol calla el whoosh con el mismo ms del cartel, cuando el cartel sube");

  console.log("\nwhoosh_cartel: " + ok + " ok, " + mal + " mal");
  process.exit(mal ? 1 : 0);
})();
