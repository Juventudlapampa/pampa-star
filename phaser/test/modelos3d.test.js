/* ============================================================================
   PAMPA STAR · LOS 22 MODELADOS (scenes/modelos3d.js y assets/modelos/)

   Dic 2026: a pantalla entera, cada quien es un modelo hecho en Blender
   (herramientas/blender/personajes.py). Lo que este test vigila:

   [1] los cuatro archivos: existen, pesan menos de 300 KB, traen las cuatro
       animaciones y un pelo para cada cara del manifiesto. Una cara nueva sin
       su pelo saldría pelada, sin error.
   [2] el orden de carga y el PRECACHE: el cargador después de three, y
       modelos3d.js después de muneco3d.js (usa su material de dibujo).
   [3] la pinta: el modelo sale con la piel, el pelo y la camiseta que se le
       piden, el rival siempre a rayas y de naranja, quien ataja con mangas
       largas y guantes. Rodri, 6/dic: "prohibido dejarlo incoherente" (el
       retrato mostraba el tinte elegido y el modelo no).
   [4] la cancha le pasa al modelo los tintes del retrato (el mapa de
       _pedidoDeBusto), y al rival no le pasa camiseta.

   Corré:  node phaser/test/modelos3d.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8"); }

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var FUENTE = leer("phaser/scenes/modelos3d.js");
var CARAS = JSON.parse(leer("data/caras_manifest.json")).caras;

/* [1] los archivos */
var CORTE_DE = vm.runInNewContext("(" + FUENTE.match(/var CORTE_DE = (\{[^}]*\});/)[1] + ")");
["jugador", "jugadora", "arquero", "arquera"].forEach(function (n) {
  var ruta = path.join(RAIZ, "assets/modelos/" + n + ".glb");
  if (!fs.existsSync(ruta)) { assert(false, "falta assets/modelos/" + n + ".glb"); return; }
  var b = fs.readFileSync(ruta);
  assert(b.length < 300 * 1024, n + ".glb pesa " + Math.round(b.length / 1024) + " KB (tope 300 KB)");
  var j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
  var anims = (j.animations || []).map(function (a) { return a.name; });
  ["quieto", "correr", "patear", "festejar"].forEach(function (a) { assert(anims.indexOf(a) >= 0, n + ".glb trae la animación " + a); });
  var nodos = j.nodes.map(function (x) { return x.name; });
  assert((j.skins || []).length === 1 && nodos.indexOf("cabeza") >= 0, n + ".glb trae su esqueleto");
  CARAS.forEach(function (c) {
    assert(!!CORTE_DE[c.id] && nodos.indexOf("pelo_" + CORTE_DE[c.id]) >= 0, n + ".glb tiene el pelo de la cara " + c.id);
  });
});

