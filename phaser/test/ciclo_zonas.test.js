/* PAMPA STAR · LAS ZONAS DE LOS CUADROS DE CORRIDA (4/dic)
   Rodri, en el barrio con la jugadora: "no tiene sprites para correr". Los
   cuadros del ciclo solo se usaban con la pinta sin tocar porque no tenían
   máscara de zonas y no se podían teñir. herramientas/mascaras_zonas.py ahora
   las arma con los tonos de data/poses_manifest.json (ciclo.tonos y
   ciclo.tonos_jugadora).
     [1] cada cuadro (y el de jugadora) tiene su entrada en
         data/zonas_manifest.json con la clave que usa el juego
         (pose_corriendo_c<i>, con __jugadora), su fuente y su máscara
     [2] la máscara existe y mide lo mismo que el cuadro
     [3] tiene pelo, piel y camiseta, y la piel de ningún cuadro queda muy por
         debajo de la de los otros (con el tono de la pose, el tercer cuadro
         del jugador quedaba con brazos y piernas afuera: 16.699 píxeles
         contra 168.373)
     [4] la máscara está en el precache del service worker
   node phaser/test/ciclo_zonas.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
function png(f) { var b = fs.readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
function webp(f) {
  var b = fs.readFileSync(f), t = b.toString("ascii", 12, 16);
  if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (t === "VP8L") { var v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
}
var P = require(path.join(RAIZ, "data/poses_manifest.json"));
var Z = require(path.join(RAIZ, "data/zonas_manifest.json")).imagenes;
var SW = fs.readFileSync(path.join(RAIZ, "phaser/sw.js"), "utf8");
var ciclo = P.poses.corriendo.ciclo;
[["", ciclo.cuadros], ["__jugadora", ciclo.jugadora]].forEach(function (g) {
  var pieles = [];
  g[1].forEach(function (f, i) {
    var clave = "pose_corriendo_c" + i + g[0], e = Z[clave];
    assert(e, "[1] " + clave + " está en zonas_manifest");
    if (!e) return;
    assert(e.fuente === P.base + f, "[1] " + clave + ": la fuente es " + P.base + f + " (" + e.fuente + ")");
    var m = path.join(RAIZ, e.mascara);
    assert(fs.existsSync(m), "[2] " + clave + ": " + e.mascara + " existe");
    if (!fs.existsSync(m)) return;
    var a = png(m), b = webp(path.join(RAIZ, P.base + f));
    assert(a.w === b.w && a.h === b.h, "[2] " + clave + ": la máscara mide " + a.w + "x" + a.h + " y el cuadro " + b.w + "x" + b.h);
    ["pelo", "piel", "camiseta"].forEach(function (z) { assert(e.zonas[z] && e.zonas[z].px > 5000, "[3] " + clave + ": zona " + z + " con " + (e.zonas[z] ? e.zonas[z].px : 0) + " píxeles"); });
    pieles.push([clave, e.zonas.piel ? e.zonas.piel.px : 0]);
    assert(SW.indexOf('"' + e.mascara + '"') >= 0, "[4] " + e.mascara + " está en el precache de sw.js");
  });
  var max = Math.max.apply(null, pieles.map(function (p) { return p[1]; }));
  pieles.forEach(function (p) { assert(p[1] >= 0.6 * max, "[3] " + p[0] + ": la piel (" + p[1] + ") no queda muy por debajo de la de los otros cuadros (" + max + ")"); });
});

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
