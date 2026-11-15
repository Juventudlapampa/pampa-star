/* PAMPA STAR · EL GOL SE FESTEJA CON EL PARTIDO QUIETO
   Tercera auditoría del 4/nov (brecha 1): de la red al tema "defensa" con el
   rival avanzando pasaban 1,8 s. El "¡GOOOL!" de Pichi salía en un renglón
   lateral, no había cartel ni marcador que saltara, y gol_festejo sonaba
   recién al final del partido. Ahora la explosión del gol (efectoGol) pone un
   cartel que dice GOL y quién lo hizo, hace saltar una vez el número que
   cambió, baja el tema (desde el 15/nov ya no pide gol_festejo, el acorde del final) y frena el partido (frenarJuego) hasta el saque
   del medio. El gol en contra va sobrio: cartel y freno, sin festejo ni
   tema. Movimiento suave: sin sacudida de cámara ni rebote.
   node phaser/test/gol_frena.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..");
var ok = 0, mal = 0;
function assert(c, m) { if (c) { ok++; console.log("  ✓ " + m); } else { mal++; console.log("  ✗ " + m); } }
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8").replace(/\r\n/g, "\n"); }
function cuerpo(txt, firma) {
  var i = txt.indexOf(firma);
  if (i < 0) return "";
  var ind = txt.lastIndexOf("\n", i) + 1, sangria = txt.slice(ind, i);
  var fin = txt.indexOf("\n" + sangria + "}", i);
  return txt.slice(i, fin < 0 ? undefined : fin + sangria.length + 2);
}

var BAL = JSON.parse(leer("data/balance.json"));
var MATCH = leer("scenes/match.js"), V9 = leer("scenes/escenas_v9.js");
var G = BAL.pausa_juego || {};
assert(G.gol_ms >= 3000 && G.gol_ms <= 4000, "balance.pausa_juego.gol_ms frena el gol entre 3 y 4 s (" + G.gol_ms + ")");
assert(G.gol_en_contra_ms > 0 && G.gol_en_contra_ms < G.gol_ms, "el gol en contra frena menos que el propio (" + G.gol_en_contra_ms + ")");

/* una escena de mentira que anota lo que efectoGol hace */
global.window = { PF: { display: "Press Start 2P", texto: "VT323" } };
function pieza(reg, txt) {
  var o = { txt: txt, setOrigin: function () { return o; }, setAlpha: function () { return o; }, setDepth: function () { return o; },
    destroy: function () {}, explode: function () {} };
  reg.push(o);
  return o;
}
function escena() {
  var r = { textos: [], piezas: [], tweens: [], festejo: 0, crowd: 0, sacudidas: 0, musica: [], frenos: [] };
  var s = {
    FLAGS: { e6_cine: true }, BAL: BAL, nombreRival: "Rescoldo FC",
    st: { W: 1000, H: 600, golesMio: 1, golesRival: 0, goleador: 2, ctrl: 5,
      mios: [{}, {}, { nombre: "Juan", numero: 9, esVos: false }, {}, {}, { nombre: "Otro", numero: 4 }] },
    aRender: function (x, y) { return { x: x, y: y }; },
    add: {
      particles: function () { return pieza(r.piezas); },
      rectangle: function () { return pieza(r.piezas); },
      text: function (x, y, t) { r.textos.push(t); return pieza(r.piezas, t); }
    },
    mundoLayer: { add: function () {} }, hudLayer: { add: function () {} },
    cameras: { main: { ignore: function () {} } },
    time: { delayedCall: function () {} },
    tweens: { add: function (t) { r.tweens.push(t); } },
    SFX: { festejo: function () { r.festejo++; }, crowd: function () { r.crowd++; }, golEnContra: function () {} },
    sacudir: function () { r.sacudidas++; },
    pedirMusica: function (m) { r.musica.push(m); },
    musicaDuck: function (ms) { r.musica.push("duck:" + ms); },
    frenarJuego: function (ms) { r.frenos.push(ms); },
    msV: function (x) { return x; }
  };
  return { s: s, r: r };
}
var ef = cuerpo(MATCH, "efectoGol(arcoIzquierdo) {");
assert(ef.length > 0, "match.js tiene efectoGol(arcoIzquierdo)");
var M = eval("({" + ef + "})");

