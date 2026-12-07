/* PAMPA STAR · LA REGLA DE ESTILOS (7/nov; auditorías del 4/nov: tres estilos
   de arte sin regla y "dos juegos pegados")
   [1] cada vista declarada en balance.estilo_por_vista existe en su escena y
       su estilo está completo (fondo, velo, letra de rótulos y de cuerpo)
   [2] cada fondoDeEstilo("x") del código nombra una vista declarada y va
       dentro de ese mismo método; las vistas de pintado y de juego piden su
       fondo así (salvo las anotadas en ARMAN_SOLAS, con el motivo)
   [3] la calle pintada (i_pueblo) solo se dibuja en vistas de pintado
   [4] el capítulo y LA VUELTA llevan la pintura, el velo de la regla y el
       cuerpo en la familia de cuerpo, la misma que la tabla
   [5] de LA VUELTA a la tabla: no queda la pintura, entra la cancha de la
       división y hay pasaje (fundido corto desde el velo); con MOVIMIENTO
       SUAVE, corte
   [6] el menú y OPCIONES van con la calle pintada y el velo del menú
   node phaser/test/estilo_por_vista.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const leer = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
const json = f => JSON.parse(leer(f));
const T = require("../logic/temporada.js");
const P = require("../logic/piel.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const BAL = json("phaser/data/balance.json"), EV = BAL.estilo_por_vista;
const VELO = P.num(EV.pasaje.velo);
const ARCHIVOS = {
  intro: ["intro.js"], titulo: ["titulo.js"], piel: ["piel_ui.js"], editor: ["editor.js"],
  master: ["master.js", "capitulo_ui.js", "ceremonia_ui.js", "prueba_ui.js"],
  match: ["match.js", "cine_arte.js", "toque_ui.js", "definicion_ui.js"]
};
const fuente = {};
Object.keys(ARCHIVOS).forEach(e => ARCHIVOS[e].forEach(f => { fuente[f] = leer("phaser/scenes/" + f); }));
const defDe = n => new RegExp("^\\s+" + n + "(: function)? ?\\(", "m");
/* el método que encierra una posición: la última definición con sangría antes */
function metodoEn(cod, pos) {
  const re = /^\s{2,6}([a-zA-Z0-9_]+)(?:: function)? ?\([^)]*\) ?\{/mg;
  let m, n = null;
  while ((m = re.exec(cod)) && m.index < pos) if (!/^(if|for|while|switch|catch|function)$/.test(m[1])) n = m[1];
  return n;
}

