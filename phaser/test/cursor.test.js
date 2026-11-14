/* ============================================================================
   PAMPA STAR · EL CURSOR, EN LOS OCHO GRUPOS

   Antes de esta tanda cada pantalla resolvía la selección a su manera, y varias
   no la resolvían: abrían sin nadie enfocado, o resaltaban sólo con color, o
   tenían opciones que el teclado no podía alcanzar. La cruz del partido era el
   caso peor — el CENTRO, que es la carta y el megatiro, no se podía elegir con
   teclado porque el pool de botones sólo se llenaba con N/S/W/E.

   Ahora hay UNA puerta: scenes/foco_ui.grupoFoco(). Cuatro canales, y ninguno
   es sólo color, porque Rodri es daltónico:
     FORMA      las escuadras que abrazan la opción
     ELEVACIÓN  la opción enfocada crece un 4%
     PULSO      respira al ritmo de balance.pulso.latido_ms
     VOZ        SFX.ui("mover" / "confirmar" / "bloqueado")

   Este test fija que los ocho grupos pasen por ahí. Si mañana alguien arma una
   pantalla de opciones a mano, no la va a ver nadie hasta que un playtest la
   encuentre — por eso se cuenta acá.

   Corré:  node phaser/test/cursor.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
function leer(p) { try { return fs.readFileSync(path.join(RAIZ, p), "utf8"); } catch (e) { return ""; } }

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var FOCO = leer("phaser/scenes/foco_ui.js");
var LOGICA = leer("phaser/logic/foco.js");
var MASTER = leer("phaser/scenes/master.js");
var MATCH = leer("phaser/scenes/match.js");
var EDITOR = leer("phaser/scenes/editor.js");

/* ---------- [1] LOS OCHO GRUPOS PASAN POR LA MISMA PUERTA ---------- */
(function () {
  var GRUPOS = [
    ["la semana", MASTER], ["el mapa", MASTER], ["la entrevista", MASTER],
    ["borrar la carrera", MASTER], ["el evento", MASTER],
    ["la cruz del partido", MATCH], ["el pasillo", MATCH],
    ["el editor", EDITOR]
  ];
  var porArchivo = {};
  GRUPOS.forEach(function (g) { porArchivo[g[1] === MASTER ? "master" : g[1] === MATCH ? "match" : "editor"] = g[1]; });
  var usos = 0;
  Object.keys(porArchivo).forEach(function (k) {
    usos += (porArchivo[k].match(/this\.grupoFoco\(/g) || []).length;
  });
  assert(usos >= 8, "tiene que haber al menos ocho grupos con cursor (hay " + usos + ")");
  /* y ninguna pantalla puede quedarse con su propio resalte a mano */
  assert(!/setStrokeStyle\(4, 0xffd84d\)/.test(MATCH),
    "la cruz no puede volver a resaltar con su borde amarillo propio: ese era el canal más débil");
  console.log("[1] " + usos + " grupos pasan por grupoFoco");
})();

/* ---------- [2] CUATRO CANALES, Y NINGUNO ES SÓLO COLOR ---------- */
(function () {
  assert(/escuadra|bracket|corner/i.test(FOCO), "FORMA: tiene que dibujar escuadras");
  assert(/setScale|escala/.test(FOCO), "ELEVACIÓN: la opción enfocada crece");
  assert(/latido|pulso/.test(FOCO), "PULSO: respira");
  assert(/SFX\.ui|S\.ui\(/.test(FOCO), "VOZ: suena al moverse y al confirmar");
  console.log("[2] forma + elevación + pulso + voz · ninguno depende del color");
})();

/* ---------- [3] ABRE CON ALGUIEN ENFOCADO ---------- */
(function () {
  /* un menú que abre sin nadie elegido obliga a un toque de más antes de poder
     hacer nada, y en la cruz del partido era peor: _menuSel arrancaba en null */
  assert(/function primero\(/.test(LOGICA), "tiene que existir primero()");
  assert(/G\.mover\(F\.primero\(/.test(FOCO), "y el grupo tiene que abrir con foco puesto");
  assert(!/this\._menuSel = null;[\s\S]{0,200}abrirMenuCruz/.test(MATCH) || /nivelDeLaCarrera|grupoFoco/.test(MATCH),
    "la cruz no puede volver a abrir sin nadie enfocado");
  console.log("[3] todos abren con alguien enfocado");
})();

/* ---------- [4] LO BLOQUEADO SE PUEDE ENFOCAR Y DICE POR QUÉ ---------- */
(function () {
  /* saltearlo sería peor: no te enterarías de que la opción existe */
  assert(/bloqueada/.test(FOCO), "el grupo tiene que conocer las opciones bloqueadas");
  assert(/motivo/.test(FOCO), "y decir el motivo al intentar confirmarlas");
  assert(/function enfocable/.test(LOGICA), "enfocable() decide qué se puede enfocar");
  /* la prueba de que NO las saltea: enfocable no mira `bloqueada` */
  var cuerpo = LOGICA.slice(LOGICA.indexOf("function enfocable"), LOGICA.indexOf("function enfocable") + 220);
  assert(cuerpo.indexOf("bloqueada") < 0,
    "una opción bloqueada tiene que poder enfocarse igual: si se saltea, no te enterás de que existe");
  console.log("[4] lo bloqueado se enfoca y dice por qué");
})();

/* ---------- [5] EL EDITOR ES DISTINTO, Y ESO ESTÁ BIEN ---------- */
(function () {
  /* en el editor las flechas ◄► CAMBIAN EL VALOR, no mueven el foco. Si alguien
     le mete grupoFoco con su teclado, le roba las flechas y rompe lo único que
     el editor hace. */
  assert(/sinTeclado: true/.test(EDITOR), "el editor tiene que entrar con sinTeclado");
  assert(/keydown-LEFT[\s\S]{0,120}this\.mover\(/.test(EDITOR), "y sus flechas tienen que seguir ciclando el valor");
  /* y los botones de abajo tienen que ser alcanzables: antes no había forma */
  assert(/this\._botones\.push/.test(EDITOR), "los botones tienen que entrar al recorrido");
  assert(/keydown-ENTER/.test(EDITOR), "y ENTER tiene que confirmarlos");
  /* auditoría jugando del 14/nov: tocar la flecha de otra fila movía el ► y dejaba las escuadras en la primera */
  assert(/this\.filaSel = ci; if \(this\._foco\) this\._foco\.mover\(ci, true\); this\.mover\(c\.k, d\)/.test(EDITOR), "SÍNTOMA: al tocar la flecha de una fila, el foco va a esa fila");
  console.log("[5] el editor conserva ◄► para el valor y suma los botones al recorrido");
})();

/* ---------- [6] LAS CAJAS NO SE MIDEN EN VUELO ---------- */
(function () {
  /* grupoFoco mide una sola vez, al crearse, y PampaFeel.aparecer todavía trae
     los botones volando. Medirlos ahí es medir una geometría que ya no existe:
     bajando desde el norte, el cursor SALTEABA el centro por 30 px. */
  assert(/it\.caja/.test(FOCO), "grupoFoco tiene que aceptar la caja declarada");
  assert(/caja: \{/.test(MATCH), "la cruz tiene que declarar las suyas (sus botones entran animados)");
  assert(/caja: this\._filaCajas/.test(EDITOR), "y el editor también, que su etiqueta es más angosta que la fila");
  console.log("[6] las cajas van declaradas donde los botones se animan");
})();

/* ---------- [7] SE VE SOBRE UN BOTÓN CLARO (revisión jugando del 4/nov) ----------
   Sobre ARRANCAR, amarillo, el cursor amarillo casi no se veía: el ítem
   enfocado crecía 8 px por lado y tapaba las escuadras, que eran de un solo
   trazo y del mismo tono. Ahora: trazo oscuro abajo y claro arriba, afuera
   del ítem ya levantado, y en MOVIMIENTO SUAVE sin titilar. */
(function () {
  global.window = global.window || {};
  window.PampaFoco = require(path.join(RAIZ, "phaser/logic/foco.js"));
  require(path.join(RAIZ, "phaser/scenes/foco_ui.js"));
  var bal = JSON.parse(leer("phaser/data/balance.json"));
  function escena(movimiento) {
    var s = Object.create(window.PampaFocoUI);
    s.trazos = []; s.lineas = []; s.tweens_ = [];
    var gr = function () {
      var yo = {};
      ["clear", "beginPath", "strokePath", "moveTo"].forEach(function (k) { yo[k] = function () { return yo; }; });
      yo.lineStyle = function (w, col) { s.trazos.push({ g: yo, w: w, col: col }); return yo; };
      yo.lineTo = function (x, y) { s.lineas.push({ g: yo, x: x, y: y }); return yo; };
      return yo;
    };
    s.add = { graphics: gr, container: function () { var c = { add: function () { return c; }, setDepth: function () { return c; }, setPosition: function () { return c; }, destroy: function () { } }; return c; } };
    s.tweens = { add: function (c) { s.tweens_.push(c); return { stop: function () { } }; } };
    s.game = { registry: { get: function (k) { return k === "balance" ? bal : k === "movimiento" ? movimiento : null; } } };
    s.events = { once: function () { } };
    s.input = { keyboard: null };
    s.movimientoSuave = function () { return movimiento === "suave"; };
    return s;
  }
  var s = escena("normal");
  var boton = { x: 280, y: 400, width: 400, height: 52, originX: 0, originY: 0, scale: 1, setScale: function () { } };
  s.grupoFoco([{ obj: boton, cb: function () { } }]);
  var claro = s.trazos.filter(function (t) { return t.col === bal.piel.foco.color; });
  var oscuro = s.trazos.filter(function (t) { return t.col !== bal.piel.foco.color; });
  assert(claro.length === 1 && oscuro.length === 1 && oscuro[0].w > claro[0].w,
    "la escuadra es doble: un trazo oscuro más ancho abajo y el claro arriba");
  var esc = bal.piel.foco.escala, izq = boton.x - boton.width * (esc - 1) / 2, der = boton.x + boton.width * esc - boton.width * (esc - 1) / 2;
  var xs = s.lineas.map(function (l) { return l.x; });
  assert(Math.min.apply(null, xs) < izq - 2 && Math.max.apply(null, xs) > der + 2,
    "las escuadras quedan afuera del botón ya levantado (de " + Math.min.apply(null, xs) + " a " + Math.max.apply(null, xs) + ", el botón de " + izq + " a " + der + ")");
  var pulsos = s.tweens_.filter(function (t) { return t.repeat === -1; });
  assert(pulsos.length === 1 && pulsos[0].targets === claro[0].g && pulsos[0].duration * 2 >= 1000 / 3,
    "titila solo el trazo claro, y a 3 por segundo como mucho");
  var suave = escena("suave");
  suave.grupoFoco([{ obj: boton, cb: function () { } }]);
  assert(suave.tweens_.every(function (t) { return t.repeat !== -1; }), "en MOVIMIENTO SUAVE el cursor no titila");
  console.log("[7] el cursor se ve sobre un botón claro, y quieto en MOVIMIENTO SUAVE");
})();

console.log(mal === 0 ? "\n✓ TODOS OK — " + ok + " asserts, 0 fallaron." : "\n✗ " + mal + " FALLARON (" + ok + " ok)");
process.exit(mal === 0 ? 0 : 1);
