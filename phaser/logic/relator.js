/* ============================================================================
   PAMPA STAR · phaser/logic/relator.js — EL RELATOR (lógica pura, sin Phaser)
   ANIME v4 Bloque E: el partido se cuenta solo. Toma las frases de
   data/relatos.json (bloque "relator": variantes por situación, tono pampeano
   de cancha, 100% original) y las sirve SIN repetir la última de cada
   situación. Reemplaza {jugador} / {rival} / {pueblo}.
   Hook del futuro modo streamer: escuchar(fn) recibe cada frase emitida
   (la voz sintetizada NO se implementa en esta tanda — solo el enchufe).
   Corre en node (tests) y en el browser.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.PampaRelator = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  function crear(data, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var R = (data && data.relator) || {};
    var ultima = {};    // última frase servida por situación (compatibilidad + anti-repetición)
    var bolsas = {};    // V9 §8: BOLSA BARAJADA por situación
    var oyentes = [];
    /* sexta auditoría del 7/nov: el relator se crea en cada partido y su
       bolsa empezaba de cero. opts.memoria ({ situacion: índices ya dichos })
       vive afuera (la sesión o la temporada del Master): en las situaciones
       que trae, no se repite una frase hasta agotarlas, y al volver a empezar
       no sale la última */
    var memoria = opts.memoria || null;
    /* V9 §8 · LA BOLSA: se recorren TODAS las variantes en orden aleatorio antes
       de repetir ninguna, y al rebarajar la primera nunca es la última servida.
       Antes solo se evitaba la repetición inmediata: con 3 frases se escuchaba
       A,B,A,B y con 2 la secuencia era determinista. */
    function sacarDeLaBolsa(situacion, lista) {
      var usados = memoria && memoria[situacion];
      if (usados) {
        var todos = lista.map(function (_, k) { return k; });
        var libres = todos.filter(function (k) { return usados.indexOf(k) < 0; });
        if (!libres.length) {
          var ult = usados[usados.length - 1];
          usados.length = 0;
          libres = todos.filter(function (k) { return lista.length < 2 || k !== ult; });
        }
        var elegido = libres[Math.floor(rng() * libres.length)];
        usados.push(elegido);
        return elegido;
      }
      var b = bolsas[situacion];
      if (!b || !b.length) {
        b = lista.map(function (_, k) { return k; });
        for (var k = b.length - 1; k > 0; k--) {           // Fisher-Yates
          var s = Math.floor(rng() * (k + 1));
          var t = b[k]; b[k] = b[s]; b[s] = t;
        }
        if (b.length > 1 && b[b.length - 1] === ultima[situacion]) {
          var tmp = b[b.length - 1]; b[b.length - 1] = b[0]; b[0] = tmp;
        }
        bolsas[situacion] = b;
      }
      return b.pop();
    }
    function frase(situacion, ctx) {
      var lista = R[situacion];
      if (!lista || !lista.length) return null;
      var i = sacarDeLaBolsa(situacion, lista);
      ultima[situacion] = i;
      ctx = ctx || {};
      var f = String(lista[i])
        .replace(/\{jugador\}/g, ctx.jugador || "la figura")
        .replace(/\{rival\}/g, ctx.rival || "el rival")
        .replace(/\{pueblo\}/g, ctx.pueblo || "La Pampa");
      for (var k = 0; k < oyentes.length; k++) { try { oyentes[k]({ situacion: situacion, frase: f }); } catch (e) { } }
      return f;
    }
    return { frase: frase, escuchar: function (fn) { if (typeof fn === "function") oyentes.push(fn); } };
  }
  return { crear: crear };
});
