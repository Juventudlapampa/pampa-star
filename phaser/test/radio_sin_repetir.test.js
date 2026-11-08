/* ============================================================================
   PAMPA STAR · LA RADIO DE NITO NO SE REPITE (sexta auditoría del 7/nov,
   brecha 7)

   Visto jugando: «Ese gol lo vamos a contar en Toay durante años» en las
   fechas 1 y 3 de la misma temporada. La radio de LA VUELTA
   (PampaCapitulos.lineaDeRadio, data/final.json historia.vuelta.radio) elige
   entre las frases que Nito no dijo en la temporada, y lo anota en el save.
     [1] una temporada entera con un gol por fecha: ninguna frase se repite
         hasta que se agotan, y al agotarse no repite la última
     [2] volver a pintar la misma vuelta da la misma frase (y no gasta otra)
     [3] la temporada nueva arranca de cero
     [4] el save lo guarda: sanear conserva lo que tiene forma y borra lo que no,
         y la vista de LA VUELTA guarda después de elegir

   Corré:  node phaser/test/radio_sin_repetir.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var C = require("../logic/capitulos.js"), SM = require("../logic/save_master.js");
var FIN = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "data", "final.json"), "utf8"));
var CAP = FIN.historia, R = CAP.vuelta.radio;
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function save(temporadaN) { return { club: "Atlético Toay", pueblo: "Toay", division: "regional", temporadaN: temporadaN, temporada: { fecha: 1 } }; }
var gol = { golesMio: 1, golesRival: 0, golesVos: 1 };

/* [1] */
["gol", "goles", "del_equipo", "sin_gol"].forEach(function (caso) {
  assert(R[caso].length >= 4, "[1] " + caso + " tiene al menos cuatro frases (" + R[caso].length + ")");
});
var s = save(1), dichas = [];
for (var f = 1; f <= 18; f++) { s.temporada.fecha = f; dichas.push(C.lineaDeRadio(s, CAP, gol)); }
var n = R.gol.length, primeras = dichas.slice(0, n);
assert(new Set(primeras).size === n, "[1] SÍNTOMA DE «ESE GOL LO VAMOS A CONTAR» DOS VECES: las primeras " + n + " fechas con gol dicen " + n + " frases distintas (" + new Set(primeras).size + ")");
var seguidas = dichas.filter(function (x, i) { return i > 0 && x === dichas[i - 1]; }).length;
assert(seguidas === 0, "[1] al agotarse y volver a empezar, nunca la misma dos fechas seguidas (" + seguidas + ")");
console.log("[1] fechas 1 a " + n + ": " + primeras.map(function (x) { return x.slice(0, 38); }).join(" | "));

/* [2] */
s = save(2); s.temporada.fecha = 3;
var a = C.lineaDeRadio(s, CAP, gol), b = C.lineaDeRadio(s, CAP, gol);
s.temporada.fecha = 4;
var c = C.lineaDeRadio(s, CAP, gol);
assert(a === b, "[2] la misma vuelta pintada dos veces dice lo mismo");
assert(c !== a, "[2] y no gasta otra: la fecha siguiente dice otra (" + c + ")");

/* [3] */
var s3 = save(3); s3.temporada.fecha = 1;
var t1 = C.lineaDeRadio(s3, CAP, gol);
s3.temporadaN = 4;
C.lineaDeRadio(s3, CAP, gol);
assert(!!s3.radio && s3.radio.temporadaN === 4 && s3.radio.usados.gol.length === 1, "[3] la temporada nueva arranca de cero (" + JSON.stringify(s3.radio) + ")");
assert(typeof t1 === "string" && t1.indexOf("{") < 0, "[3] sin marcadores sueltos");

/* [4] */
var T = require("../logic/temporada.js"), Ma = require("../logic/master.js");
var DIV = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "data", "divisiones.json"), "utf8"));
var ids = Ma.DIVISIONES.map(function (x) { return x.id; }), rivalesDe = function (d) { return DIV.divisiones[d].rivales; };
var base = { v: SM.VERSION, club: "Atlético Toay", pueblo: "Toay", division: "regional", temporadaN: 2, titulos: [],
  temporada: T.crear({ division: "regional", miClub: "Atlético Toay", rivales: rivalesDe("regional"), semilla: 7 }) };
var r1 = SM.sanear(JSON.stringify(Object.assign({}, base, { radio: s.radio })), ids, { rivalesDe: rivalesDe });
assert(r1.save && JSON.stringify(r1.save.radio) === JSON.stringify(s.radio), "[4] sanear conserva lo que Nito ya dijo (" + JSON.stringify(r1.save && r1.save.radio) + ")");
var r2 = SM.sanear(JSON.stringify(Object.assign({}, base, { radio: { temporadaN: 2, usados: { gol: ["x"] } } })), ids, { rivalesDe: rivalesDe });
assert(r2.save && r2.save.radio === undefined, "[4] y borra lo que no tiene forma");
var CUI = fs.readFileSync(path.join(__dirname, "..", "scenes", "capitulo_ui.js"), "utf8");
assert(/lineaDeRadio\(this\.save[^\n]*\n\s*this\.guardar\(\);/.test(CUI), "[4] la vista de LA VUELTA guarda después de elegir la frase");

console.log(mal ? "✗ " + mal + " FALLARON (" + ok + " ok)" : "✓ la radio sin repetir: " + ok + " ok");
process.exit(mal ? 1 : 0);
