/* PAMPA STAR · test de LA FIGURA DEL RIVAL (balance.partido.figura_rival)
   Modelo Tsubasa del 7/nov (pedido de Rodri, "Sí, aplicalo"): el rival no
   ataca más seguido, cada ataque de su figura asusta más. La figura (la
   estrella que nombra la previa; sin previa, su delantero de más TIRO) no se
   cansa o se cansa a la mitad, saca su especial cuando lleva la pelota o
   remata, el % de tu arquero contra EL TIRO de ella baja y sigue siendo el
   que se juega, y cuando agarra la pelota en tu campo sale el aviso.
   node phaser/test/figura_rival.test.js */
"use strict";
const path = require("path");
const fs = require("fs");
const RAIZ = path.join(__dirname, "..");
const P = require(path.join(RAIZ, "logic", "partido.js"));
const Ma = require(path.join(RAIZ, "logic", "master.js"));

let ok = 0, mal = 0;
function assert(cond, msg) { if (cond) ok++; else { mal++; console.error("✗ " + msg); } }

const BAL = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "balance.json"), "utf8"));
const FR = BAL.partido.figura_rival;
const DIV = id => Ma.DIVISIONES.find(d => d.id === id);
const POS = ["ARQ", "DEF", "DEF", "DEF", "DEF", "VOL", "VOL", "VOL", "ATA", "ATA", "ATA"];
const STATS = tiro => ({ pase: 60, tiro, gambeta: 60, aereo: 60, velocidad: 60, fisico: 60, resistencia: 60, caracter: 55 });

function partido(divId, op) {
  op = op || {};
  const bal = JSON.parse(JSON.stringify(BAL));
  if (op.apagado) bal.partido.figura_rival.activo = false;
  const mios = POS.map((p, i) => ({ nombre: "M" + i, pos: p, stats: STATS(60), esVos: i === 8 }));
  const rivales = POS.map((p, i) => ({ nombre: i === 6 ? "RAMIRO" : "R" + i, pos: p, stats: STATS(i === 9 ? 75 : 60) }));
  const st = P.crearPartido({ bal, mios, rivales, rng: () => 0.5, figura: op.sinPrevia ? null : "RAMIRO" });
  if (divId) Ma.aplicar(st, DIV(divId), Ma.PERFILES[0]);
  return st;
}
/* la figura con la pelota, a tiro de tu arco */
function teRemata(st, idx) {
  st.posesion = "rival"; st.portadorRival = idx;
  st.rivales[idx].x = 120; st.rivales[idx].y = st.H / 2 + 30;
  st.pelota.x = 120; st.pelota.y = st.H / 2 + 30;
  return st;
}
const mejorComun = ops => Math.max(ops[0].pct, ops[1].pct);

/* 1 · quién es la figura */
{
  const st = partido("primera_b");
  assert(st.rivales[st.figura].nombre === "RAMIRO", "la figura es la estrella que nombró la previa (" + st.rivales[st.figura].nombre + ")");
  const r = partido("primera_b", { sinPrevia: true });
  assert(r.figura === 9, "sin previa, la figura es su ATA de más TIRO (" + r.figura + ")");
}

/* 2 · no se cansa (o a la mitad), en su barra y en su poder */
["primera_b", "mundial"].forEach(id => {
  const st = partido(id), A = st.bal.aguante, D = FR.division[id], otro = 2;
  st.aguanteRival = A.max * 0.2;
  const suyo = P.aguanteRivalDe(st, st.figura);
  assert(Math.abs(suyo - (A.max - A.max * 0.8 * D.aguante_factor)) < 1e-9, id + ": la figura siente " + D.aguante_factor + " de lo que gastó el equipo (" + Math.round(suyo) + " de " + A.max + ")");
  assert(P.aguanteRivalDe(st, otro) === st.aguanteRival, id + ": el resto se cansa como siempre");
  assert(P.poderRival(st, st.figura) > P.poderRival(st), id + ": con el equipo fundido la figura sigue entera (" + P.poderRival(st, st.figura).toFixed(1) + " contra " + P.poderRival(st).toFixed(1) + ")");
  assert(P.poderRival(st) === P.poderRival(st, otro), id + ": poderRival sin índice es el de siempre");
});
assert(FR.division.mundial.aguante_factor === 0, "en el Mundial la figura no se cansa nunca");

/* 3 · usa su especial más que el resto, más en el Mundial que en la B */
const frecuencia = (id, idx, cual) => {
  const st = partido(id); let a = 0x9e3779b9, n = 0;
  const rng = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let k = 0; k < 4000; k++) if (P.figuraEspecial(st, rng, cual, idx == null ? st.figura : idx)) n++;
  return n / 4000;
};
["tiro", "duelo"].forEach(cual => {
  const fB = frecuencia("primera_b", null, cual), fM = frecuencia("mundial", null, cual);
  assert(Math.abs(fB - FR.division.primera_b["prob_" + cual]) < 0.03, "Primera B: la figura saca su " + cual + " especial con prob_" + cual + " (" + fB.toFixed(2) + ")");
  assert(fM > fB, "el Mundial lo saca más que la Primera B (" + fM.toFixed(2) + " a " + fB.toFixed(2) + ")");
  assert(frecuencia("mundial", 2, cual) === 0, "el resto del equipo no tiene especial de " + cual);
});
{
  const st = partido(null);
  assert(P.figuraEspecial(st, () => 0, "tiro", st.figura) === null && P.aguanteRivalDe(st, st.figura) === st.aguanteRival, "sin Master (sin división) la figura juega como el resto");
  const off = partido("mundial", { apagado: true });
  off.aguanteRival = 100;
  assert(P.figuraEspecial(off, () => 0, "tiro", off.figura) === null && P.aguanteRivalDe(off, off.figura) === 100, "activo false: como antes");
}

