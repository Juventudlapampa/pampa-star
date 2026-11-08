/* PAMPA STAR · test de que EL PORCENTAJE DE LOS DUELOS DIGA LA VERDAD
   Decisión de Rodri del 7/nov: el % dice la verdad. Medido el 5/nov: la cruz
   mostraba duelChance(poder, poderRival) sin la adivinanza, el aguante ni el
   envión; en los 70 la gambeta mostraba 75,1 y salía 84,7, y con la acción
   repetida el tiro mostraba 74,2 y salía 70,9.
   1) Miles de duelos por tipo (GAMBETA, PARED, TIRO, QUITE, CORTE, BLOQUEO),
      con aguante, envión, división, repetición y megacosa del rival al azar
      (semilla fija): por rango de % MOSTRADO (chanceDuelo), la tasa con que el
      duelo SALE (resolverDuelo) cae en el mismo número, con tolerancia de
      cuatro errores estándar. Aparte, los duelos con la acción repetida.
   2) La cruz de match.js muestra el número de chanceDuelo, no duelChance a
      mano, y el título no dice corte>pase (el pase no pasa por la adivinanza).
   node phaser/test/duelo_justo.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const P = require(path.join(__dirname, "..", "logic", "partido.js"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const RAIZ = path.join(__dirname, "..", "..");
const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "phaser", "data", "balance.json"), "utf8"));
const MATCH = fs.readFileSync(path.join(RAIZ, "phaser", "scenes", "match.js"), "utf8");

function semilla(s) {
  let a = s >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = semilla(7112026);
const DIVISIONES = [null].concat(Object.keys(BAL.partido.ataque_rival.division));
function estado(mia) {
  const stat = () => 30 + Math.floor(rng() * 51);
  const mk = (pos, i) => ({ nombre: "J" + i, pos, numero: i + 1, aguante: 1000, x: 300, y: 200,
    stats: { pase: stat(), tiro: stat(), gambeta: stat(), aereo: stat(), fisico: stat(), velocidad: stat() } });
  const pos = ["ARQ", "DEF", "DEF", "VOL", "ATA"];
  const st = P.crearPartido({ bal: BAL, mios: pos.map(mk), rivales: pos.map(mk), rng });
  st.ctrl = 3; st.posesion = mia ? "mia" : "rival"; st.portadorRival = 4;
  st.mios[3].aguante = 120 + rng() * 880;
  st.aguanteRival = rng() * BAL.aguante.max;
  const d = DIVISIONES[Math.floor(rng() * DIVISIONES.length)];
  if (d) st._master = { division: d };
  if (rng() < 0.25) st._envionHasta = st._t + 60000;
  /* quinta auditoría del 7/nov: la zona, el minuto, el marcador y el rival también entran al % */
  st.mios.concat(st.rivales).forEach(j => { j.x = 20 + rng() * (st.W - 40); j.y = 20 + rng() * (st.H - 40); });
  st.minuto = rng() * 95; st.goles = Math.floor(rng() * 3); st.golesRival = Math.floor(rng() * 3);
  return st;
}

