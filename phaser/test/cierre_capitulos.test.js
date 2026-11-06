/* PAMPA STAR · EL CIERRE DEL ARCO (4/nov, pedido de Rodri)
   Que la historia "llegue al corazón": en la segunda entrevista Nito cita lo
   que decidiste en el fichaje y en la convocatoria, y TU CARRERA dice una
   línea por capítulo vivido. Con capítulos, sin capítulos y como jugadora.
   node phaser/test/cierre_capitulos.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const T = require("../logic/temporada.js"), Ma = require("../logic/master.js");
const Fi = require("../logic/final.js"), C = require("../logic/capitulos.js"), V = require("../logic/vida.js");
const VIDA = json("data/eventos_temporada.json"), ENT = json("data/entrevista.json"), FIN = json("data/final.json");
const H = FIN.historia;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const club = "El Bagual de Winifreda";
const DIV = json("data/divisiones.json");
function carrera(genero) {
  const s = { v: 1, club, pueblo: "Winifreda", division: "primera_b", temporadaN: 1, titulos: [],
    origen: V.aplicarOrigen(VIDA, [0, 0, 0]), historial: [], golesTuyosTemporada: 0,
    temporada: T.crear({ division: "mundial", miClub: club, rivales: DIV.divisiones.mundial.rivales, semilla: 7 }) };
  if (genero) s.genero = genero;
  return s;
}
/* vive cada capítulo con la opción de la lista, división por división */
function vivir(s, elecciones) {
  Object.keys(elecciones).forEach(div => { s.division = div; C.elegir(s, H, elecciones[div]); s.temporadaN++; });
  return s;
}
const todas = { primera_b: 0, primera_a: 0, regional: 1, nacional: 1, mundial: 0 };

/* ── con capítulos ── */
const s = vivir(carrera(), todas);
const charla = Fi.segundaEntrevista(s, VIDA.origen, ENT, FIN.cierre, null, H);
const textos = charla.map(l => l.texto);
const noche = H.capitulos.nacional.opciones[1].texto;
const bolso = C.poner(H.capitulos.mundial.opciones[0].texto, s, H);
assert(textos.some(t => t.indexOf("«" + noche + "»") >= 0 && t.indexOf("Dársena Sur") >= 0), "Nito cita la primera noche en la pensión del club que te fichó");
assert(textos.some(t => t.indexOf("«" + bolso + "»") >= 0 && t.indexOf(club) >= 0 && t.indexOf("La Selección") >= 0), "Nito cita lo que te llevaste al Mundial, con tu club en el texto");
assert(textos.indexOf(FIN.cierre.capitulos.nacional.vos[1]) >= 0, "y vos contestás según lo que elegiste en el fichaje");
assert(charla[charla.length - 1].texto.indexOf("cierro la libretita") >= 0, "la libretita se cierra al final, después de los capítulos");
assert(textos.every(t => !/\{[^}]*\}/.test(t)), "no queda ningún marcador sin resolver");

const tc = Fi.tuCarrera(T, s, Ma.DIVISIONES, null, FIN);
assert(tc.capitulos.length === 5, "TU CARRERA: una línea por capítulo vivido (" + tc.capitulos.length + ")");
assert(tc.capitulos[1] === "La Primera A · La ruta: jugaste donde hizo falta", "la línea de la Primera A, tal cual (" + tc.capitulos[1] + ")");
assert(tc.capitulos[4] === "El Mundial · La convocatoria: te llevaste la camiseta de " + club, "la del Mundial pone tu club (" + tc.capitulos[4] + ")");

