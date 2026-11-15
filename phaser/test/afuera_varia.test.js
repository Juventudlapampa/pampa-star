/* PAMPA STAR · EL CARTEL DEL AFUERA NO SE REPITE (auditoría jugando del 14/nov)
   Dos remates afuera dieron la misma frase exacta: el cartel decía siempre
   "Se fue por centímetros.", también el remate de lejos que ni llegó.
     [1] duel.js marca porPoco: el afuera que le ganó al arquero y se abrió por
         la zona es por poco; el de lejos, no
     [2] match.js, desenlaceRemate: dos afueras seguidos no repiten frase, la
         lista se recorre entera antes de volver, y el de lejos no dice
         "centímetros" ni "rozando"
   node phaser/test/afuera_varia.test.js */
"use strict";
const D = require("../logic/duel.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

/* [1] */
(function () {
  const sec = vals => { let i = 0; return () => vals[i++ % vals.length]; };
  const porZona = D.resolveShot({ shotPower: 99, keeperSkill: 0, zone: { bonus: 0, fuera: 1, gy: 0 }, rng: sec([0, 0]) });
  assert(porZona.outcome === "afuera" && porZona.porPoco === true, "[1] le ganó al arquero y se abrió: porPoco (" + porZona.outcome + ", " + porZona.porPoco + ")");
  const deLejos = D.resolveShot({ shotPower: 0, keeperSkill: 99, distancia: 2000, zone: { bonus: 0, fuera: 0, gy: 0 }, rng: sec([0.999, 0]) });
  assert(deLejos.outcome === "afuera" && deLejos.porPoco === false, "[1] el de lejos que no llegó: no es porPoco (" + deLejos.outcome + ", " + deLejos.porPoco + ")");
  const gol = D.resolveShot({ shotPower: 99, keeperSkill: 0, zone: { bonus: 0, fuera: 0, gy: 0 }, rng: sec([0]) });
  assert(gol.porPoco === false, "[1] el gol no es un afuera por poco");
})();

/* [2] */
(function () {
  const E = require("./_partido_de_mentira.js").escena({});
  const s = E.s;
  s._afueraDichos = {};
  s.textoSaqueCorto = () => " Saca él desde el fondo.";
  E.W.PampaPartido.saqueArquero = () => ({});
  ["por_poco", "lejos"].forEach(tipo => {
    const vistas = [];
    for (let n = 0; n < 24; n++) {
      const d = s.desenlaceRemate({ outcome: "afuera", porPoco: tipo === "por_poco" }, { diferir: true });
      vistas.push(d.sub);
      assert(d.titulo === "¡AFUERA!", "[2] el título sigue siendo ¡AFUERA!");
    }
    for (let n = 1; n < vistas.length; n++) assert(vistas[n] !== vistas[n - 1], "[2] SÍNTOMA: dos afueras seguidos (" + tipo + ") con la misma frase: " + vistas[n]);
    const primeras = new Set(vistas.slice(0, 4));
    assert(primeras.size === 4, "[2] " + tipo + ": las cuatro frases salen antes de repetir (" + primeras.size + ")");
    if (tipo === "lejos") assert(vistas.every(v => !/centímetros|rozando|pegada/.test(v)), "[2] el de lejos no dice que fue por poco");
  });
  const sinDato = s.desenlaceRemate({ outcome: "afuera" }, { diferir: true });
  assert(!/lejos|torcida|desviada|alta/.test(sinDato.sub), "[2] sin el dato (frente, definición) va la de por poco: " + sinDato.sub);
  console.log("[2] cartel del afuera: " + sinDato.sub);
})();

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
