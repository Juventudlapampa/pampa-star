/* ============================================================================
   PAMPA STAR · phaser/logic/capitulos.js — LA HISTORIA DE LA CARRERA (lógica PURA)

   Pedido de Rodri (4/nov): que la carrera tenga historia, de la localidad a
   la prueba en Buenos Aires, el fichaje y la selección. Un capítulo por
   división (data/final.json, historia), la primera vez que la pisás. La escena es
   scenes/capitulo_ui.js; acá se decide cuál toca, qué deja la decisión y con
   qué nombre te anota la tabla.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.PampaCapitulos = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var STATS = ["tiro", "pase", "gambeta", "resistencia"];

  /* el capítulo de la división en la que estás, si todavía no lo viste */
  function pendiente(save, data) {
    if (!save || !data || !data.capitulos) return null;
    var cap = data.capitulos[save.division];
    if (!cap) return null;
    if (save.capitulos && save.capitulos[save.division]) return null;
    return cap;
  }

  function poner(texto, save, data) {
    var grande = (save.fichaje && save.fichaje.grande) || data.grande || "";
    return String(texto)
      .replace(/\{club\}/g, save.club || "tu club")
      .replace(/\{pueblo\}/g, save.pueblo || "tu localidad")
      .replace(/\{grande\}/g, grande)
      .replace(/\{seleccion\}/g, (save.fichaje && save.fichaje.seleccion) || data.seleccion || "");
  }

  /* la decisión: se anota, deja su mejora para siempre y, si el capítulo
     ficha, cambia el equipo con el que jugás desde la temporada que viene */
  function elegir(save, data, idx) {
    var div = save.division;
    var cap = data.capitulos[div];
    var n = cap.opciones.length;
    var k = ((idx | 0) % n + n) % n;
    var op = cap.opciones[k];
    save.capitulos = save.capitulos || {};
    save.capitulos[div] = { eleccion: k, temporadaN: save.temporadaN | 0 };
    save.mejoras = save.mejoras || {};
    Object.keys(op.efecto || {}).forEach(function (s) {
      if (STATS.indexOf(s) < 0) throw new Error("capitulos: stat desconocida " + s);
      save.mejoras[s] = (save.mejoras[s] || 0) + op.efecto[s];
    });
    if (cap.ficha) {
      save.fichaje = save.fichaje || {};
      if (cap.ficha === "grande") save.fichaje.grande = data.grande;
      if (cap.ficha === "seleccion") save.fichaje.seleccion = data.seleccion;
    }
    return op;
  }

  /* con qué nombre te anota la tabla en una división: tu club hasta el
     fichaje, el club grande en el Nacional y la selección en el Mundial */
  function equipoDe(save, division) {
    var f = save.fichaje || {};
    if (division === "mundial" && f.seleccion) return f.seleccion;
    if ((division === "nacional" || division === "mundial") && f.grande) return f.grande;
    return save.club;
  }

  /* la línea de LA VUELTA después del partido: en la pensión desde el
     fichaje, en la localidad hasta ahí; por fecha, sin azar.
     14/nov: el micro y la ruta (localidad_visita) solo si el partido que se
     acaba de jugar fue afuera; la fecha ya avanzó, así que es el de fecha - 1 */
  function lineaDeVuelta(save, data, res) {
    var v = data.vuelta;
    var lejos = !!(save.fichaje && save.fichaje.grande) && (save.division === "nacional" || save.division === "mundial");
    var dif = (res.golesMio | 0) - (res.golesRival | 0);
    var r = dif > 0 ? "gano" : dif < 0 ? "perdio" : "empato";
    var t = save.temporada || {};
    var visita = ((t.fixture || [])[(t.fecha | 0) - 1] || []).some(function (p) { return p.visita === t.miClub; });
    var lista = lejos ? v.pension[r] : v.localidad[r].concat(visita && v.localidad_visita ? v.localidad_visita[r] : []);
    return poner(lista[((save.temporadaN | 0) * 31 + (t.fecha | 0)) % lista.length], save, data);
  }

  /* 7/nov, quinta auditoría: el hecho de la semana prometía ("si hacés un gol
     ya sabemos para quién es") y LA VUELTA no lo nombraba. res.hecho es lo que
     elegiste ({ eventoId, opcionIdx }, master.js lo copia antes de limpiar
     modFecha); si esa opción trae "vuelta" en data/eventos_temporada.json, su
     línea va en lugar de la de siempre: gol si hiciste alguno, si no por
     resultado. Sin la clave que toca, null y queda la línea de siempre */
  function lineaDelHecho(save, data, res, vida) {
    var h = res && res.hecho;
    if (!h || !vida || !vida.eventos) return null;
    var ev = vida.eventos.filter(function (e) { return e.id === h.eventoId; })[0];
    var op = ev && ev.opciones && ev.opciones[h.opcionIdx];
    var v = op && op.vuelta;
    if (!v) return null;
    var dif = (res.golesMio | 0) - (res.golesRival | 0);
    var linea = (res.golesVos | 0) > 0 && v.gol ? v.gol : v[dif > 0 ? "gano" : dif < 0 ? "perdio" : "empato"];
    if (!linea) return null;
    var G = typeof window !== "undefined" && window.PampaGenero ? window.PampaGenero : require("./genero.js");
    return G.resolver(poner(linea, save, data), save);
  }

  /* lo que dice la radio de tu localidad: tus goles del partido, y si no
     hiciste ninguno, si el equipo hizo alguno.
     Sexta auditoría del 7/nov: Nito repetía la frase en la fecha 1 y en la 3.
     save.radio anota lo que ya dijo en la temporada; elige entre las que
     faltan (por fecha, sin azar) y, agotadas, vuelve a empezar sin repetir la
     última. La misma vuelta pintada otra vez dice lo mismo */
  function lineaDeRadio(save, data, res) {
    var r = data.vuelta.radio, g = res.golesVos | 0;
    var caso = g >= 2 ? "goles" : g === 1 ? "gol" : (res.golesMio | 0) > 0 ? "del_equipo" : "sin_gol";
    var lista = r[caso], tn = save.temporadaN | 0, fecha = (save.temporada || {}).fecha | 0;
    if (!save.radio || save.radio.temporadaN !== tn) save.radio = { temporadaN: tn, usados: {}, ultima: null };
    var m = save.radio, u = m.ultima, idx;
    if (u && u.fecha === fecha && u.caso === caso) idx = u.idx;
    else {
      var usados = m.usados[caso] || [];
      var libres = lista.map(function (_, k) { return k; }).filter(function (k) { return usados.indexOf(k) < 0; });
      if (!libres.length) {
        var ult = usados[usados.length - 1];
        usados = [];
        libres = lista.map(function (_, k) { return k; }).filter(function (k) { return lista.length < 2 || k !== ult; });
      }
      idx = libres[(tn * 7 + fecha) % libres.length];
      usados.push(idx);
      m.usados[caso] = usados;
      m.ultima = { fecha: fecha, caso: caso, idx: idx };
    }
    return poner(lista[idx], save, data).replace("{goles}", g);
  }

  /* y cómo quedó la tabla, en una línea: pos es la tabla ordenada */
  function lineaDeTabla(data, pos, miClub) {
    var i = pos.map(function (f) { return f.equipo; }).indexOf(miClub);
    if (i === 0) return data.vuelta.tabla_arriba;
    return data.vuelta.tabla.replace("{posicion}", i + 1).replace("{puntero}", pos[0].equipo);
  }

  return { STATS: STATS, pendiente: pendiente, poner: poner, elegir: elegir, equipoDe: equipoDe, lineaDeVuelta: lineaDeVuelta, lineaDelHecho: lineaDelHecho, lineaDeTabla: lineaDeTabla, lineaDeRadio: lineaDeRadio };
});
