/* ============================================================================
   PAMPA STAR · phaser/logic/prueba.js — LA PRUEBA, LA FICHADA Y EL DEBUT
   (lógica pura)

   Pedido de Rodri (6/dic): que la carrera arranque jugando. Antes de firmar
   hay una prueba corta de cinco ejercicios (velocidad, gambeta, tiro en
   movimiento, tiro libre y barrida). Con lo que hiciste:
     · el club de tu localidad te ficha siempre; cuanto mejor te fue, más
       clubes de las localidades cercanas te ofrecen lugar;
     · el Profe te dice de qué te vio (el puesto sigue siendo tu elección);
     · el ejercicio que te salió entero deja una mejora chica para siempre.
   Después va la firma (puesto y número) y el debut; la historia (la
   entrevista de Nito y el capítulo) viene después del primer partido.

   Los números viven en balance.prueba. Sin Phaser: corre en node
   (phaser/test/prueba.test.js).
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.PampaPrueba = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var EJERCICIOS = ["velocidad", "gambeta", "tiro", "tiro_libre", "barrida"];

  /* cuántas estrellas da un valor según los tres umbrales del ejercicio;
     alReves: cuanto menos, mejor (los choques de la gambeta) */
  function estrellasDe(valor, umbrales, alReves) {
    var n = 0;
    umbrales.forEach(function (u) { if (alReves ? valor <= u : valor >= u) n++; });
    return n;
  }

  function limpio(estrellas) {
    var out = {};
    EJERCICIOS.forEach(function (e) {
      var v = estrellas && estrellas[e];
      out[e] = Math.max(0, Math.min(3, v | 0));
    });
    return out;
  }

  function total(estrellas) {
    var e = limpio(estrellas);
    return EJERCICIOS.reduce(function (a, k) { return a + e[k]; }, 0);
  }

  /* de qué te vio el Profe. Con todo en cero (o salteada) no opina */
  function puestoSugerido(estrellas) {
    var e = limpio(estrellas);
    if (!total(e)) return null;
    var p = { ATA: e.tiro + e.tiro_libre, VOL: e.gambeta + e.velocidad, DEF: e.barrida * 2 };
    var mejor = "VOL";
    ["ATA", "DEF"].forEach(function (k) { if (p[k] > p[mejor]) mejor = k; });
    return mejor;
  }

  /* el ejercicio que salió con las tres estrellas deja su mejora */
  function mejoras(estrellas, cfg) {
    var e = limpio(estrellas), out = {};
    EJERCICIOS.forEach(function (k) {
      var m = cfg.mejoras[k];
      if (e[k] === 3 && m) out[m.stat] = (out[m.stat] || 0) + m.suma;
    });
    return out;
  }

  function km(a, b) {
    var R = 6371, rad = Math.PI / 180;
    var dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Math.round(2 * R * Math.asin(Math.sqrt(h)));
  }

  /* cuántos clubes de afuera te ofrecen lugar con ese total */
  function extras(tot, cfg) {
    var n = 0;
    cfg.ofertas.desde.forEach(function (u) { if (tot >= u) n++; });
    return n;
  }

  /* las ofertas: primero el club de tu localidad, después los de las
     localidades más cercanas, de la más cerca a la más lejos */
  function ofertas(estrellas, casa, roster, cfg) {
    var C = roster.clubes_por_pueblo;
    if (!C[casa]) throw new Error("la prueba no conoce la localidad " + casa);
    var out = [{ pueblo: casa, club: C[casa].apodo, casa: true, km: 0 }];
    var otras = Object.keys(C).filter(function (p) { return p !== casa; })
      .map(function (p) { return { pueblo: p, club: C[p].apodo, casa: false, km: km(C[casa].latlon, C[p].latlon) }; })
      .sort(function (a, b) { return a.km - b.km || (a.pueblo < b.pueblo ? -1 : 1); });
    return out.concat(otras.slice(0, extras(total(estrellas), cfg)));
  }

  /* lo que queda en el save de la carrera */
  function paraElSave(estrellas, casa, salteada) {
    var e = limpio(estrellas);
    return { estrellas: e, total: total(e), sugerido: puestoSugerido(e), casa: casa, salteada: !!salteada };
  }

  return {
    EJERCICIOS: EJERCICIOS, estrellasDe: estrellasDe, total: total, puestoSugerido: puestoSugerido,
    mejoras: mejoras, km: km, extras: extras, ofertas: ofertas, paraElSave: paraElSave
  };
});
