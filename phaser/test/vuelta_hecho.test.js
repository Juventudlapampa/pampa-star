/* PAMPA STAR · LA VUELTA COBRA LO QUE PROMETIÓ LA SEMANA (quinta auditoría, 7/nov, brecha 6)
   El hecho del hermanito decía "si hacés un gol ya sabemos para quién es";
   hacías el gol y LA VUELTA no lo nombraba. Lo que fija este test:
     [1] la lógica: la opción con "vuelta" da su línea (gol si hiciste alguno,
         si no la del resultado); sin la clave que toca, o sin hecho, null
     [2] los textos: cada "vuelta" con claves conocidas, sin marcadores
         sueltos, con el género de quien juega; los eventos que también salen
         en la pensión no nombran el micro, la plaza ni la tranquera
     [3] master.js REAL: modFecha se limpia al volver del partido, y antes de
         limpiarlo el hecho pasa al resultado; LA VUELTA lo dice en pantalla
   node phaser/test/vuelta_hecho.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const C = require("../logic/capitulos.js"), V = require("../logic/vida.js");
const VIDA = json("data/eventos_temporada.json"), FIN = json("data/final.json"), CAP = FIN.historia;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const ev = id => VIDA.eventos.find(e => e.id === id);
const hechoDe = (id, i) => { const m = V.aplicarEleccion(ev(id), i); return { eventoId: m.eventoId, opcionIdx: m.opcionIdx }; };
const sv = { club: "El Bagual de Winifreda", pueblo: "Winifreda", division: "primera_b", temporadaN: 1, temporada: { fecha: 2 } };

/* [1] */
(function () {
  const h = hechoDe("hermanito", 0), vh = ev("hermanito").opciones[0].vuelta;
  assert(h.opcionIdx === 0, "[1] aplicarEleccion dice qué opción se eligió");
  assert(C.lineaDelHecho(sv, CAP, { golesMio: 1, golesRival: 2, golesVos: 1, hecho: h }, VIDA) === vh.gol, "[1] hiciste un gol: el hermanito lo grita, aunque se pierda");
  assert(C.lineaDelHecho(sv, CAP, { golesMio: 2, golesRival: 0, golesVos: 0, hecho: h }, VIDA) === vh.gano, "[1] sin gol tuyo y ganando, la de ganar");
  assert(C.lineaDelHecho(sv, CAP, { golesMio: 0, golesRival: 1, golesVos: 0, hecho: h }, VIDA) === vh.perdio, "[1] perdiendo, la de perder");
  const h2 = hechoDe("hermanito", 1);
  assert(C.lineaDelHecho(sv, CAP, { golesMio: 1, golesRival: 1, golesVos: 0, hecho: h2 }, VIDA) === null, "[1] sin la clave que toca (empate), null: queda la línea de siempre");
  assert(C.lineaDelHecho(sv, CAP, { golesMio: 1, golesRival: 1, golesVos: 1, hecho: h2 }, VIDA) === null, "[1] la opción que no prometía el gol no lo cobra");
  assert(C.lineaDelHecho(sv, CAP, { golesMio: 2, golesRival: 0, golesVos: 1 }, VIDA) === null, "[1] sin hecho, null");
  assert(C.lineaDelHecho(sv, CAP, { golesMio: 2, golesRival: 0, hecho: { eventoId: "pampero", opcionIdx: 0 } }, VIDA) === null, "[1] un evento sin vuelta, null");
  const pueblo = C.lineaDelHecho(sv, CAP, { golesMio: 2, golesRival: 0, golesVos: 0, hecho: hechoDe("micro", 0) }, VIDA);
  assert(pueblo && pueblo.indexOf("Winifreda") >= 0 && pueblo.indexOf("{") < 0, "[1] {pueblo} se pone (" + pueblo + ")");
  const asado = { golesMio: 1, golesRival: 1, golesVos: 0, hecho: hechoDe("asado", 0) };
  const jdor = C.lineaDelHecho(sv, CAP, asado, VIDA), jdora = C.lineaDelHecho(Object.assign({ genero: "jugadora" }, sv), CAP, asado, VIDA);
  assert(/callado /.test(jdor) && /callada /.test(jdora), "[1] con el género de quien juega (" + jdor + " / " + jdora + ")");
})();

