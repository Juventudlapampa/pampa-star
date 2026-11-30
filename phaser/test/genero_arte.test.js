/* ============================================================================
   PAMPA STAR · LAS ILUSTRACIONES DE JUGADORA (P11 prioridad 0b)

   Cada pose de VOS y cada cara del editor puede declarar su variante con
   "jugadora": "<archivo>_jugadora.webp", y el ciclo de la corrida con
   "jugadora": [...] adentro de "ciclo". La variante se baja con su propia
   clave (pose_remate__jugadora) y solo la pide lo que dibuja a VOS
   (logic/genero.js, claveDeVos). Lo que fija, con un manifiesto de mentira:
     [1] con jugadora se piden las variantes con su clave; con jugador, nada
     [2] VOS usa la variante con jugadora; compañeros, amigos, plantel y rival
         nunca: sus claves y sus rutas son las de siempre
     [3] el cambio de género en la pinta se refleja, sin depender de qué se
         bajó antes (la textura de siempre ya bajada no estorba)
     [4] los cuadros de la corrida tienen su variante
     [5] sin variantes, el registry queda con el MISMO objeto: el juego idéntico
     [6] el aviso de la pinta: "en camino" mientras falte alguna
     [7] los manifiestos reales: hoy no declaran ninguna, y la que se declare
         tiene que existir en disco

   Corré:  node phaser/test/genero_arte.test.js
   ========================================================================== */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const G = require("../logic/genero.js");
