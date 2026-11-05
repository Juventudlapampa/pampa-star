/* ============================================================================
   PAMPA STAR · EL RELATO SIGUE AL DUELO (tercera auditoría del 4/nov, brecha 4)

   Visto jugando: gambeta ganada ("¡Lo sentó en el pasto!"), el mismo defensor
   al cruce enseguida, gambeta perdida ("¡TE LEYERON!") y abajo seguía la
   frase de la gambeta ganada. La cruz del duelo siguiente apartaba la frase
   sin leer y la dejaba esperando; la frase nueva se pintaba directo y en el
   cuadro siguiente salía la vieja encima.

     [1] para cada par de resultados (el anterior y el de ahora), lo que queda
         en el renglón es una frase del resultado de ahora
     [2] al resolver un duelo se olvida la frase vieja que esperaba, también
         en las resoluciones que no relatan (mostrarResolucion)
     [3] cada viñeta del duelo relata su lado: a favor dice _win, en contra
         dice _lose
     [4] el remate errado cuenta las cosas en orden: cómo le pegaste, qué
         pasó y cómo saca el arquero (no "Saca corto... · entre 3, como se pueda")

   Corré:  node phaser/test/relato_duelo.test.js
   ========================================================================== */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
const leer = rel => fs.readFileSync(path.join(RAIZ, rel), "utf8").replace(/\r\n/g, "\n");

const SRC_M = leer("phaser/scenes/match.js");
const BAL = JSON.parse(leer("phaser/data/balance.json"));
const RELATOS = JSON.parse(leer("data/relatos.json"));
const Relator = require("../logic/relator.js");

const W = { Phaser: { Scene: function () { } }, PF: { texto: "Pixelify Sans" } };
new Function("window", "Phaser", SRC_M)(W, W.Phaser);
const PM = W.PampaMatch.prototype;

function escena() {
  const s = Object.create(PM);
  s.BAL = { relator: BAL.relator, avisos: BAL.avisos };
  s.REL = Relator.crear(RELATOS, {});
  s.estado = "LIBRE";
  s.hudLayer = { visible: true };
  s.time = { now: 1000 };
  s.tweens = { add: function (c) { return c; }, killTweensOf: function () { } };
  s.tickerTxt = { text: "", alpha: 0, setText: function (v) { this.text = v; return this; }, setAlpha: function (v) { this.alpha = v; return this; } };
  s._relPendiente = null; s._relPendientePrio = false; s._relFichas = []; s._tickerFijo = 0;
  s.acomodarAvisos = function () { };
  s.nombreRival = "RESCOLDO FC";
  s.st = { mios: [{ esVos: true, nombre: "VOS" }], ctrl: 0, golesMio: 0, golesRival: 0 };
  return s;
}
function frasesDe(sit) {
  return RELATOS.relator[sit].map(f => f.replace(/\{jugador\}/g, "VOS").replace(/\{rival\}/g, "RESCOLDO FC").replace(/\{pueblo\}/g, "La Pampa"));
}

/* [1] */
const DUELOS = ["gambeta_win", "gambeta_lose", "pared_win", "pared_lose", "quite_win", "bloqueo_win", "corte_win", "defensa_lose"];
let pares = 0, malos = [];
DUELOS.forEach(antes => DUELOS.forEach(ahora => {
  if (antes === ahora) return;
  const s = escena();
  s.relatar(antes);
  /* el mismo defensor sale al cruce enseguida: la cruz aparta la frase sin leer */
  s.time.now += 300; s.estado = "MENU"; s.apartarTicker();
  /* elegiste, se resolvió el duelo y la viñeta cierra relatando */
  s.estado = "RESOLUCION"; s.olvidarRelatoViejo && s.olvidarRelatoViejo();
  s.relatar(ahora);
  s.estado = "LIBRE";
  for (let k = 0; k < 3; k++) { s.time.now += 16; s.soltarRelatoPendiente(); }
  pares++;
  if (frasesDe(ahora).indexOf(s.tickerTxt.text) < 0) malos.push(antes + " → " + ahora + ": \"" + s.tickerTxt.text + "\"");
}));
assert(!malos.length, "[1] SÍNTOMA DEL '¡LO SENTÓ EN EL PASTO!' DESPUÉS DE '¡TE LEYERON!': el renglón tiene que decir el último duelo (" + malos.length + " de " + pares + " pares mal; " + malos.slice(0, 3).join(" / ") + ")");
/* la frase que esperaba con la franja tapada sigue saliendo si nada la reemplaza */
(function () {
  const s = escena();
  s.relatar("gambeta_win");
  s.time.now += 300; s.estado = "MENU"; s.apartarTicker();
  s.estado = "LIBRE"; s.soltarRelatoPendiente();
  assert(frasesDe("gambeta_win").indexOf(s.tickerTxt.text) >= 0, "[1] sin duelo nuevo, la frase apartada por la cruz vuelve al cerrarla (lo de L04b sigue)");
})();
/* la ficha de la semana no se pierde por una frase del relator */
(function () {
  const s = escena();
  s.estado = "TUTORIAL";
  s.anunciarEnTicker("FICHA", null, { prioridad: true });
  s.estado = "LIBRE"; s.relatar("gambeta_win");
  assert(s._relPendiente === "FICHA" || s.tickerTxt.text === "FICHA", "[1] la ficha que espera no la borra una frase del relator");
})();
console.log("[1] el renglón dice el último duelo (" + pares + " pares)");

