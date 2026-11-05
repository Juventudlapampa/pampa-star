/* PAMPA STAR · EL FESTEJO DE TRIBUNA ES DEL GOL
   Segunda auditoría jugando (4/nov, brecha 8): en un 0-0 sin red sonó
   "festejo" tres veces. La grabación hinchada_gol es la explosión del gol;
   las atajadas, el penal atajado y POTENCIAR la usaban cortada, y desde la
   tribuna un atajadón sonaba igual que un gol. Ahora esas jugadas suben el
   rumor (SFX.crowd) y el festejo queda en efectoGol (el gol del partido) y
   en el plano del gol de la intro.
   Auditoría del 4/nov noche: el bloqueo ganado de onda_ui.js también pasó
   al rumor (onda.test.js [3] lo pide así), y ese archivo entra en la cuenta.
   node phaser/test/festejo_solo_gol.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var DIR = path.join(__dirname, "..", "scenes");
var ok = 0, mal = 0;
function assert(c, m) { if (c) { ok++; console.log("  ✓ " + m); } else { mal++; console.log("  ✗ " + m); } }

var LLAMADA = /(?:SFX|snd|S)\.festejo\s*\(/g;
function llamadas(txt) {
  var l = [], m;
  LLAMADA.lastIndex = 0;
  while ((m = LLAMADA.exec(txt))) l.push(m.index);
  return l;
}
/* el método que encierra una posición: el último encabezado de método de clase */
function metodoEn(txt, i) {
  var antes = txt.slice(0, i), re = /\n {2}(\w+)\s*\([^)]*\)\s*\{/g, m, n = null;
  while ((m = re.exec(antes))) n = m[1];
  return n;
}

var PERMITIDOS = { "match.js": ["efectoGol"], "intro.js": ["p7"] };
fs.readdirSync(DIR).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) {
  var txt = fs.readFileSync(path.join(DIR, f), "utf8").replace(/\r\n/g, "\n");
  llamadas(txt).forEach(function (i) {
    var met = metodoEn(txt, i), linea = txt.slice(0, i).split("\n").length;
    assert((PERMITIDOS[f] || []).indexOf(met) >= 0,
      f + ":" + linea + " pide el festejo de tribuna en " + (met || "?") + (PERMITIDOS[f] ? "" : " (este archivo no tiene goles que festejar)"));
  });
});
var ONDA = fs.readFileSync(path.join(DIR, "onda_ui.js"), "utf8");
assert(llamadas(ONDA).length === 0 && /jugada === "bloqueo"\) S\.crowd\(/.test(ONDA),
  "onda_ui.js: el bloqueo ganado sube el rumor (SFX.crowd), sin festejo");
/* y el gol sigue festejando */
var M = fs.readFileSync(path.join(DIR, "match.js"), "utf8").replace(/\r\n/g, "\n");
var ef = llamadas(M).filter(function (i) { return metodoEn(M, i) === "efectoGol"; });
assert(ef.length === 1, "efectoGol hace explotar el festejo una vez (" + ef.length + ")");

console.log("\nfestejo_solo_gol: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
