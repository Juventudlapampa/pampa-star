/* PAMPA STAR · LA VUELTA DE LOCAL NO SUBE AL MICRO (auditoría jugando del 14/nov)
   Jugaste de local y LA VUELTA decía "en el micro de vuelta cantan hasta la
   tranquera". Lo que fija este test:
     [1] logic/capitulos.js, lineaDeVuelta: de local nunca el micro, la ruta ni
         el empate afuera (data/final.json, localidad_visita); de visitante sí
         pueden salir
     [2] los eventos de viaje (el micro de la hinchada, el colectivo roto, el
         Regional a cuatrocientos kilómetros) salen solo si jugás afuera
     [3] lo que un hecho de la semana cobra en LA VUELTA, si el evento puede
         tocar de local, no sube al micro
   node phaser/test/vuelta_local.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const C = require("../logic/capitulos.js"), V = require("../logic/vida.js");
const VIDA = json("data/eventos_temporada.json"), CAP = json("data/final.json").historia;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }
const VIAJE = /micro|ruta|afuera/i;

/* [1] */
(function () {
  const partido = (deLocal, n, fecha) => ({
    club: "El Bagual", pueblo: "Winifreda", division: "primera_a", temporadaN: n,
    temporada: { miClub: "El Bagual", fecha: fecha, fixture: [[], [deLocal ? { local: "El Bagual", visita: "Toay" } : { local: "Toay", visita: "El Bagual" }]] }
  });
  const vistas = { true: [], false: [] };
  [true, false].forEach(deLocal => {
    for (let n = 0; n < 30; n++) [[2, 0], [1, 1], [0, 1]].forEach(([m, r]) => vistas[deLocal].push(C.lineaDeVuelta(partido(deLocal, n, 2), CAP, { golesMio: m, golesRival: r })));
  });
  const enMicro = vistas.true.filter(l => VIAJE.test(l));
  assert(enMicro.length === 0, "[1] SÍNTOMA: de local, LA VUELTA sube al micro (" + enMicro[0] + ")");
  assert(vistas.false.some(l => VIAJE.test(l)), "[1] de visitante, el micro y la ruta siguen saliendo");
  ["gano", "empato", "perdio"].forEach(r => {
    assert(CAP.vuelta.localidad[r].length >= 2, "[1] de local hay más de una línea cuando " + r);
    assert(CAP.vuelta.localidad[r].every(l => !VIAJE.test(l)), "[1] localidad." + r + " no viaja");
  });
  console.log("[1] " + vistas.true.length + " vueltas de local sin micro; de visitante, " + vistas.false.filter(l => VIAJE.test(l)).length + " con viaje");
})();

/* [2] */
(function () {
  const ev = id => VIDA.eventos.find(e => e.id === id);
  ["micro", "colectivo", "viaje_largo"].forEach(id => {
    const e = ev(id), d = (e.divisiones || ["primera_a"])[0];
    assert(!V.aplicaCondicion(e, { division: d, visita: false }), "[2] SÍNTOMA: '" + id + "' sale jugando de local");
    assert(V.aplicaCondicion(e, { division: d, visita: true }), "[2] '" + id + "' sale de visitante");
  });
  const MS = fs.readFileSync(path.join(RAIZ, "phaser/scenes/master.js"), "utf8");
  assert(/visita: \(\(t\.fixture \|\| \[\]\)\[t\.fecha\] \|\| \[\]\)\.some\(p => p\.visita === t\.miClub\)/.test(MS), "[2] master.js le dice al sorteo si la fecha que viene es afuera");
  console.log("[2] los eventos de viaje, solo de visitante");
})();

/* [3] */
(function () {
  let n = 0;
  VIDA.eventos.forEach(e => {
    if (e.condicion === "visita") return;
    e.opciones.forEach((o, i) => Object.keys(o.vuelta || {}).forEach(k => {
      n++;
      assert(!/micro/i.test(o.vuelta[k]), "[3] " + e.id + "[" + i + "]." + k + " puede tocar de local y sube al micro: " + o.vuelta[k]);
    }));
  });
  console.log("[3] " + n + " líneas de hechos que pueden tocar de local, sin micro");
})();

console.log((mal ? "✗" : "✓") + " vuelta_local: " + ok + " ok, " + mal + " mal");
if (mal) process.exit(1);
