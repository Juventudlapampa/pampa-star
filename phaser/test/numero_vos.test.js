/* PAMPA STAR · test de TU NÚMERO EN TU CAMISETA (auditoría del 14/nov).
   Elegías la 9 y el marcador decía 9, pero corriendo y en la gambeta la
   camiseta seguía diciendo 10: solo la pose de espaldas tenía medido dónde
   está el 10 pintado. Ahora las poses de VOS que muestran el número traen
   numero (y numero_jugadora, medido sobre la variante) en
   data/poses_manifest.json, y match.js, poseHeroeTenida, devuelve la copia
   con tu número (conSuNumero).
   node phaser/test/numero_vos.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const POSES = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "poses_manifest.json"), "utf8"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

/* [1] las poses de VOS con el 10 a la vista dicen dónde está y cómo es */
const CAMPOS = ["caja", "sin_tocar", "centro", "alto", "ancho", "inclinacion", "trazo", "linea"];
const sano = v => v && v.dibujado === 10 && CAMPOS.every(c => v[c] != null)
  && v.caja[0] < v.centro[0] && v.centro[0] < v.caja[2] && v.caja[1] < v.centro[1] && v.centro[1] < v.caja[3];
const P = POSES.poses;
const corridas = Object.keys(P).filter(id => /^corriendo(_[a-z]+)?(_izq)?$/.test(id) && P[id].quien === "heroe");
assert(corridas.length >= 14, "[1] están las corridas de VOS (" + corridas.length + ")");
corridas.concat(["gambeta_gana", "gambeta_pierde", "pared", "cabezazo", "chilena", "de_espaldas"]).forEach(id => {
  assert(sano(P[id].numero), "[1] " + id + ": numero medido, con el centro adentro de la caja");
  if (P[id].jugadora) assert(sano(P[id].numero_jugadora), "[1] " + id + ": numero_jugadora medido sobre la variante");
});
assert(sano(P.remate.numero) && sano(P.remate.numero_jugadora), "[1] el remate, medido en las dos variantes");
console.log("[1] " + (corridas.length + 6) + " poses de VOS con su 10 medido, y sus variantes de jugadora");

/* [2] conSuNumero: la variante usa su medida, y pedirla de nuevo (espejada)
   parte del dibujo, no de la copia */
const E = require("./_partido_de_mentira.js").escena({ mixins: ["phaser/scenes/escenas_v9.js"] });
const s = E.s, pedidos = [];
s.game = { registry: { get: k => (k === "poses" ? POSES : null) } };
s.FLAGS = {};
s.poseKey = id => "pose_" + id;
E.W.PampaAvatarArte = {
  renumerarImagen: (sc, src, dst, num, txt, espejo) => { pedidos.push({ src, dst, num, txt, espejo }); return dst; },
  poseTenida: (sc, id) => "poseT_" + id + "_1_2_3__jugadora"
};
const kJ = "poseT_corriendo_1_2_3__jugadora";
assert(s.conSuNumero(kJ, { numero: 9 }, "corriendo") === kJ + "_n9" && pedidos[0].num === P.corriendo.numero_jugadora && pedidos[0].txt === "9",
  "[2] SÍNTOMA: la jugadora con la 9 corriendo, con la medida de su variante");
assert(s.conSuNumero(kJ + "_n9", { numero: 9 }, "corriendo", true) === kJ + "_n9e" && pedidos[1].src === kJ && pedidos[1].espejo === true,
  "[2] espejada después: sale del dibujo, no de la copia ya numerada");
assert(s.conSuNumero("pose_gambeta_gana", { numero: 4 }, "gambeta_gana") === "pose_gambeta_gana_n4" && pedidos[2].num === P.gambeta_gana.numero,
  "[2] el jugador, con la medida del dibujo de siempre");
console.log("[2] la variante con su medida; espejar después no apila copias");

/* [3] poseHeroeTenida: tu número donde hay 10 pintado; con el 10, el dibujo */
{
  const vos = n => ({ esVos: true, numero: n, look: { cara: 0 } });
  assert(s.poseHeroeTenida(vos(9), "gambeta_gana") === "poseT_gambeta_gana_1_2_3__jugadora_n9", "[3] SÍNTOMA: la gambeta con tu 9");
  assert(s.poseHeroeTenida(vos(10), "gambeta_gana") === "poseT_gambeta_gana_1_2_3__jugadora", "[3] con el 10, el dibujo tal cual");
  assert(s.poseHeroeTenida(vos(9), "volea") === "poseT_volea_1_2_3__jugadora", "[3] una pose sin número a la vista queda como está");
  assert(s.poseHeroeTenida({ look: { cara: 0 } }, "corriendo") === "poseT_corriendo_1_2_3__jugadora", "[3] sin número elegido, nada cambia");
  console.log("[3] poseHeroeTenida devuelve la copia con tu número");
}

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
