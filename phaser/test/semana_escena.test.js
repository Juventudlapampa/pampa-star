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
  /* auditoría jugando del 14/nov: el marco del foco tapaba el segundo renglón de ENTRENAR */
  const efe = s.children.list.find((o) => o.type === "Text" && o.text === SEM.cuatro[0].efecto);
  const btns = s.children.list.filter((o) => o.type === "Rectangle" && o.width === 70);
  assert(!!efe && btns.length === 3 && btns.every((b) => caja(b).y - caja(efe).bottom >= 10), nombre + ": SÍNTOMA: los botones de ENTRENAR quedan a 10 px o más de su texto (" + (efe && btns.length ? Math.round(caja(btns[0]).y - caja(efe).bottom) : "?") + ")");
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

/* [5] revisión jugando del 4/nov: el recuadro ESTA FECHA no tapa el lugar
   ni la pose de lo elegido (la ranura de la figura) */
const aRango = (b) => [b.x, b.x + b.width];
const sePisan = (a, b) => a[0] < b[1] - 0.5 && b[0] < a[1] - 0.5;
[["PC", undefined], ["ventana de 666", 666]].forEach(([nombre, lienzo]) => [{ id: "entrenar", que: "tiro" }, { id: "descansar", que: null }].forEach((el) => {
  const A = M.armar({ lienzo: lienzo });
  A.registry.get("balance").flags.evento_semana_cuatro = false;
  A.registry.set("relatos", JSON.parse(leer("data/relatos.json")));
  A.localStorage.setItem("pampa_master_v1", JSON.stringify(A.carreraNueva()));
  const s = A.nueva(); s.create();
  s.tocar(310, 460);
  require("../logic/semana.js").elegirCuatro(s.save, el.id, el.que);
  const ranuras = [], lugares = [];
  const figura = s.figuraDeAccion;
  s.figuraDeAccion = function (op, x, y, alto, ranura) { if (alto === 66) ranuras.push(ranura); return figura.apply(this, arguments); };
  /* la escena de mentira no carga semana_ui.js: se anota dónde pide el lugar */
  A.window.PampaSemanaUI = { escenario: (sc, x, y, w, h) => { lugares.push({ x: x, y: y, w: w }); } };
  s.vistaSemana(s._semRival, s._semJugar);
  delete A.window.PampaSemanaUI;
  const tFranja = s.children.list.find((o) => o.type === "Text" && /^ESTA FECHA, EN LA CANCHA/.test(o.text));
  const panel = tFranja && s.children.list.find((o) => o.type === "Rectangle" && o.fillColor === 0x0a1f13 && Math.abs(o.fillAlpha - 0.86) < 1e-6 && Math.abs(o.x - tFranja.x) < 0.5);
  /* el primer lugar que se pide es el de la franja; después van los de las tarjetas */
  const lugar = lugares[0];
  assert(!!panel && !!lugar && ranuras.length === 1, nombre + " " + el.id + ": están el recuadro, el lugar y la pose");
  if (!panel || !lugar || ranuras.length !== 1) return;
  /* en el teléfono la franja entera se deja para la escena de cada una */
  if (tFranja.visible === false) { assert(panel.visible === false, nombre + " " + el.id + ": sin la franja tampoco queda su recuadro"); return; }
  const rLugar = [lugar.x - lugar.w / 2, lugar.x + lugar.w / 2];
  assert(!sePisan(aRango(panel.getBounds()), rLugar), nombre + " " + el.id + ": el recuadro no tapa el lugar (" + rLugar.map(Math.round) + " / " + aRango(panel.getBounds()).map(Math.round) + ")");
  assert(!sePisan(aRango(panel.getBounds()), [ranuras[0].x, ranuras[0].x + ranuras[0].w]), nombre + " " + el.id + ": el recuadro no tapa la pose");
}));
console.log("[5] ESTA FECHA al lado del dibujo, sin taparlo");

/* [6] en el teléfono la letra de las tarjetas y de sus escenas llega a
   balance.legibilidad.telefono.min_real_px reales (812x375 y 740x360) */
const CFG = JSON.parse(leer("phaser/data/balance.json")).legibilidad.telefono;
const P = require("../logic/piel.js");
[666, 640].forEach((lienzo) => {
  const s = semana(lienzo, null);
  const zonas = s.children.list.filter((o) => o.type === "Rectangle" && (o.width === 222 || (o.width === 218 && !o.isFilled))).map(caja);
  const chicos = s.children.list.filter((o) => o.type === "Text" && o.visible !== false && zonas.some((R) => { const b = caja(o); return b.x + b.width / 2 > R.x && b.x + b.width / 2 < R.right && b.y + b.height / 2 > R.y && b.y + b.height / 2 < R.bottom; }))
    .filter((o) => P.tamTexto(parseFloat(o.style.fontSize), P.factorDe(s.game), CFG) * lienzo / 960 < CFG.min_real_px - 0.05);
  assert(chicos.length === 0, "a " + lienzo + " de ancho visible nada de las tarjetas queda debajo de " + CFG.min_real_px + " px reales (" + chicos.map((o) => o.text).join(" | ") + ")");
});
console.log("[6] en el teléfono las tarjetas en " + CFG.min_real_px + " px reales o más");

/* [7] en una ventana chica de PC (teclado, sin táctil) el número de tecla
   no pisa el nombre de la tarjeta */
[undefined, 666, 640].forEach((lienzo) => {
  const s = semana(lienzo, null);
  const nums = s.children.list.filter((o) => o.type === "Text" && /^[4-6]$/.test(o.text) && o.style.backgroundColor);
  assert(nums.length === 3, "a " + (lienzo || 960) + ": DESCANSAR, VER AL RIVAL y SALIR llevan su número (" + nums.length + ")");
  nums.forEach((n) => {
    const bn = caja(n);
    const tit = s.children.list.find((o) => o.type === "Text" && o.style.fontStyle === "bold" && SEM.cuatro.some((c) => o.text.replace(/^✓ /, "") === c.n) && Math.abs(caja(o).y - bn.y) < 4 && caja(o).x > bn.x - 20 && caja(o).x < bn.x + 222);
    /* lo escrito y también el ancho donde se envuelve: la escena de mentira
       mide la letra a ojo, el renglón que puede ocupar es lo que manda */
    assert(!!tit && caja(tit).x >= bn.right + 2 && tit.x - tit.style.wordWrap.width / 2 >= bn.right + 2, "a " + (lienzo || 960) + ": el número " + n.text + " no pisa «" + (tit && tit.text) + "»");
  });
});
console.log("[7] los números de tecla, aparte del nombre");

if (mal === 0) console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
else { console.error("\n✗ " + mal + " FALLARON (" + ok + " ok)"); process.exit(1); }
