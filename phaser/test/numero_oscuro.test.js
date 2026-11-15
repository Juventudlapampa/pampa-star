/* PAMPA STAR · EL NÚMERO OSCURO DEL FESTEJO (auditoría jugando del 14/nov)
   El festejo del gol (pose_celebracion.webp) lleva un 10 azul oscuro con
   línea negra, no blanco: borrarNumero buscaba blanco y el número elegido
   no salía. Con numero.relleno (el color pintado) se borra lo que está a
   menos de NUM.tinta de ese color, y el nuevo se escribe con ese relleno.
     [1] en una camiseta celeste con sombra, el número oscuro con su línea se
         borra entero y la sombra de la camiseta, afuera, no se toca
     [2] un número blanco (sin relleno) sigue igual: la sombra no es número
     [3] festejo trae relleno medido en las dos versiones y avatar_arte.js
         escribe con él
   node phaser/test/numero_oscuro.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const Hl = require("../logic/halo.js");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const W = 80, H = 80;
const CELESTE = [128, 192, 224], SOMBRA = [70, 135, 185], TINTA = [35, 84, 142], LINEA = [0, 15, 40];
function camiseta(pintar) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, c = x > 62 ? SOMBRA : CELESTE;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    const enNum = x >= 25 && x <= 45 && y >= 20 && y <= 55, borde = enNum && (x < 27 || x > 43 || y < 22 || y > 53);
    if (enNum) { const p = borde ? LINEA : pintar; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; }
  }
  return d;
}
const cerca = (d, i, c, t) => Math.hypot(d[i * 4] - c[0], d[i * 4 + 1] - c[1], d[i * 4 + 2] - c[2]) < t;
const caja = relleno => Hl.cajaDeNumero({ caja: [20 / W, 15 / H, 50 / W, 60 / H], sin_tocar: [20 / W, 15 / H], relleno: relleno }, W, H, 0, 0);

/* [1] */
(function () {
  const d = camiseta(TINTA);
  const n = Hl.borrarNumero(d, W, H, caja("#23548e"));
  let quedan = 0, sombraTocada = 0;
  for (let i = 0; i < W * H; i++) {
    if (cerca(d, i, TINTA, 38) || cerca(d, i, LINEA, 60)) quedan++;
    if (i % W > 62 && !cerca(d, i, SOMBRA, 2)) sombraTocada++;
  }
  assert(n > 0, "[1] se borra algo (" + n + ")");
  assert(quedan === 0, "[1] SÍNTOMA: quedan " + quedan + " píxeles del número oscuro o su línea");
  assert(sombraTocada === 0, "[1] la sombra de afuera de la caja no se toca (" + sombraTocada + ")");
  console.log("[1] número oscuro: " + n + " píxeles borrados, 0 del número quedan");
})();

/* [2] */
(function () {
  const d = camiseta([250, 250, 250]);
  Hl.borrarNumero(d, W, H, caja(null));
  let quedan = 0;
  for (let i = 0; i < W * H; i++) if (d[i * 4] > 190 && d[i * 4 + 1] > 190 && d[i * 4 + 2] > 190) quedan++;
  assert(quedan === 0, "[2] el número blanco se sigue borrando (" + quedan + ")");
  const d2 = camiseta(TINTA);
  Hl.borrarNumero(d2, W, H, caja(null));
  let tinta = 0;
  for (let i = 0; i < W * H; i++) if (cerca(d2, i, TINTA, 10)) tinta++;
  assert(tinta > 400, "[2] sin relleno, lo oscuro no es número (" + tinta + " quedan)");
})();

/* [3] */
(function () {
  const F = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "poses_manifest.json"), "utf8")).poses.festejo;
  ["numero", "numero_jugadora"].forEach(k => assert(F[k] && /^#[0-9a-f]{6}$/i.test(F[k].relleno) && F[k].alto, "[3] festejo." + k + " con relleno y medida"));
  const AA = fs.readFileSync(path.join(RAIZ, "phaser/scenes/avatar_arte.js"), "utf8");
  assert(/numero\.relleno \|\| "#ffffff"/.test(AA), "[3] renumerarImagen escribe con el relleno del número");
})();

if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
