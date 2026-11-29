/* PAMPA STAR · EL QUE CORRE TIENE EL PELO DE SU RETRATO (auditoría de nov 2026)
   En el cruce el retrato del rival mostraba la vincha y el que corría en la
   cancha tenía la cresta: el dibujo de corrida se repartía sin mirar la cara.
   match.js, identidadDe: entre los dibujos menos usados, a cada uno le toca
   primero el del pelo de su retrato (identidades_manifest.json, "cara").
     [1] cada identidad declara su cara, y esa cara existe en caras_manifest
     [2] con las caras repartidas mitad y mitad, todos corren con su pelo
     [3] si todos tienen la misma cara, el reparto sigue parejo (manda [1] de
         identidad_pareja) y el dorsal pintado no se toca
   node phaser/test/identidad_cara.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const MAN = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "identidades_manifest.json"), "utf8"));
const CARAS = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "caras_manifest.json"), "utf8")).caras.map(c => c.id);
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

MAN.identidades.forEach(d => assert(d.cara && CARAS.indexOf(d.cara) >= 0, "[1] " + d.id + " declara una cara que existe (" + d.cara + ")"));

const E = require("./_partido_de_mentira.js").escena({});
const s = E.s;
s._identMan = MAN;
E.W.PampaAvatar = E.W.PampaAvatar || require("../logic/avatar.js");
s.textures = { exists: () => true };
const NOMR = ["Tomi", "Eze", "Lucho", "Brian", "Kevin", "Axel", "Dylan", "Ian", "Valen", "Ramiro", "Maxi"];
const delR = MAN.identidades.filter(d => d.equipo === "rival");
function probar(caraDe) {
  s._identPlantel = {};
  const riv = NOMR.map((n, k) => ({ nombre: n, numero: k + 1 }));
  s.st = { mios: [], rivales: riv };
  s._pedidoDeBusto = j => ({ base: "cara_" + caraDe(j) });
  const cuenta = {}; let coinciden = 0;
  riv.forEach(j => {
    const k = s.identidadDe(j, true), d = delR.find(x => "ident_" + x.id === k);
    cuenta[k] = (cuenta[k] || 0) + 1;
    if (d.cara === caraDe(j)) coinciden++;
  });
  return { cuenta, coinciden, riv };
}
/* [2] el del dorsal pintado con la cara de su dibujo, y el resto alternado */
const porDorsal = {}; delR.forEach(d => { porDorsal[d.dorsal] = d.cara; });
const mitad = j => porDorsal[j.numero] || delR[j.numero % 2].cara;
const A = probar(mitad);
assert(A.coinciden >= NOMR.length - 1, "[2] SÍNTOMA: con las caras mitad y mitad, corren con otro pelo (" + A.coinciden + " de " + NOMR.length + ")");
const vA = Object.values(A.cuenta);
assert(Math.max.apply(null, vA) - Math.min.apply(null, vA) <= 1, "[2] y el reparto sigue parejo " + JSON.stringify(A.cuenta));

/* [3] todos con la misma cara */
const B = probar(() => delR[0].cara);
const vB = Object.values(B.cuenta);
assert(vB.length === delR.length && Math.max.apply(null, vB) - Math.min.apply(null, vB) <= 1, "[3] con una sola cara, parejo igual " + JSON.stringify(B.cuenta));
delR.forEach(d => { const j = B.riv.find(p => p.numero === d.dorsal); if (j) assert(s.identidadDe(j, true) === "ident_" + d.id, "[3] el " + d.dorsal + " conserva su dibujo"); });

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
