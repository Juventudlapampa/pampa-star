/* PAMPA STAR · EL ENTRETIEMPO FRENA EL PARTIDO
   Tercera auditoría del 4/nov (brecha 8): el cartel de ENTRETIEMPO duraba 2 s
   encima de un duelo ya abierto ("ENTRETIEMPO" y "¡RESCOLDO FC avanza!" en la
   misma pantalla). El cartel no bloqueaba nada: el saque del rival ponía el
   partido en juego y a 1,8 s se abría la cruz de defensa debajo del cartel.
   Ahora el entretiempo frena el partido (frenarJuego) lo que dura su cartel:
   sin latidos ni duelos hasta que se va.
   node phaser/test/entretiempo_frena.test.js */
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
var E = BAL.pausa_juego || {};
assert(E.entretiempo_ms >= 2000 && E.entretiempo_ms <= 4000, "balance.pausa_juego.entretiempo_ms existe y dura entre 2 y 4 s (" + E.entretiempo_ms + ")");

/* [1] frenarJuego, corrido sobre una escena de mentira */
var fren = cuerpo(MATCH, "frenarJuego(ms, alSeguir) {");
assert(fren.length > 0, "match.js tiene frenarJuego(ms, alSeguir)");
if (fren) {
  var M = eval("({" + fren + "})");
  var pend = [], pitazos = 0, musica = 0, siguio = 0;
  var esc = {
    time: { delayedCall: function (ms, f) { pend.push({ ms: ms, f: f }); } },
    SFX: { whistle: function () { pitazos++; } },
    musicaDelJuego: function () { musica++; }
  };
  M.frenarJuego.call(esc, 2600, function () { siguio++; });
  assert(esc._frenado === true && pitazos === 0, "al frenar, el partido queda quieto y todavía no hay pitazo");
  assert(pend.length === 1 && pend[0].ms === 2600, "se suelta a los ms pedidos (" + (pend[0] && pend[0].ms) + ")");
  pend[0].f();
  assert(esc._frenado === false && pitazos === 1 && musica === 1 && siguio === 1, "al soltar: pitazo, vuelve la música del juego y sigue");
}

/* [2] update no corre latidos ni abre duelos mientras está frenado */
var upd = cuerpo(MATCH, "update(time, delta) {");
var iFren = upd.indexOf("if (this._frenado)"), iTick = upd.indexOf("P.tick(st"), iFlujo = upd.indexOf("PampaFlujo.chequear(st)");
assert(iFren > 0 && iFren < iTick && iFren < iFlujo, "en update, el freno va antes del latido y del chequeo del flujo");
assert(/if \(this\._frenado\) \{[^}]*return;/.test(upd), "frenado, update vuelve sin simular");

/* [3] el entretiempo frena lo que dura su cartel */
var rama = upd.slice(upd.indexOf('ev.tipo === "entretiempo"'), upd.indexOf('ev.tipo === "final"'));
assert(/this\.frenarJuego\(this\.msV\(this\.BAL\.pausa_juego\.entretiempo_ms\)\)/.test(rama), "el evento entretiempo llama a frenarJuego con balance.pausa_juego.entretiempo_ms");
var trans = cuerpo(MATCH, "transicionEntretiempo() {");
assert(/pausa_juego\.entretiempo_ms/.test(trans), "el cartel del entretiempo se va cuando se suelta el partido (misma perilla)");

/* [4] revisión en pantalla del 5/nov: con MOVIMIENTO SUAVE el ⇄ CAMBIO DE LADO entra sin rebote */
assert(/ease: this\.movimientoSuave\(\) \? "Sine\.easeOut" : "Back\.easeOut"/.test(trans), "con MOVIMIENTO SUAVE el cartel del cambio de lado entra sin Back.easeOut");

console.log("\nentretiempo_frena: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
