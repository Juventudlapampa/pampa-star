/* PAMPA STAR · test de LA VIÑETA DE PICHI ENTRA EN SU GLOBO (auditoría jugando
   del 14/nov). El cierre del partido ("¡Final! Goleada con todas las
   letras...") se cortaba contra el borde del globo: el globo mide 176 de alto
   y la letra iba fija a 24 px. Medido en el navegador con la letra del juego,
   31 de las 80 frases de viñeta no entraban. Ahora match.js, _pintarVinieta,
   baja la letra de a 2 px hasta que la frase entre (piso de 14).
   La medida de acá imita la de Phaser con la letra de texto (0,45 em por
   letra, 1,25 de interlínea) y el ancho del globo de la PC (196 - 24).
   node phaser/test/vinieta_entra.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const REL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "relatos.json"), "utf8")).relator;
const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "phaser", "data", "balance.json"), "utf8")).relator;

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const E = require("./_partido_de_mentira.js").escena({});
const s = E.s;
const ANCHO = 196 - 24;
function textoQueMide() {
  const t = { px: 24, text: "" };
  const medir = () => {
    const porRenglon = Math.max(1, Math.floor(ANCHO / (t.px * 0.45)));
    let renglones = 1, largo = 0;
    t.text.split(" ").forEach(p => {
      if (largo && largo + 1 + p.length > porRenglon) { renglones++; largo = p.length; } else largo += (largo ? 1 : 0) + p.length;
    });
    t.height = renglones * t.px * 1.25;
  };
  t.setFontSize = v => { t.px = parseInt(v, 10); medir(); return t; };
  t.setText = v => { t.text = String(v); medir(); return t; };
  return t;
}
s._vin = { visible: false, setVisible(v) { this.visible = v; return this; } };
s._vinTxt = textoQueMide();
s._vinAlto = 176;
s.tickerTxt = { setAlpha() { return this; } };
s.tweens = { killTweensOf() {}, addCounter() { return { remove() {} }; } };
s.BAL = { relator: BAL };

const claves = Object.keys(REL).filter(k => Array.isArray(REL[k]) && BAL.fuertes.some(f => k === f || k.indexOf(f + "_") === 0));
let n = 0, achicadas = 0;
claves.forEach(k => REL[k].forEach(f0 => {
  const f = f0.replace(/\{[a-z]+\}/g, "Intendente Alvear");
  s._pintarVinieta(f);
  n++;
  if (s._vinTxt.px < 24) achicadas++;
  assert(s._vinTxt.height <= s._vinAlto - 16, "SÍNTOMA: " + k + " se corta en el globo (" + Math.round(s._vinTxt.height) + " de " + (s._vinAlto - 16) + " a " + s._vinTxt.px + " px): " + f);
  assert(s._vinTxt.px >= 14, k + ": la letra no baja de 14 px");
}));
assert(n > 40, "están las frases de viñeta (" + n + ")");
s._pintarVinieta("¡GOL!");
assert(s._vinTxt.px === 24, "la frase corta vuelve a la letra grande");
console.log(n + " frases de viñeta, " + achicadas + " con la letra más chica para entrar");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
