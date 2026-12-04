/* PAMPA STAR · LA VIÑETA DE LA SEMANA CON JUGADORAS (4/dic)
   Rodri, jugando de jugadora: "es chica y se pelean chicos". El evento con
   "vineta_jugadora" muestra esa viñeta cuando la carrera es de jugadora; si
   no la tiene, la de siempre.
     [1] cada vineta_jugadora existe, es WebP, mide 640 x 320 y no es la misma
         que la de siempre
     [2] está en el precache del service worker (se juega sin red)
     [3] vistaEvento la elige con PampaGenero.esFemenino sobre el save
   node phaser/test/vinetas_jugadora.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var E = require(path.join(RAIZ, "data/eventos_temporada.json"));
var SW = fs.readFileSync(path.join(RAIZ, "phaser/sw.js"), "utf8");
E.eventos.filter(function (e) { return e.vineta_jugadora; }).forEach(function (e) {
  var f = path.join(RAIZ, "assets/vinetas", e.vineta_jugadora + ".webp");
  var b = fs.existsSync(f) ? fs.readFileSync(f) : null;
  assert(b && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP", "[1] " + e.id + ": " + e.vineta_jugadora + ".webp existe y es WebP");
  if (b && b.toString("ascii", 12, 16) === "VP8 ") {
    var w = b.readUInt16LE(26) & 0x3fff, h = b.readUInt16LE(28) & 0x3fff;
    assert(w === 640 && h === 320, "[1] " + e.id + ": 640 x 320 (" + w + " x " + h + ")");
  }
  assert(e.vineta_jugadora !== e.vineta, "[1] " + e.id + ": la de jugadora no es la misma que la de siempre");
  assert(SW.indexOf('"assets/vinetas/' + e.vineta_jugadora + '.webp"') >= 0, "[2] " + e.id + ": " + e.vineta_jugadora + ".webp está en el precache de sw.js");
});
var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/master.js"), "utf8").replace(/\r\n/g, "\n");
var i = M.indexOf("  vistaEvento(rival, alSeguir) {"), cuerpo = M.slice(i, M.indexOf("\n  }\n", i));
assert(/ev0\.vineta_jugadora && window\.PampaGenero\.esFemenino\(this\.save\) \? Object\.assign\(\{\}, ev0, \{ vineta: ev0\.vineta_jugadora \}\) : ev0/.test(cuerpo), "[3] vistaEvento usa la viñeta de jugadora cuando la carrera es de jugadora");

/* [4] (revisión del 4/dic) nadie más lee la viñeta del evento sin pasar por
   ese cambio: se barren las escenas de las dos versiones y cada lectura de
   .vineta tiene que caer adentro de vistaEvento, después del cambio, y sobre
   el evento ya cambiado (ev). P.vineta( es el oscurecido de los bordes del
   cine, otra cosa. */
var cambio = cuerpo.indexOf("const ev = ev0 && ev0.vineta_jugadora");
[path.join(RAIZ, "phaser/scenes"), path.join(RAIZ, "pampa-star-3d/phaser/scenes")].forEach(function (dir) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f); }).forEach(function (f) {
    var src = fs.readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n"), re = /(\w+)\.vineta\b(?!_jugadora)/g, m;
    var ini = src.indexOf("  vistaEvento(rival, alSeguir) {"), fin = ini >= 0 ? src.indexOf("\n  }\n", ini) : -1, desde = ini >= 0 ? src.indexOf("const ev = ev0 && ev0.vineta_jugadora", ini) : -1;
    while ((m = re.exec(src))) {
      if (m[1] === "P") continue;
      var adentro = desde >= 0 && m.index > desde && m.index < fin;
      assert(adentro && m[1] === "ev", "[4] " + path.relative(RAIZ, path.join(dir, f)) + ": " + m[0] + " lee la viñeta " + (adentro ? "de otro objeto que ev" : "fuera de vistaEvento o antes del cambio"));
    }
  });
});
assert(cambio > 0, "[4] control: el cambio a la viñeta de jugadora está en vistaEvento");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
