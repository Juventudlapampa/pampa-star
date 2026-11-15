/* PAMPA STAR · EL ARQUERO ESPERA EN GUARDIA (15/nov)
   Rodri, jugando: "en los tiros el arquero está siempre en la misma postura y
   delante, de costado (de ambos), a veces está mal parado". En el frente del
   remate el arquero era arquero_ataja (de rodillas, de perfil, con el hueco de
   la pelota), la misma con la que termina la atajada, y cuando se tiraba se
   deslizaba de costado sin cambiar de dibujo.
     [1] el arte nuevo existe y está en el manifiesto: el rival de naranja y
         el tuyo de azul, parados de frente
     [2] el frente pone al arquero en guardia según su bando
     [3] cuando se tira (remate o penal a un costado) pasa a la estirada de su
         bando, mirando hacia donde va
   node phaser/test/arquero_guardia.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var MAN = require(path.join(RAIZ, "data/poses_manifest.json")).poses;
var BAL = require(path.join(RAIZ, "phaser/data/balance.json"));
var F = fs.readFileSync(path.join(RAIZ, "phaser/scenes/frente_ui.js"), "utf8").replace(/\r\n/g, "\n");

/* [1] */
["arquero_guardia", "arquero_guardia_celeste"].forEach(function (id) {
  var p = MAN[id];
  assert(p && p.quien === "arquero" && p.cargar !== false, "[1] " + id + " en el manifiesto y se carga");
  assert(p && fs.existsSync(path.join(RAIZ, "assets/poses", p.archivo)), "[1] el archivo de " + id + " existe");
});

/* [2] */
assert(/var idG = rivalDeEllos \? "arquero_guardia" : "arquero_guardia_celeste"/.test(F), "[2] SÍNTOMA: el arquero del frente de rodillas y de costado");
var cam = BAL.frente.camara;
assert(cam.arquero_guardia_alto > 0 && cam.arquero_estirada_alto > 0, "[2] los altos del arquero están en balance.frente.camara");

/* [3] */
assert(/frenteEstirada\(f, haciaIzq\) \{[\s\S]{0,120}f\.rival \? "r_arquero_estirada" : "arquero_estirada_celeste"/.test(F), "[3] la estirada es la de su bando");
assert(/setFlipX\(!!haciaIzq\)/.test(F), "[3] mira hacia donde se tira");
assert(/this\.frenteEstirada\(f, dir === "izquierda"\)/.test(F), "[3] en el penal se tira con la estirada");
assert(/self\.frenteEstirada\(f, xa < f\.img\.x\)/.test(F), "[3] SÍNTOMA: en el remate se deslizaba sin cambiar de dibujo");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