/* [1] */
Object.keys(EV.vistas).forEach(k => {
  const [esc, met] = k.split("."), v = EV.vistas[k], E = EV.estilos[v.estilo];
  assert(ARCHIVOS[esc] && ARCHIVOS[esc].some(f => defDe(met).test(fuente[f])), "[1] " + k + " existe en su escena");
  assert(!!E, "[1] " + k + " declara un estilo que existe (" + v.estilo + ")");
});
Object.keys(EV.estilos).forEach(n => {
  const E = EV.estilos[n];
  assert(["pintura", "division", "cancha"].indexOf(E.fondo) >= 0 && typeof E.velo_alpha === "number", "[1] " + n + " dice su fondo y su velo");
  assert(["display", "texto"].indexOf(E.titulo_con) >= 0 && ["display", "texto"].indexOf(E.cuerpo_con) >= 0, "[1] " + n + " dice la familia de rótulos y de cuerpo");
});
assert(/^#[0-9A-F]{6}$/i.test(EV.pasaje.velo) && EV.pasaje.fundido_ms > 0, "[1] el pasaje tiene velo en hex y fundido");
const familias = Object.keys(EV.estilos).map(n => EV.estilos[n].cuerpo_con);
assert(familias.every(f => f === familias[0]), "[1] el texto largo va en una sola familia en los tres mundos (" + familias.join(", ") + ")");
assert(EV.estilos.pintado.cuerpo_px >= 13, "[1] el cuerpo de la historia va a 13 px o más");

/* [2] */
const ARMAN_SOLAS = {
  "intro.p1": "el opening es una película con sus capas y sus tweens",
  "piel.barraDeCarga": "la carga va por encima de todo (profundidad 99988); toma el velo de la regla",
  "master.vistaTemporada": "abre sobre el fondo que pone create(); después de LA VUELTA lo pide el envoltorio de capitulo_ui.js",
  "master.vistaElegir": "abre sobre el fondo que pone create()",
  "editor.create": "el editor no tiene división: queda el radial de la piel"
};
Object.keys(fuente).forEach(f => {
  const re = /fondoDeEstilo\("([^"]+)"\)/g;
  let m;
  while ((m = re.exec(fuente[f]))) {
    const k = m[1], met = metodoEn(fuente[f], m.index);
    assert(!!EV.vistas[k], "[2] " + f + " pide " + k + " y está declarada");
    const envoltorio = f === "capitulo_ui.js" && k === "master.vistaTemporada";
    assert(envoltorio || met === k.split(".")[1], "[2] " + f + ": fondoDeEstilo(\"" + k + "\") va dentro de " + k.split(".")[1] + " (está en " + met + ")");
  }
});
Object.keys(EV.vistas).forEach(k => {
  const v = EV.vistas[k];
  if (v.estilo === "cancha" || ARMAN_SOLAS[k]) return;
  const [esc] = k.split(".");
  assert(ARCHIVOS[esc].some(f => fuente[f].indexOf('fondoDeEstilo("' + k + '")') >= 0), "[2] " + k + " pide su fondo con fondoDeEstilo");
});
assert(/estilo_por_vista[\s\S]{0,200}"piel\.barraDeCarga"/.test(fuente["piel_ui.js"]), "[2] la carga toma el velo de la regla");
assert(/fondoDeLaDivision\(\);[\s\S]{0,300}this\._mundo = "juego";/.test(fuente["master.js"]), "[2] create() deja anotado que la tabla abre en el mundo del juego");
assert(/this\._mundo === "pintado"\) \{ this\.vaciarVista\(\); this\.fondoDeEstilo\("master\.vistaTemporada"\)/.test(fuente["capitulo_ui.js"]), "[2] de la historia a la tabla se vacía y se pide el fondo del juego");