/* ---------- 1) lo mostrado contra lo resuelto ---------- */
const rangos = {}, porTipo = {};
let ramaDistinta = 0, total = 0;
for (let k = 0; k < 72000; k++) {
  const mia = k % 2 === 0;
  const st = estado(mia);
  const lista = mia ? P.accionesAtaque(st).filter(a => a.id !== "pase") : P.accionesDefensa(st);
  const a = lista[Math.floor(rng() * lista.length)];
  /* la acción repetida: la CPU te lee (lee_repeticion) */
  const repite = rng() < 0.4;
  if (repite) {
    const m = {}; m[a.id] = 3 + rng() * 2;
    if (rng() < 0.5) m[lista[(lista.indexOf(a) + 1) % lista.length].id] = rng();
    st.repeticion = { ataque: mia ? m : {}, defensa: mia ? {} : m };
  }
  const bonusRival = mia && rng() < 0.15 ? 5 + Math.floor(rng() * 15) : 0;
  const real = P.chanceDuelo(st, { accion: a.id, poder: a.poder, bonusRival });
  const r = P.resolverDuelo(st, { accion: a.id, poder: a.poder, costo: a.costo, bonusRival, rng });
  if (r.chancePct !== Math.round(100 * real.ramas[r.accionRival].chance)) ramaDistinta++;
  total++;
  const mostrado = Math.round(real.chance * 100);
  const clave = a.id + (repite ? " repetida" : "");
  const b = Math.min(90, Math.floor(mostrado / 10) * 10);
  const kk = clave + " " + b;
  const o = rangos[kk] = rangos[kk] || { clave, b, n: 0, w: 0, sp: 0 };
  o.n++; o.w += r.win ? 1 : 0; o.sp += real.chance * 100;
  const t = porTipo[clave] = porTipo[clave] || { n: 0, w: 0, sp: 0 };
  t.n++; t.w += r.win ? 1 : 0; t.sp += real.chance * 100;
}
assert(ramaDistinta === 0, "resolverDuelo tira contra la rama de chanceDuelo que eligió la CPU (" + ramaDistinta + " distintas de " + total + ")");
const tol = (p, n) => 4 * 100 * Math.sqrt((p / 100) * (1 - p / 100) / n) + 0.5;
let medidos = 0;
Object.keys(rangos).forEach(kk => {
  const o = rangos[kk], m = o.sp / o.n, s = 100 * o.w / o.n;
  if (o.n < 300) return;
  medidos++;
  assert(Math.abs(s - m) <= tol(m, o.n), o.clave + " mostrada de " + o.b + " a " + (o.b + 9) + "%: sale " + s.toFixed(1) + "% y el botón dice " + m.toFixed(1) + "% (" + o.n + " duelos, tolerancia " + tol(m, o.n).toFixed(1) + ")");
});
assert(medidos >= 40, "hay al menos cuarenta rangos con trescientos duelos o más (" + medidos + ")");
const lineas = [];
["gambeta", "pared", "tiro", "quite", "corte", "bloqueo"].forEach(id => {
  [id, id + " repetida"].forEach(clave => {
    const t = porTipo[clave];
    assert(t && t.n >= 2000, clave + ": al menos dos mil duelos medidos (" + (t && t.n) + ")");
    if (!t) return;
    const m = t.sp / t.n, s = 100 * t.w / t.n;
    assert(Math.abs(s - m) <= tol(m, t.n), clave + ": en total sale " + s.toFixed(1) + "% y la cruz dijo " + m.toFixed(1) + "%");
    const r7 = rangos[clave + " 70"];
    lineas.push(clave + " " + m.toFixed(1) + "/" + s.toFixed(1) + (r7 ? " (70s: " + (r7.sp / r7.n).toFixed(1) + "/" + (100 * r7.w / r7.n).toFixed(1) + ")" : ""));
  });
});

/* la adivinanza es azar: las ramas suman uno y el % es su promedio */
(function () {
  const st = estado(true);
  const g = P.accionesAtaque(st).find(a => a.id === "gambeta");
  const real = P.chanceDuelo(st, { accion: "gambeta", poder: g.poder });
  const ramas = Object.keys(real.ramas).map(k => real.ramas[k]);
  const suma = ramas.reduce((s, x) => s + x.p, 0), prom = ramas.reduce((s, x) => s + x.p * x.chance, 0);
  assert(Math.abs(suma - 1) < 1e-9 && Math.abs(prom - real.chance) < 1e-12, "las ramas de la adivinanza suman uno y el % es su valor esperado");
  assert(real.ramas.quite.matriz === "leyeron" && real.ramas.quite.chance < real.ramas.corte.chance, "si el rival marca el quite, la gambeta sale menos");
})();

/* ---------- 1b) los % se mueven con la cancha (quinta auditoría del 7/nov, BRECHAS 4) ----------
   En tres partidos GAMBETA dio 69-72% y QUITE 59-60%: elegir era trámite.
   El mismo jugador con la misma acción cambia de % con la zona, el cansancio
   del final, el marcador y el rival que le toca, y la bajada dice por qué */
