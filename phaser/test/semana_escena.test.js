/* LA SEMANA CON ESCENA (4/nov, auditoría AA, brechas punto 3).
   Cada una de las cuatro trae su renglón de color en data/semana.json
   (campo "color", en voseo y con lugar de La Pampa) y en pantalla va
   abajo de su tarjeta, con el lugar dibujado. El efecto va primero en
   palabras; el número, en segundo plano.
     [1] los datos: las cuatro tienen color, sin marcadores ni emojis
     [2] en la PC: las cuatro frases se ven, cada una adentro de su escena,
         y JUGAR queda abajo y adentro de la pantalla
     [3] en el teléfono (812x375 y 640 de ancho visible): lo mismo
     [4] la elegida se nota por el marco, no solo por el color
   Corré:  node phaser/test/semana_escena.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const RAIZ = path.resolve(__dirname, "../..");
const M = require("./_escena_de_mentira.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }
const leer = (r) => fs.readFileSync(path.join(RAIZ, r), "utf8");
const SEM = JSON.parse(leer("data/semana.json"));

/* [1] */
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
SEM.cuatro.forEach((c) => {
  assert(typeof c.color === "string" && c.color.length >= 30 && c.color.length <= 80, c.n + ": trae su renglón de color, de 30 a 80 letras (" + c.color + ")");
  assert(!/\[|\]|\{|\}|FALTA|TODO|\.\.\./.test(c.color || ""), c.n + ": sin marcadores sueltos (" + c.color + ")");
  assert(!EMOJI.test(c.color || "") && !/\s—\s|\s–\s/.test(c.color || ""), c.n + ": sin emojis ni rayas de inciso");
  assert(/^[A-ZÁÉÍÓÚÑ]/.test(c.color || ""), c.n + ": el renglón arranca con mayúscula");
});
assert(/más TIRO, PASE o GAMBETA este domingo/.test(SEM.cuatro[0].efecto), "ENTRENAR dice el efecto primero en palabras");
assert(SEM.cuatro.every((c) => !/\b(tienes|puedes|eres|quedas|subes|miras|vienes|sabes)\b/i.test(c.color)), "en voseo, sin tuteo");
console.log("[1] las cuatro con su renglón de color");

/* [2] y [3] */
function semana(lienzo, eleccion) {
  const A = M.armar({ lienzo: lienzo });
  A.registry.get("balance").flags.evento_semana_cuatro = false;   // 4/nov: este test mira la semana sola; el evento de antes lo fija semana_cuatro.test.js
  A.registry.set("relatos", JSON.parse(leer("data/relatos.json")));
  const save = A.carreraNueva();
  A.localStorage.setItem("pampa_master_v1", JSON.stringify(save));
  const s = A.nueva(); s.create();
  s.tocar(310, 460);
  if (eleccion) { require("../logic/semana.js").elegirCuatro(s.save, eleccion.id, eleccion.que); s.vistaSemana(s._semRival, s._semJugar); }
  return s;
}
const caja = (o) => o.getBounds();
/* sin lienzo la escena de mentira no envuelve la letra (la PC): ahí se mira
   que estén y en su lugar; que entren, con la letra envuelta del teléfono */
function revisar(nombre, s, envuelve) {
  const frases = s.children.list.filter((o) => o.type === "Text" && SEM.cuatro.some((c) => c.color === o.text));
  assert(frases.length === 4, nombre + ": se ven las cuatro frases (" + frases.length + ")");
  const tarjetas = s.children.list.filter((o) => o.type === "Rectangle" && o.width === 222).map(caja);
  const marcos = s.children.list.filter((o) => o.type === "Rectangle" && o.width === 218 && o.lineWidth >= 2 && !o.isFilled).map(caja);
  assert(marcos.length === 4, nombre + ": cada frase tiene su escena con marco (" + marcos.length + ")");
  frases.forEach((t) => {
    const b = caja(t), cx = b.x + b.width / 2;
    const suyo = marcos.find((R) => cx > R.x && cx < R.right);
    assert(!!suyo && b.y >= suyo.y && (!envuelve || (b.bottom <= suyo.bottom + 0.5 && b.x >= suyo.x - 0.5 && b.right <= suyo.right + 0.5)), nombre + ": «" + t.text + "» entra en su escena");
    const tar = tarjetas.find((R) => cx > R.x && cx < R.right);
    assert(!!tar && b.y > tar.bottom, nombre + ": la escena va abajo de su tarjeta");
    assert(b.bottom <= 540 && b.y >= 0, nombre + ": la frase queda adentro de la pantalla");
  });
  const jugar = s.children.list.find((o) => o.type === "Text" && /JUGAR/.test(o.text));
  assert(!!jugar && caja(jugar).y > Math.max(...marcos.map((R) => R.bottom)) && caja(jugar).bottom <= 540, nombre + ": JUGAR abajo de las escenas y adentro de la pantalla");
  return marcos;
}
revisar("PC", semana(), false);
/* 812x375: el lienzo de 960x540 se ve a 375/540 = 0,694, o sea 666 de ancho */
revisar("teléfono 812x375", semana(666), true);
revisar("teléfono 640", semana(640), true);
console.log("[2][3] en la PC y en el teléfono las escenas entran");

/* [4] */
const sE = semana(undefined, { id: "descansar", que: null });
const anchos = sE.children.list.filter((o) => o.type === "Rectangle" && o.width === 218 && o.lineWidth >= 2).map((o) => o.lineWidth);
assert(anchos.filter((w) => w >= 5).length === 1 && anchos.filter((w) => w < 5).length === 3, "la elegida lleva el marco grueso y las otras tres, fino (" + anchos.join(",") + ")");
console.log("[4] la elegida se nota por el marco");

if (mal === 0) console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
else { console.error("\n✗ " + mal + " FALLARON (" + ok + " ok)"); process.exit(1); }
