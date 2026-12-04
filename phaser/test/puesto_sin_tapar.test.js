/* PAMPA STAR · TU PUESTO SIN TEXTO TAPADO (revisión del 4/dic)
   Jugando una carrera nueva: la explicación de la barrita ocupa tres renglones
   y el botón de DEFENSOR, fijo en y=200, le tapaba el último ("...y 2 por no
   recibir goles de defensor"). Ahora los botones arrancan debajo de lo que
   mide el texto, y la explicación debajo de la bajada.
     [1] en la compu y en el teléfono (la letra crece con la legibilidad del
         teléfono), el primer botón y su marco de foco quedan debajo de la
         explicación
     [2] la explicación queda debajo de la bajada, también con la bajada larga
         de la carrera que sigue
     [3] el último botón no se mete en la franja de abajo
   node phaser/test/puesto_sin_tapar.test.js */
"use strict";
var M = require("./_escena_de_mentira.js");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function abrir(lienzo, conResultados) {
  var A = M.armar({ tactil: false, lienzo: lienzo });
  A.window.PampaPuesto = require("../logic/puesto.js");
  var c = A.carreraNueva();
  if (conResultados) { delete c.puesto; delete c.numero; require("../logic/temporada.js").jugarFecha(c.temporada, 1, 0); }
  A.localStorage.setItem("pampa_master_v1", JSON.stringify(c));
  var s = A.nueva(); s.create();
  s.vistaPuesto();
  return s;
}
function texto(s, re) { return s.children.list.find(function (o) { return o.type === "Text" && re.test(o.text); }); }

[[960, "la compu"], [693, "el teléfono"]].forEach(function (L) {
  [false, true].forEach(function (conRes) {
    var s = abrir(L[0], conRes), donde = L[1] + (conRes ? ", carrera que sigue" : "");
    var bajada = texto(s, /^(Tu carrera sigue|Elegí dónde jugás)/), expl = texto(s, /^La barrita de tu puesto/);
    assert(bajada && expl, "[0] " + donde + ": están la bajada y la explicación");
    if (!bajada || !expl) return;
    var botones = s.children.list.filter(function (o) { return o.type === "Rectangle" && o.width === 520; }).sort(function (a, b) { return a.y - b.y; });
    assert(botones.length === 3, "[0] " + donde + ": tres botones de puesto (" + botones.length + ")");
    if (botones.length !== 3) return;
    var finExpl = expl.y + expl.height, techo = botones[0].y - botones[0].height / 2 - 8;
    assert(techo >= finExpl, "[1] " + donde + ": el primer botón con su marco arranca en " + techo.toFixed(0) + ", la explicación termina en " + finExpl.toFixed(0));
    assert(expl.y >= bajada.y + bajada.height, "[2] " + donde + ": la explicación (" + expl.y + ") va debajo de la bajada (termina en " + (bajada.y + bajada.height).toFixed(0) + ")");
    var piso = botones[2].y + botones[2].height / 2;
    assert(piso <= 540 - 70, "[3] " + donde + ": el último botón termina en " + piso.toFixed(0) + ", arriba de VOLVER A LA TABLA");
  });
});

if (mal === 0) console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
else { console.error("\n✗ " + mal + " fallaron, " + ok + " ok."); process.exit(1); }
