/* ============================================================================
   PAMPA STAR · QUIÉN PATEA EL PENAL (sexta auditoría del 7/nov, brecha 9)

   Visto jugando: la falta fue sobre MATEO, el cartel dijo "Patea 9 MATEO" y
   el frente del penal se abrió para que apuntaras vos, con tu pegada. Ahora
   el cartel y la leyenda del frente dicen que apuntás por él; si la falta
   fue sobre vos, dicen que pateás vos.
     [1] la falta sobre un compañero: el aviso y la leyenda dicen "apuntás por 9 MATEO"
     [2] la falta sobre vos: "Pateás VOS" en el aviso y en la leyenda

   Corré:  node phaser/test/penal_quien_patea.test.js
   ========================================================================== */
"use strict";
var PM = require("./_partido_de_mentira.js");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }

function caso(esVos) {
  var E = PM.escena({ logica: ["phaser/logic/frente.js", "phaser/logic/penal.js"], mixins: ["phaser/scenes/frente_ui.js"] });
  var s = E.s, st = s.st, W = E.W;
  W.Phaser.Math = { Clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); } };
  s.FLAGS = Object.assign({}, s.FLAGS, { tiro_libre: true, penales: true });
  W.PampaFrente.hayFalta = function () { return true; };
  var i = st.mios.findIndex(function (j) { return j.pos === "ATA"; });
  var j = st.mios[i];
  j.numero = 9; j.nombre = "Mateo"; j.esVos = esVos;
  st.ctrl = i; st.posesion = "mia"; j.x = st.W - 60; j.y = st.H / 2;
  var inf = st.rivales.find(function (r) { return r.pos !== "ARQ"; });
  var visto = null;
  s.penalMio = function (aviso) { visto = aviso; };
  s.cobrarFalta({ aFavor: true, infractor: inf, accion: s.BAL.penal.acciones[0], holgura: 0 });
  var arq = st.rivales.find(function (r) { return r.pos === "ARQ"; });
  var fr = { penal: true, esRival: false, foto: { arquero: { numero: arq.numero, nombre: arq.nombre }, defensores: [] } };
  var quien = esVos ? "VOS" : "9 MATEO";
  return { aviso: visto, leyenda: s.frenteLeyenda(fr, quien) };
}

var c = caso(false);
assert(c.aviso && /[Aa]puntás por 9 MATEO/.test(c.aviso), "[1] SÍNTOMA DE 'PATEA 9 MATEO' Y APUNTÁS VOS: el aviso dice que apuntás por él (" + c.aviso + ")");
assert(/[Aa]puntás por 9 MATEO/.test(c.leyenda), "[1] la leyenda del frente, que queda a la vista, también (" + c.leyenda + ")");
console.log("[1] " + String(c.aviso).replace("\n", " / ") + " | " + c.leyenda);

var v = caso(true);
assert(v.aviso && /Pateás VOS/.test(v.aviso) && !/Patea VOS/.test(v.aviso), "[2] la falta sobre vos: el aviso dice que pateás vos (" + v.aviso + ")");
assert(/^Pateás VOS/.test(v.leyenda), "[2] y la leyenda también (" + v.leyenda + ")");
console.log("[2] " + String(v.aviso).replace("\n", " / ") + " | " + v.leyenda);

console.log(mal ? "✗ " + mal + " FALLARON (" + ok + " ok)" : "✓ quién patea el penal: " + ok + " ok");
process.exit(mal ? 1 : 0);
