/* PAMPA STAR · CONTROLES PAREJOS (segunda auditoría jugando, 4/nov noche, BRECHA 12)
   En TU PUESTO las teclas 1 a 3 no elegían (en Nito y en el capítulo sí), la
   pantalla que sigue a la pinta no decía si jugás como jugador o jugadora, y
   el número decía EL 10 también para una jugadora. Además se repite el paso
   del género de la pinta a la carrera, que la auditoría vio "un paso tarde".
   node phaser/test/controles_parejos.test.js */
"use strict";
var M = require("./_escena_de_mentira.js");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function enElPuesto(tactil, genero) {
  var A = M.armar({ tactil: tactil });
  A.window.PampaPuesto = require("../logic/puesto.js");          // el arnés no la carga
  var c = A.carreraNueva();
  if (genero) c.genero = genero;
  A.localStorage.setItem("pampa_master_v1", JSON.stringify(c));
  var s = A.nueva(); s.create();
  s.vistaPuesto();                                     // lo que abre la ficha de la tabla
  return { A: A, s: s };
}

/* ---------- [1] TU PUESTO: las teclas 1 a 3 ---------- */
(function () {
  var X = enElPuesto(false), s = X.s;
  assert(s.textos().indexOf("TU PUESTO") >= 0, "control: TU PUESTO");
  var rot = s.textos().filter(function (t) { return /^\d · /.test(t); });
  assert(rot.length === 3, "con teclado cada puesto lleva su número de tecla (" + rot.join(" | ") + ")");
  s.teclas("TWO");
  assert(s.textos().some(function (t) { return /^TU NÚMERO DE /.test(t); }), "la tecla 2 elige el segundo puesto");
  assert(s.input.keyboard.listenerCount("keydown-ONE") === 0, "en la pantalla del número la tecla 1 del puesto ya no está");
  var T = enElPuesto(true).s;
  assert(!T.textos().some(function (t) { return /^\d · /.test(t); }), "en el teléfono los puestos no llevan número de tecla");
  console.log("[1] TU PUESTO: teclas 1 a 3, con su número a la vista");
})();

/* ---------- [2] LA 10 para una jugadora ---------- */
(function () {
  var s = enElPuesto(false, "jugadora").s;
  s.teclas("TWO");
  var nums = s.textos().filter(function (t) { return /^(► )?(EL|LA) \d+$/.test(t); });
  assert(nums.length > 0 && nums.every(function (t) { return /LA \d+$/.test(t); }), "una jugadora elige LA 10, no EL 10 (" + nums.join(" | ") + ")");
  var e = enElPuesto(false).s;
  e.teclas("TWO");
  assert(e.textos().some(function (t) { return /^(► )?EL \d+$/.test(t); }), "un jugador sigue con EL 10");
  console.log("[2] el número con el género de la carrera");
})();

/* ---------- [3] la pantalla después de la pinta confirma JUGÁS COMO ---------- */
(function () {
  var A = M.armar({ tactil: false });
  var s0 = A.nueva(); s0.create();                     // sin carrera: elegir club (deja la localidad)
  A.registry.set("carreraPendiente", { division: "primera_b" });
  A.registry.set("generoElegido", "jugadora");         // lo que deja la pinta (editor.js, guardar)
  s0.children.list.slice().forEach(function (o) { if (o && o.destroy) o.destroy(); });
  s0.events.emit("shutdown"); s0.init(); s0.create();
  assert(s0.textos().indexOf("TU HISTORIA · 1 de 3") >= 0, "control: de la pinta a la entrevista");
  assert(s0.textos().indexOf("JUGÁS COMO JUGADORA") >= 0, "la entrevista confirma JUGÁS COMO JUGADORA");
  for (var k = 0; k < 3; k++) { s0.leerHastaElFinal(); s0.teclas("ONE"); }
  s0.leerHastaElFinal(); s0.teclas("ENTER");
  assert(s0.save && s0.save.genero === "jugadora", "un solo cambio en la pinta llega a la carrera (" + (s0.save && s0.save.genero) + ")");
  console.log("[3] JUGÁS COMO se confirma después de la pinta y llega a la carrera");
})();

if (mal === 0) console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
else { console.error("\n✗ " + mal + " fallaron, " + ok + " ok."); process.exit(1); }
