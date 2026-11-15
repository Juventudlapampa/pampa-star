/* PAMPA STAR · EL TEMA SIGUE DONDE IBA (15/nov)
   Rodri, jugando: "la música no se condice con el juego". Con la música que
   sigue a la pelota (partido con la pelota, defensa sin ella, el tema del
   remate en cada tiro), cada cambio rebobinaba el tema que salía: al volver
   arrancaba otra vez de la intro, cada pocos segundos.
   Corre el reproductor de verdad (phaser/audio/sfx.js) con <audio> y reloj de
   mentira, como audio_un_tema.test.js.
     [1] partido → defensa → partido antes de memoria_ms: el partido sigue
         desde donde iba
     [2] pasado memoria_ms, el partido vuelve a arrancar de 0
     [3] el silencio pedido (fin del partido, cambio de escena) rebobina todo
     [4] el tema que no es loop (el remate) vuelve siempre de 0
   node phaser/test/musica_sigue_donde_iba.test.js */
"use strict";
var path = require("path");

var T = 0, timers = [], nid = 1;
global.setTimeout = function (fn, ms) { var id = nid++; timers.push({ id: id, fn: fn, at: T + (ms || 0), rep: 0 }); return id; };
global.setInterval = function (fn, ms) { var id = nid++; timers.push({ id: id, fn: fn, at: T + ms, rep: ms }); return id; };
global.clearTimeout = global.clearInterval = function (id) { timers = timers.filter(function (t) { return t.id !== id; }); };
global.performance = { now: function () { return T; } };
var creados = [];
function FakeAudio(src) {
  this.src = src; this.paused = true; this.volume = 1; this.muted = false; this.loop = false;
  this.currentTime = 0; this._l = {};
  creados.push(this);
}
/* el tiempo del tema corre mientras suena */
FakeAudio.prototype.play = function () { this.paused = false; return { catch: function () { } }; };
FakeAudio.prototype.pause = function () { this.paused = true; };
FakeAudio.prototype.addEventListener = function (ev, fn) { this._l[ev] = fn; };
FakeAudio.prototype.removeEventListener = function (ev) { delete this._l[ev]; };
function avanzar(ms) {
  var fin = T + ms;
  for (;;) {
    var prox = null;
    timers.forEach(function (t) { if (t.at <= fin && (!prox || t.at < prox.at)) prox = t; });
    if (!prox) break;
    creados.forEach(function (e) { if (!e.paused) e.currentTime += (prox.at - T) / 1000; });
    T = prox.at;
    if (prox.rep) prox.at += prox.rep; else timers = timers.filter(function (t) { return t !== prox; });
    prox.fn();
  }
  creados.forEach(function (e) { if (!e.paused) e.currentTime += (fin - T) / 1000; });
  T = fin;
}
global.Audio = FakeAudio;
global.window = global;
global.localStorage = { getItem: function () { return null; }, setItem: function () { } };

var S = require(path.join(__dirname, "..", "audio", "sfx.js"));
var MUS = require(path.join(__dirname, "..", "logic", "musica.js"));
var A = require(path.join(__dirname, "..", "..", "data", "audio.json"));
var BAL = require(path.join(__dirname, "..", "data", "balance.json"));

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var mapa = MUS.mapaCompleto(A, 0, "../assets/musica/");
S.registrarArchivos(mapa, 0.42, BAL.musica);
var MEM = BAL.musica.memoria_ms;
function el(momento) { var f = String(mapa[momento] && (mapa[momento].archivo || mapa[momento])).split("/").pop(); return creados.filter(function (e) { return String(e.src).split("/").pop() === f; })[0]; }

assert(MEM > 0, "balance.musica.memoria_ms está puesto (" + MEM + ")");

/* [1] */
S.musicaTema("partido"); avanzar(20000);
var P = el("partido");
assert(P && P.loop && !P.paused, "[1] el partido suena en loop");
var iba = P.currentTime;
S.musicaTema("defensa"); avanzar(8000);
assert(P.paused, "[1] sin la pelota el partido se calla");
S.musicaTema("partido"); avanzar(10);
assert(!P.paused && P.currentTime >= iba - 0.5, "[1] SÍNTOMA: el partido volvía a la intro (iba en " + iba.toFixed(1) + " s, sigue en " + P.currentTime.toFixed(1) + " s)");

/* [4] */
avanzar(5000);
S.musicaTema("remate"); avanzar(3000);
var R = el("remate");
assert(R && !R.loop, "[4] el remate no es loop");
S.musicaTema("partido"); avanzar(1000);
assert(R.currentTime === 0, "[4] el remate vuelve a 0 (" + R.currentTime + ")");
assert(!P.paused && P.currentTime > iba, "[1] después del remate, el partido sigue (" + P.currentTime.toFixed(1) + " s)");

/* [2] */
S.musicaTema("defensa"); avanzar(MEM + 5000);
S.musicaTema("partido"); avanzar(10);
assert(P.currentTime < 1, "[2] pasado memoria_ms arranca de 0 (" + P.currentTime.toFixed(1) + " s)");

/* [3] */
avanzar(15000);
S.musicaTema(null); avanzar(1000);
S.musicaTema("partido"); avanzar(10);
assert(P.currentTime < 1, "[3] después del silencio arranca de 0 (" + P.currentTime.toFixed(1) + " s)");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
