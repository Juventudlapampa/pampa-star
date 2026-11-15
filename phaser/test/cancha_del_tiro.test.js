/* PAMPA STAR · EL TIRO NO CAMBIA DE CANCHA (15/nov)
   Rodri, jugando: "la cancha cuando se hace la transición del tiro queda
   rarísima" y el arquero "a veces está mal parado". Visto en el panel: en el
   pueblo el frente tenía la tribuna ILUSTRADA (fondo_tribuna) y el viaje y el
   arquero, la pintada por código (otro edificio, con caldén). Y con el
   AFUERA o el palo el arquero quedaba colgado en el aire.
     [1] el viaje (profunda) y el arquero (arco) del pueblo llevan la tribuna
         ilustrada adentro de la pintura, así sigue al zoom de la cámara
     [2] en el viaje el arco del fondo se pinta DESPUÉS de la tribuna (encima)
     [3] con el afuera y el palo el arquero cae al piso, como con el gol
   node phaser/test/cancha_del_tiro.test.js */
"use strict";
var fs = require("fs"), path = require("path");
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("  ✗ " + m); } }
var leer = function (f) { return fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"); };
var A = leer("scenes/cine_arte.js"), M = leer("scenes/match.js");
var cuerpo = function (src, inicio) {
  var i = src.indexOf(inicio); if (i < 0) return "";
  var resto = src.slice(i + inicio.length), fin = resto.search(/\n    [A-Za-z]+: function \(/);
  return src.slice(i, i + inicio.length + (fin < 0 ? resto.length : fin));
};

/* [1] */
var tf = A.slice(A.indexOf("    texturaDeFondo(tipo, o) {"), A.indexOf("    fondoCine(tipo, o) {"));
assert(/\(tipo === "profunda" \|\| tipo === "arco"\) && amb\.pal\.tribuna === "pueblo" && this\.textures\.exists\("fondo_tribuna"\)/.test(tf), "[1] SÍNTOMA: el viaje y el arquero del pueblo sin la tribuna ilustrada");
assert(/ilustrada: il/.test(tf) && /tinte: this\.tinteIlustrado/.test(tf), "[1] la tribuna va al pintor, teñida a la hora");
var prof = cuerpo(A, "    profunda: function (c, pal, r, o) {"), arco = cuerpo(A, "    arco: function (c, pal, r, o) {");
assert(/if \(o\.ilustrada\) P\.tribunaIlustrada\(c, yHor - 18, o\.ilustrada\)/.test(prof), "[1] el viaje la pinta con el pie en su horizonte");
assert(/if \(o\.ilustrada\) P\.tribunaIlustrada\(c, yCancha, o\.ilustrada\)/.test(arco), "[1] el plano del arquero la pinta donde empieza su cancha");
assert(!/cineTribuna|tribunaDelPueblo/.test(M), "[1] no hay una tribuna suelta encima de la pintura (no seguía el zoom)");

/* [2] */
var iT = prof.indexOf("P.tribunaIlustrada("), iArco = prof.indexOf("/* el arco al fondo");
assert(iT > 0 && iArco > iT, "[2] el arco del fondo se pinta después de la tribuna");

/* [3] */
var pd = M.slice(M.indexOf("  planoDesenlace() {"), M.indexOf("  ponerArqueroQueAtaja(arq, ball) {"));
assert(/const alPiso = \(\) => \{[\s\S]{0,200}figuraArquero\("caido"/.test(pd), "[3] alPiso lo pasa a la pose del piso");
var palo = pd.slice(pd.indexOf('} else if (this.zona.id === "palo") {'), pd.indexOf("/* P2 · la que se va afuera"));
var afuera = pd.slice(pd.indexOf("/* P2 · la que se va afuera"), pd.indexOf("/* EL SALTO:"));
assert(/luego\(240, alPiso\)/.test(palo), "[3] SÍNTOMA: con el palo el arquero quedaba en el aire");
assert(/luego\(240, alPiso\)/.test(afuera), "[3] SÍNTOMA: con el afuera el arquero quedaba en el aire");

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
