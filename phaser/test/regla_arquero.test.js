/* PAMPA STAR · CUÁNDO DECIDÍS CON TU ARQUERO
   Tercera auditoría del 4/nov (brecha 8): "un te rematan se resolvió solo y
   otro me dio el arquero; que una vez decida yo y otra no, sin regla
   visible, confunde". La regla (logic/definicion.js, porQueNoDecidis): todo
   remate que llega a tu arco lo decidís; se resuelve solo cuando no llega
   (bloqueo, toque de un defensor, barrera, súper defensa), y en pantalla
   queda una línea que lo dice. La regla es la que ya regía: no cambia
   ningún gol en contra.
   node phaser/test/regla_arquero.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..");
var D = require(path.join(RAIZ, "logic", "definicion.js"));
var BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "balance.json"), "utf8"));
var V9 = fs.readFileSync(path.join(RAIZ, "scenes", "escenas_v9.js"), "utf8").replace(/\r\n/g, "\n");
var ok = 0, mal = 0;
function assert(c, m) { if (c) { ok++; console.log("  ✓ " + m); } else { mal++; console.log("  ✗ " + m); } }

assert(typeof D.porQueNoDecidis === "function", "definicion.js expone porQueNoDecidis");
if (typeof D.porQueNoDecidis === "function") {
  /* [1] sobre remates rivales de verdad, desde todo el área */
  var semilla = 7, rng = function () { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  var decide = 0, solo = 0, roto = 0, lineas = {};
  for (var n = 0; n < 600; n++) {
    var defs = [];
    for (var k = 0; k < 4; k++) defs.push({ x: 20 + rng() * 200, y: 130 + rng() * 280, nombre: "D" + k, aguante: 400 + rng() * 600 });
    var l = D.remateRivalAuto({
      tirador: { x: 40 + rng() * 160, y: 150 + rng() * 240 }, arco: { x: 0, y: 270 },
      defensores: defs, arquero: { nivel: 50 + rng() * 40, aguante: 800 }, aguanteMax: 1000,
      cfg: BAL.definicion || {}, salidas: (BAL.definicion || {}).bloqueo_salidas, tiro: 50 + rng() * 40, rng: rng
    });
    var llega = !(l.bloqueado || l.salida === "queda_atacante");
    var r = D.porQueNoDecidis(l);
    if (llega && r === null) decide++;
    else if (!llega && typeof r === "string" && r.length > 0) { solo++; lineas[r] = 1; }
    else roto++;
  }
  assert(roto === 0, "decidís si y solo si el remate llega al arco (" + decide + " decidís, " + solo + " solos, " + roto + " fuera de regla)");
  assert(decide > 0 && solo > 0, "en 600 remates hay de los dos casos");
  var unica = Object.keys(lineas);
  assert(unica.length === 1 && unica[0].length <= 80, "una sola línea corta para todos los que no llegan (" + unica[0] + ")");
  /* [2] los otros caminos que no llegan */
  assert(D.porQueNoDecidis({ bloqueado: true, barrera: true, motivo: "tiro_libre" }) !== null, "la barrera del tiro libre también explica");
  assert(D.porQueNoDecidis(D.conSuperDefensa({ bloqueado: false, bonusArquero: 0 }, { nombre: "VOS", esVos: true })) !== null, "la súper defensa también explica");
  assert(D.porQueNoDecidis({ bloqueado: false, bonusArquero: -4, barrera: true, motivo: "tiro_libre" }) === null, "el tiro libre al arco lo decidís");
}

/* [3] la escena usa la regla para preguntar y para explicar */
var esc = V9.slice(V9.indexOf("escenaRemateRival(tiradorIdx, superDef, dada) {"), V9.indexOf("preguntarSuperDefensa(tiradorIdx) {"));
assert(/var noDecidis = D\.porQueNoDecidis\(lectura\), frena = !!noDecidis;/.test(esc), "escenaRemateRival decide con porQueNoDecidis");
assert(/var opsArq = !frena && /.test(esc), "la pregunta del arquero sale cuando no frena");
var rev = esc.slice(esc.indexOf("var revelar = function"), esc.indexOf("var cerrarYa = function"));
assert(/self\.add\.text\(700, 110, noDecidis, \{[^}]*fontSize: "(1[3-9]|[2-9]\d)px"/.test(rev), "al revelar el bloqueo, la línea sale donde iría la pregunta, a 13 px o más");

console.log("\nregla_arquero: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
