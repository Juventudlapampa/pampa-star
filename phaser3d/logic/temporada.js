/* ============================================================================
   PAMPA STAR · phaser/logic/temporada.js — LA TEMPORADA DEL MODO MASTER
   (lógica PURA, V7 §2: la carrera adentro del Phaser)
   Fixture round-robin por el método del círculo (10 equipos: 9 fechas de
   ida en la CARRERA CORTA, 18 de ida y vuelta en la LARGA, el esquema de la
   temporada del clásico), tabla con
   PJ G E P GF GC DG PTS, simulación DETERMINISTA de los partidos ajenos
   (PRNG con semilla: misma temporada, mismos resultados — resumible), y el
   veredicto de fin de temporada (el CAMPEÓN asciende; nadie desciende).
   SIN Phaser, SIN Math.random: corre en node y se testea.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.PampaTemporada = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* PRNG chico y determinista (mulberry32) — la temporada es reproducible */
  function rng(semilla) {
    var a = semilla >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* 25/oct, pedido de Rodri: CARRERA CORTA (solo ida) o LARGA (ida y vuelta) */
  var VUELTAS = { corta: 1, larga: 2 };

  /* método del círculo: n equipos (si viene impar se agrega "LIBRE"),
     n-1 fechas de ida + espejo de vuelta con localía invertida. Con
     vueltas 1, solo la ida; sin el dato, ida y vuelta (las carreras de antes) */
  function fixture(equipos, vueltas) {
    var eqs = equipos.slice();
    if (eqs.length % 2 === 1) eqs.push("LIBRE");
    var n = eqs.length, fechas = [];
    var rueda = eqs.slice(1);
    for (var f = 0; f < n - 1; f++) {
      var partidos = [];
      var arr = [eqs[0]].concat(rueda);
      for (var i = 0; i < n / 2; i++) {
        var a = arr[i], b = arr[n - 1 - i];
        /* alternar localía del fijo para que no sea siempre local */
        if (f % 2 === 1 && i === 0) { var t = a; a = b; b = t; }
        partidos.push({ local: a, visita: b });
      }
      fechas.push(partidos);
      rueda.push(rueda.shift());
    }
    if (vueltas === 1) return fechas;
    var vuelta = fechas.map(function (ps) {
      return ps.map(function (p) { return { local: p.visita, visita: p.local }; });
    });
    return fechas.concat(vuelta);
  }

  function filaNueva(nombre) {
    return { equipo: nombre, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 };
  }

  /* 9/nov, auditoría jugando: el método del círculo te ponía siempre en la
     fecha 1 contra el último de la lista, y en la Primera B ese es un equipo
     jefe: quien jugaba por primera vez arrancaba contra lo más duro de la
     división, y la fecha 2 era el clásico. Las dos primeras fechas se cambian
     por las últimas que no sean contra un rival duro (opts.duros: los jefes
     y el clásico), así los partidos grandes quedan repartidos y hacia el cierre. Se mueven fechas enteras, y en ida y vuelta también su
     espejo, así que el todos contra todos queda igual. Sin opts.duros, el
     fixture de siempre. */
  function rivalDe(partidos, miClub) {
    for (var i = 0; i < partidos.length; i++) {
      if (partidos[i].local === miClub) return partidos[i].visita;
      if (partidos[i].visita === miClub) return partidos[i].local;
    }
    return null;
  }
  function arranqueSuave(fechas, miClub, duros, vueltas) {
    duros = duros || [];
    var ida = vueltas === 1 ? fechas.length : fechas.length / 2;
    var cambiar = function (a, b) { var t = fechas[a]; fechas[a] = fechas[b]; fechas[b] = t; };
    for (var d = 0; d < 2 && d < ida; d++) {
      if (duros.indexOf(rivalDe(fechas[d], miClub)) < 0) continue;
      for (var f = ida - 1; f > d; f--) {
        if (duros.indexOf(rivalDe(fechas[f], miClub)) >= 0) continue;
        cambiar(d, f);
        if (vueltas !== 1) cambiar(d + ida, f + ida);
        break;
      }
    }
    return fechas;
  }

  /* crea la temporada: miClub + 9 rivales de la división */
  function crear(opts) {
    var equipos = [opts.miClub].concat(opts.rivales);
    return {
      division: opts.division,
      miClub: opts.miClub,
      semilla: (opts.semilla || 1) >>> 0,
      fixture: arranqueSuave(fixture(equipos, opts.vueltas), opts.miClub, opts.duros, opts.vueltas),
      tabla: equipos.filter(function (e) { return e !== "LIBRE"; }).map(filaNueva),
      fecha: 0,          // próxima fecha a jugar (0-based)
      resultados: []     // [{fecha, partidos:[{local,visita,gl,gv}]}]
    };
  }

  function fila(t, nombre) {
    for (var i = 0; i < t.tabla.length; i++) if (t.tabla[i].equipo === nombre) return t.tabla[i];
    return null;
  }
  function cargarEnTabla(t, p) {
    if (p.local === "LIBRE" || p.visita === "LIBRE") return;
    var L = fila(t, p.local), V = fila(t, p.visita);
    if (!L || !V) return;
    L.pj++; V.pj++;
    L.gf += p.gl; L.gc += p.gv; V.gf += p.gv; V.gc += p.gl;
    if (p.gl > p.gv) { L.g++; L.pts += 3; V.p++; }
    else if (p.gl < p.gv) { V.g++; V.pts += 3; L.p++; }
    else { L.e++; V.e++; L.pts++; V.pts++; }
  }

  /* goles de un partido ajeno (~3 por partido, como la sim del clásico) */
  function golesAjenos(r) {
    var g = 0, p = r();
    if (p < 0.16) g = 0; else if (p < 0.48) g = 1; else if (p < 0.78) g = 2; else if (p < 0.93) g = 3; else g = 4;
    return g;
  }

  /* mi partido de la fecha actual (null si estoy LIBRE) */
  function miPartido(t) {
    var ps = t.fixture[t.fecha] || [];
    for (var i = 0; i < ps.length; i++) {
      if (ps[i].local === t.miClub || ps[i].visita === t.miClub) {
        if (ps[i].local === "LIBRE" || ps[i].visita === "LIBRE") return null;
        return ps[i];
      }
    }
    return null;
  }

  /* juega la fecha: MI resultado viene del partido real (golesMio/golesRival,
     null si fecha libre); el resto se simula determinista */
  function jugarFecha(t, golesMio, golesRival) {
    if (t.fecha >= t.fixture.length) return null;
    var r = rng(t.semilla * 1000 + t.fecha * 7 + 13);
    var mio = miPartido(t);
    var jugados = [];
    t.fixture[t.fecha].forEach(function (p) {
      if (p.local === "LIBRE" || p.visita === "LIBRE") return;
      var res;
      if (mio && p === mio) {
        var soyLocal = p.local === t.miClub;
        res = { local: p.local, visita: p.visita, gl: soyLocal ? golesMio : golesRival, gv: soyLocal ? golesRival : golesMio };
      } else {
        res = { local: p.local, visita: p.visita, gl: golesAjenos(r), gv: golesAjenos(r) };
      }
      cargarEnTabla(t, res);
      jugados.push(res);
    });
    t.resultados.push({ fecha: t.fecha, partidos: jugados });
    t.fecha++;
    return jugados;
  }

  /* tabla ordenada: PTS → DG → GF → nombre (estable y legible) */
  function posiciones(t) {
    return t.tabla.slice().sort(function (a, b) {
      return (b.pts - a.pts) || ((b.gf - b.gc) - (a.gf - a.gc)) || (b.gf - a.gf) || a.equipo.localeCompare(b.equipo);
    });
  }
  function miPosicion(t) {
    var pos = posiciones(t);
    for (var i = 0; i < pos.length; i++) if (pos[i].equipo === t.miClub) return i + 1;
    return pos.length;
  }
  function terminada(t) { return t.fecha >= t.fixture.length; }
  /* revisión L06: falta una fecha o ninguna (la que viene es la última, o
     ya se jugó todo). La usa el Master para bajar ANTES el tema del
     ascenso y el título (logic/musica.js, siguientes con cierre) */
  function ultimaFecha(t) { return !!(t && t.fixture && t.fecha >= t.fixture.length - 1); }

  /* fin de temporada: el CAMPEÓN asciende (orden de logic/master.js DIVISIONES);
     nadie desciende. En EL MUNDIAL, salir campeón es LA GLORIA. */
  /* ---------- A4 · LA ZONA DE DESCENSO ----------
     Los dos últimos bajan. Elegida sobre "solo el último" porque esa no mordió
     ni una vez en 24 temporadas simuladas: después de ascender, salir
     exactamente 10º de 10 es raro — lo común es 7º-9º. Una regla que el
     jugador nunca ve no es una regla.

     Tiene la forma correcta para este juego: SOLO PUEDE MORDER A QUIEN YA
     ASCENDIÓ. El que arranca y se queda en la división más baja no la sufre
     nunca, porque no hay a dónde bajar. El castigo existe únicamente para el
     que ya subió, que es exactamente quien tiene algo que perder.

     cuantosBajan sale de balance (partido.descenso_plazas) para poder
     cambiarlo sin tocar código. */
  function zonaDescenso(t, cfg) {
    cfg = cfg || {};
    var n = posiciones(t).length;
    var plazas = cfg.descenso_plazas != null ? cfg.descenso_plazas : 2;
    if (plazas <= 0) return [];
    var desde = Math.max(1, n - plazas + 1);
    var out = [];
    for (var k = desde; k <= n; k++) out.push(k);
    return out;                                   // ej. [9, 10]
  }
  /* ¿estoy en zona AHORA? — para avisar la fecha anterior, que el jugador
     tiene que ver venir el golpe y no enterarse cuando ya pasó */
  function enZonaDescenso(t, divisionesIds, cfg) {
    var i = divisionesIds.indexOf(t.division);
    if (i <= 0) return false;                     // en la más baja no hay descenso
    return zonaDescenso(t, cfg).indexOf(miPosicion(t)) >= 0;
  }

  function veredicto(t, divisionesIds, cfg) {
    var pos = miPosicion(t);
    var campeon = pos === 1;
    var i = divisionesIds.indexOf(t.division);
    var ultima = i === divisionesIds.length - 1;
    var primera = i <= 0;
    /* A4: descendés si terminaste en zona Y hay a dónde bajar */
    var enZona = zonaDescenso(t, cfg).indexOf(pos) >= 0;
    var desciende = enZona && !primera && !campeon;
    return {
      posicion: pos,
      campeon: campeon,
      asciende: campeon && !ultima,
      desciende: desciende,
      enZonaDescenso: enZona && !primera,
      zona: zonaDescenso(t, cfg),
      proximaDivision: campeon && !ultima ? divisionesIds[i + 1]
        : desciende ? divisionesIds[i - 1] : t.division,
      gloria: campeon && ultima
    };
  }

  /* ══ LOS NOMBRES CAMBIAN, LA TEMPORADA SIGUE (Sección 11, sept 2026) ══
     Los rivales de las divisiones pasaron de nombres de clubes reales a
     ficticios. Una temporada guardada tiene los nombres viejos escritos en la
     tabla, el fixture y los resultados. crear() arma la tabla como
     [miClub, rival 0, rival 1, …] en el ORDEN de la división y nadie la
     reordena, así que el rival k de la lista actual es tabla[k+1]: se
     traduce por POSICIÓN, sin escribir un solo nombre viejo.
     Si un nombre viejo aparece en la lista actual en OTRA posición, cambió el
     orden y la traducción no es confiable: no se toca nada.
     Devuelve true si cambió algo. */
  function renombrarPorPosicion(t, rivales) {
    if (!t || !Array.isArray(t.tabla) || !Array.isArray(rivales)) return false;
    if (t.tabla.length !== rivales.length + 1 || !t.tabla[0] || t.tabla[0].equipo !== t.miClub) return false;
    var mapa = {}, cambia = false, k;
    for (k = 0; k < rivales.length; k++) {
      var viejo = t.tabla[k + 1].equipo, nuevo = rivales[k];
      if (viejo === nuevo) continue;
      if (rivales.indexOf(viejo) >= 0 || viejo === t.miClub) return false;
      mapa[viejo] = nuevo; cambia = true;
    }
    if (!cambia) return false;
    renombrarEquipos(t, mapa);
    return true;
  }
  /* aplica un mapa viejo→nuevo a tabla, fixture y resultados (y a miClub) */
  function renombrarEquipos(t, mapa) {
    var r = function (n) { return Object.prototype.hasOwnProperty.call(mapa, n) ? mapa[n] : n; };
    t.tabla.forEach(function (f) { f.equipo = r(f.equipo); });
    (t.fixture || []).forEach(function (fe) { fe.forEach(function (p) { p.local = r(p.local); p.visita = r(p.visita); }); });
    (t.resultados || []).forEach(function (re) { (re.partidos || []).forEach(function (p) { p.local = r(p.local); p.visita = r(p.visita); }); });
    if (t.miClub != null) t.miClub = r(t.miClub);
    return t;
  }

  return {
    renombrarPorPosicion: renombrarPorPosicion, renombrarEquipos: renombrarEquipos,
    VUELTAS: VUELTAS, fixture: fixture, crear: crear, jugarFecha: jugarFecha, miPartido: miPartido,
    posiciones: posiciones, miPosicion: miPosicion, terminada: terminada, ultimaFecha: ultimaFecha,
    veredicto: veredicto, rng: rng,
    zonaDescenso: zonaDescenso, enZonaDescenso: enZonaDescenso
  };
});
