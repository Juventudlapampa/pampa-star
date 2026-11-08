/* PAMPA STAR · LA CARRERA ENTERA, DE PUNTA A PUNTA (8/nov)
   Una carrera del Modo Master de la Primera B al Mundial y la leyenda, con la
   lógica de verdad y las mismas cuentas que hace la escena (scenes/master.js
   temporadaNueva y opcionesDeSaneo, scenes/capitulo_ui.js elegir). Después de
   cada fecha y de cada capítulo el save se escribe como texto, se sanea como
   al recargar la página y tiene que volver igual, sin nada reparado. Los
   ascensos, un descenso después del fichaje y la vuelta al Nacional, cada
   capítulo una sola vez, la gloria, la leyenda y un título defendido.
   Dos carreras: un jugador en CORTA y una jugadora en LARGA.
   node phaser/test/carrera_entera.test.js */
"use strict";
const path = require("path"), fs = require("fs");
const RAIZ = path.join(__dirname, "..", "..");
const json = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const T = require("../logic/temporada.js"), Ma = require("../logic/master.js"), C = require("../logic/capitulos.js");
const Fi = require("../logic/final.js"), SM = require("../logic/save_master.js"), Sem = require("../logic/semana.js");
const G = require("../logic/genero.js");
const BAL = json("phaser/data/balance.json"), DIV = json("data/divisiones.json"), FIN = json("data/final.json");
const H = FIN.historia;
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

const ids = Ma.DIVISIONES.map(d => d.id);
const cfgP = BAL.partido;

/* las cuentas de la escena, tal cual */
const temporadaNueva = (save, division, n) => T.crear({
  division, miClub: C.equipoDe(save, division), rivales: DIV.divisiones[division].rivales,
  semilla: Ma.hashClub(save.club) * 31 + n, vueltas: T.VUELTAS[save.largoCarrera]
});
const opcionesDeSaneo = {
  rivalesDe: div => (DIV.divisiones[div] || {}).rivales || null,
  crearTemporada: (div, club, n, largo, save) => T.crear({
    division: div, miClub: C.equipoDe(save, div), rivales: DIV.divisiones[div].rivales,
    semilla: Ma.hashClub(club) * 31 + (n | 0 || 1), vueltas: T.VUELTAS[largo]
  })
};

/* recargar la página: texto, saneo y lo que master.create hace al leer */
function recargar(save, donde) {
  const antes = JSON.stringify(save);
  const r = SM.sanear(antes, ids, opcionesDeSaneo);
  assert(r.save && !r.irrecuperable, donde + ": el save se recarga (" + r.motivo + ")");
  if (!r.save) return save;
  assert(r.reparado.length === 0, donde + ": nada que reparar (" + r.reparado.join(" · ") + ")");
  assert(JSON.stringify(r.save) === antes, donde + ": vuelve igual que se guardó");
  assert(!T.renombrarPorPosicion(r.save.temporada, DIV.divisiones[r.save.temporada.division].rivales), donde + ": la tabla no se renombra al leer");
  return r.save;
}

/* un capítulo como scenes/capitulo_ui.js: elegir, renombrar si ficha, guardar */
function vivirCapitulo(save, idx, donde) {
  const cap = C.pendiente(save, H);
  assert(cap === H.capitulos[save.division], donde + ": toca el capítulo de " + save.division);
  if (!cap) return save;
  const textos = cap.cortes.map(c => c.texto).concat([cap.pregunta], cap.opciones.map(o => o.texto), cap.opciones.map(o => o.cierre));
  const sueltos = textos.map(x => G.resolver(C.poner(x, save, H), save)).filter(x => /[{}]/.test(x));
  assert(sueltos.length === 0, donde + ": el capítulo no deja marcadores sueltos (" + sueltos.join(" | ") + ")");
  C.elegir(save, H, idx);
  const t = save.temporada, nuevo = C.equipoDe(save, save.division);
  if (cap.ficha && t.miClub !== nuevo) { const m = {}; m[t.miClub] = nuevo; T.renombrarEquipos(t, m); }
  save = recargar(save, donde + " (capítulo elegido)");
  assert(C.pendiente(save, H) === null, donde + ": visto queda visto");
  return save;
}

/* una fecha como el partido y master.create: se anota al pitazo, se recarga,
   se aplica una vez y se vuelve a recargar */
function jugarFecha(save, mio, rival, tuyos, donde) {
  const t = save.temporada;
  const res = { temporadaN: save.temporadaN, fecha: t.fecha, golesMio: mio, golesRival: rival, golesVos: tuyos };
  assert(Sem.anotarResultado(save, res), donde + ": el resultado se anota");
  save = recargar(save, donde + " (pitazo)");
  const r = Sem.resultadoQueCorresponde(save, save.resultadoPendiente, null);
  assert(!!r, donde + ": el resultado guardado es el de esta fecha");
  save.resultadoPendiente = null;
  T.jugarFecha(save.temporada, r.golesMio | 0, r.golesRival | 0);
  save.golesTuyosTemporada += r.golesVos | 0;
  save.racha = mio > rival ? Math.max(1, (save.racha | 0) + 1) : mio < rival ? Math.min(-1, (save.racha | 0) - 1) : 0;
  save = recargar(save, donde + " (fecha aplicada)");
  assert(Sem.resultadoQueCorresponde(save, r, null) === null, donde + ": el mismo resultado no se aplica dos veces");
  return save;
}

