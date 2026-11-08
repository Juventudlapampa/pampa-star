/* PAMPA STAR · test de QUE CADA PARTIDO SEA DISTINTO (balance.tempo.variacion, balance.flujo.azar_ms)
   Sexta auditoría del 7/nov, BRECHA 4: las fechas 1 y 3 tuvieron los mismos
   cortes de reloj (0:15, 8:15, gol a los 17', 16:45, 20:45) y en la fecha 2
   la secuencia MATI 79 / VALEN 68 / MATEO 78 salió dos veces igual.
   DE DÓNDE SALÍA: no hay semilla fija (la escena crea el partido sin rng y
   todo el azar es Math.random). Lo fijo era lo demás: cada momento gastaba
   exactamente tempo.minutos_por_momento, la decisión por tiempo caía siempre a
   flujo.cada_ms y el auto-avance y la IA de los 21 son deterministas. Con los
   mismos resultados en los duelos, el partido pasaba por los mismos minutos y
   por los mismos lugares.
   LA MEDICIÓN: el mismo plantel contra el mismo rival, con los duelos
   forzados a salir igual (se gana siempre), y ocho semillas de partido.
   Cuenta cuántas secuencias distintas de cortes de reloj (como los muestra el
   HUD, de a tempo.tramo_seg) y de quién decide hay en el primer tiempo. Y que
   la misma semilla dé el mismo partido (lo que piden los tests).
   node phaser/test/partido_distinto.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const RAIZ = path.join(__dirname, "..");
const P = require(path.join(RAIZ, "logic", "partido.js"));
const F = require(path.join(RAIZ, "logic", "flujo.js"));
const Ma = require(path.join(RAIZ, "logic", "master.js"));
const SM = require(path.join(RAIZ, "logic", "save_master.js"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "balance.json"), "utf8"));
function semilla(s) {
  let a = s >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cero = () => 0;
function jugar(s) {
  const rng = semilla(s), azar = Math.random;
  Math.random = semilla(s + 500);
  const bal = SM.balConTempo(JSON.parse(JSON.stringify(BAL)), "intermedio");
  const pos = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
  const mk = (p, i) => ({ nombre: "J" + p + i, pos: p, stats: { pase: 62, tiro: 62, gambeta: 62, aereo: 60, velocidad: 60, fisico: 60, resistencia: 60, caracter: 55 } });
  const mios = pos.map(mk), rivales = pos.map(mk);
  mios[6].esVos = true;
  const st = P.crearPartido({ bal, mios, rivales, rng });
  Ma.aplicar(st, Ma.DIVISIONES[0], Ma.PERFILES[0]);
  const tramo = bal.tempo.tramo_seg, cortes = [], quien = [];
  const anotar = () => {
    if (st.tiempo !== 1) return;
    cortes.push(Math.floor(st.minuto * 60 / tramo) * tramo);
    quien.push(st.posesion === "mia" ? st.ctrl : "r" + st.portadorRival);
  };
  /* el centro sale siempre y el remate siempre lo ataja el arquero: así
     cambian las manos (MATI, VALEN, MATEO) sin que cambien los resultados */
  const atacar = (rivalIdx) => {
    anotar();
    const aereo = F.receptorAereo(st);
    if (aereo) {
      const res = F.resolverCentro(st, aereo.idx, 100, cero);
      if (res.firulete || res.toque) { P.saltoReloj(st, cero); P.saqueArquero(st, "atajada"); }
      return;
    }
    if (rivalIdx == null) { st.modo = "juego"; F.seguir(st); return; }
    const r = P.resolverDuelo(st, { accion: "gambeta", poder: 999, costo: 0, rng: cero });
    P.ganarAtaque(st, "gambeta", rivalIdx, r);
  };
  const defender = () => {
    anotar();
    P.resolverDuelo(st, { accion: "quite", poder: 999, costo: 0, rng: cero });
    P.ganarDefensa(st);
  };
  let vueltas = 0;
  while (st.tiempo === 1 && vueltas++ < 30000) {
    const evs = P.tick(st, BAL.pulso.dt_ms, st.posesion === "mia" ? F.autoInput(st) : null);
    for (const ev of evs) {
      if (ev.tipo === "encuentro") atacar(ev.rivalIdx);
      else if (ev.tipo === "encuentroDef") defender();
      else if (ev.tipo === "rivalTira") { anotar(); P.saltoReloj(st, cero); P.ganarDefensa(st); }
      else if (ev.tipo === "entretiempo") P.entretiempo(st);
    }
    if (!evs.length && st.modo === "juego") {
      const d = F.chequear(st);
      if (d) { if (d.motivo === "defensa") defender(); else atacar(d.rivalIdx); }
    }
  }
  Math.random = azar;
  return { cortes, quien };
}

const reloj = seg => Math.floor(seg / 60) + ":" + String(seg % 60).padStart(2, "0");
const corridas = [];
for (let s = 1; s <= 8; s++) corridas.push(jugar(300 + s));
const firma = (c, n) => c.cortes.slice(0, n).join(",") + "|" + c.quien.slice(0, n).join(",");
const distintas = n => new Set(corridas.map(c => firma(c, n))).size;
const mismoCorte = k => new Set(corridas.map(c => c.cortes[k])).size === 1;
console.log("MEDIDA cortes de reloj de las tres primeras semillas: " + corridas.slice(0, 3).map(c => c.cortes.slice(0, 8).map(reloj).join(" ")).join(" / "));
console.log("MEDIDA secuencias distintas en 8 partidos con los mismos resultados: primeros 6 cortes " + distintas(6) + ", primeros 12 cortes " + distintas(12)
  + " · cortes iguales en los 8 partidos entre los primeros 12: " + [...Array(12).keys()].filter(mismoCorte).length);

assert(corridas.every(c => c.cortes.length >= 12), "cada primer tiempo tiene al menos 12 momentos (" + corridas.map(c => c.cortes.length).join(", ") + ")");
assert(distintas(6) >= 6, "SÍNTOMA: con los mismos resultados, los partidos pasan por los mismos minutos y las mismas manos (" + distintas(6) + " secuencias distintas de 8 en los primeros 6 cortes)");
const manos = new Set(corridas.map(c => c.quien.slice(0, 20).join(","))).size;
console.log("MEDIDA secuencias distintas de quién decide en las primeras 20 jugadas: " + manos + " de 8 · la primera semilla: " + corridas[0].quien.slice(0, 12).join(" "));
assert(manos >= 6, "SÍNTOMA: con los mismos resultados, las jugadas pasan por las mismas manos (" + manos + " secuencias distintas de 8)");
assert([...Array(12).keys()].filter(mismoCorte).length <= 2, "a lo sumo dos de los primeros doce cortes caen en el mismo minuto en los ocho partidos (el saque del medio sí)");
const otra = jugar(301);
assert(firma(otra, 40) === firma(corridas[0], 40), "la misma semilla da el mismo partido (los tests siguen siendo reproducibles)");

console.log((mal ? "✗" : "✓") + " partido_distinto: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
