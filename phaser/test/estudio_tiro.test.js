/* PAMPA STAR · "te está estudiando el TIRO" (sexta auditoría del 7/nov, BRECHAS 8)
   En la fecha 3 salió el aviso y el TIRO entró igual; en defensa el estudio
   bajaba QUITE de 59 a 36-47 y en ataque no se vio mover el TIRO.
   Lo que hay: la lectura (logic/partido.js, repeticion y pesosCPU) corre a
   la CPU hacia el BLOQUEO, que es lo que le gana al TIRO, y chanceDuelo lo
   cuenta igual que con GAMBETA y PARED. Lo que lee la CPU es el duelo con
   el marcador, no el remate al arco: si ganás el duelo, pateás como siempre,
   y por eso puede entrar igual. El aviso sale también un paso antes de que
   te lean (las dos últimas iguales), y ahí el % todavía no se mueve: es el
   aviso para cambiar a tiempo. El TIRO libre no tiene duelo ni aviso.
   node phaser/test/estudio_tiro.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..");
const P = require(path.join(RAIZ, "logic", "partido.js"));
const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "balance.json"), "utf8"));
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

function partido() {
  const plantel = [];
  for (let i = 0; i < 11; i++) plantel.push({ nombre: "J" + i, esVos: i === 9 });
  const st = P.crearPartido({ bal: BAL, plantel, rival: "Test" });
  P.kickoff(st, "mia");
  return st;
}
const pct = (st, id) => {
  const a = P.accionesAtaque(st).find(x => x.id === id);
  return Math.round(100 * P.chanceDuelo(st, { accion: id, poder: a.poder }).chance);
};

for (const id of ["tiro", "gambeta", "pared"]) {
  const st = partido(), antes = pct(st, id);
  /* las dos últimas iguales: el aviso sale y el % todavía no se mueve */
  st.ultimas = { ataque: [id, id], defensa: [] };
  assert(P.teEstudian(st, "ataque") === id && pct(st, id) === antes, id + ": con las dos últimas iguales avisa y el % queda (" + antes + ")");
  /* ya te leyeron: el % baja */
  st.repeticion = { ataque: { [id]: 3 }, defensa: {} };
  const leido = pct(st, id);
  assert(P.teEstudian(st, "ataque") === id && leido <= antes - 8, id + ": leído, el % baja al menos 8 (" + antes + " a " + leido + ")");
  /* lo que se juega es lo que se mostró: resolverDuelo sale de chanceDuelo
     (eso lo mide duelo_justo.test.js con el TIRO adentro) */
}

/* el TIRO lo lee el BLOQUEO, y no otra defensa */
{
  const st = partido();
  st.repeticion = { ataque: { tiro: 3 }, defensa: {} };
  const w = P.pesosCPU(st), base = BAL.partido.cpu_pesos;
  assert(w.bloqueo > base.bloqueo && w.quite < base.quite && w.corte < base.corte, "leído el TIRO, la CPU se corre al BLOQUEO (" + JSON.stringify(w) + ")");
}

console.log("estudio_tiro: " + ok + " ok, " + mal + " mal");
if (mal) process.exit(1);
