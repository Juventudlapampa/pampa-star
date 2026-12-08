/* ============================================================================
   PAMPA STAR · LAS FIGURAS DE ACCIÓN EN 3D Y LA PRUEBA EN LA CANCHA 3D
   (scenes/figuras3d.js, scenes/prueba3d.js, el gesto de scenes/modelos3d.js)

   Pedido de Rodri (7/dic): "está mezclado el 2D con el 3D", "el arquero está
   siempre triste cuando ataja", "que los juegos de habilidad sean en 3D".

     [1] Ningún dibujo de acción queda afuera: cada pose del manifiesto que
         es una figura tiene su pose 3D.
     [2] Las poses dan giros finitos para los once huesos en todo momento.
     [3] Quien ataja termina sonriendo; quien queda en el piso, triste.
     [4] Cada gesto pinta una cara distinta.
     [5] El orden de carga y el precaché.
     [6] La prueba 3D tiene los cinco ejercicios y los llama por su nombre.
     [7] Nelda, el Tuli, Nito, el Profe y quienes relatan tienen su pinta de
         modelo (8/dic: "quiero todo 3D, desde el inicio").
     [8] La portada y los menús piden un decorado 3D (scenes/fondos3d.js).

   Corré:  node phaser/test/figuras3d.test.js
   ========================================================================== */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RAIZ = path.join(__dirname, "..", "..");
function leer(f) { return fs.readFileSync(path.join(RAIZ, f), "utf8"); }

var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

var FUENTE = leer("phaser/scenes/figuras3d.js"), PRUEBA = leer("phaser/scenes/prueba3d.js"), MODELOS = leer("phaser/scenes/modelos3d.js");
var HTML = leer("phaser/index.html"), SW = leer("phaser/sw.js");
var MANIFIESTO = JSON.parse(leer("data/poses_manifest.json")).poses;

/* figuras3d.js corre con lo mínimo: no dibuja nada, solo arma sus tablas */
var W = {
  THREE: { Vector3: function () {} },
  PampaModelos: {},
  PampaCancha3D: { prendida: function () { return true; }, hayWebGL: function () { return true; } },
  setTimeout: function () {}
};
vm.runInNewContext(FUENTE, { window: W, Math: Math, console: console });
var F3 = W.PampaFiguras3D;
assert(!!F3 && !!F3.POSES && !!F3.DE_DIBUJO, "figuras3d.js deja PampaFiguras3D con sus poses");

/* [1] las cosas que no son una persona no llevan modelo */
var OBJETOS = { pelota_vieja: 1, calden: 1, arco: 1, banco: 1, banderin: 1, arbitro_amarilla: 1 };
Object.keys(MANIFIESTO).forEach(function (id) {
  if (OBJETOS[id]) return;
  var m = F3.metaDe("pose_" + id);
  assert(!!m && !!F3.DE_DIBUJO[m.id] && !!F3.POSES[F3.DE_DIBUJO[m.id]], "el dibujo " + id + " no tiene pose 3D: quedaría dibujado en medio de los modelados");
  var j = F3.metaDe("pose_" + id + "__jugadora");
  assert(!!j && j.id === m.id, "la variante de jugadora de " + id + " tiene que dar la misma pose");
});
Object.keys(OBJETOS).forEach(function (id) {
  var m = F3.metaDe("pose_" + id);
  assert(!m || !F3.DE_DIBUJO[m.id], id + " es un objeto: no se reemplaza por un modelo");
});

/* [2] */
var HUESOS = ["cadera", "torso", "cabeza", "hombroI", "hombroD", "codoI", "codoD", "piernaI", "piernaD", "rodillaI", "rodillaD"];
Object.keys(F3.POSES).forEach(function (n) {
  var pose = F3.POSES[n];
  [0, 0.08, 0.3, 1, 5].forEach(function (t) {
    var p = pose.fn(t), bien = isFinite(p.sube);
    HUESOS.forEach(function (h) { bien = bien && Array.isArray(p[h]) && p[h].length === 3 && p[h].every(isFinite); });
    assert(bien, "la pose " + n + " en t=" + t + " no da los once huesos con números");
  });
  assert(typeof pose.giro === "number" && typeof pose.gesto === "string", "la pose " + n + " dice hacia dónde mira y con qué cara");
});

