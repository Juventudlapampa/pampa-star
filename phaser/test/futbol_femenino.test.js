/* PAMPA STAR · CON JUGADORA, EL TORNEO ES DE MUJERES (29/nov)
   Rodri, jugando como jugadora: "las mujeres juegan pero contra hombres,
   todo hombres por todos lados", "los nombres son de varones". Solo VOS
   cambiaba: compañeros y rivales seguían con nombre, retrato y dibujo de varón,
   y el relato decía "el arquero", "el 3".
     [1] cada quien del plantel tiene su nombre de jugadora, sin repetir
     [2] rosterDe: con jugadora los nombres de mujer; con jugador, el mismo
         objeto de siempre
     [3] el relato en femenino: los puestos y el número de camiseta, sin
         tocar minutos, porcentajes ni resultados
     [4] la pose de mujer es la de todas (poseKey), y la rival se tiñe desde
         esa con su propia clave
     [5] quien corre sin ser VOS usa la corrida de mujer del pelo de su
         retrato, con su número
   node phaser/test/futbol_femenino.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var G = require(path.join(RAIZ, "phaser/logic/genero.js"));
var R = JSON.parse(fs.readFileSync(path.join(RAIZ, "data/roster_pampeano.json"), "utf8"));

/* [1] */
var nombres = R.jugadores.map(function (j) { return j.nombre_jugadora; });
assert(nombres.every(function (n) { return typeof n === "string" && n.length >= 2 && n.length <= 12; }), "[1] SÍNTOMA: hay quien no tiene nombre de jugadora (o no entra en 12 letras)");
assert(new Set(nombres).size === nombres.length, "[1] ningún nombre de jugadora se repite");
assert(R.jugadores.every(function (j) { return j.nombre_jugadora !== j.nombre || /^(Agus)$/.test(j.nombre); }), "[1] el nombre de jugadora no es el del varón (salvo los que valen para las dos)");

/* [2] */
var RF = G.rosterDe(R, "jugadora");
assert(RF !== R && RF.jugadores[0].nombre === R.jugadores[0].nombre_jugadora && RF.jugadores[0].stats_auto === R.jugadores[0].stats_auto, "[2] con jugadora, el nombre de mujer y lo demás igual");
assert(R.jugadores[0].nombre === "Thiago", "[2] el roster original no se toca");
assert(G.rosterDe(R, "jugador") === R && G.rosterDe(R, null) === R, "[2] con jugador, el mismo objeto");
assert(G.esFemenino({ genero: "jugadora" }) && !G.esFemenino("jugador") && !G.esFemenino(undefined), "[2] esFemenino lee un save o la clave suelta");

/* [3] */
var F = G.feminizar;
[["El arquero la abrazó. Saca corto para el 3, MICAELA L.", "La arquera la abrazó. Saca corto para la 3, MICAELA L."],
  ["¿Qué hace tu arquero?", "¿Qué hace tu arquera?"],
  ["se la da al 9 y pica", "se la da a la 9 y pica"],
  ["el pase del 7 al 10", "el pase de la 7 a la 10"],
  ["los defensores cierran, tu compañero pica", "las defensoras cierran, tu compañera pica"],
  ["LO TAPA EL 7 · JAZ", "LO TAPA LA 7 · JAZ"],
  ["· el arquero ·", "· la arquera ·"],
  ["Ojo con Pau, el volante al que le dicen «Polvo».", "Ojo con Pau, la volante a la que le dicen «Polvo»."],
  ["Ojo con Iara, el delantero al que le dicen «Mate».", "Ojo con Iara, la delantera a la que le dicen «Mate»."]
].forEach(function (p) { assert(F(p[0]) === p[1], "[3] SÍNTOMA: \"" + p[0] + "\" queda \"" + F(p[0]) + "\""); });
["Gol de VALE 51', a los 45' del 1T", "contra TIZIANA 51%", "FECHA 2 de 10 · gana el 2 a 1", "AGUANTE al 85%", "faltan 6 para EL SÚPER TIRO", "El Profe golpea las manos", "el rival saca del medio"]
  .forEach(function (t) { assert(F(t) === t, "[3] no se toca: \"" + t + "\" (" + F(t) + ")"); });
assert(F("") === "", "[3] el vacío queda vacío");
/* 7/dic: la previa del Master arma la estrella con rosterDe y pasa sus páginas por feminizar,
   y la figura de enfrente nunca es de tu propio club */
