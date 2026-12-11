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
     PampaFiguras3D.PERSONAJES       → la pinta de quienes no juegan

   Además de las figuras: los retratos de Nelda, el Tuli, Nito, el Profe y
   quienes relatan pasan a ser el busto de su modelo; en ARMÁ TU PINTA gira
   el cuerpo entero; y la pelota de las escenas es una esfera pegada al pie,
   a la mano o a la cabeza de quien la tiene.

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

  /* ── quienes no juegan: la pinta fija de cada quien, copiada de su retrato
     dibujado (pelo, piel, ropa y lo que lleva en la cabeza) ── */
  var PERSONAJES = {
    nelda: { mujer: true, piel: "#c98a5e", pelo: "#6b5a4a", cara: "rapado", gesto: "neutro", rasgos: { arrugas: "#a86f48" },
      ropa: { camiseta: "#1f5068", cuello: "#1f5068", mangaLarga: true, pantalon: "#3a3a44", medias: "#3a3a44" },
      accesorios: [{ tipo: "panuelo", color: "#b3261e", color2: "#8f1d17" }] },
    tuli: { piel: "#f2c9a0", pelo: "#17151a", cara: "rulos", gesto: "triste", ancho: 1.2, rasgos: { cachetes: "#e8a98a" },
      ropa: { camiseta: "#1d47a8", cuello: "#1d47a8", cierre: "#c9c9c9", mangaLarga: true, pantalon: "#2a2730", medias: "#2a2730" } },
    nito: { piel: "#f3d3a4", pelo: "#5a4630", cara: "rulos", gesto: "neutro", rasgos: { bigote: "#5a4630", arrugas: "#d1ad7c" },
      ropa: { camiseta: "#8f9440", cuello: "#6f7430", mangaLarga: true, pantalon: "#4a4034", medias: "#4a4034" },
      accesorios: [{ tipo: "auriculares_cuello", color: "#232326" }] },
    profe: { piel: "#c68a5c", pelo: "#8f9296", cara: "rapado", gesto: "neutro", rasgos: { bigote: "#8f9296", arrugas: "#a66f45" },
      ropa: { camiseta: "#3f7fc4", cuello: "#3f7fc4", cierre: "#f6f4ee", cierreAncho: 26, mangaLarga: true, pantalon: "#2b3f66", medias: "#f6f4ee" },
      accesorios: [{ tipo: "gorra", color: "#34507f", color2: "#2a4067" }] },
    pichi: { piel: "#e2a878", pelo: "#5a3a22", cara: "flequillo", gesto: "feliz",
      ropa: { camiseta: "#d9d2c0", cuello: "#b9b29f", mangaLarga: true, pantalon: "#2a2730", medias: "#2a2730" },
      accesorios: [{ tipo: "auriculares", color: "#2c4250", color2: "#1d1a18", microfono: true, radio: 0.36 }] },
    delfina: { mujer: true, piel: "#f0c9a0", pelo: "#7a4a2c", cara: "melena", gesto: "feliz",
      ropa: { camiseta: "#2e5e7a", cuello: "#f6f4ee", mangaLarga: true, pantalon: "#2a2730", medias: "#2a2730" },
      accesorios: [{ tipo: "auriculares", color: "#2c4250", color2: "#1d1a18", microfono: true, radio: 0.43 }] }
  };
  function pintaDePersonaje(id) {
    var p = PERSONAJES[id];
    return { mujer: !!p.mujer, arquero: false, rival: false, numero: null, piel: p.piel, pelo: p.pelo, cara: p.cara, camiseta: null, ropa: p.ropa, rasgos: p.rasgos || null, accesorios: p.accesorios || null, ancho: p.ancho || null };
  }
  var HUECO = "f3d_cuerpo", PELOTAS = { ball: 1, ball_hd: 1, ball_gajos: 1, pose_pelota_vieja: 1 };

  /* ── qué pose y de quién es cada textura ── */
  var META = {};
  function anotar(k, meta) {
    /* las corridas por pinta y por lado (corriendo_melena_izq) son la misma corrida; la _izq mira al otro lado */
    if (meta && meta.id && !DE_DIBUJO[meta.id]) {
      var c = /^(r_)?corriendo/.exec(meta.id);
      if (c) { meta.izq = /_izq$/.test(meta.id); meta.id = c[0]; }
    }
    if (typeof k === "string" && k) META[k] = meta;
    return k;
  }
  function metaDe(k) {
    if (META[k] !== undefined) return META[k];
    var m = null, i, id;
    /* poseT_: la pose teñida con tu pinta (avatar_arte.js claveTenida), que el
       partido a veces pide sin pasar por las funciones envueltas */
    var tenida = k.indexOf("poseT_") === 0;
    if (k.indexOf("pose_") === 0 || tenida) {
      var resto = k.slice(tenida ? 6 : 5);
      if (/^corriendo/.test(resto)) m = { id: "corriendo", izq: /_izq(_|$)/.test(resto) };
      else for (i = 0; i < IDS.length; i++) { id = IDS[i]; if (resto.indexOf(id) === 0) { m = { id: id }; break; } }
    } else if (k.indexOf("ident_") === 0) m = { id: /_remate/.test(k) ? "remate" : "corriendo" };
    else if (k === HUECO) m = { cuerpo: true };
    else {
      /* personaje_nito, relator_profe y cada cuadro de "relatores" (relatores:pichi) */
      var quien = /^(?:personaje_|relator_|relatores:)([a-z]+)$/.exec(k);
      if (quien && PERSONAJES[quien[1]]) m = { busto: true, personaje: quien[1] };
    }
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
  /* ARMÁ TU PINTA: al lado del busto, el cuerpo entero. La escena no lo
     dibuja: acá se le deja un hueco transparente y la capa pone el modelo */
  if (ED && ED.create) {
    var crearViejo = ED.create;
    ED.create = function () {
      var r = crearViejo.apply(this, arguments);
      if (prendidas()) {
        if (!this.textures.exists(HUECO)) this.textures.createCanvas(HUECO, 4, 4);
        this.add.ellipse(380, 366, 70, 12, 0x06120b, 0.55);
        this.add.image(380, 264, HUECO).setDisplaySize(96, 208);
      }
      return r;
    };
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
    /* las hojas: una por contenedor de la escena que tenga figuras. El
       lienzo 3D se dibuja para cada una y se copia a la suya */
    this.hojas = [];
    this.modelos = {};
    this.figuras = [];
    this.pelotas = [];
    /* lo que borra alrededor de un retrato redondo: un cuadrado con un
       agujero, que deja en nada lo que pisa */
    var marco = new T.Shape(); marco.moveTo(-3, -3); marco.lineTo(3, -3); marco.lineTo(3, 3); marco.lineTo(-3, 3); marco.lineTo(-3, -3);
    var agujero = new T.Path(); agujero.absarc(0, 0, 1, 0, PI * 2, true); marco.holes.push(agujero);
    this.borra = new T.Scene();
    this.aro = new T.Mesh(new T.ShapeGeometry(marco, 24), new T.MeshBasicMaterial({ blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.ZeroFactor, depthTest: false, depthWrite: false, transparent: true }));
    this.borra.add(this.aro);
    /* la pelota: una esfera con sus gajos y su contorno de tinta */
    var cp = document.createElement("canvas"), gp; cp.width = 32; cp.height = 16; gp = cp.getContext("2d");
    gp.fillStyle = "#f6f4ee"; gp.fillRect(0, 0, 32, 16); gp.fillStyle = "#1b1420";
    [[3, 3], [13, 9], [21, 2], [27, 10], [8, 12], [17, 5]].forEach(function (q) { gp.fillRect(q[0], q[1], 4, 3); });
    var tp = new T.CanvasTexture(cp); tp.colorSpace = T.SRGBColorSpace; tp.magFilter = tp.minFilter = T.NearestFilter; tp.generateMipmaps = false;
    var esfera = new T.SphereGeometry(1, 12, 9);
    this.bola = new T.Mesh(esfera, new T.MeshLambertMaterial({ map: tp, transparent: true }));
    this.bola.add(new T.Mesh(new T.SphereGeometry(1.09, 12, 9), new T.MeshBasicMaterial({ color: 0x1b1420, side: T.BackSide, transparent: true })));
    this.bola.visible = false;
    this.mundo.add(this.bola);
    var self = this;
    this.soltar = function () { self.liberar(); };
    escena.events.once("shutdown", this.soltar);
    escena.events.once("destroy", this.soltar);
  }
  Capa.prototype = {
    hoja: function (n) {
      var h = this.hojas[n], E = this.escena;
      if (h) return h;
      h = { cv: document.createElement("canvas"), key: "figuras3d_" + E.sys.settings.key + "_" + n, imagen: null, vacia: true };
      h.cv.width = RW; h.cv.height = RH; h.g = h.cv.getContext("2d");
      if (E.textures.exists(h.key)) E.textures.remove(h.key);
      h.tex = E.textures.addCanvas(h.key, h.cv);
      h.tex.setFilter(window.Phaser.Textures.FilterMode.NEAREST);
      return (this.hojas[n] = h);
    },
    /* la imagen que lleva una hoja a la escena. Las escenas vacían sus
       contenedores destruyendo lo que hay adentro: si se la llevaron, va otra */
    imagenDe: function (h) {
      if (!h.imagen || !h.imagen.scene) {
        h.imagen = this.escena.add.image(0, 0, h.key).setOrigin(0, 0).setScale(SW / RW);
        h.imagen._sin3d = true;
      }
      return h.imagen;
    },
    /* lo que no se usó en este cuadro queda en blanco y escondido */
    guardarHojas: function (desde) {
      for (var n = desde; n < this.hojas.length; n++) {
        var h = this.hojas[n];
        if (!h.vacia) { h.g.clearRect(0, 0, RW, RH); h.tex.refresh(); h.vacia = true; }
        if (h.imagen && h.imagen.scene) h.imagen.setVisible(false);
      }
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
      var m = this.modeloDe(d.clave, d.pinta), pose = d.pose, giro = (d.giro != null ? d.giro : pose.giro) * (d.espejo ? -1 : 1);      if (m.pose !== pose || m.giro !== giro || d.reinicia) {
        if (m.pose !== pose || d.reinicia) m.t = 0;
        m.pose = pose; m.giro = giro; m.enc = this.medir(m, pose, giro);
      }
      m.usado = true; m.d = d;
      this.figuras.push(m);
      return m;
    },
    /* una pelota para este cuadro. p: o (la imagen que reemplaza), x, y, r
       (en pantalla) y de (la figura que la tiene, o nada si va suelta) */
    ponerPelota: function (p) { this.pelotas.push(p); },
    /* la estela del pase son pelotas cada vez más tenues: la esfera lleva ese velo */
    velarBola: function (alfa) { this.bola.material.opacity = alfa; this.bola.children[0].material.opacity = alfa; },
    /* dónde va la pelota de quien la tiene: en la punta del cuerpo (pies,
       manos, cabeza) que más cerca queda de donde la puso el dibujo */
    pelotaEn: function (m, p) {
      var H = m.mod.huesos, wx = p.x - SW / 2, wy = SH / 2 - p.y, mejor = null, dm = 1e9, manos = [];
      var puntas = [[H.rodillaD, 0, -0.42, 0.2, 0, -0.4, 0], [H.rodillaI, 0, -0.42, 0.2, 0, -0.4, 0], [H.codoD, 0, -0.33, 0, 0, 0, 0], [H.codoI, 0, -0.33, 0, 0, 0, 0], [H.cabeza, 0, 0.46, 0, 0, 0.2, 0]];
      puntas.forEach(function (q, n) {
        var a = q[0].localToWorld(new T.Vector3(q[1], q[2], q[3])), b = q[0].localToWorld(new T.Vector3(q[4], q[5], q[6]));
        var dir = a.clone().sub(b).normalize(), dist = Math.hypot(a.x - wx, a.y - wy);
        var c = { pos: a.addScaledVector(dir, p.r * 0.85), dist: dist };
        if (n === 2 || n === 3) manos.push(c);
        if (dist < dm) { dm = dist; mejor = c; }
      });
      /* con las dos manos igual de cerca, la tiene entre las dos */
      if (manos.indexOf(mejor) >= 0 && Math.abs(manos[0].dist - manos[1].dist) < p.r * 1.5) mejor = { pos: manos[0].pos.clone().lerp(manos[1].pos, 0.5), dist: dm };
      return dm < Math.max(m.d.w, m.d.h) * 0.7 ? mejor.pos : null;
    },
    dibujar: function (dt, hoja) {
      var gl = this.gl, self = this, k, bola = this.bola;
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
          var lado = Math.min(d.w, d.h);
          e = BUSTO; s = lado / e.h; giro = (0.3 + Math.sin(m.t * 0.9) * 0.22) * (d.espejo ? -1 : 1);
          gl.setScissorTest(true);
          gl.setScissor(Math.round((d.x - d.w / 2) * RW / SW), Math.round(RH - (d.y + d.h / 2) * RH / SH), Math.round(d.w * RW / SW), Math.round(d.h * RH / SH));
        }
        /* el cuerpo entero de ARMÁ TU PINTA da la vuelta despacio */
        if (d.cuerpo) { s = d.h / e.h; giro = m.t * 0.7; }
        m.mod.raiz.rotation.set(0, giro, 0);
        m.mod.raiz.position.set(-e.cx, -e.cy, 0);
        m.caja.scale.setScalar(s);
        m.caja.rotation.set(0, 0, -(d.giroZ || 0));
        m.caja.position.set(d.x - SW / 2, SH / 2 - d.y, 0);
        m.caja.visible = true;
        /* la pelota de esta figura entra en su misma pasada: el cuerpo la tapa o no según dónde quede */
        self.pelotas.forEach(function (p) {
          if (p.de !== m || p.hecha) return;
          m.caja.updateMatrixWorld(true);
          var en = self.pelotaEn(m, p);
          if (!en) { p.de = null; return; }
          p.hecha = true;
          bola.position.copy(en); bola.scale.setScalar(p.r); self.velarBola(p.alfa); bola.visible = true;
          p.o._f3dOff = [en.x - (p.x - SW / 2), en.y - (SH / 2 - p.y)];
        });
        gl.clearDepth();
        gl.render(self.mundo, self.cam);
        bola.visible = false;
        if (d.busto) {
          if (d.redondo) {
            self.aro.position.set(d.x - SW / 2, SH / 2 - d.y, 0); self.aro.scale.setScalar(d.redondo);
            gl.render(self.borra, self.cam);
          }
          gl.setScissorTest(false);
        }
        m.caja.visible = false;
      });
      /* las pelotas sueltas van en el lugar de su dibujo; la que recién
         salió de un pie o de una mano arranca desde ahí */
      this.pelotas.forEach(function (p) {
        if (p.hecha) return;
        var off = p.o._f3dOff || [0, 0];
        off[0] *= 0.72; off[1] *= 0.72; p.o._f3dOff = off;
        bola.position.set(p.x - SW / 2 + off[0], SH / 2 - p.y + off[1], 0);
        bola.scale.setScalar(p.r); bola.rotation.x += dt * 7; bola.rotation.z += dt * 3; self.velarBola(p.alfa); bola.visible = true;
        gl.clearDepth();
        gl.render(self.mundo, self.cam);
        bola.visible = false;
      });
      this.pelotas.length = 0;
      hoja.vacia = this.figuras.length === 0;
      this.figuras.length = 0;
      /* los retratos que ya no se muestran (el editor arma uno por combinación) se van */
      for (k in this.modelos) {
        var q = this.modelos[k];
        q.ocio = q.usado ? 0 : (q.ocio || 0) + 1; q.usado = false;
        if (q.ocio > 240 && (k.charAt(0) === "b" || k.charAt(0) === "c")) {
          this.mundo.remove(q.caja);
          q.mod.tela.dispose(); q.mod.raiz.traverse(function (o) { if (o.isMesh && o.name !== "tinta" && o.material) o.material.dispose(); });
          delete this.modelos[k];
        }
      }
      hoja.g.clearRect(0, 0, RW, RH);
      hoja.g.drawImage(this.cv, 0, 0);
      hoja.tex.refresh();
    },
    liberar: function () {
      if (this.muerta) return;
      this.muerta = true;
      var E = this.escena;
      E.events.off("shutdown", this.soltar); E.events.off("destroy", this.soltar);
      this.hojas.forEach(function (h) {
        if (h.imagen && h.imagen.scene) h.imagen.destroy();
        if (E.textures && E.textures.exists(h.key)) E.textures.remove(h.key);
      });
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
  /* el círculo con el que la escena recorta un retrato: sale de lo que se le
     dibujó a su máscara (fillCircle deja x, y, radio, 0 y la vuelta entera) */
  function circuloDe(o) {
    var g = o.mask && o.mask.geometryMask, b = g && g.commandBuffer;
    if (!b) return null;
    for (var i = 0; i + 4 < b.length; i++) {
      if (b[i + 3] === 0 && typeof b[i + 4] === "number" && Math.abs(b[i + 4] - PI * 2) < 1e-4 && b[i + 2] > 0) return { x: b[i] + g.x, y: b[i + 1] + g.y, r: b[i + 2] };
    }
    return null;
  }
  var bustoDeVos = null;

  function recorrer(lista, visible, salida) {
    for (var i = 0; i < lista.length; i++) {
      var o = lista[i];
      if (o._sin3d) continue;
      var ve = visible && o.visible && o.alpha > 0.02;
      if (o.list && o.type === "Container") { recorrer(o.list, ve, salida); continue; }
      if (o.type !== "Image" && o.type !== "Sprite") continue;
      var k = o.texture && o.texture.key;
      if (k && PELOTAS[k]) { salida.push({ o: o, pelota: true, ve: ve }); continue; }
      var m = k ? metaDe(k === "relatores" ? k + ":" + o.frame.name : k) : null;
      if (!m && k && k === bustoDeVos) m = { busto: true, vos: true };
      if (!m || !(m.busto || m.cuerpo || DE_DIBUJO[m.id]) || o.isCropped) { if (o._f3d) soltarImagen(o); continue; }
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
    /* un grupo por contenedor: las figuras del cine y las del pasto viven en
       lugares distintos de la escena y cada grupo lleva su hoja. Cada retrato
       va en una hoja propia, pegada debajo de su imagen: entre dos retratos
       la escena dibuja marcos y globos que no tienen que taparlos */
    var grupos = [], porPadre = new Map();
    cand.forEach(function (c) {
      var p = c.o.parentContainer || null, suelto = !c.pelota && (c.m.busto || c.m.cuerpo || !!circuloDe(c.o)), g = porPadre.get(suelto ? c.o : p);
      if (!g) { g = { padre: p, figs: [], pelotas: [], primera: null }; porPadre.set(suelto ? c.o : p, g); grupos.push(g); }
      if (c.pelota) g.pelotas.push(c);
      else { g.figs.push(c); if (!g.primera && c.ve) g.primera = c.o; }
    });
    /* la pelota sola no llama a la capa: sin figuras a su lado sigue con su dibujo */
    grupos = grupos.filter(function (g) {
      var entra = g.figs.length > 0 && grupos.indexOf(g) < 10;
      if (!entra) g.figs.concat(g.pelotas).forEach(function (c) { soltarImagen(c.o); });
      return entra;
    });
    if (!grupos.length) {
      if (capa) capa.guardarHojas(0);
      return;
    }
    if (!juego) { pedirModelos(); return; }
    if (!capa) {
      try { capa = escena._figuras3d = new Capa(escena); }
      catch (e) { console.error("[figuras3d] no se pudo armar: " + (e && e.message)); fallo = true; return; }
    }
    escena._huboFiguras3d = true;
    var usados = {};
    grupos.forEach(function (grupo, n) {
      /* la hoja va en el lugar de la primera figura visible, dentro de su mismo contenedor */
      var hoja = capa.hoja(n), im = capa.imagenDe(hoja), primera = grupo.primera, padre = grupo.padre, puestas = [];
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
      /* un contenedor corrido de lugar (la pose con su pelota de la intro): la
         hoja se corre al revés para que su (0,0) siga siendo el de la escena */
      var ox0 = padre && padre.scaleX ? padre.x / padre.scaleX : 0, oy0 = padre && padre.scaleY ? padre.y / padre.scaleY : 0;
      im.setPosition(-ox0, -oy0);
      grupo.figs.forEach(function (c) {
        var o = c.o;
        if (!o._f3d) { o.willRender = noSeDibuja; o._f3d = true; }
        if (!c.ve) return;
        /* una figura recortada en redondo es un retrato: va el busto de quien sea */
        var circ = circuloDe(o);
        var B = c.m.busto || !!circ, CU = c.m.cuerpo, PJ = c.m.personaje, q = B || CU ? { j: c.m.j || null, rival: !!c.m.rival, arq: !!(c.m.j && c.m.j.pos === "ARQ") } : deQuien(escena, c.m), pose = B || CU ? POSES.parado : POSES[DE_DIBUJO[c.m.id]];
        var look = c.m.look || null, vos = !!c.m.vos;
        if (CU) {
          var quien = escena.personajes && escena.personajes[escena.sel | 0];
          if (!quien) return;
          look = quien.look; vos = true;
        }
        var clave = B ? "b" + o.texture.key + (o.frame && o.frame.name !== "__BASE" ? ":" + o.frame.name : "") : (CU ? "c" + (escena.genero || "") + JSON.stringify(look) : (q.rival ? "r" : "m") + (q.arq ? "a" : "j") + (q.j ? q.j.numero : "x"));
        while (usados[clave]) clave += "b";
        usados[clave] = true;
        /* el centro del dibujo, con su origen y su giro */
        var w = Math.abs(o.displayWidth), h = Math.abs(o.displayHeight), ox = (0.5 - o.originX) * w, oy = (0.5 - o.originY) * h;
        var cs = Math.cos(o.rotation), sn = Math.sin(o.rotation);
        var cambio = o._f3dKey !== o.texture.key;
        o._f3dKey = o.texture.key;
        var pinta = capa.modelos[clave] ? null : (PJ ? pintaDePersonaje(PJ) : ((B || CU) && (look || vos) ? pintaDeVos(escena, look) : pintaDe(escena, q.j, q.rival, q.arq)));
        var cx = o.x + ox * cs - oy * sn + ox0, cy = o.y + ox * sn + oy * cs + oy0;
        if (circ) { cx = circ.x; cy = circ.y; w = h = circ.r * 2.1; }
        var puesta = capa.poner({ x: cx, y: cy, w: w, h: h, giroZ: circ ? 0 : o.rotation, espejo: (!!o.flipX !== (o.scaleX < 0)) !== !!c.m.izq, pose: pose, clave: clave, busto: !!B, cuerpo: !!CU, redondo: circ ? circ.r : 0, giro: CU ? 0 : null, gesto: PJ ? PERSONAJES[PJ].gesto : null, pinta: pinta, reinicia: cambio && !B && !CU });
        if (!B && !CU) puestas.push(puesta);
      });
      /* la pelota: si está quieta respecto de una figura, es de ella */
      grupo.pelotas.forEach(function (c) {
        var o = c.o;
        if (!puestas.length) { soltarImagen(o); return; }
        if (!o._f3d) { o.willRender = noSeDibuja; o._f3d = true; }
        if (!c.ve) { o._f3dRel = null; return; }
        var w = Math.abs(o.displayWidth), h = Math.abs(o.displayHeight), r = Math.max(w, h) / 2;
        var x = o.x + (0.5 - o.originX) * w + ox0, y = o.y + (0.5 - o.originY) * h + oy0, de = null, i, d, rel = o._f3dRel;
        for (i = 0; i < puestas.length && !de; i++) {
          d = puestas[i].d;
          if (Math.abs(x - d.x) < d.w / 2 + r && Math.abs(y - d.y) < d.h / 2 + r) de = puestas[i];
        }
        if (de) {
          var dx = x - de.d.x, dy = y - de.d.y;
          var quieta = rel && rel.de === de && Math.abs(rel.dx - dx) < 1.5 && Math.abs(rel.dy - dy) < 1.5;
          o._f3dRel = { de: de, dx: dx, dy: dy, n: quieta ? rel.n + 1 : 0 };
          if (o._f3dRel.n < 2) de = null;
        } else o._f3dRel = null;
        capa.ponerPelota({ o: o, x: x, y: y, r: r, de: de, alfa: o.alpha });
      });
      capa.dibujar(dt, hoja);
    });
    capa.guardarHojas(grupos.length);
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

  window.PampaFiguras3D = { PERSONAJES: PERSONAJES, pintaDePersonaje: pintaDePersonaje, POSES: POSES, DE_DIBUJO: DE_DIBUJO, anotar: anotar, metaDe: metaDe, Capa: Capa, pintaDe: pintaDe, pintaDeVos: pintaDeVos, prendidas: prendidas, pedir: pedirModelos, listos: function () { return juego; } };
})();