/* [3] */
assert(F3.POSES.ataja.gestoFinal === "feliz" && F3.POSES.despeje.gestoFinal === "feliz", "quien ataja o despeja termina sonriendo");
assert(F3.POSES.caido.gesto === "triste" && F3.POSES.superado.gesto === "triste", "quien queda en el piso o superado, triste");
assert(F3.POSES.ataja.arquero && F3.POSES.vuelo.arquero && F3.POSES.guardia.arquero, "las poses de quien ataja usan el cuerpo con guantes");

/* [4] cada gesto, pintado en un lienzo que anota lo que recibe */
function lienzoFalso() {
  var pintado = [], g = { fillStyle: "", fillRect: function (x, y, w, h) { pintado.push([g.fillStyle, x, y, w, h].join(",")); }, ellipse: function () { pintado.push("e" + [].join.call(arguments, ",")); } };
  ["beginPath", "fill", "strokeText", "fillText"].forEach(function (k) { g[k] = function () {}; });
  return { getContext: function () { return g; }, pintado: pintado };
}
var telas = [];
var T3 = {
  GLTFLoader: function () {}, BackSide: 1, LoopOnce: 2, NearestFilter: 3, SRGBColorSpace: "srgb",
  MeshBasicMaterial: function () {}, Color: function () { this.r = this.g = this.b = 0; },
  CanvasTexture: function (c) { this.image = c; telas.push(this); },
  AnimationMixer: function () { this.clipAction = function () { return { play: function () {}, setLoop: function () {} }; }; }
};
function nodo(nombre, malla) {
  var o = { name: nombre, isMesh: !!malla, children: [] };
  o.add = function (h) { h.parent = o; o.children.push(h); };
  o.remove = function (h) { o.children.splice(o.children.indexOf(h), 1); };
  o.traverse = function (fn) { fn(o); o.children.slice().forEach(function (h) { h.traverse(fn); }); };
  o.clone = function () { var c = nodo(nombre, malla); o.children.forEach(function (h) { c.add(h.clone()); }); return c; };
  return o;
}
var W2 = { THREE: T3, PampaMuneco: { toon: function (hex, map) { return { map: map }; } }, PF: { display: "monospace" } };
vm.runInNewContext(MODELOS, { window: W2, document: { createElement: lienzoFalso }, Math: Math, Map: Map, Promise: Promise, console: console });
var PM = W2.PampaModelos, esc = nodo("esqueleto", false);
esc.add(nodo("cuerpo", true)); esc.add(nodo("pelo_corto", true));
var juego = {};
["jugador", "jugadora", "arquero", "arquera"].forEach(function (n) { juego[n] = { escena: esc, clips: ["quieto", "correr", "patear", "festejar"].map(function (a) { return { name: a }; }) }; });
var mod = PM.crear(juego, { piel: "#e9b58c", pelo: "#1c1613", numero: 1, arquero: true });
var vistas = {};
["feliz", "esfuerzo", "triste", "grito", "neutro"].forEach(function (g) {
  var antes = mod.tela.image.pintado.length;
  PM.gesto(mod, g);
  var trazo = mod.tela.image.pintado.slice(antes).join("|");
  assert(g === "neutro" ? true : trazo.length > 0, "el gesto " + g + " repinta la cara");
  if (trazo) { assert(!vistas[trazo], "el gesto " + g + " pinta lo mismo que " + vistas[trazo]); vistas[trazo] = g; }
});
assert(mod.gesto === "neutro", "el modelo recuerda qué gesto tiene");

/* [5] */
function pos(s) { return HTML.indexOf('src="' + s + '"'); }
assert(pos("scenes/figuras3d.js") > pos("scenes/modelos3d.js") && pos("scenes/modelos3d.js") > 0, "figuras3d.js va después de modelos3d.js");
assert(pos("scenes/figuras3d.js") > pos("scenes/cancha3d.js") && pos("scenes/figuras3d.js") > pos("scenes/definicion_ui.js") && pos("scenes/figuras3d.js") > pos("scenes/editor.js"), "figuras3d.js envuelve funciones del partido y del editor: va después de ellos");
assert(pos("scenes/prueba3d.js") > pos("scenes/figuras3d.js") && pos("scenes/prueba3d.js") > pos("scenes/prueba_ui.js"), "prueba3d.js va después de prueba_ui.js y de figuras3d.js");
assert(SW.indexOf('"./scenes/figuras3d.js"') >= 0 && SW.indexOf('"./scenes/prueba3d.js"') >= 0, "el precaché lleva los dos archivos nuevos");

