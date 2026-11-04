/* PAMPA STAR · test de EL PRIMER REMATE GUIADO POR EL PROFE (4/nov, BRECHAS 7)
   La auditoría jugando: con la opción marcada salen 0-0, y quien no aprendió
   a leer EL TOQUE no convierte nunca. El primer EL TOQUE de cada carrera lo
   guía el Profe (toque_ui.js, profeDelToque) con la ventana más ancha
   (balance.toque.profe, logic/toque.js amable). Que aparezca la primera vez
   y no la segunda, que lo amable valga solo para ese intento, que se ayude a
   leer y no a apretar sin mirar, y que el save viejo se lea sin tocarse.
   enter_siempre.test.js sigue en la suite tal cual.
   node phaser/test/profe_toque.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const RAIZ = path.join(__dirname, "..");
const T = require(path.join(RAIZ, "logic", "toque.js"));
const Duel = require(path.join(RAIZ, "logic", "duel.js"));
const SM = require(path.join(RAIZ, "logic", "save_master.js"));
const Te = require(path.join(RAIZ, "logic", "temporada.js"));
const Ma = require(path.join(RAIZ, "logic", "master.js"));
const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "balance.json"), "utf8"));
const DIV = JSON.parse(fs.readFileSync(path.join(RAIZ, "..", "data", "divisiones.json"), "utf8"));
const C = BAL.toque, G = C.profe;

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

assert(BAL.flags.profe_toque === true && typeof BAL.flags._profe_toque === "string", "la perilla flags.profe_toque está prendida y dice qué hace");
assert(G && G.tol > 1 && G.pre_s > 0.8 && G.mirar && G.pegar_tactil && G.pegar_teclado, "lo ajustable vive en balance.toque.profe");

/* ---------- [1] lo amable: se aprende leyendo, no apretando ---------- */
const DT = 1 / 60;
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r()); }
function jugada(s, amable) {
  return T.crearJugada({ semilla: s, cfg: C, amable: amable, jugador: { stats: { tiro: 60, aereo: 60, velocidad: 60 }, aguanteFrac: 1, pie: "der" } });
}
/* los mismos lectores de toque.test.js */
function lector(e, r, ruidoPos, ruidoT) {
  const tec = e.T.h <= C.tecnicas.remate.h[1] ? "remate" : (e.T.h <= C.tecnicas.volea.h[1] ? "volea" : "cabezazo");
  const t = C.tecnicas[tec];
  const obj = { x: e.T.x - t.dx + gauss(r) * ruidoPos, z: e.T.z - e.jug.lado * t.dz + gauss(r) * ruidoPos };
  const ts = e.tT - t.swing + gauss(r) * ruidoT;
  while (!e.fin) { if (!e.golpe && e.t >= ts) T.pegar(e); T.paso(e, DT, e.t >= C.reaccion_s ? obj : null); }
  return e.fin;
}
function alAzar(e, r) {
  const obj = { x: r() * C.cancha.L, z: r() * C.cancha.D }, ts = 0.3 + r() * (e.tT + 0.3);
  while (!e.fin) { if (!e.golpe && e.t >= ts) T.pegar(e); T.paso(e, DT, obj); }
  return e.fin;
}
/* ENTER apenas se puede (al terminar la lectura del Profe), sin moverse */
function enterYa(e) { while (!e.fin) { if (!e.golpe) T.pegar(e); T.paso(e, DT, null); } return e.fin; }
const N = 1500;
function goles(fn, amable) {
  let g = 0;
  const rr = T.rng(99);
  for (let s = 1; s <= N; s++) {
    const z = T.zonaDeContacto(fn(jugada(s, amable), T.rng(s * 7919)), C);
    if (Duel.resolveShot({ rng: rr, shotPower: 70, keeperSkill: 40, zone: z, cfg: BAL.duelo, distancia: 120, tiro: BAL.tiro }).outcome === "gol") g++;
  }
  return g / N;
}
const amable = { tol: G.tol };
const medias = [goles((e, r) => lector(e, r, 0.35, 0.09)), goles((e, r) => lector(e, r, 0.35, 0.09), amable)];
const bien = [goles((e, r) => lector(e, r, 0.12, 0.035)), goles((e, r) => lector(e, r, 0.12, 0.035), amable)];
const azar = [goles(alAzar), goles(alAzar, amable)];
const enter = [goles(enterYa), goles(enterYa, amable)];
console.log("gol en el primer remate, sin y con el Profe: a medias " + medias.map(x => (100 * x).toFixed(1)).join(" → ") +
  " · bien " + bien.map(x => (100 * x).toFixed(1)).join(" → ") + " · al azar " + azar.map(x => (100 * x).toFixed(1)).join(" → ") +
  " · ENTER ya " + enter.map(x => (100 * x).toFixed(1)).join(" → "));
