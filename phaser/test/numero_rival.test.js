/* PAMPA STAR · test del NÚMERO DEL RIVAL (auditoría del 14/nov). Los rivales
   corrían todos con el 10 (o el 5) pintado: la camiseta a rayas no se podía
   borrar, porque el color más cercano dejaba una mancha naranja que cortaba
   las rayas. Ahora las dos identidades del rival traen numero y numero_izq
   con rayas: true, y logic/halo.js (seguirRayas) rellena cada píxel del
   número caminando por la dirección de las rayas.
   El remate de cada uno también (remate.numero): sin él, remateDe le daba
   al rival de otro número la copia naranja lisa.
   node phaser/test/numero_rival.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const HALO = require(path.join(__dirname, "..", "logic", "halo.js"));
const PNG = require("./_png.js");
const MAN = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "identidades_manifest.json"), "utf8"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const oscuro = (d, i) => d[i] + d[i + 1] + d[i + 2] < 200;
const blanco = (d, i) => d[i + 3] >= 250 && d[i] > 190 && d[i + 1] > 190 && d[i + 2] > 190;

const rivales = MAN.identidades.filter(d => d.equipo === "rival");
assert(rivales.length === 2, "[1] están los dos rivales");
rivales.forEach(d => {
  [["", d.numero], ["_izq", d.numero_izq], ["_remate", d.remate && d.remate.numero]].forEach(([suf, num]) => {
    const n = d.id + suf;
    assert(num && num.rayas === true && num.alto > 0 && num.caja[0] < num.centro[0] && num.centro[0] < num.caja[2], "[1] " + n + ": número medido, a rayas");
    if (!num) return;
    const img = PNG.leer(fs.readFileSync(path.join(RAIZ, "assets/_fuente/poses/" + n + ".png")));
    const W = img.ancho, H = img.alto, D = img.datos;
    const z = HALO.cajaDeNumero(num, W, H, 0, 0);
    let b0 = 0, enNumero = [];
    for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) if (blanco(D, (y * W + x) * 4)) { b0++; enNumero.push(y * W + x); }
    assert(b0 > 300, "[2] " + n + ": control, el número está en la caja (" + b0 + " blancos)");
    /* lo oscuro de la camiseta a los costados (las rayas), en los mismos
       renglones que el número y a 6-26 px de la caja: un anillo entero
       agarraba el cuello y dos rayas de más en el remate del flequillo */
    let anillo = 0, anOsc = 0;
    for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0 - 26; x <= z.x1 + 26; x++) {
      if (x >= z.x0 - 6 && x <= z.x1 + 6) continue;
      const i = (y * W + x) * 4;
      if (D[i + 3] < 250) continue;
      anillo++; if (oscuro(D, i)) anOsc++;
    }
    HALO.borrarNumero(D, W, H, z);
    let quedan = 0, osc = 0;
    enNumero.forEach(p => { if (blanco(D, p * 4)) quedan++; if (oscuro(D, p * 4)) osc++; });
    assert(quedan === 0, "[2] SÍNTOMA: " + n + " deja " + quedan + " píxeles del número");
    const fa = anOsc / anillo, fn = osc / enNumero.length;
    assert(Math.abs(fn - fa) < 0.15, "[2] SÍNTOMA: " + n + ": las rayas siguen adentro (" + (fn * 100).toFixed(0) + "% oscuro donde estaba el número, " + (fa * 100).toFixed(0) + "% alrededor)");
    console.log("[2] " + n + ": " + b0 + " píxeles borrados; raya oscura " + (fn * 100).toFixed(0) + "% adentro, " + (fa * 100).toFixed(0) + "% alrededor");
  });
});

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
