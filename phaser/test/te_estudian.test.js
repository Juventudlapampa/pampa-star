/* ============================================================================
   PAMPA STAR · EL RIVAL TE ESTUDIA, Y SE AVISA ANTES (tercera auditoría del
   4/nov, brecha 7)

   La CPU te lee la repetición (logic/partido.js, repeticion) y era lo mejor
   del partido, pero sólo se contaba en el renglón chico de la escena, y
   después de perder. Ahora:

     [1] teEstudian(st, lado): con las dos últimas elecciones de ese lado
         iguales, devuelve cuál; variando o con la lectura apagada, null. No
         toca el estado ni cambia ningún resultado del duelo
     [2] al abrir la cruz con un rival, si te están estudiando sale la línea
         "X te está estudiando la GAMBETA"
     [3] cuando perdés porque te leyeron la repetición, la escena tiene su
         cartel: "¡TE VIERON VENIR!" y "venís haciendo siempre lo mismo"

   Corré:  node phaser/test/te_estudian.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var RAIZ = path.join(__dirname, "..", "..");
var BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));
var P = require("../logic/partido.js");
var SM = require("../logic/save_master.js");
var SRC_M = fs.readFileSync(path.join(__dirname, "..", "scenes", "match.js"), "utf8").replace(/\r\n/g, "\n");

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function semilla(s) {
  var a = s >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function partido(lee) {
  var bal = SM.balConTempo(JSON.parse(JSON.stringify(BAL)), "intermedio");
  bal.partido.lee_repeticion.activo = lee;
  var pos = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
  var mk = function (p, i) { return { nombre: "J" + p + i, pos: p, stats: { pase: 60, tiro: 60, gambeta: 60, aereo: 60, velocidad: 60, fisico: 60, resistencia: 60, caracter: 55 } }; };
  var st = P.crearPartido({ bal: bal, mios: pos.map(mk), rivales: pos.map(mk), rng: semilla(7) });
  st.mios[8].esVos = true;
  return st;
}

/* [1] */
(function () {
  assert(typeof P.teEstudian === "function", "[1] partido.js exporta teEstudian");
  if (typeof P.teEstudian !== "function") return;
  var st = partido(true), rng = semilla(3);
  st.posesion = "mia";
  assert(P.teEstudian(st, "ataque") === null, "[1] al arrancar nadie te estudia");
  P.resolverDuelo(st, { accion: "gambeta", rng: rng }); st.posesion = "mia";
  assert(P.teEstudian(st, "ataque") === null, "[1] con una sola gambeta, todavía no");
  P.resolverDuelo(st, { accion: "gambeta", rng: rng }); st.posesion = "mia";
  assert(P.teEstudian(st, "ataque") === "gambeta", "[1] con dos gambetas seguidas, te estudian la gambeta");
  var antes = JSON.stringify(st.repeticion) + JSON.stringify(st.ultimas);
  P.teEstudian(st, "ataque");
  assert(JSON.stringify(st.repeticion) + JSON.stringify(st.ultimas) === antes, "[1] preguntar no toca el estado");
  P.resolverDuelo(st, { accion: "pase", rng: rng }); st.posesion = "mia";
  assert(P.teEstudian(st, "ataque") === null, "[1] variando, se corta el aviso");
  assert(P.teEstudian(st, "defensa") === null, "[1] cada lado por separado");
  st.posesion = "rival";
  P.resolverDuelo(st, { accion: "corte", rng: rng }); st.posesion = "rival";
  P.resolverDuelo(st, { accion: "corte", rng: rng });
  assert(P.teEstudian(st, "defensa") === "corte", "[1] en defensa también (dos cortes)");
  var off = partido(false); off.posesion = "mia";
  P.resolverDuelo(off, { accion: "gambeta", rng: rng }); off.posesion = "mia";
  P.resolverDuelo(off, { accion: "gambeta", rng: rng });
  assert(P.teEstudian(off, "ataque") === null, "[1] con lee_repeticion apagada no hay nada que avisar");
  /* el balance de la lectura no cambia: la misma serie de duelos da lo mismo
     con el aviso que sin él (el aviso sólo lee) */
  function serie(preguntar) {
    var s = partido(true), r = semilla(11), out = [];
    for (var k = 0; k < 40; k++) {
      s.posesion = k % 3 === 2 ? "rival" : "mia";
      if (preguntar) P.teEstudian(s, s.posesion === "mia" ? "ataque" : "defensa");
      var res = P.resolverDuelo(s, { accion: s.posesion === "mia" ? (k % 5 ? "gambeta" : "pase") : "quite", rng: r });
      out.push(res.win + res.accionRival + res.chancePct + res.repetida);
    }
    return out.join("|");
  }
  assert(serie(false) === serie(true), "[1] los duelos dan exactamente lo mismo preguntando o no");
  /* el aviso llega siempre antes del cartel: todo duelo que se pierde por
     repetir tuvo el aviso de esa misma jugada al abrir la cruz. Con G, G, G,
     P la CPU ya tiene leída la gambeta aunque las dos últimas no sean iguales */
  var sinAviso = 0, repetidas = 0, ACC = { mia: ["gambeta", "gambeta", "gambeta", "pase", "gambeta", "pared", "gambeta", "gambeta"], rival: ["quite", "quite", "corte", "quite", "quite"] };
  for (var sd = 1; sd <= 30; sd++) {
    var s2 = partido(true), r2 = semilla(sd * 97);
    for (var k = 0; k < 60; k++) {
      s2.posesion = (k % 4 === 3) ? "rival" : "mia";
      var lado = s2.posesion === "mia" ? "ataque" : "defensa", lista = ACC[s2.posesion];
      var acc = lista[Math.floor(r2() * lista.length)];
      var aviso = P.teEstudian(s2, lado);
      var res2 = P.resolverDuelo(s2, { accion: acc, rng: r2 });
      if (res2.repetida) { repetidas++; if (aviso !== acc) sinAviso++; }
    }
  }
  assert(repetidas > 20 && sinAviso === 0, "[1] SÍNTOMA DEL CARTEL SIN AVISO: " + sinAviso + " de " + repetidas + " duelos perdidos por repetir no tuvieron el aviso antes");
})();
console.log("[1] teEstudian lee las dos últimas");