assert(medias[1] >= medias[0] + 0.12, "SÍNTOMA: con el Profe, leyendo a medias no convierte bastante más (" + medias.join(" → ") + ")");
assert(bien[1] >= bien[0], "leyendo bien, con el Profe no se convierte menos");
assert(azar[1] <= 0.04, "al azar, con el Profe, gol 4 de cada 100 o menos (" + azar[1] + ")");
assert(enter[1] <= 0.01, "apretando ENTER sin moverse, con el Profe, gol 1 de cada 100 o menos (" + enter[1] + ")");
assert(jugada(5).amable === null, "sin el Profe la jugada no trae nada amable");
const sinA = lector(jugada(31), T.rng(4)), conNull = lector(jugada(31, null), T.rng(4));
assert(JSON.stringify(sinA) === JSON.stringify(conNull), "sin amable, el remate es el de siempre");

/* ---------- [2] una sola vez por carrera, en la escena ---------- */
const club = "El Bagual de Winifreda";
const carrera = { v: 1, club: club, division: "primera_b", temporadaN: 1, titulos: [], bolsaEventos: [], modFecha: null, racha: 0,
  temporada: Te.crear({ division: "primera_b", miClub: club, rivales: DIV.divisiones.primera_b.rivales, semilla: 7 }) };
function escena(opts) {
  const E = require("./_partido_de_mentira.js").escena(Object.assign({ logica: ["phaser/logic/save_master.js", "phaser/logic/toque.js"], mixins: ["phaser/scenes/toque_ui.js"] }, opts));
  E.ls.setItem("pampa_master_v1", JSON.stringify(carrera));
  return E;
}
const vos = { esVos: true, nombre: "Rodri" }, mateo = { esVos: false, nombre: "Mateo" };
(function () {
  const E = escena({ master: true }), s = E.s;
  assert(s.profeDelToque(mateo) === null && !JSON.parse(E.ls.getItem("pampa_master_v1")).profeToque,
    "si remata un compañero el Profe no aparece ni se gasta");
  const g1 = s.profeDelToque(vos);
  assert(g1 === s.BAL.toque.profe, "SÍNTOMA: el primer EL TOQUE de la carrera no lo guía el Profe");
  assert(JSON.parse(E.ls.getItem("pampa_master_v1")).profeToque === true, "y queda marcado en el save");
  assert(s.profeDelToque(vos) === null, "SÍNTOMA: el segundo EL TOQUE vuelve a traer al Profe");
  /* un partido nuevo de la misma carrera (otra escena, el mismo save) */
  const E2 = escena({ master: true });
  E2.ls.setItem("pampa_master_v1", E.ls.getItem("pampa_master_v1"));
  assert(E2.s.profeDelToque(vos) === null, "en el partido siguiente de la carrera tampoco");
  /* con el almacenamiento bloqueado, la copia de la sesión */
  const E3 = escena({ master: true });
  E3.s.game.registry.set("masterSaveMemoria", JSON.stringify(carrera));
  assert(E3.s.profeDelToque(vos) && JSON.parse(E3.s.game.registry.get("masterSaveMemoria")).profeToque === true,
    "la marca va también a la copia de la sesión (masterSaveMemoria)");
})();
(function () {
  const E = escena({}), s = E.s;
  assert(s.profeDelToque(vos) === null, "en el partido rápido no aparece");
  const E2 = escena({ master: true });
  E2.s.FLAGS.profe_toque = false;
  assert(E2.s.profeDelToque(vos) === null, "con la perilla apagada no aparece");
})();
/* la escena: lo que devuelve el Profe es lo único que hace amable la jugada */
const TQ = fs.readFileSync(path.join(RAIZ, "scenes", "toque_ui.js"), "utf8");
const entrar = TQ.slice(TQ.indexOf("entrarToque(alFinal, origen) {"), TQ.indexOf("toqueFondo() {"));
assert(/var guia = this\.profeDelToque\(j\);/.test(entrar) && /amable: guia,/.test(entrar) && (entrar.match(/amable/g) || []).length === 1,
  "SÍNTOMA: la jugada amable no sale de profeDelToque, o sale de otro lado");
