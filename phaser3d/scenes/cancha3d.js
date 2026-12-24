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
        if (c.munecos) { c.munecos.grupo.visible = false; c.munecos.capa.setVisible(false); }
        c.mundo.dibujar(this.planoCine3D(c.cine));
      } else {
        /* LA CÁMARA DE A UN PIXEL (la técnica del juego en pixel art 3D): la
           cámara se mueve de a un pixel de la tribuna y la imagen se corre lo
           que sobra. Así el grano no tiembla cuando el panel acompaña la
           corrida */
        if (this.munecosEnPartido()) { this.panelConMunecos(c, dt); c.tex.source[0].update(); return; }
        if (c.munecos) { c.munecos.grupo.visible = false; c.munecos.capa.setVisible(false); }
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
       LOS 22 EN LA CANCHA 3D DEL PANEL (nov 2026, pedido de Rodri). Cada quien
       va con su dibujo de corrida, parado donde lo pone la simulación, del
       tamaño que le toca por la distancia; la cámara sigue a quien lleva la
       pelota, como una transmisión. Al correr dan un saltito y en tu gol los
       tuyos saltan. Se apaga con balance.flags.munecos_partido = false o con
       localStorage pampa_munecos = "0": vuelve la pose grande de siempre.
       Los planos del cine no cambian.
       ══════════════════════════════════════════════════════════════════ */
    munecosEnPartido() {
      if (!this.st || !this.panelLayer) return false;
      var f = (this.BAL && this.BAL.flags) || {}, ls = null;
      try { ls = window.localStorage.getItem("pampa_munecos"); } catch (e) { ls = null; }
      return ls === "1" || (f.munecos_partido !== false && ls !== "0");
    },
    /* el dibujo de corrida de cada quien: VOS con tu pinta, el resto con su
       identidad ilustrada, los rivales de naranja */
    dibujoDeCorrida(j, rival, izq) {
      /* fútbol femenino: compañeras y rivales, con la corrida de mujer de su pelo */
      if (!j.esVos && this.esFemenino && this.esFemenino()) { var ella = this.corridaDeElla(j, rival, izq); if (ella) return ella; }
      var k = null, espejo = izq;
      if (j.esVos && this.corridaDe) { var id = this.corridaDe(j, izq); k = this.poseDePlano(id, j, false); if (/_izq$/.test(id)) espejo = false; }
      else k = (this.identidadDe && this.identidadDe(j, rival)) || this.poseDePlano("corriendo", j, rival);
      return { k: k || "pose_corriendo", espejo: espejo };
    },
    armarMunecos(c) {
      var st = this.st, self = this, grupo = new T.Group(), lista = [];
      var capa = this.add.container(0, 0);
      capa._sin3d = true;   /* estos dibujos ya tienen su modelado (figuras3d.js no los toca) */
      this.panelLayer.addAt(capa, this.panelLayer.getIndex(this.panel3d) + 1);
      var hacer = function (j, rival) {
        var d = self.dibujoDeCorrida(j, rival, false);
        var im = self.add.image(0, 0, d.k).setOrigin(0.5, 0.97); capa.add(im);
        lista.push({ j: j, im: im, rival: rival, x: null, z: null, izq: rival, anda: 0, fase: lista.length * 0.7, salto: 0 });
      };
      st.mios.forEach(function (j) { hacer(j, false); });
      st.rivales.forEach(function (j) { hacer(j, true); });
      var pelota = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshLambertMaterial({ color: 0xf1ede2 }));
      pelota.castShadow = true; grupo.add(pelota);
      var aro = new T.Mesh(new T.RingGeometry(0.75, 0.95, 28), new T.MeshBasicMaterial({ color: 0xffd84d, side: T.DoubleSide, transparent: true, opacity: 0.9 }));
      aro.rotation.x = -Math.PI / 2; grupo.add(aro);
      /* la sombra de cada quien, en el pasto */
      var sm = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
      lista.forEach(function (o) { o.sombra = new T.Mesh(new T.CircleGeometry(0.55, 14), sm); o.sombra.rotation.x = -Math.PI / 2; o.sombra.scale.y = 0.5; grupo.add(o.sombra); });
      c.mundo.escena.add(grupo);
      var M = c.munecos = { grupo: grupo, capa: capa, lista: lista, pelota: pelota, aro: aro, t: 0, cx: 0, cz: 0, festejo: 0 };
      /* dic 2026, Rodri: los 22 modelados en Blender (scenes/modelos3d.js), con
         el pelo y la piel de su retrato. Mientras no llegan, o si no llegan,
         corren los dibujos */
      if (!window.PampaModelos) return;
      var CM = this.game.registry.get("caras"), mujer = !!(this.esFemenino && this.esFemenino());
      window.PampaModelos.cargar(function (juego) {
        if (!juego || c.munecos !== M || c.mundo.muerto) return;
        lista.forEach(function (o) {
          var b = self._pedidoDeBusto ? self._pedidoDeBusto(o.j, o.rival) : null;
          var id = b ? b.base.replace(/^cara_/, "").split("__")[0] : null;
          var cara = id && CM && CM.caras ? CM.caras.filter(function (q) { return q.id === id; })[0] : null;
          var tonos = (cara && cara.tonos) || {}, tinte = {};
          /* los tintes del retrato (los que elegiste en ARMÁ TU PINTA y el
             pelo que le tocó a cada compañero): el modelo lleva los mismos */
          ((b && b.mapa) || []).forEach(function (q) { tinte[q.zona] = "#" + ("00000" + q.a.toString(16)).slice(-6); });
          o.modelo = window.PampaModelos.crear(juego, { mujer: mujer, arquero: o.j.pos === "ARQ", rival: o.rival, numero: o.j.numero, cara: id, piel: tinte.piel || tonos.piel || "#e9b58c", pelo: tinte.pelo || tonos.pelo || "#1c1613", camiseta: o.rival ? null : tinte.camiseta });
          o.modelo.raiz.visible = false;
          grupo.add(o.modelo.raiz);
        });
        M.modelados = true;
      });
    },
    panelConMunecos(c, dt) {
      var st = this.st, self = this;
      if (!c.munecos || !c.munecos.capa.scene) this.armarMunecos(c);
      var M = c.munecos, esp = (st.ladoVisual === 2) ? -1 : 1, p = this.portadorActual(), quien = null;
      M.grupo.visible = true; M.capa.setVisible(true); M.t += dt; M.festejo = Math.max(0, M.festejo - dt);
      /* la cámara de transmisión: baja y cerca, sigue a quien lleva la pelota */
      /* LA CANCHA A PANTALLA ENTERA (nov 2026, Rodri: "cambiar el 3D a toda
         la pantalla, que los puntitos queden en un mapa chiquito y uno
         controle a los muñequitos"). La cámara sube y se aleja para que se
         vea la jugada; el mapa pasa a la esquina (miniMapa3D) y el toque en
         el pasto da la misma orden que daba el mapa (tocarCancha3D) */
      var entera = this.cancha3DEntera();
      var CY = entera ? 7 : 2.9, CD = entera ? 19 : 10.5, F = entera ? 720 : 640, HY = entera ? 112 : 92, Y0 = entera ? 0 : 30;
      var camX = M.cx, camZ = M.cz + CD;
      M.vista = { CY: CY, F: F, HY: HY, Y0: Y0, camX: camX, camZ: camZ, esp: esp };
      this.miniMapa3D(entera);
      /* el final (match.js, finDelPartido): la cámara se queda con vos, con la
         pose del resultado */
      var fin = this.estado === "FINAL" && this._poseForzada ? this._poseForzada : null;
      var esElCentro = function (o) { return fin ? !!o.j.esVos : o.j === p.j; };
      /* los modelados van solo a pantalla entera y mientras el aparato dé */
      var conModelos = entera && !!M.modelados && !c.mundo.baja;
      M.lista.forEach(function (o) {
        var x = (o.j.x / st.W - 0.5) * 100 * esp, z = (o.j.y / st.H - 0.5) * 62;
        if (o.x == null) { o.x = x; o.z = z; }
        var dx = x - o.x, dz = z - o.z, n = Math.hypot(dx, dz);
        if (n > 0.01) { o.anda = 0.35; o.rumbo = Math.atan2(dx, dz); if (Math.abs(dx) > 0.02) { var izq = dx < 0; if (izq !== o.izq || !o.listo) { o.izq = izq; o.listo = true; var d = self.dibujoDeCorrida(o.j, o.rival, izq); if (o.im.texture.key !== d.k) o.im.setTexture(d.k); o.im.setFlipX(d.espejo); } } }
        o.anda = Math.max(0, o.anda - dt); o.patea = Math.max(0, (o.patea || 0) - dt);
        var k = 1 - Math.pow(0.001, dt);
        o.x += dx * k; o.z += dz * k;
        if (esElCentro(o)) quien = o;
        if (fin && o.j.esVos && o.im.texture.key !== fin.key && self.textures.exists(fin.key)) o.im.setTexture(fin.key).setFlipX(false);
        /* el paso: un saltito al correr; en el gol, los tuyos saltan */
        var salto = o.anda > 0 ? Math.abs(Math.sin((M.t + o.fase) * 11)) * 0.12 : 0;
        if (M.festejo > 0 && !o.rival) salto = Math.abs(Math.sin((M.t + o.fase) * 9)) * 0.7;
        o.salto = salto; o.vx = o.x; o.vz = o.z;
      });
      /* el pase: quien la tenía le pega */
      if (quien && M.llevaba && M.llevaba !== quien && M.llevaba.rival === quien.rival) M.llevaba.patea = 0.55;
      if (quien) M.llevaba = quien;
      /* nov 2026, Rodri: "cuando corren se amontonan". En el cruce la
         simulación pone a los dos casi en el mismo punto y los dibujos se
         pisaban. Se separa solo lo que se VE (como las fichas del mapa): a
         cada par lo empuja hasta que entre uno y otro quede un cuerpo */
      for (var vuelta = 0; vuelta < 4; vuelta++) {
        for (var a = 0; a < M.lista.length; a++) for (var b = a + 1; b < M.lista.length; b++) {
          var A = M.lista[a], B = M.lista[b];
          var ex = B.vx - A.vx, ez = (B.vz - A.vz) * 2.2, d = Math.hypot(ex, ez);
          if (d >= 1.9) continue;
          if (d < 0.01) { ex = A.rival ? -1 : 1; ez = 0; d = 1; }
          var em = (1.9 - d) / 2;
          A.vx -= ex / d * em; B.vx += ex / d * em; A.vz -= ez / d * em * 0.3; B.vz += ez / d * em * 0.3;
        }
      }
      M.lista.forEach(function (o) {
        var prof = camZ - o.vz, ve = entera ? prof > 9 : (prof > 2.5 && (esElCentro(o) || o.vz < M.cz + 5));
        o.im.setVisible(ve && !conModelos); o.sombra.visible = ve; o.sombra.position.set(o.vx, 0.04, o.vz);
        if (o.modelo) o.modelo.raiz.visible = ve && conModelos;
        if (!ve) return;
        var alto = o.j.esVos ? 1.95 : 1.8;
        if (conModelos) {
          var R = o.modelo.raiz;
          /* parado mira a la pelota; corriendo, hacia donde va */
          if (o.anda <= 0 && quien && quien !== o) o.rumbo = Math.atan2(quien.vx - o.vx, quien.vz - o.vz);
          if (o.rumbo == null) o.rumbo = o.vx > 0 ? -Math.PI / 2 : Math.PI / 2;
          if (!o.parado) { o.parado = true; R.rotation.y = o.rumbo; }
          R.rotation.y += Math.atan2(Math.sin(o.rumbo - R.rotation.y), Math.cos(o.rumbo - R.rotation.y)) * (1 - Math.pow(0.0005, dt));
          R.position.set(o.vx, 0, o.vz); R.scale.setScalar(alto / 2.07);
          var festeja = (M.festejo > 0 && !o.rival) || (fin && o.j.esVos && /festejo/.test(fin.key));
          window.PampaModelos.animar(o.modelo, festeja ? "festejar" : (o.patea > 0 ? "patear" : (o.anda > 0 ? "correr" : "quieto")), dt);
          return;
        }
        o.im.setPosition(SW / 2 + F * (o.vx - camX) / prof, Y0 + HY + F * (CY - o.salto) / prof).setScale(F * alto / prof / o.im.frame.height);
      });
      M.capa.sort("y");
      if (quien) {
        M.aro.position.set(quien.vx, 0.06, quien.vz); M.aro.visible = !fin;
        if (conModelos) { var ry = quien.modelo.raiz.rotation.y; M.pelota.position.set(quien.vx + Math.sin(ry) * 0.7, 0.22, quien.vz + Math.cos(ry) * 0.7); }
        else M.pelota.position.set(quien.vx + (quien.izq ? -0.75 : 0.75), 0.22, quien.vz + 0.25);
        M.pelota.rotation.z += dt * (quien.anda > 0 ? 9 : 0);
        var k2 = 1 - Math.pow(0.03, dt);
        M.cx += (quien.x - M.cx) * k2; M.cz += (quien.z - M.cz) * k2;
      }
      [this.panelJug, this.panelPelota].concat(this.panelSil || []).forEach(function (o) { if (o) o.setVisible(false); });
      if (this.panel3d) {
        this.panel3d.x = 0;
        var marco = entera ? "cine" : "panel";
        if (this.panel3d.frame.name !== marco) this.panel3d.setFrame(marco).setY(Y0);
      }
      /* adónde mandaste a correr: un aro en el pasto */
      if (M.destino) {
        var tg = entera && this.target && this.estado === "LIBRE" ? this.target : null;
        M.destino.visible = !!tg;
        if (tg) { M.destino.position.set((tg.x / st.W - 0.5) * 100 * esp, 0.05, (tg.y / st.H - 0.5) * 62); M.destino.rotation.z += dt * 2; }
      }
      c.mundo.dibujar(entera ? { modo: "cine", fondo: "entera", x: M.cx, y: CY, z: M.cz + CD, f: F, hy: HY } : { modo: "panel", fondo: "panel", x: M.cx, y: CY, z: M.cz + CD, f: F, hy: HY });
    },

    /* ¿va la cancha a pantalla entera? Con los 22 en la cancha y la pantalla
       partida. Se apaga con localStorage pampa_cancha_entera = "0" */
    cancha3DEntera() {
      var ls = null;
      try { ls = window.localStorage.getItem("pampa_cancha_entera"); } catch (e) { ls = null; }
      return !!this._split && ls !== "0" && !(this._c3d && this._c3d.apagada);
    },

    /* el mapa, chiquito en la esquina: todo lo que dibuja el mapa (marco,
       fichas, números, etiquetas) pasa a un contenedor achicado. La lógica
       sigue leyendo this.radar como siempre: los menús no se mueven */
    miniMapa3D(entera) {
      var R = this.radar, self = this;
      if (!R || !this.hudLayer || !this.radarG) return;
      if (!this._mini3d) {
        var k = 0.4;
        this._mini3d = this.add.container(12 - R.x * k, 40 - R.y * k).setScale(k);
        this.hudLayer.addAt(this._mini3d, 0);
        /* el toque en el pasto: debajo de todo lo demás, así los botones ganan */
        var zona = this.add.zone(SW / 2, 30 + (SH - 30) / 2, SW, SH - 30).setInteractive();
        this.panelLayer.add(zona);
        zona.on("pointerdown", function (p) { self.tocarCancha3D(p); });
        zona.on("pointermove", function (p) { if (p.isDown) self.tocarCancha3D(p); });
        this._zona3d = zona;
        var c = this._c3d, aro = new T.Mesh(new T.RingGeometry(0.9, 1.2, 6), new T.MeshBasicMaterial({ color: 0xf6efdc, side: T.DoubleSide, transparent: true, opacity: 0.85 }));
        aro.rotation.x = -Math.PI / 2; aro.visible = false; c.munecos.grupo.add(aro); c.munecos.destino = aro;
      }
      var mini = this._mini3d, cosas = [this.radarMarco, this.radarG].concat(this.radarNumsMios || [], this.radarNumsRiv || [], [this.radarVos, this._radarTuArco]);
      Object.keys(this).forEach(function (q) { if (q.indexOf("_rot") === 0 && self[q] && self[q].type === "Text") cosas.push(self[q]); });
      cosas.forEach(function (o) {
        if (!o || !o.scene) return;
        if (entera && o.parentContainer !== mini) mini.add(o);
        else if (!entera && o.parentContainer === mini) self.hudLayer.add(o);
      });
      /* el panel venía recortado a su franja de arriba: a pantalla entera, sin recorte */
      var PL = this.panelLayer;
      if (entera && PL.mask) { this._mascaraPanel = PL.mask; PL.clearMask(); }
      else if (!entera && !PL.mask && this._mascaraPanel) PL.setMask(this._mascaraPanel);
      /* la franja oscura del pie del panel cruzaba la cancha de lado a lado:
         a pantalla entera queda solo detrás de la etiqueta de quién lleva la pelota */
      if (this._franjaPanel === undefined) this._franjaPanel = PL.list.filter(function (o) { return o.type === "Rectangle" && o.width >= 900 && o.height <= 40 && o.y > 250 && o.y < 340; })[0] || null;
      if (this._franjaPanel && this._franjaPanel.scene) this._franjaPanel.setScale(entera ? 0.3 : 1, 1).setX(entera ? 144 : 480);
      mini.setVisible(entera);
      this._zona3d.input.enabled = entera;
      if (this.radarZona && this.radarZona.input) this.radarZona.input.enabled = !entera;
      if (this.panelVelo && this.panelVelo.scene) { if (entera) this.panelVelo.setPosition(480, 285).setSize(960, 510); else this.panelVelo.setPosition(480, 161).setSize(960, 262); }
    },

    /* un toque en el pasto: de la pantalla al piso de la cancha, del piso a
       la simulación, y de ahí la misma orden que daba un toque en el mapa */
    tocarCancha3D(p) {
      var c = this._c3d, M = c && c.munecos, V = M && M.vista, st = this.st, R = this.radar;
      if (!V || !st || !R || !this.cancha3DEntera()) return;
      if (this.time.now - (this._uiTocado3d || 0) < 60) return;
      var dy = p.y - V.Y0 - V.HY;
      if (dy < 14) return;                          /* arriba del horizonte no hay pasto */
      var prof = V.F * V.CY / dy, x3 = V.camX + (p.x - SW / 2) * prof / V.F, z3 = V.camZ - prof;
      var sx = Math.max(0, Math.min(st.W, (x3 * V.esp / 100 + 0.5) * st.W)), sy = Math.max(0, Math.min(st.H, (z3 / 62 + 0.5) * st.H));
      this._uiTocado3d = this.time.now;
      this.onRadarTap({ x: R.x + this.fx(sx) / st.W * R.w, y: R.y + sy / st.H * R.h, isDown: p.isDown });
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
      if (this._c3d && this._c3d.munecos && lado === 1) this._c3d.munecos.festejo = 2.6;
    }
  });

  /* el plano del cine pide su fondo: si es de los que tienen 3D, va el 3D */
  var fondoCineViejo = proto.fondoCine;
  proto.fondoCine = function (tipo, o) {
    var c = this._c3d;
    if (c && c.munecos) { c.munecos.grupo.visible = false; c.munecos.capa.setVisible(false); }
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
