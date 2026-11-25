/* ============================================================================
   PAMPA STAR · phaser/scenes/muneco3d.js — LOS PERSONAJES EN 3D

   Nov 2026, pedido de Rodri: modelar en 3D a los personajes, para la vida
   de la carrera (la semana, el barrio) y lo que venga. No reemplazan a las
   poses ilustradas del partido: son otra pieza.

   Cada muñeco se arma con formas simples y se pinta como un cel de anime de
   los 80: tres tonos planos (MeshToonMaterial con una rampa de tres pasos) y
   el contorno de tinta (la misma forma inflada, dibujada del revés). La cara
   es un dibujo sobre la cabeza: ojos grandes, cejas y boca, según la pinta.

   La pinta sale de logic/avatar.js (resolver): piel, corte y color de pelo,
   ojos, cejas, boca, vincha, muñequeras y estilo de camiseta. El rival va a
   franjas, como en todo el juego.

     PampaMuneco.crear(opciones)       → un THREE.Group con sus articulaciones
     PampaMuneco.delLook(piezas, o)    → lo mismo, desde una pinta resuelta
     PampaMuneco.posar(m, estado, t)   → quieto, camina, corre, patea,
                                          festeja, sentado, toca (guitarra)
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE;
  if (!T) return;

  var rampa = null;
  function gradiente() {
    if (rampa) return rampa;
    rampa = new T.DataTexture(new Uint8Array([96, 96, 96, 255, 178, 178, 178, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
    rampa.minFilter = rampa.magFilter = T.NearestFilter; rampa.needsUpdate = true;
    return rampa;
  }
  function toon(hex, map) {
    return new T.MeshToonMaterial({ color: map ? 0xffffff : new T.Color(hex), map: map || null, gradientMap: gradiente() });
  }
  var TINTA = new T.MeshBasicMaterial({ color: 0x1b1420, side: T.BackSide });
  function inflada(geo, g) {
    var c = geo.clone(), p = c.attributes.position, n = c.attributes.normal;
    for (var i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * g, p.getY(i) + n.getY(i) * g, p.getZ(i) + n.getZ(i) * g);
    return c;
  }
  /* una pieza con su contorno de tinta (grosor 0 = sin contorno) */
  function pieza(geo, mat, padre, x, y, z, grosor) {
    var m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0); m.castShadow = true;
    padre.add(m);
    if (grosor !== 0) m.add(new T.Mesh(inflada(geo, grosor || 0.02), TINTA));
    return m;
  }
  function lienzo(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function tex(c) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  function tubo(r1, r2, largo, seg) { var g = new T.CylinderGeometry(r1, r2, largo, seg || 8); g.translate(0, -largo / 2, 0); return g; }

  /* la cara: ojos de anime, cejas y boca, sobre transparente */
  function caraDe(o) {
    var c = lienzo(256, 256), g = c.getContext("2d");
    var ojos = o.ojos || "despiertos", cejas = o.cejas || "finas", boca = o.boca || "sonrisa";
    [-1, 1].forEach(function (s) {
      var x = 128 + s * 52, y = 118, alto = ojos === "tranquilos" ? 30 : 40;
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, y, 24, alto, 0, 0, 6.3); g.fill();
      g.fillStyle = "#3a2414"; g.beginPath(); g.ellipse(x + s * 2, y + 4, 17, alto - 8, 0, 0, 6.3); g.fill();
      g.fillStyle = "#120c08"; g.beginPath(); g.ellipse(x + s * 2, y + 6, 10, alto - 16, 0, 0, 6.3); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x - 6, y - 10, 7, 9, 0, 0, 6.3); g.fill();
      g.strokeStyle = "#1b1420"; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); g.ellipse(x, y, 24, alto, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      if (ojos === "picaros") { g.beginPath(); g.moveTo(x - 26, y - 30); g.lineTo(x + 26, y - 22 - s * 8); g.stroke(); }
      /* la ceja: fruncida baja hacia la nariz */
      g.lineWidth = cejas === "gruesas" ? 12 : 7;
      var yc = y - alto - 20, baja = cejas === "fruncidas" ? 16 : 0;
      g.beginPath(); g.moveTo(x - s * 24, yc + baja); g.lineTo(x + s * 24, yc - 4); g.stroke();
    });
    g.strokeStyle = "#1b1420"; g.lineWidth = 6; g.lineCap = "round";
    if (boca === "gritando") { g.fillStyle = "#7a1f1f"; g.beginPath(); g.ellipse(128, 206, 22, 18, 0, 0, 6.3); g.fill(); g.stroke(); }
    else if (boca === "seria") { g.beginPath(); g.moveTo(108, 206); g.lineTo(148, 206); g.stroke(); }
    else { g.beginPath(); g.arc(128, 192, 24, 0.25, Math.PI - 0.25); g.stroke(); }
    return tex(c);
  }

  /* la tela del torso: el frente cae en u = 0,75 y la espalda en u = 0,25 */
  function telaDe(o) {
    var c = lienzo(256, 128), g = c.getContext("2d"), i;
    g.fillStyle = o.camiseta; g.fillRect(0, 0, 256, 128);
    if (o.estilo === "franjas") { g.fillStyle = o.camiseta2 || "#1d1a18"; for (i = 0; i < 12; i += 2) g.fillRect(i * 21.33, 0, 21.33, 128); }
    else if (o.estilo === "banda") { g.fillStyle = o.camiseta2 || "#f6f4ee"; g.beginPath(); g.moveTo(150, 0); g.lineTo(186, 0); g.lineTo(234, 128); g.lineTo(198, 128); g.fill(); }
    else if (o.estilo === "cuello") { g.fillStyle = o.camiseta2 || "#f6f4ee"; g.beginPath(); g.moveTo(170, 0); g.lineTo(192, 34); g.lineTo(214, 0); g.lineTo(204, 0); g.lineTo(192, 20); g.lineTo(180, 0); g.fill(); }
    if (o.numero != null) {
      g.save(); g.translate(64, 62); g.fillStyle = o.colorNumero || "#f6f4ee"; g.strokeStyle = "#1b1420"; g.lineWidth = 5;
      g.font = "900 64px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.strokeText(String(o.numero), 0, 0); g.fillText(String(o.numero), 0, 0); g.restore();
    }
    return tex(c);
  }

  /* EL PELO, de dibujo de los 80: mechones grandes en punta que salen del
     cráneo. Cada mechón es un cono curvado (la punta se dobla), con su
     contorno de tinta. dir = hacia dónde sale (se normaliza), dobla = hacia
     dónde se curva la punta. */
  function mechon(cabeza, m, R, dir, largo, ancho, dobla) {
    var g = new T.ConeGeometry(ancho, largo, 6, 4); g.translate(0, largo / 2, 0);
    var p = g.attributes.position, d = dobla || [0, 0, 0], i, k;
    for (i = 0; i < p.count; i++) { k = p.getY(i) / largo; k = k * k; p.setX(i, p.getX(i) + d[0] * k * largo); p.setZ(i, p.getZ(i) + d[2] * k * largo); p.setY(i, p.getY(i) + d[1] * k * largo); }
    g.computeVertexNormals();
    var v = new T.Vector3(dir[0], dir[1], dir[2]).normalize();
    var me = pieza(g, m, cabeza, v.x * R * 0.78, v.y * R * 0.78, v.z * R * 0.78, 0.014);
    me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v);
    return me;
  }
  function casco(cabeza, m, R, hasta, atras) {
    var c = pieza(new T.SphereGeometry(R * 1.07, 16, 10, 0, 6.3, 0, hasta), m, cabeza, 0, 0.012, -0.012);
    c.rotation.x = atras; return c;
  }
  function peloDe(cabeza, o, R) {
    var m = toon(o.pelo), corte = o.corte || "corto", i, a;
    if (corte === "rapado") {
      casco(cabeza, toon(new T.Color(o.pelo).lerp(new T.Color(o.piel), 0.5)), R * 0.95, 1.3, -0.3).children.length = 0;
      return;
    }
    if (corte === "corto") {
      /* el del héroe: todo en punta, parado y tirado para un costado */
      casco(cabeza, m, R, 1.5, -0.45);
      var P = [
        [[0, 1, 0.1], 0.46, 0.15, [0.25, 0, 0]], [[-0.5, 1, 0], 0.44, 0.15, [-0.3, 0, 0]], [[0.5, 1, 0.05], 0.44, 0.15, [0.3, 0, 0]],
        [[-0.95, 0.75, -0.1], 0.42, 0.14, [-0.1, 0.3, 0]], [[0.95, 0.75, -0.1], 0.42, 0.14, [0.1, 0.3, 0]],
        [[-1, 0.25, -0.35], 0.36, 0.13, [0, 0.35, 0]], [[1, 0.25, -0.35], 0.36, 0.13, [0, 0.35, 0]],
        [[0, 0.9, -0.7], 0.44, 0.16, [0, 0.3, 0]], [[-0.6, 0.6, -0.9], 0.4, 0.15, [0, 0.3, 0]], [[0.6, 0.6, -0.9], 0.4, 0.15, [0, 0.3, 0]],
        [[0, 0.2, -1], 0.36, 0.15, [0, 0.4, 0]], [[-0.7, 0, -0.9], 0.3, 0.13, [0, 0.4, 0]], [[0.7, 0, -0.9], 0.3, 0.13, [0, 0.4, 0]],
        /* las tres de la frente, que caen */
        [[0, 0.95, 0.75], 0.3, 0.11, [0, -0.5, 0.15]], [[-0.45, 0.9, 0.68], 0.27, 0.1, [-0.15, -0.5, 0.1]], [[0.45, 0.9, 0.68], 0.27, 0.1, [0.2, -0.5, 0.1]]
      ];
      P.forEach(function (q) { mechon(cabeza, m, R, q[0], q[1], q[2], q[3]); });
    } else if (corte === "flequillo") {
      casco(cabeza, m, R, 1.75, -0.35);
      for (i = -3; i <= 3; i++) mechon(cabeza, m, R, [i * 0.26, 0.82, 0.8 - Math.abs(i) * 0.06], 0.3 - Math.abs(i) * 0.015, 0.1, [i * 0.04, -0.75, 0.12]);
      [-1, 1].forEach(function (sd) { mechon(cabeza, m, R, [sd * 1, 0.25, 0.25], 0.34, 0.1, [0, -0.9, 0]); });
      for (i = -2; i <= 2; i++) mechon(cabeza, m, R, [i * 0.4, -0.15, -1], 0.26, 0.12, [0, -0.5, 0]);
    } else if (corte === "rulos") {
      casco(cabeza, m, R, 1.5, -0.4);
      for (i = 0; i < 34; i++) {
        a = i * 2.399; var hh = 0.12 + (i / 34) * 1.45, rr = R * 1.08;
        var z = Math.sin(a) * Math.sin(hh) * rr - 0.04, y = Math.cos(hh) * rr + 0.02;
        if (z > R * 0.55 && y < R * 0.55) continue;
        pieza(new T.SphereGeometry(0.1 + (i % 3) * 0.012, 7, 6), m, cabeza, Math.cos(a) * Math.sin(hh) * rr, y, z, 0.013);
      }
    } else if (corte === "colita") {
      casco(cabeza, m, R, 1.6, -0.5);
      for (i = -2; i <= 2; i++) mechon(cabeza, m, R, [i * 0.3, 0.9, 0.72], 0.2, 0.1, [i * 0.06, -0.5, 0.1]);
      pieza(new T.TorusGeometry(0.07, 0.03, 6, 10), toon(o.vinchaColor || "#b0124f"), cabeza, 0, R * 0.62, -R * 1.0, 0.008).rotation.x = 0.9;
      var cola = new T.Group(); cola.position.set(0, R * 0.62, -R * 1.02); cabeza.add(cola);
      var c1 = mechon(cola, m, 0, [0, -0.35, -1], 0.62, 0.12, [0, -0.45, 0]); c1.position.set(0, 0, 0);
      cabeza.userData.cola = cola; cola.userData.base = 0;
    } else if (corte === "melena") {
      casco(cabeza, m, R, 1.9, -0.25);
      for (i = -3; i <= 3; i++) mechon(cabeza, m, R, [i * 0.24, 0.85, 0.78 - Math.abs(i) * 0.05], 0.24, 0.1, [i * 0.05, -0.7, 0.1]);
      /* la cortina de atrás y de los costados, hasta los hombros, en puntas */
      for (i = 0; i < 11; i++) { a = Math.PI * (0.02 + i / 10 * 0.96); mechon(cabeza, m, R, [Math.cos(a) * 1.02, -0.05, -Math.sin(a) * 0.95 - 0.05], 0.52 + (i % 2) * 0.06, 0.15, [0, -0.85, 0]); }
      [-1, 1].forEach(function (sd) { mechon(cabeza, m, R, [sd * 0.98, 0.1, 0.3], 0.5, 0.11, [0, -0.95, 0]); });
    }
  }

  var DEF = { piel: "#e9b58c", pelo: "#1c1613", corte: "corto", camiseta: "#6ec3ec", estilo: "lisa", pantalon: "#f6f4ee", medias: "#6ec3ec", botines: "#1d1a18" };

  function crear(op) {
    var o = Object.assign({}, DEF, op || {});
    var piel = toon(o.piel), tela = toon(null, telaDe(o)), liso = toon(o.camiseta), short = toon(o.pantalon), medias = toon(o.medias), botin = toon(o.botines);
    var raiz = new T.Group(), j = {};
    j.cadera = new T.Group(); j.cadera.position.y = 0.84; raiz.add(j.cadera);
    pieza(new T.CylinderGeometry(0.2, 0.24, 0.24, 10), short, j.cadera, 0, -0.04, 0);
    /* el torso gira en la cintura */
    j.torso = new T.Group(); j.torso.position.y = 0.06; j.cadera.add(j.torso);
    pieza(new T.CylinderGeometry(0.26, 0.2, 0.5, 12, 1, false, Math.PI / 2), tela, j.torso, 0, 0.25, 0);
    pieza(new T.CylinderGeometry(0.075, 0.085, 0.1, 8), piel, j.torso, 0, 0.54, 0, 0.012);
    /* la cabeza, grande: proporción de dibujo */
    var R = 0.3;
    j.cabeza = new T.Group(); j.cabeza.position.y = 0.86; j.torso.add(j.cabeza);
    pieza(new T.SphereGeometry(R, 18, 14), piel, j.cabeza, 0, 0, 0, 0.022).scale.set(1, 1.04, 0.98);
    [-1, 1].forEach(function (s) { pieza(new T.SphereGeometry(0.07, 8, 6), piel, j.cabeza, s * R * 0.98, -0.03, 0, 0.012); });
    var cara = new T.Mesh(new T.SphereGeometry(R * 1.012, 16, 12, Math.PI / 2 - 0.95, 1.9, 0.75, 1.5),
      new T.MeshBasicMaterial({ map: caraDe(o), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    cara.scale.set(1, 1.04, 0.98); j.cabeza.add(cara);
    peloDe(j.cabeza, o, R);
    if (o.vincha) pieza(new T.CylinderGeometry(R * 1.05, R * 1.05, 0.06, 16, 1, true), toon(o.vinchaColor || "#f6f4ee"), j.cabeza, 0, 0.13, 0, 0.01).rotation.x = -0.12;
    if (o.gorra) {
      pieza(new T.SphereGeometry(R * 1.1, 14, 8, 0, 6.3, 0, 1.3), toon(o.gorra), j.cabeza, 0, 0.03, 0).rotation.x = -0.2;
      pieza(new T.BoxGeometry(0.34, 0.03, 0.2), toon(o.gorra), j.cabeza, 0, 0.14, R * 0.98, 0.012);
    }
    /* brazos y piernas: hombro o cadera, y codo o rodilla */
    [-1, 1].forEach(function (s) {
      var L = s < 0 ? "I" : "D";
      var hombro = new T.Group(); hombro.position.set(s * 0.32, 0.46, 0); j.torso.add(hombro); j["hombro" + L] = hombro;
      pieza(tubo(0.095, 0.085, 0.2, 8), liso, hombro, 0, 0.03, 0);
      pieza(tubo(0.07, 0.065, 0.14, 7), piel, hombro, 0, -0.16, 0, 0.014);
      var codo = new T.Group(); codo.position.y = -0.29; hombro.add(codo); j["codo" + L] = codo;
      pieza(tubo(0.065, 0.055, 0.25, 7), piel, codo, 0, 0, 0, 0.014);
      pieza(new T.SphereGeometry(0.07, 8, 6), piel, codo, 0, -0.28, 0, 0.014);
      if (o.munequeras) pieza(tubo(0.068, 0.064, 0.07, 8), toon(o.vinchaColor || "#f6f4ee"), codo, 0, -0.16, 0, 0.008);
      var pierna = new T.Group(); pierna.position.set(s * 0.115, -0.12, 0); j.cadera.add(pierna); j["pierna" + L] = pierna;
      pieza(tubo(0.105, 0.085, 0.36, 8), o.largo ? short : piel, pierna, 0, 0, 0, 0.016);
      var rodilla = new T.Group(); rodilla.position.y = -0.36; pierna.add(rodilla); j["rodilla" + L] = rodilla;
      pieza(tubo(0.085, 0.07, 0.3, 8), o.largo ? short : medias, rodilla, 0, 0, 0, 0.016);
      pieza(new T.BoxGeometry(0.13, 0.1, 0.27), botin, rodilla, 0, -0.31, 0.055, 0.016);
    });
    raiz.userData.j = j;
    raiz.userData.opciones = o;
    return raiz;
  }

  /* desde una pinta resuelta por PampaAvatar.resolver */
  function delLook(p, extra) {
    var o = Object.assign({}, extra || {});
    if (p) {
      o.piel = p.piel.hex; o.pelo = p.colorPelo.hex; o.corte = p.corte.id;
      o.ojos = p.ojos.id; o.cejas = p.cejas.id; o.boca = p.boca.id;
      o.vincha = p.conVincha; o.munequeras = p.conMunequeras;
      if (!o.estilo) o.estilo = p.camiseta.id;
    }
    return crear(o);
  }

  /* las poses, por articulación. t en segundos */
  function posar(m, estado, t) {
    var j = m.userData.j, s, f;
    if (!j) return;
    var z = 0;
    j.cadera.position.y = 0.84; j.cadera.rotation.set(0, 0, 0); j.torso.rotation.set(0, 0, 0); j.cabeza.rotation.set(0, 0, 0);
    ["I", "D"].forEach(function (L) {
      j["hombro" + L].rotation.set(0, 0, L === "I" ? -0.12 : 0.12); j["codo" + L].rotation.set(-0.15, 0, 0);
      j["pierna" + L].rotation.set(0, 0, 0); j["rodilla" + L].rotation.set(0, 0, 0);
    });
    if (estado === "camina" || estado === "corre") {
      var corre = estado === "corre", vel = corre ? 11 : 7, amp = corre ? 0.95 : 0.55;
      s = Math.sin(t * vel);
      j.piernaI.rotation.x = s * amp; j.piernaD.rotation.x = -s * amp;
      j.rodillaI.rotation.x = Math.max(0, -Math.cos(t * vel)) * amp * 1.3; j.rodillaD.rotation.x = Math.max(0, Math.cos(t * vel)) * amp * 1.3;
      j.hombroI.rotation.x = -s * amp * 0.9; j.hombroD.rotation.x = s * amp * 0.9;
      j.codoI.rotation.x = j.codoD.rotation.x = corre ? -1.3 : -0.5;
      j.cadera.position.y = 0.84 + Math.abs(Math.cos(t * vel)) * (corre ? 0.07 : 0.035);
      j.torso.rotation.x = corre ? 0.22 : 0.06; j.torso.rotation.y = s * 0.12;
    } else if (estado === "patea") {
      /* un ciclo de 1,2 s: lleva la pierna atrás y le pega */
      f = (t % 1.2) / 1.2;
      var golpe = f < 0.45 ? -0.9 * (f / 0.45) : (f < 0.6 ? -0.9 + 2.3 * ((f - 0.45) / 0.15) : 1.4 * (1 - (f - 0.6) / 0.4));
      j.piernaD.rotation.x = -golpe; j.rodillaD.rotation.x = f < 0.5 ? 1.1 * (f / 0.5) : 0.1;
      j.piernaI.rotation.x = 0.12; j.torso.rotation.x = -golpe * 0.12; j.torso.rotation.y = -golpe * 0.25;
      j.hombroI.rotation.x = -golpe * 0.8; j.hombroD.rotation.x = golpe * 0.5; j.hombroI.rotation.z = -0.5;
    } else if (estado === "festeja") {
      s = Math.abs(Math.sin(t * 6));
      j.cadera.position.y = 0.84 + s * 0.3;
      j.hombroI.rotation.z = -2.6 + Math.sin(t * 12) * 0.2; j.hombroD.rotation.z = 2.6 - Math.sin(t * 12) * 0.2;
      j.rodillaI.rotation.x = j.rodillaD.rotation.x = s * 0.5; j.piernaI.rotation.x = j.piernaD.rotation.x = -s * 0.25;
      j.cabeza.rotation.x = -0.25;
    } else if (estado === "sentado") {
      j.cadera.position.y = 0.5;
      j.piernaI.rotation.x = j.piernaD.rotation.x = -1.45; j.rodillaI.rotation.x = j.rodillaD.rotation.x = 1.3;
      j.torso.rotation.x = -0.25; j.hombroI.rotation.x = j.hombroD.rotation.x = -0.4; j.codoI.rotation.x = j.codoD.rotation.x = -0.9;
      j.cabeza.rotation.x = 0.1 + Math.sin(t * 1.3) * 0.04;
    } else if (estado === "toca") {
      j.cadera.position.y = 0.5;
      j.piernaI.rotation.x = j.piernaD.rotation.x = -1.45; j.rodillaI.rotation.x = j.rodillaD.rotation.x = 1.3;
      j.hombroI.rotation.set(-0.9, 0, 0.5); j.codoI.rotation.x = -1.2;
      j.hombroD.rotation.set(-0.5, 0, -0.3); j.codoD.rotation.x = -1.3 + Math.sin(t * 9) * 0.25;
      j.cabeza.rotation.z = Math.sin(t * 2.2) * 0.12;
    } else {
      /* quieto: respira y mira un poco para los costados */
      z = Math.sin(t * 1.8);
      j.torso.scale.set(1, 1 + z * 0.012, 1 + z * 0.02);
      j.hombroI.rotation.x = z * 0.05; j.hombroD.rotation.x = -z * 0.05;
      j.cabeza.rotation.y = Math.sin(t * 0.6) * 0.25;
    }
    if (j.cabeza.userData.cola) { var cl = j.cabeza.userData.cola; cl.rotation.x = Math.sin(t * (estado === "corre" ? 11 : 3)) * (estado === "quieto" ? 0.06 : 0.35) + (estado === "corre" ? 0.5 : 0); cl.rotation.z = Math.sin(t * 2.3) * 0.12; }
  }

  window.PampaMuneco = { crear: crear, delLook: delLook, posar: posar, toon: toon, pieza: pieza };
})();
