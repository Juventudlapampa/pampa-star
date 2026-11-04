/* PAMPA STAR · ELEGIR TIENE RESPUESTA (segunda auditoría jugando, 4/nov noche, BRECHA 1)
   El hecho de la semana y las cuatro cosas de LA SEMANA cortaban sin una
   línea de vuelta. Ahora el evento escribe su frase_relator antes de seguir
   (SEGUIR o un toque), y la semana dice en palabras qué cambió.
   node phaser/test/consecuencia.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var M = require("./_escena_de_mentira.js");
var RAIZ = path.join(__dirname, "..", "..");
function json(f) { return JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8")); }

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function hastaElEvento() {
  var A = M.armar({ tactil: false });
  A.registry.set("relatos", json("data/relatos.json"));
  A.localStorage.setItem("pampa_master_v1", JSON.stringify(A.carreraNueva()));
  var s = A.nueva(); s.create();
  s.tocar(310, 460);                                   // ▶ JUGAR LA FECHA
  return { A: A, s: s, ev: s._semEvento };
}
var enLaSemana = function (s) { return s.textos().some(function (t) { return /^LA SEMANA · fecha/.test(t); }); };

/* ---------- [1] EL HECHO DE LA SEMANA: la frase de lo que elegiste ---------- */
(function () {
  var X = hastaElEvento(), s = X.s, ev = X.ev;
  assert(ev && ev.opciones && ev.opciones.length, "control: hay hecho de la semana");
  s.leerHastaElFinal();
  s.teclas("ONE");
  var frase = X.A.window.PampaGenero.resolver(ev.opciones[0].frase_relator, s.save);
  assert(!enLaSemana(s), "elegir no salta directo a las cuatro cosas");
  assert(s._escritura, "la frase de lo que elegiste se escribe");
  s.tocarAfuera();                                     // el toque que completa no pasa de largo
  assert(s.textos().map(function (t) { return t.replace(/\n/g, " "); }).indexOf(frase) >= 0, "la frase_relator de la opción, entera (" + frase + ")");
  assert(!enLaSemana(s) && s.textos().indexOf("SEGUIR") >= 0, "completa queda a la vista con SEGUIR");
  s.teclas("ENTER");
  assert(enLaSemana(s), "ENTER sigue a la semana");
  /* y con un toque en cualquier lado */
  var Y = hastaElEvento(), s2 = Y.s;
  s2.leerHastaElFinal(); s2.teclas("TWO"); s2.leerHastaElFinal();
  assert(!enLaSemana(s2), "control: la frase espera");
  s2.tocar(100, 300);
  assert(enLaSemana(s2), "un toque en cualquier lado sigue a la semana");
  console.log("[1] el hecho de la semana escribe la frase de lo elegido y espera SEGUIR o un toque");
})();

/* ---------- [2] LA SEMANA: lo que cambió, en palabras y con la barra que se mueve ---------- */
(function () {
  var X = hastaElEvento(), s = X.s;
  if (X.ev) { s.leerHastaElFinal(); s.teclas("ONE"); s.leerHastaElFinal(); s.teclas("ENTER"); }
  assert(enLaSemana(s), "control: en la semana");
  var linea = function () { return s.textos().filter(function (t) { return /^ELEGISTE /.test(t); })[0] || ""; };
  var animo0 = s.textos().filter(function (t) { return /^ÁNIMO \d+\/100$/.test(t); })[0];
  var a0 = +animo0.match(/\d+/)[0];
  s.teclas("SIX");                                     // SALIR CON LA BARRA
  s.correrTimers();
  var a1 = +s.textos().filter(function (t) { return /^ÁNIMO \d+\/100$/.test(t); })[0].match(/\d+/)[0];
  assert(a1 > a0, "control: la barra sube el ánimo (" + a0 + " a " + a1 + ")");
  assert(linea().indexOf("ÁNIMO de " + a0 + " a " + a1) >= 0, "la semana dice qué cambió: ÁNIMO de " + a0 + " a " + a1 + " (" + linea() + ")");
  var mueve = s._tweens.filter(function (t) { return t.cfg.scaleX && t.cfg.scaleX.from === a0 / 100 && t.cfg.scaleX.to === a1 / 100; });
  assert(mueve.length === 1, "la barra del ÁNIMO se mueve de " + a0 + " a " + a1 + " (" + mueve.length + ")");
  s.teclas("ONE");                                     // ENTRENAR TIRO
  s.correrTimers();
  assert(/\+\d+ de TIRO esta fecha/.test(linea()) && linea().indexOf("ÁNIMO de " + a1 + " a " + a0) >= 0,
    "ENTRENAR dice lo que entrenás y que el ánimo de la barra se va (" + linea() + ")");
  s.vistaSemana(s._semRival, s._semJugar);
  assert(/la podés cambiar/.test(linea()), "repintada sin elegir de nuevo, la línea vuelve a lo de siempre (" + linea() + ")");
  console.log("[2] la semana dice qué cambió y la barra se mueve");
})();

/* ---------- [3] NITO SE DESPIDE (BRECHA 9) ---------- */
function entrevista(unGlobo) {
  var A = M.armar({ tactil: false });
  var s = A.nueva();
  s.save = null;
  s.T = A.window.PampaTemporada; s.Ma = A.window.PampaMaster; s.DIV = A.datos.divisiones;
  s.pueblos = ["Winifreda", "Catriló"]; s.pSel = 1;
  A.registry.get("balance").flags.entrevista_un_globo = unGlobo;
  var creada = [];
  s._crearCarrera = function (div, origen) { creada.push(origen); };
  s.vistaOrigen("primera_b");
  for (var k = 0; k < 3; k++) { s.leerHastaElFinal(); s.teclas("ONE"); }
  return { A: A, s: s, creada: creada };
}
[true, false].forEach(function (unGlobo) {
  var X = entrevista(unGlobo), s = X.s;
  var desp = X.A.datos.entrevista ? X.A.datos.entrevista.despedida : JSON.parse(fs.readFileSync(path.join(RAIZ, "data/entrevista.json"), "utf8")).despedida;
  assert(typeof desp === "string" && desp.indexOf("{pueblo}") >= 0, "data/entrevista.json trae la despedida de Nito, con la localidad");
  assert(X.creada.length === 0, "después de la tercera respuesta no se corta a TU PUESTO (globo " + unGlobo + ")");
  s.leerHastaElFinal();
  var plano = s.textos().map(function (t) { return t.replace(/\n/g, " "); });
  assert(plano.indexOf(desp.replace("{pueblo}", "Catriló")) >= 0, "Nito se despide y nombra tu localidad (globo " + unGlobo + ")");
  assert(plano.indexOf("SEGUIR") >= 0 && X.creada.length === 0, "completa, espera SEGUIR (globo " + unGlobo + ")");
  s._atrasVista();
  assert(s.textos().indexOf("TU HISTORIA · 3 de 3") >= 0, "atrás vuelve a la tercera pregunta (globo " + unGlobo + ")");
  s.leerHastaElFinal(); s.teclas("TWO"); s.leerHastaElFinal();
  s.teclas("ENTER");
  assert(X.creada.length === 1 && X.creada[0], "SEGUIR crea la carrera con lo contestado (globo " + unGlobo + ")");
});
console.log("[3] Nito se despide nombrando tu localidad y espera SEGUIR");

if (mal === 0) console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
else { console.error("\n✗ " + mal + " fallaron, " + ok + " ok."); process.exit(1); }
