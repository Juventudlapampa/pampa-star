/* PAMPA STAR · LA CARGA DEL PARTIDO CON LA CALLE DEL MENÚ
   Segunda auditoría jugando (4/nov, brecha 3): de la previa al partido se
   caía a negro con "CARGANDO EL PARTIDO" en una barra. Ahora la barra va
   sobre fondo_pueblo (i_pueblo, la calle de álamos que ya cargaron el título
   y la intro) con un velo y una línea del Profe. No baja nada nuevo: si la
   textura no está en memoria, queda la barra sola.
   node phaser/test/carga_con_postal.test.js */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8"); }
var ok = 0, mal = 0;
function assert(c, m) { if (c) { ok++; console.log("  ✓ " + m); } else { mal++; console.log("  ✗ " + m); } }

var W = { PF: { texto: "Pixelify Sans", display: "Pixelify Sans" }, PampaPiel: require(path.join(RAIZ, "phaser/logic/piel.js")) };
var ctx = { window: W, Phaser: { Scenes: { LOADING: 3 } }, console: console, Math: Math, JSON: JSON, String: String };
vm.createContext(ctx);
vm.runInContext(leer("phaser/scenes/piel_ui.js"), ctx, { filename: "piel_ui.js" });
var PIEL = W.PampaPielUI;

function objeto(tipo, extra) {
  var o = { type: tipo, active: true, width: 1024, height: 576 };
  ["setOrigin", "setDepth", "setScale", "clear", "lineStyle", "strokeRect", "fillStyle", "fillRect"].forEach(function (k) { o[k] = function (v) { if (k === "setScale") o.escala = v; return o; }; });
  o.setText = function (t) { o.texto = t; return o; };
  o.destroy = function () { o.active = false; o.destruido = true; };
  return Object.assign(o, extra || {});
}
function escena(hayPueblo) {
  var oy = {}, pedidos = [];
  var load = {
    list: { size: 2 }, image: function (k) { pedidos.push(k); },
    on: function (n, f) { (oy[n] = oy[n] || []).push(f); }, once: function (n, f) { (oy[n] = oy[n] || []).push(f); },
    off: function (n, f) { oy[n] = (oy[n] || []).filter(function (g) { return g !== f; }); },
    emit: function (n, v) { (oy[n] || []).slice().forEach(function (f) { f(v); }); }
  };
  var dib = [];
  var s = {
    load: load, sys: { settings: { status: 3 } }, events: { once: function () { }, off: function () { } },
    game: { registry: { get: function (k) { return k === "balance" ? JSON.parse(leer("phaser/data/balance.json")) : null; } } },
    textures: { exists: function (k) { return hayPueblo && k === "i_pueblo"; } },
    add: {
      text: function (x, y, t, st) { var o = objeto("Text", { estilo: st }); o.setText(t); dib.push(o); return o; },
      graphics: function () { var o = objeto("Graphics"); dib.push(o); return o; },
      image: function (x, y, k) { var o = objeto("Image", { clave: k }); dib.push(o); return o; }
    }
  };
  s.barraDeCarga = PIEL.barraDeCarga;
  return { s: s, dib: dib, pedidos: pedidos };
}

var LINEA = "El Profe golpea las manos.";
var A = escena(true);
A.s.barraDeCarga("el partido", LINEA);
A.s.load.emit("start");
var img = A.dib.filter(function (o) { return o.type === "Image"; })[0];
assert(!!img && img.clave === "i_pueblo", "SÍNTOMA: la carga del partido es una barra sobre negro (sin la calle del menú)");
assert(!!img && img.escala * img.width >= 960 && img.escala * img.height >= 540, "la imagen cubre el lienzo de 960x540");
var dice = A.dib.filter(function (o) { return o.type === "Text" && o.texto === LINEA; })[0];
assert(!!dice, "la línea del Profe se ve abajo de la barra");
assert(!!dice && parseInt(dice.estilo.fontSize, 10) >= 13, "a 13 px o más (" + (dice && dice.estilo.fontSize) + ")");
assert(A.dib.some(function (o) { return o.type === "Text" && /CARGANDO EL PARTIDO… 0%/.test(o.texto); }), "el porcentaje sigue escrito");
assert(A.pedidos.length === 0, "no pide ningún archivo (" + A.pedidos.join(",") + ")");
A.s.load.emit("complete");
assert(A.dib.every(function (o) { return o.destruido; }), "al terminar se van la imagen, el velo, la línea y la barra");

var B = escena(false);
B.s.barraDeCarga("el partido", LINEA);
B.s.load.emit("start");
assert(!B.dib.some(function (o) { return o.type === "Image"; }) && B.pedidos.length === 0, "sin la calle en memoria no la baja: queda la barra sola");

assert(/barraDeCarga\("el partido", "[^"\\]*(\\.[^"\\]*)*"\)/.test(leer("phaser/scenes/match.js")), "el preload del partido pasa su línea");

console.log("\ncarga_con_postal: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