function temporada(save, mio, rival, tuyos) {
  const donde = "t" + save.temporadaN + " " + save.division;
  let n = 0;
  while (!T.terminada(save.temporada)) {
    assert(T.miPartido(save.temporada), donde + ": hay partido en la fecha " + (save.temporada.fecha + 1));
    save = jugarFecha(save, mio, rival, tuyos, donde + " f" + (save.temporada.fecha + 1));
    if (++n > 40) { assert(false, donde + ": la temporada no termina"); break; }
  }
  return save;
}

function cerrar(save) {
  const v = Fi.veredicto(T, save, ids, cfgP);
  Fi.cerrarTemporada(T, save, v, Ma.DIVISIONES, { crear: (d, n) => temporadaNueva(save, d, n) });
  return { save: recargar(save, "cierre hacia t" + save.temporadaN), v };
}

function carreraNueva(o) {
  const save = { v: SM.VERSION, club: o.club, pueblo: o.pueblo, division: "primera_b", temporadaN: 1, titulos: [],
    origen: null, bolsaEventos: [], modFecha: null, racha: 0, historial: [], golesTuyosTemporada: 0,
    tempo: SM.tempoDe("intermedio"), largoCarrera: o.largo, genero: o.genero, temporada: null };
  save.temporada = T.crear({ division: "primera_b", miClub: o.club, rivales: DIV.divisiones.primera_b.rivales,
    semilla: Ma.hashClub(o.club) * 31 + 1, vueltas: T.VUELTAS[o.largo] });
  return recargar(save, o.genero + ": la carrera nueva");
}

function carreraEntera(o) {
  const quien = o.genero + " " + o.largo;
  const fechas = o.largo === "corta" ? 9 : 18;
  let s = carreraNueva(o), r;
  assert(s.temporada.fixture.length === fechas, quien + ": " + fechas + " fechas por temporada (" + s.temporada.fixture.length + ")");

  /* las tres primeras divisiones: capítulo, temporada ganada, ascenso */
  ["primera_b", "primera_a", "regional"].forEach((div, k) => {
    assert(s.division === div, quien + ": t" + s.temporadaN + " en " + div + " (" + s.division + ")");
    s = vivirCapitulo(s, k, quien + " " + div);
    assert(s.temporada.miClub === o.club, quien + ": en " + div + " jugás para tu club");
    s = temporada(s, 3, 0, 1);
    r = cerrar(s); s = r.save;
    assert(r.v.asciende && Fi.ceremoniaDe(r.v) === "titulo", quien + ": campeón en " + div + " y asciende");
  });

  /* el Nacional: el fichaje renombra la temporada ya creada con tu club */
  assert(s.division === "nacional" && s.temporada.miClub === o.club, quien + ": el Nacional arranca con tu club (" + s.temporada.miClub + ")");
  s = vivirCapitulo(s, 1, quien + " nacional");
  assert(s.temporada.miClub === H.grande && s.club === o.club, quien + ": después del fichaje la tabla dice " + H.grande + " y tu club sigue anotado (" + s.temporada.miClub + ", " + s.club + ")");
  /* perder todo: el descenso al Regional, con tu club de la localidad */
  s = temporada(s, 0, 3, 0);
  r = cerrar(s); s = r.save;
  assert(r.v.desciende && r.v.proximaDivision === "regional" && Fi.ceremoniaDe(r.v) === "descenso", quien + ": último en el Nacional, desciende");
  assert(s.division === "regional" && s.temporada.miClub === o.club && C.pendiente(s, H) === null, quien + ": vuelve al Regional con tu club y sin repetir el capítulo");
  s = temporada(s, 3, 0, 1);
  r = cerrar(s); s = r.save;
  assert(r.v.asciende && s.division === "nacional", quien + ": vuelve a subir al Nacional");
  assert(s.temporada.miClub === H.grande && C.pendiente(s, H) === null, quien + ": de vuelta en el Nacional, con " + H.grande + " y sin el capítulo otra vez (" + s.temporada.miClub + ")");
  assert(s.temporada.tabla.filter(f => f.equipo === H.grande).length === 1, quien + ": " + H.grande + " una sola vez en la tabla");
  s = temporada(s, 3, 0, 2);
  r = cerrar(s); s = r.save;
  assert(r.v.asciende && s.division === "mundial", quien + ": del Nacional al Mundial");

  /* el Mundial: la convocatoria pasa la tabla del grande a la selección */
  assert(s.temporada.miClub === H.grande, quien + ": el Mundial se crea con el club grande hasta la convocatoria (" + s.temporada.miClub + ")");
  s = vivirCapitulo(s, 0, quien + " mundial");
  assert(s.temporada.miClub === H.seleccion && s.temporada.tabla[0].equipo === H.seleccion, quien + ": la convocatoria te anota con " + H.seleccion);
  s = temporada(s, 3, 1, 2);
  const vg = Fi.veredicto(T, s, ids, cfgP);
  assert(vg.gloria && Fi.ceremoniaDe(vg) === "gloria", quien + ": campeón del Mundial, la gloria");
  const tc = Fi.tuCarrera(T, s, Ma.DIVISIONES, vg, FIN);
  assert(tc.filas.length === 7 && tc.capitulos.length === 5, quien + ": TU CARRERA, siete temporadas y cinco capítulos (" + tc.filas.length + ", " + tc.capitulos.length + ")");
  const camisetas = [o.club, o.club, o.club, H.grande, o.club, H.grande, H.seleccion];
  assert(tc.filas.map(f => f.equipo).join("|") === camisetas.join("|"), quien + ": TU CARRERA, la camiseta de cada temporada (" + tc.filas.map(f => f.equipo).join("|") + ")");
  const sueltosTC = tc.capitulos.filter(x => /[{}]/.test(x));
  assert(sueltosTC.length === 0, quien + ": TU CARRERA sin marcadores sueltos (" + sueltosTC.join(" | ") + ")");
  const golesTotales = tc.filas.reduce((a, f) => a + (f.golesTuyos | 0), 0);
  assert(golesTotales === fechas * (1 + 1 + 1 + 0 + 1 + 2 + 2), quien + ": tus goles de toda la carrera se anotan (" + golesTotales + ")");

  /* SEGUIR COMO LEYENDA y un título defendido */
  Fi.seguirComoLeyenda(T, s, vg, Ma.DIVISIONES, { crear: (d, n) => temporadaNueva(s, d, n) }, BAL.final);
  s = recargar(s, quien + " leyenda");
  assert(s.final_visto === true && s.leyenda && s.division === "mundial" && s.temporada.miClub === H.seleccion && s.temporadaN === 8,
    quien + ": la leyenda arranca la temporada 8 en el Mundial con " + H.seleccion);
  assert(C.pendiente(s, H) === null, quien + ": la leyenda no repite la convocatoria");
  s = temporada(s, 2, 0, 1);
  r = cerrar(s); s = r.save;
  assert(r.v.defendido && !r.v.gloria && s.leyenda.defendidos === 1 && s.titulos.length === 7, quien + ": título defendido como leyenda (" + s.titulos.length + " títulos)");
  assert(s.historial.length === 8 && s.temporadaN === 9, quien + ": ocho temporadas en el historial");
  return s;
}

