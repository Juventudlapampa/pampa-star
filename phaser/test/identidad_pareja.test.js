/* PAMPA STAR · LOS DIBUJOS DE CORRIDA SE REPARTEN PAREJO (auditoría jugando del 14/nov)
   Por nombre, 6 de los 10 compañeros corrían con los rulos y 9 de los 11
   rivales con el flequillo (medido en el navegador con el plantel real).
   match.js, identidadDe: quien lleva el dorsal pintado se queda con su dibujo
   y el resto se reparte por número entre los menos usados.
     [1] con el plantel del partido, ningún dibujo lo usan dos más que otro
     [2] el dorsal pintado sigue mandando
     [3] VOS no cuenta (corre con la pose del héroe) y un jugador que no está
         en el plantel sigue con el reparto por nombre
   node phaser/test/identidad_pareja.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const MAN = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "identidades_manifest.json"), "utf8"));
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const E = require("./_partido_de_mentira.js").escena({});
const s = E.s;
s._identMan = MAN;
E.W.PampaAvatar = E.W.PampaAvatar || require("../logic/avatar.js");
s.textures = { exists: () => true };
const NOM = ["Thiago", "Lautaro", "Benja", "Mati", "Bruno", "Facu", "Nico", "Santi", "Mateo", "VOS", "Juan"];
const NOMR = ["Tomi", "Eze", "Lucho", "Brian", "Kevin", "Axel", "Dylan", "Ian", "Valen", "Ramiro", "Maxi"];
const equipo = (noms, conVos) => noms.map((n, k) => ({ nombre: n, numero: k + 1, esVos: conVos && n === "VOS" }));

[[false, NOM], [true, NOMR]].forEach(([esRival, noms]) => {
  s._identPlantel = {};
  s.st = { mios: equipo(NOM, true), rivales: equipo(NOMR, false) };
  const plantel = esRival ? s.st.rivales : s.st.mios;
  const del = MAN.identidades.filter(d => d.equipo === (esRival ? "rival" : "mio"));
  const cuenta = {};
  plantel.filter(j => !j.esVos).forEach(j => { const k = s.identidadDe(j, esRival); cuenta[k] = (cuenta[k] || 0) + 1; });
  const v = Object.values(cuenta);
  assert(Object.keys(cuenta).length === del.length, "[1] " + (esRival ? "rivales" : "compañeros") + ": salen los " + del.length + " dibujos (" + JSON.stringify(cuenta) + ")");
  assert(Math.max.apply(null, v) - Math.min.apply(null, v) <= 1, "[1] SÍNTOMA: " + (esRival ? "rivales" : "compañeros") + " desparejos " + JSON.stringify(cuenta));
  del.forEach(d => {
    const j = plantel.find(p => p.numero === d.dorsal && !p.esVos);
    if (j) assert(s.identidadDe(j, esRival) === "ident_" + d.id, "[2] el " + d.dorsal + " corre con su dibujo " + d.id);
  });
  console.log("[1] " + (esRival ? "rivales" : "compañeros") + " " + JSON.stringify(cuenta));
});

s._identPlantel = {};
const suelto = { nombre: "Ramiro", numero: 14 };
const delM = MAN.identidades.filter(d => d.equipo === "mio");
assert(s.identidadDe(suelto, false) === "ident_" + delM[E.W.PampaAvatar.hashSemilla("Ramiro") % delM.length].id, "[3] fuera del plantel, por nombre");
const vos = s.st.mios.find(j => j.esVos);
assert(!s._identPlantel.mio || !s._identPlantel.mio.has(vos), "[3] VOS no ocupa un dibujo del reparto");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
