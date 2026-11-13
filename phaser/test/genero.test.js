/* ============================================================================
   PAMPA STAR · JUGADOR O JUGADORA (4/nov, pedido de Rodri)

   "Que llegue al corazón del jugador o la jugadora que juega". Lo que fija:
     [1] la función: los marcadores {el|la} salen en las dos formas, y las
         llaves sin barra ({pueblo}, {goleador}) no se tocan
     [2] el registry: el dato original se guarda aparte y cambiar de género
         vuelve a resolver desde ahí
     [3] la carrera guardada: sin el dato se lee como jugador y sale igual que
         entró (las de antes se armaron con las poses de varón); un valor que
         no existe se repara; las frases del origen de una carrera de antes se
         siguen reconociendo y se rearman con el género
     [4] el barrido: todo texto de data que pasa por la función sale sin
         marcadores sueltos en los dos géneros, y cada marcador tiene dos formas
     [5] la pinta: la fila JUGÁS COMO, el aviso de las ilustraciones y el
         género que viaja a la carrera y al partido

   Corré:  node phaser/test/genero.test.js
   ========================================================================== */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const G = require("../logic/genero.js");
const SM = require("../logic/save_master.js");
const Fi = require("../logic/final.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
const leer = rel => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const json = rel => JSON.parse(leer(rel));
const copia = o => JSON.parse(JSON.stringify(o));

/* ---------- [1] LA FUNCIÓN ---------- */
assert(G.resolver("{el|la} que aprendió", "jugador") === "el que aprendió", "jugador: la primera forma");
assert(G.resolver("{el|la} que aprendió", "jugadora") === "la que aprendió", "jugadora: la segunda forma");
assert(G.resolver("te tenía curtid{o|a}.", "jugadora") === "te tenía curtida.", "el marcador de sufijo");
assert(G.resolver("de{l| la} crack", "jugador") === "del crack" && G.resolver("de{l| la} crack", "jugadora") === "de la crack", "una forma puede llevar espacio");
assert(G.resolver("¡GRITALO, {pueblo}! {goleador}", "jugadora") === "¡GRITALO, {pueblo}! {goleador}", "las llaves sin barra son otros marcadores y no se tocan");
assert(G.resolver("{el|la} y {lo|la}", "jugadora") === "la y la", "varios marcadores en la misma frase");
assert(G.resolver("{el|la}", undefined) === "el" && G.resolver("{el|la}", "otra cosa") === "el", "sin género o con uno que no existe: jugador");
assert(G.generoDe({ genero: "jugadora" }) === "jugadora" && G.generoDe({}) === "jugador" && G.generoDe(null) === "jugador", "generoDe lee un save, un masterPartido o nada");
assert(JSON.stringify(G.resolverTodo({ a: ["{o|a}", 3, null], b: { c: "x{o|a}" } }, "jugadora")) === JSON.stringify({ a: ["a", 3, null], b: { c: "xa" } }), "resolverTodo copia el dato entero");
assert(G.NOMBRES.jugador === "Jugador" && G.NOMBRES.jugadora === "Jugadora", "la pinta lo dice con palabra");
console.log("[1] la función resuelve las dos formas");

/* ---------- [2] EL REGISTRY ---------- */
(function () {
  const datos = {};
  const reg = { get: k => datos[k], set: (k, v) => { datos[k] = v; } };
  const vida = { origen: [{ opciones: [{ frase: "{el|la} de la escuela" }] }] };
  reg.set("vida", vida);
  G.aplicarAlRegistro(reg, "jugadora");
  assert(reg.get("vida").origen[0].opciones[0].frase === "la de la escuela" && reg.get("genero") === "jugadora", "el registry queda resuelto con el género");
  assert(vida.origen[0].opciones[0].frase === "{el|la} de la escuela", "el dato original no se pisa");
  G.aplicarAlRegistro(reg, "jugador");
  assert(reg.get("vida").origen[0].opciones[0].frase === "el de la escuela", "cambiar de género resuelve otra vez desde el original");
  reg.set("vida", { origen: [{ opciones: [{ frase: "{al|a la} que vino" }] }] });
  G.aplicarAlRegistro(reg, "jugadora");
  assert(reg.get("vida").origen[0].opciones[0].frase === "a la que vino", "un dato nuevo en la clave pasa a ser el original");
  console.log("[2] el registry guarda el original y resuelve desde ahí");
})();

/* ---------- [3] LA CARRERA GUARDADA ---------- */
const VIDA = json("data/eventos_temporada.json");
const IDS = Object.keys(json("data/divisiones.json").divisiones);
assert(JSON.stringify(SM.GENEROS) === JSON.stringify(G.GENEROS), "save_master valida contra los mismos géneros que logic/genero.js");
(function () {
  const vieja = json("phaser/test/_carrera_rodri_25oct.json");
  const txt = JSON.stringify(vieja);
  const r = SM.sanear(txt, IDS, {});
  assert(r.save && !r.irrecuperable, "la carrera de Rodri del 25/oct se sigue leyendo");
  assert(!("genero" in r.save) && G.generoDe(r.save) === "jugador", "sin el dato, se lee como jugador");
  assert(JSON.stringify(r.save) === txt && r.reparado.length === 0, "y sale igual que entró: no se pierde nada (reparó: " + r.reparado.join(", ") + ")");

  const ella = copia(vieja); ella.genero = "jugadora";
  const r2 = SM.sanear(JSON.stringify(ella), IDS, {});
  assert(r2.save.genero === "jugadora" && r2.reparado.length === 0, "una carrera de jugadora se conserva");

  const rara = copia(vieja); rara.genero = "arquera";
  const r3 = SM.sanear(JSON.stringify(rara), IDS, {});
  assert(!("genero" in r3.save) && G.generoDe(r3.save) === "jugador" && r3.reparado.indexOf("jugador o jugadora") >= 0, "un valor que no existe se borra, queda jugador y se anota");

  /* las frases guardadas antes de los marcadores siguen siendo del dato */
  const sinElecciones = copia(r.save); delete sinElecciones.origen.elecciones;
  assert(Fi.migrarElecciones(sinElecciones, VIDA.origen) && JSON.stringify(sinElecciones.origen.elecciones) === JSON.stringify(vieja.origen.elecciones),
    "las respuestas de una carrera de antes se recuperan de sus frases (" + JSON.stringify(sinElecciones.origen.elecciones) + ")");
  const comoJugador = G.resolverTodo(VIDA, "jugador");
  const igual = copia(r.save);
  assert(!G.rearmarFrasesDelOrigen(igual, comoJugador.origen) && JSON.stringify(igual.origen.frases) === JSON.stringify(vieja.origen.frases),
    "resueltas como jugador, las frases del dato son las que la carrera ya tenía");
  const comoJugadora = G.resolverTodo(VIDA, "jugadora");
  const cambiada = copia(r.save);
  assert(G.rearmarFrasesDelOrigen(cambiada, comoJugadora.origen), "al pasar a jugadora, las frases se rearman");
  assert(cambiada.origen.frases.every((f, i) => f === comoJugadora.origen[i].opciones[vieja.origen.elecciones[i]].frase) &&
    cambiada.origen.frases.some((f, i) => f !== vieja.origen.frases[i]), "desde lo que contestaste (" + cambiada.origen.frases.join(" · ") + ")");
  console.log("[3] la carrera sin el dato es de jugador y no se toca · " + cambiada.origen.frases[0]);
})();

/* ---------- [4] EL BARRIDO ---------- */
(function () {
  const ARCHIVOS = { vida: "data/eventos_temporada.json", tribuna: "data/tribuna.json", relatos: "data/relatos.json", final: "data/final.json", entrevista: "data/entrevista.json" };
  assert(JSON.stringify(Object.keys(ARCHIVOS)) === JSON.stringify(G.CLAVES), "el barrido mira las mismas claves que se resuelven en el registry");
  const textos = v => typeof v === "string" ? [v] : (v && typeof v === "object" ? Object.keys(v).reduce((a, k) => a.concat(textos(v[k])), []) : []);
  let marcadores = 0;
  Object.keys(ARCHIVOS).forEach(k => {
    const crudo = json(ARCHIVOS[k]);
    textos(crudo).forEach(t => {
      const todas = t.match(/\{[^{}]*\|[^{}]*\}/g) || [];
      marcadores += todas.length;
      todas.forEach(m => assert(/^\{[^{}|]*\|[^{}|]*\}$/.test(m), ARCHIVOS[k] + ": cada marcador tiene dos formas («" + m + "»)"));
    });
    G.GENEROS.forEach(g => {
      textos(G.resolverTodo(crudo, g)).forEach(t => {
        assert(!/\{[^{}]*\|[^{}]*\}/.test(t) && !/\{[^{}]*\|/.test(t) && !/\|[^{}]*\}/.test(t), ARCHIVOS[k] + " (" + g + "): sale sin marcadores sueltos («" + t.slice(0, 80) + "»)");
      });
    });
  });
  assert(marcadores >= 12, "las frases del origen y los textos que hablan de vos llevan marcadores (" + marcadores + ")");
  const fin = json("data/final.json");
  assert(!/\{[^{}]*\|/.test(JSON.stringify(fin.historia)), "la historia de data/final.json ya está en neutro y no lleva marcadores");
  console.log("[4] " + marcadores + " marcadores en data, ninguno suelto en los dos géneros");
})();

/* ---------- [5] LA PINTA, LA CARRERA Y EL PARTIDO ---------- */
(function () {
  const ED = leer("phaser/scenes/editor.js"), MA = leer("phaser/scenes/master.js"), MT = leer("phaser/scenes/match.js");
  const BAL = json("phaser/data/balance.json");
  assert(BAL.flags.elegir_genero === true, "la perilla balance.flags.elegir_genero está prendida");
  assert(/\{ k: "genero", n: "JUGÁS COMO" \}/.test(ED), "la pinta tiene la fila JUGÁS COMO");
  assert(ED.indexOf("Las ilustraciones de jugadora están en camino. Por ahora el partido usa las de siempre.") >= 0 &&
    /* 4/nov noche: el aviso se apaga solo cuando están todas las variantes
       (antes pedía setVisible con jugadora sin más; genero_arte.test.js [3]) */
    /txtAvisoGenero\.setVisible\(this\.genero === "jugadora" && window\.PampaGenero\.faltanVariantes\(/.test(ED), "con JUGADORA, la pinta avisa que las ilustraciones están en camino mientras falte alguna");
  assert(/fontSize: "13px", color: "#ffd84d"[^\n]*txtAvisoGenero|txtAvisoGenero = this\.add\.text\([^\n]*fontSize: "13px"/.test(ED), "el aviso va a 13 px");
  assert(/genero: this\.genero \}/.test(ED) && /registry\.set\("generoElegido", this\.genero\)/.test(ED), "la pinta lo guarda con los avatares y lo pasa a la carrera");
  assert(/genero: window\.PampaGenero\.generoDe\(this\._generoDeLaCarrera\)/.test(MA), "la carrera nueva guarda el género elegido");
  assert(/genero: window\.PampaGenero\.generoDe\(this\.save\)/.test(MA), "el partido de la fecha recibe el género de la carrera");
  assert(/aplicarAlRegistro\(this\.game\.registry, mpG \? mpG\.genero/.test(MT), "el partido resuelve los textos con ese género");
  const idx = leer("phaser/index.html"), sw = leer("phaser/sw.js");
  assert(idx.indexOf('<script src="logic/genero.js"></script>') >= 0 && sw.indexOf('"./logic/genero.js"') >= 0, "logic/genero.js se carga y se guarda para jugar sin red");
  console.log("[5] la pinta elige, la carrera guarda y el partido lee");
})();

/* ---------- [6] EL PUESTO SE DICE CON TU GÉNERO (revisión jugando, 4/nov) ---------- */
(function () {
  const MA = leer("phaser/scenes/master.js"), N = json("phaser/data/balance.json").puesto.nombres;
  const en = (g) => ["DEF", "VOL", "ATA"].map(p => G.resolver(N[p], g)).join(" ");
  assert(en("jugador") === "DEFENSOR VOLANTE DELANTERO", "de jugador: DEFENSOR, VOLANTE, DELANTERO (" + en("jugador") + ")");
  assert(en("jugadora") === "DEFENSORA VOLANTE DELANTERA", "de jugadora: DEFENSORA, VOLANTE, DELANTERA (" + en("jugadora") + ")");
  assert(/resolverTodo\(B\.puesto\.nombres, this\.save\)/.test(MA), "TU PUESTO, TU NÚMERO y la ficha de la tabla leen los nombres con el género de la carrera");
  console.log("[6] el puesto se dice con tu género");
})();

/* ---------- [7] EL ASCENSO EN LA TABLA (12/nov): decía ¡CAMPEÓN! SUBÍS también a una jugadora ---------- */
(function () {
  const MA = leer("phaser/scenes/master.js");
  assert(!/"¡CAMPEÓN!/.test(MA), "en la carrera no queda ningún ¡CAMPEÓN! fijo");
  const linea = MA.split("\n").find(l => /v\.asciende\) \{ msj =/.test(l)) || "";
  const m = linea.match(/resolver\("([^"]*)", this\.save\)/);
  assert(!!m, "el veredicto del ascenso pasa por PampaGenero.resolver con el save");
  assert(m && G.resolver(m[1], { genero: "jugadora" }) === "¡CAMPEONA! SUBÍS " && G.resolver(m[1], { genero: "jugador" }) === "¡CAMPEÓN! SUBÍS ",
    "dice CAMPEONA a una jugadora y CAMPEÓN a un jugador");
  /* y el título grande de la ceremonia del mismo ascenso (data/final.json, ceremonias.titulo) */
  const tit = json("data/final.json").ceremonias.titulo.titular;
  assert(G.resolver(tit, { genero: "jugadora" }).indexOf("CAMPEONA") === 0 && G.resolver(tit, { genero: "jugador" }).indexOf("CAMPEÓN") === 0,
    "el titular de la ceremonia dice CAMPEONA o CAMPEÓN según la carrera (" + tit + ")");
  console.log("[7] el ascenso se dice con tu género");
})();

console.log((mal ? "✗" : "✓") + " genero: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