/* [2] */
(function () {
  assert(typeof PM.olvidarRelatoViejo === "function", "[2] existe olvidarRelatoViejo()");
  if (typeof PM.olvidarRelatoViejo !== "function") return;
  const s = escena();
  s.relatar("gambeta_win");
  s.time.now += 300; s.estado = "MENU"; s.apartarTicker();
  s.estado = "RESOLUCION"; s.olvidarRelatoViejo();
  s.estado = "LIBRE"; s.soltarRelatoPendiente();
  assert(s.tickerTxt.alpha === 0 && s._relPendiente === null, "[2] resuelto el duelo sin frase nueva (mostrarResolucion), la frase del duelo anterior no vuelve");
  const s2 = escena();
  s2.estado = "TUTORIAL"; s2.anunciarEnTicker("FICHA", null, { prioridad: true });
  s2.olvidarRelatoViejo();
  assert(s2._relPendiente === "FICHA", "[2] olvidar la frase vieja no se lleva la ficha de la semana");
  /* el pase y el centro ganados no relatan: si no olvidaran, la frase vieja volvía */
  [["resolverAccionAtaque", "P.resolverDuelo("], ["resolverAccionDefensa", "P.resolverDuelo("], ["resolverTiro", "P.resolverDuelo("],
    ["confirmarPase", "P.resolverPase"], ["confirmarCentro", "FLU.resolverCentro("]].forEach(([m, hasta]) => {
    const i = SRC_M.indexOf("  " + m + "(");
    const cuerpo = SRC_M.slice(i, SRC_M.indexOf(hasta, i));
    assert(i > 0 && /this\.olvidarRelatoViejo\(\);/.test(cuerpo), "[2] " + m + " olvida la frase vieja antes de resolver (" + hasta + ")");
  });
})();
console.log("[2] cada duelo limpia el renglón");

/* [3] */
(function () {
  const i = SRC_M.indexOf("  resolverAccionAtaque(");
  const f = SRC_M.indexOf("\n  }\n", SRC_M.indexOf("  resolverAccionDefensa("));
  const zona = SRC_M.slice(i, f);
  const bloques = zona.split("this.escenaCine({").slice(1);
  let vistos = 0;
  bloques.forEach(b => {
    const fav = b.match(/aFavor: (true|false)/), rel = b.match(/this\.relatar\(([^)]*)\)/);
    if (!fav || !rel) return;
    vistos++;
    const claves = rel[1].match(/"[a-z_]+"/g).map(x => x.slice(1, -1));
    const bien = claves.every(c => fav[1] === "true" ? /_win$/.test(c) : /_lose$/.test(c));
    assert(bien, "[3] la viñeta con aFavor " + fav[1] + " relata " + claves.join("/") + ": a favor va _win, en contra _lose");
  });
  assert(vistos >= 8, "[3] se revisaron las viñetas de los duelos (" + vistos + ")");
})();
console.log("[3] cada viñeta relata su lado");

/* [4] */
(function () {
  assert(!/d\.sub \+ " · " \+ fb/.test(SRC_M), "[4] SÍNTOMA DEL 'Saca corto para el 3, LUCHO. · entre 3, como se pueda': la lectura del remate no va pegada después del saque del arquero");
  const n = (SRC_M.match(/fb\.charAt\(0\)\.toUpperCase\(\) \+ fb\.slice\(1\) \+ "\. " \+ d\.sub/g) || []).length;
  assert(n === 2, "[4] los dos remates errados (de primera y el común) dicen primero cómo le pegaste y después qué pasó (" + n + ")");
})();
console.log("[4] el remate errado se cuenta en orden");

console.log((mal ? "✗" : "✓") + " relato_duelo: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
