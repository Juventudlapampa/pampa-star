/* PAMPA STAR · LA HISTORIA DE LA CARRERA (4/nov, pedido de Rodri)
   Un capítulo por división, una sola vez; la decisión deja su mejora; el
   del Nacional te ficha en el club grande y el del Mundial en la selección,
   y la tabla de esa temporada te nombra así. Los textos cumplen las reglas
   de lenguaje y no nombran nada real.
   node phaser/test/capitulos.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const C = require("../logic/capitulos.js"), T = require("../logic/temporada.js"), Ma = require("../logic/master.js");
const CAP = json("data/final.json").historia, DIV = json("data/divisiones.json"), BAL = json("phaser/data/balance.json");
const POSES = json("data/poses_manifest.json");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

/* uno por cada división de la escalera, con pose que existe */
Ma.DIVISIONES.forEach(d => {
  const cap = CAP.capitulos[d.id];
  assert(cap, "falta el capítulo de " + d.id);
  assert(POSES.poses[cap.pose], d.id + ": la pose " + cap.pose + " no está en el manifest");
  assert(cap.cortes.length >= 2 && cap.opciones.length === 2, d.id + ": cortes y dos opciones");
  cap.opciones.forEach(o => Object.keys(o.efecto).forEach(s => assert(C.STATS.indexOf(s) >= 0, d.id + ": stat " + s)));
});
assert(BAL.flags.capitulos === true, "flags.capitulos prendido");

/* los textos: sin "pueblo" ni "pibes", sin rayas de inciso, sin emojis */
const textos = [];
Object.values(CAP.capitulos).forEach(c => {
  textos.push(c.rotulo, c.pregunta, c.epilogo || "");
  c.cortes.forEach(x => textos.push(x.texto));
  c.opciones.forEach(o => textos.push(o.texto, o.cierre));
});
textos.forEach(s => {
  assert(!/\bpueblos?\b/i.test(s.replace(/\{pueblo\}/g, "")), "dice pueblo: " + s);
  assert(!/\bpibes?\b/i.test(s), "dice pibe: " + s);
  assert(s.indexOf("—") < 0, "raya de inciso: " + s);
  assert(!/[\u{1F300}-\u{1FAFF}]/u.test(s), "emoji: " + s);
});

/* una carrera en la Primera A a mitad de temporada (como la de Rodri) */
const club = "El Bagual de Winifreda";
const crear = (d, miClub) => T.crear({ division: d, miClub, rivales: DIV.divisiones[d].rivales, semilla: 7 });
const save = { club, pueblo: "Winifreda", division: "primera_a", temporadaN: 3, mejoras: { tiro: 1 }, temporada: crear("primera_a", club) };
let cap = C.pendiente(save, CAP);
assert(cap === CAP.capitulos.primera_a, "en la Primera A toca el capítulo de la Primera A");
assert(C.poner("{club} de {pueblo}", save, CAP) === club + " de Winifreda", "marcadores");
C.elegir(save, CAP, 0);
assert(save.mejoras.resistencia === 2 && save.mejoras.tiro === 1, "la decisión suma su mejora sin pisar las otras");
assert(C.pendiente(save, CAP) === null, "visto queda visto");
assert(C.equipoDe(save, "primera_a") === club, "antes del fichaje jugás para tu club");

/* el Nacional: te ficha el club grande, y la temporada ya creada se renombra */
save.division = "nacional"; save.temporada = crear("nacional", C.equipoDe(save, "nacional"));
assert(save.temporada.miClub === club, "la temporada del Nacional se crea con tu club");
cap = C.pendiente(save, CAP);
assert(cap && cap.ficha === "grande", "el capítulo del Nacional ficha");
C.elegir(save, CAP, 1);
assert(save.fichaje.grande === CAP.grande, "quedó el fichaje");
const mapa = {}; mapa[save.temporada.miClub] = C.equipoDe(save, "nacional");
T.renombrarEquipos(save.temporada, mapa);
assert(save.temporada.miClub === CAP.grande && save.temporada.tabla.some(f => f.equipo === CAP.grande), "la tabla te nombra con el club grande");
assert(save.club === club, "tu club de la localidad no se pierde");

