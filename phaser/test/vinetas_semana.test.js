/* PAMPA STAR · LA VIÑETA DEL EVENTO DE LA SEMANA (15/nov)
   Rodri: "en el medio, cuando dice que se pelearon dos personas, o tomás
   decisiones, habría que hacer alguna gráfica de caricatura o historieta
   para que no queden las conversaciones ahí". El evento con "vineta" muestra
   assets/vinetas/<vineta>.webp entre el texto y las opciones.
     [1] cada viñeta declarada existe, es WebP y mide 640 x 320 (2:1)
     [2] vistaEvento la baja recién ahí (no al arrancar) y la pone entre el
         texto y la franja de las opciones
     [3] el texto sube solo cuando hay viñeta
     [4] después de elegir sigue a la vista, chica
   node phaser/test/vinetas_semana.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var E = require(path.join(RAIZ, "data/eventos_temporada.json"));
var conV = E.eventos.filter(function (e) { return e.vineta; });
assert(conV.length === E.eventos.length, "[1] los " + E.eventos.length + " eventos tienen su viñeta (faltan: " + E.eventos.filter(function (e) { return !e.vineta; }).map(function (e) { return e.id; }).join(", ") + ")");
conV.forEach(function (e) {
  var f = path.join(RAIZ, "assets/vinetas", e.vineta + ".webp");
  var b = fs.existsSync(f) ? fs.readFileSync(f) : null;
  assert(b && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP", "[1] " + e.id + ": existe y es WebP");
  if (b && b.toString("ascii", 12, 16) === "VP8 ") {
    var w = b.readUInt16LE(26) & 0x3fff, h = b.readUInt16LE(28) & 0x3fff;
    assert(w === 640 && h === 320, "[1] " + e.id + ": 640 x 320 (" + w + " x " + h + ")");
  }
});
var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/master.js"), "utf8").replace(/\r\n/g, "\n");
var i = M.indexOf("  vistaEvento(rival, alSeguir) {"), cuerpo = M.slice(i, M.indexOf("\n  }\n", i));
assert(/this\.load\.image\(clave, "\.\.\/assets\/vinetas\/" \+ ev\.vineta \+ "\.webp"\)/.test(cuerpo) && /this\.load\.start\(\)/.test(cuerpo), "[2] se baja en vistaEvento, la de esta semana");
assert(!/assets\/vinetas/.test(M.slice(0, i)), "[2] nada de viñetas antes: no pesan al arrancar");
assert(/const y1 = window\.PampaPiel\.franja\(/.test(cuerpo) && /const y0 = tEv\.y \+ tEv\.height \/ 2/.test(cuerpo), "[2] entre el texto y la franja de las opciones");
assert(/if \(ev\.vineta\) \{\n\s*tEv\.setY\(/.test(cuerpo), "[3] el texto sube solo con viñeta");

/* [4] 15/nov: después de elegir, la misma viñeta, chica, entre la frase y SEGUIR */
assert(/const claveV = ev\.vineta \? "vineta_" \+ ev\.vineta : null;/.test(cuerpo) && /if \(kV > 0\.25\)/.test(cuerpo), "[4] la viñeta sigue a la vista después de elegir");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