/* 5/nov, cuarta auditoría: cada temporada con su camiseta y el recorrido sin repetir */
const conHist = vivir(carrera(), todas);
conHist.historial = Ma.DIVISIONES.map((d, i) => ({ temporada: i + 1, division: d.id, puesto: 1, pj: 1, g: 1, e: 0, p: 0, gf: 1, gc: 0, pts: 3, golesTuyos: 1, campeon: true }));
const tcH = Fi.tuCarrera(T, conHist, Ma.DIVISIONES, null, FIN);
assert(tcH.filas.map(f => f.equipo).join("|") === [club, club, club, H.grande, H.seleccion].join("|"), "TU CARRERA: tu club hasta el fichaje, el grande en el Nacional y la selección en el Mundial (" + tcH.filas.map(f => f.equipo).join("|") + ")");
assert(tcH.recorrido.map(r => r.equipo).join("|") === [club, H.grande, H.seleccion].join("|") && tcH.recorrido[1].division === "nacional", "el recorrido, en orden y sin repetir");

/* ── un solo capítulo vivido: se pregunta ese ── */
const media = vivir(carrera(), { primera_b: 1, primera_a: 0, regional: 0, nacional: 0 });
const charlaMedia = Fi.segundaEntrevista(media, VIDA.origen, ENT, FIN.cierre, null, H).map(l => l.texto);
assert(charlaMedia.some(t => t.indexOf("«" + H.capitulos.nacional.opciones[0].texto + "»") >= 0), "con el fichaje vivido, Nito lo cita");
assert(!charlaMedia.some(t => t.indexOf("el bolso") >= 0), "sin la convocatoria, no pregunta por el bolso");
assert(Fi.tuCarrera(T, media, Ma.DIVISIONES, null, FIN).capitulos.length === 4, "TU CARRERA dice los cuatro que viviste");

/* ── sin capítulos: una carrera vieja o que no llegó ── */
const vieja = carrera();
const base = Fi.segundaEntrevista(vieja, VIDA.origen, ENT, FIN.cierre, null, H);
const sinHistoria = Fi.segundaEntrevista(vivir(carrera(), todas), VIDA.origen, ENT, FIN.cierre, null);
assert(base.length === 8 && !base.some(l => l.texto.indexOf("pensión") >= 0 || l.texto.indexOf("bolso") >= 0), "sin capítulos, la entrevista es la de siempre (" + base.length + " líneas)");
assert(sinHistoria.length === 8, "sin la historia en la llamada, tampoco se pregunta");
assert(Fi.tuCarrera(T, vieja, Ma.DIVISIONES, null, FIN).capitulos.length === 0, "TU CARRERA sin capítulos no dice ninguno");
assert(Fi.tuCarrera(T, vivir(carrera(), todas), Ma.DIVISIONES, null).capitulos.length === 0, "TU CARRERA sin el dato del final no dice ninguno");

/* ── jugadora: los marcadores de género ── */
const ella = vivir(carrera("jugadora"), { primera_b: 0, primera_a: 0, regional: 0, nacional: 0, mundial: 1 });
const charlaElla = Fi.segundaEntrevista(ella, VIDA.origen, ENT, FIN.cierre, null, H).map(l => l.texto);
assert(charlaElla.some(t => t.indexOf("Colgué cansada") >= 0), "como jugadora, contestás cansada");
const el = vivir(carrera(), { primera_b: 0, primera_a: 0, regional: 0, nacional: 0 });
assert(Fi.segundaEntrevista(el, VIDA.origen, ENT, FIN.cierre, null, H).some(l => l.texto.indexOf("Colgué cansado") >= 0), "como jugador, cansado");
assert(charlaElla.concat(Fi.tuCarrera(T, ella, Ma.DIVISIONES, null, FIN).capitulos).every(t => !/\{[^}]*\|/.test(t)), "a la jugadora no le llega ningún marcador sin resolver");
assert(FIN.cierre.capitulos.nacional.vos[0].indexOf("{o|a}") >= 0, "el dato lleva el marcador y no la palabra resuelta");

console.log((mal ? "✗ " : "✓ ") + ok + " ok, " + mal + " mal · cierre de los capítulos");
process.exit(mal ? 1 : 0);