(function () {
  const base = () => {
    const pos = ["ARQ", "DEF", "DEF", "VOL", "ATA"], mk = (p, i) => ({ nombre: "J" + i, pos: p, numero: i + 1, aguante: 1000, x: 300, y: 200,
      stats: { pase: 60, tiro: 60, gambeta: 60, aereo: 60, fisico: 60, velocidad: 60 } });
    const st = P.crearPartido({ bal: BAL, mios: pos.map(mk), rivales: pos.map(mk), rng: semilla(5) });
    st.ctrl = 3; st.portadorRival = 4; st.aguanteRival = BAL.aguante.max; st.minuto = 20;
    return st;
  };
  const pct = (st, id) => { const a = (st.posesion === "mia" ? P.accionesAtaque(st) : P.accionesDefensa(st)).find(x => x.id === id); return P.chanceDuelo(st, { accion: id, poder: a.poder }); };
  const enSuArea = base(); enSuArea.posesion = "mia"; enSuArea.mios[3].x = enSuArea.W - 60;
  const propio = base(); propio.posesion = "mia"; propio.mios[3].x = 200;
  const g1 = pct(enSuArea, "gambeta"), g2 = pct(propio, "gambeta");
  assert(g2.chance - g1.chance >= 0.08, "la GAMBETA en tu campo y en su área difiere en 8 puntos o más (" + Math.round(g2.chance * 100) + " a " + Math.round(g1.chance * 100) + ")");
  assert(g1.motivos[0] && g1.motivos[0].texto === "en su área se cierran", "en su área la bajada dice por qué (" + (g1.motivos[0] && g1.motivos[0].texto) + ")");
  const cansada = base(); cansada.posesion = "mia"; cansada.mios[3].x = 500; cansada.minuto = 88; cansada.mios[3].aguante = 150;
  const fresca = base(); fresca.posesion = "mia"; fresca.mios[3].x = 500; fresca.mios[3].aguante = 150;
  const c1 = pct(cansada, "gambeta"), c2 = pct(fresca, "gambeta");
  assert(c2.chance - c1.chance >= 0.08 && c1.motivos.some(m => m.texto === "estás cansad{o|a}"), "al final y sin aguante la GAMBETA baja y dice estás cansad{o|a} (" + Math.round(c2.chance * 100) + " a " + Math.round(c1.chance * 100) + ")");
  const gana = base(); gana.posesion = "rival"; gana.rivales[4].x = 500; gana.minuto = 75; gana.goles = 1;
  const empata = base(); empata.posesion = "rival"; empata.rivales[4].x = 500; empata.minuto = 75;
  assert(pct(gana, "quite").chance < pct(empata, "quite").chance && pct(gana, "quite").motivos.some(m => m.texto === "te vienen a buscar con todo"), "ganando al final, el QUITE cuesta más y lo dice");
  const crack = base(); crack.posesion = "rival"; crack.rivales[4].x = 500; crack.minuto = 75; crack.rivales[4].stats.gambeta = 90;
  const q1 = pct(crack, "quite"), q2 = pct(empata, "quite");
  assert(q1.chance < q2.chance && q1.motivos.some(m => m.texto === "J4 gambetea bien"), "contra el que gambetea mejor que su equipo el QUITE baja y lo nombra");
  assert(q1.motivos.every((m, i, a) => i === 0 || Math.abs(a[i - 1].d) >= Math.abs(m.d)), "los motivos van del que más pesa al que menos");
})();

/* ---------- 2) la cruz usa la misma función ---------- */
assert(!/PampaDuel\.duelChance\(a\.poder/.test(MATCH), "la cruz ya no arma el % con duelChance a mano");
const usos = MATCH.match(/const chance = a => P\.chanceDuelo\(st, \{ accion: a\.id, poder: a\.poder/g) || [];
assert(usos.length === 2, "la cruz de ataque y la de defensa muestran el % de chanceDuelo (" + usos.length + ")");
assert(/P\.chanceDuelo\(st, \{ accion: a\.id, poder: a\.poder, bonusRival: this\._megaRival \? this\._megaRival\.bonus : 0 \}\)/.test(MATCH),
  "en ataque el % cuenta la megacosa del rival, como resolverAccionAtaque y resolverTiro");
assert(!/corte>pase/.test(MATCH) && /corte>pared/.test(MATCH), "el título de la cruz no dice corte>pase: el pase no pasa por la adivinanza");
assert(/el % depende de cómo lea el rival/.test(MATCH) && /el % depende de qué elija/.test(MATCH), "los títulos dicen en palabras que el % depende de la adivinanza");

console.log("MEDIDA DUELOS (mostrado/salido) · " + lineas.join(" · "));
console.log((mal ? "✗" : "✓") + " duelo_justo: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
