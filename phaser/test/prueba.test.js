/* PAMPA STAR · LA PRUEBA, LA FICHADA Y EL DEBUT (6/dic, pedido de Rodri)
   "Hacé una prueba y ahí ver dónde arrancás": cinco ejercicios antes de
   firmar; según cómo te fue, más clubes te ofrecen lugar. Después la firma,
   el debut, y la historia recién al volver del primer partido.
     [1] las estrellas de cada ejercicio salen de sus tres umbrales
     [2] el club de tu localidad ofrece siempre; cada escalón del total suma
         el de la localidad más cercana que falte, por distancia real
     [3] el Profe te ve del puesto de lo que mejor te salió, y sin estrellas
         no opina
     [4] solo el ejercicio con las tres estrellas deja su mejora, y el stat
         existe en el roster
     [5] los textos: uno por cantidad de estrellas y uno por escalón de la
         fichada
     [6] el enganche: la perilla, los dos scripts, las dos vistas con estilo,
         la entrevista que ya no crea la carrera si hubo debut y el debut
         que se marca al aplicar el resultado
   node phaser/test/prueba.test.js */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const PR = require("../logic/prueba.js");
const leer = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n");
const BAL = JSON.parse(leer("data/balance.json"));
const ROSTER = JSON.parse(leer("../data/roster_pampeano.json"));
const P = BAL.prueba;
let n = 0;
const t = (nombre, fn) => { fn(); n++; };

t("[1] estrellas por umbral, y al revés en la gambeta", () => {
  assert.strictEqual(PR.estrellasDe(13, P.velocidad.umbrales), 0);
  assert.strictEqual(PR.estrellasDe(14, P.velocidad.umbrales), 1);
  assert.strictEqual(PR.estrellasDe(29, P.velocidad.umbrales), 2);
  assert.strictEqual(PR.estrellasDe(30, P.velocidad.umbrales), 3);
  assert.strictEqual(PR.estrellasDe(0, P.gambeta.umbrales, true), 3);
  assert.strictEqual(PR.estrellasDe(1, P.gambeta.umbrales, true), 2);
  assert.strictEqual(PR.estrellasDe(2, P.gambeta.umbrales, true), 1);
  assert.strictEqual(PR.estrellasDe(3, P.gambeta.umbrales, true), 0);
  PR.EJERCICIOS.filter((e) => e !== "tiro_libre").forEach((e) => assert.strictEqual(P[e].umbrales.length, 3, e));
  assert.strictEqual(P.tiro.umbrales[2], P.tiro.pelotas);
  assert.strictEqual(P.barrida.umbrales[2], P.barrida.vel.length);
  assert.strictEqual(PR.total({ velocidad: 3, gambeta: 9, tiro: -2, tiro_libre: 2 }), 8);
});

t("[2] las ofertas: tu localidad siempre, y las más cercanas según el total", () => {
  const pueblos = Object.keys(ROSTER.clubes_por_pueblo);
  const todo = { velocidad: 3, gambeta: 3, tiro: 3, tiro_libre: 3, barrida: 3 };
  pueblos.forEach((casa) => {
    const nada = PR.ofertas({}, casa, ROSTER, P);
    assert.deepStrictEqual(nada, [{ pueblo: casa, club: ROSTER.clubes_por_pueblo[casa].apodo, casa: true, km: 0 }]);
    const tope = PR.ofertas(todo, casa, ROSTER, P);
    assert.strictEqual(tope.length, 1 + P.ofertas.desde.length);
    assert.strictEqual(tope[0].pueblo, casa);
    const kms = tope.slice(1).map((o) => o.km);
    assert.deepStrictEqual(kms, kms.slice().sort((a, b) => a - b));
    const lejos = pueblos.filter((p) => tope.every((o) => o.pueblo !== p)).map((p) => PR.km(ROSTER.clubes_por_pueblo[casa].latlon, ROSTER.clubes_por_pueblo[p].latlon));
    assert.ok(lejos.every((k) => k >= kms[kms.length - 1]), casa + ": hay una localidad más cerca que no ofrece");
    assert.strictEqual(new Set(tope.map((o) => o.pueblo)).size, tope.length);
  });
  P.ofertas.desde.forEach((u, i) => {
    assert.strictEqual(PR.extras(u - 1, P), i);
    assert.strictEqual(PR.extras(u, P), i + 1);
  });
  assert.ok(P.ofertas.desde[P.ofertas.desde.length - 1] <= PR.EJERCICIOS.length * 3);
  assert.ok(P.ofertas.desde.length + 1 <= 4, "en la fichada entran cuatro botones");
  assert.throws(() => PR.ofertas({}, "Localidad que no existe", ROSTER, P));
  /* Santa Rosa y Toay están a unos 10 km por ruta */
  const k = PR.km(ROSTER.clubes_por_pueblo["Santa Rosa"].latlon, ROSTER.clubes_por_pueblo["Toay"].latlon);
  assert.ok(k >= 6 && k <= 14, "Santa Rosa a Toay: " + k + " km");
});