/* [2] */
(function () {
  const CLAVES = ["gol", "gano", "empato", "perdio"];
  const LOCAL = /micro|plaza|tranquera|ruta/i;
  let n = 0;
  VIDA.eventos.forEach(e => e.opciones.forEach((o, i) => {
    if (!o.vuelta) return;
    n++;
    Object.keys(o.vuelta).forEach(k => {
      const t = o.vuelta[k];
      assert(CLAVES.indexOf(k) >= 0, "[2] " + e.id + "[" + i + "]: clave desconocida " + k);
      assert(typeof t === "string" && t.length > 20 && t.length < 160, "[2] " + e.id + "[" + i + "]." + k + ": una o dos frases");
      assert(C.poner(t, sv, CAP).replace(/\{o\|a\}/g, "").indexOf("{") < 0, "[2] " + e.id + "[" + i + "]." + k + ": marcador suelto");
      assert(!/[—–]/.test(t), "[2] " + e.id + "[" + i + "]." + k + ": sin rayas");
      const pension = !e.divisiones || e.divisiones.some(d => d === "nacional" || d === "mundial");
      const soloPension = e.divisiones && e.divisiones.every(d => d === "nacional" || d === "mundial");
      if (pension && !soloPension) assert(!LOCAL.test(t), "[2] " + e.id + " también sale en la pensión: " + t);
    });
  }));
  assert(ev("capitan").opciones[0].vuelta.empato, "[2] hablaste en el vestuario y empataron: LA VUELTA también lo nombra");
  ["hermanito", "milanesas", "micro", "capitan", "radio", "encomienda", "diario", "himno", "asado", "fiesta", "examen", "veedor", "clasico"].forEach(id => {
    assert(ev(id).opciones.some(o => o.vuelta), "[2] " + id + " promete algo y LA VUELTA lo cobra");
  });
  assert(ev("milanesas").opciones[1].vuelta.gano && ev("milanesas").opciones[1].vuelta.perdio, "[2] las milanesas que esperan a la vuelta, ganes o pierdas");
  console.log("[2] " + n + " opciones con su vuelta");
})();

/* [3] */
(function () {
  const M = require("./_escena_de_mentira.js");
  const A = M.armar({ logicaExtra: ["phaser/logic/final.js", "phaser/logic/capitulos.js"], escena: "phaser/scenes/capitulo_ui.js" });
  A.reg.set("final", FIN);
  const base = A.carreraNueva();
  base.modFecha = V.aplicarEleccion(ev("hermanito"), 0);
  const c = { temporadaN: base.temporadaN | 0, fecha: base.temporada.fecha | 0 };
  base.resultadoPendiente = { temporadaN: c.temporadaN, fecha: c.fecha, golesMio: 2, golesRival: 1, golesVos: 1, hiceGol: true, aguanteFinalFrac: 0.5, golpeFuerte: false };
  A.localStorage.setItem("pampa_master_v1", JSON.stringify(base));
  const s = A.nueva();
  s.textures.exists = () => true;
  s.escribir = function (obj, txt, quien, fin) { obj.setText(txt); if (fin) fin(); };
  s.completarEscritura = function () { return false; };
  s.create();
  const guard = JSON.parse(A.localStorage.getItem("pampa_master_v1"));
  assert(guard.modFecha === null, "[3] el hecho de la semana se limpia al volver (nunca se arrastra)");
  assert(s._ultimo && s._ultimo.hecho && s._ultimo.hecho.eventoId === "hermanito" && s._ultimo.hecho.opcionIdx === 0, "[3] y antes de limpiarlo pasa al resultado");
  const linea = ev("hermanito").opciones[0].vuelta.gol;
  assert(s.textos().some(t => t.indexOf(linea) === 0), "SÍNTOMA: LA VUELTA cobra el gol del hermanito (" + s.textos().filter(t => /\n\n/.test(t)).join(" | ").slice(0, 160) + ")");
})();

console.log((mal ? "✗" : "✓") + " vuelta_hecho: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
