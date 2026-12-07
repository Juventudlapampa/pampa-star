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
  /* FÚTBOL FEMENINO (nov 2026, Rodri: "las mujeres juegan pero contra
     hombres, todo hombres por todos lados"). Si jugás como jugadora, el
     torneo es de mujeres: compañeras y rivales con nombre de mujer
     (data/roster_pampeano.json, nombre_jugadora), su retrato y su dibujo.
     rosterDe devuelve el plantel con los nombres que tocan; con jugador,
     el mismo objeto de siempre */
  function esFemenino(genero) { return generoDe(genero) === "jugadora"; }
  function rosterDe(roster, genero) {
    if (!esFemenino(genero)) return roster;
    var out = {};
    Object.keys(roster).forEach(function (k) { out[k] = roster[k]; });
    out.jugadores = roster.jugadores.map(function (j) {
      if (!j.nombre_jugadora) return j;
      var c = {};
      Object.keys(j).forEach(function (k) { c[k] = j[k]; });
      c.nombre = j.nombre_jugadora;
      return c;
    });
    return out;
  }
  /* el relato del partido, en femenino: los puestos y el "el 3" con que se
     nombra a compañeras y rivales. Va sobre lo que ya está escrito para
     varones (relatos, carteles, avisos); lo de VOS sigue con sus marcadores
     {O|A}. No toca nombres propios ni "el rival" (el equipo) */
  var FEM = [
    [/\b(d)el arquero\b/g, "$1e la arquera"], [/\bDel arquero\b/g, "De la arquera"],
    [/\bal arquero\b/g, "a la arquera"], [/\bAl arquero\b/g, "A la arquera"],
    [/\bel arquero\b/g, "la arquera"], [/\bEl arquero\b/g, "La arquera"], [/\bEL ARQUERO\b/g, "LA ARQUERA"],
    [/\barquero(s?)\b/g, "arquera$1"], [/\bArquero(s?)\b/g, "Arquera$1"], [/\bARQUERO(S?)\b/g, "ARQUERA$1"],
    [/\b(el|un) (defensor|delantero|compañero|volante|goleador|tirador)\b/g, function (m, a, b) { return (a === "el" ? "la " : "una ") + FEMS[b]; }],
    [/\b(El|Un) (defensor|delantero|compañero|volante|goleador|tirador)\b/g, function (m, a, b) { return (a === "El" ? "La " : "Una ") + FEMS[b]; }],
    [/\b(d)el (defensor|delantero|compañero|volante|goleador|tirador)\b/g, function (m, d, b) { return d + "e la " + FEMS[b]; }],
    [/\bal (defensor|delantero|compañero|volante|goleador|tirador)\b/g, function (m, b) { return "a la " + FEMS[b]; }],
    [/\b(la (?:defensora|delantera|volante)) al que\b/g, "$1 a la que"],
    [/\blos (defensores|delanteros|compañeros|volantes)\b/g, function (m, b) { return "las " + FEMS[b]; }],
    [/\b(defensores|delanteros|compañeros|defensor|delantero|compañero)\b/g, function (m, b) { return FEMS[b]; }],
    [/\bDEFENSOR(ES)?\b/g, function (m, p) { return p ? "DEFENSORAS" : "DEFENSORA"; }], [/\bDELANTERO(S?)\b/g, "DELANTERA$1"], [/\bCOMPAÑERO(S?)\b/g, "COMPAÑERA$1"],
    /* "el 3", "al 9", "del 7": el número de camiseta de ella (no los minutos ni los porcentajes) */
    [/\b(d)el (\d{1,2})\b(?!\s?[%'’:°]|\s?(?:a|de|min)\b|\d)/g, "$1e la $2"],
    [/\bal (\d{1,2})\b(?!\s?[%'’:°]|\s?(?:a|de|min)\b|\d)/g, "a la $1"],
    [/\bel (\d{1,2})\b(?!\s?[%'’:°]|\s?(?:a|de|min)\b|\d)/g, "la $1"],
    [/\bEl (\d{1,2})\b(?!\s?[%'’:°]|\s?(?:a|de|min)\b|\d)/g, "La $1"],
    [/\bEL (\d{1,2})\b(?!\s?[%'’:°]|\s?(?:A|DE|MIN)\b|\d)/g, "LA $1"]
  ];
  var UNA = { defensor: "defensora", delantero: "delantera", "compañero": "compañera", volante: "volante", goleador: "goleadora", tirador: "tiradora" };
  /* el femenino de un puesto, en singular o en plural */
  var FEMS = new Proxy({}, { get: function (o, b) {
    if (UNA[b]) return UNA[b];
    var uno = UNA[b.slice(0, -2)] || UNA[b.slice(0, -1)];
    return uno ? uno + "s" : b;
  } });
  function feminizar(texto) {
    var t = String(texto);
    for (var i = 0; i < FEM.length; i++) t = t.replace(FEM[i][0], FEM[i][1]);
    return t;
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
    reg.set("generoCrudos", crudos);
    reg.set("genero", g);
    return g;
  }

  /* LAS ILUSTRACIONES DE JUGADORA (P11, prioridad 0b). Una pose de
     data/poses_manifest.json o una cara de data/caras_manifest.json declara
     su variante con "jugadora": "pose_remate_jugadora.webp" (misma carpeta);
     los cuadros de la corrida, con "jugadora": [...] adentro de "ciclo", uno
     por cuadro. La variante se baja con su PROPIA clave (pose_remate__jugadora,
     cara_clasico__jugadora, pose_corriendo_c0__jugadora): pose_<id> y
     cara_<id> son también las de compañeros, amigos, plantel y rival, que
     siguen con la de siempre. Solo lo que dibuja a VOS pregunta por
     claveDeVos, y como la clave es otra, cambiar el género en la pinta no
     choca con una textura ya bajada: se pide la que falta y se redibuja.
     Sin variante declarada, o con jugador, no se baja nada de más y
     claveDeVos devuelve la clave de siempre: el juego idéntico. */
  var SUFIJO = "__jugadora";
  /* lo que un preload pide de más con jugadora: [{ clave, ruta }] */
  function variantesDeVos(poses, caras, genero) {
    var out = [];
    if (generoDe(genero) !== "jugadora") return out;
    var P = (poses && poses.poses) || {}, bp = (poses && poses.base) || "assets/poses/";
    Object.keys(P).forEach(function (id) {
      var p = P[id];
      if (!p || p.cargar === false) return;
      if (p.jugadora) out.push({ clave: "pose_" + id + SUFIJO, ruta: "../" + bp + p.jugadora });
      var cj = p.ciclo && p.ciclo.jugadora;
      if (Array.isArray(cj)) cj.forEach(function (f, k) {
        if (f) out.push({ clave: "pose_" + id + "_c" + k + SUFIJO, ruta: "../" + bp + f });
      });
    });
    var bc = (caras && caras.base) || "assets/poses/caras/";
    ((caras && caras.caras) || []).forEach(function (c) {
      if (c && c.id && c.jugadora && c.en_rotacion !== false) out.push({ clave: "cara_" + c.id + SUFIJO, ruta: "../" + bc + c.jugadora });
    });
    return out;
  }
  /* encola en el loader de una escena las que todavía no están; devuelve
     cuántas (fuera de un preload, el que llama hace load.start) */
  function pedirVariantesDeVos(scene, genero) {
    var reg = scene.game.registry;
    var nuevas = variantesDeVos(reg.get("poses"), reg.get("caras"), genero).filter(function (v) { return !scene.textures.exists(v.clave); });
    nuevas.forEach(function (v) { scene.load.image(v.clave, v.ruta); });
    return nuevas.length;
  }
  /* la clave con que se dibuja a VOS: la variante si es jugadora y ya está
     bajada (existe: el textures.exists de la escena), si no la de siempre */
  function claveDeVos(clave, genero, existe) {
    return generoDe(genero) === "jugadora" && existe(clave + SUFIJO) ? clave + SUFIJO : clave;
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
    rearmarFrasesDelOrigen: rearmarFrasesDelOrigen, esFemenino: esFemenino, rosterDe: rosterDe, feminizar: feminizar,
    SUFIJO: SUFIJO, variantesDeVos: variantesDeVos, pedirVariantesDeVos: pedirVariantesDeVos, claveDeVos: claveDeVos, faltanVariantes: faltanVariantes
  };
});