assert(/pre: guia \? guia\.pre_s : 0\.8/.test(entrar), "con el Profe, la pelota espera a que se lea");
assert(/tq\.consigna = guia \? this\.add\.text\(W \/ 2 - 250, [^\n]*\n[^\n]*wordWrap: \{ width: W \/ 2 \+ 250 - 18 \}/.test(entrar),
  "SÍNTOMA: los renglones del Profe no cortan antes del borde y en el teléfono se salen del lienzo");

/* ---------- [3] el save: el viejo se lee sin tocarse ---------- */
const ids = Ma.DIVISIONES.map(d => d.id);
const viejo = SM.sanear(JSON.parse(JSON.stringify(carrera)), ids, {});
assert(viejo.save && !("profeToque" in viejo.save) && viejo.reparado.indexOf("el Profe en EL TOQUE") < 0, "una carrera de antes sale sin el campo: el Profe todavía no habló");
const visto = SM.sanear(Object.assign({}, carrera, { profeToque: true }), ids, {});
assert(visto.save.profeToque === true && visto.reparado.length === viejo.reparado.length, "la marca se conserva sin reparar nada");
const raro = SM.sanear(Object.assign({}, carrera, { profeToque: "sí" }), ids, {});
assert(raro.save.profeToque === true && raro.reparado.indexOf("el Profe en EL TOQUE") >= 0, "una marca sin forma se repara");

/* ---------- [4] en el teléfono la pelota de la espera no pisa "le pegás cuando llega" ----------
   Revisión jugando del 4/nov: con el Profe la pelota espera quieta pre_s y,
   cuando viene del CENTRO DE ESTE LADO, quedaba encima del renglón de
   ¡PEGALE!. Medido con la letra que pone el teléfono (tamTexto) y la pelota
   de 34 px por la escala de su profundidad, en los dos teléfonos de la
   auditoría y con cada origen del sorteo */
const MET = require("./_metricas.js");
const PIEL = require(path.join(RAIZ, "logic", "piel.js"));
function toqueEnElTelefono(f, minuto) {
  const E = escena({ master: true, tactil: true }), s = E.s, W = E.W;
  W.PF = { texto: BAL.tipografia.texto, display: BAL.tipografia.display };
  W.Phaser.Geom.Rectangle.Union = function (a, b) {
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    return { x: x, y: y, width: Math.max(a.right, b.right) - x, height: Math.max(a.bottom, b.bottom) - y };
  };
  W.Phaser.Geom.Rectangle.Overlaps = function () { return false; };
  const crearTexto = s.add.text;
  s.add.text = function (x, y, t, st) {
    const o = crearTexto(x, y, t, st), px = PIEL.tamTexto(parseInt(st.fontSize, 10), f, BAL.legibilidad.telefono);
    o.width = Math.ceil(MET.ancho(o.text.split("\n")[0], { fuente: "texto", px: px }) + o.text.length * BAL.tipografia.letras);
    o.height = Math.round(px * 1.25) * o.text.split("\n").length;
    return o;
  };
  const imagen = function (x, y) {
    const o = s.add.rectangle(x, y, 0, 0); o.type = "Image";
    o.setFlipX = o.setAngle = o.setTexture = o.setDisplaySize = function () { return o; };
    return o;
  };
  s.add.image = imagen;
  s.add.ellipse = function (x, y) { return s.add.rectangle(x, y, 0, 0); };
  const graficos = s.add.graphics;
  s.add.graphics = function () { const g = graficos(); g.fillEllipse = g.strokeEllipse = g.lineBetween = function () { return g; }; return g; };
  s.cineContent = s.add.container();
  s.cineContent.bringToTop = s.cineContent.moveTo = function () { };
  s.cineBG = { clear: function () { } };
  s.textures = { exists: function () { return false; } };
  s.jugadonAbrir = function () { };
  s.toqueFondo = function () { return imagen(0, 0); };
  s.poseDePlano = function () { return "pose"; };
  s.texPelota = function () { return { key: "pelota", esc: 1 }; };
  s.jugadonBoton = function (x, y, w) { return s.add.rectangle(x, y, w, 54); };
  s.st.mios = [{ esVos: true, nombre: "Rodri", stats: { tiro: 60, aereo: 60, velocidad: 60 }, aguante: BAL.aguante.max, pie: "der" }];
  s.st.ctrl = 0; s.st.minuto = minuto;
  s.entrarToque(function () { });
  return s._tq;
}
(function () {
  const vistos = {};
  [[812, 375], [740, 360]].forEach(function (p) {
    const f = PIEL.factorTexto(Math.min(p[0] / 960, p[1] / 540), BAL.legibilidad.telefono);
    for (let m = 1; m <= 60; m++) {
      const tq = toqueEnElTelefono(f, m + 0.37);
      assert(tq.e.amable && tq.pre === G.pre_s, "el toque de la prueba es el guiado por el Profe");
      const queHace = tq.abajo[1], r = 17 * tq.bola.scale, c = queHace.getBounds();
      vistos[tq.e.origen.n] = 1;
      const pisa = tq.bola.x + r > c.left && tq.bola.x - r < c.right && tq.bola.y + r > c.top && tq.bola.y - r < c.bottom;
      assert(!pisa, "SÍNTOMA: en " + p.join("x") + " la pelota quieta del " + tq.e.origen.n + " pisa \"" + queHace.text + "\" (pelota " +
        Math.round(tq.bola.x) + "," + Math.round(tq.bola.y) + " r " + r.toFixed(1) + ", renglón " + Math.round(c.left) + "-" + Math.round(c.right) + " x " + Math.round(c.top) + "-" + Math.round(c.bottom) + ")");
    }
  });
  assert(Object.keys(vistos).length === C.origenes.length, "la prueba pasa por todos los orígenes (" + Object.keys(vistos).join(", ") + ")");
  console.log("[4] en 812x375 y 740x360 la pelota de la espera no pisa el renglón de ¡PEGALE!");
})();

console.log(ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
