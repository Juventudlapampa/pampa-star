/* ============================================================================
   PAMPA STAR · phaser/test/cierre_musica.test.js

   Auditoría del 4/nov, punto 14: en el pitazo final de un 0-0 sonó el
   festejo. La regla: perder pide la derrota, ganar o empatar con goles pide
   el festejo, y un 0-0 cierra en silencio. Sin archivos de audio nuevos.
   ========================================================================== */
var fs = require("fs");
var path = require("path");
function assert(c, m) { if (!c) { console.error("✗ " + m); process.exit(1); } }

var MUS = require("../logic/musica.js");
var A = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "data", "audio.json"), "utf8"));

assert(MUS.cierreDelPartido(0, 0) === "silencio", "un 0-0 no festeja");
assert(MUS.cierreDelPartido(1, 1) === "gol_festejo", "un empate con goles festeja");
assert(MUS.cierreDelPartido(2, 0) === "gol_festejo", "ganar festeja");
assert(MUS.cierreDelPartido(0, 1) === "derrota", "perder pide la derrota");
assert(MUS.cierreDelPartido(2, 3) === "derrota", "perder con goles pide la derrota");
["silencio", "gol_festejo", "derrota"].forEach(function (m) {
  assert(MUS.existe(m), m + " es un momento del contrato");
  assert(m === "silencio" || A.temas[MUS.temaDe(m, 0)], m + " tiene tema en audio.json");
});

var MATCH = fs.readFileSync(path.join(__dirname, "..", "scenes", "match.js"), "utf8");
var cuerpo = MATCH.slice(MATCH.indexOf("  cerrarMusica() {"), MATCH.indexOf("\n  }\n", MATCH.indexOf("  cerrarMusica() {")));
assert(/PampaMusica\.cierreDelPartido\(this\.st\.golesMio, this\.st\.golesRival\)/.test(cuerpo), "cerrarMusica elige el tema con cierreDelPartido");
assert(!/pedirMusica\("gol_festejo"\)/.test(cuerpo), "cerrarMusica ya no pide el festejo a mano");
console.log("✓ cierre_musica: 0-0 en silencio, triunfo o empate con goles festeja, derrota en menor");