/* [3] */
Object.keys(fuente).forEach(f => {
  const re = /add\.image\([^;]*"i_pueblo"/g;
  let m;
  while ((m = re.exec(fuente[f]))) {
    const met = metodoEn(fuente[f], m.index);
    const k = Object.keys(EV.vistas).find(x => x.split(".")[1] === met);
    assert(k && EV.vistas[k].estilo === "pintado", "[3] " + f + " dibuja la calle pintada en " + met + ", que tiene que ser de pintado");
  }
});

/* [4] y [5] */
const FIN = json("data/final.json"), DIV = json("data/divisiones.json");
const M = require("./_escena_de_mentira.js");
const A = M.armar({ logicaExtra: ["phaser/logic/final.js", "phaser/logic/capitulos.js"], escena: "phaser/scenes/capitulo_ui.js" });
A.reg.set("final", FIN);
A.reg.set("poses", json("data/poses_manifest.json"));
const PF = A.window.PF;
const club = "El Bagual de Winifreda";
function save() {
  const t = T.crear({ division: "primera_b", miClub: club, rivales: DIV.divisiones.primera_b.rivales, semilla: 7 });
  T.jugarFecha(t, 2, 1);
  /* el capítulo de la división ya se leyó: después de LA VUELTA va la tabla */
  return { v: 1, club, pueblo: "Winifreda", division: "primera_b", temporadaN: 1, titulos: [], historial: [], temporada: t, capitulos: { primera_b: true } };
}
function escena() {
  const e = A.nueva();
  e.save = save();
  e.T = A.window.PampaTemporada; e.Ma = A.window.PampaMaster; e.DIV = A.datos.divisiones;
  e.textures.exists = () => true;
  e.load = { image: function () { }, once: function () { }, start: function () { } };
  e.escribir = function (obj, txt, quien, fin) { obj.setText(txt); if (fin) fin(); };
  e.completarEscritura = function () { return false; };
  e.caraDeRelator = function () { return null; };
  e.dibujarIcono = function () { };
  e.delMaster = 0;
  e.fondoDelMaster = function () { e.delMaster++; };
  return e;
}
const vivos = (e, tipo) => e.children.list.filter(x => x.type === tipo && x.scene);
const conPintura = e => vivos(e, "Image").some(x => x.textureKey === EV.estilos.pintado.pintura);
const veloDe = (e, alfa) => vivos(e, "Rectangle").some(x => x.fillColor === VELO && Math.abs(x.fillAlpha - alfa) < 1e-9 && x.width >= 960 && x.height >= 540);
const masLargo = e => vivos(e, "Text").reduce((a, x) => (!a || x.text.length > a.text.length ? x : a), null);
const CUERPO = PF[EV.estilos.pintado.cuerpo_con];

(function () {
  const e = escena();
  const cap = FIN.historia.capitulos.primera_b;
  e.vistaCapituloArmada(cap, "pose_" + cap.pose);
  assert(conPintura(e), "[4] el capítulo lleva la calle pintada");
  assert(veloDe(e, EV.estilos.pintado.velo_alpha), "[4] y el velo de la regla (" + EV.pasaje.velo + " a " + EV.estilos.pintado.velo_alpha + ")");
  const c = masLargo(e);
  assert(c && c.style.fontFamily === CUERPO && parseInt(c.style.fontSize, 10) === EV.estilos.pintado.cuerpo_px, "[4] el cuerpo del capítulo va en la familia de cuerpo (" + (c && c.style.fontFamily) + ")");
})();

(function () {
  const e = escena(), res = { golesMio: 2, golesRival: 1 };
  e._ultimo = res;
  e._mundo = "juego";
  e.vistaVuelta(res);
  assert(conPintura(e) && veloDe(e, EV.estilos.pintado.velo_alpha), "[4] LA VUELTA lleva la calle pintada y el velo de la regla");
  const c = masLargo(e);
  assert(c && c.style.fontFamily === CUERPO, "[4] el cuerpo de LA VUELTA va en la familia de cuerpo (" + (c && c.style.fontFamily) + ")");
  const f0 = e._fundidos.length;
  assert(f0 === 1 && e._fundidos[0][0] === EV.pasaje.fundido_ms && e._fundidos[0][1] === 6 && e._fundidos[0][2] === 18 && e._fundidos[0][3] === 11,
    "[5] de la tabla a la historia hay pasaje desde el velo (" + JSON.stringify(e._fundidos) + ")");
  const antes = e.delMaster;
  e.teclas("ENTER");
  assert(!conPintura(e), "[5] en la tabla, después de LA VUELTA, no queda la calle pintada");
  assert(!vivos(e, "Text").some(x => x.text === FIN.historia.vuelta.rotulo), "[5] ni el rótulo de LA VUELTA");
  assert(e.delMaster === antes + 1 && e._mundo === "juego", "[5] entra la cancha de la división");
  assert(e._fundidos.length === f0 + 1, "[5] y la vuelta al juego también tiene pasaje");
  const t = masLargo(e);
  assert(t && t.style.fontFamily === PF[EV.estilos.juego.cuerpo_con] && PF[EV.estilos.juego.cuerpo_con] === CUERPO,
    "[5] el texto largo de la tabla va en la misma familia que la historia (" + (t && t.style.fontFamily) + ")");
})();

(function () {
  A.reg.set("movimiento", "suave");
  const e = escena(), res = { golesMio: 0, golesRival: 0 };
  e._ultimo = res;
  e._mundo = "juego";
  e.vistaVuelta(res);
  e.teclas("ENTER");
  assert(e._fundidos.length === 0, "[5] con MOVIMIENTO SUAVE el pasaje es corte (" + e._fundidos.length + " fundidos)");
  A.reg.set("movimiento", null);
})();

/* [6] */
(function () {
  const B = M.armar({ logicaExtra: ["phaser/logic/opciones.js"], escena: "phaser/scenes/titulo.js", clase: "PampaTitulo", key: "titulo" });
  const s = B.nueva();
  s.textures.exists = () => true;
  s.crudoDelMaster = function () { return null; };
  s.create();
  assert(conPintura(s) && veloDe(s, EV.vistas["titulo.vistaMenu"].velo_alpha), "[6] el menú lleva la calle pintada con su velo");
  s.vistaOpciones();
  assert(conPintura(s) && veloDe(s, EV.estilos.pintado.velo_alpha), "[6] OPCIONES también, con el velo de lectura");
  assert(s._fundidos.length === 0, "[6] del menú a OPCIONES no hay pasaje: es el mismo mundo");
})();

if (EV._deuda) console.log("DEUDA: " + EV._deuda);
console.log((mal ? "✗ " + mal + " FALLARON" : "✓ estilo_por_vista") + " (" + ok + " ok)");
process.exit(mal ? 1 : 0);
