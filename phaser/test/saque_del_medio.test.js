/* PAMPA STAR · EL PARTIDO ARRANCA CON EL SAQUE DEL MEDIO
   Tercera auditoría del 4/nov (brecha 10): del negro de la carga se caía a
   un duelo a 0:15. Ahora el arranque, el segundo tiempo y cada gol terminan
   en el saque del medio: partido quieto, pitazo (frenarJuego) y un respiro
   sin cruces ni decisiones del flujo (sacarDelMedio).
   node phaser/test/saque_del_medio.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..");
var P = require(path.join(RAIZ, "logic", "partido.js"));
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
var G = BAL.pausa_juego || {};
assert(G.saque_ms >= 1000 && G.saque_ms <= 3000, "balance.pausa_juego.saque_ms: el arranque queda quieto entre 1 y 3 s (" + G.saque_ms + ")");
assert(G.respiro_saque_ms >= 1000 && G.respiro_saque_ms <= 3000, "balance.pausa_juego.respiro_saque_ms entre 1 y 3 s (" + G.respiro_saque_ms + ")");

/* [1] el freno termina en el saque del medio y el arranque también frena */
var fren = cuerpo(MATCH, "frenarJuego(ms, alSeguir) {");
assert(/if \(alSeguir\) alSeguir\(\); else this\.sacarDelMedio\(\);/.test(fren), "al soltar el freno se saca del medio");
assert(fren.indexOf("whistle") >= 0 && fren.indexOf("whistle") < fren.indexOf("sacarDelMedio"), "primero el pitazo, después el saque");
var create = cuerpo(MATCH, "create() {");
/* modelo Tsubasa del 7/nov: contra un equipo jefe el saque suma ceremonia_extra_ms (antes solo saque_ms) */
assert(/this\.frenarJuego\(this\.msV\(this\.BAL\.pausa_juego\.saque_ms( \+ \(jefe \? this\.BAL\.partido\.equipos_jefe\.ceremonia_extra_ms : 0\))?\)\)/.test(create), "create frena el arranque con saque_ms");

/* [2] el segundo tiempo y el gol usan el mismo freno, que termina en el saque */
var upd = cuerpo(MATCH, "update(time, delta) {");
var rama = upd.slice(upd.indexOf('ev.tipo === "entretiempo"'), upd.indexOf('ev.tipo === "final"'));
assert(/this\.frenarJuego\(this\.msV\(this\.BAL\.pausa_juego\.entretiempo_ms\)\)/.test(rama), "el entretiempo usa el freno que termina en el saque");
var gol = MATCH.slice(MATCH.indexOf("const G = this.BAL.pausa_juego, ms ="));
gol = gol.slice(0, gol.indexOf("\n  }"));
assert(/this\.frenarJuego\(ms\)/.test(gol), "el festejo del gol usa el freno que termina en el saque");
assert((gol.match(/frenarJuego/g) || []).length === 1, "el gol frena una sola vez");

/* [3] el flujo no abre decisiones durante el respiro */
assert(/window\.PampaFlujo && st\._t >= this\._saqueHasta\)/.test(upd), "el chequeo del flujo espera a que pase el respiro del saque");

/* [4] sacarDelMedio, corrido sobre un partido de verdad */
var fn = cuerpo(MATCH, "sacarDelMedio() {");
assert(fn.length > 0, "match.js tiene sacarDelMedio()");
if (fn) {
  var M = eval("({" + fn + "})");
  var plantel = [];
  for (var i = 0; i < 11; i++) plantel.push({ nombre: "J" + i, esVos: i === 9 });
  ["mia", "rival"].forEach(function (quien) {
    var st = P.crearPartido({ bal: BAL, plantel: plantel, rival: "Test" });
    P.kickoff(st, quien);
    st.cooldown = 0; st._t = 5000;
    var avisos = [];
    var esc = { st: st, BAL: BAL, nombreRival: "TEST FC", avisar: function (t) { avisos.push(t); } };
    M.sacarDelMedio.call(esc);
    assert(st.cooldown >= G.respiro_saque_ms, quien + ": el cooldown cubre el respiro (" + st.cooldown + ")");
    assert(esc._saqueHasta === 5000 + G.respiro_saque_ms, quien + ": el flujo espera hasta " + esc._saqueHasta);
    assert(avisos.length === 1 && (quien === "mia" ? /sacás vos/ : /saca TEST FC/).test(avisos[0]), quien + ": dice quién saca (" + avisos[0] + ")");
    /* durante el respiro la lógica no abre cruces */
    var evs = [], t = 0;
    while (t < G.respiro_saque_ms - 300) { evs = evs.concat(P.tick(st, 300, null)); t += 300; }
    var duelo = evs.filter(function (e) { return /encuentro|rivalTira/.test(e.tipo); });
    assert(duelo.length === 0, quien + ": sin duelos en el respiro (" + duelo.map(function (e) { return e.tipo; }).join(",") + ")");
  });
}

console.log("\nsaque_del_medio: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
