/* ============================================================================
   PAMPA STAR · phaser/scenes/fondos3d.js — LA PORTADA Y LOS MENÚS EN 3D

   Dic 2026, pedido de Rodri: "quiero una versión toda 3D, desde el inicio".
   La portada, OPCIONES, ARMÁ TU CARRERA, ARMÁ TU PINTA, la prueba, la fichada
   y el resto de las vistas del Master tenían fondo pintado. Acá cada una
   recibe un decorado vivo de scenes/sets3d.js:

     · "portada": la cancha de la división (mundo3d.js) vista desde el
       lateral, con gente del club pasándose la pelota y alguien que trota.
     · "practica": la cancha de entrenamiento de la prueba (prueba3d.js) con
       un slalom entre conos, dos que se la pasan y un remate al arco.
     · "estadio" y "viaje", que ya existían, para las demás.

   Las vistas no cambian: piden su fondo como siempre (fondoDeEstilo) y el
   decorado se monta encima de la pintura, con su velo para leer. Sin WebGL o
   con CANCHA: PLANA queda el fondo de siempre.
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE, S3 = window.PampaSets3D, PM = window.PampaModelos, F3 = window.PampaFiguras3D, PR3 = window.PampaPrueba3D;
  var M = window.PampaMasterScene, TI = window.PampaTitulo, ED = window.PampaEditor, IN = window.PampaIntro;
  if (!T || !S3 || !PM || !F3 || !PR3 || !M) return;
  var POSES = F3.POSES, PI = Math.PI;

  var PELOS = ["#1c1613", "#5a3a22", "#c9a24a", "#2a2a33", "#7a2e1c"], PIELES = ["#e9b58c", "#c98f62", "#8a5a3a", "#f0c9a4"], CARAS = ["clasico", "rulos", "melena", "rapado", "flequillo", "mohicano"];
  function pinta(n, mujer, arquero) { return { mujer: mujer, arquero: !!arquero, rival: false, numero: arquero ? 1 : 3 + n * 2, piel: PIELES[n % 4], pelo: PELOS[(n * 3 + 1) % 5], cara: CARAS[(n * 5 + 2) % 6], camiseta: null }; }
  function esMujer() {
    var G = window.PampaGenero, g = window.PAMPA_GAME;
    return !!(G && g && G.esFemenino(g.registry.get("genero")));
  }

  /* alguien del decorado: su modelo y la sombra que pisa */
  function figura(juego, escena, o, x, z, rumbo) {
    var mod = PM.crear(juego, o);
    mod.raiz.scale.multiplyScalar(0.88);
    escena.add(mod.raiz);
    var sombra = new T.Mesh(new T.CircleGeometry(0.42, 12), new T.MeshBasicMaterial({ color: 0x06120b, transparent: true, opacity: 0.35, depthWrite: false }));
    sombra.rotation.x = -PI / 2; sombra.position.y = 0.04; escena.add(sombra);
    return { mod: mod, sombra: sombra, pose: null, t: 0, x: x, z: z, rumbo: rumbo || 0 };
  }
  function posar(f, nombre, dt) {
    var pose = POSES[nombre];
    if (f.pose !== pose) { f.pose = pose; f.t = 0; }
    f.t += dt;
    PM.posar(f.mod, pose.fn(Math.floor(f.t * 12) / 12));
    PM.gesto(f.mod, pose.gesto);
    f.mod.raiz.position.set(f.x, 0, f.z); f.mod.raiz.rotation.y = f.rumbo;
    f.sombra.position.x = f.x; f.sombra.position.z = f.z;
  }
  function pelota(escena) {
    var c = document.createElement("canvas"), g; c.width = 32; c.height = 16; g = c.getContext("2d");
    g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 32, 16); g.fillStyle = "#1b1420";
    [[4, 4], [14, 10], [22, 3], [28, 11], [9, 13]].forEach(function (q) { g.fillRect(q[0], q[1], 4, 3); });
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false;
    var m = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshLambertMaterial({ map: t }));
    m.position.y = 0.22; escena.add(m);
    return m;
  }

  /* dos que se la pasan: va, la paran, vuelve */
  function pareja(a, b, bola, periodo, desfase) {
    var rumbo = Math.atan2(b.x - a.x, b.z - a.z), largo = Math.hypot(b.x - a.x, b.z - a.z);
    a.rumbo = rumbo; b.rumbo = rumbo + PI;
    return function (t, dt) {
      var u = ((t + desfase) % periodo) / periodo, ida = u < 0.5, k = ida ? u * 2 : u * 2 - 1;
      var de = ida ? a : b, hacia = ida ? b : a;
      posar(de, k < 0.42 ? "pase" : "parado", dt);
      posar(hacia, k > 0.6 ? "recibe" : "parado", dt);
      var v = Math.min(1, Math.max(0, (k - 0.1) / 0.62)), m = (0.6 + (largo - 1.2) * v) / largo;
      bola.position.set(de.x + (hacia.x - de.x) * m, 0.22 + Math.sin(v * PI) * 0.35, de.z + (hacia.z - de.z) * m);
      bola.rotation.x += dt * 9 * (v > 0 && v < 1 ? 1 : 0);
    };
  }

  /* ── la portada: la cancha de la división, con el club entrenando ── */
  S3.Decorado.prototype.portada = function () {
    var self = this, E = this.cancha.escena;
    this.plano = function (t) {
      var x = -2 + Math.sin(t * 0.06) * 9;
      return { modo: "cine", fondo: "portada", x: x, y: 2.3, z: 15, giro: -0.06 - x * 0.012, f: 640, hy: 236 };
    };
    PM.cargar(function (juego) {
      if (self.muerto || !juego) return;
      var mujer = esMujer();
      var a = figura(juego, E, pinta(0, mujer), -9, 7), b = figura(juego, E, pinta(1, mujer), -2, 3);
      var c = figura(juego, E, pinta(2, mujer), 3, 8), d = figura(juego, E, pinta(3, mujer), 10, 4);
      var trota = figura(juego, E, pinta(4, mujer), -30, -2, PI / 2);
      self.vivos.push(pareja(a, b, pelota(E), 3.4, 0));
      self.vivos.push(pareja(c, d, pelota(E), 4.2, 1.3));
      self.vivos.push(function (t, dt) {
        trota.x = -34 + (t * 3.4) % 68;
        posar(trota, "correr", dt);
      });
    });
  };

  /* ── la intro: la cancha de la división, vacía, con una pelota. Cada plano
     de scenes/intro.js le pone su toma (mundo.toma) y puede congelarla ── */
  S3.Decorado.prototype.intro = function () {
    var self = this, tick = this.tick;
    this.bola = pelota(this.cancha.escena);
    this.bola.visible = false;
    this.toma = null;
    this.plano = function (t) { return self.toma ? self.toma.fn(t - self.toma.t0) : { modo: "cine", fondo: "intro_0", x: 0, y: 3, z: 30, giro: 0, f: 560, hy: 220 }; };
    this.tick = function (dt) { tick.call(this, this.congelado ? 0 : dt); };
  };

  /* ── la práctica: slalom, pases y un remate al arco ── */
  S3.Decorado.prototype.practica = function () {
    var self = this, campo = this.campo = new PR3.Campo(null), i;
    this.cv = campo.cv;
    campo.pelota.visible = false;
    campo.arco(-22);
    for (i = 0; i < 6; i++) campo.cono(-11 + i * 3, -3);
    this.vivos.push(function (t) {
      var a = Math.sin(t * 0.08);
      campo.mirar(a * 8, 3.1, 15, a * 2.5, 1.3, -8);
    });
    PM.cargar(function (juego) {
      if (self.muerto || !juego) return;
      var E = campo.escena, mujer = esMujer();
      var zig = figura(juego, E, pinta(0, mujer), -13, -3), bolaZig = pelota(E);
      var a = figura(juego, E, pinta(1, mujer), 6, -9), b = figura(juego, E, pinta(2, mujer), 13, -13);
      var patea = figura(juego, E, pinta(3, mujer), -2, -11, PI), bolaTiro = pelota(E);
      var ataja = figura(juego, E, pinta(5, mujer, true), 0, -21.4, 0);
      self.vivos.push(pareja(a, b, pelota(E), 3.6, 0.5));
      /* el slalom: va y vuelve entre los conos con la pelota adelante */
      self.vivos.push(function (t, dt) {
        var u = (t * 0.11) % 1, ida = u < 0.5, k = ida ? u * 2 : 2 - u * 2, x = -13 + k * 19, z = -3 + Math.sin(k * 19 / 3 * PI) * 1.1;
        var dx = (ida ? 1 : -1) * 19, dz = Math.cos(k * 19 / 3 * PI) * 1.1 * 19 / 3 * PI * (ida ? 1 : -1);
        zig.x = x; zig.z = z; zig.rumbo = Math.atan2(dx, dz);
        posar(zig, "encara", dt);
        bolaZig.position.set(x + Math.sin(zig.rumbo) * 0.7, 0.22, z + Math.cos(zig.rumbo) * 0.7);
        bolaZig.rotation.x += dt * 8;
      });
      /* el remate: cada seis segundos, a un palo; quien ataja vuela */
      self.vivos.push(function (t, dt) {
        var u = t % 6, lado = Math.floor(t / 6) % 2 ? 1 : -1;
        posar(patea, u > 3.6 ? "patear" : "parado", dt);
        ataja.x = u > 4.15 ? lado * Math.min(1.6, (u - 4.15) * 5) : 0;
        ataja.mod.raiz.scale.x = Math.abs(ataja.mod.raiz.scale.x) * (lado > 0 ? 1 : -1);
        posar(ataja, u > 4.15 ? "vuelo" : "guardia", dt);
        var v = Math.min(1, Math.max(0, (u - 4.05) / 0.55));
        bolaTiro.position.set(-2 + (lado * 2.6 + 2) * v, 0.22 + Math.sin(v * PI * 0.8) * 1.5, -11.6 - 10.4 * v);
        bolaTiro.visible = u < 5.4;
        bolaTiro.rotation.x -= dt * 14 * (v > 0 ? 1 : 0);
      });
    });
  };

  /* ── a qué vista le toca cada decorado ── */
  var V = S3.VISTAS;
  V["titulo.vistaMenu"] = "portada";
  V["titulo.vistaOpciones"] = { tipo: "portada", velo: 0.66 };
  V["master.vistaPrueba"] = V["master.vistaFichada"] = V["master.vistaPuesto"] = "practica";
  ["master.vistaSemana", "master.vistaCodigo", "master.vistaBorrarCarrera", "master.vistaCeremoniaArmada", "master.vistaCierre", "master.vistaTuCarrera", "master.vistaCreditos"].forEach(function (v) { V[v] = "estadio"; });
  V["master.vistaCapituloArmada"] = V["master.vistaVueltaArmada"] = { tipo: "viaje", velo: 0.62 };

  /* la portada y ARMÁ TU PINTA son otras escenas: montan decorados con lo
     mismo que usa el Master */
  var P = M.prototype;
  var prestado = { montarDecorado: P.montarDecorado, pausarDecorado: P.pausarDecorado, soltarDecorado: P.soltarDecorado };
  if (TI) {
    Object.assign(TI.prototype, prestado, {
      /* la cancha de la portada es la de la división de tu carrera guardada */
      divisionDeFondo: function () {
        try { var sv = JSON.parse(this.crudoDelMaster() || "null"); return (sv && sv.division) || null; }
        catch (e) { return null; }
      }
    });
  }
  if (ED) {
    Object.assign(ED.prototype, prestado);
    var crearPinta = ED.prototype.create;
    ED.prototype.create = function () {
      var r = crearPinta.apply(this, arguments);
      this.montarDecorado("practica", true, 0.62);
      return r;
    };
  }
  /* ARMÁ TU CARRERA no pide su fondo por fondoDeEstilo: va con la cancha, como la tabla */
  var elegirViejo = P.vistaElegir;
  P.vistaElegir = function () {
    this.montarDecorado("estadio", true);
    return elegirViejo.apply(this, arguments);
  };

  /* ── LA INTRO: los ocho planos pasan en la cancha 3D. El decorado se monta
     una vez al arrancar el opening, debajo de todo (corteSeco vacía la capa
     y él queda); cada plano cambia la toma y apaga su fondo pintado. Las
     figuras ya pasan a modelado por figuras3d.js. El logo sigue en negro ── */
  if (!IN) return;
  Object.assign(IN.prototype, prestado, {
    divisionDeFondo: function () {
      try { var sv = JSON.parse((this.crudoDelMaster ? this.crudoDelMaster() : localStorage.getItem("pampa_master_v1")) || "null"); return (sv && sv.division) || null; }
      catch (e) { return null; }
    }
  });
  function toma(clave, hy, f, mover) {
    return function (t) { var p = mover(t); p.modo = "cine"; p.fondo = "intro_" + clave; p.f = f; p.hy = hy; return p; };
  }
  /* la ráfaga: un lugar de la cancha por figura (chilena, cabezazo, barrida, quien ataja) */
  var RAFAGA = [
    { x: -18, y: 1.1, z: 18, giro: 0.55, hy: 340 },
    { x: 14, y: 2.6, z: 24, giro: -0.4, hy: 280 },
    { x: 2, y: 0.5, z: 11, giro: 0.05, hy: 380 },
    { x: -41, y: 1.3, z: 2, giro: PI / 2 + 0.1, hy: 300 }
  ];
  var TOMAS = {
    /* el potrero visto de lejos, la cámara que baja despacio */
    p1: { velo: 0.1, fn: toma("p1", 170, 520, function (t) { return { x: -30 + t * 2, y: 9 - t * 0.6, z: 48, giro: 0.22 }; }) },
    /* la pelota quieta en el pasto, a ras del piso */
    p2: { velo: 0.12, bola: [0, 0.22, 0], fn: toma("p2", 300, 900, function (t) { return { x: 0, y: 0.35, z: 4.6 - t * 0.2, giro: 0 }; }) },
    /* el grito, desde abajo y contra el cielo */
    p4: { velo: 0.28, fn: toma("p4", 430, 560, function (t) { return { x: -6 + t * 1.2, y: 0.6, z: 10, giro: -0.1 }; }) },
    p3: { velo: 0.4, fn: null },
    /* el silencio: la pelota en el aire y todo quieto */
    p5: { velo: 0.45, bola: [0, 1.7, 0], quieto: true, fn: toma("p5", 300, 800, function () { return { x: 0.4, y: 1.2, z: 5, giro: 0 }; }) },
    /* quien ataja, delante del arco */
    p6: { velo: 0.22, fn: toma("p6", 300, 620, function (t) { return { x: -41 + t * 0.4, y: 1.3, z: 1.5, giro: PI / 2 + 0.08 }; }) },
    /* el gol, con la tribuna de fondo y el arco a un costado */
    p7: { velo: 0.28, fn: toma("p7", 330, 560, function (t) { return { x: -34 + t * 0.6, y: 1.2, z: 10, giro: 0.4 }; }) }
  };
  var SIN_PINTURA = { fondo_tribuna: 1, i_pueblo: 1, d_cartel: 1, pose_pelota_vieja: 1 };

  var arrancarOpening = IN.prototype.arrancarOpening;
  IN.prototype.arrancarOpening = function () {
    if (this.montarDecorado("intro", true, 0)) {
      this._intro3d = this._set3d.mundo;
      this._velo3d = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0).setOrigin(0, 0).setDepth(-8999);
    }
    return arrancarOpening.apply(this, arguments);
  };
  var fondoDeDiseno = IN.prototype.fondoDeDiseno, fondoIntro = IN.prototype.fondoIntro;
  IN.prototype.fondoDeDiseno = function () { return this._intro3d ? true : fondoDeDiseno.apply(this, arguments); };
  IN.prototype.fondoIntro = function () { if (!this._intro3d) return fondoIntro.apply(this, arguments); };

  Object.keys(TOMAS).forEach(function (nombre) {
    var viejo = IN.prototype[nombre];
    IN.prototype[nombre] = function (dur) {
      var mundo = this._intro3d, T0 = TOMAS[nombre];
      if (!mundo) return viejo.apply(this, arguments);
      var fn = T0.fn;
      if (!fn) {
        var paso = (dur || 4000) / 1000 / RAFAGA.length;
        fn = function (t) { var r = RAFAGA[Math.min(RAFAGA.length - 1, Math.floor(t / paso))]; return { modo: "cine", fondo: "intro_r" + r.hy, x: r.x, y: r.y, z: r.z, giro: r.giro, f: 560, hy: r.hy }; };
      }
      mundo.congelado = !!T0.quieto;
      mundo.toma = { fn: fn, t0: mundo.t };
      mundo.bola.visible = !!T0.bola;
      if (T0.bola) mundo.bola.position.set(T0.bola[0], T0.bola[1], T0.bola[2]);
      this._velo3d.setAlpha(T0.velo);
      var r = viejo.apply(this, arguments);
      /* lo pintado que el plano puso igual: la tribuna, el pueblo, el cartel y la pelota sola */
      this.capa.list.slice().forEach(function (o) {
        var k = o.texture && o.texture.key;
        if ((k && SIN_PINTURA[k]) || (T0.bola && (k === "ball" || o.type === "Arc")) || (o.type === "Text" && o.style && o.style.color === "#1c3a24")) o.destroy();
      });
      return r;
    };
  });
})();