/* el Mundial: la selección */
save.division = "mundial";
C.elegir(save, CAP, 0);
assert(C.equipoDe(save, "mundial") === CAP.seleccion, "en el Mundial jugás para la selección");
assert(C.equipoDe(save, "nacional") === CAP.grande, "si volvés al Nacional, con el club grande");

/* LA VUELTA: en la localidad hasta el fichaje, en la pensión después; sin marcadores sueltos */
const vlocal = { club, pueblo: "Winifreda", division: "primera_a", temporadaN: 2, temporada: { fecha: 3 } };
const linea = (s, m, r) => C.lineaDeVuelta(s, CAP, { golesMio: m, golesRival: r });
assert(CAP.vuelta.localidad.gano.map(x => C.poner(x, vlocal, CAP)).indexOf(linea(vlocal, 2, 0)) >= 0, "ganar en la localidad dice una línea de la localidad");
assert(CAP.vuelta.localidad.perdio.map(x => C.poner(x, vlocal, CAP)).indexOf(linea(vlocal, 0, 1)) >= 0, "perder en la localidad");
assert(linea(vlocal, 1, 1) === linea(vlocal, 1, 1), "la misma fecha da la misma línea");
const vlejos = { club, pueblo: "Winifreda", division: "nacional", temporadaN: 4, fichaje: { grande: CAP.grande }, temporada: { fecha: 5 } };
assert(CAP.vuelta.pension.empato.map(x => C.poner(x, vlejos, CAP)).indexOf(linea(vlejos, 0, 0)) >= 0, "en el Nacional con fichaje, la pensión");
["localidad", "pension"].forEach(d => ["gano", "empato", "perdio"].forEach(r => CAP.vuelta[d][r].forEach(x => {
  assert(!/{/.test(C.poner(x, vlejos, CAP)), "marcador suelto: " + x);
  assert(x.indexOf("—") < 0 && !/pueblos?/i.test(x.replace(/{pueblo}/g, "")), "lenguaje: " + x);
})));

/* la línea de la tabla en la vuelta */
const tab = [{ equipo: "Tolvanera FC" }, { equipo: club }, { equipo: "Viento Oeste" }];
assert(C.lineaDeTabla(CAP, tab, club) === "En la tabla quedás 2º. Arriba de todo está Tolvanera FC.", "segundo, con el puntero");
assert(C.lineaDeTabla(CAP, [{ equipo: club }].concat(tab), club) === CAP.vuelta.tabla_arriba, "primero, arriba de todo");

/* la radio de la localidad en la vuelta, según tus goles */
const radio = (g) => C.lineaDeRadio(vlocal, CAP, { golesMio: g, golesRival: 0, golesVos: g });
assert(CAP.vuelta.radio.sin_gol.map(x => C.poner(x, vlocal, CAP)).indexOf(radio(0)) >= 0, "sin gol tuyo, la radio dice que va a llegar");
assert(CAP.vuelta.radio.gol.map(x => C.poner(x, vlocal, CAP)).indexOf(radio(1)) >= 0, "un gol tuyo");
assert(radio(3).indexOf("3 goles") >= 0 && radio(3).indexOf("{") < 0, "varios goles, con el número");
/* 5/nov, revisión en pantalla: el gol lo hizo un compañero y la radio decía "se grita tu gol" */
const delEquipo = C.lineaDeRadio(vlocal, CAP, { golesMio: 1, golesRival: 0, golesVos: 0 });
assert(CAP.vuelta.radio.del_equipo.map(x => C.poner(x, vlocal, CAP)).indexOf(delEquipo) >= 0 && !/hoy no hubo gol|se grita tu gol/i.test(delEquipo), "gol del equipo y ninguno tuyo: la radio grita el del equipo (" + delEquipo + ")");
for (let f = 0; f < 6; f++) {
  const vf = Object.assign({}, vlocal, { temporada: Object.assign({}, vlocal.temporada, { fecha: f }) });
  assert(!/hoy no hubo gol|se grita tu gol/i.test(C.lineaDeRadio(vf, CAP, { golesMio: 2, golesRival: 1, golesVos: 0 })), "en ninguna fecha un partido con goles del equipo dice que no hubo gol (fecha " + f + ")");
}

/* 5/nov, cuarta auditoría: al recargar, el save fichado conserva tu club de la localidad */
const SM = require("../logic/save_master.js");
const ids = Ma.DIVISIONES.map(x => x.id);
const fichado = { v: SM.VERSION, club, pueblo: "Winifreda", division: "nacional", temporadaN: 4, titulos: [], fichaje: { grande: CAP.grande },
  temporada: crear("nacional", CAP.grande) };
const rf = SM.sanear(JSON.stringify(fichado), ids, { rivalesDe: d => DIV.divisiones[d].rivales });
assert(rf.save && rf.save.club === club && rf.save.temporada.miClub === CAP.grande, "recargar no cambia tu club por el club grande (" + (rf.save && rf.save.club) + ")");

/* 5/nov: las ceremonias de título del Regional y del Nacional dicen la historia */
const FINj = json("data/final.json");
["regional", "nacional"].forEach(dv => {
  const c = CAP.ceremonia[dv];
  assert(c && c.bajada && c.dice.length >= 1, "ceremonia propia de " + dv);
  /* 5/nov, brecha 9: {seleccion} entra a los conocidos (la ceremonia y capitulos.poner lo resuelven) */
  [c.bajada].concat(c.dice).forEach(x => assert(!/{(?!club}|pueblo}|grande}|seleccion})/.test(x), "marcador desconocido en " + dv + ": " + x));
});
assert(C.poner("jugás para {seleccion}", { club }, CAP) === "jugás para " + CAP.seleccion, "capitulos.poner resuelve {seleccion}");
/* el nombre de la selección va igual en los capítulos, la tabla y el cierre: sin "la selección" suelta en el relato */
assert(!/[^{]\bla selección\b/.test(JSON.stringify(CAP.capitulos) + JSON.stringify(CAP.ceremonia) + JSON.stringify(FINj.cierre)), "en el relato la selección se nombra con {seleccion}, como en la tabla");
/* las citas de Nito de los capítulos: punto entre la comilla y la pregunta */
Object.keys(FINj.cierre.capitulos).forEach(dv => assert(/«\{eleccion\}»\. ¿/.test(FINj.cierre.capitulos[dv].nito), "la cita de " + dv + " cierra con punto antes de la pregunta"));
assert(/{grande}/.test(CAP.ceremonia.regional.bajada) && /SELECCIÓN/.test(CAP.ceremonia.nacional.bajada), "el Regional cobra la promesa y el Nacional convoca");
assert(!!FINj.ceremonias.titulo, "control: la ceremonia de título general sigue");

/* una stat que no existe es un error claro, no se suma en silencio */
let tiro = false;
try { C.elegir({ division: "x" }, { capitulos: { x: { opciones: [{ efecto: { magia: 1 } }] } } }, 0); } catch (e) { tiro = /magia/.test(e.message); }
assert(tiro, "stat desconocida tira error");

/* los eventos de la semana: la pensión en Buenos Aires, la cosecha en la localidad */
const V = require("../logic/vida.js"), VIDA = json("data/eventos_temporada.json");
const de = div => VIDA.eventos.filter(e => V.aplicaCondicion(e, { fecha: 3, division: div, marcas: ["cosecha"] })).map(e => e.id);
assert(de("nacional").indexOf("encomienda") >= 0 && de("nacional").indexOf("pampero") < 0, "en el Nacional sale la pensión y no el pampero");
assert(de("primera_a").indexOf("cosecha") >= 0 && de("primera_a").indexOf("encomienda") < 0, "en la Primera A sale la cosecha y no la pensión");
assert(de("mundial").indexOf("himno") >= 0 && de("nacional").indexOf("himno") < 0, "el himno es del Mundial");
/* 8/nov, auditoría jugando: en el Mundial salía "Hay asado en el club" */
["asado", "nueve", "pelea", "arquero"].forEach(id => {
  assert(de("mundial").indexOf(id) < 0, "el hecho de club '" + id + "' no sale en el Mundial");
  assert(["primera_b", "primera_a", "regional", "nacional"].every(dv => de(dv).indexOf(id) >= 0), "el hecho de club '" + id + "' sale donde jugás para un club");
});
assert(VIDA.eventos.filter(e => de("mundial").indexOf(e.id) >= 0).every(e => !/\bclub\b/.test(e.texto) || /club de tu localidad/.test(e.texto)), "en el Mundial ningún hecho habla de tu club salvo el de tu localidad");

console.log((mal ? "✗ " : "✓ ") + "capitulos: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