/* [2] */
(function () {
  var E = PM.escena({
    logicaAntes: ["phaser/logic/duel.js", "phaser/logic/lectura.js"],
    logica: ["phaser/logic/cartas.js", "phaser/logic/jugadon.js", "phaser/logic/piel.js", "phaser/logic/tiro.js"],
    mixins: ["phaser/scenes/cartas_ui.js", "phaser/scenes/jugadon_ui.js", "phaser/scenes/toque_ui.js", "phaser/scenes/frente_ui.js"]
  });
  var s = E.s, st = s.st, W = E.W;
  W.PF = { texto: BAL.tipografia.texto, display: BAL.tipografia.display };
  W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.add.image = function (x, y) { var o = s.add.rectangle(x, y, 132, 132); o.type = "Image"; return o; };
  s.retratoKey = function () { return "retrato"; };
  s.materializarDuelo = function () { };
  s.hayEscenas = function () { return true; };
  s.cameras.main.ignore = function () { };
  if (!W.PampaPartido.teEstudian) { assert(false, "[2] (sin teEstudian no hay aviso)"); return; }
  var i = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  st.ctrl = i; st.mios[i].esVos = true; st.mios[i].aguante = 1000; st.mios[i].x = 500; st.mios[i].y = st.H / 2;
  st.bal.partido.lee_repeticion.activo = true;
  var rng = semilla(5);
  st.posesion = "mia"; W.PampaPartido.resolverDuelo(st, { accion: "gambeta", rng: rng });
  st.posesion = "mia"; s.abrirMenuAtaque(1, false);
  var est = function () { return E.avisos.filter(function (a) { return /te está estudiando/.test(a.t); }); };
  assert(est().length === 0, "[2] con una sola gambeta no hay aviso");
  st.posesion = "mia"; W.PampaPartido.resolverDuelo(st, { accion: "gambeta", rng: rng });
  st.posesion = "mia"; s.abrirMenuAtaque(1, false);
  var nom = String(st.rivales[1].nombre).toUpperCase();
  assert(est().length === 1 && est()[0].t === nom + " te está estudiando la GAMBETA",
    "[2] SÍNTOMA DE LA LECTURA SIN AVISO: con dos gambetas seguidas, al abrir la cruz se avisa antes (" + E.avisos.map(function (a) { return a.t; }).join(" / ") + ")");
  E.avisos.length = 0;
  st.posesion = "mia"; s.abrirMenuAtaque(null, true);
  assert(est().length === 0, "[2] sin rival encima (corriendo libre) no se avisa");
  st.posesion = "rival"; st.portadorRival = 9;
  W.PampaPartido.resolverDuelo(st, { accion: "quite", rng: rng }); st.posesion = "rival";
  W.PampaPartido.resolverDuelo(st, { accion: "quite", rng: rng }); st.posesion = "rival"; st.portadorRival = 9;
  E.avisos.length = 0;
  s.abrirMenuDefensa();
  assert(est().length === 1 && /te está estudiando el QUITE$/.test(est()[0].t), "[2] en defensa también, con su artículo (" + E.avisos.map(function (a) { return a.t; }).join(" / ") + ")");
})();
console.log("[2] el aviso antes, al abrir la cruz");

/* [3] */
(function () {
  var W = { Phaser: { Scene: function () { } }, PF: { texto: "x" }, PampaMatch: function () { } };
  new Function("window", "Phaser", fs.readFileSync(path.join(__dirname, "..", "scenes", "escenas_v9.js"), "utf8"))(W, W.Phaser);
  var mix = W.PampaMatch.prototype;
  var f = mix.siTeTienenVisto;
  assert(typeof f === "function", "[3] escenas_v9 tiene siTeTienenVisto");
  if (typeof f !== "function") return;
  var base = { titulo: "¡TE LEYERON!", sub: "el quite estaba preparado · pelota rival" };
  var v = f.call({}, { win: false, matriz: "leyeron", repetida: true }, base);
  assert(v.titulo === "¡TE VIERON VENIR!" && v.sub === "venís haciendo siempre lo mismo · pelota rival", "[3] perder por repetir tiene su cartel");
  var e = f.call({}, { win: false, matriz: "teEngano", repetida: true }, base);
  assert(e.titulo === "¡TE VIERON VENIR!", "[3] en defensa (te engañó por repetir) también");
  assert(f.call({}, { win: false, matriz: "leyeron", repetida: false }, base) === base, "[3] leído sin repetir: queda la escena de siempre");
  assert(f.call({}, { win: true, matriz: "leyeron", repetida: true }, base) === base, "[3] si igual ganaste, no hay cartel de lectura");
  var usos = (SRC_M.match(/this\.siTeTienenVisto\(r, \{/g) || []).length;
  assert(usos >= 4, "[3] la usan la gambeta, la pared y el tiro leídos y la defensa engañada (" + usos + ")");
})();
console.log("[3] el cartel de TE VIERON VENIR");

console.log((mal ? "✗" : "✓") + " te_estudian: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
