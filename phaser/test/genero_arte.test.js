/* ============================================================================
   PAMPA STAR · LAS ILUSTRACIONES DE JUGADORA (4/nov, P11 prioridad 0b)

   Cada pose de VOS y cada cara del editor puede declarar su variante con
   "jugadora": "<archivo>_jugadora.webp". Lo que fija:
     [1] con una variante declarada (en un manifiesto de mentira), jugadora
         pide la variante y jugador la de siempre, por las mismas listas que
         usan las escenas (logic/carga.js); sin variante, la de siempre
     [2] sin variantes, el registry queda con el MISMO objeto: el juego idéntico
     [3] el aviso de la pinta: "en camino" mientras falte alguna de las que
         usa el juego, apagado cuando están todas
     [4] los manifiestos reales: hoy no declaran ninguna, y la que se declare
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

function registro(datos) {
  const m = Object.assign({}, datos);
  return { get: k => m[k], set: (k, v) => { m[k] = v; } };
}
function manifiestos() {
  return {
    poses: { base: "assets/poses/", poses: {
      remate: { archivo: "pose_remate.webp", quien: "heroe", jugadora: "pose_remate_jugadora.webp" },
      tiro: { archivo: "pose_tiro.webp", quien: "heroe" },
      arquero_vuela: { archivo: "pose_arquero_vuela.webp", quien: "arquero" }
    } },
    caras: { base: "assets/poses/caras/", caras: [
      { id: "clasico", archivo: "cara_clasico.png", jugadora: "cara_clasico_jugadora.png" },
      { id: "rulos", archivo: "cara_rulos.png" }
    ] }
  };
}
function rutas(reg) {
  const out = {};
  C.listaDelPartido({ poses: reg.get("poses"), caras: reg.get("caras") }).forEach(x => { out[x.clave] = x.ruta; });
  return out;
}

/* [1] */
{
  const reg = registro(manifiestos());
  G.aplicarAlRegistro(reg, "jugadora");
  let r = rutas(reg);
  assert(r.pose_remate === "../assets/poses/pose_remate_jugadora.webp", "jugadora: la pose con variante pide la variante (" + r.pose_remate + ")");
  assert(r.cara_clasico === "../assets/poses/caras/cara_clasico_jugadora.png", "jugadora: la cara con variante pide la variante (" + r.cara_clasico + ")");
  assert(r.pose_tiro === "../assets/poses/pose_tiro.webp" && r.cara_rulos === "../assets/poses/caras/cara_rulos.png",
    "jugadora: sin variante declarada, la de siempre");
  const ed = C.listaDelEditor(reg.get("caras"));
  assert(ed[0].ruta === "../assets/poses/caras/cara_clasico_jugadora.png", "el editor baja la cara de jugadora");

  G.aplicarAlRegistro(reg, "jugador");
  r = rutas(reg);
  assert(r.pose_remate === "../assets/poses/pose_remate.webp" && r.cara_clasico === "../assets/poses/caras/cara_clasico.png",
    "jugador (después de jugadora): vuelve a la de siempre desde el original");
  G.aplicarAlRegistro(reg, "jugadora");
  assert(rutas(reg).pose_remate === "../assets/poses/pose_remate_jugadora.webp", "y otra vez jugadora: la variante");
  assert(manifiestos().poses.poses.remate.archivo === "pose_remate.webp" && reg.get("generoCrudos").poses.crudo.poses.remate.archivo === "pose_remate.webp",
    "el manifiesto original no se toca");
  console.log("[1] con variante: jugadora la pide, jugador no; sin variante, la de siempre");
}

/* [2] */
{
  const M = manifiestos();
  delete M.poses.poses.remate.jugadora;
  delete M.caras.caras[0].jugadora;
  const reg = registro(M);
  G.aplicarAlRegistro(reg, "jugadora");
  assert(reg.get("poses") === M.poses && reg.get("caras") === M.caras, "sin variantes, con jugadora el registry queda con el mismo objeto");
  const reg2 = registro(manifiestos());
  const antes = reg2.get("poses");
  G.aplicarAlRegistro(reg2, "jugador");
  assert(reg2.get("poses") === antes, "con jugador, aunque haya variantes, el mismo objeto");
  console.log("[2] sin variantes el juego queda idéntico");
}

/* [3] */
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

  const ED = fs.readFileSync(path.join(__dirname, "..", "scenes", "editor.js"), "utf8");
  assert(/txtAvisoGenero\.setVisible\(this\.genero === "jugadora" && window\.PampaGenero\.faltanVariantes\(/.test(ED),
    "la pinta muestra el aviso solo con jugadora y mientras falte alguna variante");
  console.log("[3] el aviso: en camino mientras falte alguna, apagado con todas");
}

/* [4] */
{
  const P = json("data/poses_manifest.json"), CM = json("data/caras_manifest.json");
  const falta = G.faltanVariantes(P, CM);
  assert(falta.length > 0, "hoy faltan las ilustraciones de jugadora: el aviso sigue");
  const decl = [];
  Object.keys(P.poses).forEach(id => { if (P.poses[id].jugadora) decl.push(path.join(P.base || "assets/poses/", P.poses[id].jugadora)); });
  (CM.caras || []).forEach(c => { if (c.jugadora) decl.push(path.join(CM.base || "assets/poses/caras/", c.jugadora)); });
  decl.forEach(f => assert(fs.existsSync(path.join(RAIZ, f)), "la variante declarada existe: " + f));
  const reg = registro({ poses: P, caras: CM });
  G.aplicarAlRegistro(reg, "jugadora");
  if (!decl.length) assert(reg.get("poses") === P && reg.get("caras") === CM, "manifiestos reales sin variantes: con jugadora nada cambia");
  console.log("[4] manifiestos reales: " + decl.length + " variantes declaradas, faltan " + falta.length);
}

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
