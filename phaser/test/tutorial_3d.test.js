/* PAMPA STAR 3D · EL PRIMER CARTEL CON LA CANCHA A PANTALLA ENTERA (4/dic)
   En la 3D, con la pantalla partida, la cancha va entera y se toca el pasto
   (cancha3d.js, tocarCancha3D); el mapa queda chiquito arriba a la
   izquierda. El cartel del arranque decía "Con un clic en el MAPA de abajo" y
   el anillo señalaba el lugar vacío donde estaba el mapa en la 2D.
     [1] tutorialSiHaceFalta mira si la cancha 3D está entera y, si lo está,
         pide el cartel sin pantalla partida y no arma el anillo del mapa
     [2] ese cartel manda a la cancha, con dedo o con clic
   Sin 3D (sin WebGL o apagada) no cambia nada: lo fija textos_tactiles.test.js.
   node phaser/test/tutorial_3d.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8").replace(/\r\n/g, "\n");
var i = M.indexOf("  tutorialSiHaceFalta() {"), cuerpo = M.slice(i, M.indexOf("\n  }\n", i));
assert(cuerpo.indexOf("const enPasto = !!(this._c3d && this.cancha3DEntera && this.cancha3DEntera());") >= 0, "[1] tutorialSiHaceFalta pregunta si la cancha 3D está entera");
assert(cuerpo.indexOf('cartel("libre", this.tutorialVistos(), { tactil, split: this._split && !enPasto, flujo })') >= 0, "[1] con la cancha entera, el cartel va sin pantalla partida");
assert(cuerpo.indexOf("const mapa = (this._vista4 && !this._split) || enPasto ? null :") >= 0, "[1] con la cancha entera no se señala el mapa de abajo");

var T = require(path.join(RAIZ, "phaser/logic/tutorial.js"));
var dedo = T.cartel("libre", {}, { split: false, tactil: true, flujo: true }).texto, clic = T.cartel("libre", {}, { split: false, tactil: false, flujo: true }).texto;
assert(dedo === "Con el DEDO sobre la cancha elegís por dónde va la pelota", "[2] en el teléfono: " + dedo);
assert(clic === "Con un clic sobre la cancha o las flechas elegís por dónde va la pelota", "[2] en la compu: " + clic);

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
