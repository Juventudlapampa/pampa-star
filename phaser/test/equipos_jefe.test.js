/* PAMPA STAR · EQUIPOS JEFE, el modelo Tsubasa del 7/nov
   Pedido de Rodri ("Sí, aplicalo"): en el Tsubasa de NES la dificultad no
   sube pareja, hay equipos jefe mucho más fuertes y partidos más fáciles en
   el medio. Acá se cuida lo declarado y el cableado: los jefes de cada
   división (data/divisiones.json, jefes, más el clásico de tu localidad), su
   fuerza (balance.partido.equipos_jefe, que aplica logic/master.js), la
   página propia en la previa (logic/dialogo.js, data/relatos.json) y la
   entrada más larga (scenes/match.js). Los puntos por partido contra jefes y
   contra el resto se miden en te_atacan.test.js (MEDIDA JEFES).
   node phaser/test/equipos_jefe.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..");
const P = require(path.join(RAIZ, "logic", "partido.js"));
const Ma = require(path.join(RAIZ, "logic", "master.js"));
const D = require(path.join(RAIZ, "logic", "dialogo.js"));
const leer = f => JSON.parse(fs.readFileSync(f, "utf8"));
const BAL = leer(path.join(RAIZ, "data", "balance.json"));
const DIV = leer(path.join(RAIZ, "..", "data", "divisiones.json"));
const REL = leer(path.join(RAIZ, "..", "data", "relatos.json"));
const ROSTER = leer(path.join(RAIZ, "..", "data", "roster_pampeano.json"));
const MASTER = fs.readFileSync(path.join(RAIZ, "scenes", "master.js"), "utf8");
const MATCH = fs.readFileSync(path.join(RAIZ, "scenes", "match.js"), "utf8");

let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

/* [1] los jefes, declarados aparte de rivales */
const EJ = BAL.partido.equipos_jefe;
Ma.DIVISIONES.forEach(div => {
  const d = DIV.divisiones[div.id];
  assert(d.rivales.length === 9 && new Set(d.rivales).size === 9, div.n + ": siguen los nueve rivales, sin repetidos");
  assert(d.jefes.length >= 2 && d.jefes.length <= 3, div.n + ": dos o tres jefes (" + d.jefes.length + ")");
  assert(d.jefes.every(j => d.rivales.indexOf(j) >= 0) && new Set(d.jefes).size === d.jefes.length, div.n + ": cada jefe es un rival de la división");
  assert(d.rivales.every(r => Ma.esJefe(DIV, div.id, r) === (d.jefes.indexOf(r) >= 0)), div.n + ": esJefe dice lo declarado");
  const e = EJ.division[div.id];
  assert(e && e.jefe.mult > e.resto.mult && e.jefe.keeper > e.resto.keeper && e.jefe.defensa_bonus < e.resto.defensa_bonus && e.jefe.figura_tiro > e.resto.figura_tiro,
    div.n + ": el jefe tiene más stats, mejor arquero, te cuesta más defenderlo y su figura patea mejor que el resto");
});
assert(DIV.divisiones.mundial.jefes.length === 3, "en el Mundial, tres selecciones jefe");

