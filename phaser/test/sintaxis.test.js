/* Revisión jugando del 4/nov: scenes/capitulo_ui.js tenía un salto de línea
   adentro de un string y el navegador no lo cargaba. Sin el archivo no había
   capítulo ni LA VUELTA, y la suite seguía verde porque los tests lo leen como
   texto. Cada script que carga index.html tiene que compilar. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = path.join(__dirname, "..");
const idx = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
const srcs = [...idx.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => !/^https?:/.test(s));
let ok = 0, mal = 0;
srcs.forEach(s => {
  try { new vm.Script(fs.readFileSync(path.join(raiz, s), "utf8"), { filename: s }); ok++; }
  catch (e) { mal++; console.log("  ✗ " + s + ": " + e.message); }
});
if (srcs.length < 50) { mal++; console.log("  ✗ index.html carga " + srcs.length + " scripts: se esperaban más de 50"); }
console.log((mal ? "✗" : "✓") + " sintaxis: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
