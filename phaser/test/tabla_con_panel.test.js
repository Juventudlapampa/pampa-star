/* PAMPA STAR · LA TABLA DE POSICIONES CON SU PANEL (revisión del 4/dic)
   En la 3D, detrás de la tabla está el estadio en 3D: las rayas de cal y la
   tribuna cruzaban los números y los nombres de los clubes. Ahora la tabla va
   sobre un panel oscuro (#0a1f13, el verde de las cajitas de ayuda).
     [1] el panel está, y se dibuja antes (debajo) que el encabezado
     [2] cubre el encabezado, las diez filas y los escudos, de la izquierda
         del escudo hasta PTS, en la compu y en el teléfono (donde la letra
         crece y las filas se abren)
     [3] no baja hasta el renglón de la próxima fecha
   node phaser/test/tabla_con_panel.test.js */
"use strict";
var M = require("./_escena_de_mentira.js");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

[[960, "la compu"], [693, "el teléfono"]].forEach(function (L) {
  var A = M.armar({ tactil: false, lienzo: L[0] });
  A.window.PampaPuesto = require("../logic/puesto.js");
  var c = A.carreraNueva();
  c.puesto = "ATA"; c.numero = 9; c.capitulos = { primera_b: { eleccion: 0, temporadaN: 1 } };   // a la tabla, sin TU PUESTO ni el capítulo
  A.localStorage.setItem("pampa_master_v1", JSON.stringify(c));
  var s = A.nueva(); s.create();
  var lista = s.children.list, donde = L[1];
  var panel = lista.find(function (o) { return o.type === "Rectangle" && o.fillColor === 0x0a1f13 && o.width === 584; });
  var cab = lista.find(function (o) { return o.type === "Text" && o.text === "EQUIPO"; });
  assert(panel && cab, "[1] " + donde + ": están el panel y el encabezado");
  if (!panel || !cab) return;
  assert(lista.indexOf(panel) < lista.indexOf(cab), "[1] " + donde + ": el panel va debajo del encabezado");
  var pts = lista.find(function (o) { return o.type === "Text" && o.text === "PTS"; });
  var filas = lista.filter(function (o) { return o.type === "Text" && o.x === cab.x && o !== cab; });
  assert(filas.length === c.temporada.tabla.length, "[2] " + donde + ": " + filas.length + " filas de clubes");
  var izq = panel.x, der = panel.x + panel.width, arr = panel.y, aba = panel.y + panel.height;
  assert(izq <= 70 - 28 && der >= pts.x + 8, "[2] " + donde + ": de " + izq + " a " + der + " entra del escudo a PTS (" + pts.x + ")");
  var ultima = filas.reduce(function (a, o) { return o.y > a.y ? o : a; });
  assert(arr <= cab.y && aba >= ultima.y + ultima.height, "[2] " + donde + ": de " + arr + " a " + aba.toFixed(0) + " cubre el encabezado (" + cab.y + ") y la última fila (termina en " + (ultima.y + ultima.height).toFixed(0) + ")");
  var fecha = lista.find(function (o) { return o.type === "Text" && /^FECHA \d+ de \d+/.test(o.text); });
  assert(fecha, "[3] " + donde + ": está el renglón de la próxima fecha");
  if (fecha) assert(aba <= fecha.y - fecha.height / 2, "[3] " + donde + ": el panel termina en " + aba.toFixed(0) + ", antes de la próxima fecha (" + fecha.y + ")");
});

if (mal === 0) console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
else { console.error("\n✗ " + mal + " fallaron, " + ok + " ok."); process.exit(1); }