carreraEntera({ club: "El Bagual de Winifreda", pueblo: "Winifreda", genero: "jugador", largo: "corta" });
const ella = carreraEntera({ club: "El Caldén de Toay", pueblo: "Toay", genero: "jugadora", largo: "larga" });
const charla = Fi.segundaEntrevista ? Fi.segundaEntrevista(ella, json("data/eventos_temporada.json").origen, json("data/entrevista.json"), FIN.cierre) : [];
const textoCharla = charla.map(l => G.resolver(C.poner(l.texto || "", ella, H), ella));
assert(textoCharla.every(t => !/\{[^}]*\|/.test(t)), "jugadora: la segunda entrevista no deja marcadores de género");

/* el saneo de una temporada rota en una carrera ya fichada: la temporada
   vuelve a empezar con la camiseta que corresponde, no con la de la localidad */
const Mz = require("./_escena_de_mentira.js");
const Az = Mz.armar({ logicaExtra: ["phaser/logic/final.js", "phaser/logic/capitulos.js"] });
const ez = Az.nueva();
ez.T = Az.window.PampaTemporada; ez.Ma = Az.window.PampaMaster; ez.DIV = Az.reg.get("divisiones");
const saneoDeLaEscena = ez.opcionesDeSaneo();
const fichada = { v: SM.VERSION, club: "El Bagual de Winifreda", pueblo: "Winifreda", division: "nacional", temporadaN: 5, titulos: [],
  bolsaEventos: [], modFecha: null, racha: 0, origen: null, fichaje: { grande: H.grande },
  capitulos: { nacional: { eleccion: 0, temporadaN: 4 } }, temporada: "basura" };
const rf = SM.sanear(JSON.stringify(fichada), ids, saneoDeLaEscena);
assert(rf.save && rf.save.temporada.miClub === H.grande && rf.save.club === "El Bagual de Winifreda",
  "una temporada rota después del fichaje vuelve a empezar con " + H.grande + " (" + (rf.save && rf.save.temporada.miClub) + ")");
const fichadaM = Object.assign({}, fichada, { division: "mundial", fichaje: { grande: H.grande, seleccion: H.seleccion } });
const rm = SM.sanear(JSON.stringify(fichadaM), ids, saneoDeLaEscena);
assert(rm.save && rm.save.temporada.miClub === H.seleccion, "y en el Mundial convocado, con " + H.seleccion + " (" + (rm.save && rm.save.temporada.miClub) + ")");

console.log((mal ? "✗ " : "✓ ") + "carrera_entera: " + ok + " ok, " + mal + " mal");
process.exit(mal ? 1 : 0);
