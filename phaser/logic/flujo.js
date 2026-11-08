/* ============================================================================
   PAMPA STAR · phaser/logic/flujo.js — QUE EL PARTIDO FLUYA (lógica PURA)
   Pedido de Rodri del 23/oct: "a veces queda muy trabado en el medio, que se
   sienta más movido para pasar, tomar decisiones de dar pases, de tirar centro
   y que pasen cosas mágicas; que fluya más en vez de correr con el cursor".

   Tres cosas, todas con las perillas en balance.flujo (activo false = como
   antes):
   · EL AUTO-AVANCE: con la pelota, el que la lleva va solo hacia el arco por
     el carril más libre. Tocar el mapa fija un carril un rato.
   · LA DECISIÓN: cada cada_ms de juego, cuando un rival se acerca a
     radio_aviso o enseguida de recibir un pase, el partido para y elegís.
   · EL CENTRO / PASE AL AIRE: al compañero mejor ubicado; si le cae en la zona
     de remate hace su firulete según dónde le cae (chilena, volea, cabezazo,
     de taco, de palomita). Si la recibe VOS, juega EL TOQUE.
   Los tiempos van en ms de SIMULACIÓN (el pulso corre dt_ms por cada
   latido_ms reales: con 300 y 440, 1 s de juego son 1,47 s de reloj real).
   SIN Phaser: corre en node.
   ========================================================================== */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory(require("./partido.js"));
  else root.PampaFlujo = factory(root.PampaPartido);
})(typeof self !== "undefined" ? self : this, function (P) {
  "use strict";

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function cfg(st) { var F = st.bal.flujo; return F && F.activo ? F : null; }
  function activo(st) { return !!cfg(st); }

  /* ---------- EL AUTO-AVANCE ---------- */
  function carriles(st, F) {
    var n = F.carriles, m = F.margen_px, out = [];
    for (var k = 0; k < n; k++) out.push(m + (st.H - 2 * m) * k / (n - 1));
    return out;
  }
  /* cuánto tapan ese carril los rivales que están adelante (los de cerca pesan más) */
  function presion(st, y, F) {
    var c = st.mios[st.ctrl], p = 0;
    st.rivales.forEach(function (r) {
      if (r.pos === "ARQ") return;
      var adelante = r.x - c.x;
      if (adelante < -20 || adelante > F.mira_px) return;
      var lat = Math.abs(r.y - y);
      if (lat >= F.ancho_carril_px) return;
      p += (1 - Math.max(0, adelante) / F.mira_px) * (1 - lat / F.ancho_carril_px);
    });
    return p;
  }
  function elegirCarril(st) {
    var F = cfg(st), c = st.mios[st.ctrl];
    if (st._flujoCarrilHasta && st._t < st._flujoCarrilHasta) return st._flujoCarrilY;
    var cerca = st.W - c.x < F.centrar_desde_px;
    var costo = function (y) {
      var yy = cerca ? (y + st.H / 2) / 2 : y;
      return { y: yy, v: presion(st, yy, F) + Math.abs(yy - c.y) * F.peso_cambio };
    };
    var mejor = null;
    carriles(st, F).forEach(function (y) { var o = costo(y); if (!mejor || o.v < mejor.v) mejor = o; });
    /* histéresis: el carril que traía se mantiene si no es claramente peor */
    if (st._flujoCarrilY != null) {
      var actual = costo(st._flujoCarrilY);
      if (actual.v <= mejor.v + F.histeresis) mejor = actual;
    }
    st._flujoCarrilY = mejor.y;
    return mejor.y;
  }
  function fijarCarril(st, y) {
    var F = cfg(st);
    if (!F) return;
    st._flujoCarrilY = clamp(y, F.margen_px, st.H - F.margen_px);
    st._flujoCarrilHasta = st._t + F.carril_tocado_ms;
  }
  /* el input que mueve al portador cuando nadie lo mueve a mano */
  function autoInput(st) {
    var F = cfg(st);
    if (!F || st.posesion !== "mia" || st.modo !== "juego") return null;
    var c = st.mios[st.ctrl];
    var y = elegirCarril(st);
    var dy = clamp((y - c.y) / F.giro_px, -1, 1);
    var dx = st.W - c.x > F.frena_px ? 1 : 0;
    if (!dx && Math.abs(dy) < 0.15) return null;
    return { dx: dx, dy: dy };
  }

  /* ---------- LA DECISIÓN ---------- */
  function rivalQueSeAcerca(st, F) {
    var c = st.mios[st.ctrl], mejor = -1, md = F.radio_aviso;
    st.rivales.forEach(function (r, i) {
      if (r.pos === "ARQ" || r.x < c.x - 10 || r._superadoHasta > st._t) return;
      var d = dist(r.x, r.y, c.x, c.y);
      if (d < md) { md = d; mejor = i; }
    });
    return mejor;
  }
  /* se llama después de cada latido; devuelve { motivo, rivalIdx } o null.
     motivo: "recibe" (le acaba de llegar un pase), "rival" (se le viene uno),
     "tiempo" (pasaron cada_ms sin decidir nada); con la pelota del rival,
     "defensa" (le sale uno de los tuyos, ver chequearDefensa). */
  function chequear(st) {
    var F = cfg(st);
    if (!F) return null;
    if (st._flujoPos !== st.posesion) {
      /* la que recuperás se juega enseguida, como un pase recibido */
      var recupera = st._flujoPos === "rival" && st.posesion === "mia" && F.defensa && F.defensa.activo && F.defensa.recupera_ms;
      st._flujoPos = st.posesion; st._flujoUlt = st._t; st._flujoCtrl = st.ctrl; st._flujoRecibe = recupera ? st._t + F.defensa.recupera_ms : 0; st._flujoCruces = st._crucesDef || 0;
      return null;
    }
    if (st.modo !== "juego") return null;
    if (st.posesion !== "mia") return chequearDefensa(st, F);
    if (st._flujoCtrl !== st.ctrl) {
      st._flujoCtrl = st.ctrl; st._flujoRecibe = st._t + F.recibe_ms; st._flujoCarrilY = null; st._flujoCarrilHasta = 0;
    }
    var out = null;
    if (st._flujoRecibe && st._t >= st._flujoRecibe) out = { motivo: "recibe", rivalIdx: null };
    else if (st._t - st._flujoUlt >= F.min_ms) {
      var r = rivalQueSeAcerca(st, F);
      if (r >= 0) out = { motivo: "rival", rivalIdx: r };
      else if (st._t - st._flujoUlt >= F.cada_ms) out = { motivo: "tiempo", rivalIdx: null };
    }
    if (!out) return null;
    st._flujoUlt = st._t; st._flujoRecibe = 0;
    st._flujoN = (st._flujoN || 0) + 1;
    st.modo = "congelado";
    return out;
  }
  /* revisión final del 23/oct: con la pelota del rival el partido seguía
     trabado (ratos de 7 s de mediana y 10 s de máximo sin que pasara nada,
     el 63% de lo quieto). Si en defensa.cada_ms nadie le salió al cruce, le
     sale el tuyo más cerca de los que están entre el portador y tu arco, a
     menos de alcance_px, y se abre QUITE / CORTE / BLOQUEO con él. tope:
     cruces por cada pelota del rival, contando los de siempre */
  function chequearDefensa(st, F) {
    var D = F.defensa;
    if (!D || !D.activo) return null;
    if ((st._crucesDef || 0) !== st._flujoCruces) { st._flujoCruces = st._crucesDef || 0; st._flujoUlt = st._t; }
    var pr = st.rivales[st.portadorRival], R = st.bal.ritmo, mejor = -1, md = D.alcance_px, AT = P.ataqueRival(st);
    if (st._t - st._flujoUlt < D.cada_ms || (st._crucesDef || 0) >= D.tope) return null;
    /* 5/nov: el rival arma su ataque y los tuyos le salen en tu campo (ataque_rival.zona_cruce) */
    if (AT && pr.x >= st.W * AT.zona_cruce) return null;
    st.mios.forEach(function (j, i) {
      if (j.pos === "ARQ" || j.x > pr.x) return;
      if (st._perdioHasta && st._t < st._perdioHasta && i === st._perdioIdx) return;
      var d = dist(j.x, j.y, pr.x, pr.y);
      if (d < md) { md = d; mejor = i; }
    });
    if (mejor < 0) return null;
    var u = st.mios[mejor];
    u.x = clamp(pr.x - R.radio_encuentro * 0.8, 14, st.W - 14); u.y = pr.y;
    st.ctrl = mejor;
    st._crucesDef = (st._crucesDef || 0) + 1; st._flujoCruces = st._crucesDef;
    st._flujoUlt = st._t;
    st._flujoN = (st._flujoN || 0) + 1;
    st.modo = "congelado";
    return { motivo: "defensa", rivalIdx: st.portadorRival };
  }
  /* 25/oct, Rodri: "tiré el centro, medio que le erré y igual cabeceó". Si en
     EL TOQUE no la tocó, la pelota pasa de largo y la sigue el que esté más
     cerca de donde pica, en la cancha de verdad: un rival que la recupera,
     un compañero tuyo que viene atrás (sigue la jugada con él) o, si no hay
     nadie a radio_px, saque de arco. Perillas en balance.flujo.no_llego */
  function quienLaSigue(st, rng) {
    var NL = cfg(st) && cfg(st).no_llego;
    var c = st.mios[st.ctrl], px = clamp(c.x + ((NL && NL.pasa_px) || 0), 0, st.W), py = c.y;
    var mejor = null, md = (NL && NL.radio_px) || 0;
    var mirar = function (lista, lado) {
      lista.forEach(function (j, i) {
        if (j.pos === "ARQ" || (lado === "mio" && i === st.ctrl)) return;
        var d = dist(j.x, j.y, px, py);
        if (d < md) { md = d; mejor = { lado: lado, idx: i }; }
      });
    };
    mirar(st.rivales, "rival"); mirar(st.mios, "mio");
    if (!mejor) { var sq = P.saqueArquero(st, "afuera"); return { quien: "saque", idx: sq.receptorIdx, saque: sq }; }
    if (mejor.lado === "rival") {
      st.posesion = "rival"; st.portadorRival = mejor.idx;
      var r = st.rivales[mejor.idx];
      st.pelota.x = r.x - 12; st.pelota.y = r.y;
      st._perdioIdx = st.ctrl; st._perdioHasta = st._t + 3000;
      var cand = P.mejorMarcador(st, st._perdioIdx);
      st.ctrl = cand >= 0 ? cand : P.masCercanoAPelota(st);
      st.esperaRival = st.bal.ritmo.arranque_rival_ms;
    } else {
      st.ctrl = mejor.idx;
      var m = st.mios[mejor.idx];
      st.pelota.x = m.x + 12; st.pelota.y = m.y;
    }
    st.modo = "juego"; st.cooldown = st.bal.ritmo.cooldown_encuentro_ms;
    return { quien: mejor.lado, idx: mejor.idx };
  }

  /* SEGUIR (o cualquier decisión que no cambia de dueño): la cuenta arranca de nuevo */
  function seguir(st) {
    var F = cfg(st);
    st._flujoUlt = st._t; st._flujoRecibe = 0;
    /* y el cruce no le cae encima apenas sigue: la seguidilla de menús es lo que no hay que hacer */
    if (F) st.cooldown = Math.max(st.cooldown || 0, F.min_ms);
  }

  /* ---------- EL CENTRO / PASE AL AIRE ---------- */
  function enZona(st, j) {
    var C = cfg(st).centro;
    return st.W - j.x < C.zona_px && Math.abs(j.y - st.H / 2) < C.zona_ancho_px;
  }
  /* sexta auditoría del 7/nov (BRECHA 3): VOS sin la pelota llega al área
     desde más atrás según tu puesto (protagonista.llegada_px); el centro te
     encuentra ahí y lo jugás con EL TOQUE */
  function llegaVos(st, j) {
    var PR = cfg(st).protagonista, C = cfg(st).centro;
    if (!PR || !j.esVos || enZona(st, j)) return false;
    var px = PR.llegada_px[j.pos] || 0;
    return px > 0 && st.W - j.x < C.zona_px + px && Math.abs(j.y - st.H / 2) < C.zona_ancho_px;
  }
  /* el mejor para recibirla en el aire: en la zona de remate, de cabeza, sin marca */
  function receptorAereo(st) {
    var F = cfg(st);
    if (!F || st.posesion !== "mia") return null;
    var C = F.centro, c = st.mios[st.ctrl], pase = c.stats.pase || 50, mejor = null;
    st.mios.forEach(function (j, i) {
      if (i === st.ctrl || j.pos === "ARQ" || j.x < c.x - 60) return;
      var d = dist(j.x, j.y, c.x, c.y);
      if (d > C.radio_px || d < C.d_min_px) return;
      var marca = 0;
      st.rivales.forEach(function (r) {
        if (r.pos === "ARQ") return;
        var dr = dist(r.x, r.y, j.x, j.y);
        if (dr < C.marca_px) marca = Math.max(marca, (C.marca_px - dr) * C.por_marca);
      });
      var aereo = j.stats.aereo || 50, zona = enZona(st, j) || llegaVos(st, j);
      var pct = clamp(Math.round(C.base + (pase - 50) * C.por_pase + (aereo - 50) * C.por_aereo - marca
        - Math.max(0, d - C.d_ok_px) * C.penal_lejos), C.min, C.max);
      var puntaje = pct + (zona ? C.bonus_zona : 0) + (j.esVos ? C.bonus_vos : 0) + (j.x - c.x) * 0.02;
      if (!mejor || puntaje > mejor.puntaje) mejor = { idx: i, nombre: j.nombre, pct: pct, zona: zona, d: Math.round(d), puntaje: puntaje };
    });
    return mejor;
  }
  /* dónde le cae: la altura sale del largo del envío; el lado, de dónde viene */
  function caidaDe(st, desde, rec, rng) {
    var C = cfg(st).centro;
    var d = dist(desde.x, desde.y, rec.x, rec.y);
    var h = clamp(C.h_base + d / C.h_por_px + (rng() - 0.5) * C.h_azar, 0.3, 2.8);
    var adelante = rec.x - desde.x, lateral = Math.abs(rec.y - desde.y);
    var lado = adelante < -30 ? "fondo" : (lateral > Math.abs(adelante) ? "costado" : "atras");
    return { h: Math.round(h * 100) / 100, lado: lado };
  }
  /* el firulete de cada uno según dónde le cae y lo que sabe hacer */
  function firuleteDe(st, caida, j, rng) {
    var FI = cfg(st).firuletes, s = j.stats || {}, h = caida.h;
    if (h >= FI.chilena.h_desde) {
      var puede = (s.aereo || 45) >= FI.chilena.aereo_min;
      return puede && (caida.lado === "fondo" || rng() < 0.5) ? "chilena" : "cabezazo";
    }
    if (h >= FI.palomita.h_desde) return caida.lado === "atras" ? "volea" : "palomita";
    if (caida.lado !== "fondo" && (s.gambeta || 45) >= FI.taco.gambeta_min && rng() < 0.6) return "taco";
    return "volea";
  }
  /* EL TOQUE ya tiene de dónde viene la pelota: el origen que le corresponde */
  function origenToque(caida) { return caida.lado === "fondo" ? "fondo" : (caida.lado === "costado" ? "cerca" : "atras"); }

  function resolverCentro(st, receptorIdx, pct, rng) {
    rng = rng || Math.random;
    var F = cfg(st), o = st.mios[st.ctrl], r = st.mios[receptorIdx];
    var desde = { x: o.x, y: o.y };
    if (llegaVos(st, r)) r.x = st.W - F.centro.zona_px * F.protagonista.llega_hondo;
    var caida = caidaDe(st, desde, r, rng);
    var zona = enZona(st, r);
    o.aguante = clamp(o.aguante - F.centro.costo, 0, P.techoAguante(o, st.bal));
    P.saltoReloj(st, rng, F.reloj.centro);
    var win = rng() * 100 < pct;
    if (!win) { P.perderPelota(st, rng); return { win: false, pct: pct, zona: zona, caida: caida }; }
    st.ctrl = receptorIdx;
    st.pelota.x = r.x + 12; st.pelota.y = r.y;
    st.cooldown = st.bal.ritmo.cooldown_encuentro_ms; st.modo = "juego";
    st._altaHasta = st._t + (st.bal.partido.alto_ventana_ms || 6000);
    var out = { win: true, pct: pct, zona: zona, caida: caida, desde: desde };
    /* tercera auditoría del 4/nov (BRECHAS 2): si el centro es tuyo y el
       compañero va de cabeza, el cabezazo se juega con EL TOQUE. Chilena,
       palomita, volea y taco siguen siendo su firulete (pedido del 23/oct) */
    if (zona) {
      if (r.esVos) out.toque = origenToque(caida);
      else out.firulete = firuleteDe(st, caida, r, rng);
      if (o.esVos && out.firulete === "cabezazo") { out.toque = origenToque(caida); delete out.firulete; }
      /* sexta auditoría del 7/nov (BRECHA 3): tu centro no siempre lo
         remata otro. Si picaste detrás del envío, el compañero te la baja de
         cabeza y la definís vos con EL TOQUE (protagonista.devolucion) */
      var D = F.protagonista && F.protagonista.devolucion;
      if (D && o.esVos && out.firulete && dist(o.x, o.y, r.x, r.y) <= D.radio_px && rng() < (D.prob[o.pos] || 0)) {
        o.x = Math.max(o.x, st.W - D.llega_px); o.y = st.H / 2 + (o.y - st.H / 2) * D.cierra;
        st.ctrl = st.mios.indexOf(o);
        st.pelota.x = o.x + 12; st.pelota.y = o.y;
        out.devolucion = receptorIdx; out.toque = "atras"; delete out.firulete;
      }
    }
    return out;
  }
  /* el remate del firulete: mismo contrato que prepararRemateAereo */
  function prepararFirulete(st, id, rng) {
    var FI = cfg(st).firuletes[id], j = st.mios[st.ctrl], s = j.stats || {};
    var poder = 0;
    Object.keys(FI.stat).forEach(function (k) { poder += (s[k] || 45) * FI.stat[k]; });
    poder = poder * FI.mult + (j.aguante / st.bal.aguante.max - 0.5) * 8;
    var vendido = st._vendidoHasta && st._t < st._vendidoHasta;
    if (vendido) { poder += st.bal.partido.bonus_arquero_vendido; st._vendidoHasta = 0; }
    j.aguante = clamp(j.aguante - FI.costo, 0, P.techoAguante(j, st.bal));
    st._altaHasta = 0;
    P.saltoReloj(st, rng);
    return { shotPower: poder, keeperSkill: st.rivalKeeperSkill, tipo: id, arqueroVendido: !!vendido,
      distancia: dist(j.x, j.y, st.W, st.H / 2) };
  }

  return {
    activo: activo, autoInput: autoInput, elegirCarril: elegirCarril, fijarCarril: fijarCarril,
    chequear: chequear, seguir: seguir, quienLaSigue: quienLaSigue,
    enZona: enZona, receptorAereo: receptorAereo, caidaDe: caidaDe, firuleteDe: firuleteDe,
    origenToque: origenToque, resolverCentro: resolverCentro, prepararFirulete: prepararFirulete
  };
});
