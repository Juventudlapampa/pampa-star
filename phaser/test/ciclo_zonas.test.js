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
     [5] los cuadros miran a la izquierda y la pose de correr a la derecha,
         medido en las máscaras (la cara, en el cuarto de arriba de la figura)
     [6] por eso el panel del partido los da vuelta: a la derecha, espejados
         (antes corrían de espaldas con la pinta sin tocar)
   node phaser/test/ciclo_zonas.test.js */
"use strict";
var fs = require("fs"), path = require("path"), zlib = require("zlib");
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

/* una máscara de zonas: PNG gris de 8 bits (herramientas/mascaras_zonas.py) */
function gris(f) {
  var b = fs.readFileSync(f), p = 8, W = 0, H = 0, idat = [];
  while (p < b.length) {
    var len = b.readUInt32BE(p), tag = b.toString("ascii", p + 4, p + 8);
    if (tag === "IHDR") { W = b.readUInt32BE(p + 8); H = b.readUInt32BE(p + 12); if (b[p + 16] !== 8 || b[p + 17] !== 0) throw new Error(f + ": no es gris de 8 bits"); }
    if (tag === "IDAT") idat.push(b.slice(p + 8, p + 8 + len));
    p += 12 + len;
  }
  var raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(W * H);
  for (var y = 0; y < H; y++) {
    var f0 = raw[y * (W + 1)];
    for (var x = 0; x < W; x++) {
      var v = raw[y * (W + 1) + 1 + x], a = x > 0 ? px[y * W + x - 1] : 0, u = y > 0 ? px[(y - 1) * W + x] : 0, c = x > 0 && y > 0 ? px[(y - 1) * W + x - 1] : 0;
      if (f0 === 1) v += a; else if (f0 === 2) v += u; else if (f0 === 3) v += (a + u) >> 1;
      else if (f0 === 4) { var q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
      px[y * W + x] = v & 255;
    }
  }
  return { W: W, H: H, px: px };
}
/* hacia dónde mira: la piel del cuarto de arriba de la figura, de qué lado del
   centro de la figura cae */
function mira(f) {
  var m = gris(f), y0 = m.H, y1 = 0, x0 = m.W, x1 = 0, x, y;
  for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) if (m.px[y * m.W + x]) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  var tope = y0 + (y1 - y0) * 0.25, sx = 0, n = 0;
  for (y = y0; y < tope; y++) for (x = x0; x <= x1; x++) if (m.px[y * m.W + x] === 160) { sx += x; n++; }
  return sx / n < (x0 + x1) / 2 ? "izquierda" : "derecha";
}
["pose_corriendo_c0", "pose_corriendo_c1", "pose_corriendo_c2", "pose_corriendo_c0__jugadora", "pose_corriendo_c1__jugadora", "pose_corriendo_c2__jugadora"].forEach(function (k) {
  var lado = mira(path.join(RAIZ, Z[k].mascara));
  assert(lado === "izquierda", "[5] " + k + " mira a la izquierda (" + lado + ")");
});
["pose_corriendo", "pose_corriendo__jugadora"].forEach(function (k) {
  var lado = mira(path.join(RAIZ, Z[k].mascara));
  assert(lado === "derecha", "[5] " + k + " mira a la derecha (" + lado + ")");
});
var MJ = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8");
assert(MJ.indexOf("const delCiclo = !!key && /^pose_corriendo_c\\d/.test(key);") >= 0 && MJ.indexOf("this.panelJug.setFlipX(delCiclo ? !this._panelFlip : ") >= 0, "[6] el panel del partido espeja los cuadros del ciclo al revés que las poses");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
