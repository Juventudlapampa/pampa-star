/* PAMPA STAR · EL CAPÍTULO Y LA VUELTA, EN PANTALLA (revisión del 5/nov)
   [1] LA VUELTA lleva la misma calle pintada que el capítulo (i_pueblo), y si
       todavía no se bajó, la pide antes de armar
   [2] el marcador de LA VUELTA nombra al rival, va a 20 px en su banda y el
       cuerpo arranca debajo
   [3] las dos opciones de la pregunta van juntas en el medio de la franja,
       sin tocar el borde de abajo
   [4] en un capítulo con tu pose (quien "heroe"), una jugadora sin su
       ilustración ve la de siempre con el aviso; con la variante, la suya
   [5] (15/nov) los cortes del capítulo van juntos en una sola pantalla
   node phaser/test/capitulo_vista.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const T = require("../logic/temporada.js");
const FIN = json("data/final.json"), DIV = json("data/divisiones.json");
let ok = 0, mal = 0;
const AVISO = { test: t => t === FIN.aviso_jugadora };
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const M = require("./_escena_de_mentira.js");
const A = M.armar({ logicaExtra: ["phaser/logic/final.js", "phaser/logic/capitulos.js"], escena: "phaser/scenes/capitulo_ui.js" });
A.reg.set("final", FIN);
A.reg.set("poses", json("data/poses_manifest.json"));
const BAL = A.reg.get("balance"), F = A.window.PampaPiel.franja(BAL.piel);

const club = "El Bagual de Winifreda";
function save(genero) {
  const t = T.crear({ division: "primera_b", miClub: club, rivales: DIV.divisiones.primera_b.rivales, semilla: 7 });
  T.jugarFecha(t, 2, 1);
  return Object.assign({ v: 1, club, pueblo: "Winifreda", division: "primera_b", temporadaN: 1, titulos: [], historial: [], temporada: t }, genero ? { genero } : {});
}
function escena(sv, existe) {
  const e = A.nueva();
  e.save = sv;
  e.T = T;
  e.textures.exists = existe;
  e.pedidas = [];
  e.load = { image: function (k) { e.pedidas.push(k); }, once: function (n, fn) { e._alCargar = fn; }, start: function () { } };
  e.cameras.main.fadeIn = function () { };
  e.escribir = function (obj, txt, quien, fin) { obj.setText(txt); if (fin) fin(); };
  e.completarEscritura = function () { return false; };
  e.pedirMusica = function () { };
  e.caraDeRelator = function () { return null; };
  e.dibujarIcono = function () { };
  return e;
}
const imagenes = e => e.children.list.filter(x => x.type === "Image" && x.scene).map(x => x.textureKey);
const texto = (e, re) => e.children.list.find(x => x.type === "Text" && x.scene && re.test(x.text));

/* [1] y [2] */
(function () {
  const sv = save(null), res = { golesMio: 2, golesRival: 1 };
  const sinPintura = escena(sv, k => k !== "i_pueblo");
  sinPintura.vistaVuelta(res);
  assert(sinPintura.pedidas.indexOf("i_pueblo") >= 0 && !texto(sinPintura, /LA VUELTA/), "[1] sin la calle bajada, LA VUELTA la pide antes de armar");
  sinPintura.textures.exists = () => true;
  if (sinPintura._alCargar) sinPintura._alCargar();
  assert(imagenes(sinPintura).indexOf("i_pueblo") >= 0 && texto(sinPintura, /LA VUELTA/), "[1] y al bajar, se arma con la calle detrás");
  const e = escena(sv, () => true);
  e.vistaVuelta(res);
  assert(imagenes(e).indexOf("i_pueblo") >= 0 && !e.pedidas.length, "[1] con la calle bajada, LA VUELTA la pone sin pedirla");
  const tv = sv.temporada, jugado = tv.fixture[tv.fecha - 1].find(p => p.local === club || p.visita === club);
  const rival = jugado.local === club ? jugado.visita : jugado.local;
  const marc = texto(e, new RegExp("^" + club + " 2 · "));
  assert(marc && marc.text === club + " 2 · " + rival + " 1", "[2] el marcador nombra al rival (" + (marc && marc.text) + ")");
  assert(marc && parseInt(marc.style.fontSize, 10) >= 20 && marc.style.backgroundColor, "[2] y va a 20 px en su banda oscura");
  const cuerpo = e.children.list.find(x => x.type === "Text" && x.scene && x.text.indexOf("\n\n") >= 0);
  assert(cuerpo && marc && cuerpo.y >= marc.y + marc.height, "[2] el cuerpo arranca debajo del marcador (" + (cuerpo && cuerpo.y) + ")");
})();

/* [3] y [4] */
function capitulo(div, genero, existe) {
  A.reg.set("genero", genero);
  const e = escena(save(genero), existe);
  const cap = FIN.historia.capitulos[div];
  e.vistaCapituloArmada(cap, "pose_" + cap.pose);
  /* 15/nov · [5] todos los cortes van juntos en la primera pantalla y un
     ENTER pasa a la pregunta (antes era un ENTER por corte) */
  const ultimo = cap.cortes[cap.cortes.length - 1].texto.slice(-20);
  const junto = texto(e, /\n\n/);
  assert(junto && junto.text.replace(/\s+/g, " ").indexOf(ultimo.replace(/\s+/g, " ")) >= 0 && (junto.text.match(/\n\n/g) || []).length === cap.cortes.length - 1,
    "[5] " + div + ": los " + cap.cortes.length + " cortes en una sola pantalla");
  e.teclas("ENTER");
  return e;
}
(function () {
  const e = capitulo("primera_b", null, () => true);
  const cartas = e.children.list.filter(x => x.type === "Rectangle" && x.scene && x.height === 72);
  assert(cartas.length === 2, "[3] la pregunta trae sus dos opciones (" + cartas.length + ")");
  if (cartas.length === 2) {
    const aire = (cartas[1].y - 36) - (cartas[0].y + 36);
    assert(aire >= 8 && aire <= 20, "[3] juntas: " + aire + " px entre una y otra");
    assert(cartas[0].y - 36 >= F.y0 && cartas[1].y + 36 <= F.y1 - 30, "[3] adentro de la franja y lejos del borde de abajo (" + (cartas[1].y + 36) + ")");
  }
})();
(function () {
  const sinVar = k => !/__jugadora$/.test(k);
  ["regional", "mundial"].forEach(div => {
    const base = "pose_" + FIN.historia.capitulos[div].pose;
    const jdor = capitulo(div, null, sinVar), jdora = capitulo(div, "jugadora", sinVar), conVar = capitulo(div, "jugadora", () => true);
    assert(imagenes(jdor).indexOf(base) >= 0 && !texto(jdor, AVISO), "[4] " + div + ", jugador: su pose y sin aviso");
    assert(imagenes(jdora).indexOf(base) >= 0 && texto(jdora, AVISO), "[4] " + div + ", jugadora sin su ilustración: la de siempre, con el aviso");
    assert(imagenes(conVar).indexOf(base + "__jugadora") >= 0 && !texto(conVar, AVISO), "[4] " + div + ", jugadora con la variante bajada: la suya, sin aviso");
  });
  const obj = capitulo("primera_b", "jugadora", sinVar);
  assert(!texto(obj, AVISO), "[4] un capítulo con un objeto (la pelota vieja) no avisa nada");
})();

console.log((mal ? "✗" : "✓") + " capitulo_vista: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
