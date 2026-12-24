/* ============================================================================
   PAMPA STAR · phaser/scenes/prueba3d.js — LA PRUEBA EN LA CANCHA 3D

   Dic 2026, pedido de Rodri: "que los juegos de habilidad sean mejores y
   menos simples, más de lo que pasa en la cancha, y en 3D". Los cinco
   ejercicios de prueba_ui.js se juegan acá con los modelados, en una cancha
   de entrenamiento, y cada uno pide lo que pide el partido:

     · VELOCIDAD: el pique a una pelota dividida, un pie y el otro. Repetir
       el pie es un traspié.
     · GAMBETA: encarás a ocho que te salen. Quien marca se te cruza al
       carril y se tira: hay que cambiar cuando ya se tiró, no antes.
     · TIRO: entrás al área con la marca atrás y elegís palo mirando para
       dónde se mueve quien ataja.
     · TIRO LIBRE: dirección y altura, con barrera que salta.
     · BARRIDA: te tirás cuando la pelota pisa la marca; el segundo amaga.

   Los puntajes y los umbrales son los de balance.prueba: las estrellas, la
   fichada y las mejoras salen igual que antes. Sin WebGL, o con CANCHA:
   PLANA, queda la prueba dibujada.
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE, C3 = window.PampaCancha3D, PM = window.PampaModelos, F3 = window.PampaFiguras3D, M = window.PampaMasterScene;
  if (!T || !C3 || !PM || !F3 || !M) return;
  var P = M.prototype, POSES = F3.POSES, PI = Math.PI;
  var CREMA = "#f6efdc", ORO = "#ffd84d", TINTA = "#0a1f13";
  var AW = 7.32, AH = 2.44;

  var CONSIGNA = {
    velocidad: "Un pie y el otro: ← y →, o tocá de un lado y del otro. Si repetís el pie, tropezás.",
    gambeta: "← y → (o tocá el lado) para cambiar de carril. Esperá a que se tire y recién ahí cambiá.",
    tiro: "Elegí palo: ← izquierda, ↑ al medio, → derecha (o tocá ese lado). Pateá antes de que te alcancen.",
    tiro_libre: "Primer toque: la dirección.",
    barrida: "Tocá para tirarte cuando la pelota pise la marca amarilla."
  };

  function lienzo(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function pixel(c) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; return t; }

  /* ══════════════════════════════════════════════════════════════════════
     LA CANCHA DE ENTRENAMIENTO: pasto en franjas, un arco con red, el
     alambrado, conos y el cielo de la tarde.
     ══════════════════════════════════════════════════════════════════════ */
  function Campo(juego) {
    this.juego = juego;
    this.lz = new C3.Lienzo(); this.cv = this.lz.cv;
    var e = this.escena = new T.Scene();
    this.cam = new T.PerspectiveCamera(40, 960 / 540, 0.2, 400);
    var cielo = lienzo(4, 64), g = cielo.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, "#3f7fc4"); gr.addColorStop(0.7, "#bfe0f2"); gr.addColorStop(1, "#f2e6b8");
    g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
    e.background = pixel(cielo);
    e.add(new T.AmbientLight(0xffffff, 1.4));
    var sol = new T.DirectionalLight(0xfff0d0, 2.0); sol.position.set(-20, 40, 15); e.add(sol);
    /* el pasto: franjas a lo ancho, una cada 5 metros */
    var pc = lienzo(8, 64), pg = pc.getContext("2d");
    for (var i = 0; i < 8; i++) { pg.fillStyle = i % 2 ? "#2f8f45" : "#277a3b"; pg.fillRect(0, i * 8, 8, 8); }
    var pt = pixel(pc); pt.wrapS = pt.wrapT = T.RepeatWrapping; pt.repeat.set(1, 6);
    var pasto = new T.Mesh(new T.PlaneGeometry(90, 240), new T.MeshLambertMaterial({ map: pt }));
    pasto.rotation.x = -PI / 2; pasto.position.z = -60; e.add(pasto);
    var campo = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshLambertMaterial({ color: 0xc9b46a }));
    campo.rotation.x = -PI / 2; campo.position.set(0, -0.05, -60); e.add(campo);
    /* el alambrado y los caldenes del fondo */
    var poste = new T.MeshLambertMaterial({ color: 0x6b4a2b }), copa = new T.MeshLambertMaterial({ color: 0x2c5a2a });
    for (i = -9; i <= 9; i++) {
      [-46, 46].forEach(function (x) { var p = new T.Mesh(new T.BoxGeometry(0.25, 1.6, 0.25), poste); p.position.set(x, 0.8, -60 + i * 12); e.add(p); });
    }
    [[-52, -30], [-58, -75], [55, -50], [60, -110], [-50, -130], [20, -190], [-25, -195], [52, 0]].forEach(function (q, n) {
      var tr = new T.Mesh(new T.CylinderGeometry(0.5, 0.8, 4, 6), poste); tr.position.set(q[0], 2, q[1]); e.add(tr);
      var cp = new T.Mesh(new T.SphereGeometry(5 + (n % 3), 7, 5), copa); cp.scale.y = 0.55; cp.position.set(q[0], 6, q[1]); e.add(cp);
    });
    this.blanco = new T.MeshBasicMaterial({ color: 0xf6efdc });
    this.amarillo = new T.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.75 });
    this.figuras = [];
    this.pelota = this.bola();
  }
  Campo.prototype = {
    raya: function (x, z, w, d) { var m = new T.Mesh(new T.PlaneGeometry(w, d), this.blanco); m.rotation.x = -PI / 2; m.position.set(x, 0.02, z); this.escena.add(m); return m; },
    marca: function (x, z, w, d) { var m = new T.Mesh(new T.PlaneGeometry(w, d), this.amarillo); m.rotation.x = -PI / 2; m.position.set(x, 0.03, z); this.escena.add(m); return m; },
    cono: function (x, z) { var m = new T.Mesh(new T.ConeGeometry(0.28, 0.6, 8), new T.MeshLambertMaterial({ color: 0xe8642c })); m.position.set(x, 0.3, z); this.escena.add(m); return m; },
    /* el arco, con la línea de fondo y el área chica, mirando a +Z */
    arco: function (z) {
      var e = this.escena, palo = new T.MeshLambertMaterial({ color: 0xf6f4ee }), r = 0.07;
      [[-AW / 2, AH / 2, 0, r * 2, AH, r * 2], [AW / 2, AH / 2, 0, r * 2, AH, r * 2], [0, AH, 0, AW + r * 2, r * 2, r * 2]].forEach(function (q) {
        var m = new T.Mesh(new T.BoxGeometry(q[3], q[4], q[5]), palo); m.position.set(q[0], q[1], z + q[2]); e.add(m);
      });
      var rc = lienzo(32, 32), g = rc.getContext("2d");
      g.strokeStyle = "rgba(246,244,238,0.8)"; g.lineWidth = 2; g.strokeRect(0, 0, 32, 32);
      var rt = pixel(rc); rt.wrapS = rt.wrapT = T.RepeatWrapping; rt.repeat.set(14, 5);
      var red = new T.Mesh(new T.PlaneGeometry(AW, AH), new T.MeshBasicMaterial({ map: rt, transparent: true, side: T.DoubleSide }));
      red.position.set(0, AH / 2, z - 1.6); e.add(red);
      this.raya(0, z, 60, 0.12); this.raya(0, z + 16.5, 40.3, 0.12); this.raya(-20.15, z + 8.25, 0.12, 16.5); this.raya(20.15, z + 8.25, 0.12, 16.5);
      this.raya(0, z + 5.5, 18.3, 0.12);
    },
    bola: function () {
      var c = lienzo(32, 16), g = c.getContext("2d");
      g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 32, 16); g.fillStyle = "#1b1420";
      [[4, 4], [14, 10], [22, 3], [28, 11], [9, 13]].forEach(function (q) { g.fillRect(q[0], q[1], 4, 3); });
      var m = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), new T.MeshLambertMaterial({ map: pixel(c) }));
      m.position.y = 0.24; this.escena.add(m);
      return m;
    },
    /* alguien en la cancha. o: la pinta de modelos3d.crear */
    figura: function (o) {
      var mod = PM.crear(this.juego, o), f = { mod: mod, pose: null, t: 0, x: 0, z: 0, rumbo: PI };
      mod.raiz.scale.setScalar(o.alto ? o.alto / 2.07 : 0.9);
      this.escena.add(mod.raiz); this.figuras.push(f);
      return f;
    },
    posar: function (f, nombre, dt, gesto) {
      var pose = POSES[nombre];
      if (f.pose !== pose) { f.pose = pose; f.t = 0; }
      f.t += dt;
      PM.posar(f.mod, pose.fn(Math.floor(f.t * 12) / 12));
      PM.gesto(f.mod, gesto || (pose.gestoFinal && f.t > 0.45 ? pose.gestoFinal : pose.gesto));
      f.mod.raiz.position.set(f.x, f.y || 0, f.z); f.mod.raiz.rotation.y = f.rumbo;
    },
    mirar: function (x, y, z, ax, ay, az) { this.cam.position.set(x, y, z); this.cam.lookAt(ax, ay, az); },
    dibujar: function () { this.lz.dibujar(this.escena, this.cam); },
    liberar: function () { this.lz.liberar(this.escena); }
  };

  /* la misma cancha de entrenamiento es el fondo de los menús de la prueba (fondos3d.js) */
  window.PampaPrueba3D = { Campo: Campo };

  /* VOS con la pinta del retrato (figuras3d.js); el resto, inventado para la prueba */
  function pintaDeVos(escena) { var o = F3.pintaDeVos(escena); o.alto = 1.95; return o; }
  var PELOS = ["#1c1613", "#5a3a22", "#c9a24a", "#2a2a33", "#7a2e1c"], PIELES = ["#e9b58c", "#c98f62", "#8a5a3a", "#f0c9a4"], CARAS = ["clasico", "rulos", "melena", "rapado", "flequillo", "mohicano"];
  function pintaRival(mujer, n, arquero) { return { mujer: mujer, rival: true, arquero: !!arquero, numero: arquero ? 1 : 2 + n, piel: PIELES[n % 4], pelo: PELOS[(n * 2 + 1) % 5], cara: CARAS[(n + 2) % 6] }; }

  function usa3D(escena) {
    var flags = (escena.game.registry.get("balance") || {}).flags || {};
    return flags.cancha3d !== false && F3.prendidas() && !escena._pruebaRota;
  }

  var VISTAS = {
    pruebaSoltar3D: function () {
      var c = this._campo3d;
      if (!c) return;
      this._campo3d = null;
      if (this.textures.exists("prueba3d")) this.textures.remove("prueba3d");
      c.liberar();
    },

    /* el marco del ejercicio: cancha 3D de fondo, rótulos y el gesto con lado */
    pruebaEjercicio3D: function (i) {
      var self = this, W = this.scale.width, H = this.scale.height;
      var PR = window.PampaPrueba, B = this.game.registry.get("balance").prueba;
      var id = PR.EJERCICIOS[i], TX = B.textos.ejercicios[id];
      this._prueba.i = i;
      this.vaciarVista(); this.pruebaSoltar(); this.pruebaSoltar3D();
      this._atrasVista = function () { self.pruebaSoltar(); self.pruebaSoltar3D(); self.vistaPrueba(self._prueba.division); };
      var campo = this._campo3d = new Campo(F3.listos());
      var tex = this.textures.addImage("prueba3d", campo.cv);
      this.add.image(0, 0, "prueba3d").setOrigin(0, 0).setDisplaySize(W, H);
      this.add.rectangle(W / 2, 30, W, 60, 0x0a1f13, 0.82);
      this.add.rectangle(W / 2, H - 34, W, 68, 0x0a1f13, 0.82);
      this.add.text(16, 30, "LA PRUEBA · " + (i + 1) + " de " + PR.EJERCICIOS.length, { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA }).setOrigin(0, 0.5);
      this.add.text(W / 2, 30, TX.nombre, { fontFamily: window.PF.display, fontSize: "20px", color: ORO }).setOrigin(0.5);
      var consigna = this.add.text(W / 2, H - 34, CONSIGNA[id], { fontFamily: window.PF.texto, fontSize: "17px", color: CREMA, align: "center", wordWrap: { width: 920 } }).setOrigin(0.5);
      var marca = this.add.text(W - 16, 30, "", { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA }).setOrigin(1, 0.5);
      var aviso = this.add.text(W / 2, 110, B.textos.arrancar, { fontFamily: window.PF.display, fontSize: "20px", color: TINTA, backgroundColor: ORO, padding: { x: 10, y: 6 } }).setOrigin(0.5).setDepth(50);
      var mujer = window.PampaGenero.esFemenino(this.game.registry.get("genero"));
      var E = {
        cfg: B[id], T: TX, W: W, H: H, marca: marca, consigna: consigna, campo: campo, corriendo: false, tick: null, gesto: null, mujer: mujer,
        vos: function () { return campo.figura(pintaDeVos(self)); },
        rival: function (n, arquero) { return campo.figura(pintaRival(mujer, n, arquero)); },
        cartel: function (texto, ms) {
          aviso.setText(texto).setVisible(true);
          if (ms) self.time.delayedCall(ms, function () { if (aviso.active) aviso.setVisible(false); });
        },
        sonar: function (cual) { var S = window.PampaSFX; if (S && S[cual]) S[cual](); },
        fin: function (valor) {
          E.terminado = true; E.gesto = null;
          var est = id === "tiro_libre" ? valor : PR.estrellasDe(valor, B[id].umbrales, id === "gambeta");
          self._prueba.estrellas[id] = est;
          /* la cancha sigue viva detrás del cierre: el festejo o el lamento se ven */
          self.time.delayedCall(900, function () { if (self._campo3d === campo) self.pruebaCierre(i, est); });
        }
      };
      if (id === "velocidad") this.prueba3D_velocidad(E);
      else if (id === "gambeta") this.prueba3D_gambeta(E);
      else if (id === "tiro") this.prueba3D_tiro(E);
      else if (id === "tiro_libre") this.prueba3D_tiro_libre(E);
      else this.prueba3D_barrida(E);
      var gesto = function (zona, ev) {
        if (ev && ev.repeat) return;
        if (!E.corriendo) {
          if (E.terminado) return;
          E.corriendo = true; aviso.setVisible(false);
          if (E.alArrancar) E.alArrancar();
          return;
        }
        if (E.gesto) E.gesto(zona);
      };
      var zona = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0).setInteractive();
      zona.on("pointerdown", function (p) { gesto(p.x < W / 3 ? "izq" : (p.x > W * 2 / 3 ? "der" : "medio")); });
      this.atajo("SPACE", function (ev) { gesto("medio", ev); });
      this.atajo("ENTER", function (ev) { gesto("medio", ev); });
      this.atajo("UP", function (ev) { gesto("medio", ev); });
      this.atajo("LEFT", function (ev) { gesto("izq", ev); });
      this.atajo("RIGHT", function (ev) { gesto("der", ev); });
      this._pruebaTick = function (t, dt) {
        if (self._campo3d !== campo) return;
        var d = Math.min(dt, 50) / 1000;
        if (E.tick) E.tick(E.corriendo ? d : 0, d);
        campo.dibujar(); tex.source[0].update();
      };
      this.events.on("update", this._pruebaTick);
      this.events.once("shutdown", function () { self.pruebaSoltar(); self.pruebaSoltar3D(); });
      this._pruebaTick(0, 16);
    },

    /* 1 · VELOCIDAD: el pique a la pelota dividida, contra dos */
    prueba3D_velocidad: function (E) {
      var C = E.cfg, K = E.campo, largo = 42, paso = largo / C.meta, pasos = 0, t = 0, ultimo = null, traba = 0, z = 0;
      var vos = E.vos(), otros = [E.rival(0), E.rival(1)];
      otros[0].x = -3.2; otros[1].x = 3.2;
      K.raya(0, 0.6, 12, 0.12); K.raya(0, -largo, 12, 0.12);
      K.pelota.position.set(0, 0.24, -largo - 1.2);
      [-6, 6].forEach(function (x) { for (var k = 0; k <= 6; k++) K.cono(x, -k * 7); });
      E.gesto = function (zona) {
        if (traba > 0 || zona === "medio") return;
        if (zona === ultimo) { traba = 0.35; E.cartel("TRASPIÉ", 350); E.sonar("caida"); return; }
        ultimo = zona; pasos++;
      };
      E.tick = function (dt, real) {
        t += dt; traba = Math.max(0, traba - dt);
        var f = Math.min(1, t * 1000 / C.ms), fin = f >= 1;
        z += (Math.min(largo, pasos * paso) - z) * Math.min(1, real * 10);
        vos.z = -z;
        K.posar(vos, E.terminado ? (pasos >= C.umbrales[1] ? "festejo" : "cansado") : (traba > 0 ? "tropieza" : (dt > 0 && pasos > 0 ? "correr" : "parado")), real);
        otros.forEach(function (o, n) { o.z = -Math.min(largo, f * C.umbrales[1 - n] * paso); K.posar(o, dt > 0 && !fin ? "correr" : "parado", real); });
        K.mirar(4.2, 3.4, vos.z + 8.5, 0, 1, vos.z - 7);
        E.marca.setText(Math.max(0, C.ms / 1000 - t).toFixed(1).replace(".", ",") + " s");
        if (fin && !E.terminado) { E.sonar("whistle"); E.fin(pasos); }
      };
    },

    /* 2 · GAMBETA: ocho que te salen. Quien marca se cruza a tu carril y se
       tira; después de tirarse ya no cambia */
    prueba3D_gambeta: function (E) {
      var C = E.cfg, K = E.campo, X = [-2.7, 0, 2.7], carril = 1, choques = 0, vel = 9, sep = vel * C.cada_ms / 1000, golpe = 0, amague = 0;
      var vos = E.vos(), marcas = [], k;
      for (k = 0; k < C.rivales; k++) {
        var doble = k >= C.dobles_desde && k % 2 === 1, m = { f: E.rival(k), z: -(16 + k * sep), c: Math.floor(Math.random() * 3), tirado: false, vivo: true, socio: null };
        m.f.x = X[m.c]; m.f.z = m.z; m.f.rumbo = 0;
        marcas.push(m);
        if (doble) { var s = { f: E.rival(k + 8), z: m.z, c: (m.c + 1) % 3, tirado: false, vivo: true, esSocio: true }; s.f.x = X[s.c]; s.f.z = s.z; s.f.rumbo = 0; m.socio = s; marcas.push(s); }
      }
      K.arco(-(16 + C.rivales * sep + 18));
      E.gesto = function (zona) {
        if (zona === "izq" && carril > 0) { carril--; amague = 0.25; }
        else if (zona === "der" && carril < 2) { carril++; amague = 0.25; }
      };
      E.tick = function (dt, real) {
        golpe = Math.max(0, golpe - dt); amague = Math.max(0, amague - dt);
        vos.z -= vel * dt * (golpe > 0 ? 0.35 : 1);
        vos.x += (X[carril] - vos.x) * Math.min(1, dt * 16);
        marcas.forEach(function (m) {
          var d = vos.z - m.z;
          /* te lee: a 7,5 metros se cruza a tu carril; a 4,3 se tira y queda */
          if (!m.tirado && !m.esSocio && d < 7.5 && d > 4.3) m.c = carril;
          if (!m.tirado && d <= 4.3) {
            m.tirado = true;
            if (m.socio) { m.socio.c = m.c === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1; m.socio.tirado = true; }
          }
          if (!m.tirado || m.esSocio) m.f.x += (X[m.c] - m.f.x) * Math.min(1, dt * (m.esSocio ? 14 : 7));
          if (m.vivo && Math.abs(d) < 0.9 && Math.abs(m.f.x - vos.x) < 1.25) { m.vivo = false; choques++; golpe = 0.45; E.cartel("¡CHOQUE!", 500); E.sonar("caida"); }
          K.posar(m.f, m.tirado ? "barrida" : "bloqueo", real);
        });
        K.posar(vos, E.terminado ? (choques <= C.umbrales[1] ? "festejo" : "cansado") : (golpe > 0 ? "tropieza" : (amague > 0 ? "amaga" : (dt > 0 ? "correr" : "parado"))), real);
        K.pelota.position.set(vos.x + 0.25, 0.24, vos.z - 0.9); K.pelota.rotation.x -= dt * 12;
        K.mirar(vos.x * 0.5, 4.6, vos.z + 8, vos.x * 0.6, 0.8, vos.z - 8);
        E.marca.setText("choques: " + choques);
        if (!E.terminado && vos.z < marcas[marcas.length - 1].z - 6) E.fin(choques);
      };
    },

    /* 3 · TIRO EN MOVIMIENTO: tres entradas al área, con la marca atrás.
       Quien ataja se mueve; se elige palo */
    prueba3D_tiro: function (E) {
      var C = E.cfg, K = E.campo, zArco = -30, t = 0, goles = 0, tirados = 0, vuelo = null, espera = 0, perdida = false;
      var vos = E.vos(), arq = E.rival(0, true), marca = E.rival(3), quedo = null;
      K.arco(zArco); arq.z = zArco + 0.6; arq.rumbo = 0;
      var amp = AW * 0.36, alcance = 1.35;
      var arqX = function (tt) { return Math.sin(tt * C.arquero_vel * (1 + tirados * 0.25)) * amp; };
      var entra = function () { vos.x = (tirados % 2 ? 5 : -5); vos.z = -4; marca.x = vos.x * 1.5; marca.z = 1.5; vuelo = null; perdida = false; quedo = null; };
      entra();
      var cerrar = function (texto, gol) {
        tirados++; if (gol) { goles++; E.sonar("net"); }
        E.cartel(texto, 800); espera = 1.1;
      };
      E.gesto = function (zona) {
        if (vuelo || espera > 0 || tirados >= C.pelotas) return;
        var x1 = zona === "izq" ? -AW * 0.38 : (zona === "der" ? AW * 0.38 : 0);
        vuelo = { t: 0, x0: vos.x, z0: vos.z - 0.9, x1: x1, y1: zona === "medio" ? 1.5 : 0.9, dur: Math.hypot(x1 - vos.x, zArco - vos.z) / (C.pelota_vel / 22) };
        E.sonar("kick");
      };
      E.tick = function (dt, real) {
        t += dt;
        if (espera > 0) { espera -= dt; if (espera <= 0) { if (tirados >= C.pelotas) E.fin(goles); else entra(); } }
        var corre = !vuelo && espera <= 0 && dt > 0 && !E.terminado;
        if (corre) {
          vos.z -= 4.4 * dt; vos.x += (0 - vos.x) * dt * 0.35;
          marca.z += (vos.z + 0.6 - marca.z) * dt * 0.75 + (-4.4 * dt); marca.x += (vos.x - marca.x) * dt * 1.2;
          if (marca.z - vos.z < 1.1 || vos.z < zArco + 9) { perdida = true; cerrar("TE LA SACARON", false); }
        }
        vos.rumbo = PI; marca.rumbo = PI;
        var ax = quedo != null ? quedo : arqX(t);
        arq.x = ax;
        if (vuelo) {
          vuelo.t += dt;
          var k = Math.min(1, vuelo.t / vuelo.dur);
          K.pelota.position.set(vuelo.x0 + (vuelo.x1 - vuelo.x0) * k, 0.24 + vuelo.y1 * k + Math.sin(k * PI) * 0.5, vuelo.z0 + (zArco - vuelo.z0) * k);
          if (k >= 1) {
            var tapa = Math.abs(vuelo.x1 - ax) < alcance;
            quedo = ax; arq.tiro = vuelo.x1 < ax ? -1 : 1; arq.tapa = tapa;
            cerrar(tapa ? "LA TAPÓ" : "¡GOL!", !tapa);
            vuelo = null;
          }
        } else if (espera <= 0 || perdida) K.pelota.position.set(perdida ? marca.x : vos.x + 0.25, 0.24, (perdida ? marca.z : vos.z) - 0.9);
        K.posar(vos, E.terminado ? (goles >= C.umbrales[1] ? "festejo" : "cansado") : (vuelo || (espera > 0 && !perdida) ? "patear" : (corre ? "correr" : "parado")), real);
        K.posar(marca, perdida ? "quite" : (corre ? "correr" : "parado"), real);
        if (quedo != null && espera > 0 && !perdida) { arq.mod.raiz.scale.x = Math.abs(arq.mod.raiz.scale.x) * (arq.tiro > 0 ? 1 : -1); K.posar(arq, arq.tapa ? "ataja" : "estirada", real); }
        else { arq.mod.raiz.scale.x = Math.abs(arq.mod.raiz.scale.x); K.posar(arq, "guardia", real); }
        K.mirar(vos.x * 0.85, 4.0, vos.z + 9.5, vos.x * 0.3, -1.6, zArco);
        E.marca.setText("goles: " + goles + " de " + C.pelotas);
      };
    },

    /* 4 · TIRO LIBRE: dirección y altura. La barrera salta y quien ataja vuela */
    prueba3D_tiro_libre: function (E) {
      var C = E.cfg, K = E.campo, zArco = -20, bx = -1.2, t = 0, paso = 0, intento = 0, mejor = 0, u = 0, v = 1, vuelo = null, espera = 0, fallo = null;
      /* las franjas del ejercicio dibujado, llevadas al arco (0 a 1) */
      var A = { x0: 300, x1: 660, y0: 130, y1: 290 };
      var nu = function (px) { return (px - A.x0) / (A.x1 - A.x0); }, nv = function (py) { return (py - A.y0) / (A.y1 - A.y0); };
      var enArco = function (uu, vv) { return new T.Vector3((uu - 0.5) * AW, (1 - vv) * AH, zArco); };
      var vos = E.vos(), arq = E.rival(0, true), barrera = [E.rival(2), E.rival(4), E.rival(5)];
      K.arco(zArco);
      vos.x = bx - 0.5; vos.z = 2.2;
      arq.x = (nu((C.arquero[0] + C.arquero[1]) / 2) - 0.5) * AW; arq.z = zArco + 0.5; arq.rumbo = 0;
      var zB = -9.15, kB = zB / zArco;
      barrera.forEach(function (b, n) { var uu = nu(C.barrera[0]) + (nu(C.barrera[1]) - nu(C.barrera[0])) * (n + 0.5) / 3; b.x = bx + ((uu - 0.5) * AW - bx) * kB; b.z = zB; b.rumbo = 0; });
      K.pelota.position.set(bx, 0.24, 0);
      /* la mira: se ve siempre, también detrás de la barrera */
      var aro = new T.Mesh(new T.RingGeometry(0.42, 0.66, 16), new T.MeshBasicMaterial({ color: 0xffd84d, side: T.DoubleSide, depthTest: false }));
      aro.renderOrder = 10; K.escena.add(aro);
      var ang = C.angulo_px / (A.x1 - A.x0);
      [0, 1].forEach(function (n) { var q = new T.Mesh(new T.PlaneGeometry(ang * AW, ang * AW * 0.9), new T.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.35, side: T.DoubleSide })); q.position.set((n ? 1 : -1) * (AW / 2 - ang * AW / 2), AH - ang * AW * 0.45, zArco - 0.2); K.escena.add(q); });
      var ida = function (x, a, b) { var L = b - a, m = x % (2 * L); return a + (m < L ? m : 2 * L - m); };
      var juzgar = function () {
        var px = A.x0 + u * (A.x1 - A.x0), py = A.y0 + v * (A.y1 - A.y0);
        var adentro = px > A.x0 && px < A.x1 && py > A.y0 && py < A.y1;
        if (!adentro) return Math.min(Math.abs(px - A.x0), Math.abs(px - A.x1)) < 10 && py > A.y0 - 10 && py < A.y1 || Math.abs(py - A.y0) < 10 && px > A.x0 - 10 && px < A.x1 + 10 ? { v: 1, t: "¡EL PALO!" } : { v: 0, t: "AFUERA" };
        if (px > C.barrera[0] && px < C.barrera[1] && py > C.barrera_y) return { v: 0, t: "EN LA BARRERA", barrera: true };
        if (px > C.arquero[0] && px < C.arquero[1] && py > C.arquero_y) return { v: 1, t: "LA SACÓ", saca: true };
        if (py < A.y0 + C.angulo_px && (px < A.x0 + C.angulo_px || px > A.x1 - C.angulo_px)) return { v: 3, t: "¡AL ÁNGULO!" };
        return { v: 2, t: "¡GOL!" };
      };
      E.gesto = function () {
        if (paso === 0) { paso = 1; t = 0; E.consigna.setText(E.T.consigna_2); return; }
        if (paso !== 1) return;
        paso = 2;
        var r = juzgar(), fin = enArco(u, v);
        if (r.barrera) fin = new T.Vector3(bx + (fin.x - bx) * kB, 1.3, zB + 0.3);
        vuelo = { t: 0, r: r, fin: fin, alto: r.barrera ? 0.6 : 1.6 + (1 - v) * 0.8, comba: (u < 0.5 ? 1 : -1) * 1.2 };
        E.sonar("kick");
      };
      E.tick = function (dt, real) {
        t += dt;
        if (paso === 0) u = nu(ida(t * C.vel_x, A.x0 - 50, A.x1 + 50));
        if (paso === 1) v = nv(ida(t * C.vel_y, A.y0 - 40, A.y1 + 10));
        aro.visible = paso < 2 && E.corriendo && !E.terminado;
        aro.position.copy(enArco(u, paso === 0 ? 0.5 : v)); aro.position.z += 0.3;
        if (vuelo) {
          vuelo.t += dt;
          var k = Math.min(1, vuelo.t / 0.75), f = vuelo.fin;
          K.pelota.position.set(bx + (f.x - bx) * k + Math.sin(k * PI) * vuelo.comba, 0.24 + (f.y - 0.24) * k + Math.sin(k * PI) * vuelo.alto, f.z * k);
          if (k >= 1) {
            var r = vuelo.r; vuelo = null; fallo = r; mejor = Math.max(mejor, r.v); intento++;
            E.cartel(r.t, 900); if (r.v >= 2) E.sonar("net");
            espera = 1.1;
          }
        } else if (espera > 0) {
          espera -= dt;
          if (espera <= 0) {
            if (intento >= C.intentos || mejor === 3) E.fin(mejor);
            else { K.pelota.position.set(bx, 0.24, 0); paso = 0; t = 0; fallo = null; E.consigna.setText(E.T.consigna_otra); }
          }
        }
        var pateo = paso === 2 && !E.terminado;
        K.posar(vos, E.terminado ? (mejor >= 2 ? "festejo" : "cansado") : (pateo ? "patear" : "parado"), real);
        barrera.forEach(function (b) { K.posar(b, pateo && (vuelo || fallo) ? "bloqueo_salto" : "bloqueo", real); });
        var vuela = pateo && (vuelo ? vuelo.r : fallo), lado = vuela && u < nu((C.arquero[0] + C.arquero[1]) / 2) ? -1 : 1;
        arq.mod.raiz.scale.x = Math.abs(arq.mod.raiz.scale.x) * (vuela && lado < 0 ? -1 : 1);
        K.posar(arq, vuela ? (vuela.saca ? "ataja" : (vuela.v >= 2 ? "estirada" : "guardia")) : "guardia", real);
        K.mirar(bx + 1.6, 3.0, 9.5, 0, -1.2, zArco);
        E.marca.setText("intento " + Math.min(C.intentos, intento + 1) + " de " + C.intentos);
      };
    },

    /* 5 · BARRIDA: tres que vienen con pelota, cada uno más rápido. El
       segundo frena y arranca antes de la marca */
    prueba3D_barrida: function (E) {
      var C = E.cfg, K = E.campo, n = 0, limpios = 0, tirado = 0, espera = 0, estado = "viene", bz = 0, t = 0;
      var zona = [-(C.zona[1] - 190) / 40, -(C.zona[0] - 190) / 40];   /* de lejos a cerca, en metros delante tuyo */
      var vos = E.vos(), rival = E.rival(1);
      vos.x = -1.6; vos.z = 0; vos.rumbo = PI - 0.5;
      K.marca(0.2, (zona[0] + zona[1]) / 2, 2.4, zona[1] - zona[0]);
      K.raya(-3.4, -12, 0.12, 40); [-28, -20, -12].forEach(function (z) { K.cono(3.2, z); });
      var sale = function () { rival.x = 0.4; rival.z = -34; rival.rumbo = 0; estado = "viene"; tirado = 0; t = 0; vos.x = -1.6; vos.z = 0; };
      var cierra = function (texto, limpio) {
        if (limpio) limpios++;
        n++; E.cartel(texto, 800); espera = 1.0; estado = limpio ? "limpio" : "pasa";
      };
      E.alArrancar = sale; sale();
      E.gesto = function () {
        if (estado !== "viene" || tirado > 0) return;
        tirado = 0.001; E.sonar("caida");
        if (bz >= zona[0] && bz <= zona[1]) cierra("¡QUITE LIMPIO!", true);
        else if (bz < zona[0]) cierra("TE TIRASTE ANTES", false);
        else cierra("LLEGASTE TARDE", false);
      };
      E.tick = function (dt, real) {
        t += dt;
        var vel = C.vel[Math.min(n, C.vel.length - 1)] / 40;
        if (estado === "viene") {
          /* el segundo amaga: frena un instante a mitad de camino */
          var freno = n === 1 && rival.z > -17 && rival.z < -13 ? 0.3 : 1;
          rival.z += vel * freno * dt; bz = rival.z + 0.9;
          if (bz > zona[1] + 1.2) cierra("SE TE FUE", false);
        } else if (estado === "pasa") rival.z += vel * dt;
        if (tirado > 0) { tirado += dt; if (tirado < 0.35) { vos.x += 5 * dt; vos.z -= 4 * dt; } }
        if (espera > 0) { espera -= dt; if (espera <= 0) { if (n >= C.vel.length) E.fin(limpios); else sale(); } }
        if (estado === "limpio") { K.pelota.position.x -= 9 * dt; K.pelota.position.z -= 3 * dt; rival.z += vel * 0.3 * dt; }
        else K.pelota.position.set(rival.x - 0.2, 0.24, rival.z + 0.9);
        K.posar(vos, E.terminado ? (limpios >= C.umbrales[1] ? "festejo" : "cansado") : (tirado > 0 ? "barrida" : "bloqueo"), real);
        K.posar(rival, estado === "limpio" ? "tropieza" : (dt > 0 && E.corriendo ? "correr" : "parado"), real);
        K.mirar(5.2, 3.0, 5.5, -0.4, 0.8, -5);
        E.marca.setText("quites: " + limpios + " de " + C.vel.length);
      };
    }
  };
  Object.assign(P, VISTAS);

  /* la prueba dibujada cede el lugar cuando hay 3D y los modelos ya llegaron */
  var ejercicioViejo = P.pruebaEjercicio;
  P.pruebaEjercicio = function (i) {
    if (usa3D(this) && F3.listos()) {
      try { return this.pruebaEjercicio3D(i); }
      catch (e) { console.error("[prueba3d] " + (e && e.message)); this._pruebaRota = true; this.pruebaSoltar3D(); }
    }
    return ejercicioViejo.apply(this, arguments);
  };
  var entradaVieja = P.vistaPrueba;
  P.vistaPrueba = function () {
    this.pruebaSoltar3D();
    if (usa3D(this)) F3.pedir();
    return entradaVieja.apply(this, arguments);
  };
  var fichadaVieja = P.vistaFichada;
  P.vistaFichada = function () { this.pruebaSoltar3D(); return fichadaVieja.apply(this, arguments); };
  /* el cierre del ejercicio dibujado paraba el reloj; acá la cancha sigue
     viva detrás del cartel de las estrellas */
  var cierreViejo = P.pruebaCierre;
  P.pruebaCierre = function (i, est) {
    var r = cierreViejo.apply(this, arguments), self = this;
    if (this._campo3d) this._atrasVista = function () { self.pruebaSoltar(); self.pruebaSoltar3D(); self.vistaPrueba(self._prueba.division); };
    return r;
  };
})();
