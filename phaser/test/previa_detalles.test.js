/* PAMPA STAR · DETALLES DE LA PREVIA Y LA SEMANA (quinta auditoría, 7/nov, brecha 12)
     [1] Delfina Roldán daba la previa de la fecha 2 sin presentarse: la
         primera vez que habla en la carrera abre con su presentación, y solo
         esa vez (el Profe, que ya se conoce del capítulo, no la necesita)
     [2] "Empezó pateando en la calle de tierra. Corre como remolino de
         tierra": ninguna historia del roster repite una palabra de su primera
         oración
     [3] "Que vaya el domingo que viene" daba GAMBETA sin causa: la frase dice
         por qué (te animás a encarar)
   node phaser/test/previa_detalles.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const D = require("../logic/dialogo.js");
const REL = json("data/relatos.json"), ROSTER = json("data/roster_pampeano.json"), DIV = json("data/divisiones.json"), VIDA = json("data/eventos_temporada.json");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

/* [1] */
(function () {
  const delfina = REL.relatores.find(r => r.id === "delfina");
  const rival = DIV.divisiones.primera_b.rivales[0];
  const previa = (fecha, temporadaN) => D.previaDeLaFecha({ rival, division: "primera_b", roster: ROSTER, previa: REL.previa_fecha, relatores: REL.relatores,
    perfil: "de toque", puesto: "3º", fecha, temporadaN, hash: D.hash });
  assert(delfina.presentacion && delfina.presentacion.indexOf(delfina.nombre) >= 0, "[1] la presentación dice su nombre");
  assert(!REL.previa_fecha.no_repetir.some(w => delfina.presentacion.toLowerCase().indexOf(w) >= 0), "[1] y no usa palabras que la previa no repite");
  const f2 = previa(1, 1);
  assert(f2.relator === "delfina" && f2.paginas[0] === delfina.presentacion, "SÍNTOMA: en la fecha 2 de la primera temporada Delfina se presenta (" + f2.paginas[0] + ")");
  assert(f2.paginas[1].indexOf(rival) >= 0, "[1] después de presentarse, la previa sigue igual: el rival primero");
  const f1 = previa(0, 1);
  assert(f1.relator === "profe" && f1.paginas[0].indexOf(rival) >= 0, "[1] en la fecha 1 habla el Profe, sin presentación");
  const f4 = previa(3, 1);
  assert(f4.relator === "delfina" && f4.paginas.indexOf(delfina.presentacion) < 0, "[1] la segunda vez que habla ya no se presenta");
  const t2 = previa(1, 2);
  assert(t2.paginas.indexOf(delfina.presentacion) < 0, "[1] en la temporada 2 ya la conocés");
})();

/* [1] en pantalla: master.js le pasa la temporada a la previa */
(function () {
  const M = require("./_escena_de_mentira.js");
  const A = M.armar();
  A.reg.set("relatos", REL);
  const s = A.nueva();
  s.save = A.carreraNueva();
  s.save.temporada.fecha = 1;
  s.T = A.window.PampaTemporada; s.Ma = A.window.PampaMaster;
  /* equipos jefe del 7/nov (modelo Tsubasa): la previa pregunta si el rival es jefe, y create carga DIV */
  s.DIV = DIV;
  s.escribir = function (obj, txt, quien, fin) { obj.setText(txt); if (fin) fin(); };
  s.caraDeRelator = function () { return null; };
  const mp = A.window.PampaTemporada.miPartido(s.save.temporada);
  s.vistaPrevia(mp.local === s.save.temporada.miClub ? mp.visita : mp.local, function () { });
  const delfina = REL.relatores.find(r => r.id === "delfina");
  assert(s.textos().indexOf(delfina.presentacion) >= 0, "[1] LA PREVIA de la fecha 2 abre con la presentación en pantalla");
})();