/* [2] aplicar: sin rol como hasta hoy, jefe más fuerte que resto, sin tocar el balance compartido */
function partido(rol) {
  let a = 7;
  const rng = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const bal = JSON.parse(JSON.stringify(BAL));
  const mk = (pos, i) => ({ nombre: "J" + pos + i, pos, stats: { pase: 60, tiro: 58 + i, gambeta: 60, aereo: 60, velocidad: 60, fisico: 60, resistencia: 60, caracter: 55 } });
  const pos = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
  const st = P.crearPartido({ bal, mios: pos.map(mk), rivales: pos.map(mk), rng });
  const div = Ma.DIVISIONES.find(d => d.id === "regional"), antes = JSON.stringify(st.bal.partido.ataque_rival);
  Ma.aplicar(st, div, Ma.PERFILES[1], rol);
  return { st, div, antes, bal };
}
const sin = partido(), jefe = partido("jefe"), resto = partido("resto");
const suma = st => st.rivales.reduce((s, j) => s + Object.keys(j.stats).reduce((t, k) => t + j.stats[k], 0), 0);
const E = EJ.division.regional;
assert(sin.st.rivalKeeperSkill === sin.div.keeper && sin.st._master.rol === null, "sin rol (partido rápido, clásico) el arquero es el de la división");
assert(JSON.stringify(sin.st.bal.partido.ataque_rival) === sin.antes, "sin rol el ataque del rival queda como estaba");
assert(jefe.st.rivalKeeperSkill === jefe.div.keeper + E.jefe.keeper && resto.st.rivalKeeperSkill === resto.div.keeper + E.resto.keeper, "el arquero del jefe y del resto suman su perilla");
assert(suma(jefe.st) > suma(sin.st) && suma(sin.st) > suma(resto.st), "stats: jefe arriba, sin rol en el medio, resto abajo");
const tiroFig = st => Math.max.apply(null, st.rivales.filter(j => j.pos === "ATA").map(j => j.stats.tiro));
assert(tiroFig(jefe.st) >= Math.min(99, Math.round(60 * sin.div.mult_stats * Ma.PERFILES[1].mult * E.jefe.mult) + E.jefe.figura_tiro), "la figura del jefe patea con figura_tiro de más");
const dbJ = P.ataqueRival(jefe.st).defensa_bonus, dbS = P.ataqueRival(sin.st).defensa_bonus, dbR = P.ataqueRival(resto.st).defensa_bonus;
assert(dbJ === dbS + E.jefe.defensa_bonus && dbR === dbS + E.resto.defensa_bonus && dbJ < dbR, "defender al jefe cuesta más (" + dbJ + " contra " + dbR + ")");
assert(JSON.stringify(jefe.bal.partido.ataque_rival) === jefe.antes && jefe.st.bal !== jefe.bal, "el balance compartido no se toca");
assert(jefe.st._master.rol === "jefe" && jefe.st._master.perfil === Ma.PERFILES[1].id, "el partido sabe su rol y conserva el perfil");

/* [3] la previa: página propia para los jefes, la del puntero solo si va primero */
const PF = REL.previa_fecha;
let previas = 0;
Ma.DIVISIONES.forEach(div => DIV.divisiones[div.id].rivales.forEach((rival, k) => {
  const o = { rival, division: div.id, roster: ROSTER, previa: PF, relatores: REL.relatores, perfil: "de toque", puesto: "1º", fecha: k + 1, hash: D.hash };
  const comun = D.previaDeLaFecha(o), jf = D.previaDeLaFecha(Object.assign({}, o, { jefe: true })), pun = D.previaDeLaFecha(Object.assign({}, o, { jefe: true, puntero: true }));
  const de = (lista, p) => lista.some(t => t.split("{rival}").join(rival) === p);
  assert(jf.paginas.length === comun.paginas.length + 1 && de(PF.jefe, jf.paginas[1]), rival + ": contra un jefe la previa suma su página después de la del rival");
  assert(de(PF.jefe_puntero, pun.paginas[1]), rival + ": si va primero, la página del puntero");
  assert(!comun.paginas.some(p => de(PF.jefe, p) || de(PF.jefe_puntero, p)), rival + ": sin jefe no aparece");
  previas++;
}));
assert(previas === 45, "se recorrieron las 45 previas (" + previas + ")");
PF.jefe.concat(PF.jefe_puntero).forEach(t => assert(t.indexOf("{rival}") >= 0 && !/[—–]/.test(t), "frase de jefe con el rival y sin rayas: " + t));

/* [4] el cableado: la carrera decide el rol (jefes más el clásico) y la cancha lo usa */
assert(/esJefeDeLaFecha\(rival\) \{\s*return this\.Ma\.esJefe\(this\.DIV, this\.save\.division, rival\) \|\| this\.esClasico\(rival\);/.test(MASTER), "el clásico de tu localidad también es jefe");
assert(/jefe: this\.esJefeDeLaFecha\(rival\)/.test(MASTER), "irALaCancha manda si es jefe");
assert(/previaDeLaFecha\(\{[^}]*jefe, puntero: puesto === 1/.test(MASTER), "la previa recibe jefe y puntero de la tabla de verdad");
assert(/if \(jefe\) this\.add\.text\([^;]*PARTIDO GRANDE/.test(MASTER), "la previa lo dice con texto, no solo con color");
assert(/Ma\.aplicar\(this\.st, this\._division, this\._perfilRival, this\._masterPartido \? \(this\._masterPartido\.jefe \? "jefe" : "resto"\) : undefined\)/.test(MATCH), "match.js pasa jefe o resto solo en la carrera");
assert(/saque_ms \+ \(jefe \? this\.BAL\.partido\.equipos_jefe\.ceremonia_extra_ms : 0\)/.test(MATCH) && EJ.ceremonia_extra_ms > 0, "contra un jefe la entrada a la cancha espera más");

console.log((mal ? "✗" : "✓") + " equipos_jefe: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