/* [6] */
var PR = require(path.join(RAIZ, "phaser/logic/prueba.js"));
PR.EJERCICIOS.forEach(function (e) {
  assert(PRUEBA.indexOf("prueba3D_" + e + ": function") > 0, "falta el ejercicio 3D " + e);
  assert(PRUEBA.indexOf("this.prueba3D_" + e + "(E)") > 0, "el ejercicio 3D " + e + " no se llama por su nombre");
});
assert(/PR\.estrellasDe\(valor, B\[id\]\.umbrales, id === "gambeta"\)/.test(PRUEBA), "las estrellas de la prueba 3D salen de los mismos umbrales");
assert(/return ejercicioViejo\.apply\(this, arguments\);/.test(PRUEBA), "sin 3D queda la prueba dibujada");

/* [7] quienes no juegan: cada retrato con nombre que el juego carga tiene su
   pinta de modelo. Un personaje nuevo sin pinta quedaría dibujado entre los
   modelados */
var RETRATOS = JSON.parse(leer("data/portraits_manifest.json"));
RETRATOS.personajes.filter(function (p) { return p.cargar !== false; }).forEach(function (p) {
  var m = F3.metaDe("personaje_" + p.id);
  assert(!!m && m.busto && m.personaje === p.id && !!F3.PERSONAJES[p.id], "el retrato de " + p.id + " no tiene pinta 3D");
});
Object.keys(RETRATOS.relator.caras).forEach(function (id) {
  var m = F3.metaDe("relatores:" + id);
  assert(!!m && m.busto && m.personaje === id, "quien relata (" + id + ") no tiene pinta 3D");
});
Object.keys(RETRATOS.relator.retratos).filter(function (id) { return id[0] !== "_"; }).forEach(function (id) {
  var m = F3.metaDe("relator_" + id);
  assert(!!m && m.busto && m.personaje === id, "el retrato propio de " + id + " no tiene pinta 3D");
});
Object.keys(F3.PERSONAJES).forEach(function (id) {
  var o = F3.pintaDePersonaje(id);
  assert(/^#[0-9a-f]{6}$/.test(o.piel) && /^#[0-9a-f]{6}$/.test(o.pelo) && !!o.ropa && /^#[0-9a-f]{6}$/.test(o.ropa.camiseta) && o.numero === null, "la pinta de " + id + " trae piel, pelo y ropa de calle, sin número");
});
assert(MODELOS.indexOf("accesorio(huesos.cabeza, a)") > 0 && MODELOS.indexOf('a.tipo === "gorra"') > 0,"el Profe lleva su gorra: modelos3d.js arma los accesorios de la cabeza");

/* [8] los fondos: la portada y las vistas del Master piden un decorado 3D */
var FONDOS = leer("phaser/scenes/fondos3d.js"), SETS = leer("phaser/scenes/sets3d.js");
assert(pos("scenes/fondos3d.js") > pos("scenes/sets3d.js") && pos("scenes/sets3d.js") > pos("scenes/prueba3d.js"), "fondos3d.js va después de sets3d.js y de prueba3d.js");
assert(SW.indexOf('"./scenes/fondos3d.js"') >= 0, "el precaché lleva fondos3d.js");
var ESTILOS = JSON.parse(leer("phaser/data/balance.json")).estilo_por_vista.vistas;
["titulo.vistaMenu", "titulo.vistaOpciones", "master.vistaPrueba", "master.vistaFichada"].forEach(function (v) {
  assert(!!ESTILOS[v] && FONDOS.indexOf('"' + v + '"') > 0, "la vista " + v + " no tiene decorado 3D");
});
assert(SETS.indexOf("this.portada()") > 0 && SETS.indexOf("this.practica()") > 0 && FONDOS.indexOf("Decorado.prototype.portada = function") > 0 && FONDOS.indexOf("Decorado.prototype.practica = function") > 0,"los decorados nuevos se arman llamándolos por su nombre");

console.log((mal ? "✗" : "✓") + " figuras3d: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
