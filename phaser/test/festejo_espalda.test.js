/* PAMPA STAR · EL FESTEJO ESPECIAL: DE ESPALDAS, SEÑALANDO EL NÚMERO (15/nov)
   Pedido de Rodri del 14/nov: festejos de gol, uno estándar y algunos
   especiales ("elegí vos"). El especial: se da vuelta, mira por encima del
   hombro y se señala el número de la espalda con los dos pulgares.
     [1] el arte está (jugador y jugadora) y el 10 de la espalda está medido,
         así conSuNumero lo borra y escribe el tuyo
     [2] tus goles alternan: con especial_cada 2, el segundo, el cuarto...
         (match.js, festejoDeVos, con st.golesVos); 0 = siempre el de siempre;
         sin el arte, el de siempre
     [3] los compañeros siguen con su festejo; y en la revelación de la escena
         VOS festeja con tu pinta y tu número (poseHeroeTenida)
   node phaser/test/festejo_espalda.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var P = require(path.join(RAIZ, "data/poses_manifest.json")).poses.festejo_espalda;
var BAL = require(path.join(RAIZ, "phaser/data/balance.json"));
var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8").replace(/\r\n/g, "\n");

/* [1] */
assert(P && P.quien === "heroe", "[1] festejo_espalda en el manifiesto, del héroe");
assert(P && fs.existsSync(path.join(RAIZ, "assets/poses", P.archivo)) && fs.existsSync(path.join(RAIZ, "assets/poses", P.jugadora)), "[1] los dos archivos existen");
["numero", "numero_jugadora"].forEach(function (k) {
  var n = P && P[k];
  assert(n && n.dibujado === 10 && n.caja.length === 4 && n.caja[0] < n.centro[0] && n.centro[0] < n.caja[2] && n.caja[1] < n.centro[1] && n.centro[1] < n.caja[3], "[1] " + k + " medido, con el centro adentro de la caja");
  assert(n && n.alto > 0 && n.ancho > 0 && n.trazo > 0 && /^#[0-9a-f]{6}$/.test(n.linea), "[1] " + k + " con alto, ancho, trazo y línea");
});

/* [2] la regla, corrida con la función de verdad sobre una escena de mentira */
var cuerpo = M.slice(M.indexOf("  festejoDeVos() {"), M.indexOf("  festejoDeVos() {") + 600);
cuerpo = cuerpo.slice(0, cuerpo.indexOf("\n  }\n") + 4);
var fn = new Function("return function " + cuerpo.trim().replace(/^festejoDeVos/, "festejoDeVos"))();
function esc(cada, goles, hayArte) {
  return { BAL: { festejos: { especial_cada: cada } }, st: { golesVos: goles }, poseKey: function (id) { return hayArte ? "pose_" + id : null; } };
}
var seq = [1, 2, 3, 4].map(function (n) { return fn.call(esc(BAL.festejos.especial_cada, n, true)); });
assert(BAL.festejos.especial_cada === 2, "[2] balance.festejos.especial_cada está en 2");
assert(seq.join(",") === "festejo,festejo_espalda,festejo,festejo_espalda", "[2] SÍNTOMA: siempre el mismo festejo (" + seq.join(",") + ")");
assert(fn.call(esc(0, 2, true)) === "festejo", "[2] con 0, siempre el de siempre");
assert(fn.call(esc(2, 2, false)) === "festejo", "[2] sin el arte, el de siempre");

/* [3] */
assert(/if \(a === "festejo"\) return p\.j\.esVos \? this\.festejoDeVos\(\) : "festejo";/.test(M), "[3] solo VOS alterna; los compañeros, su festejo");
assert(/const kVos = finId && !cfg\.prota\.esRival && cfg\.prota\.j\.esVos && this\.poseHeroeTenida \? this\.poseHeroeTenida\(cfg\.prota\.j, finId\) : null;/.test(M), "[3] SÍNTOMA: VOS festejaba con la pose tal cual, con el 10");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
