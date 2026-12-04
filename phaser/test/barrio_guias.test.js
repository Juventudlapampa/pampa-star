/* PAMPA STAR 3D · LAS GUÍAS DEL BORDE DEL BARRIO SE TOCAN (revisión del 4/dic)
   Cuando un lugar del barrio no entra en pantalla, su nombre va en el borde
   ("A LA CANCHA ▶", "◀ DESCANSAR"). Tienen caja oscura y flecha, parecen
   botones, y tocarlas no hacía nada: el toque caía al piso de atrás. En el
   teléfono había que adivinar dónde tocar para llegar al colectivo.
     [1] cada guía es tocable y su toque no sigue al piso
     [2] el toque camina hasta el lugar de esa guía (irA con su x y su z), salvo
         con el barrio congelado
     [3] va marcada para que pisoTactil no la agrande: el área nueva quedaba
         corrida cuando cambia el texto (la ✓ de lo elegido) y se pisaba con
         la guía de al lado
     [4] las guías de los costados se reparten con aire para su caja más alta
   node phaser/test/barrio_guias.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var B = fs.readFileSync(path.join(RAIZ, "phaser/scenes/barrio3d.js"), "utf8").replace(/\r\n/g, "\n");
var i = B.indexOf("b.guias = ZONAS.map("), arma = B.slice(i, B.indexOf("b.hud = {", i));
assert(i > 0, "control: se arman las guías");
assert(arma.indexOf(".setInteractive({ useHandCursor: true })") >= 0, "[1] la guía es tocable");
assert(/q\.t\.on\("pointerdown", \(p, x, y, e\) => \{ e && e\.stopPropagation && e\.stopPropagation\(\);/.test(arma), "[1] el toque de la guía no sigue al piso de atrás");
assert(arma.indexOf("if (!b.congelado) b.mundo.irA(q.z.x, q.z.z);") >= 0, "[2] el toque camina hasta el lugar de la guía");
assert(arma.indexOf("t._pisoTactil = true;") >= 0, "[3] pisoTactil no le cambia el área");
assert(arma.indexOf("pisoTactil(") < 0, "[3] no se llama a pisoTactil sobre la guía");

var j = B.indexOf("  guiasDelBarrio(b) {"), cuerpo = B.slice(j, B.indexOf("\n    },\n", j));
var pasos = (cuerpo.match(/repartir\(lados\.(izq|der), "y", \d+, H - 130, (\d+)\)/g) || []).map(function (s) { return +s.match(/(\d+)\)$/)[1]; });
var pad = +(arma.match(/padding: \{ x: \d+, y: (\d+) \}/) || [0, 0])[1];
assert(pasos.length === 2, "control: los dos costados se reparten (" + pasos.length + ")");
pasos.forEach(function (p) { assert(p >= 2 * pad + 18, "[4] el paso de " + p + " deja aire a una caja de 13 px con relleno " + pad); });

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
