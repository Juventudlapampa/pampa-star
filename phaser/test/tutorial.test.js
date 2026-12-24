/* PAMPA STAR · el tutorial en contexto (ola 3, L13): cada cosa una vez, en
   su momento (logic/tutorial.js), y la escena del partido que lo usa.
   node phaser/test/tutorial.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const T = require(path.join(RAIZ, "phaser/logic/tutorial.js"));
const leer = rel => fs.readFileSync(path.join(RAIZ, rel), "utf8").replace(/\r\n/g, "\n");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

/* ---------- [1] los disparadores ---------- */
(function () {
  const v0 = {};
  const libre = T.cartel("libre", v0, { tactil: false, split: true });
  assert(libre && libre.id === "libre", "al arrancar el primer partido toca la tarjeta de LIBRE");
  /* 4/nov, pedido de Rodri (auditoría, BRECHAS 13): antes la tarjeta del
     arranque traía tres renglones (mover, ACCIÓN y la leyenda). Ahora dice
     una sola cosa, cómo se mueve, en un renglón corto; ACCIÓN y la leyenda
     salen después, cada una cuando aparece lo que explica */
  const tel = T.cartel("libre", v0, { tactil: true, split: true });
  const fPC = T.cartel("libre", v0, { tactil: false, split: true, flujo: true }), fTel = T.cartel("libre", v0, { tactil: true, split: true, flujo: true });
  [libre, tel, fPC, fTel].forEach(function (f) {
    assert(f.texto.split("\n").length === 1 && f.texto.length <= 80 && !/ACCIÓN|ESPACIO|círculo|triángulo/.test(f.texto),
      "pedido de Rodri del 4/nov (auditoría, punto 13): al arrancar, un solo renglón corto y solo cómo moverse (" + f.texto + ")");
  });
  assert(/flechas/.test(libre.texto) && /MAPA de abajo/.test(libre.texto), "en la PC nombra las flechas y manda al MAPA (" + libre.texto + ")");
  assert(!/ESPACIO|WASD|ENTER|MOUSE|clic|flechas/.test(tel.texto) && /DEDO/.test(tel.texto), "en el teléfono, ni teclas ni mouse (" + tel.texto + ")");
  /* revisión final del 23/oct: con el flujo prendido seguía enseñando a arrastrar */
  assert(!/Movés con/.test(fPC.texto) && !/Movés con/.test(fTel.texto) && /elegís por dónde va la pelota/.test(fPC.texto) && /elegís por dónde va la pelota/.test(fTel.texto),
    "con el flujo no enseña a arrastrar: se elige por dónde va (" + fPC.texto + " / " + fTel.texto + ")");
  assert(/flechas/.test(fPC.texto) && /clic en el MAPA de abajo/.test(fPC.texto) && !/WASD|ENTER|MOUSE|clic|flechas/.test(fTel.texto) && /DEDO en el MAPA de abajo/.test(fTel.texto), "con el flujo, teclas en la PC y dedo en el teléfono");

  /* 4/nov, pedido de Rodri (auditoría, punto 13): ACCIÓN, la primera vez
     que tenés la pelota; la leyenda, en el primer PASE, que es cuando se
     elige en el MAPA */
  const aPC = T.cartel("accion", v0, { tactil: false, split: true, flujo: true }), aTel = T.cartel("accion", v0, { tactil: true, split: true, flujo: true });
  assert(aPC && aPC.id === "accion" && /avanza SOLO/.test(aPC.texto) && /el pase, el centro o el tiro/.test(aPC.texto) && /ESPACIO/.test(aPC.texto),
    "con la pelota, el flujo: avanza solo, lo tuyo es decidir, y en la PC el ESPACIO (" + aPC.texto + ")");
  assert(/avanza SOLO/.test(aTel.texto) && /menú se abre solo/.test(aTel.texto) && !/ESPACIO|WASD|ENTER|MOUSE|clic/.test(aTel.texto), "en el teléfono, sin teclas (" + aTel.texto + ")");
  const aSin = T.cartel("accion", v0, { tactil: false, split: true }), aSinTel = T.cartel("accion", v0, { tactil: true, split: true });
  assert(/^ACCIÓN abre el menú de jugadas/.test(aSin.texto) && /ESPACIO/.test(aSin.texto) && !/ESPACIO/.test(aSinTel.texto), "sin flujo, ACCIÓN y qué hace (" + aSin.texto + ")");
  const ley = T.cartel("leyenda", v0, { split: true });
  assert(ley && ley.id === "leyenda" && ley.texto === "En el MAPA, el círculo es tu equipo y el triángulo, el rival", "la leyenda del MAPA, en palabras (" + (ley && ley.texto) + ")");
  assert(/^En la cancha, el círculo/.test(T.cartel("leyenda", v0, { split: false }).texto), "sin pantalla partida, la leyenda habla de la cancha");
  [aPC, aTel, aSin, ley].forEach(function (f) { assert(f.texto.split("\n").length === 1, "cada aviso dice una sola cosa, en un renglón (" + f.texto + ")"); });

  const d = T.cartel("menu_ataque", v0, { rival: "Dylan", sinAguante: true });
  assert(d && d.id === "duelo" && /DYLAN te sale al cruce/.test(d.texto) && /en secreto/.test(d.texto) && /si adivina tu jugada, te la saca/.test(d.texto),
    "el primer cruce con la pelota explica la elección secreta (" + (d && d.texto) + ")");
  assert(T.cartel("menu_ataque", v0, { rival: null, sinAguante: false }) === null, "un menú sin cruce y con aguante no dice nada");
  const dd = T.cartel("menu_defensa", v0, { rival: "Espejo de Sal" });
  assert(dd && dd.id === "duelo_def" && /si adivinás su jugada, se la sacás/.test(dd.texto), "el primer cruce defendiendo, en voseo (" + (dd && dd.texto) + ")");

  const conDuelo = T.marcar(v0, "duelo");
  const sa = T.cartel("menu_ataque", conDuelo, { rival: "Dylan", sinAguante: true });
  assert(sa && sa.id === "sin_aguante" && /^SIN AGUANTE: /.test(sa.texto) && /PASE/.test(sa.texto), "visto el duelo, la primera jugada SIN AGUANTE se explica (" + (sa && sa.texto) + ")");
  const saDef = T.cartel("menu_defensa", T.marcar(conDuelo, "duelo_def"), { rival: "X", sinAguante: true });
  assert(saDef && saDef.id === "sin_aguante" && /marca/.test(saDef.texto), "también defendiendo, con su texto");
  assert(T.cartel("toque", v0, {}).id === "toque", "el primer EL TOQUE pide la consigna larga");
})();

