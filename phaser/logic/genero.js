/* ============================================================================
   PAMPA STAR · phaser/logic/genero.js — JUGADOR O JUGADORA (4/nov)

   Pedido de Rodri: que el juego llegue "al corazón del jugador o la jugadora
   que juega". La pinta (scenes/editor.js) deja elegir JUGADOR o JUGADORA y
   la carrera lo guarda en save.genero (logic/save_master.js: una carrera de
   antes, armada con las poses de varón, queda como "jugador").

   LOS MARCADORES. Un texto de data que habla de vos en tercera persona lleva
   las dos formas entre llaves, separadas por una barra vertical: primero la
   de jugador y después la de jugadora.
       "{el|la} que aprendió en el potrero"    "cansad{o|a}"    "de{l| la} crack"
   La palabra masculina entera nunca va adentro de la llave ({cansado|cansada})
   porque phaser/test/lenguaje.test.js la lee y la marca: va de sufijo. Una
   llave sin barra ({pueblo}, {club}, {goleador}) es otro marcador y no se toca.
   Donde la frase se puede decir en neutro o de vos, se reescribe y no lleva.

   EL REGISTRY. Los textos de data viven en el registry del juego (los carga
   index.html). aplicarAlRegistro guarda el original aparte y deja en cada
   clave una copia resuelta con el género de la carrera: las escenas los leen
   como siempre. Se llama al entrar al editor, al Master y al partido.

   Lógica PURA: corre en node (phaser/test/genero.test.js).
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.PampaGenero = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var GENEROS = ["jugador", "jugadora"];
  var POR_DEFECTO = "jugador";
  /* lo que se dice en la pinta: con palabra, no con color (Rodri es daltónico) */
  var NOMBRES = { jugador: "Jugador", jugadora: "Jugadora" };
  var MARCADOR = /\{([^{}|]*)\|([^{}|]*)\}/g;
  /* las claves del registry con textos que hablan de quien juega */
  var CLAVES = ["vida", "tribuna", "relatos", "final", "entrevista"];

  function valido(g) { return GENEROS.indexOf(g) >= 0; }
  /* el género de un save, de un masterPartido, de los avatares o una clave suelta */
  function generoDe(x) {
    var g = x && typeof x === "object" ? x.genero : x;
    return valido(g) ? g : POR_DEFECTO;
  }

  function resolver(texto, genero) {
    var fem = generoDe(genero) === "jugadora";
    return String(texto).replace(MARCADOR, function (m, a, b) { return fem ? b : a; });
  }
  /* una copia del dato con todos sus textos resueltos */
  function resolverTodo(v, genero) {
    if (typeof v === "string") return resolver(v, genero);
    if (Array.isArray(v)) return v.map(function (x) { return resolverTodo(x, genero); });
    if (v && typeof v === "object") {
      var out = {};
      Object.keys(v).forEach(function (k) { out[k] = resolverTodo(v[k], genero); });
      return out;
    }
    return v;
  }
  function tieneMarcadores(texto) { return new RegExp(MARCADOR.source).test(String(texto)); }

  /* reg: el registry de Phaser (get/set). Si alguien puso un dato nuevo en
     una clave (no es la copia que dejó esto), ese pasa a ser el original */
  function aplicarAlRegistro(reg, genero) {
    var g = generoDe(genero);
    var crudos = reg.get("generoCrudos") || {};
    CLAVES.forEach(function (k) {
      var actual = reg.get(k);
      if (actual == null) return;
      var c = crudos[k];
      if (!c || c.hecho !== actual) c = crudos[k] = { crudo: actual, hecho: null };
      c.hecho = resolverTodo(c.crudo, g);
      reg.set(k, c.hecho);
    });
    Object.keys(ARTE).forEach(function (k) {
      var actual = reg.get(k);
      if (actual == null) return;
      var c = crudos[k];
      if (!c || c.hecho !== actual) c = crudos[k] = { crudo: actual, hecho: null };
      c.hecho = conVariantes(c.crudo, ARTE[k], g);
      reg.set(k, c.hecho);
    });
    reg.set("generoCrudos", crudos);
    reg.set("genero", g);
    return g;
  }

  /* LAS ILUSTRACIONES DE JUGADORA (P11, prioridad 0b). Una pose de
     data/poses_manifest.json o una cara de data/caras_manifest.json declara
     su variante con "jugadora": "pose_remate_jugadora.webp" (misma carpeta).
     Con jugadora, la copia del manifiesto que queda en el registry lleva ese
     archivo en "archivo", y todo lo que arma rutas desde el registry (el
     preload de cada escena, logic/carga.js) pide la variante sin saberlo.
     Sin variante declarada, o con jugador, queda el manifiesto original: el
     mismo objeto, el juego idéntico. ARTE: clave del registry -> dónde están
     las entradas (poses.poses es un objeto por id, caras.caras una lista) */
  var ARTE = { poses: "poses", caras: "caras" };
  function conVariantes(man, campo, genero) {
    var E = man && man[campo];
    if (generoDe(genero) !== "jugadora" || !E) return man;
    var ids = Object.keys(E).filter(function (id) { return E[id] && E[id].jugadora; });
    if (!ids.length) return man;
    var copia = Array.isArray(E) ? E.slice() : Object.assign({}, E);
    ids.forEach(function (id) { copia[id] = Object.assign({}, E[id], { archivo: E[id].jugadora }); });
    var out = Object.assign({}, man);
    out[campo] = copia;
    return out;
  }

  /* las ilustraciones de VOS que el juego usa y todavía no tienen su
     variante: las poses del protagonista que se cargan (quien "heroe",
     cargar no false) y las caras en rotación. Mientras haya alguna, la pinta
     dice que están en camino. */
  function faltanVariantes(poses, caras) {
    var P = (poses && poses.poses) || {}, falta = [];
    Object.keys(P).forEach(function (id) {
      var p = P[id];
      if (p && p.quien === "heroe" && p.cargar !== false && !p.jugadora) falta.push("pose " + id);
    });
    ((caras && caras.caras) || []).forEach(function (c) {
      if (c && c.en_rotacion !== false && !c.jugadora) falta.push("cara " + c.id);
    });
    return falta;
  }

  /* las frases del origen guardadas en la carrera, otra vez desde lo que
     contestaste (origen.elecciones), con el género de hoy: si se cambió en la
     pinta, la ficha y el relator la dicen bien. Devuelve true si cambió algo */
  function rearmarFrasesDelOrigen(save, origenData) {
    var o = save && save.origen;
    if (!o || !Array.isArray(o.elecciones) || !Array.isArray(origenData) || o.elecciones.length !== origenData.length) return false;
    var frases = [];
    for (var i = 0; i < origenData.length; i++) {
      var op = origenData[i].opciones && origenData[i].opciones[o.elecciones[i]];
      if (!op) return false;
      if (op.frase) frases.push(op.frase);
    }
    if (JSON.stringify(frases) === JSON.stringify(o.frases)) return false;
    o.frases = frases;
    return true;
  }

  return {
    GENEROS: GENEROS, POR_DEFECTO: POR_DEFECTO, NOMBRES: NOMBRES, CLAVES: CLAVES,
    valido: valido, generoDe: generoDe, resolver: resolver, resolverTodo: resolverTodo,
    tieneMarcadores: tieneMarcadores, aplicarAlRegistro: aplicarAlRegistro,
    rearmarFrasesDelOrigen: rearmarFrasesDelOrigen,
    conVariantes: conVariantes, faltanVariantes: faltanVariantes
  };
});
