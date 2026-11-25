/* ============================================================================
   PAMPA STAR · phaser/scenes/cancha3d.js — LA CANCHA EN 3D EN EL PARTIDO

   El mixin de PampaMatch que usa el mundo de scenes/mundo3d.js: el panel de
   arriba, los planos del cine (escena, cancha alta, profunda y arco), la
   opción de la PAUSA y el gol. Sin WebGL, o con la opción apagada, cada
   plano pide su pintura de siempre.
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE, C3 = window.PampaCancha3D;
  if (!C3) return;
  var Mundo = C3.Mundo, hayWebGL = C3.hayWebGL, prendida = C3.prendida, guardar = C3.guardar;
  var RW = C3.RW, PANEL_H = C3.PANEL_H, PANEL_SH = PANEL_H * 2, SW = 960, SH = 540, AW = 7.32, LARGO = 105;
  /* ======================================================================
     EL MIXIN: el partido pide su cancha 3D al armar el panel, la usa en el
     panel y en los planos del cine, y la suelta al irse.
     ====================================================================== */
  if (!window.PampaMatch || !T) return;
  var proto = window.PampaMatch.prototype;
  var TIPOS_3D = { escena: true, profunda: true, arco: true, cancha_alta: true };

  Object.assign(window.PampaMatch.prototype, {

    usaCancha3D() {
      var flags = (this.BAL && this.BAL.flags) || {};
      return flags.cancha3d !== false && prendida() && hayWebGL() && !!window.PampaCancha3D;
    },

    /* arma el mundo y la textura que lo lleva a Phaser */
    armarCancha3D() {
      if (this._c3d || !this.usaCancha3D()) return false;
      var amb = this.ambienteDelPartido ? this.ambienteDelPartido() : null;
      if (!amb || !amb.pal) return false;
      var mundo;
      try { mundo = new Mundo(amb.pal, amb.id); }
      catch (e) { console.error("[cancha3d] no se pudo armar: " + (e && e.message)); return false; }
      var key = "cancha3d";
      if (this.textures.exists(key)) this.textures.remove(key);
      var tx = this.textures.addImage(key, mundo.cv);
      tx.add("panel", 0, 0, 0, SW, PANEL_SH);
      tx.add("cine", 0, 0, 0, SW, SH);
      var c = this._c3d = { mundo: mundo, key: key, tex: tx, camX: 0, camZ: 0, cine: null };
      window.PampaCancha3D.vivos++;
      c.latido = (time, delta) => this.tickCancha3D(time, delta);
      c.soltar = () => this.soltarCancha3D();
      this.events.on("postupdate", c.latido);
      this.events.once("shutdown", c.soltar);
      this.events.once("destroy", c.soltar);
      return true;
    },

    soltarCancha3D() {
      var c = this._c3d;
      if (!c) return;
      this.events.off("postupdate", c.latido);
      this.events.off("shutdown", c.soltar);
      this.events.off("destroy", c.soltar);
      /* en el shutdown de Phaser las imágenes pueden estar ya destruidas
         (sin escena): solo se tocan las que siguen vivas */
      if (this.panel3d && this.panel3d.scene) this.panel3d.destroy();
      this.panel3d = null;
      if (this.cineFondo && this.cineFondo.scene && this.cineFondo.texture && this.cineFondo.texture.key === c.key) this.cineFondo.setTexture("__WHITE").setVisible(false);
      if (this.textures.exists(c.key)) this.textures.remove(c.key);
      c.mundo.liberar();
      this._c3d = null;
      window.PampaCancha3D.vivos = Math.max(0, window.PampaCancha3D.vivos - 1);
    },

    /* el panel de arriba: la imagen 3D tapa la tribuna y el pasto pintados */
    panelCancha3D() {
      if (!this.panelLayer || !this.armarCancha3D()) return false;
      var im = this.add.image(0, 30, this._c3d.key, "panel").setOrigin(0, 0);
      var i = this.panelPasto ? this.panelLayer.getIndex(this.panelPasto) + 1 : 1;
      if (this.panelVelo) i = Math.min(i + 1, this.panelLayer.getIndex(this.panelVelo));
      this.panelLayer.addAt(im, i);
      this.panel3d = im;
      return true;
    },

    /* dónde está la jugada en la cancha 3D (x a lo largo, z a lo ancho) */
    jugadaEnCancha3D() {
      var st = this.st;
      if (!st || !this.portadorActual) return { x: 0, z: 0 };
      var p = null;
      try { p = this.portadorActual(); } catch (e) { p = null; }
      var j = (p && p.j) || st.pelota || { x: st.W / 2, y: st.H / 2 };
      var espejo = (st.ladoVisual === 2) ? -1 : 1;
      return { x: (j.x / st.W - 0.5) * 92 * espejo, z: (j.y / st.H - 0.5) * 30 };
    },

    tickCancha3D(time, delta) {
      var c = this._c3d;
      if (!c || c.apagada) return;
      var dt = Math.min(0.06, (delta || 16) / 1000);
      var cineVivo = this.cineLayer && this.cineLayer.visible && this.cineFondo && this.cineFondo.visible && this.cineFondo.texture && this.cineFondo.texture.key === c.key && c.cine;
      var panelVivo = this.panel3d && this.panel3d.visible && this.panelLayer && this.panelLayer.visible && !(this.cineLayer && this.cineLayer.visible && this.cineBG);
      if (!cineVivo && !panelVivo) return;
      c.mundo.vivir(dt, this._hin);
      var donde = this.jugadaEnCancha3D();
      var k = 1 - Math.pow(0.04, dt);
      c.camX += (donde.x - c.camX) * k;
      c.camZ += (donde.z - c.camZ) * k * 0.5;
      /* si el aparato no llega a 36 cuadros, el grano se agranda una vez */
      c.medidos = (c.medidos || 0) + 1;
      if (delta > 28) c.lentos = (c.lentos || 0) + 1;
      if (c.medidos >= 150) {
        if (c.lentos > 100 && c.mundo.bajarCalidad()) window.PampaCancha3D.bajadas = (window.PampaCancha3D.bajadas || 0) + 1;
        c.medidos = 0; c.lentos = 0;
      }
      if (cineVivo) {
        c.cine.t += dt;
        if (c.munecos) c.munecos.grupo.visible = false;
        c.mundo.dibujar(this.planoCine3D(c.cine));
      } else {
        /* LA CÁMARA DE A UN PIXEL (la técnica del juego en pixel art 3D): la
           cámara se mueve de a un pixel de la tribuna y la imagen se corre lo
           que sobra. Así el grano no tiembla cuando el panel acompaña la
           corrida */
        if (this.munecosEnPartido()) { this.panelConMunecos(c, dt); c.tex.source[0].update(); return; }
        if (c.munecos) c.munecos.grupo.visible = false;
        var q = 80 / (640 * (c.mundo.baja ? 320 : RW) / SW);
        var xs = Math.round(c.camX / q) * q;
        c.mundo.dibujar({ modo: "panel", fondo: "panel", x: xs, y: 4.2, z: 40 + c.camZ * 0.25, f: 640, hy: 92 });
        this.panel3d.x = -((c.camX - xs) / q) * (SW / (c.mundo.baja ? 320 : RW));
      }
      c.tex.source[0].update();
    },

    /* los planos del cine: el horizonte, el arco y el centro óptico salen de
       la misma geometría que usaba la pintura, así las poses y el arco que
       dibuja la escena siguen apoyados donde estaban */
    planoCine3D(cn) {
      var o = cn.o || {}, t = cn.t;
      /* LA ENTRADA DEL PLANO: la cámara llega cerrando el lente en medio
         segundo. En el arco y en el viaje no: ahí el arco que dibuja la
         escena tiene que caer justo sobre el del 3D desde el primer cuadro */
      var k = 1 - Math.min(1, t / 0.5), entra = 1 - 0.1 * k * k * k;
      var mov = this.game.registry.get("movimiento");
      if (mov === "suave") entra = 1;
      if (cn.tipo === "arco" && o.arco) {
        var A = o.arco, yHor = Math.round(A.linea - A.h * 0.66), d = 14;
        var f = A.w * d / AW, h = AW * (A.linea - yHor) / A.w;
        return { modo: "cine", fondo: "arco_" + yHor, x: LARGO / 2 - d, y: h, z: 0, giro: -Math.PI / 2, f: f, cx: A.cx, hy: yHor, sinArco: 1 };
      }
      if (cn.tipo === "profunda") {
        var vp = o.vp || { x: SW / 2, y: SH * 0.24 }, LG = o.lugar || null;
        var vx = LG && LG.espejo ? SW - vp.x : vp.x;
        var Dg = 30 - t * 0.6, aW = LG ? (LG.arcoW || 1) : 1, gw = 78 * aW;
        var f2 = gw * Dg / AW, hy = vp.y - 18, h2 = 18 * Dg / f2;
        var ang = LG ? (LG.giro || 0) * 1.6 : 0;
        return { modo: "cine", fondo: "prof_" + Math.round(hy), x: LARGO / 2 - Math.cos(ang) * Dg, y: h2, z: -Math.sin(ang) * Dg, giro: -Math.PI / 2 - ang, f: f2, cx: vx, hy: hy };
      }
      /* cancha alta: la cámara subida mirando la tribuna de enfrente, con el
         horizonte donde la escena lo pide (y0); los arcos los dibuja la escena */
      if (cn.tipo === "cancha_alta") {
        var y0 = o.y0 || Math.round(SH * 0.34), hc = 5 + Math.max(0, (y0 - 184) / 40);
        return { modo: "cine", fondo: "alta_" + y0, x: (cn.x0 || 0) + t * 0.6, y: hc, z: -2, giro: 0, f: 700 * entra, hy: y0, sinArco: 2 };
      }
      /* escena: a la altura de los ojos, de costado, con la cámara que se
         desliza despacio mientras la pose queda quieta */
      return { modo: "cine", fondo: "escena", x: (cn.x0 || 0) + t * 0.9, y: 1.55, z: 20, giro: Math.sin(t * 0.35) * 0.03, f: 600 * entra, hy: Math.round(SH * 0.62) };
    },

    /* ══════════════════════════════════════════════════════════════════
       PRUEBA · LOS 22 EN 3D EN EL PANEL (nov 2026, pedido de Rodri: "cómo
       quedaría la cancha de arriba cuando se está jugando"). Apagada de
       fábrica: se prende con balance.flags.munecos_partido o con
       localStorage pampa_munecos = "1". Los 22 son los muñecos de
       muneco3d.js con la pinta de cada quien, parados donde los pone la
       simulación; la cámara sigue a quien lleva la pelota, como una
       transmisión. La pose ilustrada del panel y las siluetas se apagan.
       Los planos del cine no cambian.
       ══════════════════════════════════════════════════════════════════ */
    munecosEnPartido() {
      if (!window.PampaMuneco || !this.st) return false;
      var f = (this.BAL && this.BAL.flags) || {}, ls = null;
      try { ls = window.localStorage.getItem("pampa_munecos"); } catch (e) { ls = null; }
      return ls === "1" || (f.munecos_partido === true && ls !== "0");
    },
    armarMunecos(c) {
      var MU = window.PampaMuneco, A = window.PampaAvatar, st = this.st, grupo = new T.Group(), lista = [];
      var hacer = function (j, rival) {
        var piezas = j.look && A ? A.resolver(j.look) : null;
        var m = MU.delLook(piezas, rival
          ? { camiseta: "#e8642c", camiseta2: "#1d1a18", estilo: "franjas", pantalon: "#1d1a18", medias: "#e8642c", numero: j.numero }
          : { camiseta: "#6ec3ec", medias: "#6ec3ec", numero: j.numero });
        m.scale.setScalar(1.5); grupo.add(m);
        lista.push({ j: j, m: m, rival: rival, x: null, z: null, mira: 0, anda: 0, fase: lista.length * 0.7 });
      };
      st.mios.forEach(function (j) { hacer(j, false); });
      st.rivales.forEach(function (j) { hacer(j, true); });
      var pelota = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshLambertMaterial({ color: 0xf1ede2 }));
      pelota.castShadow = true; grupo.add(pelota);
      var aro = new T.Mesh(new T.RingGeometry(0.75, 0.95, 28), new T.MeshBasicMaterial({ color: 0xffd84d, side: T.DoubleSide, transparent: true, opacity: 0.9 }));
      aro.rotation.x = -Math.PI / 2; grupo.add(aro);
      c.mundo.escena.add(grupo);
      c.munecos = { grupo: grupo, lista: lista, pelota: pelota, aro: aro, t: 0, cx: 0, cz: 0 };
    },
    panelConMunecos(c, dt) {
      var MU = window.PampaMuneco, st = this.st;
      if (!c.munecos) this.armarMunecos(c);
      var M = c.munecos, esp = (st.ladoVisual === 2) ? -1 : 1, p = this.portadorActual(), quien = null;
      M.grupo.visible = true; M.t += dt;
      M.lista.forEach(function (o) {
        var x = (o.j.x / st.W - 0.5) * 100 * esp, z = (o.j.y / st.H - 0.5) * 62;
        if (o.x == null) { o.x = x; o.z = z; o.mira = (o.rival ? -1 : 1) * esp * Math.PI / 2; }
        var dx = x - o.x, dz = z - o.z, n = Math.hypot(dx, dz);
        if (n > 0.01) { o.mira = Math.atan2(dx, dz); o.anda = 0.35; }
        o.anda = Math.max(0, o.anda - dt);
        var k = 1 - Math.pow(0.001, dt);
        o.x += dx * k; o.z += dz * k;
        o.m.position.set(o.x, 0, o.z);
        var g = o.mira - o.m.rotation.y; while (g > Math.PI) g -= Math.PI * 2; while (g < -Math.PI) g += Math.PI * 2;
        o.m.rotation.y += g * Math.min(1, dt * 10);
        MU.posar(o.m, o.anda > 0 ? "corre" : "quieto", M.t + o.fase);
        if (o.j === p.j) quien = o;
        /* quien queda entre la cámara y la jugada no la tapa */
        o.m.visible = o.j === p.j || o.z < M.cz + 5;
      });
      if (quien) {
        M.aro.position.set(quien.x, 0.06, quien.z);
        M.pelota.position.set(quien.x + Math.sin(quien.m.rotation.y) * 0.7, 0.2, quien.z + Math.cos(quien.m.rotation.y) * 0.7);
        M.pelota.rotation.x += dt * (quien.anda > 0 ? 9 : 0);
        var k2 = 1 - Math.pow(0.03, dt);
        M.cx += (quien.x - M.cx) * k2; M.cz += (quien.z - M.cz) * k2;
      }
      [this.panelJug, this.panelPelota].concat(this.panelSil || []).forEach(function (o) { if (o) o.setVisible(false); });
      if (this.panel3d) this.panel3d.x = 0;
      c.mundo.dibujar({ modo: "panel", fondo: "panel", x: M.cx, y: 3.4, z: M.cz + 13, f: 640, hy: 92 });
    },

    /* la opción de la PAUSA: se guarda y vale en el acto. Apagada, el panel
       vuelve a la pintura y cada plano pide su fondo de siempre */
    alternarCancha3D() {
      var v = !prendida();
      guardar(v);
      if (v && !this._c3d) this.panelCancha3D();
      if (this.panel3d) this.panel3d.setVisible(v && !(this._prof && this._prof.activo));
      if (this._c3d) { this._c3d.apagada = !v; this._c3d.cine = null; }
      return v;
    },

    /* el gol: la red se infla en el arco que corresponde */
    golCancha3D(lado) {
      if (this._c3d) this._c3d.mundo.redGol(lado || 1, (this._c3d.mundo.r() - 0.5) * 4);
    }
  });

  /* el plano del cine pide su fondo: si es de los que tienen 3D, va el 3D */
  var fondoCineViejo = proto.fondoCine;
  proto.fondoCine = function (tipo, o) {
    var c = this._c3d;
    if (c && c.munecos) c.munecos.grupo.visible = false;
    if (c && !c.apagada && TIPOS_3D[tipo] && this.cineFondo) {
      c.cine = { tipo: tipo, o: o || {}, t: 0, x0: c.camX };
      var plano = this.planoCine3D(c.cine);
      try { c.mundo.dibujar(plano); c.tex.source[0].update(); }
      catch (e) { c.cine = null; return fondoCineViejo.call(this, tipo, o); }
      this.cineFondo.setTexture(c.key, "cine").setPosition(SW / 2, SH / 2).setScale(1).setAlpha(1).clearTint().setVisible(true);
      this.cineFondo.setFlipX(!!(o && o.lugar && o.lugar.espejo));
      if (o && o.tinte != null) this.cineFondo.setTint(o.tinte);
      return true;
    }
    if (c) c.cine = null;
    return fondoCineViejo ? fondoCineViejo.call(this, tipo, o) : false;
  };

  /* con el 3D, la tribuna ya está en la cancha: la ilustración de la tribuna
     de chapa no se pega encima (los planos la ponen si el ambiente es
     "pueblo") */
  var puebloViejo = proto.ambienteEsPueblo;
  proto.ambienteEsPueblo = function () {
    if (this._c3d && this._c3d.cine) return false;
    return puebloViejo ? puebloViejo.call(this) : true;
  };

  /* el panel: después de armarse, si va el 3D, se suma encima de la pintura */
  var panelViejo = proto.buildPanelEscena;
  proto.buildPanelEscena = function () {
    panelViejo.apply(this, arguments);
    try { this.panelCancha3D(); } catch (e) { console.error("[cancha3d] panel: " + (e && e.message)); }
  };

  /* el modo profundo del panel apaga el lateral: el 3D se apaga con él */
  var lateralViejo = proto.modoLateralVisible;
  proto.modoLateralVisible = function (v) {
    lateralViejo.call(this, v);
    if (this.panel3d) this.panel3d.setVisible(v && !(this._c3d && this._c3d.apagada));
  };

  /* el gol propio también infla la red y hace saltar la tribuna 3D */
  var estallaViejo = proto.hinchadaEstalla;
  if (estallaViejo) {
    proto.hinchadaEstalla = function (signo) {
      estallaViejo.call(this, signo);
      if (signo > 0) this.golCancha3D(1);
    };
  }
})();
