/* ============================================================================
   PAMPA STAR · phaser/test/caras_plantel.test.js

   Auditoría del 4/nov, punto 9: "el 4 Mati tiene el mismo retrato que el 10".
   Con las caras que ya existen (data/caras_manifest.json) y sin dibujar nada:
     [1] carasDelPlantel: nadie repite combinación, nadie lleva la tuya, el
         orden del plantel no cambia nada y quien no choca conserva su cara
     [2] el partido (match.js, _pedidoDeBusto) usa esa asignación
   ========================================================================== */
var fs = require("fs");
var path = require("path");
var RAIZ = path.join(__dirname, "..", "..");
function leer(r) { return fs.readFileSync(path.join(RAIZ, r), "utf8"); }
var ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

var A = require("../logic/avatar.js");
var CARAS = JSON.parse(leer("data/caras_manifest.json"));
var ROSTER = JSON.parse(leer("data/roster_pampeano.json"));
A.setCatalogoManifest(A.configDeCaras(CARAS));
var enRot = CARAS.caras.map(function (c, i) { return c.en_rotacion === false ? -1 : i; }).filter(function (i) { return i >= 0; });
var nombreDe = function (id) { return ROSTER.jugadores.find(function (j) { return j.id === id; }).nombre; };

/* ---------- [1] la función pura ---------- */
(function () {
  var clubes = Object.keys(ROSTER.clubes_por_pueblo);
  clubes.forEach(function (club) {
    var nombres = ROSTER.clubes_por_pueblo[club].jugadores.map(nombreDe);
    enRot.forEach(function (caraVos) {
      var vos = { cara: caraVos, tPelo: 0 };
      var asig = A.carasDelPlantel(CARAS.caras, nombres, [vos]);
      var claves = asig.map(function (a) { return a.cara + "_" + a.tPelo; });
      assert(asig.every(function (a) { return a.cara !== caraVos; }), club + ": con 7 caras y 5 en el plantel, nadie lleva tu cara (" + claves.join(" ") + ")");
      assert(new Set(claves).size === claves.length, club + ": no hay dos iguales en el plantel (" + claves.join(" ") + ")");
      assert(asig.every(function (a) { return enRot.indexOf(a.cara) >= 0 && a.tPelo === 0; }), club + ": todas en rotación y con su ilustración original");
      var alReves = A.carasDelPlantel(CARAS.caras, nombres.slice().reverse(), [vos]).reverse();
      assert(JSON.stringify(alReves) === JSON.stringify(asig), club + ": el orden del plantel no cambia ninguna cara");
      nombres.forEach(function (n, q) {
        var propia = A.caraDelRoster(n, false);
        var choca = propia === caraVos || nombres.some(function (o) { return o !== n && A.caraDelRoster(o, false) === propia; });
        if (!choca) assert(asig[q].cara === propia, club + ": " + n + " no choca con nadie y conserva su cara");
      });
    });
  });
  /* vos con otro color de pelo sigue siendo tu ilustración: nadie la toma */
  var w = ROSTER.clubes_por_pueblo.Winifreda.jugadores.map(nombreDe);
  var tuya = A.caraDelRoster(w[1], false);
  assert(A.carasDelPlantel(CARAS.caras, w, [{ cara: tuya, tPelo: 3 }]).every(function (a) { return a.cara !== tuya; }), "con tu pelo teñido, tu ilustración igual queda para vos");
  /* un plantel más grande que las caras: se reparten primero las ilustraciones
     y después el color de pelo que cada cara admite, sin repetir */
  var muchos = ROSTER.jugadores.slice(0, 20).map(function (j) { return j.nombre; });
  var grande = A.carasDelPlantel(CARAS.caras, muchos, [{ cara: enRot[0], tPelo: 0 }]);
  var cl = grande.map(function (a) { return a.cara + "_" + a.tPelo; });
  assert(new Set(cl).size === 20 && cl.indexOf(enRot[0] + "_0") < 0, "20 en el plantel: ninguna combinación repetida ni la tuya (" + cl.join(" ") + ")");
  assert(grande.every(function (a) { return A.tintePeloValido(CARAS.caras[a.cara], a.tPelo); }), "y cada color de pelo es uno que esa cara admite");
  var orig = grande.filter(function (a) { return a.tPelo === 0; }).length;
  assert(orig === enRot.length - 1, "las ilustraciones originales se usan todas antes de teñir (" + orig + ")");
  console.log("[1] carasDelPlantel: " + clubes.length + " clubes x " + enRot.length + " caras tuyas, sin repetir; 20 en el plantel: " + orig + " originales y " + (20 - orig) + " con otro pelo");
})();

/* ---------- [2] el partido la usa ---------- */
(function () {
  var W = { Phaser: { Scene: function () { } }, PF: {}, PampaAvatar: A };
  W.PampaPersp = require("../logic/perspectiva.js");
  new Function("window", "Phaser", leer("phaser/scenes/match.js").replace(/\r\n/g, "\n"))(W, W.Phaser);
  new Function("window", "document", leer("phaser/scenes/avatar_arte.js"))(W, null);
  var s = Object.create(W.PampaMatch.prototype);
  s.FLAGS = { v7_caras: true };
  s.game = { registry: { get: function (k) { return k === "caras" ? CARAS : null; } } };
  s.textures = { exists: function (k) { return /^cara_/.test(k); } };
  var nombres = ROSTER.clubes_por_pueblo.Winifreda.jugadores.map(nombreDe);
  var vos = { nombre: "VOS", esVos: true, look: { cara: A.caraDelRoster(nombres[1], false) } };
  s.st = { mios: [vos].concat(nombres.map(function (n) { return { nombre: n }; })) };
  var bases = s.st.mios.map(function (j) { var P = s._pedidoDeBusto(j, false); return P.base + (P.mapa ? "*" : ""); });
  assert(new Set(bases).size === bases.length, "en el partido, seis retratos distintos: " + bases.join(" "));
  assert(/this\._carasPlantel = null;/.test(leer("phaser/scenes/match.js")), "la asignación muere con la escena y se arma de nuevo cada partido");
  console.log("[2] el partido: " + bases.join(" "));
})();

console.log((mal ? "✗" : "✓") + " caras_plantel: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