/* [2] el orden de carga y el PRECACHE */
var IDX = leer("phaser/index.html"), SW = leer("phaser/sw.js");
function pos(src) { return IDX.indexOf('<script src="' + src + '"></script>'); }
assert(pos("vendor/GLTFLoader.js") > pos("vendor/three.min.js") && pos("vendor/three.min.js") >= 0, "GLTFLoader.js va después de three.min.js");
assert(pos("scenes/modelos3d.js") > pos("scenes/muneco3d.js") && pos("scenes/muneco3d.js") >= 0, "modelos3d.js va después de muneco3d.js");
assert(pos("scenes/modelos3d.js") > pos("vendor/GLTFLoader.js"), "modelos3d.js va después del cargador");
assert(SW.indexOf('"./vendor/GLTFLoader.js"') >= 0 && SW.indexOf('"./scenes/modelos3d.js"') >= 0, "el cargador y modelos3d.js están en el PRECACHE");
assert(!/https?:\/\/(?!github\.com\/mrdoob)/.test(leer("phaser/vendor/GLTFLoader.js").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/'http:\/\/www\.w3\.org[^']*'/g, "")), "el cargador no pide nada a internet");

/* [3] la pinta: se corre modelos3d.js con un three de mentira y se mira qué
   se pintó en el lienzo de cada quien */
function lienzoFalso() {
  var pintado = [], g = { fillStyle: "", fillRect: function (x, y, w, h) { pintado.push({ c: g.fillStyle, x: x, y: y, w: w, h: h }); } };
  ["beginPath", "ellipse", "fill", "strokeText", "fillText"].forEach(function (k) { g[k] = function () {}; });
  return { getContext: function () { return g; }, pintado: pintado };
}
function nodo(nombre, malla) {
  var o = { name: nombre, isMesh: !!malla, children: [], parent: null };
  o.add = function (h) { h.parent = o; o.children.push(h); };
  o.remove = function (h) { o.children.splice(o.children.indexOf(h), 1); };
  o.traverse = function (fn) { fn(o); o.children.slice().forEach(function (h) { h.traverse(fn); }); };
  o.clone = function () { var c = nodo(nombre, malla); o.children.forEach(function (h) { c.add(h.clone()); }); return c; };
  return o;
}
function escenaFalsa() {
  var e = nodo("esqueleto", false);
  e.add(nodo("cuerpo", true));
  ["corto", "rulos", "melena", "rapado", "flequillo", "mohicano"].forEach(function (c) { e.add(nodo("pelo_" + c, true)); });
  return e;
}
var accion = { play: function () {}, setLoop: function () {} };
var T3 = {
  GLTFLoader: function () {}, BackSide: 1, LoopOnce: 2, NearestFilter: 3, SRGBColorSpace: "srgb",
  MeshBasicMaterial: function () {},
  Color: function (hex) { var n = parseInt(String(hex).slice(1), 16); this.r = (n >> 16) / 255; this.g = ((n >> 8) & 255) / 255; this.b = (n & 255) / 255; },
  CanvasTexture: function (c) { this.image = c; },
  AnimationMixer: function () { this.clipAction = function () { return accion; }; }
};
var W = { THREE: T3, PampaMuneco: { toon: function (hex, map) { return { map: map }; } }, PF: { display: "monospace" } };
vm.runInNewContext(FUENTE, { window: W, document: { createElement: lienzoFalso }, Math: Math, Map: Map, Promise: Promise, console: console });
var PM = W.PampaModelos;
assert(!!PM && typeof PM.crear === "function", "modelos3d.js deja PampaModelos.crear");
var JUEGO = {};
["jugador", "jugadora", "arquero", "arquera"].forEach(function (n) { JUEGO[n] = { escena: escenaFalsa(), clips: ["quieto", "correr", "patear", "festejar"].map(function (a) { return { name: a }; }) }; });
function pintaDe(o) {
  var m = PM.crear(JUEGO, o), mat = null, pelos = [];
  m.raiz.traverse(function (x) { if (x.isMesh && x.material) mat = x.material; if (/^pelo_/.test(x.name)) pelos.push(x.name); });
  var p = mat.map.image.pintado;
  function en(x, y) { for (var i = p.length - 1; i >= 0; i--) if (x >= p[i].x && x < p[i].x + p[i].w && y >= p[i].y && y < p[i].y + p[i].h) return p[i].c; return null; }
  /* las casillas de color liso: piel, pelo, manga, brazo, antebrazo, mano, pantalón, medias */
  return { tela: en(200, 12), rayas: en(200, 12) !== en(200, 24), piel: en(16, 144), pelo: en(48, 144), antebrazo: en(144, 144), mano: en(176, 144), medias: en(240, 144), cara: en(132, 164), pelos: pelos };
}
var vos = pintaDe({ numero: 10, cara: "melena", piel: "#8d5a3a", pelo: "#4a2e15", camiseta: "#2e7d32" });
assert(vos.piel === "#8d5a3a" && vos.cara === "#8d5a3a" && vos.antebrazo === "#8d5a3a" && vos.mano === "#8d5a3a", "la piel pedida llega a la cara, los brazos y las manos");
assert(vos.pelo === "#4a2e15", "el pelo pedido llega al modelo");
assert(vos.tela === "#2e7d32" && vos.medias === "#2e7d32" && !vos.rayas, "la camiseta elegida llega a la tela y a las medias, lisa");
assert(vos.pelos.length === 1 && vos.pelos[0] === "pelo_melena", "queda un solo pelo: el de su cara");
var compa = pintaDe({ numero: 5, cara: "rulos", piel: "#cc9168", pelo: "#332925" });
assert(compa.tela === "#6ec3ec" && !compa.rayas, "sin camiseta elegida va la celeste lisa del equipo");
var rival = pintaDe({ rival: true, numero: 7, cara: "clasico", piel: "#fbe1ca", pelo: "#183448", camiseta: "#2e7d32" });
assert(rival.tela === "#e8642c" && rival.rayas, "el rival va de naranja y a rayas aunque se le pida otra camiseta");
var arq = pintaDe({ arquero: true, numero: 1, cara: "clasico", piel: "#fbe1ca", pelo: "#183448" });
assert(arq.antebrazo === arq.tela && arq.mano !== "#fbe1ca", "quien ataja lleva mangas largas y guantes");
var arqR = pintaDe({ arquero: true, rival: true, numero: 1, cara: "clasico", piel: "#fbe1ca", pelo: "#183448" });
assert(arqR.rayas && arqR.mano !== arq.mano, "quien ataja en el rival también va a rayas, con otros guantes");
var todos = FUENTE.match(/(jugadora|arquera)/g) || [];
assert(/o\.arquero \? \(o\.mujer \? "arquera" : "arquero"\) : \(o\.mujer \? "jugadora" : "jugador"\)/.test(FUENTE) && todos.length >= 2, "el cuerpo sale del género y del puesto");

/* [4] la cancha pasa los tintes del retrato */
var CANCHA = leer("phaser/scenes/cancha3d.js");
assert(/\(b && b\.mapa\) \|\| \[\]\)\.forEach\(function \(q\) \{ tinte\[q\.zona\] =/.test(CANCHA), "la cancha lee los tintes del mapa del retrato (_pedidoDeBusto)");
assert(/piel: tinte\.piel \|\| tonos\.piel/.test(CANCHA) && /pelo: tinte\.pelo \|\| tonos\.pelo/.test(CANCHA), "piel y pelo: primero el tinte, después el tono de la cara");
assert(/camiseta: o\.rival \? null : tinte\.camiseta/.test(CANCHA), "la camiseta elegida va solo a los propios");
assert(/mujer = !!\(this\.esFemenino && this\.esFemenino\(\)\)/.test(CANCHA), "con género jugadora todos los cuerpos son de mujer");
assert(/var conModelos = entera && !!M\.modelados && !c\.mundo\.baja;/.test(CANCHA), "los modelos van solo a pantalla entera, cargados y con el aparato dando");

console.log((mal ? "✗" : "✓") + " modelos3d: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