var DLG = require(path.join(RAIZ, "phaser/logic/dialogo.js"));
var MST = fs.readFileSync(path.join(RAIZ, "phaser/scenes/master.js"), "utf8");
assert(/previaDeLaFecha\(\{\s*rival, division: this\.save\.division, roster: window\.PampaGenero\.rosterDe\(/.test(MST) && /pv\.paginas = pv\.paginas\.map\(window\.PampaGenero\.feminizar\)/.test(MST), "[3] SÍNTOMA: con jugadora, la previa nombra a la figura rival en masculino");
Object.keys(R.clubes_por_pueblo).forEach(function (p) {
  ["Cauce Viejo", "Los Chañares", "Médano Alto"].forEach(function (rival) {
    assert(DLG.estrellaDe(rival, "primera_b", R, DLG.hash, p).pueblo !== p, "[3] SÍNTOMA: la figura de " + rival + " juega en tu club (" + p + ")");
  });
});

/* [4] y [5]: las funciones de verdad, sobre una escena de mentira */
global.window = { PampaGenero: G, PampaAvatar: { RAMPAS: { camiseta: { "Naranja rival": [] } } } };
var genero = "jugadora", hay = {};
var esc = { game: { registry: { get: function (k) { return k === "genero" ? genero : k === "poses" ? { poses: { corriendo_rulos: { quien: "heroe", numero: { alto: 1 }, numero_jugadora: { alto: 2 } } } } : null; } } },
  textures: { exists: function (k) { return !!hay[k]; } } };
var D = fs.readFileSync(path.join(RAIZ, "phaser/scenes/definicion_ui.js"), "utf8").replace(/\r\n/g, "\n");
function metodo(src, nombre) {
  var i = src.indexOf("    " + nombre + "("), f = src.indexOf("\n    },", i);
  if (i < 0 || f < 0) throw new Error("no está " + nombre);
  return eval("({" + src.slice(i, f + 6) + "})")[nombre];
}
esc.poseKey = metodo(D, "poseKey"); esc.pedidoRivalNaranja = metodo(D, "pedidoRivalNaranja");
hay = { pose_corriendo_rulos: 1, pose_corriendo_rulos__jugadora: 1, pose_bloqueo: 1 };
assert(esc.poseKey("corriendo_rulos") === "pose_corriendo_rulos__jugadora", "[4] SÍNTOMA: con jugadora, la compañera sale con la pose de varón");
assert(esc.poseKey("bloqueo") === "pose_bloqueo" && esc.poseKey("nada") === null, "[4] sin variante, la de siempre; sin archivo, null");
var PR = esc.pedidoRivalNaranja("corriendo_rulos");
assert(PR.base === "pose_corriendo_rulos__jugadora" && PR.clave === "poseR_corriendo_rulos__jugadora" && PR.numero.alto === 2, "[4] la rival se tiñe desde la de mujer, con su clave y su número");
genero = "jugador";
assert(esc.poseKey("corriendo_rulos") === "pose_corriendo_rulos" && esc.pedidoRivalNaranja("corriendo_rulos").clave === "poseR_corriendo_rulos", "[4] con jugador, todo como siempre");

var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8").replace(/\r\n/g, "\n");
function metodoM(nombre) {
  var i = M.indexOf("\n  " + nombre + "("), f = M.indexOf("\n  }\n", i);
  if (i < 0 || f < 0) throw new Error("no está " + nombre);
  return eval("({" + M.slice(i + 1, f + 4) + "})")[nombre];
}
genero = "jugadora";
esc.esFemenino = function () { return G.esFemenino(genero); }; esc.corridaDeElla = metodoM("corridaDeElla");
esc._pedidoDeBusto = function () { return { base: "cara_rulos__jugadora" }; };
esc.poseRivalNaranja = function (id) { return "poseR_" + id + "__jugadora"; };
esc.conSuNumero = function (k, j, id, espejo) { return k + "_n" + j.numero + (espejo ? "e" : ""); };
var c1 = esc.corridaDeElla({ numero: 7 }, false, false), c2 = esc.corridaDeElla({ numero: 4 }, true, true);
assert(c1.k === "pose_corriendo_rulos__jugadora_n7" && c1.espejo === false, "[5] SÍNTOMA: la compañera no corre con el pelo de su retrato (" + c1.k + ")");
assert(c2.k === "poseR_corriendo_rulos__jugadora_n4e" && c2.espejo === true, "[5] la rival, teñida; sin dibujo hacia la izquierda, espejada con el número al derecho (" + c2.k + ")");
assert(/if \(this\.esFemenino\(\) && j && !j\.esVos\)/.test(M) && /if \(!p\.j\.esVos && this\.esFemenino\(\)\)/.test(M), "[5] identidadDe y el panel preguntan primero por el fútbol femenino");
assert(/PampaGenero\.rosterDe\(this\.game\.registry\.get\("roster"\), this\.game\.registry\.get\("genero"\)\)/.test(M), "[2] el partido arma los planteles con rosterDe");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
