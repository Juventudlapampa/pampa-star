/* ============================================================================
   PAMPA STAR · EL PARTIDO EN CURSO NO SE PIERDE NI SE DESHACE AL RECARGAR

   El diagnóstico (auditoría jugando del 9/nov): perdiendo 0-1 a los 41
   minutos, recargar la página empezaba el mismo partido de nuevo 0 a 0. Servía
   para deshacer cualquier derrota, y a quien le entraba una llamada en el
   teléfono le borraba lo que llevaba jugado.

   Lo que este test verifica: la foto del partido (logic/save_master.js) viaja
   como texto, vuelve igual y retoma marcador, minuto y tiempo; no retoma un
   partido de otra fecha, de otro rival, sin nada jugado ni con números que un
   partido no puede tener; y match.js la escribe mientras se juega, la lee al
   salir a la cancha y la borra en el pitazo final.

   Corré:  node phaser/test/retomar_partido.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var SM = require(path.join(__dirname, "..", "logic", "save_master.js"));
var P = require(path.join(__dirname, "..", "logic", "partido.js"));
var BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));
var MATCH = fs.readFileSync(path.join(__dirname, "..", "scenes", "match.js"), "utf8");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var MP = { temporadaN: 2, fecha: 5, rival: "Cauce Viejo" };
function nuevo() { return P.crearPartido({ bal: BAL, mios: [], rivales: [] }); }
function ida(st, mp, goles) { return JSON.parse(JSON.stringify(SM.fotoDelPartido(st, mp, goles))); }

/* ---------- [1] ida y vuelta por texto ---------- */
(function () {
  var a = nuevo();
  a.golesMio = 1; a.golesRival = 2; a.golesVos = 1; a.minuto = 61.7; a.tiempo = 2; a.ladoVisual = 2;
  var goles = [{ mio: true, esVos: true, numero: 7, nombre: "VOS", minuto: 12 }, { mio: false, esVos: false, numero: 9, nombre: "RODRIGO", minuto: 30 }, { mio: false, esVos: false, numero: 10, nombre: "TIZIANO", minuto: 58 }];
  var foto = ida(a, MP, goles);
  var b = nuevo();
  assert(SM.retomarPartido(b, MP, foto) === true, "[1] una foto de la misma fecha y el mismo rival se retoma");
  assert(b.golesMio === a.golesMio && b.golesRival === a.golesRival && b.golesVos === a.golesVos, "[1] vuelve el marcador, con los goles tuyos");
  assert(b.minuto === Math.floor(a.minuto), "[1] vuelve el minuto, entero");
  assert(b.tiempo === 2 && b.ladoVisual === 2, "[1] en el segundo tiempo vuelve con la cancha ya dada vuelta");
  assert(foto.goles.length === goles.length && foto.goles[2].nombre === goles[2].nombre, "[1] la lista de goles viaja para la pantalla FINAL");
  console.log("[1] la foto viaja como texto y retoma marcador, minuto, tiempo y goles");
})();

/* ---------- [2] primer tiempo: no da vuelta la cancha ---------- */
(function () {
  var a = nuevo(); a.golesRival = 1; a.minuto = 41;
  var b = nuevo(), antes = b.ladoVisual;
  assert(SM.retomarPartido(b, MP, ida(a, MP, [])), "[2] el 0-1 a los 41 del primer tiempo se retoma");
  assert(b.golesRival === a.golesRival && b.minuto === a.minuto && b.tiempo === 1 && b.ladoVisual === antes, "[2] sigue en el primer tiempo, del mismo lado");
  console.log("[2] el caso medido: 0-1 a los 41 vuelve 0-1 a los 41");
})();

/* ---------- [3] lo que NO se retoma ---------- */
(function () {
  var a = nuevo(); a.golesMio = 2; a.minuto = 70; a.tiempo = 2;
  var foto = ida(a, MP, []);
  var casos = [
    ["otra fecha", { temporadaN: MP.temporadaN, fecha: MP.fecha + 1, rival: MP.rival }, foto],
    ["otra temporada", { temporadaN: MP.temporadaN + 1, fecha: MP.fecha, rival: MP.rival }, foto],
    ["otro rival", { temporadaN: MP.temporadaN, fecha: MP.fecha, rival: "Tolvanera FC" }, foto],
    ["sin foto", MP, null],
    ["sin nada jugado", MP, ida(nuevo(), MP, [])]
  ];
  ["golesMio", "golesRival", "minuto"].forEach(function (k) {
    [-1, 1.5, "3", null, 1e9, NaN].forEach(function (v) {
      var f = JSON.parse(JSON.stringify(foto)); f[k] = v;
      casos.push([k + " = " + String(v), MP, f]);
    });
  });
  var masTuyos = JSON.parse(JSON.stringify(foto)); masTuyos.golesVos = foto.golesMio + 1;
  casos.push(["más goles tuyos que del equipo", MP, masTuyos]);
  var tiempoRaro = JSON.parse(JSON.stringify(foto)); tiempoRaro.tiempo = 3;
  casos.push(["un tercer tiempo", MP, tiempoRaro]);
  casos.forEach(function (c) {
    var b = nuevo(), limpio = JSON.stringify([b.golesMio, b.golesRival, b.minuto, b.tiempo, b.ladoVisual]);
    assert(SM.retomarPartido(b, c[1], c[2]) === false, "[3] no se retoma: " + c[0]);
    assert(JSON.stringify([b.golesMio, b.golesRival, b.minuto, b.tiempo, b.ladoVisual]) === limpio, "[3] y el partido queda como recién creado: " + c[0]);
  });
  console.log("[3] " + casos.length + " fotos que no corresponden se ignoran sin tocar el partido");
})();

/* ---------- [4] el cableado en match.js ---------- */
(function () {
  var cuerpo = function (nombre) {
    var i = MATCH.indexOf("\n  " + nombre + "(");
    assert(i >= 0, "[4] match.js tiene " + nombre + "()");
    var j = MATCH.indexOf("\n  }", i);
    return MATCH.slice(i, j);
  };
  assert(/this\.guardarEnCurso\(\);/.test(cuerpo("update")), "[4] update() guarda la foto mientras se juega");
  var g = cuerpo("guardarEnCurso");
  assert(/!this\._masterPartido/.test(g), "[4] solo en un partido de la carrera (el partido rápido no deja foto)");
  assert(/this\._enCursoCerrado/.test(g), "[4] después del pitazo final no se vuelve a escribir");
  assert(/CLAVE_EN_CURSO/.test(g) && /fotoDelPartido\(/.test(g), "[4] escribe la foto de save_master en su clave");
  var fin = cuerpo("anotarResultadoEnLaCarrera");
  assert(/this\._enCursoCerrado = true;/.test(fin) && /removeItem\([^)]*CLAVE_EN_CURSO\)/.test(fin), "[4] el pitazo final cierra y borra la foto");
  assert(/retomarPartido\(this\.st, this\._masterPartido, foto\)/.test(MATCH), "[4] al salir a la cancha se intenta retomar");
  var init = cuerpo("init");
  assert(/this\._fotoEnCurso = ""/.test(init) && /this\._enCursoCerrado = false/.test(init), "[4] init() arranca cada partido sin foto y sin cerrar");
  console.log("[4] match.js escribe la foto en update, la lee al entrar y la borra en el final");
})();

console.log(mal === 0 ? "\n✓ TODOS OK — " + ok + " asserts, 0 fallaron." : "\n✗ " + mal + " FALLARON (" + ok + " ok)");
process.exit(mal === 0 ? 0 : 1);
