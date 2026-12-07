/* PAMPA STAR · EL BLOQUEO CON SUS TRES DIBUJOS (7/dic)
   Pedido de Rodri del 25/oct: el que bloquea salta, se tira al piso o se da
   vuelta según dónde está. Los tres dibujos, de jugador y de jugadora.
     [1] las tres poses están en el manifiesto, con su archivo y el de jugadora
     [2] escenas_v9.js pide esas tres y cada reemplazo viejo sigue existiendo
     [3] la variante de jugadora se escala con el alto_rel de su pose
   node phaser/test/bloqueo_poses.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var RAIZ = path.join(__dirname, "..", "..");
var MAN = JSON.parse(fs.readFileSync(path.join(RAIZ, "data/poses_manifest.json"), "utf8"));
var V = fs.readFileSync(path.join(RAIZ, "phaser/scenes/escenas_v9.js"), "utf8").replace(/\r\n/g, "\n");
var M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8").replace(/\r\n/g, "\n");

var pb = /var PB = \{ salto: \["(\w+)", "(\w+)"\], piso: \["(\w+)", "(\w+)"\], espaldas: \["(\w+)", "(\w+)"\] \};/.exec(V);
assert(!!pb, "[2] escenas_v9.js arma la tabla de poses del bloqueo");
var ids = pb ? pb.slice(1) : [];
ids.forEach(function (id, i) {
  var p = MAN.poses[id];
  assert(!!p, "[" + (i % 2 ? 2 : 1) + "] la pose '" + id + "' está en el manifiesto");
  if (!p) return;
  [p.archivo, p.jugadora].forEach(function (a) {
    assert(typeof a === "string" && fs.existsSync(path.join(RAIZ, MAN.base, a)), "[1] '" + id + "' tiene su dibujo de jugador y de jugadora en disco (" + a + ")");
  });
});
var esp = MAN.poses.bloqueo_espaldas || {};
assert(esp.numero && esp.numero_jugadora, "[1] el bloqueo de espaldas tiene medido el número, en el dibujo de jugador y en el de jugadora");
var piso = MAN.poses.bloqueo_piso || {};
assert(piso.alto_rel > 0 && piso.alto_rel < 1, "[3] el bloqueo al piso, más ancho que alto, lleva alto_rel (" + piso.alto_rel + ")");

/* [3] escalaDePose, sacada de match.js y corrida con un manifiesto de mentira */
var cuerpo = /\n  escalaDePose\(poseId, alturaPedida, imagen\) \{\n([\s\S]*?)\n  \}\n/.exec(M);
assert(!!cuerpo, "[3] match.js tiene escalaDePose");
if (cuerpo) {
  var escala = new Function("window", "poseId", "alturaPedida", "imagen", cuerpo[1]);
  var yo = { game: { registry: { get: function () { return { poses: { tirada: { alto_rel: 0.5 }, parada: {} } }; } } } };
  var W = { PampaGenero: { SUFIJO: "__jugadora" } };
  var img = { height: 100 };
  assert(escala.call(yo, W, "tirada", 200, img) === 1, "[3] la pose de jugador usa su alto_rel");
  assert(escala.call(yo, W, "tirada__jugadora", 200, img) === 1, "[3] SÍNTOMA: la variante de jugadora salía a alto completo (" + escala.call(yo, W, "tirada__jugadora", 200, img) + ")");
  assert(escala.call(yo, W, "parada__jugadora", 200, img) === 2, "[3] sin alto_rel, alto completo");
  assert(escala.call(yo, {}, "tirada", 200, img) === 1, "[3] sin el módulo de género cargado, igual que antes");
}
if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
