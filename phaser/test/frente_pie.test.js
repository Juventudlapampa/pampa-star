/* PAMPA STAR · ZURDO O DIESTRO AL PATEAR DE FRENTE (15/nov)
   Rodri: "tienen que al momento de patear saber si es zurdo o diestro, que lo
   del efecto para pegarle mejore o no, o se posicione distinto, porque con
   los efectos se para distinto, patea distinto". logic/frente.js conPie.
     [1] CON EFECTO: la comba natural del pie (diestro a la derecha, zurdo a
         la izquierda) se escapa menos; para el otro lado, de tres dedos,
         curva menos y se escapa más
     [2] COLOCADO, de cara interna: cruzado sale mejor que abierto
     [3] sin pie, la pegada queda como estaba (la CPU vieja, los tests viejos)
     [4] corrido: mil tiros con efecto al palo derecho, el diestro termina
         más cerca de donde apuntó que el zurdo
     [5] la escena: el zurdo se espeja, la pelota va del lado del pie, la
         pegada se dice y con efecto se perfila
   node phaser/test/frente_pie.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var Fr = require("../logic/frente.js");
var BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data/balance.json"), "utf8"));
var C = BAL.frente;
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var E = C.tipos.efecto, der = { u: 0.8, h: 0.4 }, izq = { u: -0.8, h: 0.4 };
var dD = Fr.conPie(E, der, "der", C), dI = Fr.conPie(E, der, "izq", C);
assert(dD.pegada === "interna" && dI.pegada === "tres_dedos", "[1] al palo derecho: el diestro de cara interna, el zurdo de tres dedos");
assert(dD.error < E.error && dI.error > E.error && dI.curva < E.curva, "[1] la natural se escapa menos; la de tres dedos curva menos y se escapa más");
assert(Fr.conPie(E, izq, "izq", C).pegada === "interna" && Fr.conPie(E, izq, "der", C).pegada === "tres_dedos", "[1] al palo izquierdo, al revés");
assert(Fr.conPie(E, { u: 0.8, h: 0.4, lado: -1 }, "izq", C).pegada === "interna", "[1] con el dedo manda la curva que hiciste, no el lado de la mira");

var K = C.tipos.colocado;
assert(Fr.conPie(K, izq, "der", C).pegada === "cruzado" && Fr.conPie(K, der, "der", C).pegada === "abierto", "[2] el diestro coloca cruzado a la izquierda");
assert(Fr.conPie(K, izq, "der", C).error < Fr.conPie(K, der, "der", C).error, "[2] cruzado se escapa menos que abierto");

assert(Fr.conPie(E, der, null, C) === E && Fr.conPie(C.tipos.fuerte, der, "der", C).error === C.tipos.fuerte.error, "[3] sin pie, o FUERTE, igual que antes");

var F = Fr.foto({ tirador: { x: 820, y: 260 }, arco: { x: 1000, y: 300 }, am: 46, defensores: [], arquero: { x: 996, y: 300, nivel: 50 } });
function errorMedio(pie) {
  var r = Fr.rng(11), suma = 0;
  for (var i = 0; i < 1000; i++) suma += Math.abs(Fr.resolver(F, { mira: der, tipo: "efecto", calidad: 0.7 }, { tiro: 60, aguanteFrac: 1, pie: pie }, C, r).fin.u - der.u);
  return suma / 1000;
}
var eD = errorMedio("der"), eI = errorMedio("izq");
assert(eD < eI * 0.75, "[4] al palo derecho con efecto el diestro la clava más cerca (" + eD.toFixed(3) + " contra " + eI.toFixed(3) + ")");
assert(Fr.resolver(F, { mira: der, tipo: "efecto", calidad: 0.7 }, { tiro: 60, pie: "izq" }, C, Fr.rng(3)).pegada === "tres_dedos", "[4] el resultado dice cómo le pegó");

var S = fs.readFileSync(path.join(__dirname, "..", "scenes/frente_ui.js"), "utf8").replace(/\r\n/g, "\n");
assert(/figuraDePlano\("de_espaldas_sin_pelota", cfg\.j, cfg\.esRival, xT, H \+ 28, 340, fr\.pie === "izq"\)/.test(S), "[5] el zurdo, espejado");
assert(/fr\.bola\.x = xT \+ \(fr\.pie === "izq" \? -1 : 1\)/.test(S) && S.indexOf("fr.bola = this.add.image") < S.indexOf('fr.tirador = this.figuraDePlano("de_espaldas_sin_pelota"'), "[5] la pelota del lado de su pie y detrás de la figura");
assert(/pie: fr\.pie \}, C, Math\.random\)/.test(S), "[5] el golpe sabe el pie");
assert(/setAngle\(T\.curva \? \(fr\.pie === "izq" \? 1 : -1\) \* C\.pie\.perfil_grados : 0\)/.test(S), "[5] con efecto se perfila");
assert(/T\.dice_pie\[Tp\.pegada\]/.test(S), "[5] la pegada se dice");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
