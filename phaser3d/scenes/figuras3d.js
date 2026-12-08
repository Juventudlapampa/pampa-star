/* ============================================================================
   PAMPA STAR · phaser/scenes/figuras3d.js — LAS FIGURAS DE ACCIÓN EN 3D

   Dic 2026, pedido de Rodri: "está mezclado el 2D con el 3D". Cada dibujo de
   acción (el remate, la barrida, el vuelo de quien ataja, el festejo) lo
   reemplaza el modelado de scenes/modelos3d.js con la pose animada que le
   corresponde. Las escenas no cambian: siguen creando y moviendo su imagen;
   acá se la busca cuadro por cuadro, se la deja sin dibujar y en su lugar,
   con su tamaño, va el modelo.

     PampaFiguras3D.POSES            → las poses, por nombre
     PampaFiguras3D.anotar(k, meta)  → "esta textura es tal pose de tal jugador"
     PampaFiguras3D.Capa             → la capa de una escena (la usa la prueba)

   Se apaga con localStorage pampa_figuras3d = "0" o con CANCHA: PLANA.
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE, PM = window.PampaModelos, C3 = window.PampaCancha3D;
  if (!T || !PM || !C3) return;
  var SW = 960, SH = 540, RW = 480, RH = 270;
  var PI = Math.PI;

  /* ══════════════════════════════════════════════════════════════════════
     LAS POSES. El modelo mira a +Z. Giros de three (XYZ) por hueso:
     pierna x<0 adelante · rodilla x>0 dobla · hombro z abre el brazo (D +, I −)
     · hombro x<0 brazo adelante · codo x<0 dobla · torso/cadera x>0 se inclina
     adelante. "sube" levanta la cadera en metros.
     ══════════════════════════════════════════════════════════════════════ */
  var HUESOS = ["cadera", "torso", "cabeza", "hombroI", "hombroD", "codoI", "codoD", "piernaI", "piernaD", "rodillaI", "rodillaD"];
  function base() {
    var p = { sube: 0 };
    HUESOS.forEach(function (h) { p[h] = [0, 0, 0]; });
    p.hombroI[2] = -0.12; p.hombroD[2] = 0.12; p.codoI[0] = p.codoD[0] = -0.15;
    return p;
  }
  /* arma una pose quieta a partir de lo que cambia respecto de la base */
  function de(cambios) {
    var p = base();
    for (var k in cambios) p[k] = k === "sube" ? cambios[k] : cambios[k].slice();
    return p;
  }
  function mezcla(a, b, k) {
    var p = { sube: a.sube + (b.sube - a.sube) * k };
    HUESOS.forEach(function (h) { p[h] = [a[h][0] + (b[h][0] - a[h][0]) * k, a[h][1] + (b[h][1] - a[h][1]) * k, a[h][2] + (b[h][2] - a[h][2]) * k]; });
    return p;
  }
  /* la misma pose para el otro lado */
  function espejar(a) {
    var p = { sube: a.sube }, par = { hombroI: "hombroD", hombroD: "hombroI", codoI: "codoD", codoD: "codoI", piernaI: "piernaD", piernaD: "piernaI", rodillaI: "rodillaD", rodillaD: "rodillaI" };
    HUESOS.forEach(function (h) { var o = a[par[h] || h]; p[h] = [o[0], -o[1], -o[2]]; });
    return p;
  }
  function suave(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }

  function correr(t, amp, paso) {
    var p = base(), a = 2 * PI * t / (paso || 0.6), s = Math.sin(a), c = Math.cos(a);
    amp = amp || 0.95;
    p.piernaI[0] = s * amp; p.piernaD[0] = -s * amp;
    p.rodillaI[0] = Math.max(0, -c) * amp * 1.3; p.rodillaD[0] = Math.max(0, c) * amp * 1.3;
    p.hombroI[0] = -s * amp * 0.9; p.hombroD[0] = s * amp * 0.9;
    p.codoI[0] = p.codoD[0] = -1.3;
    p.sube = Math.abs(c) * 0.07;
    p.torso[0] = 0.22; p.torso[1] = s * 0.12; p.cabeza[0] = -0.15;
    return p;
  }
  /* el remate: toma carrera, le pega y queda con la pierna arriba */
  function patear(t, fuerza) {
    var p = base(), f = Math.min(0.74, t / 0.8), golpe;
    if (f < 0.45) golpe = -0.9 * (f / 0.45);
    else if (f < 0.6) golpe = -0.9 + 2.3 * ((f - 0.45) / 0.15);
    else golpe = 1.4 * (1 - (f - 0.6) / 0.9);
    golpe *= fuerza || 1;
    p.piernaD[0] = -golpe; p.rodillaD[0] = f < 0.5 ? 1.3 * (f / 0.5) : 0.1;
    p.piernaI[0] = 0.15; p.rodillaI[0] = 0.15;
    p.torso[0] = -golpe * 0.14; p.torso[1] = -golpe * 0.3;
    p.hombroI[0] = -golpe * 0.8; p.hombroD[0] = golpe * 0.6;
    p.hombroI[2] = -0.5 - 0.5 * Math.sin(PI * f); p.hombroD[2] = 0.45;
    p.cabeza[0] = 0.18;
    return p;
  }
  function festejar(t) {
    var p = base(), a = 2 * PI * t, s = Math.abs(Math.sin(a));
    p.sube = s * 0.3;
    p.hombroI[2] = -2.6 + Math.sin(a * 2) * 0.2; p.hombroD[2] = 2.6 - Math.sin(a * 2) * 0.2;
    p.rodillaI[0] = p.rodillaD[0] = s * 0.5; p.piernaI[0] = p.piernaD[0] = -s * 0.25;
    p.cabeza[0] = -0.25;
    return p;
  }
  var GUARDIA = de({ sube: -0.1, torso: [0.32, 0, 0], cabeza: [-0.25, 0, 0], piernaI: [-0.55, 0, -0.3], piernaD: [-0.55, 0, 0.3], rodillaI: [0.85, 0, 0], rodillaD: [0.85, 0, 0], hombroI: [-0.45, 0, -0.75], hombroD: [-0.45, 0, 0.75], codoI: [-0.7, 0, 0], codoD: [-0.7, 0, 0] });
  var AGACHE = de({ sube: -0.2, torso: [0.3, 0, 0], piernaI: [-0.6, 0, -0.15], piernaD: [-0.6, 0, 0.15], rodillaI: [1.1, 0, 0], rodillaD: [1.1, 0, 0], hombroI: [0.4, 0, -0.3], hombroD: [0.4, 0, 0.3] });

  /* las quietas: a dónde llega el cuerpo. "desde" es de dónde sale (el
     envión); sin él, sale del agache */
  var QUIETAS = {
    vuelo: de({ sube: 0.25, cadera: [0, 0, 1.3], torso: [0, 0, 0.12], cabeza: [-0.2, 0, -0.25], hombroI: [-0.2, 0, -2.75], hombroD: [-0.2, 0, 2.95], codoI: [-0.1, 0, 0], codoD: [-0.1, 0, 0], piernaI: [0.1, 0, -0.35], piernaD: [-0.35, 0, 0.1], rodillaI: [0.3, 0, 0], rodillaD: [0.9, 0, 0] }),
    estirada: de({ sube: -0.1, cadera: [0, 0, 1.42], torso: [0, 0, 0.1], cabeza: [-0.1, 0, -0.3], hombroI: [-0.1, 0, -2.3], hombroD: [-0.3, 0, 3.0], piernaI: [0.15, 0, -0.5], piernaD: [-0.2, 0, 0], rodillaI: [0.7, 0, 0], rodillaD: [0.25, 0, 0] }),
    ataja: de({ sube: 0.32, cadera: [0, 0, 0.5], torso: [-0.1, 0, 0.15], cabeza: [-0.3, 0, -0.2], hombroI: [-0.5, 0, -2.5], hombroD: [-0.5, 0, 2.5], codoI: [-0.5, 0, 0], codoD: [-0.5, 0, 0], piernaI: [0.2, 0, -0.45], piernaD: [-0.5, 0, 0.1], rodillaI: [0.5, 0, 0], rodillaD: [1.2, 0, 0] }),
    despeje: de({ sube: 0.42, cadera: [0, 0, -0.25], cabeza: [-0.35, 0, 0], hombroI: [-0.3, 0, -0.7], hombroD: [-0.4, 0, 2.95], codoI: [-1.2, 0, 0], piernaI: [-0.5, 0, 0], piernaD: [0.25, 0, 0.15], rodillaI: [1.3, 0, 0], rodillaD: [0.4, 0, 0] }),
    caido: de({ sube: -0.68, cadera: [0, 0, 1.48], torso: [0.25, 0, 0], cabeza: [0.3, 0, -0.2], hombroI: [-0.9, 0, -0.4], hombroD: [-0.6, 0, 2.2], codoI: [-0.9, 0, 0], piernaI: [-0.4, 0, -0.2], piernaD: [-0.1, 0, 0], rodillaI: [0.9, 0, 0], rodillaD: [0.35, 0, 0] }),
    barrida: de({ sube: -0.64, cadera: [-1.12, 0, 0.12], torso: [0.7, 0.2, 0], cabeza: [0.8, -0.3, 0], hombroI: [1.1, 0, -0.5], hombroD: [-0.5, 0, 1.5], codoD: [-0.6, 0, 0], piernaD: [-0.5, 0, 0.1], rodillaD: [0.05, 0, 0], piernaI: [-1.0, 0, -0.25], rodillaI: [1.7, 0, 0] }),
    bloqueo_piso: de({ sube: -0.62, cadera: [-1.05, 0, -0.1], torso: [0.6, -0.2, 0], cabeza: [0.3, 0, 0], hombroI: [-0.3, 0, -1.7], hombroD: [1.0, 0, 0.5], piernaD: [-0.55, 0, 0.3], rodillaD: [0.05, 0, 0], piernaI: [-0.45, 0, -0.3], rodillaI: [0.15, 0, 0] }),
    bloqueo: de({ sube: -0.1, torso: [0.12, 0, 0], piernaI: [-0.2, 0, -0.55], piernaD: [-0.2, 0, 0.55], rodillaI: [0.4, 0, 0], rodillaD: [0.4, 0, 0], hombroI: [0, 0, -1.25], hombroD: [0, 0, 1.25], codoI: [-0.3, 0, 0], codoD: [-0.3, 0, 0] }),
    bloqueo_salto: de({ sube: 0.5, torso: [-0.12, 0, 0], cabeza: [0.1, 0, 0], piernaI: [0.15, 0, -0.5], piernaD: [-0.5, 0, 0.35], rodillaI: [0.7, 0, 0], rodillaD: [0.5, 0, 0], hombroI: [0.5, 0, -0.9], hombroD: [0.5, 0, 0.9], codoI: [-0.8, 0, 0], codoD: [-0.8, 0, 0] }),
    bloqueo_espaldas: de({ sube: 0.05, torso: [0.35, 0.25, 0], cabeza: [0.3, 0.5, 0], hombroI: [-0.7, 0, -0.2], hombroD: [-0.7, 0, 0.2], codoI: [-1.9, 0, 0], codoD: [-1.9, 0, 0], piernaI: [0, 0, -0.15], piernaD: [-0.9, 0, 0.1], rodillaD: [1.4, 0, 0] }),
    quite: de({ sube: -0.28, torso: [0.4, 0.2, 0], cabeza: [-0.2, 0, 0], piernaD: [-1.15, 0, 0.1], rodillaD: [0.15, 0, 0], piernaI: [0.75, 0, 0], rodillaI: [0.7, 0, 0], hombroI: [-0.6, 0, -0.9], hombroD: [0.7, 0, 0.7], codoI: [-0.6, 0, 0], codoD: [-0.8, 0, 0] }),
    cabezazo: de({ sube: 0.48, torso: [0.55, 0, 0], cabeza: [0.35, 0, 0], piernaI: [0.35, 0, 0], piernaD: [0.2, 0, 0], rodillaI: [1.2, 0, 0], rodillaD: [0.9, 0, 0], hombroI: [0.9, 0, -0.6], hombroD: [0.9, 0, 0.6], codoI: [-0.9, 0, 0], codoD: [-0.9, 0, 0] }),
    volea: de({ sube: 0.38, cadera: [0, 0, 0.75], torso: [0, 0, -0.35], cabeza: [0, 0, -0.3], piernaD: [-0.3, 0, 1.25], rodillaD: [0.1, 0, 0], piernaI: [-0.2, 0, -0.5], rodillaI: [1.2, 0, 0], hombroI: [0, 0, -1.6], hombroD: [0, 0, 1.0] }),
    chilena: de({ sube: 0.55, cadera: [-1.85, 0, 0], torso: [0.3, 0, 0], cabeza: [0.4, 0, 0], piernaD: [-1.5, 0, 0], rodillaD: [0.15, 0, 0], piernaI: [-0.4, 0, 0], rodillaI: [1.4, 0, 0], hombroI: [0.3, 0, -1.3], hombroD: [0.3, 0, 1.3] }),
    pase: de({ sube: -0.04, torso: [0.1, -0.25, 0], piernaD: [-0.7, -0.5, 0.1], rodillaD: [0.25, 0, 0], piernaI: [0.1, 0, 0], rodillaI: [0.25, 0, 0], hombroI: [-0.4, 0, -0.8], hombroD: [0.5, 0, 0.5], codoI: [-0.5, 0, 0], codoD: [-0.7, 0, 0] }),
    recibe: de({ sube: 0.02, torso: [-0.1, 0, 0], cabeza: [0.3, 0, 0], piernaD: [-1.0, 0, 0.25], rodillaD: [1.3, 0, 0], hombroI: [0, 0, -1.0], hombroD: [0, 0, 1.0], codoI: [-0.5, 0, 0], codoD: [-0.5, 0, 0] }),
    cansado: de({ sube: -0.12, torso: [0.85, 0, 0], cabeza: [0.3, 0, 0], piernaI: [-0.45, 0, -0.15], piernaD: [-0.45, 0, 0.15], rodillaI: [0.7, 0, 0], rodillaD: [0.7, 0, 0], hombroI: [-1.2, 0, -0.1], hombroD: [-1.2, 0, 0.1], codoI: [-0.2, 0, 0], codoD: [-0.2, 0, 0] }),
    parado: de({ hombroI: [0, 0, -0.18], hombroD: [0, 0, 0.18] }),
    superado: de({ sube: -0.15, cadera: [-0.45, 0.5, 0.2], torso: [-0.2, 0.4, 0], cabeza: [0.2, 0.6, 0], piernaI: [-0.9, 0, -0.3], rodillaI: [0.9, 0, 0], piernaD: [0.3, 0, 0.3], rodillaD: [0.6, 0, 0], hombroI: [-0.5, 0, -2.0], hombroD: [0.4, 0, 1.6], codoI: [-0.5, 0, 0], codoD: [-0.6, 0, 0] }),
    tropieza: de({ sube: -0.2, torso: [0.95, 0.2, 0], cabeza: [-0.4, 0, 0], piernaI: [0.9, 0, 0], rodillaI: [1.3, 0, 0], piernaD: [-0.7, 0, 0], rodillaD: [0.8, 0, 0], hombroI: [-1.6, 0, -0.7], hombroD: [-1.2, 0, 0.9], codoI: [-0.4, 0, 0], codoD: [-0.5, 0, 0] }),
    amaga: de({ sube: -0.12, cadera: [0, 0.35, -0.28], torso: [0.3, -0.5, 0.15], cabeza: [-0.1, 0.3, 0], piernaI: [-0.75, 0, -0.35], rodillaI: [0.9, 0, 0], piernaD: [0.55, 0, 0.1], rodillaD: [0.75, 0, 0], hombroI: [0.6, 0, -1.1], hombroD: [-0.7, 0, 1.0], codoI: [-1.0, 0, 0], codoD: [-1.0, 0, 0] }),
    brazos_arriba: de({ sube: 0.06, cabeza: [-0.3, 0, 0], hombroI: [0, 0, -2.7], hombroD: [0, 0, 2.7], piernaI: [0, 0, -0.12], piernaD: [0, 0, 0.12] })
  };
  /* los dibujos de quien ataja vuelan con la cabeza a la derecha */
  ["vuelo", "estirada", "caido", "ataja", "despeje"].forEach(function (k) { QUIETAS[k] = espejar(QUIETAS[k]); });
  /* una quieta: entra de golpe desde su envión y después apenas respira */
  function llegar(nombre, dur, desde) {
    var fin = QUIETAS[nombre], sale = desde || AGACHE;
    return function (t) {
      var p = mezcla(sale, fin, suave(t / (dur || 0.2)));
      p.sube += Math.sin(t * 2.6) * 0.008;
      return p;
    };
  }

  /* cada pose: fn(t) → giros · giro (hacia dónde mira el modelo con la imagen
     sin espejar; PI/2 es de perfil a la derecha, 0 de frente) · gesto ·
     ref (el instante con el que se mide el encuadre) · arquero */
  var POSES = {
    correr: { fn: function (t) { return correr(t); }, giro: 1.1, gesto: "esfuerzo", ref: 0.15 },
    encara: { fn: function (t) { return correr(t, 0.7, 0.7); }, giro: 0.85, gesto: "neutro", ref: 0.17 },
    patear: { fn: function (t) { return patear(t, 1); }, giro: 1.0, gesto: "esfuerzo", ref: 0.8 },
    pase: { fn: llegar("pase", 0.22, base()), giro: 0.9, gesto: "neutro" },
    recibe: { fn: llegar("recibe", 0.25, base()), giro: 0.6, gesto: "neutro" },
    volea: { fn: llegar("volea", 0.25), giro: 0.5, gesto: "esfuerzo" },
    chilena: { fn: llegar("chilena", 0.3), giro: 1.2, gesto: "esfuerzo" },
    cabezazo: { fn: llegar("cabezazo", 0.25), giro: 1.1, gesto: "esfuerzo" },
    amaga: { fn: llegar("amaga", 0.2, correr(0.15)), giro: 0.9, gesto: "feliz" },
    tropieza: { fn: llegar("tropieza", 0.3, correr(0.15)), giro: 1.1, gesto: "triste" },
    superado: { fn: llegar("superado", 0.3, QUIETAS.bloqueo), giro: -0.7, gesto: "triste" },
    barrida: { fn: llegar("barrida", 0.22, correr(0.15)), giro: 1.15, gesto: "esfuerzo" },
    quite: { fn: llegar("quite", 0.2, correr(0.15)), giro: 1.1, gesto: "esfuerzo" },
    bloqueo: { fn: llegar("bloqueo", 0.18), giro: -0.5, gesto: "esfuerzo" },
    bloqueo_salto: { fn: llegar("bloqueo_salto", 0.22), giro: -0.6, gesto: "esfuerzo" },
    bloqueo_piso: { fn: llegar("bloqueo_piso", 0.22, correr(0.15)), giro: -1.0, gesto: "esfuerzo" },
    bloqueo_espaldas: { fn: llegar("bloqueo_espaldas", 0.2, base()), giro: PI - 0.35, gesto: "esfuerzo" },
    festejo: { fn: festejar, giro: 0.25, gesto: "grito", ref: 0.25 },
    festejo_espalda: { fn: llegar("brazos_arriba", 0.3, base()), giro: PI - 0.25, gesto: "grito" },
    cansado: { fn: llegar("cansado", 0.5, base()), giro: 0.8, gesto: "triste" },
    parado: { fn: llegar("parado", 0.2, base()), giro: 0.5, gesto: "neutro" },
    de_espaldas: { fn: llegar("parado", 0.2, base()), giro: PI - 0.3, gesto: "neutro" },
    guardia: { fn: function (t) { var p = mezcla(GUARDIA, GUARDIA, 0); p.sube += Math.sin(t * 4) * 0.012; p.cabeza[1] = Math.sin(t * 1.5) * 0.25; return p; }, giro: 0.15, gesto: "esfuerzo", arquero: true },
    vuelo: { fn: llegar("vuelo", 0.22, GUARDIA), giro: 0.1, gesto: "esfuerzo", arquero: true },
    estirada: { fn: llegar("estirada", 0.25, GUARDIA), giro: 0.1, gesto: "esfuerzo", arquero: true },
    /* Rodri: "el arquero está siempre triste cuando ataja". Vuela con los
       dientes apretados y, con la pelota en las manos, sonríe */
    ataja: { fn: llegar("ataja", 0.22, GUARDIA), giro: 0.15, gesto: "esfuerzo", gestoFinal: "feliz", arquero: true },
    despeje: { fn: llegar("despeje", 0.2, GUARDIA), giro: 0.2, gesto: "esfuerzo", gestoFinal: "feliz", arquero: true },
    caido: { fn: llegar("caido", 0.35, QUIETAS.estirada), giro: 0.1, gesto: "triste", arquero: true }
  };
  Object.keys(POSES).forEach(function (k) { POSES[k].nombre = k; });

  /* del nombre del dibujo a la pose (y de quién es, si el nombre lo dice) */
  var DE_DIBUJO = {
    remate: "patear", tiro: "patear", volea: "volea", chilena: "chilena", cabezazo: "cabezazo", cabezazo_v2: "cabezazo",
    barrida: "barrida", quite: "quite", r_quite: "quite", bloqueo: "bloqueo", bloqueo_salto: "bloqueo_salto", bloqueo_piso: "bloqueo_piso", bloqueo_espaldas: "bloqueo_espaldas",
    arquero_vuela: "vuelo", arquero_vuela_celeste: "vuelo", r_arquero_vuela: "vuelo", r_arquero_estirada: "estirada", arquero_estirada_celeste: "estirada",
    arquero_guardia: "guardia", arquero_guardia_celeste: "guardia", arquero_ataja: "ataja", arquero_ataja_celeste: "ataja", arquero_despeje_celeste: "despeje",
    r_arquero_caido: "caido", arquero_caido_celeste: "caido",
    festejo: "festejo", celebracion: "festejo", festejo_espalda: "festejo_espalda",
    gambeta_gana: "amaga", gambeta_encara: "encara", gambeta_pierde: "tropieza", r_superado: "superado",
    pared: "pase", pase: "pase", recibiendo: "recibe", cansado: "cansado", de_espaldas: "de_espaldas", de_espaldas_sin_pelota: "de_espaldas",
    corriendo: "correr", r_corriendo: "correr"
  };
  var ES_RIVAL = { barrida: 1, quite: 1, bloqueo: 1, bloqueo_salto: 1, bloqueo_piso: 1, bloqueo_espaldas: 1, arquero_vuela: 1, arquero_guardia: 1, arquero_ataja: 1 };
  var IDS = Object.keys(DE_DIBUJO).sort(function (a, b) { return b.length - a.length; });

  /* ── qué pose y de quién es cada textura ── */
  var META = {};
  function anotar(k, meta) { if (typeof k === "string" && k) META[k] = meta; return k; }
  function metaDe(k) {
    if (META[k] !== undefined) return META[k];
    var m = null, i, id;
    if (k.indexOf("pose_") === 0) {
      var resto = k.slice(5);
      if (/^corriendo/.test(resto)) m = { id: "corriendo" };
      else for (i = 0; i < IDS.length; i++) { id = IDS[i]; if (resto.indexOf(id) === 0) { m = { id: id }; break; } }
    } else if (k.indexOf("ident_") === 0) m = { id: /_remate/.test(k) ? "remate" : "corriendo" };
    return (META[k] = m);
  }

  /* el partido arma sus texturas con estas funciones: cada una avisa de
     quién es lo que devuelve */
  var P = window.PampaMatch && window.PampaMatch.prototype;
  function envolver(nombre, fn) {
    if (!P || typeof P[nombre] !== "function") return;
    var vieja = P[nombre];
    P[nombre] = function () { var r = vieja.apply(this, arguments); try { fn.call(this, r, arguments); } catch (e) { /* sin nota: se deduce del nombre */ } return r; };
  }
  envolver("poseKey", function (r, a) { if (r && META[r] === undefined) anotar(r, { id: String(a[0]).replace(/__.*/, "") }); });
  envolver("poseRivalNaranja", function (r, a) { if (r) anotar(r, { id: a[0], rival: true }); });
  envolver("poseHeroeTenida", function (r, a) { if (r) anotar(r, { id: a[1] || "corriendo", j: a[0], rival: false }); });
  envolver("poseDelEquipo", function (r, a) { if (r) anotar(r, { id: a[0], j: a[1] || null, rival: false }); });
  envolver("poseDePlano", function (r, a) { if (r) anotar(r, { id: (META[r] && META[r].id) || a[0], j: a[1] || null, rival: !!a[2] }); });
  envolver("identidadDe", function (r, a) { if (r) anotar(r, { id: "corriendo", j: a[0], rival: !!a[1] }); });
  envolver("corridaDeElla", function (r, a) { if (r && r.k) anotar(r.k, { id: "corriendo", j: a[0], rival: !!a[1] }); });
  envolver("remateDe", function (r, a) { if (r && r.key) anotar(r.key, { id: "remate", j: a[0], rival: !!a[1] }); });
  envolver("festejoDe", function (r, a) { if (r) anotar(r, { id: "festejo", j: a[0], rival: false }); });
  /* los retratos: el busto dibujado de cada quien pasa a ser la cabeza de su modelo */
  envolver("_bustoIlustrado", function (r, a) { if (r) anotar(r, { busto: true, j: a[0], rival: !!a[1] }); });
  var ED = window.PampaEditor && window.PampaEditor.prototype;
  if (ED && ED.bustoTenido) {
    var bustoViejo = ED.bustoTenido;
    ED.bustoTenido = function (look, esVos) { var r = bustoViejo.apply(this, arguments); if (r) anotar(r, { busto: true, look: look, vos: !!esVos }); return r; };
  }
  envolver("conSuNumero", function (r, a) {
    if (!r) return;
    var m = metaDe(a[0]) || {};
    anotar(r, { id: m.id || a[2], j: a[1] || m.j || null, rival: m.rival });
  });

  function prendidas() {
    var ls = null;
    try { ls = window.localStorage.getItem("pampa_figuras3d"); } catch (e) { ls = null; }
    return ls !== "0" && C3.prendida() && C3.hayWebGL();
  }

  /* la pinta de quien juega: la de su retrato (cancha3d hace lo mismo) */
  function pintaDe(escena, j, rival, arquero) {
    var o = { mujer: false, arquero: !!arquero, rival: !!rival, numero: j ? j.numero : null, cara: null, piel: "#e9b58c", pelo: "#1c1613", camiseta: null };
    var G = window.PampaGenero;
    try { o.mujer = !!(escena.esFemenino ? escena.esFemenino() : (G && G.esFemenino && G.esFemenino(escena.game.registry.get("genero")))); } catch (e) { o.mujer = false; }
    /* fuera del partido (el Master) la figura propia es VOS, con tu pinta guardada */
    if (!escena._pedidoDeBusto) return !rival && !arquero && escena.lookGuardado ? pintaDeVos(escena) : o;
    if (!j) return o;
    var b = null;
    try { b = escena._pedidoDeBusto(j, !!rival); } catch (e2) { b = null; }
    return conBusto(escena, o, b, !!rival);
  }
  function pintaDeVos(escena, look) {
    var G = window.PampaGenero;
    var o = { mujer: !!(G && G.esFemenino(escena.genero || escena.game.registry.get("genero"))), arquero: false, rival: false, numero: (escena.save && escena.save.numero) || 10, cara: null, piel: "#e9b58c", pelo: "#1c1613", camiseta: null };
    var b = null;
    try { b = P._pedidoDeBusto.call({ game: escena.game, FLAGS: {}, st: null }, { esVos: true, look: look || escena.lookGuardado(), nombre: "vos" }, false); } catch (e) { b = null; }
    return conBusto(escena, o, b, false);
  }
  function conBusto(escena, o, b, rival) {
    if (!b) return o;
    var CM = escena.game.registry.get("caras"), id = b.base.replace(/^cara_/, "").split("__")[0];
    var cara = CM && CM.caras ? CM.caras.filter(function (q) { return q.id === id; })[0] : null, tonos = (cara && cara.tonos) || {}, tinte = {};
    (b.mapa || []).forEach(function (q) { tinte[q.zona] = "#" + ("00000" + q.a.toString(16)).slice(-6); });
    o.cara = id; o.piel = tinte.piel || tonos.piel || o.piel; o.pelo = tinte.pelo || tonos.pelo || o.pelo;
    if (!rival) o.camiseta = tinte.camiseta || null;
    return o;
  }

  /* ══════════════════════════════════════════════════════════════════════
     LA CAPA de una escena: un lienzo transparente con su cámara, donde cada
     figura se dibuja sola (así la que va adelante tapa a la de atrás, como
     en la lista de la escena).
     ══════════════════════════════════════════════════════════════════════ */
  var juego = null, pidiendo = false;
  function pedirModelos() {
    if (juego || pidiendo) return;
    pidiendo = true;
    PM.cargar(function (j) { juego = j; pidiendo = false; if (!j) fallo = true; });
  }
  var fallo = false;
  var V = new T.Vector3();
  var PUNTAS = { cabeza: [[0, 0.46, 0], [0.2, 0.25, 0], [-0.2, 0.25, 0], [0, 0.2, 0.2], [0, 0.2, -0.2]], codoI: [[0, -0.33, 0]], codoD: [[0, -0.33, 0]], rodillaI: [[0, -0.42, 0], [0, -0.4, 0.2]], rodillaD: [[0, -0.42, 0], [0, -0.4, 0.2]] };

  var BUSTO = { w: 1.05, h: 1.05, cx: 0, cy: 1.7 };

  function Capa(escena) {
    this.escena = escena;
    this.cv = document.createElement("canvas"); this.cv.width = RW; this.cv.height = RH;
    this.gl = new T.WebGLRenderer({ canvas: this.cv, antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
    this.gl.setPixelRatio(1); this.gl.setSize(RW, RH, false);
    this.gl.outputColorSpace = T.SRGBColorSpace; this.gl.setClearColor(0x000000, 0); this.gl.autoClear = false;
    this.mundo = new T.Scene();
    this.mundo.add(new T.AmbientLight(0xffffff, 1.5));
    var sol = new T.DirectionalLight(0xfff2d8, 2.2); sol.position.set(-300, 600, 500); this.mundo.add(sol);
    /* la unidad es el pixel de la pantalla: el plano z = 0 mide 960x540 */
    var fov = 24, D = (SH / 2) / Math.tan(fov * PI / 360);
    this.cam = new T.PerspectiveCamera(fov, SW / SH, D * 0.2, D * 3);
    this.cam.position.set(0, 0, D);
    this.key = "figuras3d_" + escena.sys.settings.key;
    if (escena.textures.exists(this.key)) escena.textures.remove(this.key);
    this.tex = escena.textures.addImage(this.key, this.cv);
    this.tex.setFilter(window.Phaser.Textures.FilterMode.NEAREST);
    this.imagen = null;
    this.modelos = {};
    this.figuras = [];
    this.vacia = true;
    var self = this;
    this.soltar = function () { self.liberar(); };
    escena.events.once("shutdown", this.soltar);
    escena.events.once("destroy", this.soltar);
  }
  Capa.prototype = {
    /* la imagen que lleva el lienzo a la escena. Las escenas vacían sus
       contenedores destruyendo lo que hay adentro: si se la llevaron, va otra */
    suImagen: function () {
      if (!this.imagen || !this.imagen.scene) {
        this.imagen = this.escena.add.image(0, 0, this.key).setOrigin(0, 0).setScale(SW / RW);
        this.imagen._sin3d = true;
      }
      return this.imagen;
    },
    /* el modelo de alguien: uno por jugador y por tipo, se reusa entre planos */
    modeloDe: function (clave, pinta) {
      var m = this.modelos[clave];
      if (m) return m;
      var mod = PM.crear(juego, pinta), caja = new T.Group();
      caja.add(mod.raiz); caja.visible = false;
      this.mundo.add(caja);
      return (this.modelos[clave] = { mod: mod, caja: caja, usado: false, pose: null, t: 0, enc: null });
    },
    /* cuánto ocupa la pose, vista desde la cámara: el encuadre con el que se
       la calza en el lugar del dibujo */
    medir: function (m, pose, giro) {
      var R = m.mod.raiz, H = m.mod.huesos, lo = [1e9, 1e9], hi = [-1e9, -1e9];
      PM.posar(m.mod, pose.fn(pose.ref != null ? pose.ref : 5));
      m.caja.position.set(0, 0, 0); m.caja.rotation.set(0, 0, 0); m.caja.scale.setScalar(1);
      R.position.set(0, 0, 0); R.rotation.set(0, giro, 0);
      m.caja.updateMatrixWorld(true);
      var ver = function (v) { lo[0] = Math.min(lo[0], v.x); hi[0] = Math.max(hi[0], v.x); lo[1] = Math.min(lo[1], v.y); hi[1] = Math.max(hi[1], v.y); };
      for (var h in H) {
        ver(H[h].getWorldPosition(V));
        (PUNTAS[h] || []).forEach(function (q) { ver(H[h].localToWorld(V.set(q[0], q[1], q[2]))); });
      }
      var M = 0.13;
      return { w: hi[0] - lo[0] + M * 2, h: hi[1] - lo[1] + M * 2, cx: (hi[0] + lo[0]) / 2, cy: (hi[1] + lo[1]) / 2 };
    },
    /* una figura para este cuadro. d: x, y (centro en pantalla), w, h (lo que
       ocupa), giroZ, espejo, pose (de POSES), clave, pinta, reinicia */
    poner: function (d) {
      var m = this.modeloDe(d.clave, d.pinta), pose = d.pose, giro = (d.giro != null ? d.giro : pose.giro) * (d.espejo ? -1 : 1);
      if (m.pose !== pose || m.giro !== giro || d.reinicia) {
        if (m.pose !== pose || d.reinicia) m.t = 0;
        m.pose = pose; m.giro = giro; m.enc = this.medir(m, pose, giro);
      }
      m.usado = true; m.d = d;
      this.figuras.push(m);
      return m;
    },
    dibujar: function (dt) {
      var gl = this.gl, self = this, k;
      gl.setRenderTarget(null); gl.clear(true, true, true);
      this.figuras.forEach(function (m) {
        var d = m.d, e = m.enc, pose = m.pose;
        m.t += dt;
        /* el dibujo animado cambia de pose 12 veces por segundo */
        var tt = Math.floor(m.t * 12) / 12;
        PM.posar(m.mod, pose.fn(tt));
        PM.gesto(m.mod, pose.gestoFinal && m.t > 0.45 ? pose.gestoFinal : (d.gesto || pose.gesto));
        var s = d.escala != null ? d.escala : Math.min(Math.hypot(d.w, d.h) / Math.hypot(e.w, e.h), 1.5 * Math.min(d.w / e.w, d.h / e.h));
        var giro = m.giro;
        if (d.busto) {
          /* el retrato: la cabeza y los hombros, recortados al marco del dibujo */
          e = BUSTO; s = d.h / e.h; giro = (0.3 + Math.sin(m.t * 0.9) * 0.22) * (d.espejo ? -1 : 1);
          gl.setScissorTest(true);
          gl.setScissor(Math.round((d.x - d.w / 2) * RW / SW), Math.round(RH - (d.y + d.h / 2) * RH / SH), Math.round(d.w * RW / SW), Math.round(d.h * RH / SH));
        }
        m.mod.raiz.rotation.set(0, giro, 0);
        m.mod.raiz.position.set(-e.cx, -e.cy, 0);
        m.caja.scale.setScalar(s);
        m.caja.rotation.set(0, 0, -(d.giroZ || 0));
        m.caja.position.set(d.x - SW / 2, SH / 2 - d.y, 0);
        m.caja.visible = true;
        gl.clearDepth();
        gl.render(self.mundo, self.cam);
        if (d.busto) gl.setScissorTest(false);
        m.caja.visible = false;
      });
      this.vacia = this.figuras.length === 0;
      this.figuras.length = 0;
      /* los retratos que ya no se muestran (el editor arma uno por combinación) se van */
      for (k in this.modelos) {
        var q = this.modelos[k];
        q.ocio = q.usado ? 0 : (q.ocio || 0) + 1; q.usado = false;
        if (q.ocio > 240 && k.charAt(0) === "b") {
          this.mundo.remove(q.caja);
          q.mod.tela.dispose(); q.mod.raiz.traverse(function (o) { if (o.isMesh && o.name !== "tinta" && o.material) o.material.dispose(); });
          delete this.modelos[k];
        }
      }
      this.tex.source[0].update();
    },
    liberar: function () {
      if (this.muerta) return;
      this.muerta = true;
      var E = this.escena;
      E.events.off("shutdown", this.soltar); E.events.off("destroy", this.soltar);
      if (this.imagen && this.imagen.scene) this.imagen.destroy();
      if (E.textures && E.textures.exists(this.key)) E.textures.remove(this.key);
      this.mundo.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material && o.material.map) o.material.map.dispose();
      });
      this.gl.renderLists.dispose(); this.gl.dispose();
      try { this.gl.forceContextLoss(); } catch (e) { /* ya estaba perdido */ }
      if (E._figuras3d === this) E._figuras3d = null;
    }
  };

  /* ══════════════════════════════════════════════════════════════════════
     EL REEMPLAZO: en cada cuadro se recorre lo que la escena va a dibujar.
     Toda imagen que sea un dibujo de acción queda sin dibujarse y deja su
     lugar al modelo.
     ══════════════════════════════════════════════════════════════════════ */
  function noSeDibuja() { return false; }
  var bustoDeVos = null;

  function recorrer(lista, visible, salida) {
    for (var i = 0; i < lista.length; i++) {
      var o = lista[i];
      if (o._sin3d) continue;
      var ve = visible && o.visible && o.alpha > 0.02;
      if (o.list && o.type === "Container") { recorrer(o.list, ve, salida); continue; }
      if (o.type !== "Image" && o.type !== "Sprite") continue;
      var k = o.texture && o.texture.key, m = k ? metaDe(k) : null;
      if (!m && k && k === bustoDeVos) m = { busto: true, vos: true };
      if (!m || !(m.busto || DE_DIBUJO[m.id]) || o.isCropped) { if (o._f3d) soltarImagen(o); continue; }
      salida.push({ o: o, m: m, ve: ve });
    }
  }
  function soltarTodas(lista) {
    for (var i = 0; i < lista.length; i++) { if (lista[i].list && lista[i].type === "Container") soltarTodas(lista[i].list); else soltarImagen(lista[i]); }
  }
  function soltarImagen(o) { if (o._f3d) { delete o.willRender; o._f3d = false; } }

  function deQuien(escena, m) {
    var st = escena.st, id = m.id, pose = POSES[DE_DIBUJO[id]], arq = !!pose.arquero;
    var rival = m.rival != null ? !!m.rival : (id.indexOf("r_") === 0 || !!ES_RIVAL[id]);
    if (/_celeste$/.test(id)) rival = false;
    var j = m.j || null;
    if (!j && st) {
      var plantel = rival ? st.rivales : st.mios;
      if (plantel) j = arq ? plantel.filter(function (q) { return q.pos === "ARQ"; })[0] : (rival ? null : plantel.filter(function (q) { return q.esVos; })[0]);
    }
    if (j && j.pos === "ARQ" && !arq && pose.nombre !== "correr" && pose.nombre !== "parado") arq = true;
    return { j: j || null, rival: rival, arq: arq || !!(j && j.pos === "ARQ") };
  }

  function atender(escena, dt) {
    var capa = escena._figuras3d, cand = [];
    var va = prendidas() && !fallo && !escena._sinFiguras3d;
    bustoDeVos = escena.game.registry.get("bustoElegido") || null;
    if (va) recorrer(escena.children.list, true, cand);
    else if (escena._huboFiguras3d) { escena._huboFiguras3d = false; soltarTodas(escena.children.list); }
    if (!cand.length) {
      if (capa && !capa.vacia) { capa.dibujar(dt); capa.suImagen().setVisible(false); }
      return;
    }
    if (!juego) { pedirModelos(); return; }
    if (!capa) {
      try { capa = escena._figuras3d = new Capa(escena); }
      catch (e) { console.error("[figuras3d] no se pudo armar: " + (e && e.message)); fallo = true; return; }
    }
    /* la capa va en el lugar de la primera figura visible, dentro de su mismo contenedor */
    var primera = null, i;
    for (i = 0; i < cand.length; i++) if (cand[i].ve) { primera = cand[i].o; break; }
    var padre = primera ? (primera.parentContainer || null) : null, im = capa.suImagen();
    if (primera) {
      if (padre) { if (im.parentContainer !== padre) padre.add(im); padre.moveBelow(im, primera); }
      else {
        if (im.parentContainer) { im.parentContainer.remove(im); escena.children.add(im); }
        escena.children.moveBelow(im, primera);
        im.setDepth(primera.depth);
      }
      im.setScrollFactor(primera.scrollFactorX, primera.scrollFactorY);
    }
    im.setVisible(!!primera);
    escena._huboFiguras3d = true;
    var usados = {};
    cand.forEach(function (c) {
      var o = c.o;
      if ((o.parentContainer || null) !== padre) { soltarImagen(o); return; }
      if (!o._f3d) { o.willRender = noSeDibuja; o._f3d = true; }
      if (!c.ve) return;
      var B = c.m.busto, q = B ? { j: c.m.j || null, rival: !!c.m.rival, arq: !!(c.m.j && c.m.j.pos === "ARQ") } : deQuien(escena, c.m), pose = B ? POSES.parado : POSES[DE_DIBUJO[c.m.id]];
      var clave = B ? "b" + o.texture.key : (q.rival ? "r" : "m") + (q.arq ? "a" : "j") + (q.j ? q.j.numero : "x");
      while (usados[clave]) clave += "b";
      usados[clave] = true;
      /* el centro del dibujo, con su origen y su giro */
      var w = Math.abs(o.displayWidth), h = Math.abs(o.displayHeight), ox = (0.5 - o.originX) * w, oy = (0.5 - o.originY) * h;
      var cs = Math.cos(o.rotation), sn = Math.sin(o.rotation);
      var cambio = o._f3dKey !== o.texture.key;
      o._f3dKey = o.texture.key;
      capa.poner({ x: o.x + ox * cs - oy * sn, y: o.y + ox * sn + oy * cs, w: w, h: h, giroZ: o.rotation, espejo: !!o.flipX !== (o.scaleX < 0), pose: pose, clave: clave, busto: !!B, pinta: capa.modelos[clave] ? null : (B && (c.m.look || c.m.vos) ? pintaDeVos(escena, c.m.look) : pintaDe(escena, q.j, q.rival, q.arq)), reinicia: cambio && !B });
    });
    capa.dibujar(dt);
  }

  /* se engancha al juego cuando existe: una pasada por cada escena viva */
  var enganchado = false;
  function enganchar() {
    var g = window.PAMPA_GAME;
    if (!g || !g.events) { window.setTimeout(enganchar, 300); return; }
    if (enganchado) return;
    enganchado = true;
    g.events.on("poststep", function (time, delta) {
      var dt = Math.min(0.06, (delta || 16) / 1000), vivas = g.scene.getScenes(true);
      for (var i = 0; i < vivas.length; i++) {
        try { atender(vivas[i], dt); }
        catch (e) { console.error("[figuras3d] " + (e && e.message)); vivas[i]._sinFiguras3d = true; }
      }
    });
  }
  enganchar();

  window.PampaFiguras3D = { POSES: POSES, DE_DIBUJO: DE_DIBUJO, anotar: anotar, metaDe: metaDe, Capa: Capa, pintaDe: pintaDe, pintaDeVos: pintaDeVos, prendidas: prendidas, pedir: pedirModelos, listos: function () { return juego; } };
})();
