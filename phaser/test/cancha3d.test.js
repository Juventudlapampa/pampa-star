/* ============================================================================
   PAMPA STAR · LA CANCHA 3D (scenes/mundo3d.js y scenes/cancha3d.js)

   Nov 2026: la escena de arriba del partido pasa a 3D. Lo que este test
   vigila es lo que no se ve en una captura:

   [1] el orden de carga: three.min.js después de Phaser y antes de todo, y
       cancha3d.js después de los planos que envuelve (match, escenas_v9,
       cine_arte, toma_remate). Cargado antes, envolvía funciones que todavía
       no existían y el 3D no aparecía nunca, sin error.
   [2] sin WebGL (o con la opción apagada) el partido es el de siempre: cada
       plano pide su pintura, el panel se arma igual y la tribuna ilustrada
       del pueblo sigue apareciendo.
   [3] al irse del partido se suelta todo: el mundo (geometrías, texturas,
       el contexto WebGL), la textura de Phaser y el latido por cuadro. Si
       no, cada partido dejaba un contexto WebGL vivo y el teléfono corta
       el dibujo al cuarto o quinto.
   [4] el peso: three.min.js no puede pasar de 800 KB.

   Corré:  node phaser/test/cancha3d.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8"); }

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

/* [1] el orden de carga */
var IDX = leer("phaser/index.html");
function pos(src) { return IDX.indexOf('<script src="' + src + '"></script>'); }
assert(pos("vendor/three.min.js") > pos("vendor/phaser.min.js") && pos("vendor/phaser.min.js") >= 0, "three.min.js va después de Phaser");
assert(pos("vendor/three.min.js") < pos("scenes/match.js"), "three.min.js va antes de las escenas");
["scenes/match.js", "scenes/escenas_v9.js", "scenes/cine_arte.js", "scenes/toma_remate.js"].forEach(function (f) {
  assert(pos("scenes/cancha3d.js") > pos(f) && pos(f) >= 0, "cancha3d.js se carga después de " + f + " (envuelve lo que define)");
});
/* nov 2026 · los muñecos y el barrio de la semana: después del mundo y de
   la escena del Master que envuelven, y en el PRECACHE */
