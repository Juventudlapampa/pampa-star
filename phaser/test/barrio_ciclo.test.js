/* PAMPA STAR 3D · LA CORRIDA DEL BARRIO CON TU PINTA (4/dic)
   Rodri, en el barrio con la jugadora: "no tiene sprites para correr". Los
   cuadros del ciclo solo corrían con la pinta sin tocar (una regex sobre la
   clave de la pose) y casi nadie la tiene: el que abrió el editor una vez ya
   sale teñido. Ahora se tiñen con sus máscaras de zonas.
     [1] balance.barrio_paso.ciclo_escala existe y está entre 0 y 1
     [2] vistaBarrio tiñe los cuadros con el mismo pedido que la pose de
         correr, achica la máscara sin suavizar y figurasDelBarrio usa esos
         cuadros (no la regex de la pinta sin tocar)
   Que los cuadros miran a la izquierda (por eso a la derecha van espejados)
   lo mide ciclo_zonas.test.js, que viene de la 2D.
   node phaser/test/barrio_ciclo.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "phaser/data/balance.json"), "utf8"));
var e = BAL.barrio_paso && BAL.barrio_paso.ciclo_escala;
assert(e > 0 && e <= 1, "[1] barrio_paso.ciclo_escala entre 0 y 1 (" + e + ")");

var S = fs.readFileSync(path.join(RAIZ, "phaser/scenes/barrio3d.js"), "utf8").replace(/\r\n/g, "\n");
assert(/AA\.pedidoDeTinte\(this, "corriendo", this\.lookGuardado\(\)\)/.test(S), "[2] los cuadros se tiñen con el pedido de la pose de correr");
assert(/cm\.imageSmoothingEnabled = false; cm\.drawImage\(Z\.img, 0, 0, w, h\)/.test(S), "[2] la máscara se achica sin suavizar");
assert(/b\.pasosVer = pasosConTuPinta\(\)/.test(S), "[2] armar deja los cuadros teñidos en b.pasosVer");
assert(/b\.pasosVer\[Math\.floor\(m\.t \* 1000 \/ b\.pasoMs\) % b\.pasosVer\.length\]/.test(S), "[2] figurasDelBarrio corre con b.pasosVer");
assert(S.indexOf("sinTinte") < 0, "[2] ya no hay regex de la pinta sin tocar");
assert(/espejo = g === "der"; enPaso = true/.test(S), "[2] a la derecha los cuadros van espejados");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
