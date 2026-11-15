/* PAMPA STAR · DESPUÉS DEL GOL SIGUE EL MISMO TEMA (15/nov)
   Rodri jugando: "cuando se hacen goles se cambia la música, no sé por qué
   se reinicia". Dos causas: el gol pedía gol_festejo, que es el acorde de
   cierre del partido, y al soltarse el partido saca el rival, la posesión
   pedía la defensa y la defensa (dejada hacía más de memoria_ms) arrancaba
   de cero.
     [1] tras el gol vuelve el tema que sonaba antes del remate, aunque saque
         el rival
     [2] sin gol (el remate que se fue, el jugadón) sigue mandando la posesión
     [3] con el tramo final puesto, el tramo final
     [4] el freno del gol es el único que pide la vuelta del tema
   node phaser/test/musica_tras_gol.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var M = fs.readFileSync(path.join(__dirname, "..", "scenes/match.js"), "utf8").replace(/\r\n/g, "\n");
var i = M.indexOf("  musicaDelJuego(trasGol) {");
assert(i > 0, "match.js tiene musicaDelJuego(trasGol)");
var fin = M.indexOf("\n  }\n", i);
var F = eval("({" + M.slice(i, fin + 4) + "})");

function escena(suena, posesion, final) {
  var pedidos = [];
  return { pedidos: pedidos, s: { _temaFinalPuesto: !!final, FLAGS: { musica_sigue: true }, st: { posesion: posesion },
    _musicaSigue: { suena: suena, quiere: null, desde: 0, cambio: null }, time: { now: 5000 },
    pedirMusica: function (m) { pedidos.push(m); } } };
}
var a = escena("partido", "rival");
F.musicaDelJuego.call(a.s, true);
assert(a.pedidos.join() === "partido", "[1] SÍNTOMA: tras tu gol saca el rival y cambiaba a la defensa (" + a.pedidos + ")");
assert(a.s._musicaSigue.suena === "partido" && a.s._musicaSigue.cambio === 5000, "[1] el cambio queda anotado: la posesión espera su mínimo");
var b = escena("defensa", "mia");
F.musicaDelJuego.call(b.s, true);
assert(b.pedidos.join() === "defensa", "[1] el gol en contra vuelve a la defensa que sonaba");

var c = escena("partido", "rival");
F.musicaDelJuego.call(c.s);
assert(c.pedidos.join() === "defensa", "[2] sin gol manda la posesión");

var d = escena("partido", "rival", true);
F.musicaDelJuego.call(d.s, true);
assert(d.pedidos.join() === "partido_final", "[3] el tramo final manda");

assert(/this\._temaTrasGol = true;\n\s*this\.frenarJuego\(ms\);/.test(M) && (M.match(/_temaTrasGol = true/g) || []).length === 1, "[4] solo el gol pide la vuelta del tema");
assert(/this\.musicaDelJuego\(this\._temaTrasGol\);\n\s*this\._temaTrasGol = false;/.test(M), "[4] el freno la usa una vez y la apaga");
assert(!/pedirMusica\("gol_festejo"\)/.test(M), "[4] el gol ya no pide el acorde de cierre");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