/* 4 · EL TIRO de ella: el % de tu arquero baja, lo dice en palabras y es el que se juega */
const caida = {};
["primera_b", "regional", "mundial"].forEach(id => {
  const base = () => teRemata(partido(id), partido(id).figura);
  const st0 = base();
  const ops0 = P.eleccionArquero(st0, 0);
  const st1 = base();
  const tf = P.figuraEspecial(st1, () => 0, "tiro", st1.portadorRival);
  assert(tf && tf.texto === "es el tiro de RAMIRO" && tf.nombre === "RAMIRO", id + ": lo dice en palabras (" + (tf && tf.texto) + ")");
  const ops1 = P.eleccionArquero(st1, 0);
  ops0.forEach((o, i) => assert(ops1[i].pct < o.pct, id + ": contra EL TIRO de la figura " + o.n + " baja (" + o.pct + " a " + ops1[i].pct + "%)"));
  caida[id] = mejorComun(ops0) - mejorComun(ops1);
  /* verdadero: con el azar justo debajo del % ataja, justo arriba es gol */
  ops1.forEach(o => {
    const abajo = base(); P.figuraEspecial(abajo, () => 0, "tiro", abajo.portadorRival);
    const rA = P.resolverAtajada(abajo, o.id, () => o.pct / 100 - 0.006, 0, null, true);
    const arriba = base(); P.figuraEspecial(arriba, () => 0, "tiro", arriba.portadorRival);
    const rB = P.resolverAtajada(arriba, o.id, () => o.pct / 100 + 0.006, 0, null, true);
    assert(!rA.golRival && rB.golRival, id + ": " + o.n + " " + o.pct + "% es el que se juega contra EL TIRO de la figura");
    assert(abajo.tiroFigura === null, id + ": resolverAtajada juega EL TIRO una vez y lo borra");
  });
  /* el mismo remate de otro del equipo no trae especial */
  const st2 = teRemata(partido(id), 9);
  assert(P.figuraEspecial(st2, () => 0, "tiro", 9) === null && mejorComun(P.eleccionArquero(st2, 0)) >= mejorComun(ops1), id + ": el remate de otro no baja como el de ella");
});
assert(caida.mundial > caida.primera_b, "EL TIRO de la figura del Mundial asusta más que el de la Primera B (" + caida.primera_b + " a " + caida.mundial + " puntos menos)");

/* 5 · el duelo con la pelota: el % de la cruz baja con su especial, y se juega */
{
  const st = teRemata(partido("regional"), partido("regional").figura);
  st.rivales[st.figura].x = 400;
  const a = P.accionesDefensa(st).find(x => !x.bloqueada);
  const sin = P.chanceDuelo(st, { accion: a.id, poder: a.poder }).chance;
  P.figuraEspecial(st, () => 0, "duelo", st.figura);
  const con = P.chanceDuelo(st, { accion: a.id, poder: a.poder });
  assert(con.chance < sin, "en la cruz, con su especial la defensa baja (" + Math.round(sin * 100) + " a " + Math.round(con.chance * 100) + "%)");
  const r = P.resolverDuelo(st, { accion: a.id, poder: a.poder, costo: 0, rng: () => 0.5 });
  assert(r.chancePct === Math.round(con.ramas[r.accionRival].chance * 100) && r.aporte.megaRival < 0, "el duelo se juega con el % que trae su especial (" + r.chancePct + "%)");
  assert(st.dueloFigura === null, "el especial se gasta en ese duelo");
}

/* 6 · el aviso: la primera vez que la lleva en tu campo, una vez por tenencia */
{
  const st = partido("primera_a");
  st.posesion = "rival"; st.portadorRival = st.figura; st.pelota.x = st.W * 0.7;
  assert(P.figuraViene(st) === null, "en su campo no hay aviso");
  st.pelota.x = st.W * 0.45;
  assert(P.figuraViene(st) === "¡RAMIRO VIENE!", "cuando agarra la pelota en tu campo: ¡RAMIRO VIENE!");
  assert(P.figuraViene(st) === null, "el aviso sale una vez por tenencia");
  st.posesion = "mia"; P.figuraViene(st);
  st.posesion = "rival";
  assert(P.figuraViene(st) === "¡RAMIRO VIENE!", "en la tenencia siguiente vuelve a avisar");
  st.portadorRival = 2; st._figuraVino = false;
  assert(P.figuraViene(st) === null, "con la pelota en otro, no hay aviso");
}

/* 7 · la escena lo usa (match.js y escenas_v9.js) */
{
  const M = fs.readFileSync(path.join(RAIZ, "scenes", "match.js"), "utf8");
  const E = fs.readFileSync(path.join(RAIZ, "scenes", "escenas_v9.js"), "utf8");
  assert(M.includes("figura: this._estrellaNombre"), "match.js pasa la estrella de la previa a crearPartido");
  assert((M.match(/figuraEspecial\(st, Math\.random, "duelo"/g) || []).length === 2, "match.js sortea el especial en los dos caminos a la cruz de defensa");
  assert(/figuraViene\(st\)[\s\S]{0,200}avisar\(viene[\s\S]{0,120}pedirMusica\("defensa"\)/.test(M), "match.js avisa con la música de defensa");
  assert(E.includes('figuraEspecial(st, Math.random, "tiro"') && E.includes('"· el tiro de " + tf.nombre'), "escenas_v9.js sortea EL TIRO y pone su nombre en el cartel del cine");
  assert(E.includes('"¡EL TIRO DE " + tf.nombre'), "la pregunta del arquero lo nombra");
}

console.log((mal ? "✗" : "✓") + " figura_rival: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