t("[3] el puesto que ve el Profe", () => {
  assert.strictEqual(PR.puestoSugerido({}), null);
  assert.strictEqual(PR.puestoSugerido({ tiro: 3, tiro_libre: 2, velocidad: 1 }), "ATA");
  assert.strictEqual(PR.puestoSugerido({ barrida: 3, tiro: 1 }), "DEF");
  assert.strictEqual(PR.puestoSugerido({ gambeta: 2, velocidad: 2, tiro: 1 }), "VOL");
  assert.strictEqual(PR.puestoSugerido({ gambeta: 1, tiro: 1 }), "VOL", "empate: volante");
  const s = PR.paraElSave({ tiro: 3, barrida: 7 }, "Toay", false);
  assert.deepStrictEqual(s, { estrellas: { velocidad: 0, gambeta: 0, tiro: 3, tiro_libre: 0, barrida: 3 }, total: 6, sugerido: "DEF", casa: "Toay", salteada: false });
  assert.ok(Object.keys(BAL.puesto.nombres).indexOf(s.sugerido) >= 0);
});

t("[4] las mejoras: solo con las tres estrellas", () => {
  assert.deepStrictEqual(PR.mejoras({ tiro: 2, gambeta: 2 }, P), {});
  assert.deepStrictEqual(PR.mejoras({ tiro: 3, tiro_libre: 3, barrida: 3 }, P), { tiro: P.mejoras.tiro.suma + P.mejoras.tiro_libre.suma, [P.mejoras.barrida.stat]: P.mejoras.barrida.suma });
  const stats = Object.keys(ROSTER.jugadores[0].stats_auto);
  PR.EJERCICIOS.forEach((e) => assert.ok(stats.indexOf(P.mejoras[e].stat) >= 0, e + " mejora un stat que el roster no tiene"));
});

t("[5] los textos", () => {
  const T = P.textos;
  PR.EJERCICIOS.forEach((e) => {
    const x = T.ejercicios[e];
    assert.ok(x && x.nombre && x.consigna, e);
    assert.strictEqual(x.dice.length, 4, e + ": una frase por cantidad de estrellas");
  });
  assert.strictEqual(T.fichada.length, P.ofertas.desde.length + 1);
  assert.ok(T.ejercicios.tiro_libre.consigna_2 && T.ejercicios.tiro_libre.consigna_otra);
  assert.ok(/\{pueblo\}/.test(T.oferta_afuera) && /\{km\}/.test(T.oferta_afuera) && /\{club\}/.test(T.firma) && /\{puesto\}/.test(T.firma_visto));
});

t("[6] el enganche con el Master", () => {
  assert.strictEqual(BAL.flags.prueba, true);
  const html = leer("index.html");
  assert.ok(html.indexOf('src="logic/prueba.js"') > 0 && html.indexOf('src="scenes/prueba_ui.js"') > html.indexOf('src="scenes/capitulo_ui.js"'), "prueba_ui va después de capitulo_ui: su vistaTemporada envuelve a la de la vuelta");
  ["master.vistaPrueba", "master.vistaFichada"].forEach((v) => assert.ok(BAL.estilo_por_vista.vistas[v], v));
  const M = leer("scenes/master.js"), U = leer("scenes/prueba_ui.js");
  assert.ok(/if \(this\.pruebaActiva && this\.pruebaActiva\(\)\) this\.vistaPrueba\(div\);\s*else this\.vistaOrigen\(div\);/.test(M), "después de la pinta, la prueba");
  assert.strictEqual((M.match(/this\._crearCarrera\(divId, /g) || []).length, 1, "la entrevista termina en alTerminarOrigen, y solo ahí se crea la carrera");
  assert.strictEqual((M.match(/this\.alTerminarOrigen\(divId, /g) || []).length, 3);
  assert.ok(/if \(this\.save\.debut === "pendiente"\) this\.save\.debut = "jugado";\s*this\.T\.jugarFecha\(/.test(M), "el debut se marca al aplicar el resultado");
  assert.ok(/if \(this\._pruebaSave\) \{ Object\.assign\(this\.save, this\._pruebaSave\); this\._pruebaSave = null; \}\s*this\.guardar\(\);/.test(M));
  PR.EJERCICIOS.forEach((e) => assert.ok(U.indexOf("pruebaDe_" + e + ": function") > 0, "falta el ejercicio " + e));
  /* la función de verdad: después del debut anota el origen y no crea otra carrera */
  const i = M.indexOf("  alTerminarOrigen(divId, origen) {"), f = M.indexOf("\n  }\n", i);
  const alTerminar = eval("({" + M.slice(i, f + 4) + "})").alTerminarOrigen;
  const esc = { save: { debut: "jugado", origen: null }, guardados: 0, tabla: 0, creadas: 0,
    guardar() { this.guardados++; }, vistaTemporada() { this.tabla++; }, _crearCarrera() { this.creadas++; } };
  alTerminar.call(esc, "primera_b", { frases: [] });
  assert.deepStrictEqual([esc.save.debut, !!esc.save.origen, esc.guardados, esc.tabla, esc.creadas], ["contado", true, 1, 1, 0]);
  const vieja = { save: null, creadas: 0, _crearCarrera() { this.creadas++; } };
  alTerminar.call(vieja, "primera_b", {});
  assert.strictEqual(vieja.creadas, 1, "sin debut, la entrevista crea la carrera como siempre");
});

console.log("✓ TODOS OK — " + n + " pruebas de LA PRUEBA.");
