/* ============================================================================
   PAMPA STAR · EL SÚPER TIRO TAPADO EN EL DUELO (quinta auditoría del 7/nov,
   brecha 3)

   Visto jugando: SÚPER TIRO con un defensor al cruce, el defensor ganó el
   duelo y salió "¡TE LO TAPARON!", igual que un tiro común, y la carga pasó
   de "quedan 2" a "quedan 1" sin haber pateado. El botón no decía su % ni
   que el BLOQUEO le gana.

   Decisión (no hay test ni pedido de Rodri que fije cuándo se gasta): la
   carga se gasta cuando el súper tiro sale de verdad. Si te lo tapan en el
   duelo, o el bloqueo es falta, no pateaste y la carga queda. El aguante ya
   no se gastaba en el duelo perdido (resolverDuelo va con costo 0: se cobra
   en el remate, partido.js); [2] lo deja fijado.

     [1] con un defensor al cruce, el botón dice su % real (chanceDuelo del
         tiro, el mismo de TIRO) y que el BLOQUEO lo tapa; sin marca, no hay %
     [2] perderlo en el duelo: la carga queda, el aguante queda, el cartel
         nombra el súper tiro y dice que la carga sigue, y suena la hinchada
     [3] ganarlo: ahí sí se gasta la carga y sale el cine
     [4] tapado porque te leyeron por repetir: un solo cartel con "¡TE VIERON
         VENIR!" y que la carga queda, con el sonido del súper tiro tapado

   Corré:  node phaser/test/super_tiro_tapado.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var PM = require("./_partido_de_mentira.js");
var BAL = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "balance.json"), "utf8"));

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var MEGA = { id: "super", n: "Súper tiro", aguante: 450, grito: "¡GOLAZO!", sub: "juntás todo" };

function escena() {
  var E = PM.escena({
    logicaAntes: ["phaser/logic/duel.js", "phaser/logic/lectura.js"],
    logica: ["phaser/logic/cartas.js", "phaser/logic/jugadon.js", "phaser/logic/piel.js", "phaser/logic/tiro.js"],
    mixins: ["phaser/scenes/cartas_ui.js", "phaser/scenes/jugadon_ui.js", "phaser/scenes/toque_ui.js", "phaser/scenes/frente_ui.js", "phaser/scenes/escenas_v9.js"]
  });
  var s = E.s, st = s.st, W = E.W;
  W.PF = { texto: BAL.tipografia.texto, display: BAL.tipografia.display };
  W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.materializarDuelo = function () { };
  s.avisarSiTeEstudian = function () { };
  s.hayEscenas = function () { return true; };
  s.megaDisponible = function () { return MEGA; };
  s.cobrarFalta = function () { return false; };
  var vio = { cruz: null, bloqueo: [], cine: [], sfx: [] };
  s.abrirMenuCruz = function (c) { vio.cruz = c; };
  s.escenaDelBloqueo = function (j, c) { if (c.previo) c.previo(); vio.bloqueo.push(c); };
  s.cutInEspecial = function (a, b, cb) { cb(); };
  s.entrarToque = function (cb) { cb(null); };
  s.dispararConCine = function (m) { vio.cine.push(m); };
  ["afuera", "choque", "kick", "crowd"].forEach(function (k) { s.SFX[k] = function () { vio.sfx.push(k); }; });
  var i = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  st.ctrl = i; st.posesion = "mia"; st.mios[i].esVos = true; st.mios[i].aguante = 1000; st.mios[i].x = 900; st.mios[i].y = st.H / 2;
  s._nivelCarrera = 1;
  return { E: E, s: s, st: st, W: W, vio: vio };
}
function botonSuper(K) {
  var c = K.vio.cruz.centro;
  if (!c) return null;
  if (c.superTiro) return c;
  /* con otro especial a mano, el súper tiro va en la grilla de ★ ESPECIAL */
  c.cb();
  return (K.vio.cruz.lista || []).find(function (o) { return o.superTiro; }) || null;
}

/* [1] */
(function () {
  var K = escena();
  K.s.abrirMenuAtaque(1, false);
  var b = botonSuper(K);
  assert(!!b, "[1] control: con la carga y de frente al arco se ofrece el súper tiro");
  if (!b) return;
  var tir = K.W.PampaPartido.accionesAtaque(K.st).find(function (a) { return a.id === "tiro"; });
  var pct = Math.round(100 * K.W.PampaPartido.chanceDuelo(K.st, { accion: "tiro", poder: tir.poder, bonusRival: 0 }).chance);
  assert(b.sub.indexOf(pct + "%") >= 0, "[1] SÍNTOMA DEL BOTÓN SIN %: el súper tiro dice su % real del duelo (" + pct + "%): \"" + b.sub + "\"");
  assert(/BLOQUEO/.test(b.sub), "[1] y avisa que el BLOQUEO lo tapa: \"" + b.sub + "\"");
  assert(/quedan 2/.test(b.sub) && /450 aguante/.test(b.sub), "[1] sigue diciendo cuántas quedan y lo que cuesta");
  /* encajarTexto corta desde el último " · ": en el botón del centro (180 de
     ancho) lo primero que queda es lo que va adelante (la lectura del rival, si
     hay, va antes: legibilidad_partido.test.js) */
  assert(b.sub.indexOf(pct + "%") < b.sub.indexOf("quedan") && b.sub.indexOf("BLOQUEO") < b.sub.indexOf("quedan"), "[1] el riesgo va primero, para que no lo corte el ancho: (" + b.sub + ")");
  var L = escena();
  L.s.abrirMenuAtaque(null, true);
  var bl = botonSuper(L);
  assert(bl && !/%/.test(bl.sub) && !/BLOQUEO/.test(bl.sub), "[1] sin marca no hay duelo que mostrar (" + (bl && bl.sub) + ")");
})();
console.log("[1] el botón dice su riesgo");

