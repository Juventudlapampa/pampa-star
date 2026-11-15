/* PAMPA STAR · TU NÚMERO EN EL MASTER (auditoría jugando del 14/nov)
   En LA SEMANA y los capítulos elegías la 9 y la camiseta seguía diciendo 10:
   el partido escribía el número (match.js, conSuNumero) y el Master no.
   master.js, poseConTuPinta, le pide a avatar_arte.js renumerarImagen con el
   número del save y la medida del manifiesto (numero, o numero_jugadora con
   la pose de jugadora).
     [1] toda pose que el Master pide y tiene un número pintado lo tiene medido
         (la risa del asado, celebracion, se midió el 14/nov)
     [2] con el 9, las poses medidas salen con su copia _n9 y la medida que
         les toca; con el 10 o sin número, el dibujo tal cual
   node phaser/test/numero_master.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const POSES = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "poses_manifest.json"), "utf8")).poses;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

/* [1] las que se pidieron y tienen un 10 a la vista (mirado en los dibujos):
   recibiendo, cansado, banco, calden y pelota_vieja no lo muestran.
   'festejo' (pose_celebracion.webp) SÍ: un 10 azul oscuro sin contorno, y
   halo.js borrarNumero solo reconoce números blancos. Queda afuera hasta
   que se sepa borrar uno oscuro; el día que se mida, sale de esta lista */
const usadas = new Set();
["data/semana.json", "data/final.json", "data/eventos_temporada.json", "data/entrevista.json"].forEach(f => {
  for (const x of fs.readFileSync(path.join(RAIZ, f), "utf8").matchAll(/"pose": *"([a-z_]+)"/g)) usadas.add(x[1]);
});
for (const x of fs.readFileSync(path.join(RAIZ, "phaser/scenes/master.js"), "utf8").matchAll(/poseConTuPinta\("([a-z_]+)"\)/g)) usadas.add(x[1]);
const SIN_NUMERO_A_LA_VISTA = ["recibiendo", "cansado", "banco", "calden", "pelota_vieja", "festejo"];
usadas.forEach(id => {
  if (SIN_NUMERO_A_LA_VISTA.indexOf(id) >= 0 || !POSES[id]) return;
  assert(POSES[id].numero && POSES[id].numero.alto, "[1] SÍNTOMA: el Master pide '" + id + "' y su número no está medido");
  if (POSES[id].jugadora) assert(POSES[id].numero_jugadora && POSES[id].numero_jugadora.alto, "[1] '" + id + "' de jugadora sin medir");
});
console.log("[1] poses del Master: " + [...usadas].join(", "));

/* [2] */
const M = require("./_escena_de_mentira.js");
const A = M.armar(), W = A.window;
A.reg.set("poses", { poses: POSES });
const pedidos = [];
let tenida = id => null;
W.PampaAvatarArte = {
  poseTenida: (sc, id) => tenida(id),
  renumerarImagen: (sc, src, dst, num, texto) => { pedidos.push({ src, dst, num, texto }); return dst; }
};
const s = A.nueva();
s.textures = { exists: () => true };
s.lookGuardado = () => ({});
const medidas = ["celebracion", "remate", "pared", "de_espaldas"];

s.save = { numero: 9 };
medidas.forEach(id => {
  pedidos.length = 0;
  const k = s.poseConTuPinta(id);
  assert(k === "pose_" + id + "_n9", "[2] SÍNTOMA: '" + id + "' con la 9 sale " + k);
  assert(pedidos.length === 1 && pedidos[0].texto === "9" && pedidos[0].num === POSES[id].numero, "[2] '" + id + "' se escribe con su medida");
});
tenida = id => "pose_" + id + W.PampaGenero.SUFIJO;
pedidos.length = 0;
assert(s.poseConTuPinta("celebracion") === "pose_celebracion" + W.PampaGenero.SUFIJO + "_n9", "[2] la jugadora también");
assert(pedidos[0] && pedidos[0].num === POSES.celebracion.numero_jugadora, "[2] la jugadora con su medida (numero_jugadora)");
tenida = id => null;
s.save = { numero: 10 };
pedidos.length = 0;
assert(s.poseConTuPinta("remate") === "pose_remate" && !pedidos.length, "[2] con el 10, el dibujo tal cual");
s.save = {};
assert(s.poseConTuPinta("remate") === "pose_remate" && !pedidos.length, "[2] sin número elegido, el dibujo tal cual");
s.save = { numero: 9 };
assert(s.poseConTuPinta("recibiendo") === "pose_recibiendo" && !pedidos.length, "[2] sin número pintado, el dibujo tal cual");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
