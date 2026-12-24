/* ============================================================================
   PAMPA STAR · phaser/scenes/sets3d.js — LOS DECORADOS 3D DE LA VIDA

   Nov 2026, pedido de Rodri: que la entrevista y el viaje tengan su
   escenario en 3D. Son decorados vivos detrás de lo que ya había: las
   preguntas, los globos y los botones no cambian.

     · "radio": el estudio de la FM donde te entrevista Nito. La mesa con los
       dos micrófonos, la consola, el cartel de AL AIRE prendido, los
       discos en la pared y la ventana a la calle. Nito de un lado, vos del
       otro, modelados con muneco3d.js.
     · "viaje": el colectivo por la ruta camino a la cancha, con el campo,
       los postes, los caldenes y el molino que pasan. Va en la previa.
     · "portada" y "practica" (dic 2026, scenes/fondos3d.js): la cancha con
       gente entrenando detrás del título y de los menús.

   El decorado se monta al pedir el fondo de la vista (fondoDeEstilo) y se
   desmonta al pasar a una vista que no lo usa. Sin WebGL, o con la cancha
   3D apagada, queda el fondo de siempre.
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE, C3 = window.PampaCancha3D, MU = window.PampaMuneco, M = window.PampaMasterScene;
  if (!T || !C3 || !MU || !M) return;
  var FX = C3.fx, SW = 960, SH = 540;
  /* cada vista: el decorado que le toca, o { tipo, velo } si pide otro velo */
  var VISTAS = { "master.vistaOrigen": "radio", "master.vistaPrevia": "viaje" };
  var VELO = { radio: 0.34, viaje: 0.3, estadio: 0.68, portada: 0.3, practica: 0.5 };
  function col(h) { return new T.Color(h); }

  function Decorado(tipo, o) {
    this.tipo = tipo; this.o = o; this.pal = o.pal; this.t = 0; this.vivos = []; this.figuras = [];
    this.r = FX.rngDe("set_" + tipo);
    /* "estadio" (nov 2026): detrás de la tabla, la cancha de tu división, la
       misma del partido (mundo3d.js), con la cámara que la recorre despacio.
       Subir de división se ve también acá */
    if (tipo === "estadio" || tipo === "portada" || tipo === "intro") {
      this.cancha = new C3.Mundo(o.pal, o.ambId); this.cv = this.cancha.cv;
      if (tipo === "portada") this.portada();
      if (tipo === "intro") this.intro();
      return;
    }
    if (tipo === "practica") { this.practica(); return; }
    this.lz = new C3.Lienzo(); this.cv = this.lz.cv;
    this.escena = new T.Scene();
    this.cam = new T.PerspectiveCamera(38, SW / SH, 0.2, 500);
    if (tipo === "radio") this.radio(); else this.viaje();
  }
  Decorado.prototype = {
    mat: function (hex) { return new T.MeshLambertMaterial({ color: col(hex) }); },
    caja: function (w, h, d, mat, x, y, z, padre) {
      var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (padre || this.escena).add(m); return m;
    },

    /* ── el estudio de la FM ── */
    radio: function () {
      var self = this, E = this.escena, pal = this.pal;
      E.background = col("#2a1c14");
      E.add(new T.HemisphereLight(col("#ffe6c4"), col("#3a2414"), 1.25));
      var lampara = new T.PointLight(col("#ffd9a0"), 26, 12); lampara.position.set(0, 2.9, 0.4); lampara.castShadow = true; E.add(lampara);
      var madera = this.mat("#7a5230"), oscura = this.mat("#3d2616");
      /* piso de tablas, paredes empapeladas y zócalo */
      var cp = FX.lienzo(256, 256), g = cp.getContext("2d"), i;
      for (i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#8a5f38" : "#7d5532"; g.fillRect(i * 32, 0, 32, 256); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(i * 32, 0, 2, 256); }
      var tp = FX.texDe(cp); tp.wrapS = tp.wrapT = T.RepeatWrapping; tp.repeat.set(3, 3);
      var piso = new T.Mesh(new T.PlaneGeometry(12, 10), new T.MeshLambertMaterial({ map: tp })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; E.add(piso);
      var cw = FX.lienzo(128, 128), gw = cw.getContext("2d");
      gw.fillStyle = "#c9b78e"; gw.fillRect(0, 0, 128, 128);
      for (i = 0; i < 16; i++) { gw.fillStyle = "#b8a476"; gw.fillRect(i * 16 + 6, 0, 3, 128); }
      var tw = FX.texDe(cw); tw.wrapS = tw.wrapT = T.RepeatWrapping; tw.repeat.set(6, 2);
      var pared = new T.Mesh(new T.PlaneGeometry(12, 4.4), new T.MeshLambertMaterial({ map: tw })); pared.position.set(0, 2.2, -3); pared.receiveShadow = true; E.add(pared);
      var lado = pared.clone(); lado.rotation.y = Math.PI / 2; lado.position.set(-5, 2.2, 0); E.add(lado);
      this.caja(12, 0.3, 0.08, oscura, 0, 0.15, -2.96);
      /* la ventana a la calle: el cielo de la división, con su marco */
      var cielo = FX.lienzo(64, 64), gc = cielo.getContext("2d"), gr = gc.createLinearGradient(0, 0, 0, 64);
      pal.cielo.forEach(function (c, n) { gr.addColorStop(n / (pal.cielo.length - 1), c); });
      gc.fillStyle = gr; gc.fillRect(0, 0, 64, 64); gc.fillStyle = pal.campo[0]; gc.fillRect(0, 50, 64, 14); gc.fillStyle = pal.monte; gc.fillRect(8, 40, 14, 12); gc.fillRect(40, 44, 10, 8);
      var vent = new T.Mesh(new T.PlaneGeometry(2, 1.5), new T.MeshBasicMaterial({ map: FX.texDe(cielo) })); vent.position.set(3, 2.4, -2.95); E.add(vent);
      this.caja(2.2, 0.1, 0.1, oscura, 3, 3.2, -2.9); this.caja(2.2, 0.1, 0.1, oscura, 3, 1.6, -2.9); this.caja(0.1, 1.7, 0.1, oscura, 1.95, 2.4, -2.9); this.caja(0.1, 1.7, 0.1, oscura, 4.05, 2.4, -2.9); this.caja(0.06, 1.6, 0.06, oscura, 3, 2.4, -2.9);
      /* el cartel de AL AIRE, que late */
      var ca = FX.lienzo(256, 96), ga = ca.getContext("2d");
      ga.fillStyle = "#7a0f1c"; ga.fillRect(0, 0, 256, 96); ga.strokeStyle = "#f6efdc"; ga.lineWidth = 6; ga.strokeRect(5, 5, 246, 86);
      ga.fillStyle = "#f6efdc"; ga.font = "900 46px " + ((window.PF && window.PF.display) || "sans-serif"); ga.textAlign = "center"; ga.textBaseline = "middle"; ga.fillText("AL AIRE", 128, 50);
      var aire = new T.Mesh(new T.PlaneGeometry(1.5, 0.56), new T.MeshBasicMaterial({ map: FX.texDe(ca) })); aire.position.set(-0.2, 3.5, -2.94); E.add(aire);
      this.vivos.push(function (t) { aire.material.color.setScalar(0.75 + Math.sin(t * 3) * 0.25); });
      /* los discos colgados y el banderín */
      [[-3.6, 2.9, "#1d1a18", "#b0124f"], [-2.6, 2.3, "#1d1a18", "#f6c11d"], [-3.9, 1.8, "#1d1a18", "#2e5e7a"]].forEach(function (q) {
        var d = new T.Mesh(new T.CircleGeometry(0.42, 24), new T.MeshLambertMaterial({ color: col(q[2]) })); d.position.set(q[0], q[1], -2.94); E.add(d);
        var e = new T.Mesh(new T.CircleGeometry(0.14, 16), new T.MeshLambertMaterial({ color: col(q[3]) })); e.position.set(q[0], q[1], -2.93); E.add(e);
      });
      var band = new T.Mesh(new T.PlaneGeometry(0.9, 0.5, 6, 2), FX.conViento(new T.MeshLambertMaterial({ color: col(this.o.camiseta || "#6ec3ec"), side: T.DoubleSide }), "tela", 0.03)); band.position.set(-1.9, 3.3, -2.9); E.add(band);
      /* la mesa, la consola con sus perillas y los dos micrófonos */
      this.caja(3.4, 0.12, 1.5, madera, 0, 0.95, 0); [[-1.5, -0.6], [1.5, -0.6], [-1.5, 0.6], [1.5, 0.6]].forEach(function (q) { self.caja(0.12, 0.95, 0.12, oscura, q[0], 0.47, q[1]); });
      this.caja(1.1, 0.16, 0.6, this.mat("#2a2a2e"), 0, 1.09, -0.35).rotation.x = -0.25;
      for (i = 0; i < 8; i++) { var p = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.05, 8), this.mat(i % 3 ? "#d8d8d8" : "#f6c11d")); p.position.set(-0.4 + (i % 4) * 0.27, 1.2 - Math.floor(i / 4) * 0.05, -0.45 + Math.floor(i / 4) * 0.2); E.add(p); }
      var vu = [];
      for (i = 0; i < 5; i++) { var b = this.caja(0.06, 0.2, 0.02, new T.MeshBasicMaterial({ color: col(i > 3 ? "#f6c11d" : "#7ee08a") }), -0.16 + i * 0.08, 1.3, -0.62); vu.push(b); }
      this.vivos.push(function (t) { vu.forEach(function (b, n) { b.scale.y = 0.3 + Math.abs(Math.sin(t * (5 + n * 1.7) + n)) * 0.9; }); });
      var fierro = this.mat("#8b8f94"), negro = this.mat("#1d1a18");
      [-1, 1].forEach(function (s) {
        self.caja(0.22, 0.04, 0.22, negro, s * 0.75, 1.03, 0.1);
        self.caja(0.04, 0.45, 0.04, fierro, s * 0.75, 1.25, 0.1).rotation.z = s * 0.3;
        var mic = new T.Mesh(new T.CapsuleGeometry(0.07, 0.14, 4, 8), negro); mic.position.set(s * 0.86, 1.5, 0.1); mic.rotation.z = s * 1.2; mic.castShadow = true; E.add(mic);
      });
      /* el termo y el mate, que no falten */
      var termo = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.36, 10), this.mat("#2e5e7a")); termo.position.set(-1.25, 1.19, 0.3); E.add(termo);
      var mate = new T.Mesh(new T.CylinderGeometry(0.07, 0.05, 0.12, 10), this.mat("#6a4326")); mate.position.set(-1.0, 1.07, 0.38); E.add(mate);
      /* Nito va con su retrato ilustrado, parado detrás de la mesa (lo pone
         montarDecorado encima del estudio); la entrevista se mira desde tu silla */
      /* nov 2026, auditoría: el retrato de Nito parado atrás de la mesa
         quedaba debajo de las opciones y con un renglón cruzándole la cara, y
         Nito ya está en su cuadro al lado del globo. En su silla quedan los
         auriculares colgados y la luz roja del micrófono */
      var arco = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 6, 14, Math.PI), negro); arco.position.set(-1.25, 1.42, -0.62); E.add(arco);
      [-0.16, 0.16].forEach(function (dx) { var c = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.07, 10), negro); c.rotation.z = Math.PI / 2; c.position.set(-1.25 + dx, 1.4, -0.62); E.add(c); });
      var piloto = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ color: col("#ff3b30") })); piloto.position.set(-0.86, 1.62, 0.1); E.add(piloto);
      this.vivos.push(function (t) { piloto.visible = Math.sin(t * 3) > -0.4; });
      [-1.25, 1.25].forEach(function (x) { self.caja(0.55, 0.08, 0.55, oscura, x, 0.56, -0.3); self.caja(0.55, 0.7, 0.08, oscura, x + (x < 0 ? -0.3 : 0.3), 0.95, -0.3).rotation.y = Math.PI / 2; });
      this.camara = function (t) { var a = Math.sin(t * 0.22) * 0.32; self.cam.position.set(Math.sin(a) * 6.2, 2.25, Math.cos(a) * 6.2); self.cam.lookAt(0, 1.45, -0.4); };
    },

    /* ── el colectivo por la ruta ── */
    viaje: function () {
      var self = this, E = this.escena, pal = this.pal, r = this.r, noche = !!(pal.luces && !pal.sol), i;
      E.fog = new T.Fog(col(pal.bruma), 40, 190);
      E.add(FX.cieloVivo(pal));
      E.add(new T.HemisphereLight(col(pal.cielo[2]).lerp(col("#ffffff"), 0.3), col(pal.campo[1]), noche ? 1.0 : 1.5));
      var sol = new T.DirectionalLight(col(pal.sol ? pal.sol.halo : "#cfd6ff"), noche ? 0.8 : 2.1); sol.position.set(-20, 30, 18); sol.castShadow = true;
      sol.shadow.mapSize.set(1024, 1024); var sc = sol.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 14; sc.bottom = -14; sc.far = 100; E.add(sol);
      /* el campo y la ruta: lo que se mueve es el piso y lo que está al costado */
      var campo = new T.Mesh(new T.PlaneGeometry(700, 500), FX.conViento(new T.MeshLambertMaterial({ color: col(pal.campo[0]) }), "pasto", pal.sol ? 0.22 : 0.06));
      campo.rotation.x = -Math.PI / 2; campo.position.y = -0.03; campo.receiveShadow = true; E.add(campo);
      var cr = FX.lienzo(256, 64), g = cr.getContext("2d");
      g.fillStyle = "#4a4a50"; g.fillRect(0, 0, 256, 64); for (i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.1)"; g.fillRect(r() * 256, r() * 64, 2, 2); }
      g.fillStyle = "#f6efdc"; g.fillRect(0, 2, 256, 3); g.fillRect(0, 59, 256, 3); g.fillStyle = "#f6c11d"; g.fillRect(20, 30, 90, 4); g.fillRect(148, 30, 90, 4);
      var tr = FX.texDe(cr); tr.wrapS = T.RepeatWrapping; tr.repeat.set(30, 1);
      var ruta = new T.Mesh(new T.PlaneGeometry(480, 8), new T.MeshLambertMaterial({ map: tr })); ruta.rotation.x = -Math.PI / 2; ruta.receiveShadow = true; E.add(ruta);
      var banq = new T.Mesh(new T.PlaneGeometry(480, 14), this.mat(pal.tierra)); banq.rotation.x = -Math.PI / 2; banq.position.y = -0.015; E.add(banq);
      /* lo que pasa al costado: en una cinta de 240 m que da la vuelta */
      var cinta = new T.Group(); E.add(cinta); var cosas = [];
      function pasa(obj, x, z) { obj.position.x = x; obj.position.z = z; obj.userData.x0 = x; cinta.add(obj); cosas.push(obj); }
      var madera = this.mat("#5a3d24"), fierro = this.mat("#6b6e72");
      for (i = 0; i < 12; i++) { var p = new T.Group(); this.caja(0.22, 6.6, 0.22, madera, 0, 3.3, 0, p); this.caja(1.8, 0.12, 0.12, madera, 0, 6.2, 0, p); pasa(p, -120 + i * 20, -7.2); }
      for (i = 0; i < 60; i++) { var a = new T.Group(); this.caja(0.1, 1.2, 0.1, madera, 0, 0.6, 0, a); pasa(a, -120 + i * 4, -9.5); }
      for (i = 0; i < 3; i++) { var mo = new T.Group(); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { self.caja(0.16, 11, 0.16, fierro, q[0] * 0.9, 5.5, q[1] * 0.9, mo); });
        var rueda = new T.Group(); rueda.position.set(0, 11.4, 0.6); for (var k = 0; k < 14; k++) { var eje = new T.Group(); eje.rotation.z = k / 14 * 6.283; self.caja(0.3, 2, 0.04, self.mat("#b9bcbf"), 0, 1.2, 0, eje); rueda.add(eje); } mo.add(rueda);
        this.vivos.push((function (rd) { return function (t) { rd.rotation.z = -t * 1.6; }; })(rueda)); pasa(mo, -90 + i * 80, -30 - i * 6); }
      FX.imagen("calden", function (img) {
        if (self.muerto) return;
        var mat = new T.SpriteMaterial({ map: FX.texDe(img), alphaTest: 0.35, color: pal.tinte_ilustrado ? col(pal.tinte_ilustrado) : col("#ffffff") });
        for (var n = 0; n < 16; n++) { var h = 8 + r() * 6, s = new T.Sprite(mat); s.center.set(0.5, 0.02); s.scale.set(h * img.width / img.height, h, 1); s.position.y = 0; pasa(s, -120 + n * 15 + r() * 6, -16 - r() * 40); }
        for (n = 0; n < 5; n++) { var s2 = new T.Sprite(mat); s2.center.set(0.5, 0.02); s2.scale.set(10 * img.width / img.height, 10, 1); pasa(s2, -110 + n * 48, 13 + r() * 5); }
      });
      var L = []; for (i = 0; i < 1500; i++) { var z = r() < 0.5 ? -(5 + r() * 16) : 5 + r() * 8; L.push([(r() - 0.5) * 240, z, 0.3 + r() * 0.5]); }
      var mt = FX.matas(L, [pal.pasto[0], pal.pasto[1], pal.monte_luz], r); mt.userData.x0 = 0; mt.userData.entero = true; cinta.add(mt); var mt2 = mt.clone(); cinta.add(mt2);
      /* el colectivo, con vos en la ventanilla */
      var bondi = new T.Group(), crema = this.mat("#f1e7cf"), rojo = this.mat("#b0124f"), negro = this.mat("#1d1a18");
      this.caja(8, 1.1, 2.4, rojo, 0, 1.05, 0, bondi); this.caja(8.1, 0.14, 2.46, this.mat("#f6c11d"), 0, 1.62, 0, bondi);
      this.caja(8, 0.16, 2.4, crema, 0, 2.86, 0, bondi); this.caja(8, 0.3, 2.4, crema, 0, 1.85, 0, bondi);
      for (i = 0; i <= 6; i++) this.caja(0.16, 1, 2.4, crema, -3.92 + i * 1.3, 2.35, 0, bondi);
      var vid = new T.Mesh(new T.BoxGeometry(7.9, 0.9, 2.3), new T.MeshLambertMaterial({ color: col("#9fd0f2"), transparent: true, opacity: 0.28 })); vid.position.y = 2.35; bondi.add(vid);
      [[-2.6, 1.15], [-2.6, -1.15], [2.6, 1.15], [2.6, -1.15]].forEach(function (q) { var w = new T.Mesh(new T.CylinderGeometry(0.52, 0.52, 0.3, 12), negro); w.rotation.x = Math.PI / 2; w.position.set(q[0], 0.52, q[1]); w.castShadow = true; bondi.add(w); self.vivos.push(function (t) { w.rotation.y = -t * 9; }); });
      E.add(bondi);
      this.vivos.push(function (t) {
        bondi.position.y = Math.abs(Math.sin(t * 13)) * 0.03 + Math.sin(t * 2.1) * 0.02; bondi.rotation.z = Math.sin(t * 1.7) * 0.008;
        var av = t * 16;
        tr.offset.x = av / 16;
        cosas.forEach(function (o) { var x = o.userData.x0 - av; o.position.x = ((x + 120) % 240 + 240) % 240 - 120; });
        mt.position.x = -(av % 240); mt2.position.x = mt.position.x + 240;
      });
      this.camara = function (t) { var a = 0.5 + Math.sin(t * 0.17) * 0.45; self.cam.position.set(Math.sin(a) * 15 + 1, 3.4 + Math.sin(t * 0.23) * 0.5, Math.cos(a) * 15); self.cam.lookAt(0.5, 5.2, 0); };
    },

    tick: function (dt) {
      var tt;
      if (this.cancha) {
        this.t += dt; this.cancha.vivir(dt, null);
        tt = this.t; this.vivos.forEach(function (f) { f(tt, dt); });
        var px = Math.sin(this.t * 0.05) * 30;
        this.cancha.dibujar(this.plano ? this.plano(tt) : { modo: "cine", fondo: "tabla", x: px, y: 8.5, z: 47, giro: -px * 0.003, f: 520, hy: 190 });
        return;
      }
      if (this.campo) {
        this.t += dt; tt = this.t; this.vivos.forEach(function (f) { f(tt, dt); });
        this.campo.dibujar();
        return;
      }
      this.t += dt; FX.reloj.value = this.t;
      var t = this.t; this.vivos.forEach(function (f) { f(t); });
      this.camara(t); this.cam.updateMatrixWorld();
      this.lz.dibujar(this.escena, this.cam);
    },
    /* dónde cae en pantalla un punto del decorado (0..1) y cuánto mide ahí un metro */
    pantalla: function (x, y, z, alto) {
      if (this.cancha || this.campo) return { x: 0, y: 0, alto: 0, ve: false };
      var a = new T.Vector3(x, y, z).project(this.cam), b = new T.Vector3(x, y + alto, z).project(this.cam);
      return { x: (a.x + 1) / 2, y: (1 - a.y) / 2, alto: (b.y - a.y) / 2, ve: a.z > -1 && a.z < 1 };
    },
    liberar: function () { this.muerto = true; if (this.cancha) this.cancha.liberar(); else if (this.campo) this.campo.liberar(); else this.lz.liberar(this.escena); }
  };

  window.PampaSets3D = { Decorado: Decorado, VISTAS: VISTAS, vivos: 0 };

  var P = M.prototype;
  Object.assign(P, {
    /* monta (o reusa) el decorado de un tipo y lo pone de fondo de la vista */
    /* alFondo: la tabla no pide su fondo por fondoDeEstilo (lo pone create una
       vez); el estadio va por debajo de todo lo que la tabla ya dibujó */
    montarDecorado(tipo, alFondo, velo) {
      var flags = (this.game.registry.get("balance") || {}).flags || {};
      if (flags.cancha3d === false || !C3.prendida() || !C3.hayWebGL() || this._setRoto) return false;
      var s = this._set3d;
      if (s && s.tipo !== tipo) { this.soltarDecorado(); s = null; }
      if (!s) {
        var A = window.PampaAmbiente, data = this.game.registry.get("ambientes");
        var div = (this.save && this.save.division) || (this.divisionDeFondo ? this.divisionDeFondo() : null) || "primera_b";
        var amb = A && data ? A.ambienteDe(div, data) : null;
        if (!amb || !amb.pal) return false;
        var look = this.lookGuardado ? this.lookGuardado() : null, mundo;
        try {
          mundo = new Decorado(tipo, { pal: amb.pal, ambId: amb.id, piezas: look && window.PampaAvatar ? window.PampaAvatar.resolver(look) : null,
            camiseta: this.colorDeTuCamiseta ? this.colorDeTuCamiseta() : null, numero: (this.save && this.save.numero) || 10 });
        } catch (e) { console.error("[sets3d] " + tipo + ": " + (e && e.message)); this._setRoto = true; return false; }
        if (this.textures.exists("set3d")) this.textures.remove("set3d");
        s = this._set3d = { tipo: tipo, mundo: mundo, tex: this.textures.addImage("set3d", mundo.cv) };
        window.PampaSets3D.vivos++;
        s.soltar = () => this.soltarDecorado();
        this.events.once("shutdown", s.soltar); this.events.once("destroy", s.soltar);
      }
      var W = this.scale.width, H = this.scale.height;
      var prof = alFondo ? -9000 : 0;
      this.add.image(0, 0, "set3d").setOrigin(0, 0).setDisplaySize(W, H).setDepth(prof);
      /* las figuras ilustradas del decorado: el dibujo de siempre, parado en su
         lugar. Van en una capa propia, debajo del velo; si el dibujo todavía no
         está cargado, entra cuando llega */
      var capa = this.add.container(0, 0).setDepth(prof), figs = [];
      var sumar = (f) => { if (capa.scene && this.textures.exists(f.k)) { var im = this.add.image(0, 0, f.k).setOrigin(0.5, 1); capa.add(im); figs.push({ f: f, im: im }); } };
      s.mundo.figuras.forEach((f) => {
        if (this.textures.exists(f.k)) return sumar(f);
        this.load.image(f.k, f.archivo); this.load.once("complete", () => sumar(f)); this.load.start();
      });
      var ubicar = () => figs.forEach((q) => {
        if (!q.im.scene) return;
        var p = s.mundo.pantalla(q.f.x, q.f.y, q.f.z, q.f.alto);
        q.im.setVisible(p.ve).setPosition(p.x * W, p.y * H).setScale(p.alto * H / q.im.frame.height);
      });
      /* el velo: lo escrito se lee encima como se leía sobre la pintura */
      this.add.rectangle(0, 0, W, H, 0x0a1f13, velo != null ? velo : VELO[tipo]).setOrigin(0, 0).setDepth(prof);
      if (s.latido) this.events.off("update", s.latido);
      s.latido = (time, delta) => { s.mundo.tick(Math.min(0.05, (delta || 16) / 1000)); s.tex.source[0].update(); ubicar(); }; this.events.on("update", s.latido);
      s.usado = true;
      s.mundo.tick(0.016); s.tex.source[0].update(); ubicar();
      return true;
    },
    pausarDecorado() {
      var s = this._set3d;
      if (s && s.latido) { this.events.off("update", s.latido); s.latido = null; }
      if (s) s.usado = false;
    },
    soltarDecorado() {
      var s = this._set3d;
      if (!s) return;
      this.pausarDecorado();
      this.events.off("shutdown", s.soltar); this.events.off("destroy", s.soltar);
      if (this.textures.exists("set3d")) this.textures.remove("set3d");
      s.mundo.liberar(); this._set3d = null;
      window.PampaSets3D.vivos = Math.max(0, window.PampaSets3D.vivos - 1);
    }
  });

  var vaciarVieja = P.vaciarVista;
  P.vaciarVista = function () {
    this.pausarDecorado();
    return vaciarVieja.apply(this, arguments);
  };

  /* fondoDeEstilo vive en la piel (scenes/piel_ui.js) y index.html la copia
     a cada escena después de cargar todo: se envuelve ahí, y solo actúa en
     la escena que sabe montar decorados (el Master) */
  var PIEL = window.PampaPielUI, fondoViejo = PIEL && PIEL.fondoDeEstilo;
  if (!fondoViejo) return;
  PIEL.fondoDeEstilo = function (vista) {
    var r = fondoViejo.apply(this, arguments);
    var v = VISTAS[vista];
    if (this.montarDecorado) { if (v) this.montarDecorado(v.tipo || v, false, v.velo); else this.soltarDecorado(); }
    return r;
  };
})();