/* [2] */
(function () {
  var K = escena();
  K.s.abrirMenuAtaque(1, false);
  var b = botonSuper(K);
  if (!b) { assert(false, "[2] (sin botón)"); return; }
  K.W.PampaPartido.resolverDuelo = function () { return { win: false, matriz: "otra", repetida: false, chancePct: 60, roll: 0.9, accionRival: "bloqueo" }; };
  K.W.PampaPartido.perderPelota = function () { };
  var ag = K.st.mios[K.st.ctrl].aguante;
  b.cb();
  var F = K.s.jugadonFichas();
  assert(F.tiros === 2, "[2] SÍNTOMA DE 'QUEDAN 2' A 'QUEDAN 1' SIN PATEAR: tapado en el duelo, la carga queda (" + F.tiros + ")");
  assert(K.st.mios[K.st.ctrl].aguante === ag, "[2] y el aguante también (" + ag + " → " + K.st.mios[K.st.ctrl].aguante + ")");
  var c = K.vio.bloqueo[0] || {};
  assert(/SÚPER TIRO/.test(c.titulo || ""), "[2] el cartel nombra el súper tiro: \"" + c.titulo + "\"");
  assert(/quedan 2/.test(c.sub || ""), "[2] y dice que la carga sigue: \"" + c.sub + "\"");
  assert(K.vio.sfx.indexOf("afuera") >= 0, "[2] suena la hinchada (" + K.vio.sfx.join(",") + ")");
  assert(K.vio.cine.length === 0, "[2] no sale el remate");
})();
console.log("[2] tapado en el duelo, la carga queda");

/* [3] */
(function () {
  var K = escena();
  K.s.abrirMenuAtaque(1, false);
  var b = botonSuper(K);
  if (!b) { assert(false, "[3] (sin botón)"); return; }
  K.W.PampaPartido.resolverDuelo = function () { return { win: true, matriz: "zafaste", repetida: false, chancePct: 60, roll: 0.1, accionRival: "quite" }; };
  b.cb();
  assert(K.s.jugadonFichas().tiros === 1 && K.vio.cine.length === 1 && K.vio.cine[0] === MEGA, "[3] ganado el duelo, se gasta la carga y sale el cine (quedan " + K.s.jugadonFichas().tiros + ", cine " + K.vio.cine.length + ")");
  var L = escena();
  L.s.abrirMenuAtaque(null, true);
  botonSuper(L).cb();
  assert(L.s.jugadonFichas().tiros === 1 && L.vio.cine.length === 1, "[3] sin marca, sale y se gasta");
})();
console.log("[3] cuando sale, se gasta");

/* [4] pendiente del 7/nov: si te lo tapan porque venías repitiendo (la IA te
   leyó, logic/lectura.js), siTeTienenVisto pisaba el cartel entero con "¡TE
   VIERON VENIR!" y se perdía que la carga queda. Tiene que decir las dos
   cosas en UN cartel, y sonar como el súper tiro tapado. */
(function () {
  var K = escena();
  var carteles = [];
  K.s.mostrarResolucion = function (t) { carteles.push(t); };
  K.s.abrirMenuAtaque(1, false);
  var b = botonSuper(K);
  if (!b) { assert(false, "[4] (sin botón)"); return; }
  K.W.PampaPartido.resolverDuelo = function () { return { win: false, matriz: "leyeron", repetida: true, chancePct: 60, roll: 0.9, accionRival: "bloqueo" }; };
  K.W.PampaPartido.perderPelota = function () { };
  b.cb();
  assert(K.s.jugadonFichas().tiros === 2, "[4] leído por repetir, la carga queda (" + K.s.jugadonFichas().tiros + ")");
  var c = K.vio.bloqueo[0] || {};
  var todo = (c.titulo || "") + " / " + (c.sub || "");
  assert(/TE VIERON VENIR/.test(todo) && /siempre lo mismo/.test(todo), "[4] el cartel dice que te leyeron por repetir: \"" + todo + "\"");
  assert(/carga queda/.test(c.sub || "") && /quedan 2/.test(c.sub || ""), "[4] SÍNTOMA DEL PENDIENTE: el mismo cartel dice que la carga queda: \"" + todo + "\"");
  assert(/súper tiro/i.test(todo), "[4] y nombra el súper tiro: \"" + todo + "\"");
  assert(K.vio.bloqueo.length === 1 && carteles.length === 0, "[4] un solo cartel, nada encima (escenas " + K.vio.bloqueo.length + ", carteles " + carteles.length + ")");
  assert(K.vio.sfx.indexOf("afuera") >= 0, "[4] suena como el súper tiro tapado (" + K.vio.sfx.join(",") + ")");
  assert(K.vio.cine.length === 0, "[4] no sale el remate");
})();
console.log("[4] leído por repetir: te vieron venir y la carga queda");

console.log((mal ? "✗" : "✓") + " super_tiro_tapado: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
