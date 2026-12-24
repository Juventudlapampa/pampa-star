/* ============================================================================
   PAMPA STAR · phaser/scenes/barrio3d.js — LA SEMANA, CAMINANDO EL BARRIO

   Nov 2026, pedido de Rodri: que la vida de antes del partido tenga un
   escenario, que haya que moverse, entrar a un lugar, pasar de una cosa a
   otra. La semana de cuatro cosas era una pantalla con cuatro tarjetas:
   ahora es tu barrio, en 3D, y tu jugador lo camina.

     · la CANCHA DEL CLUB, con sus tres rincones: el arco (TIRO), el paredón
       (PASE) y los conos (GAMBETA)
     · tu CASA, con el caldén, la reposera y la radio (DESCANSAR)
     · el PATIO del asado, con la barra y la guitarra (SALIR CON LA BARRA)
     · la CHATA en la calle (VER AL RIVAL)
     · el COLECTIVO que sale para la cancha (JUGAR LA FECHA)

   REGLA QUE NO SE CRUZA (la misma de semana_ui.js): acá no hay un solo
   número. Qué se puede elegir y qué deja cada cosa sigue en logic/semana.js
   y data/semana.json; elegir llama a ponerCuatro y jugar a cerrarSemana,
   los mismos de las tarjetas. Esto es puesta en escena.

   Las tarjetas siguen estando: con la tecla L (o el botón LISTA) se vuelve a
   ellas, y son lo que se ve si el aparato no dibuja 3D. Las teclas 1 a 6
   eligen directo, como antes.

   Dos piezas:
     window.PampaBarrio3D  · el mundo (three.js). No sabe nada de Phaser.
     mixin del Master      · vistaBarrio y lo que la acompaña.
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE, C3 = window.PampaCancha3D, MU = window.PampaMuneco;
  if (!T || !C3 || !MU) return;
  var FX = C3.fx, SW = 960, SH = 540;
  var CLAVE_LISTA = "pampa_semana_lista", BONDI_X = 24;

  function col(h) { return new T.Color(h); }
  function fuente(px, peso) { return (peso || "700") + " " + px + "px " + ((window.PF && window.PF.display) || "sans-serif"); }

  /* los lugares del barrio: dónde se para tu jugador para elegir cada cosa */
  var ZONAS = [
    { k: "entrenar:tiro", x: 0, z: -16.5, r: 2.6, cartel: "TIRO" },
    { k: "entrenar:pase", x: -7.2, z: -12.5, r: 2.3, cartel: "PASE" },
    { k: "entrenar:gambeta", x: 6.8, z: -12.5, r: 2.3, cartel: "GAMBETA" },
    { k: "descansar", x: -20.5, z: 1, r: 2.7, cartel: "DESCANSAR" },
    { k: "barra", x: 17, z: -1.5, r: 2.9, cartel: "LA BARRA" },
    { k: "ver_rival", x: -24.6, z: 5.6, r: 2.5, cartel: "VER AL RIVAL" },
    { k: "jugar", x: 25.5, z: 8.2, r: 2.5, cartel: "A LA CANCHA" }
  ];

  function Barrio(o) {
    this.o = o || {};
    this.pal = o.pal;
    this.r = FX.rngDe("barrio");
    this.lz = new C3.Lienzo();
    this.cv = this.lz.cv;
    this.escena = new T.Scene();
    this.cam = new T.PerspectiveCamera(38, SW / SH, 0.3, 600);
    this.t = 0;
    this.aspas = []; this.vivos = []; this.figuras = []; this.gente = []; this.pelotas = []; this.anillos = {}; this.obstaculos = [];
    this.destino = null; this.zona = null; this.partida = null;
    this.pos = new T.Vector3(o.x != null ? o.x : 0, 0, o.z != null ? o.z : 6.2);
    this.mira = Math.PI;
    this.camPos = new T.Vector3(); this.rayo = new T.Raycaster(); this.piso = new T.Plane(new T.Vector3(0, 1, 0), 0);
    this.armar();
  }

  Barrio.prototype = {
    guardarCosa: function (m) { this.escena.add(m); return m; },
    molino: C3.Mundo.prototype.molino,

    caja: function (w, h, d, mat, x, y, z, padre) {
      var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
      (padre || this.escena).add(m); return m;
    },
    mat: function (hex) { return new T.MeshLambertMaterial({ color: col(hex) }); },

    /* un cartel pintado a mano: chapa de color con letras */
    chapa: function (texto, ancho, alto, fondo, tinta) {
      var c = FX.lienzo(256, Math.round(256 * alto / ancho)), g = c.getContext("2d");
      g.fillStyle = fondo; g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = tinta; g.lineWidth = 8; g.strokeRect(4, 4, c.width - 8, c.height - 8);
      g.fillStyle = tinta; g.textAlign = "center"; g.textBaseline = "middle";
      var px = Math.min(c.height * 0.56, 230 / Math.max(3, texto.length) * 1.7);
      g.font = fuente(Math.round(px)); g.fillText(texto, c.width / 2, c.height / 2 + 2, c.width - 28);
      return new T.Mesh(new T.PlaneGeometry(ancho, alto), new T.MeshLambertMaterial({ map: FX.texDe(c), side: T.DoubleSide }));
    },

    armar: function () {
      var pal = this.pal, E = this.escena, noche = !!(pal.luces && !pal.sol);
      E.fog = new T.Fog(col(pal.bruma), 45, 170);
      E.add(FX.cieloVivo(pal));
      E.add(new T.HemisphereLight(col(pal.cielo[2]).lerp(col("#ffffff"), 0.35), col(pal.campo[1]), noche ? 1.0 : 1.5));
      this.sol = new T.DirectionalLight(col(pal.sol ? pal.sol.halo : "#cfd6ff"), noche ? 0.9 : 2.2);
      this.sol.castShadow = true; this.sol.shadow.mapSize.set(1024, 1024);
      var sc = this.sol.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 120; this.sol.shadow.bias = -0.0008;
      E.add(this.sol); E.add(this.sol.target);
      this.suelo(); this.casa(); this.club(); this.patio(); this.calle(); this.lejos(); this.vida(); this.marcas();
      /* tu jugador es el dibujo de siempre (lo pone la vista): acá va solo su
         lugar en el piso y la sombra */
      this.jugador = new T.Group(); this.jugador.add(this.sombra(0, 0, 0.6, true));
      this.jugador.position.copy(this.pos); E.add(this.jugador);
      this.camPos.set(this.pos.x, 5.2, this.pos.z + 9.5);
    },

    /* ── el piso: pasto, la calle de tierra, los senderos y la canchita ── */
    suelo: function () {
      var pal = this.pal, r = this.r, k = 12.8, c = FX.lienzo(1280, 768), g = c.getContext("2d"), i;
      var X = function (m) { return (m + 50) * k; }, Z = function (m) { return (m + 30) * k; };
      g.fillStyle = pal.pasto[2]; g.fillRect(0, 0, 1280, 768);
      for (i = 0; i < 26000; i++) { g.fillStyle = r() < 0.5 ? pal.pasto[1] : pal.pasto[3]; g.globalAlpha = 0.25 + r() * 0.3; g.fillRect(r() * 1280, r() * 768, 2, 3 + r() * 3); }
      g.globalAlpha = 1;
      function tierra(x0, z0, x1, z1, ancho) {
        g.strokeStyle = pal.tierra; g.lineWidth = ancho * k; g.lineCap = "round";
        g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke();
      }
      tierra(-50, 6.5, 50, 6.5, 5.2);
      tierra(0, 6, 0, -7.5, 2); tierra(-20.5, 5, -20.5, 1, 1.8); tierra(17, 5, 17, -1.5, 1.8);
      /* las huellas de la calle */
      g.strokeStyle = "rgba(0,0,0,.13)"; g.lineWidth = 0.5 * k;
      [5.6, 7.4].forEach(function (z) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(1280, Z(z)); g.stroke(); });
      for (i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.08)"; g.fillRect(r() * 1280, Z(4) + r() * 5 * k, 3, 2); }
      /* la calle no termina en una regla: lenguas de pasto que se le meten,
         pozos con agua y piedritas */
      for (i = 0; i < 520; i++) {
        var bx = r() * 1280, borde = r() < 0.5 ? 3.9 : 9.1, largo = 4 + r() * 16;
        g.fillStyle = r() < 0.5 ? pal.pasto[2] : pal.pasto[3]; g.globalAlpha = 0.9;
        g.beginPath(); g.ellipse(bx, Z(borde) + (r() - 0.5) * 5, largo, 2 + r() * 5, 0, 0, 6.3); g.fill();
      }
      g.globalAlpha = 1;
      [[-9, 7.9, 1.5], [6.5, 5.2, 1.1], [14, 8.3, 1.7], [-17, 5.4, 0.9], [31, 7.6, 1.3], [-36, 6.2, 1.5]].forEach(function (q) {
        g.fillStyle = "rgba(60,44,28,.45)"; g.beginPath(); g.ellipse(X(q[0]), Z(q[1]), q[2] * k * 1.15, q[2] * k * 0.5, 0, 0, 6.3); g.fill();
        g.fillStyle = pal.cielo[2]; g.globalAlpha = 0.36; g.beginPath(); g.ellipse(X(q[0]), Z(q[1]), q[2] * k, q[2] * k * 0.38, 0, 0, 6.3); g.fill();
        g.fillStyle = "#ffffff"; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(X(q[0]) - q[2] * 3, Z(q[1]) - 1.5, q[2] * k * 0.35, 1.5, 0, 0, 6.3); g.fill();
        g.globalAlpha = 1;
      });
      for (i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.22)" : "rgba(0,0,0,.2)"; g.beginPath(); g.arc(r() * 1280, Z(3.9) + r() * 5.2 * k, 0.8 + r() * 1.4, 0, 6.3); g.fill(); }
      /* la canchita del club */
      g.fillStyle = pal.pasto[1]; g.fillRect(X(-10), Z(-22), 20 * k, 14 * k);
      for (i = 0; i < 5; i++) { g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(X(-10 + i * 4), Z(-22), 2 * k, 14 * k); }
      g.strokeStyle = "#f4fff0"; g.lineWidth = 3; g.globalAlpha = 0.9;
      g.strokeRect(X(-10), Z(-22), 20 * k, 14 * k); g.strokeRect(X(-4.5), Z(-22), 9 * k, 4.5 * k);
      g.beginPath(); g.arc(X(0), Z(-8), 3 * k, Math.PI, 0); g.stroke();
      g.globalAlpha = 0.6; g.fillStyle = pal.tierra; g.beginPath(); g.ellipse(X(0), Z(-20.5), 2.6 * k, 1.3 * k, 0, 0, 6.3); g.fill();
      g.globalAlpha = 1;
      var m = new T.Mesh(new T.PlaneGeometry(100, 60), FX.conViento(new T.MeshLambertMaterial({ map: FX.texDe(c) }), "pasto", pal.sol ? 0.22 : 0.06));
      m.rotation.x = -Math.PI / 2; m.receiveShadow = true; this.escena.add(m);
      var campo = new T.Mesh(new T.PlaneGeometry(900, 900), FX.conViento(new T.MeshLambertMaterial({ color: col(pal.campo[0]) }), "pasto", pal.sol ? 0.22 : 0.06));
      campo.rotation.x = -Math.PI / 2; campo.position.y = -0.04; this.escena.add(campo);
      var L = [];
      for (i = 0; i < 2600; i++) {
        var x = (r() - 0.5) * 96, z = (r() - 0.5) * 56;
        if (z > 3.6 && z < 9.4) continue;
        if (x > -10.5 && x < 10.5 && z > -22.5 && z < -7.5) continue;
        L.push([x, z, 0.22 + r() * 0.38]);
      }
      /* las matas, con los verdes del pasto: con el tono del monte salían rojas al atardecer y negras de noche */
      this.escena.add(FX.matas(L, [pal.pasto[0], pal.pasto[1], "#" + col(pal.pasto[0]).lerp(col("#ffffff"), 0.22).getHexString()], r));
    },

    /* ── tu casa: paredes a la cal, techo de chapa, galería, antena y caldén ── */
    casa: function () {
      var self = this, pal = this.pal, x = -17, z = -5.5;
      var c = FX.lienzo(512, 192), g = c.getContext("2d");
      g.fillStyle = "#efe6d2"; g.fillRect(0, 0, 512, 192);
      g.fillStyle = "#d8cdb4"; g.fillRect(0, 150, 512, 42);
      g.fillStyle = "#6a4326"; g.fillRect(226, 52, 60, 140); g.fillStyle = "#3d2616"; g.fillRect(232, 58, 48, 128);
      [70, 370].forEach(function (vx) { g.fillStyle = "#2e5e7a"; g.fillRect(vx, 60, 76, 62); g.fillStyle = "#f6cf6a"; g.fillRect(vx + 6, 66, 64, 50); g.fillStyle = "#6a4326"; g.fillRect(vx + 35, 60, 6, 62); g.fillRect(vx, 88, 76, 6); });
      var frente = new T.MeshLambertMaterial({ map: FX.texDe(c) }), pared = this.mat("#e6dcc6");
      var cuerpo = new T.Mesh(new T.BoxGeometry(8, 3, 5), [pared, pared, pared, pared, frente, pared]);
      cuerpo.position.set(x, 1.5, z); cuerpo.castShadow = cuerpo.receiveShadow = true; this.escena.add(cuerpo);
      /* de noche las ventanas están prendidas y la galería tiene su luz */
      if (pal.luces || !pal.sol) {
        [-2.31, 2.37].forEach(function (dx) { var v = new T.Mesh(new T.PlaneGeometry(1.0, 0.78), new T.MeshBasicMaterial({ color: col("#ffd36a") })); v.position.set(x + dx, 1.58, z + 2.52); self.escena.add(v); });
        var lg = new T.PointLight(col("#ffcf8a"), 12, 11); lg.position.set(x, 2.3, z + 4); this.escena.add(lg);
      }
      var chapa = this.mat(pal.chapa);
      [-1, 1].forEach(function (s) { var t = self.caja(8.6, 0.12, 3.2, chapa, x, 3.55, z + s * 1.35); t.rotation.x = s * 0.38; });
      /* la galería */
      this.caja(8.6, 0.1, 2, chapa, x, 2.75, z + 3.4).rotation.x = 0.12;
      [-4, 0, 4].forEach(function (dx) { self.caja(0.14, 2.7, 0.14, self.mat("#6a4326"), x + dx, 1.35, z + 4.3); });
      /* la antena de la tele */
      var fierro = this.mat("#8b8f94");
      this.caja(0.06, 2.6, 0.06, fierro, x + 3, 5, z);
      [0, 0.35, 0.7].forEach(function (dy, i) { self.caja(1.2 - i * 0.25, 0.04, 0.04, fierro, x + 3, 6.1 - dy, z); });
      this.obstaculos.push([x, z, 4.6], [x - 3, z + 1, 3], [x + 3, z + 1, 3]);
      /* el caldén, con la reposera y la radio a su sombra */
      FX.imagen("calden", function (img) {
        if (self.muerto) return;
        var s = new T.Sprite(new T.SpriteMaterial({ map: FX.texDe(img), alphaTest: 0.35, color: pal.tinte_ilustrado ? col(pal.tinte_ilustrado) : col("#ffffff") }));
        s.center.set(0.5, 0.02); s.position.set(-24.5, 0, -1.5); s.scale.set(9 * img.width / img.height, 9, 1); self.escena.add(s);
        [[-34, -14, 11], [30, -16, 12], [36, 2, 10], [-40, 14, 12], [12, -26, 11], [-12, -27, 10], [44, -20, 13]].forEach(function (q) {
          var s2 = new T.Sprite(s.material); s2.center.set(0.5, 0.02); s2.position.set(q[0], 0, q[1]); s2.scale.set(q[2] * img.width / img.height, q[2], 1); self.escena.add(s2);
        });
      });
      var lona = this.mat("#d9622b");
      this.caja(0.7, 0.06, 1.3, lona, -21.6, 0.42, 1.2).rotation.x = -0.25;
      this.caja(0.7, 0.8, 0.06, lona, -21.6, 0.85, 0.5).rotation.x = -0.35;
      this.caja(0.5, 0.5, 0.5, this.mat("#6a4326"), -20.4, 0.25, 0.4);
      this.caja(0.42, 0.26, 0.16, this.mat("#2a2a2e"), -20.4, 0.63, 0.4);
      this.caja(0.03, 0.5, 0.03, fierro, -20.25, 1, 0.4).rotation.z = -0.3;
      /* el perro, echado en la galería: mueve la cola */
      var perro = new T.Group(), pelo = MU.toon("#b98a4e");
      MU.pieza(new T.BoxGeometry(0.34, 0.3, 0.7), pelo, perro, 0, 0.3, 0);
      MU.pieza(new T.BoxGeometry(0.3, 0.28, 0.32), pelo, perro, 0, 0.5, 0.42);
      MU.pieza(new T.BoxGeometry(0.16, 0.12, 0.18), MU.toon("#7a5630"), perro, 0, 0.45, 0.62, 0.012);
      [-1, 1].forEach(function (s) { MU.pieza(new T.BoxGeometry(0.08, 0.16, 0.1), MU.toon("#7a5630"), perro, s * 0.13, 0.68, 0.36, 0.01); });
      var cola = new T.Group(); cola.position.set(0, 0.42, -0.35); perro.add(cola);
      MU.pieza(new T.BoxGeometry(0.07, 0.07, 0.34), pelo, cola, 0, 0.08, -0.14, 0.01).rotation.x = 0.6;
      perro.position.set(-14.6, 0, -0.6); perro.rotation.y = 0.5; this.escena.add(perro);
      this.vivos.push(function (t) { cola.rotation.y = Math.sin(t * 9) * 0.7; });
    },

    /* ── la cancha del club: arco, paredón, conos, alambrado y el Profe ── */
    club: function () {
      var self = this, blanco = this.mat("#f6f4ee"), madera = this.mat("#8a6a48");
      /* el arco, al fondo */
      [[-2.5, 0], [2.5, 0]].forEach(function (q) { self.caja(0.12, 2.1, 0.12, blanco, q[0], 1.05, -21.6); });
      this.caja(5.12, 0.12, 0.12, blanco, 0, 2.1, -21.6);
      var red = new T.Mesh(new T.PlaneGeometry(5, 2, 14, 6), new T.MeshBasicMaterial({ color: col("#eef3f6"), wireframe: true, transparent: true, opacity: 0.55 }));
      red.position.set(0, 1, -22.6); this.escena.add(red);
      /* el paredón del pase, con el blanco pintado */
      var c = FX.lienzo(256, 128), g = c.getContext("2d");
      g.fillStyle = "#d9c9a8"; g.fillRect(0, 0, 256, 128);
      for (var i = 0; i < 40; i++) { g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect(Math.floor(this.r() * 8) * 32, Math.floor(this.r() * 8) * 16, 32, 16); }
      g.strokeStyle = "#b0124f"; g.lineWidth = 7; g.beginPath(); g.arc(128, 66, 36, 0, 6.3); g.stroke(); g.beginPath(); g.arc(128, 66, 14, 0, 6.3); g.stroke();
      var muro = new T.Mesh(new T.BoxGeometry(0.35, 2.4, 5), [new T.MeshLambertMaterial({ map: FX.texDe(c) }), this.mat("#cdbd9c"), this.mat("#cdbd9c"), this.mat("#cdbd9c"), this.mat("#cdbd9c"), this.mat("#cdbd9c")]);
      muro.position.set(-10.4, 1.2, -12.5); muro.castShadow = true; this.escena.add(muro);
      /* los conos de la gambeta */
      var cono = this.mat("#e8642c");
      [[5.2, -14.2], [6.4, -13.1], [7.6, -14], [8.6, -12.6], [6.2, -11.3]].forEach(function (q) {
        var m = new T.Mesh(new T.ConeGeometry(0.2, 0.5, 8), cono); m.position.set(q[0], 0.25, q[1]); m.castShadow = true; self.escena.add(m);
      });
      /* pelotas sueltas */
      var cuero = this.mat("#f1ede2");
      /* se patean al pasarles por encima (tick) */
      this.pelotas = [[0.6, -15.4], [-1.4, -17.2], [-6.4, -12], [1.8, -18.5]].map(function (q) { var m = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), cuero); m.position.set(q[0], 0.2, q[1]); m.castShadow = true; self.escena.add(m); return { m: m, x0: q[0], z0: q[1], vx: 0, vz: 0 }; });
      this.goles = 0; this.gol = null;
      /* con quién se puede hablar, y desde qué distancia */
      this.gente.push({ id: "profe", x: 4.4, z: -18.6, alto: 2.0, r: 4.2 }, { id: "chico", x: -3.4, z: -17.4, alto: 1.6, r: 3.6 });
      /* el alambrado, con la entrada al frente */
      var pts = [], x, z;
      for (x = -11; x <= 11; x += 2) { pts.push([x, -23]); if (Math.abs(x) > 2) pts.push([x, -7.2]); }
      for (z = -21; z < -8; z += 2) { pts.push([-11, z]); pts.push([11, z]); }
      var im = new T.InstancedMesh(new T.BoxGeometry(0.1, 1.3, 0.1), madera, pts.length), m4 = new T.Matrix4();
      pts.forEach(function (p, n) { m4.makeTranslation(p[0], 0.65, p[1]); im.setMatrixAt(n, m4); }); im.castShadow = true; this.escena.add(im);
      var hilos = [];
      [0.5, 0.9, 1.25].forEach(function (y) { [[-11, -23, 11, -23], [-11, -23, -11, -7.2], [11, -23, 11, -7.2], [-11, -7.2, -3, -7.2], [3, -7.2, 11, -7.2]].forEach(function (s) { hilos.push(s[0], y, s[1], s[2], y, s[3]); }); });
      var gl = new T.BufferGeometry(); gl.setAttribute("position", new T.Float32BufferAttribute(hilos, 3));
      this.escena.add(new T.LineSegments(gl, new T.LineBasicMaterial({ color: col("#4a4a44") })));
      /* la entrada, y el cartel del club atrás del arco (arriba de la entrada
         tapaba a tu jugador cuando la cámara entra a la cancha) */
      this.caja(0.22, 1.7, 0.22, madera, -3, 0.85, -7.2); this.caja(0.22, 1.7, 0.22, madera, 3, 0.85, -7.2);
      /* el cartel lleva el nombre de tu club (sin "El", "La" ni "Club" adelante, que no entran) */
      var nombreClub = String(this.o.club || "CLUB").toUpperCase().replace(/^(EL|LA|LOS|LAS|CLUB)\s+/, "");
      var ch = this.chapa(nombreClub, 5.6, 1.1, "#0a3a22", "#f6c11d"); ch.position.set(0, 3.5, -23.6);
      this.caja(0.16, 4, 0.16, madera, -2.6, 2, -23.7); this.caja(0.16, 4, 0.16, madera, 2.6, 2, -23.7); this.escena.add(ch);
      this.obstaculos.push([-10.4, -12.5, 1.3], [-10.4, -14, 1.3], [-10.4, -11, 1.3]);
      /* en la cancha hay gente: el Profe mirando, con la gorra, y uno de la
         categoría de abajo que le pega al arco una y otra vez */
      var profe = MU.crear({ piel: "#d9a57c", pelo: "#b9b6ad", corte: "rapado", camiseta: "#2e5e7a", pantalon: "#1d2a3a", largo: true, medias: "#1d2a3a", gorra: "#2e5e7a" });
      profe.scale.setScalar(0.9); profe.position.set(4.4, 0, -18.6); profe.rotation.y = -0.9; this.escena.add(profe); this.sombra(4.4, -18.6, 0.5);
      var chico = MU.crear({ piel: "#c98f63", pelo: "#2a1c12", corte: "flequillo", camiseta: "#f6f4ee", pantalon: "#1d1a18", medias: "#f6f4ee" });
      chico.scale.setScalar(0.72); chico.position.set(-3.4, 0, -17.4); chico.rotation.y = Math.PI * 0.92; this.escena.add(chico); this.sombra(-3.4, -17.4, 0.4);
      [profe, chico].forEach(function (m) { m.traverse(function (q) { if (q.isMesh) q.castShadow = true; }); });
      var pelotaC = new T.Mesh(new T.SphereGeometry(0.17, 10, 8), cuero); pelotaC.castShadow = true; this.escena.add(pelotaC);
      this.obstaculos.push([4.4, -18.6, 0.6], [-3.4, -17.4, 0.6]);
      this.vivos.push(function (t) {
        MU.posar(profe, "quieto", t); MU.posar(chico, "patea", t);
        /* la pelota sale cuando la pierna pega (a 0,55 del ciclo de 1,2 s) y vuelve sola */
        var f = (t % 1.2) / 1.2, v = f < 0.55 ? 0 : (f - 0.55) / 0.45;
        pelotaC.position.set(-3.3 + v * 2.2, 0.17 + Math.sin(v * Math.PI) * 1.1, -17.9 - v * 3.6);
      });
    },

    /* ── el patio del asado: parrilla, mesa, la barra y la guirnalda ── */
    patio: function () {
      var self = this, x = 17, z = -6, madera = this.mat("#6a4326"), ladrillo = this.mat("#a5512f");
      /* la medianera de fondo y la parrilla */
      this.caja(11, 2.2, 0.3, this.mat("#d9c9a8"), x, 1.1, z - 3.2);
      this.caja(1.6, 1, 0.9, ladrillo, x - 3.4, 0.5, z - 2.5); this.caja(1.6, 0.06, 0.9, this.mat("#2a2a2e"), x - 3.4, 1.06, z - 2.5);
      this.caja(0.5, 2.2, 0.5, ladrillo, x - 3.4, 2.1, z - 2.9);
      var cb = FX.lienzo(64, 64), gb = cb.getContext("2d"), rg = gb.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, "rgba(255,190,90,1)"); rg.addColorStop(0.4, "rgba(255,120,40,.5)"); rg.addColorStop(1, "rgba(255,120,40,0)");
      gb.fillStyle = rg; gb.fillRect(0, 0, 64, 64);
      var brasa = new T.Sprite(new T.SpriteMaterial({ map: FX.texDe(cb), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      brasa.position.set(x - 3.4, 1.2, z - 2.4); brasa.scale.set(2.2, 1.6, 1); this.escena.add(brasa);
      /* el humo: unas volutas que suben y se abren */
      var hc = FX.lienzo(32, 32), hg = hc.getContext("2d"), rh = hg.createRadialGradient(16, 16, 0, 16, 16, 16);
      rh.addColorStop(0, "rgba(235,235,235,.55)"); rh.addColorStop(1, "rgba(235,235,235,0)"); hg.fillStyle = rh; hg.fillRect(0, 0, 32, 32);
      var humoMat = new T.SpriteMaterial({ map: FX.texDe(hc), transparent: true, depthWrite: false }), humos = [];
      for (var i = 0; i < 7; i++) { var h = new T.Sprite(humoMat); this.escena.add(h); humos.push(h); }
      this.vivos.push(function (t) {
        brasa.material.opacity = 0.75 + Math.sin(t * 9) * 0.2;
        humos.forEach(function (h, n) { var f = ((t * 0.22 + n / 7) % 1); h.position.set(x - 3.4 + Math.sin(t * 0.8 + n) * 0.3 + f * 1.4, 3.3 + f * 4.5, z - 2.9); h.scale.setScalar(0.7 + f * 2.2); });
      });
      /* la mesa con sus bancos */
      this.caja(2.6, 0.1, 1.2, madera, x + 0.8, 0.8, z + 0.2); [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]].forEach(function (q) { self.caja(0.1, 0.8, 0.1, madera, x + 0.8 + q[0], 0.4, z + 0.2 + q[1]); });
      this.caja(2.6, 0.08, 0.35, madera, x + 0.8, 0.46, z - 0.8); this.caja(0.5, 0.08, 0.35, madera, x - 1.3, 0.46, z + 0.9);
      this.obstaculos.push([x + 0.8, z + 0.2, 1.7], [x - 3.4, z - 2.5, 1.3]);
      this.gente.push({ id: "barra", x: x + 0.8, z: z - 0.8, alto: 2.3, r: 6.2 });
      /* la barra (nov 2026, auditoría: eran tres pictogramas negros, como de
         cartel de baño): tres de la barra modelados con muneco3d.js, que se
         mueven. Uno sentado, uno con la guitarra y uno parado con la gorra */
      [
        { o: { piel: "#c98f63", pelo: "#2a1c12", corte: "rulos", camiseta: "#b0124f", pantalon: "#2a3a5a", largo: true, medias: "#2a3a5a" }, x: x + 0.05, z: z - 0.8, ry: 0.15, est: "sentado" },
        { o: { piel: "#e9b58c", pelo: "#8a4a1e", corte: "melena", camiseta: "#f6c11d", pantalon: "#3d2616", largo: true, medias: "#3d2616" }, x: x + 1.55, z: z - 0.8, ry: -0.25, est: "toca", guitarra: true },
        { o: { piel: "#8a5a3c", pelo: "#1c1613", corte: "rapado", camiseta: "#f6f4ee", pantalon: "#2e5e7a", largo: true, medias: "#2e5e7a", gorra: "#2e5e7a" }, x: x - 1.6, z: z + 0.5, ry: 0.9, est: "quieto" }
      ].forEach(function (a, n) {
        var m = MU.crear(a.o); m.scale.setScalar(0.88); m.position.set(a.x, 0, a.z); m.rotation.y = a.ry;
        m.traverse(function (q) { if (q.isMesh) q.castShadow = true; });
        if (a.guitarra) {
          var gt = new T.Group(), caja = MU.toon("#b5651d");
          MU.pieza(new T.CylinderGeometry(0.2, 0.2, 0.09, 14), caja, gt, 0, 0, 0).rotation.x = Math.PI / 2;
          MU.pieza(new T.CylinderGeometry(0.15, 0.15, 0.09, 12), caja, gt, 0.22, 0.03, 0).rotation.x = Math.PI / 2;
          MU.pieza(new T.CylinderGeometry(0.06, 0.06, 0.1, 10), MU.toon("#2a1c12"), gt, 0.05, 0.01, 0.01).rotation.x = Math.PI / 2;
          MU.pieza(new T.BoxGeometry(0.62, 0.05, 0.04), MU.toon("#3d2616"), gt, 0.62, 0.06, 0);
          gt.position.set(-0.04, 0.2, 0.27); gt.rotation.z = 0.32; m.userData.j.torso.add(gt);
        }
        self.escena.add(m); self.sombra(a.x, a.z, 0.5);
        self.vivos.push(function (t) { MU.posar(m, a.est, t + n * 1.7); });
      });
      /* la guirnalda de lamparitas */
      this.caja(0.1, 3.2, 0.1, madera, x - 5, 1.6, z + 2.6); this.caja(0.1, 3.2, 0.1, madera, x + 5, 1.6, z + 2.6);
      var foco = new T.MeshBasicMaterial({ color: col("#ffe9a8") }), tonos = ["#ffe9a8", "#ff9d5c", "#8fd3ff", "#ffe9a8"];
      for (i = 0; i <= 16; i++) { var b = new T.Mesh(new T.SphereGeometry(0.1, 6, 5), i % 2 ? foco : new T.MeshBasicMaterial({ color: col(tonos[i % 4]) })); b.position.set(x - 5 + i * 0.625, 3.1 - Math.sin(i / 16 * Math.PI) * 0.7, z + 2.6); this.escena.add(b); }
      var luz = new T.PointLight(col("#ffcf8a"), 14, 14); luz.position.set(x, 2.6, z + 1.5); this.escena.add(luz);
    },

    /* ── la calle: la chata, el colectivo, los postes y los carteles ── */
    calle: function () {
      var self = this, pal = this.pal, negro = this.mat("#1d1a18"), vidrio = this.mat("#9fd0f2");
      function ruedas(g, lista, radio) { lista.forEach(function (q) { var r = new T.Mesh(new T.CylinderGeometry(radio, radio, 0.3, 12), negro); r.rotation.x = Math.PI / 2; r.position.set(q[0], radio, q[1]); r.castShadow = true; g.add(r); }); }
      /* la chata: cabina, caja y dos faros */
      var chata = new T.Group(), celeste = this.mat("#3f7fa6");
      this.caja(4.4, 0.7, 1.9, celeste, 0, 0.85, 0, chata); this.caja(1.6, 0.8, 1.8, celeste, -0.5, 1.6, 0, chata);
      this.caja(1.3, 0.55, 1.82, vidrio, -0.5, 1.62, 0, chata); this.caja(1.9, 0.5, 1.7, this.mat("#2a5674"), 1.2, 1.3, 0, chata).material.side = T.DoubleSide;
      this.caja(0.12, 0.2, 1.9, this.mat("#d8d8d8"), -2.25, 0.7, 0, chata);
      ruedas(chata, [[-1.4, 0.95], [-1.4, -0.95], [1.4, 0.95], [1.4, -0.95]], 0.42);
      /* nov 2026, auditoría: la chata y el colectivo estaban entre la cámara
         y tu jugador y lo tapaban. Van del lado de allá de donde te parás */
      chata.position.set(-28.4, 0, 3.6); chata.rotation.y = 0.12; this.escena.add(chata);
      this.obstaculos.push([-29.6, 3.6, 1.5], [-27.4, 3.6, 1.5]);
      /* el colectivo: carrocería de dos colores, ventanillas y el cartel del destino */
      var bondi = new T.Group(), crema = this.mat("#f1e7cf"), rojo = this.mat("#b0124f");
      this.caja(8, 1.1, 2.4, rojo, 0, 1.05, 0, bondi); this.caja(8, 1.3, 2.4, crema, 0, 2.25, 0, bondi); this.caja(8.1, 0.14, 2.46, this.mat("#f6c11d"), 0, 1.62, 0, bondi);
      for (var i = 0; i < 6; i++) this.caja(0.95, 0.8, 2.44, vidrio, -3.1 + i * 1.2, 2.3, 0, bondi);
      this.caja(0.1, 1, 2.1, vidrio, 4, 2.2, 0, bondi);
      var dest = this.chapa("A LA CANCHA", 2.2, 0.42, "#1d1a18", "#f6c11d"); dest.position.set(4.06, 2.75, 0); dest.rotation.y = Math.PI / 2; bondi.add(dest);
      var dest2 = this.chapa("A LA CANCHA", 3.4, 0.5, "#1d1a18", "#f6c11d"); dest2.position.set(0, 2.72, 1.23); bondi.add(dest2);
      this.caja(0.9, 1.7, 0.06, this.mat("#3d2616"), 2.9, 1.35, 1.22, bondi);
      ruedas(bondi, [[-2.6, 1.15], [-2.6, -1.15], [2.6, 1.15], [2.6, -1.15]], 0.52);
      bondi.position.set(BONDI_X, 0, 5.1); this.escena.add(bondi); this.bondi = bondi;
      this.obstaculos.push([BONDI_X - 2.5, 5.1, 1.7], [BONDI_X, 5.1, 1.7], [BONDI_X + 2.5, 5.1, 1.7]);
      /* la parada */
      this.caja(0.12, 3, 0.12, this.mat("#8b8f94"), 29.8, 1.5, 3.3);
      var c2 = this.chapa("PARADA", 1.8, 0.7, "#2e5e7a", "#f6efdc"); c2.position.set(29.8, 2.8, 3.35); this.escena.add(c2);
      /* los postes de la luz, con su cable, por detrás del club */
      var madera = this.mat("#5a3d24"), cable = [];
      for (var x = -42; x <= 42; x += 14) {
        this.caja(0.2, 6.4, 0.2, madera, x + 11, 3.2, -26); this.caja(1.6, 0.12, 0.12, madera, x + 11, 6, -26);
        if (x < 42) for (var k = 0; k < 8; k++) { var a = k / 8, b2 = (k + 1) / 8; cable.push(x + 11 + a * 14, 6 - Math.sin(a * Math.PI) * 0.7, -26, x + 11 + b2 * 14, 6 - Math.sin(b2 * Math.PI) * 0.7, -26); }
      }
      /* los faroles de la calle: de día apagados, de noche alumbran */
      var prendido = !!(pal.luces || !pal.sol), fierroF = this.mat("#3a3d42");
      [-9.5, 9.5, 31].forEach(function (fx) {
        self.caja(0.14, 4.4, 0.14, fierroF, fx, 2.2, 3.3); self.caja(0.9, 0.1, 0.1, fierroF, fx, 4.35, 3.7);
        var foco = new T.Mesh(new T.SphereGeometry(0.2, 8, 6), new T.MeshBasicMaterial({ color: col(prendido ? "#ffe9a8" : "#b9b6a8") })); foco.position.set(fx, 4.2, 4.1); self.escena.add(foco);
        self.obstaculos.push([fx, 3.3, 0.5]);
        if (prendido) { var f = new T.PointLight(col("#ffe1a8"), 22, 15); f.position.set(fx, 4, 4.4); self.escena.add(f); }
      });
      var gc = new T.BufferGeometry(); gc.setAttribute("position", new T.Float32BufferAttribute(cable, 3));
      this.escena.add(new T.LineSegments(gc, new T.LineBasicMaterial({ color: col("#1d1a18") })));
      /* la ropa colgada al lado de casa: flamea con el viento */
      this.caja(0.1, 2.2, 0.1, madera, -12.4, 1.1, -1.4); this.caja(0.1, 2.2, 0.1, madera, -9.2, 1.1, -1.4);
      ["#6ec3ec", "#f6f4ee", "#b0124f"].forEach(function (cc, n) {
        var p = new T.Mesh(new T.PlaneGeometry(0.8, 0.9, 6, 3), FX.conViento(new T.MeshLambertMaterial({ color: col(cc), side: T.DoubleSide }), "tela", 0.16));
        p.position.set(-11.8 + n * 1, 1.6, -1.4); p.rotation.y = 0.2; p.castShadow = true; self.escena.add(p);
      });
    },

    /* ── lo que le da vida al barrio (nov 2026, auditoría: la calle era un
       plano liso y no pasaba nada): el cerco con flores, la bici, las
       gallinas, los pájaros y los banderines de la entrada del club ── */
    vida: function () {
      var self = this, r = this.r, E = this.escena, m4 = new T.Matrix4(), i, x;
      /* el cerco de palitos de la casa, con el paso del sendero */
      var palos = [];
      for (x = -23.4; x <= -11.4; x += 0.42) if (Math.abs(x + 20.5) > 1.15) palos.push(x);
      var cerco = new T.InstancedMesh(new T.BoxGeometry(0.13, 0.85, 0.05), this.mat("#f1ece0"), palos.length);
      palos.forEach(function (px, n) { m4.makeTranslation(px, 0.42 + (n % 2) * 0.05, 3.05); cerco.setMatrixAt(n, m4); }); cerco.castShadow = true; E.add(cerco);
      this.caja(1.75, 0.07, 0.04, this.mat("#e2dccb"), -22.55, 0.55, 3.0); this.caja(7.9, 0.07, 0.04, this.mat("#e2dccb"), -15.35, 0.55, 3.0);
      /* las flores: al pie del cerco, contra la pared de la casa y en la medianera del patio */
      var tonos = ["#f6c11d", "#b0124f", "#f6f4ee", "#ff9d5c", "#8fd3ff"], lug = [];
      for (i = 0; i < 70; i++) { x = -23.2 + r() * 11.6; if (Math.abs(x + 20.5) > 1.3) lug.push([x, 2.55 + r() * 0.3, 0.22 + r() * 0.2]); }
      for (i = 0; i < 40; i++) { x = -20.8 + r() * 7.6; if (Math.abs(x + 17) > 0.9) lug.push([x, -0.75 + r() * 0.35, 0.2 + r() * 0.22]); }
      for (i = 0; i < 26; i++) lug.push([12.2 + r() * 9.6, -8.6 + r() * 0.3, 0.2 + r() * 0.2]);
      var flor = new T.InstancedMesh(new T.SphereGeometry(0.1, 6, 5), new T.MeshLambertMaterial({ color: 0xffffff }), lug.length);
      lug.forEach(function (l, n) { m4.makeTranslation(l[0], l[2], l[1]); flor.setMatrixAt(n, m4); flor.setColorAt(n, col(tonos[Math.floor(r() * tonos.length)])); });
      E.add(flor);
      E.add(FX.matas(lug.map(function (l) { return [l[0], l[1], l[2] * 1.1]; }), [self.pal.pasto[0], self.pal.pasto[1]], r));
      /* la bici, apoyada en el poste de la galería */
      var bici = new T.Group(), fierro = this.mat("#b0124f"), goma = this.mat("#1d1a18");
      [-0.55, 0.55].forEach(function (dx) { var rueda = new T.Mesh(new T.TorusGeometry(0.34, 0.035, 6, 18), goma); rueda.position.set(dx, 0.37, 0); rueda.castShadow = true; bici.add(rueda); });
      [[0, 0.62, 1.05, 0.05, 0], [-0.25, 0.5, 0.62, 0.05, 0.9], [0.28, 0.5, 0.66, 0.05, -0.95], [0.5, 0.72, 0.05, 0.5, 0]].forEach(function (q) { var b = self.caja(q[2], q[3], 0.05, fierro, q[0], q[1], 0, bici); b.rotation.z = q[4]; });
      this.caja(0.3, 0.06, 0.14, goma, -0.3, 0.85, 0, bici); this.caja(0.05, 0.05, 0.5, goma, 0.5, 0.98, 0, bici);
      bici.position.set(-12.6, 0, -0.9); bici.rotation.set(0, 0.5, 0.16); E.add(bici);
      /* las gallinas, que picotean al lado del cerco */
      [[-13.2, 4.1, 0.6, "#f6f4ee"], [-12.3, 3.6, 2.4, "#b98a4e"], [-14.1, 3.5, 4.4, "#3d2616"]].forEach(function (q, n) {
        var ga = new T.Group(), pluma = MU.toon(q[3]);
        var cuerpo = MU.pieza(new T.SphereGeometry(0.2, 8, 6), pluma, ga, 0, 0.3, 0); cuerpo.scale.set(0.9, 0.85, 1.25);
        MU.pieza(new T.ConeGeometry(0.1, 0.28, 5), pluma, ga, 0, 0.44, -0.26).rotation.x = -0.9;
        var cuello = new T.Group(); cuello.position.set(0, 0.36, 0.2); ga.add(cuello);
        MU.pieza(new T.SphereGeometry(0.1, 7, 6), pluma, cuello, 0, 0.2, 0.04);
        MU.pieza(new T.ConeGeometry(0.035, 0.1, 4), MU.toon("#f6c11d"), cuello, 0, 0.19, 0.16, 0.006).rotation.x = 1.57;
        MU.pieza(new T.BoxGeometry(0.03, 0.09, 0.08), MU.toon("#c62a2a"), cuello, 0, 0.32, 0.04, 0.006);
        [-0.07, 0.07].forEach(function (dx) { MU.pieza(new T.BoxGeometry(0.025, 0.16, 0.025), MU.toon("#f6c11d"), ga, dx, 0.08, 0, 0.004); });
        ga.position.set(q[0], 0, q[1]); ga.rotation.y = q[2]; E.add(ga);
        var x0 = q[0], z0 = q[1];
        self.vivos.push(function (t) {
          var f = (t * 0.6 + n * 0.37) % 1, pica = f < 0.35 ? Math.abs(Math.sin(f / 0.35 * Math.PI * 3)) : 0;
          cuello.rotation.x = pica * 1.25;
          ga.position.x = x0 + Math.sin(t * 0.23 + n * 2) * 0.7; ga.position.z = z0 + Math.cos(t * 0.19 + n) * 0.35;
          ga.rotation.y = q[2] + Math.sin(t * 0.23 + n * 2) * 0.9;
        });
      });
      /* los pájaros: una bandada chica que da vueltas arriba */
      var ala = new T.BufferGeometry();
      ala.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 0.55, 0.04, -0.16, 0.5, 0.02, 0.12], 3)); ala.computeVertexNormals();
      var negro = new T.MeshBasicMaterial({ color: col("#20242c"), side: T.DoubleSide, fog: false });
      for (i = 0; i < 7; i++) (function (n) {
        var pj = new T.Group(), a1 = new T.Mesh(ala, negro), a2 = new T.Mesh(ala, negro); a2.scale.x = -1; pj.add(a1); pj.add(a2); E.add(pj);
        var fase = n * 0.9, radio = 16 + n * 2.2, alto = 13 + (n % 3) * 1.6;
        self.vivos.push(function (t) {
          var a = t * 0.16 + fase * 0.22;
          pj.position.set(Math.cos(a) * radio + 4, alto + Math.sin(t * 0.7 + fase) * 0.6, Math.sin(a) * radio * 0.55 - 16);
          pj.rotation.y = -a; a1.rotation.z = Math.sin(t * 7 + fase) * 0.6; a2.rotation.z = -a1.rotation.z;
        });
      })(i);
      /* los banderines de la entrada del club */
      this.caja(0.1, 1.5, 0.1, this.mat("#8a6a48"), -3, 2.4, -7.2); this.caja(0.1, 1.5, 0.1, this.mat("#8a6a48"), 3, 2.4, -7.2);
      var tri = new T.BufferGeometry(); tri.setAttribute("position", new T.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0], 3));
      tri.computeVertexNormals();
      ["#6ec3ec", "#f6f4ee"].forEach(function (cc, par) {
        var mat = new T.MeshLambertMaterial({ color: col(cc), side: T.DoubleSide });
        for (var n = par; n < 15; n += 2) (function (n) {
          var bd = new T.Mesh(tri, mat), u = n / 14; bd.position.set(-3 + u * 6, 3.1 - Math.sin(u * Math.PI) * 0.45, -7.2); E.add(bd);
          self.vivos.push(function (t) { bd.rotation.x = Math.sin(t * 3 + n * 0.8) * 0.35; });
        })(n);
      });
      var hilo = [];
      for (i = 0; i < 14; i++) { var u0 = i / 14, u1 = (i + 1) / 14; hilo.push(-3 + u0 * 6, 3.1 - Math.sin(u0 * Math.PI) * 0.45, -7.2, -3 + u1 * 6, 3.1 - Math.sin(u1 * Math.PI) * 0.45, -7.2); }
      var gh = new T.BufferGeometry(); gh.setAttribute("position", new T.Float32BufferAttribute(hilo, 3));
      E.add(new T.LineSegments(gh, new T.LineBasicMaterial({ color: col("#1d1a18") })));
      /* el cartel de ruta con tu localidad, a la entrada de la calle */
      if (this.o.pueblo) {
        var ruta = this.chapa(String(this.o.pueblo).toUpperCase(), 3.6, 0.9, "#1f6b3a", "#f6f4ee"); ruta.position.set(-33.5, 2.5, 2.6); ruta.rotation.y = 0.35; E.add(ruta);
        [-1.5, 1.5].forEach(function (dx) { self.caja(0.1, 2.9, 0.1, self.mat("#8b8f94"), -33.5 + dx * Math.cos(0.35), 1.45, 2.6 - dx * Math.sin(0.35)); });
      }
      /* el banco de la parada */
      var liston = this.mat("#6a4326");
      this.caja(1.9, 0.08, 0.5, liston, 27.6, 0.5, 2.9); this.caja(1.9, 0.5, 0.07, liston, 27.6, 0.85, 2.65);
      [-0.8, 0.8].forEach(function (dx) { self.caja(0.08, 0.5, 0.45, self.mat("#3a3a3e"), 27.6 + dx, 0.25, 2.9); });
    },

    lejos: function () {
      this.molino(-38, -24); this.molino(40, -10);
      /* dos casas del fondo, para que la calle no quede sola */
      var self = this;
      [[-34, -6, "#d8cdb4"], [34, -8, "#e8d9b0"], [-4, -34, "#e6dcc6"]].forEach(function (q) {
        self.caja(7, 2.8, 5, self.mat(q[2]), q[0], 1.4, q[1]);
        self.caja(7.6, 0.14, 5.6, self.mat(self.pal.chapa), q[0], 3, q[1]).rotation.z = 0.08;
        self.obstaculos.push([q[0], q[1], 4.4]);
      });
    },

    /* ── los carteles que flotan y el anillo de cada lugar ── */
    marcas: function () {
      var self = this;
      ZONAS.forEach(function (z) {
        var c = FX.lienzo(256, 64), g = c.getContext("2d");
        var sp = new T.Sprite(new T.SpriteMaterial({ map: FX.texDe(c), transparent: true, depthTest: false, fog: false }));
        sp.position.set(z.x, 3.5, z.z); sp.scale.set(3.6, 0.9, 1); sp.renderOrder = 5; self.escena.add(sp);
        var anillo = new T.Mesh(new T.RingGeometry(z.r - 0.28, z.r, 40), new T.MeshBasicMaterial({ color: col("#f6c11d"), transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false }));
        anillo.rotation.x = -Math.PI / 2; anillo.position.set(z.x, 0.05, z.z); self.escena.add(anillo);
        /* el rombo de lo elegido: forma, no solo color */
        var rombo = new T.Mesh(new T.OctahedronGeometry(0.45), new T.MeshBasicMaterial({ color: col("#7ee08a") }));
        rombo.position.set(z.x, 4.9, z.z); rombo.visible = false; self.escena.add(rombo);
        self.anillos[z.k] = { z: z, anillo: anillo, cartel: sp, lienzo: c, g: g, rombo: rombo };
      });
      this.marcar(this.o.elegida || null);
    },
    pintarCartel: function (a, elegida) {
      var g = a.g, t = (elegida ? "✓ " : "") + a.z.cartel;
      g.clearRect(0, 0, 256, 64);
      g.fillStyle = elegida ? "#7ee08a" : (a.z.k === "jugar" ? "#f6c11d" : "#f6efdc");
      g.strokeStyle = "#0a1f13"; g.lineWidth = 5;
      g.beginPath(); g.roundRect(6, 8, 244, 48, 8); g.fill(); g.stroke();
      g.fillStyle = "#0a1f13"; g.font = fuente(26); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 128, 34, 226);
      a.cartel.material.map.needsUpdate = true;
    },
    marcar: function (clave) {
      this.elegida = clave;
      for (var k in this.anillos) { var a = this.anillos[k]; a.rombo.visible = k === clave; this.pintarCartel(a, k === clave); }
    },

    /* dónde toca el piso un punto de la pantalla (0..960, 0..540) */
    sueloEn: function (px, py) {
      this.rayo.setFromCamera(new T.Vector2(px / SW * 2 - 1, -(py / SH * 2 - 1)), this.cam);
      var p = new T.Vector3();
      return this.rayo.ray.intersectPlane(this.piso, p) ? p : null;
    },
    irA: function (x, z) {
      /* tocar cerca de un lugar lleva al lugar */
      var mejor = null;
      ZONAS.forEach(function (q) { var d = Math.hypot(q.x - x, q.z - z); if (d < q.r + 1.6 && (!mejor || d < mejor.d)) mejor = { d: d, q: q }; });
      this.destino = mejor ? { x: mejor.q.x, z: mejor.q.z } : { x: x, z: z };
    },

    /* un paso de tu jugador: dx, dz en pantalla (derecha, abajo) */
    mover: function (dx, dz, dt) {
      var p = this.pos, vel = 6.4, n = Math.hypot(dx, dz);
      if (n > 0.01) this.destino = null;
      else if (this.destino) {
        dx = this.destino.x - p.x; dz = this.destino.z - p.z; n = Math.hypot(dx, dz);
        if (n < 0.25) { this.destino = null; n = 0; }
      }
      this.andando = n > 0.01;
      if (!this.andando) return;
      p.x += dx / n * vel * dt; p.z += dz / n * vel * dt;
      this.mira = Math.atan2(dx, dz);
      p.x = Math.max(-31, Math.min(31, p.x)); p.z = Math.max(-22.4, Math.min(9.2, p.z));
      /* el alambrado del club: se entra por el portón */
      if (p.z < -6.6 && p.z > -7.8 && Math.abs(p.x) > 2.6 && Math.abs(p.x) < 11.4) p.z = this._zAntes > -7.2 ? -6.6 : -7.8;
      if (Math.abs(p.x) > 10.5 && Math.abs(p.x) < 11.5 && p.z < -7.2) p.x = (p.x > 0 ? 1 : -1) * (Math.abs(this._xAntes) > 11 ? 11.5 : 10.5);
      /* atrás de la casa y de la medianera del patio no se pasa: ahí tu dibujo
         quedaría parado encima del techo */
      var self = this;
      [[-17, 6.8, -2.3], [17, 5.9, -8.1]].forEach(function (c) {
        if (Math.abs(p.x - c[0]) < c[1] && p.z < c[2]) {
          if (self._xAntes != null && Math.abs(self._xAntes - c[0]) >= c[1]) p.x = c[0] + (self._xAntes > c[0] ? 1 : -1) * c[1];
          else p.z = c[2];
        }
      });
      this.obstaculos.forEach(function (o) { var ex = p.x - o[0], ez = p.z - o[1], d = Math.hypot(ex, ez); if (d < o[2] && d > 0.001) { p.x = o[0] + ex / d * o[2]; p.z = o[1] + ez / d * o[2]; } });
      this._xAntes = p.x; this._zAntes = p.z;
    },

    /* el colectivo sale: tu jugador ya subió */
    partir: function () { if (this.partida == null) { this.partida = this.t; this.jugador.visible = false; } },
    partio: function () { return this.partida != null && this.t - this.partida > 1.9; },

    /* avanza el mundo y devuelve la clave del lugar donde estás parado */
    tick: function (dt) {
      this.t += dt; FX.reloj.value = this.t;
      var t = this.t, p = this.pos, j = this.jugador, self = this;
      j.position.set(p.x, 0, p.z);
      var giro = this.mira - j.rotation.y; while (giro > Math.PI) giro -= Math.PI * 2; while (giro < -Math.PI) giro += Math.PI * 2;
      j.rotation.y += giro * Math.min(1, dt * 12);
      this.zona = null;
      ZONAS.forEach(function (q) { if (Math.hypot(q.x - p.x, q.z - p.z) < q.r) self.zona = q.k; });
      this.vivos.forEach(function (f) { f(t); });
      /* las pelotas sueltas: caminarles encima las patea para donde vas;
         rebotan en el alambrado y, si entran al arco, vuelven a su lugar */
      var andando = this.andando;
      this.pelotas.forEach(function (b) {
        var m = b.m.position;
        if (andando && Math.hypot(m.x - p.x, m.z - p.z) < 0.6) { b.vx = Math.sin(self.mira) * 11; b.vz = Math.cos(self.mira) * 11; }
        if (!b.vx && !b.vz) return;
        m.x += b.vx * dt; m.z += b.vz * dt;
        var roce = Math.pow(0.25, dt); b.vx *= roce; b.vz *= roce;
        b.m.rotation.x += b.vz * dt * 4; b.m.rotation.z -= b.vx * dt * 4;
        if (Math.abs(m.x) > 10.6) { m.x = (m.x > 0 ? 1 : -1) * 10.6; b.vx = -b.vx * 0.6; }
        if (m.z > -7.6) { m.z = -7.6; b.vz = -b.vz * 0.6; }
        if (m.z < -21.6 && Math.abs(m.x) < 2.4) { self.goles++; self.gol = t; m.set(b.x0, 0.2, b.z0); b.vx = b.vz = 0; }
        else if (m.z < -22.6) { m.z = -22.6; b.vz = -b.vz * 0.6; }
        if (Math.hypot(b.vx, b.vz) < 0.15) b.vx = b.vz = 0;
      });
      this.aspas.forEach(function (a) { a.rotation.z -= dt * 1.4; });
      for (var k in this.anillos) {
        var a = this.anillos[k], dentro = k === this.zona;
        a.anillo.material.opacity = dentro ? 0.95 : 0.45 + Math.sin(t * 3) * 0.15;
        a.anillo.scale.setScalar(dentro ? 1.06 : 1);
        a.cartel.position.y = 3.5 + Math.sin(t * 2 + a.z.x) * 0.12;
        /* de lejos el cartel se apaga: se encimaban unos con otros */
        var lejos = Math.hypot(a.z.x - p.x, a.z.z - p.z);
        a.cartel.material.opacity = dentro ? 1 : Math.max(0.28, Math.min(1, 1.5 - lejos / 16));
        a.rombo.rotation.y = t * 2; a.rombo.position.y = 4.9 + Math.sin(t * 3) * 0.15;
      }
      /* la cámara: detrás y arriba, llega suave; con el colectivo, lo sigue */
      var ox = p.x, oz = p.z;
      if (this.partida != null) { var f = t - this.partida; this.bondi.position.x = BONDI_X + f * f * 9; this.bondi.position.y = Math.abs(Math.sin(f * 14)) * 0.04; }
      var k2 = 1 - Math.pow(0.02, dt);
      this.camPos.x += (Math.max(-24, Math.min(24, ox)) - this.camPos.x) * k2;
      this.camPos.z += (oz + 9.5 - this.camPos.z) * k2;
      this.camPos.y = 5.2;
      this.cam.position.copy(this.camPos);
      this.cam.lookAt(this.camPos.x + (ox - this.camPos.x) * 0.5, 1.3, this.camPos.z - 9.5);
      this.cam.updateMatrixWorld();
      this.sol.target.position.set(this.camPos.x, 0, this.camPos.z - 14);
      this.sol.position.set(this.camPos.x - 18, 34, this.camPos.z + 4);
      return this.zona;
    },
    /* la sombra redonda al pie de una figura ilustrada */
    sombra: function (x, z, radio, suelta) {
      var m = new T.Mesh(new T.CircleGeometry(radio, 16), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.scale.y = 0.55; m.position.set(x, 0.03, z);
      if (!suelta) this.escena.add(m);
      return m;
    },
    /* ¿hay una pared, un techo o el colectivo entre la cámara y ese lugar? */
    tapado: function (x, z) {
      var self = this;
      if (!this.tapan) {
        this.tapan = [];
        this.escena.traverse(function (o) {
          var g = o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.type === "BoxGeometry" && o.geometry.parameters;
          if (g && g.width * g.height * g.depth > 2.5) self.tapan.push(o);
        });
      }
      var hasta = new T.Vector3(x, 1, z), dir = hasta.clone().sub(this.cam.position), largo = dir.length();
      this.rayo.set(this.cam.position, dir.normalize()); this.rayo.far = largo - 0.6;
      var toca = this.rayo.intersectObjects(this.tapan, false).length > 0;
      this.rayo.far = Infinity;
      return toca;
    },
    /* dónde cae en pantalla un punto del piso (0..1) y cuánto mide ahí una figura */
    pantalla: function (x, z, alto) {
      var a = new T.Vector3(x, 0, z).project(this.cam), b = new T.Vector3(x, alto, z).project(this.cam);
      return { x: (a.x + 1) / 2, y: (1 - a.y) / 2, alto: (b.y - a.y) / 2, ve: a.z > -1 && a.z < 1 };
    },
    dibujar: function () { this.lz.dibujar(this.escena, this.cam); },
    liberar: function () { this.muerto = true; this.lz.liberar(this.escena); }
  };

  window.PampaBarrio3D = { Barrio: Barrio, ZONAS: ZONAS, vivos: 0 };

  /* ======================================================================
     EL MIXIN DEL MASTER: la semana de cuatro cosas, en el barrio.
     ====================================================================== */
  var M = window.PampaMasterScene;
  if (!M) return;
  var P = M.prototype;
  var TECLAS = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"];
  var DIRECTAS = ["entrenar:tiro", "entrenar:pase", "entrenar:gambeta", "descansar", "ver_rival", "barra"];
  var FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };

  function enLista() { try { return window.localStorage.getItem(CLAVE_LISTA) === "1"; } catch (e) { return false; } }
  function ponerLista(v) { try { window.localStorage.setItem(CLAVE_LISTA, v ? "1" : "0"); } catch (e) { /* vale la sesión */ } }

  Object.assign(P, {

    usaBarrio3D() {
      var flags = (this.game.registry.get("balance") || {}).flags || {};
      return flags.cancha3d !== false && C3.prendida() && C3.hayWebGL() && !enLista() && !this._barrioRoto;
    },

    /* la clave de lo elegido, como la de las zonas */
    claveDeLaEleccion() {
      var el = window.PampaSemana.eleccionDeLaFecha(this.save);
      return el ? (el.id === "entrenar" ? "entrenar:" + el.que : el.id) : null;
    },

    /* el mundo del barrio: se arma una vez por fecha y se guarda mientras
       dure la escena (elegir algo repinta la vista: no se vuelve a armar) */
    abrirBarrio() {
      var fecha = this.save.temporada.fecha | 0, b = this._barrio;
      if (b && b.fecha === fecha && b.division === this.save.division) return b;
      this.soltarBarrio();
      var A = window.PampaAmbiente, data = this.game.registry.get("ambientes");
      var amb = A && data ? A.ambienteDe(this.save.division, data) : null;
      if (!amb || !amb.pal) return null;
      var look = this.lookGuardado ? this.lookGuardado() : null, mundo;
      try {
        mundo = new window.PampaBarrio3D.Barrio({
          pal: amb.pal, piezas: look && window.PampaAvatar ? window.PampaAvatar.resolver(look) : null,
          camiseta: this.colorDeTuCamiseta ? this.colorDeTuCamiseta() : null, numero: this.save.numero || 10,
          club: this.save.club, pueblo: this.save.pueblo,
          elegida: this.claveDeLaEleccion()
        });
      } catch (e) { console.error("[barrio3d] no se pudo armar: " + (e && e.message)); this._barrioRoto = true; return null; }
      if (this.textures.exists("barrio3d")) this.textures.remove("barrio3d");
      b = this._barrio = { mundo: mundo, tex: this.textures.addImage("barrio3d", mundo.cv), fecha: fecha, division: this.save.division };
      window.PampaBarrio3D.vivos++;
      b.soltar = () => this.soltarBarrio();
      this.events.once("shutdown", b.soltar);
      this.events.once("destroy", b.soltar);
      return b;
    },

    /* la vista se va: se sueltan el latido y el teclado; el mundo queda */
    pausarBarrio() {
      var b = this._barrio;
      if (!b || !b.latido) return;
      this.events.off("update", b.latido); b.latido = null;
      var kb = this.input && this.input.keyboard;
      if (kb) { kb.off("keydown", b.alBajar); kb.off("keyup", b.alSubir); }
      b.hud = null; b.guias = null;
    },

    soltarBarrio() {
      var b = this._barrio;
      if (!b) return;
      this.pausarBarrio();
      this.events.off("shutdown", b.soltar); this.events.off("destroy", b.soltar);
      if (this.textures.exists("barrio3d")) this.textures.remove("barrio3d");
      b.mundo.liberar();
      this._barrio = null;
      window.PampaBarrio3D.vivos = Math.max(0, window.PampaBarrio3D.vivos - 1);
    },

    vistaBarrio(rival, alJugar) {
      const S = window.PampaSemana, D = this.game.registry.get("semana");
      const cfg = this.game.registry.get("balance").semana;
      if (S.semanaCerrada(this.save)) { alJugar(); return; }
      this._semRival = rival; this._semJugar = alJugar;
      this.vaciarVista();
      this._atrasVista = () => this.scene.restart();
      const b = this.abrirBarrio();
      if (!b) { this._barrioRoto = true; this.vistaSemanaCuatro(rival, alJugar); return; }
      const W = this.scale.width, H = this.scale.height, PF = window.PF;
      const el = S.eleccionDeLaFecha(this.save), lc = S.enLaCancha(this.save, el, cfg);
      b.mundo.marcar(this.claveDeLaEleccion());
      b.mundo.jugador.visible = b.mundo.partida == null;
      b.congelado = false; b.teclas = {}; b.zona = undefined;
      const img = this.add.image(0, 0, "barrio3d").setOrigin(0, 0).setDisplaySize(W, H).setInteractive();
      img.on("pointerdown", (p) => {
        if (b.congelado) return;
        const s = b.mundo.sueloEn(p.x / W * SW, p.y / H * SH);
        if (s) b.mundo.irA(s.x, s.z);
      });
      /* los personajes van con su ilustración, parados en el barrio: tu jugador
         con tu pinta y tu camiseta, y la barra en el patio */
      b.capa = this.add.container(0, 0); b.otros = [];
      /* 4/dic: el paso con cualquier pinta (figurasDelBarrio). El polvo de las
         pisadas va en la misma capa, así se ordena con los dibujos, y es la
         tierra del barrio aclarada */
      b.paso = this.game.registry.get("balance").barrio_paso; b.polvo = []; b.ladoPaso = null;
      const CO = Phaser.Display.Color, polvo = CO.Interpolate.ColorWithColor(CO.HexStringToColor(b.mundo.pal.tierra), CO.ValueToColor(0xffffff), 1, b.paso.polvo_aclara);
      b.colorPolvo = CO.GetColor(polvo.r, polvo.g, polvo.b);
      const capa = b.capa, pm = this.game.registry.get("poses"), base = "../" + ((pm && pm.base) || "assets/poses/");
      const MIAS = ["corriendo", "corriendo_izq", "de_espaldas_sin_pelota", "celebracion"];
      /* 4/dic, Rodri: "no tiene sprites para correr". Los cuadros del ciclo se
         tiñen con tu pinta (sus máscaras de zonas, herramientas/mascaras_zonas.py)
         con el mismo mapa que la pose de correr, a balance.barrio_paso.ciclo_escala
         de su tamaño. La máscara se achica sin suavizar: un gris intermedio
         sería otra zona. Los cuadros son otro dibujo (pelo gris, piel más
         tostada): la zona que tu pinta deja en Original toma la rampa de la
         pose de correr, así no cambia de color al arrancar y al frenar */
      const pasosConTuPinta = () => {
        if (!b.pasos || !b.pasos.length || !b.pasos.every((k) => this.textures.exists(k))) return null;
        const AA = window.PampaAvatarArte, P = AA.pedidoDeTinte(this, "corriendo", this.lookGuardado());
        const SUF = window.PampaGenero.SUFIJO, base = "pose_corriendo" + (b.pasos[0].endsWith(SUF) ? SUF : "");
        const ZD = window.__PAMPA_ZONAS && window.__PAMPA_ZONAS.def, zb = ZD && ZD[base];
        const mapa = P ? P.mapa.slice() : [];
        if (zb) ["pelo", "piel", "camiseta"].forEach((z) => { if (zb.zonas[z] && !mapa.some((m) => m.zona === z)) mapa.push({ zona: z, rampa: zb.zonas[z].rampa }); });
        if (!mapa.length) return b.pasos;
        const esc = b.paso.ciclo_escala, clave = P ? P.clave : base;
        return b.pasos.map((src, i) => {
          const dst = "pasoT" + i + "_" + clave;
          if (this.textures.exists(dst)) return dst;
          if (window.PampaHaloAsegurar) window.PampaHaloAsegurar(src);
          const img = this.textures.get(src).getSourceImage(), Z = AA.zonasDe(src, img);
          const w = Math.round(img.width * esc), h = Math.round(img.height * esc);
          const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          const c = cv.getContext("2d", { willReadFrequently: true });
          c.drawImage(img, 0, 0, w, h);
          const px = c.getImageData(0, 0, w, h);
          let mk = null;
          if (Z) {
            const mc = document.createElement("canvas"); mc.width = w; mc.height = h;
            const cm = mc.getContext("2d", { willReadFrequently: true });
            cm.imageSmoothingEnabled = false; cm.drawImage(Z.img, 0, 0, w, h);
            mk = cm.getImageData(0, 0, w, h).data;
          }
          AA.tenirFilas(px.data, w, AA.reglasDeTinte(mapa, h, Z && Z.def), 0, mk);
          c.putImageData(px, 0, 0);
          this.textures.addCanvas(dst, cv);
          return dst;
        });
      };
      const armar = () => {
        if (!capa.scene || this._barrio !== b) return;
        b.posesYo = { der: this.poseConTuPinta("corriendo"), izq: this.poseConTuPinta("corriendo_izq"), lejos: this.poseConTuPinta("de_espaldas_sin_pelota"), feliz: this.poseConTuPinta("celebracion") };
        b.pasosVer = pasosConTuPinta();
        b.mundo.figuras.forEach((f) => { if (this.textures.exists(f.k) && !b.otros.some((q) => q.f === f)) { const im = this.add.image(0, 0, f.k).setOrigin(0.5, 1); capa.add(im); b.otros.push({ f: f, im: im }); } });
      };
      b.posesYo = {}; armar();
      b.yo = this.add.image(0, 0, b.posesYo.lejos || b.posesYo.der || "pose_recibiendo").setOrigin(0.5, 1); capa.add(b.yo); b.gestoYo = "lejos";
      /* lo que todavía no está cargado entra cuando llega */
      let falta = false;
      MIAS.forEach((id) => { const d = pm && pm.poses && pm.poses[id]; if (d && d.archivo && !this.textures.exists("pose_" + id)) { this.load.image("pose_" + id, base + d.archivo); falta = true; } });
      b.mundo.figuras.forEach((f) => { if (!this.textures.exists(f.k)) { this.load.image(f.k, base + f.k + ".webp"); falta = true; } });
      /* nov 2026, Rodri: "se mueve pero no camina". Los cuadros del ciclo de
         corrida (los mismos del partido), con los de jugadora si toca */
      const ciclo = pm && pm.poses && pm.poses.corriendo && pm.poses.corriendo.ciclo, G = window.PampaGenero;
      const esJugadora = G && G.generoDe(this.game.registry.get("genero")) === "jugadora";
      b.pasos = [];
      if (ciclo && ciclo.cuadros) ciclo.cuadros.forEach((f, i) => {
        const fj = esJugadora && ciclo.jugadora && ciclo.jugadora[i], k = "pose_corriendo_c" + i + (fj ? G.SUFIJO : "");
        b.pasos.push(k);
        if (!this.textures.exists(k)) { this.load.image(k, base + (fj || f)); falta = true; }
      });
      b.pasoMs = (ciclo && ciclo.ms) || 120;
      if (falta) { this.load.once("complete", armar); this.load.start(); }
      else armar();
      /* arriba: la fecha, el rival y cómo llegás, con número */

      this.add.rectangle(W / 2, 0, W, 62, 0x0a1f13, 0.8).setOrigin(0.5, 0);
      this.add.text(W / 2, 16, "LA SEMANA · fecha " + ((this.save.temporada.fecha | 0) + 1) + " · contra " + rival.toUpperCase(), { fontFamily: PF.display, fontSize: "15px", color: "#f6efdc" }).setOrigin(0.5);
      this.add.text(W / 2, 42, "AGUANTE al " + lc.aguantePct + "%   ·   ÁNIMO " + lc.animo + "/100" + (el ? "   ·   ELEGISTE " + this.opDeLaSemana(D, el).n + " (la podés cambiar)" : "   ·   elegí UNA cosa para esta semana"),
        { fontFamily: PF.texto, fontSize: "13px", color: el ? "#7ee08a" : "#ffd84d" }).setOrigin(0.5);
      /* las tarjetas de siempre, a un toque */
      const aLista = () => { ponerLista(true); this.vistaSemanaCuatro(rival, alJugar); };
      const bl = this.add.text(W - 12, 74, "VER EN LISTA" + (this.sys.game.device.input.touch ? "" : " (L)"), { fontFamily: PF.texto, fontSize: "13px", fontStyle: "bold", color: "#0a1f13", backgroundColor: "#f6efdc", padding: { x: 8, y: 6 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      bl.on("pointerdown", (p, x, y, e) => { e && e.stopPropagation && e.stopPropagation(); aLista(); });
      this.atajo("L", aLista);
      /* abajo: el lugar donde estás parado y qué deja */
      const caja = this.add.rectangle(W / 2, H - 50, 700, 84, 0xf6efdc, 0.97).setStrokeStyle(4, 0x0a1f13).setInteractive({ useHandCursor: true });
      const tit = this.add.text(W / 2, H - 76, "", { fontFamily: PF.display, fontSize: "15px", color: "#0a1f13" }).setOrigin(0.5);
      const sub = this.add.text(W / 2, H - 52, "", { fontFamily: PF.texto, fontSize: "13px", color: "#365a41", align: "center", wordWrap: { width: 670 } }).setOrigin(0.5);
      const acc = this.add.text(W / 2, H - 24, "", { fontFamily: PF.texto, fontSize: "13px", fontStyle: "bold", color: "#0a1f13", backgroundColor: "#ffd84d", padding: { x: 8, y: 3 } }).setOrigin(0.5);
      const ayuda = this.add.text(W / 2, H - 22, this.sys.game.device.input.touch ? "Tocá el piso para caminar hasta un lugar" : "Caminá con las flechas o con un clic en el piso · teclas 1 a 6 eligen directo",
        { fontFamily: PF.texto, fontSize: "13px", color: "#f6efdc", backgroundColor: "#0a1f13cc", padding: { x: 10, y: 6 } }).setOrigin(0.5);
      /* las guías del borde (nov 2026, auditoría: de lejos no se sabía para
         dónde quedaba cada lugar): cuando un lugar no entra en la pantalla,
         su nombre va en el borde del lado donde está, con su flecha */
      /* 4/dic, revisión jugando: las guías parecen botones y no se tocaban; en
         el teléfono había que adivinar dónde tocar el piso para llegar a un
         lugar que no se ve. Tocarla camina hasta ese lugar. Va marcada para que
         pisoTactil no la agrande: su área nueva queda corrida hacia arriba
         cuando el texto cambia (la ✓ de lo elegido) y, de 61 de alto, se pisa
         con la de al lado. Con setInteractive solo, el área sigue al texto, y
         el relleno más alto la hace más fácil de tocar */
      b.guias = ZONAS.map((z) => {
        const t = this.add.text(0, 0, "", { fontFamily: PF.texto, fontSize: "13px", fontStyle: "bold", color: "#f6efdc", backgroundColor: "#0a1f13d9", padding: { x: 10, y: 10 } }).setOrigin(0.5).setVisible(false).setInteractive({ useHandCursor: true });
        t._pisoTactil = true;
        return { z: z, t: t };
      });
      b.guias.forEach((q) => q.t.on("pointerdown", (p, x, y, e) => { e && e.stopPropagation && e.stopPropagation(); if (!b.congelado) b.mundo.irA(q.z.x, q.z.z); }));
      /* lo que dice la gente del barrio cuando te acercás, y el gol en la canchita */
      b.globo = this.add.text(0, 0, "", { fontFamily: PF.texto, fontSize: "15px", color: "#0a1f13", backgroundColor: "#f6efdc", padding: { x: 10, y: 7 }, align: "center", wordWrap: { width: 300 } }).setOrigin(0.5, 1).setVisible(false);
      b.cartelGol = this.add.text(W / 2, 384, "", { fontFamily: PF.display, fontSize: "20px", color: "#0a1f13", backgroundColor: "#ffd84d", padding: { x: 10, y: 6 } }).setOrigin(0.5).setVisible(false);
      b.habla = null; b.dichas = b.dichas || {};
      b.hud = { caja: caja, tit: tit, sub: sub, acc: acc, ayuda: ayuda, rival: rival, D: D };
      caja.on("pointerdown", (p, x, y, e) => { e && e.stopPropagation && e.stopPropagation(); this.elegirEnBarrio(); });
      this.atajo("ENTER", () => this.elegirEnBarrio());
      this.atajo("SPACE", () => this.elegirEnBarrio());
      DIRECTAS.forEach((k, i) => this.atajo(TECLAS[i], () => { if (!b.congelado) { b.zona = k; this.elegirEnBarrio(); } }));
      /* el teclado de caminar: se anota qué está apretado */
      b.alBajar = (e) => { if (FLECHAS[e.code]) b.teclas[e.code] = true; };
      b.alSubir = (e) => { delete b.teclas[e.code]; };
      const kb = this.input && this.input.keyboard;
      if (kb) { kb.on("keydown", b.alBajar); kb.on("keyup", b.alSubir); }
      b.latido = (time, delta) => this.latidoDelBarrio(delta);
      this.events.on("update", b.latido);
      this.pintarZonaBarrio(null);
      this.latidoDelBarrio(16);
    },

    /* el cartel de abajo, según dónde estás parado */
    pintarZonaBarrio(clave) {
      const b = this._barrio, h = b && b.hud;
      if (!h) return;
      const ver = !!clave;
      [h.caja, h.tit, h.sub, h.acc].forEach(o => o.setVisible(ver));
      h.ayuda.setVisible(!ver);
      if (!ver) return;
      /* en el teléfono la letra crece (index.html, tamReal) y los tres
         renglones se pisaban en una caja de alto fijo: se apilan desde abajo
         y la caja toma el alto de lo que dice */
      const H = this.scale.height, W = this.scale.width;
      const acomodar = () => {
        const piso = H - 8;
        h.acc.setY(piso - 6 - h.acc.height / 2);
        h.sub.setY(h.acc.y - h.acc.height / 2 - 5 - h.sub.height / 2);
        h.tit.setY(h.sub.y - h.sub.height / 2 - 4 - h.tit.height / 2);
        const techo = h.tit.y - h.tit.height / 2 - 8;
        window.PampaPiel.estirar(h.caja, 700, piso - techo);
        h.caja.setPosition(W / 2, (piso + techo) / 2);
      };
      const touch = this.sys.game.device.input.touch, como = touch ? "TOCÁ ACÁ" : "ENTER";
      if (clave === "jugar") {
        const el = window.PampaSemana.eleccionDeLaFecha(this.save);
        h.tit.setText("EL COLECTIVO A LA CANCHA");
        h.sub.setText(el ? "Ya elegiste qué hacer esta semana. Subís y se juega la fecha contra " + h.rival.toUpperCase() + "." : "Todavía no elegiste nada para esta semana. Si subís, jugás la fecha como llegás.");
        h.acc.setText(como + ": " + (el ? "JUGAR LA FECHA" : "JUGAR SIN ELEGIR NADA"));
        acomodar();
        return;
      }
      const partes = clave.split(":"), c = h.D.cuatro.find(o => o.id === partes[0]);
      const elegida = clave === this.claveDeLaEleccion();
      h.tit.setText((elegida ? "✓ " : "") + c.n + (partes[1] ? " " + partes[1].toUpperCase() : ""));
      h.sub.setText(c.efecto + " · " + this.textoDeLaFecha(c.id, partes[1] || null));
      h.acc.setText(elegida ? "YA LO ELEGISTE" : como + ": ELEGIR ESTO");
      acomodar();
    },

    elegirEnBarrio() {
      const b = this._barrio;
      if (!b || b.congelado || !b.zona) return false;
      if (b.zona === "jugar") return this.partirDelBarrio();
      if (b.zona === this.claveDeLaEleccion()) return false;
      const partes = b.zona.split(":");
      b.congelado = true;
      if (!this.ponerCuatro(partes[0], partes[1] || null)) { b.congelado = false; return false; }
      return true;
    },

    /* subís al colectivo: sale por la calle y recién ahí se cierra la semana */
    partirDelBarrio() {
      const b = this._barrio, alJugar = this._semJugar;
      b.congelado = true;
      if (b.hud) [b.hud.caja, b.hud.tit, b.hud.sub, b.hud.acc, b.hud.ayuda].forEach(o => o.setVisible(false));
      if (this.game.registry.get("movimiento") === "suave") { this.cerrarSemana(alJugar); return true; }
      const S = window.PampaSFX; if (S && S.whoosh) S.whoosh();
      b.mundo.partir(); b.saliendo = alJugar;
      return true;
    },

    /* cada dibujo en su lugar de la pantalla, del tamaño que le toca por la
       distancia; el de más cerca tapa al de más lejos */
    figurasDelBarrio(b) {
      if (!b.yo || !b.yo.scene) return;
      const m = b.mundo, W = this.scale.width, H = this.scale.height;
      const poner = (im, x, z, alto, salto) => {
        const p = m.pantalla(x, z, alto);
        im.setVisible(p.ve && p.alto > 0).setPosition(p.x * W, p.y * H - (salto || 0)).setScale(p.alto * H / im.frame.height);
      };
      b.otros.forEach((q) => poner(q.im, q.f.x, q.f.z, q.f.alto));
      /* tu jugador: corre para donde vas; quieto, se queda como venía */
      let g = b.gestoYo;
      if (m.andando) { const sx = Math.sin(m.mira), sz = Math.cos(m.mira); g = sz < -0.75 ? "lejos" : (sx < -0.15 ? "izq" : (sx > 0.15 ? "der" : g === "lejos" ? "der" : g)); }
      else if (m.zona && m.zona === this.claveDeLaEleccion()) g = "feliz";
      else g = "lejos";   /* quieto no queda corriendo: se para a mirar */
      let clave = b.posesYo[g] || (g === "izq" ? b.posesYo.der : null) || b.posesYo.der, espejo = g === "izq" && !b.posesYo.izq;
      /* caminando de costado, los cuadros del ciclo con tu pinta. Están
         dibujados corriendo hacia la izquierda: a la derecha van espejados */
      let enPaso = false;
      if (m.andando && (g === "der" || g === "izq") && b.pasosVer) {
        const kp = b.pasosVer[Math.floor(m.t * 1000 / b.pasoMs) % b.pasosVer.length];
        if (this.textures.exists(kp)) { clave = kp; espejo = g === "der"; enPaso = true; }
      }
      /* los cuadros del ciclo vienen en un lienzo más grande, con los pies a
         1340 de 1400 y la figura de 1200 de alto: se apoyan y se miden por eso */
      b.yo.setOrigin(0.5, enPaso ? 0.957 : 1);
      if (clave && b.yo.texture.key !== clave) b.yo.setTexture(clave);
      b.yo.setFlipX(espejo);
      /* y el cuerpo acompaña el paso: se inclina un poco a cada zancada y, de
         costado, va hacia adelante (4/dic) */
      const P = b.paso, fase = Math.sin(m.t * 11), arriba = Math.abs(fase);
      b.yo.setAngle(m.andando ? fase * (g === "lejos" ? 4 : 2) + (g === "der" ? P.inclina_grados : g === "izq" ? -P.inclina_grados : 0) : 0);
      b.gestoYo = g;
      const altos = { der: 1.62, izq: 1.62, lejos: 1.85, feliz: 2.15 };
      poner(b.yo, m.pos.x, m.pos.z, altos[g] * (enPaso ? 1.167 : 1), m.andando ? arriba * (g === "lejos" ? 9 : 5) : 0);
      /* 4/dic: al pisar se achata y se ensancha, arriba del salto se estira.
         Los pies no se mueven porque el origen va abajo. Sobre los cuadros del
         ciclo, más suave; de frente o de espaldas (sin ciclo), entero */
      if (m.andando) {
        const pisa = (1 - arriba) * (1 - arriba), vuela = arriba * arriba, k = enPaso ? P.ciclo_mult : 1;
        b.yo.setScale(b.yo.scaleX * (1 + (P.ensancha * pisa - P.afina * vuela) * k), b.yo.scaleY * (1 - (P.aplasta * pisa - P.estira * vuela) * k));
      }
      /* detrás de una pared o del colectivo, tu dibujo se ve apenas */
      b.yo.setAlpha(m.tapado(m.pos.x, m.pos.z) ? 0.3 : 1);
      b.otros.forEach((q) => q.im.setAlpha(m.tapado(q.f.x, q.f.z) ? 0 : 1));
      if (m.partida != null) b.yo.setVisible(false);
      /* cada pisada (el salto vuelve al piso: el seno cambia de signo) levanta
         tierra detrás de los pies, del tamaño que le toca por la distancia */
      const lado = fase >= 0, pisada = m.andando && b.ladoPaso != null && lado !== b.ladoPaso;
      b.ladoPaso = m.andando ? lado : null;
      if (pisada && !b.congelado && b.yo.visible && b.yo.alpha === 1 && this.game.registry.get("movimiento") !== "suave") {
        const pp = m.pantalla(m.pos.x, m.pos.z, altos.der), tam = pp.alto * H, atras = -Math.sin(m.mira) * tam * P.polvo_atras;
        /* una nube y no una fila de puntos: cada mota más chica que la
           anterior, una sí y una no más arriba, todas aplastadas contra el piso */
        for (let i = 0; i < P.polvo_motas; i++) {
          const u = P.polvo_motas > 1 ? i / (P.polvo_motas - 1) : 0, r = tam * P.polvo_radio * (1 - 0.4 * u);
          const x = pp.x * W + atras + (u - 0.5) * tam * P.polvo_abre, y = pp.y * H - 1 - (i % 2) * r;
          const c = this.add.ellipse(x, y, r * 3, r * 2, b.colorPolvo, P.polvo_alfa);
          b.capa.add(c);
          b.polvo.push({ c: c, t0: m.t, x: x, y: y, vx: atras * 0.5 + (u - 0.5) * tam * P.polvo_abre, sube: tam * P.polvo_sube * (1 - 0.3 * (i % 2)) });
        }
      }
      b.polvo = b.polvo.filter((d) => {
        const f = (m.t - d.t0) * 1000 / P.polvo_ms;
        if (f >= 1 || !d.c.scene) { d.c.destroy(); return false; }
        const e = 1 - (1 - f) * (1 - f);   /* sale rápido y se frena */
        d.c.setPosition(d.x + d.vx * e, d.y - d.sube * e).setScale(1 + P.polvo_crece * e).setAlpha(P.polvo_alfa * (1 - f));
        return true;
      });
      b.capa.sort("y");
    },

    guiasDelBarrio(b) {
      if (!b.guias) return;
      const m = b.mundo, W = this.scale.width, H = this.scale.height, lados = { izq: [], der: [], arr: [], aba: [] };
      b.guias.forEach((q) => {
        if (!q.t.scene) return;
        const p = m.pantalla(q.z.x, q.z.z, 0), x = p.x * W, y = p.y * H;
        const adentro = p.ve && x > 40 && x < W - 40 && y > 96 && y < H - 100;
        if (adentro || b.congelado || m.partida != null) { q.t.setVisible(false); return; }
        /* de qué lado queda: el que más se sale, medido desde el centro */
        const fx = (x - W / 2) / (W / 2), fy = (y - H / 2) / (H / 2);
        const lado = !p.ve ? "aba" : (Math.abs(fx) >= Math.abs(fy) ? (fx < 0 ? "izq" : "der") : (fy < 0 ? "arr" : "aba"));
        lados[lado].push({ q: q, x: x, y: y });
      });
      const elegida = this.claveDeLaEleccion();
      const poner = (o, x, y, txt) => { o.q.t.setText((o.q.z.k === elegida ? "✓ " : "") + txt).setPosition(x, y).setVisible(true); };
      const repartir = (l, eje, desde, hasta, paso) => {
        l.sort((a, c) => a[eje] - c[eje]);
        let ant = -1e9;
        l.forEach((o) => { o.v = Math.max(desde, Math.min(hasta, o[eje]), ant + paso); ant = o.v; });
      };
      repartir(lados.izq, "y", 110, H - 130, 42); lados.izq.forEach((o) => poner(o, 0, o.v, "◀ " + o.q.z.cartel));
      repartir(lados.der, "y", 146, H - 130, 42); lados.der.forEach((o) => poner(o, 0, o.v, o.q.z.cartel + " ▶"));
      repartir(lados.arr, "x", 110, W - 250, 150); lados.arr.forEach((o) => poner(o, o.v, 108, "▲ " + o.q.z.cartel));
      repartir(lados.aba, "x", 110, W - 110, 150); const yAba = b.hud && b.hud.caja.visible ? b.hud.caja.y - b.hud.caja.height / 2 - 18 : H - 58;
      lados.aba.forEach((o) => poner(o, o.v, yAba, "▼ " + o.q.z.cartel));
      lados.izq.forEach((o) => o.q.t.setX(12 + o.q.t.width / 2)); lados.der.forEach((o) => o.q.t.setX(W - 12 - o.q.t.width / 2));
    },

    /* el globo de quien tenés cerca: cada vez que te acercás dice otra cosa */
    charlaDelBarrio(b) {
      if (!b.globo || !b.globo.scene) return;
      const m = b.mundo, W = this.scale.width, H = this.scale.height;
      let cerca = null;
      if (!b.congelado && m.partida == null) m.gente.forEach((q) => { const d = Math.hypot(q.x - m.pos.x, q.z - m.pos.z); if (d < q.r && (!cerca || d < cerca.d)) cerca = { q: q, d: d }; });
      const q = cerca && cerca.q;
      if ((q && q.id) !== b.habla) {
        b.habla = q ? q.id : null;
        if (q) {
          const n = b.dichas[q.id] | 0, c = window.PampaSemana.charla(b.hud.D, this.save, q.id, n, b.hud.rival);
          b.dichas[q.id] = n + 1;
          b.globo.setText(c ? [c.nombre, c.texto] : "");
        }
      }
      const ver = !!q && !!b.globo.text;
      b.globo.setVisible(ver);
      if (ver) {
        const p = m.pantalla(q.x, q.z, q.alto);
        b.globo.setPosition(Math.max(170, Math.min(W - 170, p.x * W)), Math.max(96 + b.globo.height, (p.y - p.alto) * H - 6));
      }
      const hayGol = m.gol != null && m.t - m.gol < 1.8;
      if (hayGol && !b.cartelGol.visible) b.cartelGol.setText("¡GOL EN LA CANCHITA! Van " + m.goles);
      b.cartelGol.setVisible(hayGol);
    },

    latidoDelBarrio(delta) {
      const b = this._barrio;
      if (!b || !b.latido) return;
      const dt = Math.min(0.05, (delta || 16) / 1000), m = b.mundo;
      let dx = 0, dz = 0;
      if (!b.congelado) for (const k in b.teclas) { dx += FLECHAS[k][0]; dz += FLECHAS[k][1]; }
      if (b.congelado) m.destino = null;
      m.mover(dx, dz, dt);
      const z = m.tick(dt);
      /* 4/dic: la sombra se achica cuando tu dibujo está arriba del paso (el
         mismo salto de figurasDelBarrio); va antes de dibujar el mundo */
      const sombra = 1 - (m.andando ? Math.abs(Math.sin(m.t * 11)) * b.paso.sombra_achica : 0);
      m.jugador.scale.set(sombra, 1, sombra);
      if (!b.congelado && z !== b.zona) { b.zona = z; this.pintarZonaBarrio(z); }
      /* si el aparato no llega, el grano se agranda una vez */
      b.medidos = (b.medidos || 0) + 1; if (delta > 30) b.lentos = (b.lentos || 0) + 1;
      if (b.medidos >= 150) { if (b.lentos > 100) m.lz.bajar(); b.medidos = 0; b.lentos = 0; }
      m.dibujar();
      b.tex.source[0].update();
      this.figurasDelBarrio(b);
      this.guiasDelBarrio(b);
      this.charlaDelBarrio(b);
      if (b.saliendo && m.partio()) { const alJugar = b.saliendo; b.saliendo = null; this.cerrarSemana(alJugar); }
    }
  });

  /* la semana de cuatro: el barrio si el aparato lo dibuja; si no, o si se
     pidió la lista, las tarjetas de siempre con la vuelta al barrio */
  var semanaVieja = P.vistaSemanaCuatro;
  P.vistaSemanaCuatro = function (rival, alJugar) {
    if (this.usaBarrio3D() && !window.PampaSemana.semanaCerrada(this.save)) return this.vistaBarrio(rival, alJugar);
    var r = semanaVieja.call(this, rival, alJugar);
    if (enLista() && C3.hayWebGL() && C3.prendida() && !this._barrioRoto && !window.PampaSemana.semanaCerrada(this.save)) {
      var self = this, volver = function () { ponerLista(false); self.vistaSemanaCuatro(rival, alJugar); };
      var t = this.add.text(this.scale.width - 12, 74, "VER EL BARRIO" + (this.sys.game.device.input.touch ? "" : " (L)"), { fontFamily: window.PF.texto, fontSize: "13px", fontStyle: "bold", color: "#0a1f13", backgroundColor: "#f6efdc", padding: { x: 8, y: 6 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      t.on("pointerdown", function (p, x, y, e) { e && e.stopPropagation && e.stopPropagation(); volver(); });
      this.atajo("L", volver);
    }
    return r;
  };

  /* al cambiar de vista, el latido y el teclado del barrio se van con ella */
  var vaciarVieja = P.vaciarVista;
  P.vaciarVista = function () {
    this.pausarBarrio();
    return vaciarVieja.apply(this, arguments);
  };

  /* nov 2026, auditoría: el hecho de la semana salía sobre la pintura
     borrosa de la 2D, antes y después de caminar el barrio. Ahora pasa en el
     barrio: el mismo mundo, vivo y oscurecido detrás del texto. fondoDeEstilo
     vive en la piel (scenes/piel_ui.js), como en sets3d.js */
  var PIEL = window.PampaPielUI, fondoViejo = PIEL && PIEL.fondoDeEstilo;
  if (fondoViejo) PIEL.fondoDeEstilo = function (vista) {
    var r = fondoViejo.apply(this, arguments);
    if (vista !== "master.vistaEvento" || !this.usaBarrio3D || !this.usaBarrio3D() || !this.save || !this.save.temporada) return r;
    var b = this.abrirBarrio();
    if (!b) return r;
    var W = this.scale.width, H = this.scale.height, m = b.mundo, self = this;
    m.jugador.visible = false;
    this.add.image(0, 0, "barrio3d").setOrigin(0, 0).setDisplaySize(W, H);
    this.add.rectangle(0, 0, W, H, 0x0a1f13, 0.6).setOrigin(0, 0);
    if (b.latido) this.events.off("update", b.latido);
    b.latido = function (time, delta) { m.mover(0, 0, 0.016); m.tick(Math.min(0.05, (delta || 16) / 1000)); m.dibujar(); b.tex.source[0].update(); };
    this.events.on("update", b.latido);
    b.latido(0, 16);
    return r;
  };

  if (M.envolverVistas) M.envolverVistas(["vistaBarrio"]);
})();
