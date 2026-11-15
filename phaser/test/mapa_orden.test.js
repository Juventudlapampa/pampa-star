/* PAMPA STAR · EL MAPA RESPETA DÓNDE QUEDA CADA LOCALIDAD (15/nov)
   Auditoría del 14/nov: Realicó e Intendente Alvear mal ubicadas. El mapa es
   por zonas y la grilla de cada zona se llenaba en el orden del archivo:
   General Pico y Eduardo Castex arriba, Realicó e Intendente Alvear abajo,
   cuando son las cuatro del norte y Realicó y Alvear las de más arriba. Y el
   contorno esquemático tenía recortada la esquina de abajo a la derecha: el
   recorte del río Colorado es el de abajo a la izquierda.
     [1] cada localidad trae su latitud y longitud reales (latlon) y el mapa
         sigue siendo por zonas (ninguna trae x/y)
     [2] adentro de cada zona: más al norte = más arriba, más al oeste = más
         a la izquierda, entre las que comparten zona
     [2] con tres o menos en la zona, en diagonal (15/nov, nombres pisados)
     [3] el contorno recorta abajo a la izquierda y las diez caen adentro
   node phaser/test/mapa_orden.test.js */
"use strict";
var path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var M = require(path.join(RAIZ, "phaser/logic/mapa.js"));
var R = require(path.join(RAIZ, "data/roster_pampeano.json"));
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var C = R.clubes_por_pueblo, nombres = Object.keys(C);
/* [1] */
nombres.forEach(function (n) {
  var ll = C[n].latlon;
  assert(Array.isArray(ll) && ll[0] < -34.9 && ll[0] > -39.4 && ll[1] < -63.3 && ll[1] > -68.3, "[1] " + n + " con latlon adentro de La Pampa");
  assert(C[n].x == null && C[n].y == null, "[1] " + n + " sin x/y: el mapa no se presenta como exacto");
});
var u = M.ubicar(nombres.map(function (p) { return Object.assign({ nombre: p }, C[p]); }));
assert(M.cuantosExactos(u) === 0, "[1] el mapa sigue siendo por zonas");

/* [2] */
var de = {}; u.forEach(function (p) { de[p.nombre] = p; });
assert(de["Realicó"].y < de["General Pico"].y && de["Intendente Alvear"].y < de["Eduardo Castex"].y, "[2] SÍNTOMA: Realicó e Intendente Alvear abajo de General Pico y Eduardo Castex");
assert(de["Realicó"].x < de["Intendente Alvear"].x && de["Eduardo Castex"].x < de["General Pico"].x, "[2] en cada fila, el oeste a la izquierda");
nombres.forEach(function (a) {
  nombres.forEach(function (b) {
    if (a === b || C[a].zona !== C[b].zona) return;
    var A = de[a], B = de[b];
    if (A.y < B.y) assert(C[a].latlon[0] >= C[b].latlon[0], "[2] " + a + " está arriba de " + b + " y es más del sur");
  });
});

/* [2] 15/nov: con tres o menos en la zona, cada una en su fila (en diagonal):
   Winifreda y Santa Rosa compartían altura y los nombres se pisaban */
var centro = u.filter(function (p) { return p.zona === "centro"; });
assert(centro.length === 3 && new Set(centro.map(function (p) { return p.y.toFixed(3); })).size === 3 && new Set(centro.map(function (p) { return p.x.toFixed(3); })).size === 3,
  "[2] SÍNTOMA: en el centro dos localidades a la misma altura");

/* [3] */
var K = M.CONTORNO;
function dentro(x, y) { var d = false; for (var i = 0, j = K.length - 1; i < K.length; j = i++) { if ((K[i][1] > y) !== (K[j][1] > y) && x < (K[j][0] - K[i][0]) * (y - K[i][1]) / (K[j][1] - K[i][1]) + K[i][0]) d = !d; } return d; }
assert(dentro(0.93, 0.93) && !dentro(0.1, 0.93), "[3] SÍNTOMA: el contorno recortaba la esquina de abajo a la derecha");
assert(u.every(function (p) { return dentro(p.x, p.y); }), "[3] las diez caen adentro del contorno");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