assert(pos("scenes/muneco3d.js") > pos("scenes/mundo3d.js") && pos("scenes/barrio3d.js") > pos("scenes/muneco3d.js"), "muneco3d.js va después de mundo3d.js y barrio3d.js después de los dos");
assert(pos("scenes/barrio3d.js") > pos("scenes/master.js") && pos("scenes/master.js") >= 0, "barrio3d.js se carga después de master.js (envuelve vistaSemanaCuatro)");
var BARRIO = leer("phaser/scenes/barrio3d.js");
assert(!/enLaCancha\(|elegirCuatro\(|cerrarSemanaCuatro\(/.test(BARRIO.replace(/S\.enLaCancha\(this\.save, el, cfg\)/, "")), "el barrio no hace cuentas de la semana: elige con ponerCuatro y juega con cerrarSemana, los de las tarjetas");
assert(/this\.ponerCuatro\(/.test(BARRIO) && /this\.cerrarSemana\(/.test(BARRIO), "y los llama");
var SW = leer("phaser/sw.js");
assert(SW.indexOf('"./scenes/muneco3d.js"') >= 0 && SW.indexOf('"./scenes/barrio3d.js"') >= 0 && SW.indexOf('"./scenes/sets3d.js"') >= 0, "los archivos nuevos de la vida están en el PRECACHE");
assert(pos("scenes/sets3d.js") > pos("scenes/barrio3d.js") && pos("scenes/sets3d.js") > pos("scenes/piel_ui.js"), "sets3d.js va al final: envuelve fondoDeEstilo (piel_ui.js) y vaciarVista");
assert(pos("scenes/mundo3d.js") > pos("vendor/three.min.js") && pos("scenes/mundo3d.js") < pos("scenes/cancha3d.js"), "el mundo (mundo3d.js) se carga antes del mixin que lo usa");
assert(["./vendor/three.min.js", "./scenes/mundo3d.js", "./scenes/cancha3d.js"].every(function (f) { return SW.indexOf('"' + f + '"') >= 0; }), "los tres archivos nuevos están en el PRECACHE: el juego instalado anda sin internet");

/* [2] y [3]: el mixin sobre una escena de mentira, en un aparato sin WebGL */
function cargar(conWebGL) {
  var llamadas = [];
  function PampaMatch() {}
  PampaMatch.prototype = {
    fondoCine: function (tipo) { llamadas.push("pintura:" + tipo); return true; },
    buildPanelEscena: function () { llamadas.push("panel"); },
    modoLateralVisible: function (v) { llamadas.push("lateral:" + v); },
    ambienteEsPueblo: function () { return true; },
    hinchadaEstalla: function (s) { llamadas.push("estalla:" + s); }
  };
  var guardado = {};
  var win = {
    THREE: {},
    PampaMatch: PampaMatch,
    WebGLRenderingContext: conWebGL ? function () {} : undefined,
    localStorage: { getItem: function (k) { return k in guardado ? guardado[k] : null; }, setItem: function (k, v) { guardado[k] = String(v); } }
  };
  var doc = { createElement: function () { return { getContext: function () { return conWebGL ? {} : null; } }; } };
  var ctx = { window: win, document: doc, console: console, Image: function () {}, Math: Math };
  vm.createContext(ctx);
  vm.runInContext(leer("phaser/scenes/mundo3d.js"), ctx);
  vm.runInContext(leer("phaser/scenes/cancha3d.js"), ctx);
  return { win: win, P: PampaMatch.prototype, llamadas: llamadas, guardado: guardado };
}

var A = cargar(false);
assert(A.win.PampaCancha3D && A.win.PampaCancha3D.hayWebGL() === false, "sin WebGL el módulo lo dice y no rompe");
var esc = Object.create(A.P);
esc.BAL = { flags: {} };
assert(esc.usaCancha3D() === false, "sin WebGL el partido no pide la cancha 3D");
esc.fondoCine("escena", {});
esc.fondoCine("arco", { arco: {} });
assert(A.llamadas.join(",") === "pintura:escena,pintura:arco", "sin WebGL cada plano pide su pintura de siempre (" + A.llamadas.join(",") + ")");
esc.buildPanelEscena();
assert(A.llamadas.indexOf("panel") >= 0 && !esc.panel3d, "el panel se arma igual, sin imagen 3D encima");
assert(esc.ambienteEsPueblo() === true, "y la tribuna ilustrada del pueblo sigue apareciendo");

var B = cargar(true);
var esc2 = Object.create(B.P);
esc2.BAL = { flags: { cancha3d: false } };
assert(esc2.usaCancha3D() === false, "con balance.flags.cancha3d en false no hay 3D aunque haya WebGL");
esc2.BAL = { flags: {} };
B.win.PampaCancha3D.guardar(false);
assert(B.guardado.pampa_cancha3d === "0" && esc2.usaCancha3D() === false, "con la opción apagada (pampa_cancha3d = 0) tampoco");
B.win.PampaCancha3D.guardar(true);
assert(esc2.usaCancha3D() === true, "prendida y con WebGL, sí");

/* [3] soltar: un mundo de mentira que cuenta lo que se libera */
var liberado = 0, removida = null, apagados = [];
var esc3 = Object.create(B.P);
esc3._c3d = { key: "cancha3d", mundo: { liberar: function () { liberado++; } } };
esc3.panel3d = { scene: {}, destroy: function () { apagados.push("panel3d"); } };
esc3.cineFondo = { scene: {}, texture: { key: "cancha3d" }, setTexture: function () { apagados.push("cineFondo"); return this; }, setVisible: function () { return this; } };
esc3.textures = { exists: function () { return true; }, remove: function (k) { removida = k; } };
esc3.events = { off: function (ev) { apagados.push("off:" + ev); } };
B.win.PampaCancha3D.vivos = 1;
esc3.soltarCancha3D();
assert(liberado === 1, "al irse, el mundo se libera (geometrías, texturas y contexto WebGL)");
assert(removida === "cancha3d", "y la textura de Phaser se saca del administrador");
assert(apagados.indexOf("off:postupdate") >= 0, "y el latido por cuadro se desengancha");
assert(apagados.indexOf("panel3d") >= 0 && apagados.indexOf("cineFondo") >= 0, "el panel y el fondo del cine sueltan la imagen 3D");
assert(esc3._c3d === null && B.win.PampaCancha3D.vivos === 0, "y no queda ningún mundo vivo");
esc3.soltarCancha3D();
assert(liberado === 1, "soltar dos veces no libera dos veces (shutdown y destroy llegan los dos)");

/* en el shutdown de Phaser las imágenes llegan ya destruidas (sin escena):
   soltar no las toca. Antes, setTexture sobre el fondo destruido tiraba
   "Cannot read properties of undefined (reading 'sys')" al salir */
var esc5 = Object.create(B.P), tocado = false;
esc5._c3d = { key: "cancha3d", mundo: { liberar: function () {} } };
esc5.panel3d = { destroy: function () { tocado = true; } };
esc5.cineFondo = { texture: { key: "cancha3d" }, setTexture: function () { tocado = true; return this; } };
esc5.textures = { exists: function () { return false; } };
esc5.events = { off: function () {} };
var tiro = null;
try { esc5.soltarCancha3D(); } catch (e) { tiro = e; }
assert(!tiro && !tocado && esc5._c3d === null && esc5.panel3d === null, "con las imágenes ya destruidas, soltar no las toca y no tira error");

/* el estallido del gol sigue pasando por la hinchada de siempre */
var esc4 = Object.create(B.P);
esc4.hinchadaEstalla(1);
assert(B.llamadas.indexOf("estalla:1") >= 0, "el gol propio sigue haciendo estallar la hinchada del panel");

/* [4] el peso */
var peso = fs.statSync(path.join(RAIZ, "phaser/vendor/three.min.js")).size;
assert(peso < 800 * 1024, "three.min.js pesa " + Math.round(peso / 1024) + " KB (tope 800 KB)");

console.log((mal ? "✗" : "✓") + " cancha3d: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