/* ---------- [2] una sola vez ---------- */
(function () {
  let v = {};
  ["libre", "accion", "leyenda", "duelo", "duelo_def", "sin_aguante", "aguante", "toque"].forEach(id => { v = T.marcar(v, id); });
  assert(T.cartel("libre", v, {}) === null, "la tarjeta de LIBRE no vuelve");
  assert(T.cartel("accion", v, {}) === null && T.cartel("leyenda", v, {}) === null, "ni el aviso de ACCIÓN ni el de la leyenda");
  assert(T.cartel("accion", T.marcar({}, "libre"), {}) !== null, "ver la tarjeta del arranque no da por vista ACCIÓN: es otra cosa, en otro momento");
  assert(T.cartel("menu_ataque", v, { rival: "Dylan", sinAguante: true }) === null, "ni el duelo ni SIN AGUANTE");
  assert(T.cartel("menu_defensa", v, { rival: "X", sinAguante: true }) === null, "ni el duelo defendiendo");
  assert(T.cartel("toque", v, {}) === null, "ni la consigna larga de EL TOQUE");
  const guardado = JSON.stringify(v);
  assert(JSON.stringify(T.leerVistos(guardado)) === guardado, "lo visto se guarda y se lee igual");
  assert(JSON.stringify(T.leerVistos(null)) === "{}" && JSON.stringify(T.leerVistos("{roto")) === "{}" && JSON.stringify(T.leerVistos('{"x":true,"libre":1}')) === "{}",
    "lo guardado vacío, roto o ajeno se lee como nada visto");
  assert(Object.keys(T.marcar({}, "inventado")).length === 0, "un id que no existe no se guarda");
})();

/* ---------- [3] la escena lo usa ---------- */
(function () {
  const M = leer("phaser/scenes/match.js"), TQ = leer("phaser/scenes/toque_ui.js"), H = leer("phaser/index.html"), SW = leer("phaser/sw.js");
  assert(/<script src="logic\/tutorial\.js"><\/script>/.test(H) && /"\.\/logic\/tutorial\.js"/.test(SW), "index.html carga logic/tutorial.js y el service worker lo guarda");
  assert(/cartelTutorial\("menu_ataque"/.test(M) && /cartelTutorial\("menu_defensa"/.test(M), "los dos menús de cruce piden su cartel");
  assert(/titulo: tut \? tut\.texto : rival \?/.test(M) && /titulo: tut \? tut\.texto : "¡" \+ this\.nombreRival/.test(M), "y el cartel va en el título, donde se decide");
  assert(/cartelTutorial\("toque"/.test(TQ) && !/toqueExplicado/.test(TQ), "EL TOQUE usa lo guardado, no la marca de la sesión");
  const i = M.indexOf("  tutorialSiHaceFalta() {"), cuerpo = M.slice(i, M.indexOf("\n  }\n", i));
  assert(/PampaTutorial\.cartel\("libre"/.test(cuerpo) && !/1\/3|2\/3|3\/3/.test(cuerpo), "la tarjeta del arranque sale de tutorial.js y ya no numera pasos");
  assert(/keydown-ENTER/.test(cuerpo) && /keydown-SPACE/.test(cuerpo) && /time\.now - desde < 300/.test(cuerpo), "se cierra con ENTER o ESPACIO, con antirrebote");
  assert(/marcarTutorial\("libre"\)/.test(cuerpo), "y al cerrarla queda vista");
  /* pedido de Rodri del 4/nov (auditoría, punto 13): cada aviso, cuando aparece lo que explica */
  const up = M.slice(M.indexOf("  update(time, delta) {"));
  assert(/if \(this\._tutAccion && st\.posesion === "mia"\) \{ this\._tutAccion = false; this\.avisoTutorial\("accion"\); \}/.test(up), "el aviso de ACCIÓN sale la primera vez que tenés la pelota en LIBRE");
  const ip = M.indexOf("  iniciarPaseDirigido(rivalIdx, libre) {"), pd = M.slice(ip, M.indexOf("\n  }\n", ip));
  assert(pd.indexOf('this.avisoTutorial("leyenda")') > pd.indexOf("if (!rs.length)"), "la leyenda sale en el primer PASE que se abre de verdad (con alguien a quien dársela)");
  assert(/avisoTutorial\(momento\) \{[\s\S]{0,200}hold: this\.BAL\.tutorial\.aviso_hold_ms/.test(M), "los avisos del tutorial se quedan lo que dice balance.tutorial");
})();

console.log((mal ? "✗" : "✓") + " tutorial: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