/* [1] el gol propio */
var a = escena();
M.efectoGol.call(a.s, false);
var todo = a.r.textos.join(" | ");
assert(a.r.textos.some(function (t) { return /GOL/.test(t); }) && /JUAN/.test(todo), "el cartel dice GOL y quién lo hizo, con letras (" + todo + ")");
assert(/VOS 1/.test(todo) && /0 Rescoldo FC/.test(todo), "el cartel trae el marcador nuevo");
assert(a.r.frenos.length === 1 && a.r.frenos[0] === G.gol_ms, "el gol frena el partido gol_ms (" + a.r.frenos.join(",") + ")");
/* 15/nov, Rodri: "cuando se hacen goles se cambia la música". gol_festejo es
   el acorde de cierre del partido: en el gol el tema baja y no se cambia */
assert(a.r.festejo === 1 && a.r.musica.indexOf("gol_festejo") < 0 && a.r.musica.indexOf("duck:" + G.gol_ms) >= 0, "suena la tribuna una vez y el tema baja, sin el acorde de cierre (" + a.r.musica.join(",") + ")");
assert(a.r.sacudidas === 0, "sin sacudida de cámara");
var salto = a.r.tweens.filter(function (t) { return t.scale != null; });
assert(salto.length === 1 && !(t => t.repeat > 0)(salto[0]), "el número que cambió salta una sola vez");
assert(a.r.tweens.every(function (t) { return !/Back|Bounce|Elastic/.test(t.ease || "") && t.angle == null && !(t.repeat > 0); }),
  "movimiento suave: sin rebote, sin giro, sin destellos repetidos");

/* [2] el gol en contra, sobrio */
var b = escena();
M.efectoGol.call(b.s, true);
var todoB = b.r.textos.join(" | ");
assert(/GOL/.test(todoB) && /RESCOLDO FC/.test(todoB), "el gol en contra dice GOL y de quién (" + todoB + ")");
assert(b.r.frenos.length === 1 && b.r.frenos[0] === G.gol_en_contra_ms, "el gol en contra frena gol_en_contra_ms");
assert(b.r.festejo === 0 && b.r.musica.indexOf("gol_festejo") < 0 && b.r.sacudidas === 0, "sin festejo, sin gol_festejo, sin sacudida");

/* [3] el relato del saque espera a que se suelte el partido */
var fest = cuerpo(V9, "festejarGolPropio(opts) {");
assert(/self\.msV\(self\.BAL\.pausa_juego\.gol_ms\)/.test(fest), "el saque del medio se relata cuando se va el cartel (pausa_juego.gol_ms)");

/* [4] revisión jugando del 5/nov: sonó un whoosh con el cartel del gol a la vista.
   Los whoosh de match.js esperan a que se vaya el cartel (_cartelGolHasta),
   salvo el del viaje del remate, que es el cine que lleva al gol */
var whooshes = MATCH.split("\n").filter(function (l) { return /whoosh\(\)/.test(l) && !/^\s*(\/\*|\*)/.test(l); });
var sinEspera = whooshes.filter(function (l) { return l.indexOf("this._cartelGolHasta > this.time.now") < 0; });
var viaje = cuerpo(MATCH, "planoViaje() {");
assert(whooshes.length >= 5 && sinEspera.length === 1 && viaje.indexOf(sinEspera[0].trim()) >= 0,
  "los whoosh de match.js esperan al cartel del gol, salvo el del viaje del remate (" + whooshes.length + " en total, " + sinEspera.length + " sin espera)");

console.log("\ngol_frena: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