/* [2] */
(function () {
  let n = 0;
  ROSTER.jugadores.forEach(j => {
    const oraciones = j.historia.replace("De " + j.pueblo + ", ", "").split(/(?<=\.) /);
    const palabras = oraciones[0].toLowerCase().match(/[a-záéíóúñü]{5,}/g) || [];
    oraciones.slice(1).forEach(o => palabras.forEach(w => {
      n++;
      assert(o.toLowerCase().indexOf(w) < 0, "[2] " + j.id + ": «" + w + "» dos veces en «" + j.historia + "»");
    }));
  });
  assert(ROSTER.jugadores.every(j => j.historia.toLowerCase().indexOf(j.rasgo.toLowerCase()) >= 0), "[2] la historia sigue diciendo el rasgo de cada jugador");
  console.log("[2] " + ROSTER.jugadores.length + " historias, " + n + " cruces sin repetir");
})();

/* [3] */
(function () {
  const o = VIDA.eventos.find(e => e.id === "hermanito").opciones[1];
  assert(Object.keys(o.efecto).join() === "gambeta" && o.efecto.gambeta === 5, "[3] el efecto no cambia: GAMBETA, del mismo tamaño");
  assert(/encar/i.test(o.frase_relator) && /domingo que viene/.test(o.frase_relator), "[3] la frase explica la GAMBETA: " + o.frase_relator);
})();

/* [4] 8/nov, auditoría jugando: en el Mundial el Profe daba la previa como desde el banco.
   Desde el fichaje la previa del relator es la de lejos, en lógica y en pantalla */
(function () {
  const conPrevia = REL.relatores.filter(r => r.previa && r.previa.length);
  conPrevia.forEach(r => {
    assert(Array.isArray(r.previa_lejos) && r.previa_lejos.length >= 2, "[4] " + r.id + " tiene previa de lejos");
    assert(r.previa_lejos.every(f => !REL.previa_fecha.no_repetir.some(w => f.toLowerCase().indexOf(w) >= 0)), "[4] la previa de lejos de " + r.id + " no usa palabras que la previa no repite");
    assert(r.previa_lejos.every(f => !/santa rosa|general pico|garra|banco|el equipo juega/i.test(f)), "[4] la previa de lejos de " + r.id + " no habla como si estuvieras en La Pampa");
  });
  ["nacional", "mundial"].forEach(div => DIV.divisiones[div].rivales.forEach((rival, k) => {
    const pv = D.previaDeLaFecha({ rival, division: div, roster: ROSTER, previa: REL.previa_fecha, relatores: REL.relatores,
      perfil: "de toque", puesto: "3º", fecha: k, temporadaN: 3, hash: D.hash, lejos: true });
    const rel = conPrevia.find(r => r.id === pv.relator);
    assert(rel.previa_lejos.indexOf(pv.paginas[pv.paginas.length - 1]) >= 0, "[4] " + div + " contra " + rival + ": la frase del relator es la de lejos");
  }));
  const M = require("./_escena_de_mentira.js");
  const A = M.armar();
  A.reg.set("relatos", REL);
  const s = A.nueva();
  s.save = A.carreraNueva();
  s.T = A.window.PampaTemporada; s.Ma = A.window.PampaMaster;
  s.DIV = DIV;
  s.escribir = function (obj, txt, quien, fin) { obj.setText(txt); if (fin) fin(); };
  s.caraDeRelator = function () { return null; };
  const profe = REL.relatores.find(r => r.id === "profe");
  /* la pantalla muestra una página por vez: se mira lo que armó la previa que pidió master.js */
  const armar = A.window.PampaDialogo.previaDeLaFecha;
  let pv = null;
  A.window.PampaDialogo.previaDeLaFecha = function (o) { pv = armar(o); return pv; };
  const ultima = () => { const mp = A.window.PampaTemporada.miPartido(s.save.temporada); s.vistaPrevia(mp.local === s.save.temporada.miClub ? mp.visita : mp.local, function () { }); return pv.paginas[pv.paginas.length - 1]; };
  assert(pv === null && profe.previa.indexOf(ultima()) >= 0 && pv.relator === "profe", "[4] control: en la localidad el Profe da la previa de siempre");
  s.save.fichaje = { grande: "Dársena Sur" };
  s.save.division = "mundial";
  assert(profe.previa_lejos.indexOf(ultima()) >= 0, "SÍNTOMA: en el Mundial el Profe te escribe desde la localidad");
})();

console.log((mal ? "✗" : "✓") + " previa_detalles: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
