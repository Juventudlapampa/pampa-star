/* PAMPA STAR · LAS CHARLAS DEL BARRIO (logic/semana.js, data/semana.json)
   Lo que dice cada quien sale del último partido tuyo y nombra al rival que
   viene. No toca ningún número de la semana. */
var path = require("path");
var S = require(path.join(__dirname, "../logic/semana.js"));
var D = require(path.join(__dirname, "../../data/semana.json"));
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.log("  ✗ " + m); } }

var save = function (partidos) {
  return { club: "El Bagual", temporada: { miClub: "El Bagual", fecha: partidos.length, resultados: partidos.map(function (p, i) { return { fecha: i, partidos: [{ local: "Otro", visita: "Aquel", gl: 5, gv: 0 }, p] }; }) } };
};
assert(S.ultimoResultado(save([])) === "debut", "sin partidos jugados es el debut");
assert(S.ultimoResultado(save([{ local: "El Bagual", visita: "X", gl: 2, gv: 1 }])) === "gano", "ganar de local");
assert(S.ultimoResultado(save([{ local: "X", visita: "El Bagual", gl: 2, gv: 1 }])) === "perdio", "perder de visita");
assert(S.ultimoResultado(save([{ local: "El Bagual", visita: "X", gl: 3, gv: 0 }, { local: "X", visita: "El Bagual", gl: 1, gv: 1 }])) === "empato", "vale el último partido, no el primero");

["profe", "chico", "barra"].forEach(function (q) {
  var c = D.charlas[q];
  ["debut", "gano", "perdio", "empato", "siempre"].forEach(function (k) { assert(Array.isArray(c[k]) && c[k].length > 0, q + " tiene algo para decir en " + k); });
  var vistas = {};
  for (var n = 0; n < 12; n++) {
    var r = S.charla(D, save([{ local: "El Bagual", visita: "X", gl: 0, gv: 1 }]), q, n, "Cardo Ruso");
    assert(r && r.nombre === c.nombre && r.texto.length > 0 && r.texto.length <= 90, q + " dice algo corto (" + (r && r.texto) + ")");
    assert(!/\{rival\}|\{club\}/.test(r.texto), q + " no deja la marca sin reemplazar");
    vistas[r.texto] = 1;
  }
  assert(Object.keys(vistas).length >= 3, q + " no repite siempre lo mismo");
  assert(S.charla(D, save([{ local: "El Bagual", visita: "X", gl: 0, gv: 1 }]), q, 0, "Cardo Ruso").texto === c.perdio[0].replace("{rival}", "Cardo Ruso"), q + " arranca por lo del último partido");
});
assert(S.charla(D, save([]), "nadie", 0, "X") === null, "quien no está en los datos no dice nada");

console.log(mal === 0 ? "\n✓ TODOS OK — " + ok + " asserts, 0 fallaron." : "\n✗ " + mal + " FALLARON (" + ok + " ok)");
process.exit(mal === 0 ? 0 : 1);
