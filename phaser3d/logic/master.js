/* ============================================================================
   PAMPA STAR · phaser/logic/master.js — MODO MASTER (lógica pura, V6 §8)
   La escalera de divisiones con dificultad FIJA (nunca elástica: los de la B
   son flojos, los de la A son duros, cada ascenso SE SIENTE) y los PERFILES
   DE IA por rival (un rival estrella se siente distinto de uno de pueblo).
   La carrera (temporada, ascensos, mejora entre temporadas) vive HOY en el
   motor clásico: este módulo le da al partido Phaser la dificultad y el
   carácter del rival según el nivel de esa carrera. Corre en node (tests).
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.PampaMaster = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* del potrero al Mundial: dificultad FIJA por división */
  var DIVISIONES = [
    { id: "primera_b", n: "PRIMERA B", mult_stats: 0.82, keeper: 40 },
    { id: "primera_a", n: "PRIMERA A", mult_stats: 0.95, keeper: 50 },
    { id: "regional", n: "REGIONAL", mult_stats: 1.05, keeper: 62 },
    { id: "nacional", n: "NACIONAL", mult_stats: 1.16, keeper: 74 },
    { id: "mundial", n: "EL MUNDIAL", mult_stats: 1.3, keeper: 88 }
  ];
  /* ══════════════════════════════════════════════════════════════════════
     EL NIVEL DE CARRERA · la cuenta que estaba rota

     match.js y master.js leian `save.nivel` del clasico. Ese campo NO EXISTE:
     el clasico nunca lo guarda (grep de las props de `career`: club, derrotas,
     empates, goles, look, name, origen, partidos, stats, temporada, victorias,
     vida — no hay nivel). Se calcula al vuelo con 1 + goles/3.

     Como `c.nivel` era undefined, la asignacion no ocurria NUNCA y el nivel
     quedaba clavado en 1 en todas las partidas. Lo que eso mataba:
       · los dos megatiros de progresion (Tiro del Atuel n3, Tornado n5)
       · las TRES megadefensas (todas piden n2 o n3)
       · las dos SECUENCIAS (megacorrida y combinada, ambas n2)
     O sea: el techo de espectaculo del juego, con arte propio hecho, invisible.

     Ahora hay DOS fuentes, una por modo, porque son dos cuentas distintas:
       · CLASICO  → nivelDeCarreraClasica: 1 + goles/3, sin techo (la misma
         cuenta de index.html, escrita una sola vez para que no se separen).
       · MASTER   → nivelDeDivision: el escalon de la liga, 1 a 5. Las megacosas
         piden nivel 1, 2, 3 y 5: ese rango ES la escalera de divisiones, no un
         contador de goles. Asi cada ascenso destraba algo.
     ══════════════════════════════════════════════════════════════════════ */
  var GOLES_POR_NIVEL = 3;   /* == index.html:505 del clasico */
  function nivelDeCarreraClasica(save) {
    return 1 + Math.floor((((save || {}).goles) | 0) / GOLES_POR_NIVEL);
  }
  function nivelDeDivision(divId) {
    var i = 0;
    for (var k = 0; k < DIVISIONES.length; k++) if (DIVISIONES[k].id === divId) i = k;
    return i + 1;
  }
  function divisionPorNivel(nivel) {
    var i = Math.min(DIVISIONES.length - 1, Math.max(0, Math.floor(((nivel || 1) - 1) / 2)));
    return DIVISIONES[i];
  }

  /* perfiles de IA: determinista por club → mismo rival, misma identidad SIEMPRE */
  /* V8 §2: `linea` = cuánto adelanta (o repliega, negativo) la línea entera
     del club en px de equipo — un club de garra presiona arriba, uno de
     pelotazo se mete atrás. Lo consume la IA de los 21 (partido.ia_linea). */
  var PERFILES = [
    { id: "garra", n: "pura garra", cpu_pesos: { quite: 0.55, corte: 0.25, bloqueo: 0.2 }, persecutores: 2, mult: 1.0, linea: 30 },
    { id: "toque", n: "de toque", cpu_pesos: { quite: 0.25, corte: 0.5, bloqueo: 0.25 }, persecutores: 1, mult: 1.0, linea: 0 },
    { id: "pelotazo", n: "de pelotazo", cpu_pesos: { quite: 0.3, corte: 0.25, bloqueo: 0.45 }, persecutores: 1, mult: 0.96, linea: -40 },
    { id: "estrella", n: "con una ESTRELLA", cpu_pesos: { quite: 0.34, corte: 0.33, bloqueo: 0.33 }, persecutores: 2, mult: 1.1, linea: 15 }
  ];
  function hashClub(nombre) {
    var h = 0, s = String(nombre || "rival");
    for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function perfilRival(nombreClub) {
    return PERFILES[hashClub(nombreClub) % PERFILES.length];
  }
  /* equipos jefe del 7/nov: los jefes declarados de la división
     (data/divisiones.json, jefes); el clásico se suma en scenes/master.js */
  function esJefe(divisiones, divId, rival) {
    return divisiones.divisiones[divId].jefes.indexOf(rival) >= 0;
  }

  /* aplica división + perfil al estado del partido (una vez, tras crearPartido) */
  /* equipos jefe del 7/nov: rol "jefe" o "resto" lo manda la carrera
     (balance.partido.equipos_jefe); sin rol, la división y el perfil solos */
  function aplicar(st, division, perfil, rol) {
    var EJ = rol && st.bal && st.bal.partido.equipos_jefe.division[division.id][rol];
    st.rivalKeeperSkill = division.keeper + (EJ ? EJ.keeper : 0);
    var m = division.mult_stats * (perfil.mult || 1) * (EJ ? EJ.mult : 1);
    st.rivales.forEach(function (j) {
      if (!j.stats) return;
      Object.keys(j.stats).forEach(function (k) {
        j.stats[k] = Math.max(20, Math.min(99, Math.round(j.stats[k] * m)));
      });
    });
    if (EJ && EJ.figura_tiro) {
      var fig = null;
      st.rivales.forEach(function (j) { if (j.pos === "ATA" && j.stats && (!fig || j.stats.tiro > fig.stats.tiro)) fig = j; });
      if (fig) fig.stats.tiro = Math.min(99, fig.stats.tiro + EJ.figura_tiro);
    }
    if (EJ) {
      var AT = st.bal.partido.ataque_rival, porDiv = {};
      porDiv[division.id] = Object.assign({}, AT.division[division.id], { defensa_bonus: AT.division[division.id].defensa_bonus + EJ.defensa_bonus });
      st.bal = Object.assign({}, st.bal, { partido: Object.assign({}, st.bal.partido, {
        ataque_rival: Object.assign({}, AT, { division: Object.assign({}, AT.division, porDiv) }) }) });
    }
    /* SIN mutar el balance compartido: se reasigna una copia solo para este partido */
    if (st.bal && perfil.cpu_pesos) {
      st.bal = Object.assign({}, st.bal, {
        partido: Object.assign({}, st.bal.partido, { cpu_pesos: perfil.cpu_pesos, ia_linea: perfil.linea || 0 }),
        ritmo: Object.assign({}, st.bal.ritmo, { persecutores: perfil.persecutores || st.bal.ritmo.persecutores })
      });
    }
    st._master = { division: division.id, perfil: perfil.id, rol: rol || null };
    return st;
  }

  /* ══ EL NOMBRE DE TU CLUB (Sección 11, sept 2026) ══
     Era "Club " + localidad, y en varias localidades eso es cómo la gente
     nombra a un club REAL (el de Santa Rosa, el de Macachín, el de
     Winifreda). El diseño ya le daba a cada localidad un club con APODO
     inventado (roster.clubes_por_pueblo[p].apodo: "El Bagual de Winifreda",
     GDD §9.2): tu club se llama así. Si la localidad no tiene apodo, un
     nombre de barrio que no es de nadie. */
  function nombreDeTuClub(pueblo, roster) {
    var info = roster && roster.clubes_por_pueblo && roster.clubes_por_pueblo[pueblo];
    if (info && info.apodo) return info.apodo;
    return "El Viento de " + (pueblo || "La Pampa");
  }
  /* el nombre viejo, para reconocer una partida guardada antes del cambio */
  function esNombreViejoDeTuClub(club, pueblo) {
    return !!pueblo && club === "Club " + pueblo;
  }

  return { DIVISIONES: DIVISIONES, divisionPorNivel: divisionPorNivel,
    GOLES_POR_NIVEL: GOLES_POR_NIVEL,
    nombreDeTuClub: nombreDeTuClub, esNombreViejoDeTuClub: esNombreViejoDeTuClub,
    nivelDeCarreraClasica: nivelDeCarreraClasica, nivelDeDivision: nivelDeDivision, PERFILES: PERFILES, perfilRival: perfilRival, esJefe: esJefe, aplicar: aplicar, hashClub: hashClub };
});