const C = require("../logic/carga.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
const json = rel => JSON.parse(fs.readFileSync(path.join(RAIZ, rel), "utf8"));
const fuente = rel => fs.readFileSync(path.join(__dirname, "..", rel), "utf8");

function registro(datos) {
  const m = Object.assign({}, datos);
  return { get: k => m[k], set: (k, v) => { m[k] = v; } };
}
function manifiestos() {
  return {
    poses: { base: "assets/poses/", poses: {
      remate: { archivo: "pose_remate.webp", quien: "heroe", jugadora: "pose_remate_jugadora.webp" },
      tiro: { archivo: "pose_tiro.webp", quien: "heroe" },
      corriendo: { archivo: "pose_corriendo.webp", quien: "heroe", jugadora: "pose_corriendo_jugadora.webp",
        ciclo: { cuadros: ["corr_c0.webp", "corr_c1.webp"], jugadora: ["corr_c0_jugadora.webp", "corr_c1_jugadora.webp"] } },
      arquero_vuela: { archivo: "pose_arquero_vuela.webp", quien: "arquero" }
    } },
    caras: { base: "assets/poses/caras/", caras: [
      { id: "clasico", archivo: "cara_clasico.png", jugadora: "cara_clasico_jugadora.png" },
      { id: "rulos", archivo: "cara_rulos.png" }
    ] }
  };
}
/* una escena de mentira: el registry, las texturas bajadas y su loader */
function escena(M, yaBajadas) {
  const tex = new Set(yaBajadas || []), cola = [];
  return {
    game: { registry: registro(M) },
    textures: { exists: k => tex.has(k) },
    load: { image: (k, r) => cola.push({ k: k, r: r }) },
    cola: cola,
    bajar() { cola.splice(0).forEach(x => tex.add(x.k)); }
  };
}
const deVos = (sc, k) => G.claveDeVos(k, sc.game.registry.get("genero"), x => sc.textures.exists(x));

/* [1] */
{
  const M = manifiestos();
  const v = G.variantesDeVos(M.poses, M.caras, "jugadora");
  const mapa = {};
  v.forEach(x => { mapa[x.clave] = x.ruta; });
  assert(mapa["pose_remate__jugadora"] === "../assets/poses/pose_remate_jugadora.webp", "la pose con variante se pide con su clave");
  assert(mapa["cara_clasico__jugadora"] === "../assets/poses/caras/cara_clasico_jugadora.png", "la cara con variante se pide con su clave");
  assert(!mapa["pose_tiro__jugadora"] && !mapa["cara_rulos__jugadora"] && !mapa["pose_arquero_vuela__jugadora"], "sin variante declarada no se pide nada");
  assert(v.every(x => /__jugadora$/.test(x.clave)), "ninguna variante usa la clave de siempre");
  assert(G.variantesDeVos(M.poses, M.caras, "jugador").length === 0, "con jugador no se pide ninguna");
  console.log("[1] con jugadora se piden las variantes con su propia clave");
}

/* [2] */
{
  const M = manifiestos();
  const sc = escena(M, ["pose_remate", "cara_clasico"]);
  G.aplicarAlRegistro(sc.game.registry, "jugadora");
  G.pedirVariantesDeVos(sc, "jugadora");
  sc.bajar();
  assert(deVos(sc, "pose_remate") === "pose_remate__jugadora" && deVos(sc, "cara_clasico") === "cara_clasico__jugadora",
    "VOS con jugadora usa la variante");
  assert(deVos(sc, "pose_tiro") === "pose_tiro", "VOS con una pose sin variante: la de siempre");
  const r = {};
  C.listaDelPartido({ poses: sc.game.registry.get("poses"), caras: sc.game.registry.get("caras") }).forEach(x => { r[x.clave] = x.ruta; });
  assert(r.pose_remate === "../assets/poses/pose_remate.webp" && r.cara_clasico === "../assets/poses/caras/cara_clasico.png",
    "pose_<id> y cara_<id> (las de compañeros y rival) siguen con el archivo de siempre");
  assert(C.listaDelEditor(sc.game.registry.get("caras"))[0].ruta === "../assets/poses/caras/cara_clasico.png", "el editor baja la cara de siempre para los amigos");

  const MATCH = fuente("scenes/match.js");
  const llamadas = MATCH.split("\n").filter(l => /claveDeVos\(/.test(l));
  assert(llamadas.length === 2, "match.js pide la variante en dos lugares: el busto y el ciclo (" + llamadas.length + ")");
  /* 29/nov, pedido de Rodri ("las mujeres juegan pero contra hombres"): la regla
     cambió. Con jugador, la variante sigue sin tocar a nadie; con jugadora, el
     torneo es de mujeres y la cara de mujer es la de todas (futbol_femenino.test.js) */
  assert(/const todas = window\.PampaGenero && window\.PampaGenero\.esFemenino\(this\.game\.registry\.get\("genero"\)\);\s*const base = \(\(!esRival && j\.esVos\) \|\| todas\) && window\.PampaGenero \? window\.PampaGenero\.claveDeVos\(/.test(MATCH), "el busto del partido: la variante para VOS, y para todas solo si se juega como jugadora");
  const usosCiclo = MATCH.split("\n").filter(l => /cuadroDelCiclo\(/.test(l) && !/^\s*cuadroDelCiclo\(/.test(l));
  assert(usosCiclo.length === 1 && /p\.j\.esVos/.test(MATCH.slice(MATCH.indexOf(usosCiclo[0]) - 400, MATCH.indexOf(usosCiclo[0]))),
    "el ciclo de la corrida solo se pide para VOS");
  const ARTE = fuente("scenes/avatar_arte.js");
  assert(/base = claveDePoseDeVos\(scene, id\)/.test(ARTE), "la pose con tu pinta (poseTenida, solo VOS) sale de la variante");
  const ED = fuente("scenes/editor.js");
  assert(/bustoTenido\(p\.look, this\.sel === 0\)/.test(ED) && /bustoTenido\(this\.personajes\[0\]\.look, true\)/.test(ED),
    "en la pinta solo el busto de VOS (la pestaña 0) lleva la variante; los amigos no");
  console.log("[2] VOS usa la variante; compañeros, amigos y rival nunca");
}

/* [3] */
{
  const M = manifiestos();
  const sc = escena(M, ["pose_remate", "cara_clasico"]);
  G.aplicarAlRegistro(sc.game.registry, "jugador");
  assert(G.pedirVariantesDeVos(sc, "jugador") === 0 && deVos(sc, "cara_clasico") === "cara_clasico", "jugador: la de siempre");
  G.aplicarAlRegistro(sc.game.registry, "jugadora");
  assert(deVos(sc, "cara_clasico") === "cara_clasico", "jugadora antes de bajar la variante: la de siempre, nada se rompe");
  const n = G.pedirVariantesDeVos(sc, "jugadora");
  assert(n === 5, "el cambio a jugadora pide las cinco que faltan (" + n + ")");
  sc.bajar();
  assert(deVos(sc, "cara_clasico") === "cara_clasico__jugadora", "y al llegar, VOS la usa aunque la de siempre ya estaba bajada");
  G.aplicarAlRegistro(sc.game.registry, "jugador");
  assert(deVos(sc, "cara_clasico") === "cara_clasico" && deVos(sc, "pose_remate") === "pose_remate", "de vuelta a jugador: la de siempre, sin bajar nada");
  G.aplicarAlRegistro(sc.game.registry, "jugadora");
  assert(G.pedirVariantesDeVos(sc, "jugadora") === 0 && deVos(sc, "pose_remate") === "pose_remate__jugadora", "otra vez jugadora: ya estaba, no se pide de nuevo");
  const ED = fuente("scenes/editor.js");
  assert(/this\.genero = this\.genero === "jugadora" \? "jugador" : "jugadora";\s*this\.refrescar\(\);\s*this\.bajarVariantesDeVos\(\);/.test(ED),
    "la pinta baja las que falten al cambiar el género");
  assert(/pedirVariantesDeVos\(this, this\.genero\)\) return;\s*this\.load\.once\("complete", \(\) => this\.refrescar\(\)\);\s*this\.load\.start\(\);/.test(ED),
    "y redibuja cuando llegan");
  assert(/pedirVariantesDeVos\(this, this\.game\.registry\.get\("genero"\)\)\) this\.load\.start\(\)/.test(fuente("scenes/master.js")), "el Master baja las que falten con el género de la carrera");
  assert(/window\.PampaGenero\.pedirVariantesDeVos\(this, this\.game\.registry\.get\("genero"\)\);/.test(fuente("scenes/match.js")), "el preload del partido también");
  console.log("[3] el cambio de género en la pinta se refleja, sin importar el orden de carga");
}

/* [4] */
{
  const M = manifiestos();
  const sc = escena(M, ["pose_corriendo_c0", "pose_corriendo_c1"]);
  G.aplicarAlRegistro(sc.game.registry, "jugadora");
  G.pedirVariantesDeVos(sc, "jugadora");
  sc.bajar();
  assert(deVos(sc, "pose_corriendo_c0") === "pose_corriendo_c0__jugadora" && deVos(sc, "pose_corriendo_c1") === "pose_corriendo_c1__jugadora",
    "los cuadros de la corrida de VOS van con su variante");
  const r = {};
  C.listaDelPartido({ poses: M.poses, caras: M.caras }).forEach(x => { r[x.clave] = x.ruta; });
  assert(r.pose_corriendo_c1 === "../assets/poses/corr_c1.webp", "los cuadros de siempre no cambian de archivo");
  G.aplicarAlRegistro(sc.game.registry, "jugador");
  assert(deVos(sc, "pose_corriendo_c0") === "pose_corriendo_c0", "con jugador, el cuadro de siempre");
  assert(/k0 = "pose_corriendo_c" \+ i;\s*const k = G \? G\.claveDeVos\(k0,/.test(fuente("scenes/match.js")), "cuadroDelCiclo pregunta por la variante de cada cuadro");
  console.log("[4] los cuadros de la corrida tienen su variante");
}

/* [5] */
{
  const M = manifiestos();
  const reg = registro(M);
  G.aplicarAlRegistro(reg, "jugadora");
  assert(reg.get("poses") === M.poses && reg.get("caras") === M.caras, "el registry queda con el mismo objeto: las claves de siempre no cambian");
  delete M.poses.poses.remate.jugadora;
  delete M.poses.poses.corriendo.jugadora;
  delete M.poses.poses.corriendo.ciclo.jugadora;
  delete M.caras.caras[0].jugadora;
  assert(G.variantesDeVos(M.poses, M.caras, "jugadora").length === 0, "sin variantes, con jugadora no se baja nada de más");
  console.log("[5] sin variantes el juego queda idéntico");
}

/* [6] */
{
  const M = manifiestos();
  const falta = G.faltanVariantes(M.poses, M.caras);
  assert(falta.join(",") === "pose tiro,cara rulos", "faltan la pose y la cara sin variante, no el arquero (" + falta.join(",") + ")");
  M.poses.poses.tiro.jugadora = "pose_tiro_jugadora.webp";
  M.caras.caras[1].jugadora = "cara_rulos_jugadora.png";
  assert(G.faltanVariantes(M.poses, M.caras).length === 0, "con todas declaradas no falta ninguna");
  M.poses.poses.tiro.cargar = false;
  delete M.poses.poses.tiro.jugadora;
  M.caras.caras[1].en_rotacion = false;
  delete M.caras.caras[1].jugadora;
  assert(G.faltanVariantes(M.poses, M.caras).length === 0, "lo que el juego no carga no cuenta");
  assert(/txtAvisoGenero\.setVisible\(this\.genero === "jugadora" && window\.PampaGenero\.faltanVariantes\(/.test(fuente("scenes/editor.js")),
    "la pinta muestra el aviso solo con jugadora y mientras falte alguna variante");
  console.log("[6] el aviso: en camino mientras falte alguna, apagado con todas");
}

/* [7] */
{
  const P = json("data/poses_manifest.json"), CM = json("data/caras_manifest.json");
  const falta = G.faltanVariantes(P, CM);
  assert(falta.length === 0, "ya están todas las ilustraciones de jugadora: el aviso se apaga (" + falta.join(", ") + ")");
  const v = G.variantesDeVos(P, CM, "jugadora");
  v.forEach(x => assert(fs.existsSync(path.join(RAIZ, x.ruta.replace(/^\.\.\//, ""))), "la variante declarada existe: " + x.ruta));
  const reg = registro({ poses: P, caras: CM });
  G.aplicarAlRegistro(reg, "jugadora");
  assert(reg.get("poses") === P && reg.get("caras") === CM, "manifiestos reales: con jugadora el registry no cambia");
  console.log("[7] manifiestos reales: " + v.length + " variantes declaradas, faltan " + falta.length +
    " (" + falta.filter(f => /^pose/.test(f)).length + " poses, " + falta.filter(f => /^cara/.test(f)).length + " caras)");
}

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
