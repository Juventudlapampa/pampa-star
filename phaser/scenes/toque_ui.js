/* ============================================================================
   PAMPA STAR · phaser/scenes/toque_ui.js — EL TOQUE (playtest del 20/oct, 5)
   El dibujo y los controles de logic/toque.js. Mixin de PampaMatch, como el
   jugadón. Estado "TOQUE": el partido de abajo no corre.
   Mouse: el jugador va hacia el puntero y el clic le pega. Dedo: arrastrás
   para moverte y tocás ¡PEGALE!. Teclado: flechas o WASD y ESPACIO.
   ========================================================================== */
(function () {
  "use strict";
  /* SESGO: lo cercano se corre a la izquierda, así el arco se ve de tres cuartos */
  var W = 960, H = 540, X0 = 70, PXM = 68.3, Y_LEJOS = 300, Y_CERCA = 470, HPX = 58, SESGO = 18;

  Object.assign(window.PampaMatch.prototype, {

    toqueEnArea() {
      if (!this.FLAGS.toque) return false;
      var st = this.st, j = st.mios[st.ctrl], A = this.BAL.toque.area;
      return st.W - j.x < A.largo_px && Math.abs(j.y - st.H / 2) < A.ancho_medio_px;
    },
    toqueAPantalla(x, z, h) {
      var D = this.BAL.toque.cancha.D, s = 0.8 + 0.2 * z / D;
      return { x: X0 + x * PXM - (z - D / 2) * SESGO, y: Y_LEJOS + (Y_CERCA - Y_LEJOS) * z / D - h * HPX * s, s: s };
    },
    toqueAMundo(sx, sy) {
      var D = this.BAL.toque.cancha.D, z = (sy - Y_LEJOS) / (Y_CERCA - Y_LEJOS) * D;
      return { x: (sx - X0 + (z - D / 2) * SESGO) / PXM, z: z };
    },

    /* 4/nov, auditoría (BRECHAS 7): el primer EL TOQUE de la carrera, si
       remata quien juega, lo guía el Profe. Devuelve balance.toque.profe una
       sola vez por carrera (queda profeToque en el save) o null. En el
       partido rápido no hay carrera y no aparece. La carrera se lee y se
       escribe como en match.anotarResultadoEnLaCarrera: la copia de la
       sesión primero, y la marca va a los dos lados */
    profeDelToque(j) {
      if (!this.FLAGS.profe_toque || !j.esVos || !this._masterPartido) return null;
      var mem = this.game.registry.get("masterSaveMemoria");
      var crudo = window.PampaSaveMaster.crudoDeLaSesion(mem, function () { return localStorage.getItem("pampa_master_v1"); });
      var sv = crudo ? JSON.parse(crudo) : null;
      if (!sv || sv.profeToque) return null;
      sv.profeToque = true;
      var texto = JSON.stringify(sv);
      try { localStorage.setItem("pampa_master_v1", texto); } catch (e) { /* bloqueado o lleno: queda la copia de la sesión */ }
      if (typeof mem === "string" && mem) this.game.registry.set("masterSaveMemoria", texto);
      return this.BAL.toque.profe;
    },

    /* alFinal({ zona, texto, res }): la zona va a duel.resolveShot por el
       camino de siempre (ejDeLaSituacion o tiroPorComandos) */
    entrarToque(alFinal, origen) {
      var st = this.st, j = st.mios[st.ctrl], C = this.BAL.toque, T = window.PampaToque, self = this;
      this._toqueN = (this._toqueN || 0) + 1;
      var guia = this.profeDelToque(j);
      var e = T.crearJugada({
        semilla: (st.golesMio * 31 + st.golesRival * 17 + this._toqueN) * 7919 + Math.floor(st.minuto * 100),
        cfg: C, origen: origen, amable: guia,
        jugador: { stats: j.stats, aguanteFrac: j.aguante / this.BAL.aguante.max, pie: T.pieDe(j) }
      });
      this.jugadonAbrir("· EL TOQUE · " + e.origen.n);
      this.estado = "TOQUE";
      /* segunda revisión del 22/oct: entra por jugadonAbrir y no por
         entrarCine, y los globos quedaban encima del arco. Se callan como en
         el cine; el remate sigue en el cine, y salirCine suelta lo pendiente */
      if (window.PampaTribunaUI) window.PampaTribunaUI.callar(this);
      /* 24/dic: la bajada del pase ("le cae a 2,8 m") quedaba encima de la ayuda de controles */
      if (this.cineSub) { this.tweens.killTweensOf(this.cineSub); this.cineSub.setAlpha(0); }
      this.cineBG.clear();
      var arqT = this.toqueFondo();
      /* teñir las poses ahora y no en el golpe (cada una cuesta su tirón) */
      [self.corridaDe ? self.corridaDe(j, false) : "corriendo", "recibiendo", "remate", "volea", "cabezazo", "chilena"].forEach(function (p) { self.poseDePlano(p, j, false); });
      var alta = e.anillo.tecnica === "cabezazo", baja = e.T.h <= C.tecnicas.remate.h[1];
      var tq = this._tq = { e: e, j: j, alFinal: alFinal, pre: guia ? guia.pre_s : 0.8, obj: null, teclado: false, ev: [], teclas: [], alta: alta, arq: arqT };
      tq.sombra = this.add.ellipse(0, 0, 32, 12, 0x000000, 0.4);
      tq.anillo = this.add.graphics();
      tq.marca = this.add.text(0, 0, alta ? "CABEZA" : (e.jug.pie === "izq" ? "PIE IZQ" : "PIE DER"),
        { fontFamily: window.PF.texto, fontSize: "14px", color: "#0a1f13", backgroundColor: "#f6efdc", padding: { x: 4, y: 1 } }).setOrigin(0.5, 0);
      tq.mira = this.add.graphics();
      tq.prota = this.add.image(0, 0, this.poseDePlano("recibiendo", j, false)).setOrigin(0.5, 1);
      var TB = this.texPelota(34);
      tq.bola = this.add.image(0, 0, TB.key).setScale(TB.esc);
      tq.bolaEsc = TB.esc;
      [tq.sombra, tq.anillo, tq.marca, tq.mira, tq.prota, tq.bola].forEach(function (o) { self.cineContent.add(o); });

      var tactil = this.sys.game.device.input.touch;
      var pie = e.jug.pie === "izq" ? "IZQUIERDO" : "DERECHO";
      /* 25/oct, Rodri: "a veces pregunta cómo pegar y a veces no". La regla, en una línea */
      var info = this.add.text(18, 14, (j.esVos ? "VOS" : String(j.nombre || "").toUpperCase()) + " · PIE HÁBIL: " + pie + "\nte la tiraron: EL TOQUE",
        { fontFamily: window.PF.display, fontSize: "15px", color: "#f6efdc", stroke: "#0a1f13", strokeThickness: 4 });
      var propia = origen === "propia";
      tq.propia = propia;
      tq.lectura = this.add.text(W / 2, 64, propia ? "¡ACOMODALA!" : "¡AHÍ VIENE!", { fontFamily: window.PF.display, fontSize: "24px", color: "#ffd84d", stroke: "#0a1f13", strokeThickness: 6 }).setOrigin(0.5);
      /* revisión del 22/oct: con un compañero los textos le hablaban a quien
         juega ("tu PIE", "¡LA PIFIASTE!"); ahora dicen su nombre */
      var otro = j.esVos ? null : String(j.nombre || "").toUpperCase();
      var ayuda = this.add.text(18, H - 50, tactil
        ? (otro ? "arrastrá para mover a " + otro : "arrastrá para acomodarte") + " · tocá ¡PEGALE! cuando llega"
        : (otro ? "mouse o flechas: movés a " + otro + " · clic o ESPACIO: le pega" : "mouse o flechas: te acomodás · clic o ESPACIO: le pegás"),
        { fontFamily: window.PF.texto, fontSize: "16px", color: "#f6efdc", stroke: "#0a1f13", strokeThickness: 4, backgroundColor: "#0a1f13b8", padding: { x: 8, y: 4 } }).setOrigin(0, 0.5);
      /* 20/oct, Rodri: nada decía qué hay que hacer con el anillo. La primera
         vez va grande y en dos renglones; después, corto. Ola 3: la primera
         vez de todas, guardada con el resto del tutorial (logic/tutorial.js) */
      var primera = !guia && !!(this.cartelTutorial && this.cartelTutorial("toque", {}));
      /* con el Profe, sus renglones van en el lugar de la consigna, al lado de
         su cara. Revisión jugando del 4/nov: en el teléfono la letra crece
         (index.html, tamReal) y el renglón de mirar se cortaba en el borde */
      tq.consigna = guia ? this.add.text(W / 2 - 250, 96, guia.quien + "\n" + guia.mirar + "\n" + (tactil ? guia.pegar_tactil : guia.pegar_teclado),
        { fontFamily: window.PF.texto, fontSize: "16px", color: "#f6efdc", stroke: "#0a1f13", strokeThickness: 5, backgroundColor: "#0a1f13b8", padding: { x: 8, y: 4 }, lineSpacing: 2, wordWrap: { width: W / 2 + 250 - 18 } })
      : this.add.text(W / 2, 104, primera
        ? (otro ? "Acomodá a " + otro : "Acomodate") + " para que la SOMBRA de la pelota\ncaiga en el ANILLO " +
          (alta ? (otro ? "· viene alta: le da de CABEZA" : "· viene alta: le das de CABEZA") : (otro ? "de su PIE " : "de tu PIE ") + pie)
        : "la sombra de la pelota, en el anillo",
        { fontFamily: window.PF.texto, fontSize: primera ? "22px" : "16px", color: "#f6efdc", stroke: "#0a1f13", strokeThickness: 5, backgroundColor: "#0a1f13b8", padding: { x: 8, y: 4 }, align: "center" }).setOrigin(0.5, 0);
      [info, tq.lectura, ayuda, tq.consigna].forEach(function (o) { self.cineContent.add(o); });
      /* la cara del Profe: el cuadro de su retrato (portraits_manifest), como master.caraDeRelator */
      if (guia && this.textures.exists("relator_profe")) {
        var R = this.game.registry.get("portraits").relator.retratos.profe, tex = this.textures.get("relator_profe");
        if (!tex.has("profe")) tex.add("profe", 0, R.cara[0], R.cara[1], R.cara[2], R.cara[2]);
        tq.profe = this.add.image(W / 2 - 290, 96, "relator_profe", "profe").setOrigin(0.5, 0).setDisplaySize(64, 64);
        this.cineContent.add(tq.profe);
      }
      tq.abajo = [ayuda];
      /* con mouse el clic pega en cualquier lado: el botón solo atraía al
         jugador hacia la esquina, lejos de la pelota (revisión del 20/oct) */
      if (tactil) {
        tq.boton = this.jugadonBoton(W - 120, H - 34, 200, "¡PEGALE!", 0xffd84d, function () { self.toquePegar(); });
        var queHace = this.add.text(W - 120, H - 67, otro ? "le pega cuando llega" : "le pegás cuando llega", { fontFamily: window.PF.texto, fontSize: "14px", color: "#f6efdc", stroke: "#0a1f13", strokeThickness: 4 }).setOrigin(0.5, 1);
        /* revisión jugando del 4/nov: con el Profe la pelota espera quieta y,
           desde el CENTRO DE ESTE LADO, tapaba este renglón. Si la pelota de
           la espera (34 px por su profundidad) lo pisa, el renglón sube arriba de ella */
        var b0 = T.bolaEn(e, 0), p0 = this.toqueAPantalla(b0.x, b0.z, b0.h), r0 = 17 * p0.s, cq = queHace.getBounds();
        if (p0.x + r0 > cq.left && p0.x - r0 < cq.right && p0.y + r0 > cq.top && p0.y - r0 < cq.bottom) queHace.setY(p0.y - r0 - 4);
        this.cineContent.add(queHace);
        tq.abajo.push(queHace);
        tq.zonaBoton = Phaser.Geom.Rectangle.Union(tq.boton.getBounds(), queHace.getBounds());
      }
      /* revisión del 22/oct: en la PC, con quien remata cerca de cámara, la
         marca del pie caía sobre el renglón de ayuda. La ayuda también es
         zona que la marca no pisa, en las dos pantallas */
      tq.zonaBoton = tq.zonaBoton ? Phaser.Geom.Rectangle.Union(tq.zonaBoton, ayuda.getBounds()) : ayuda.getBounds();

      /* sobre un botón el puntero no es un lugar de la cancha */
      var mover = function (p, sobre) { if (self._tq === tq && (!p.wasTouch || p.isDown) && !(sobre && sobre.length)) tq.obj = self.toqueAMundo(p.x, p.y); };
      var bajar = function (p) {
        if (self._tq !== tq) return;
        if (p.wasTouch) tq.obj = self.toqueAMundo(p.x, p.y);
        else self.toquePegar();
      };
      var tecla = function (ev) { if (self._tq === tq) { if (ev && ev.preventDefault) ev.preventDefault(); self.toquePegar(); } };
      this.input.on("pointermove", mover); this.input.on("pointerdown", bajar);
      tq.ev = [["pointermove", mover], ["pointerdown", bajar]];
      if (this.input.keyboard) {
        this.input.keyboard.on("keydown-SPACE", tecla); this.input.keyboard.on("keydown-ENTER", tecla);
        tq.teclas = [["keydown-SPACE", tecla], ["keydown-ENTER", tecla]];
      }
      this.pedirMusica("jugadon");
      this.toqueDibujar(0);
    },

    toqueFondo() {
      var tinte = this.tinteIlustrado ? this.tinteIlustrado() : null;
      var pintado = !!(this.fondoCine && this.fondoCine("cancha_alta", { y0: 262 }));
      var g = this.cineBG;
      if (!pintado) { g.fillStyle(0x123a5a, 1); g.fillRect(0, 0, W, 262); g.fillStyle(0x2e7d32, 1); g.fillRect(0, 262, W, H - 262); }
      if (this.textures.exists("fondo_tribuna") && (!pintado || !this.ambienteEsPueblo || this.ambienteEsPueblo())) {
        var trib = this.add.image(W / 2, 262, "fondo_tribuna").setOrigin(0.5, 1);
        trib.setScale(W / trib.width);
        if (tinte != null) trib.setTint(tinte);
        this.cineContent.add(trib);
      }
      /* franjas del corte de pasto, la línea del área y el arco, en perspectiva */
      var L = this.BAL.toque.cancha.L, D = this.BAL.toque.cancha.D, self = this, l = this.add.graphics();
      var P = function (x, z, h) { return self.toqueAPantalla(x, z, h || 0); };
      for (var x = -1; x < L + 1; x += 3) {
        var a = P(x, -1), b = P(x + 1.5, -1), c = P(x + 1.5, D + 0.4), d = P(x, D + 0.4);
        l.fillStyle(0xffffff, 0.06); l.fillPoints([a, b, c, d], true);
      }
      l.lineStyle(3, 0xeafff0, 0.55);
      var a1 = P(9.2, -1), a2 = P(9.2, D + 0.4); l.lineBetween(a1.x, a1.y, a2.x, a2.y);
      var g1 = P(11.7, 1), g2 = P(11.7, 4), t1 = P(11.7, 1, 2.44), t2 = P(11.7, 4, 2.44);
      l.lineStyle(1, 0xdfeef6, 0.4);
      for (var k = 0; k <= 6; k++) { var n1 = P(11.7, 1 + k * 0.5, 2.44), n2 = P(12.4, 1 + k * 0.5, 0); l.lineBetween(n1.x, n1.y, n2.x, n2.y); }
      l.lineStyle(5, 0xffffff, 1);
      l.lineBetween(g1.x, g1.y, t1.x, t1.y); l.lineBetween(g2.x, g2.y, t2.x, t2.y); l.lineBetween(t1.x, t1.y, t2.x, t2.y);
      this.cineContent.add(l);
      var karq = this.poseRivalNaranja ? this.poseRivalNaranja("arquero_ataja") : null;
      if (!karq) karq = this.figuraArquero("ataja", "toque (arquero rival)", true);
      var pa = P(12.1, 2.5);
      var arq = this.add.image(pa.x, pa.y, karq).setOrigin(0.5, 1);
      arq.setScale(this.escalaDePose("arquero_ataja", 1.9 * HPX * pa.s, arq));
      this.cineContent.add(arq);
      return arq;
    },

    updateToque(delta) {
      var tq = this._tq;
      if (!tq || tq.resuelto) return;
      var dt = Math.min(0.05, delta / 1000), e = tq.e;
      var k = this.cursors, w = this.wasd;
      if (k && w) {
        var dx = ((k.right.isDown || w.D.isDown) ? 1 : 0) - ((k.left.isDown || w.A.isDown) ? 1 : 0);
        var dz = ((k.down.isDown || w.S.isDown) ? 1 : 0) - ((k.up.isDown || w.W.isDown) ? 1 : 0);
        if (dx || dz) { tq.obj = { x: e.jug.x + dx * 0.8, z: e.jug.z + dz * 0.8 }; tq.teclado = true; }
        else if (tq.teclado) { tq.obj = null; tq.teclado = false; }
      }
      if (tq.pre > 0) {
        tq.pre -= dt;
        /* segunda revisión del 22/oct: con un compañero, en tercera persona */
        var vos = tq.j.esVos;
        var viene = tq.propia ? "TE LA LEVANTÁS" : "VIENE";
        if (tq.pre <= 0) tq.lectura.setText(tq.alta ? (vos ? viene + " ALTA · ponete abajo y saltá" : "VIENE ALTA · se pone abajo y salta")
          : (e.T.h <= this.BAL.toque.tecnicas.remate.h[1] ? (tq.propia ? "TE LA DEJÁS BAJA · que caiga en tu pie" : vos ? "VIENE BAJA · que caiga en tu pie" : "VIENE BAJA · que caiga en su pie") : viene + " A MEDIA ALTURA · de volea"));
      } else {
        var antes = { x: e.jug.x, z: e.jug.z };
        window.PampaToque.paso(e, dt, tq.obj);
        tq.corre = Math.hypot(e.jug.x - antes.x, e.jug.z - antes.z) > 0.002;
        tq.izq = e.jug.x < antes.x - 0.001;
      }
      this.toqueDibujar(dt);
      if (e.fin) this.toqueResolver();
    },

    toquePegar() {
      var tq = this._tq;
      if (!tq || tq.pre > 0 || tq.e.golpe || tq.e.fin) return;
      if (window.PampaToque.pegar(tq.e)) this.SFX && this.SFX.whoosh();
    },

    toqueDibujar(dt) {
      var tq = this._tq, e = tq.e, j = e.jug, T = window.PampaToque, C = this.BAL.toque;
      var b = T.bolaEn(e, e.golpe ? Math.min(e.t, e.golpe.tc) : e.t);
      var pj = this.toqueAPantalla(j.x, j.z, 0);
      var pose = "recibiendo", lift = 0;
      if (e.golpe) {
        pose = C.tecnicas[e.golpe.tecnica].pose;
        if (e.golpe.tecnica === "cabezazo" || e.golpe.tecnica === "chilena") {
          var f = Math.min(1, (e.t - e.golpe.ts) / C.tecnicas[e.golpe.tecnica].swing);
          lift = j.salto * Math.sin(f * Math.PI / 2) * HPX * pj.s;
        }
      } else if (tq.corre) pose = "corriendo";
      /* 23/oct: VOS corre con el pelo de tu pinta; mirando a la izquierda, la _izq sin espejo */
      var idP = pose === "corriendo" && tq.j.esVos && this.corridaDe ? this.corridaDe(tq.j, !!tq.izq) : pose;
      /* 23/oct: espejada (sin _izq) lleva el número escrito al revés; cambia
         la textura también cuando se da vuelta */
      var espT = pose === "corriendo" && !!tq.izq && !/_izq$/.test(idP);
      if (tq.poseAhora !== idP + (espT ? "<" : "")) {
        /* 20/oct, Rodri: un compañero rematando salía con tu ilustración. Va
           con su identidad, como en el jugadón (las poses de la jugada son tuyas) */
        var ki = !tq.j.esVos && this.identidadDe ? this.identidadDe(tq.j, false) : null;
        /* 22/oct: si su identidad tiene pose de remate, el golpe de pie es
           esa ilustración, quieta, como la tuya */
        var remT = ki && pose === "remate" && this.remateDe ? this.remateDe(tq.j, false) : null;
        if (remT) ki = remT.key;
        tq.prota.setTexture(ki ? this.conSuNumero(ki, tq.j, null, espT) : this.poseDePlano(idP, tq.j, false));
        tq.prota.setScale(this.escalaDePose(ki ? "corriendo" : idP, 1.85 * HPX * pj.s, tq.prota));
        /* revisión del 22/oct: su identidad es una sola ilustración, la de
           correr, y al pegarle no se veía el golpe. El golpe es el cuerpo:
           se echa atrás y descarga hacia la pelota. Segunda revisión del
           22/oct: el tween con yoyo lo dejaba echado atrás hasta el final;
           son dos poses quietas con corte seco y queda en la del golpe */
        if (ki && e.golpe) {
          var prota = tq.prota;
          if (!remT) {
            prota.setAngle(-14);
            this.time.delayedCall(this.msV(120), function () { prota.setAngle(10); });
          }
          this.lineasVelocidad(pj.x, pj.y - 0.9 * HPX * pj.s, 0.8, 0xffffff);
        }
        tq.poseAhora = idP + (espT ? "<" : "");
      }
      var bob = pose === "corriendo" ? Math.abs(Math.sin(this.time.now / 70)) * 4 : 0;
      tq.prota.setPosition(pj.x, pj.y - lift - bob);
      tq.prota.setFlipX(espT);

      /* el punto dulce: ahí tiene que caer la sombra de la pelota */
      var pd = T.puntoDulce(e, e.anillo.tecnica, e.anillo.lado), ps = this.toqueAPantalla(pd.x, pd.z, 0);
      tq.anillo.clear();
      tq.anillo.fillStyle(0xffffff, e.golpe ? 0 : 0.14);
      var ancho = e.amable ? e.amable.tol : 1;
      tq.anillo.fillEllipse(ps.x, ps.y, 46 * ps.s * ancho, 18 * ps.s * ancho);
      tq.anillo.lineStyle(4, 0xffffff, e.golpe ? 0.3 : 0.95);
      tq.anillo.strokeEllipse(ps.x, ps.y, 46 * ps.s * ancho, 18 * ps.s * ancho);
      tq.marca.setOrigin(0.5, 0).setPosition(ps.x, ps.y + 10 * ps.s);
      /* en el teléfono, si la marca cae debajo de ¡PEGALE! o de su renglón,
         va arriba del anillo, y si el anillo también está ahí, arriba de los dos */
      if (tq.zonaBoton && Phaser.Geom.Rectangle.Overlaps(tq.marca.getBounds(), tq.zonaBoton)) {
        tq.marca.setOrigin(0.5, 1).setPosition(ps.x, Math.min(ps.y - 10 * ps.s, tq.zonaBoton.y - 2));
        this.cineContent.bringToTop(tq.marca);   // ahí queda sobre las piernas del jugador
      }

      tq.mira.clear();
      if (tq.obj && !e.golpe && !tq.teclado) {
        var pm = this.toqueAPantalla(tq.obj.x, tq.obj.z, 0);
        tq.mira.lineStyle(2, 0xffffff, 0.6);
        tq.mira.lineBetween(pm.x - 7, pm.y - 3, pm.x + 7, pm.y + 3); tq.mira.lineBetween(pm.x - 7, pm.y + 3, pm.x + 7, pm.y - 3);
      }

      var p0 = this.toqueAPantalla(b.x, b.z, 0), pb = this.toqueAPantalla(b.x, b.z, b.h);
      tq.sombra.setPosition(p0.x, p0.y).setScale(p0.s).setAlpha(0.25 + 0.45 * (1 - Math.min(1, b.h / 3)));
      tq.bola.setPosition(pb.x, pb.y).setScale(tq.bolaEsc * pb.s);
      tq.bola.rotation += dt * 9;
      var cc = this.cineContent;
      if (b.z >= j.z) cc.bringToTop(tq.bola);
      else if (cc.getIndex(tq.bola) > cc.getIndex(tq.prota)) cc.moveTo(tq.bola, cc.getIndex(tq.prota));
    },

    toqueResolver() {
      var tq = this._tq, e = tq.e, res = e.fin, C = this.BAL.toque, T = window.PampaToque, self = this;
      tq.resuelto = true;
      var zona = T.zonaDeContacto(res, C, !tq.j.esVos), texto = T.textoDeContacto(res, C, !tq.j.esVos);
      tq.anillo.clear(); tq.marca.setVisible(false); tq.mira.clear(); tq.consigna.setVisible(false);
      if (tq.profe) tq.profe.setVisible(false);
      if (res.contacto) {
        /* revisión del 22/oct: la patada fuerte, como el resto de los remates */
        /* 15/nov: el cabezazo suena a cabeza, no a botín */
        this.SFX && (e.golpe && e.golpe.tecnica === "cabezazo" ? this.SFX.cabeza() : this.SFX.kickFuerte());
        if (this.esfuerzoDe) this.esfuerzoDe(tq.j);
        if (zona.id === "angulo") { this.patadaEpica(); this.sacudir(this.uiCam, 140, 0.006); }
        var alto = zona.id === "angulo" ? 2.2 : (zona.id === "palo" ? 0.6 : 1.5);
        var meta = this.toqueAPantalla(11.8, 2.5 + Math.sign(zona.gy) * 1.3, alto);
        this.tweens.add({ targets: tq.bola, x: meta.x, y: meta.y, scale: tq.bolaEsc * 0.7, duration: this.msV(300), ease: "Quad.easeOut" });
      }
      tq.lectura.setText(zona.dice);
      /* BRECHA 7, 7/nov: abajo, en palabras cortas, qué falló o qué salió bien */
      var pq = T.porQue(res, C, !tq.j.esVos);
      var t2 = this.add.text(W / 2, 88, texto + " · " + zona.n + (pq ? "\n" + pq : ""), { fontFamily: window.PF.texto, fontSize: "20px", color: "#f6efdc", stroke: "#0a1f13", strokeThickness: 5, align: "center", lineSpacing: 4 }).setOrigin(0.5, 0);
      this.cineContent.add(t2);
      tq.porque = t2;
      this.tweens.add({ targets: tq.lectura, scale: 1.25, duration: 160, yoyo: true });
      this.time.delayedCall(this.msV(1200), function () { self.toqueCerrar({ zona: zona, texto: texto, res: res }); });
    },

    toqueCerrar(salida) {
      var tq = this._tq, self = this;
      this._tq = null;
      tq.ev.forEach(function (p) { self.input.off(p[0], p[1]); });
      tq.teclas.forEach(function (p) { self.input.keyboard.off(p[0], p[1]); });
      this.jugadonLimpiarBotones();
      /* revisión final del 22/oct: sin contacto no hubo remate. La cancha de
         EL TOQUE se queda para ver adónde fue la pelota (toqueSinRemate) */
      if (salida.res.contacto) this.limpiarContenido();
      else {
        /* 15/nov, Rodri (cabezazo pifiado): "¡LA PIFIASTE!" y su porqué
           quedaban encima del cartel de lo que siguió ("¡LA RECUPERÓ EL 3!").
           Ya se leyeron (toqueResolver los dejó 1,2 s): la cancha se queda,
           los textos se van */
        tq.lectura.setVisible(false);
        tq.porque.setVisible(false);
        this._tqSigue = tq;
      }
      this.estado = "RESOLUCION";
      tq.alFinal(salida);
    },

    /* revisión final del 22/oct: "¡SE LE PASÓ!" y después el viaje, el
       arquero y "¡AFUERA! Se fue por centímetros". Sin contacto no hay cine
       del remate: en la misma cancha la pelota sigue a las manos del
       arquero, al córner o de largo por el fondo. this.res ya lo decidió
       el que llama (resolveShot con la zona sin contacto) */
    toquePasaDeLargo(tq) {
      var st = this.st, C = this.BAL.cine, self = this;
      var sigue = window.PampaFlujo.quienLaSigue(st);
      var j = sigue.quien === "rival" ? st.rivales[sigue.idx] : (sigue.quien === "mio" ? st.mios[sigue.idx] : null);
      var nom = j ? String(j.nombre || "").toUpperCase() : "";
      var d = sigue.quien === "rival" ? { titulo: "¡LA RECUPERÓ EL " + j.numero + "!", sub: "Pasó de largo y la agarró " + nom + ", del rival.", color: 0xe3503e }
        : sigue.quien === "mio" ? { titulo: "¡SIGUE " + nom + "!", sub: "Pasó de largo y la agarró el " + j.numero + ", que venía atrás.", color: 0x7ee08a }
        : { titulo: "¡DE LARGO!", sub: "Nadie la alcanzó y se fue por el fondo." + this.textoSaqueCorto(sigue.saque), color: 0xe3503e };
      var D = this.BAL.toque.cancha.D, b = window.PampaToque.bolaEn(tq.e, tq.e.t);
      var meta = this.toqueAPantalla(12.3, b.z < D / 2 ? 0.4 : D - 0.4, 0);
      tq.abajo.forEach(function (o) { o.setVisible(false); });
      this.tweens.add({ targets: tq.sombra, alpha: 0, duration: 200 });
      this.tweens.add({
        targets: tq.bola, x: meta.x, y: meta.y, scale: tq.bolaEsc * 0.8, duration: this.msV(520), ease: "Quad.easeOut",
        onComplete: function () {
          self.punch(d.titulo, d.sub, d.color);
          self.time.delayedCall(self.msV(C.desenlace_leer_ms), function () { self.salirCine(); });
        }
      });
    },

    toqueSinRemate() {
      var tq = this._tqSigue, res = this.res, C = this.BAL.cine, self = this;
      this._tqSigue = null;
      /* 25/oct, Rodri: "tiré el centro, medio que le erré y igual cabeceó".
         En el centro sin contacto la pelota pasa de largo y la sigue el más
         cerca en la cancha de verdad (logic/flujo.quienLaSigue) */
      var FLU = window.PampaFlujo;
      if (!tq.propia && FLU && FLU.activo(this.st) && this.BAL.flujo.no_llego) { this.toquePasaDeLargo(tq); return; }
      var d = this.desenlaceRemate(res, { sinContacto: true, diferir: true });
      var b = window.PampaToque.bolaEn(tq.e, tq.e.t), D = this.BAL.toque.cancha.D;
      var arriba = b.z < D / 2, meta, despues = null;
      if (res.outcome === "atajada" || res.outcome === "corner") {
        var man = this.game.registry.get("poses").poses.arquero_ataja.pelota, a = tq.arq;
        meta = { x: a.x + (man.x - 0.5) * a.displayWidth, y: a.y - (1 - man.y) * a.displayHeight, s: 0.9 };
        if (res.outcome === "corner") despues = this.toqueAPantalla(13.2, arriba ? -0.6 : D + 0.6, 0.8);
      } else meta = this.toqueAPantalla(12.3, arriba ? 0.4 : D - 0.4, 0);   // pasando el palo, sobre la línea del fondo
      tq.abajo.forEach(function (o) { o.setVisible(false); });
      this.tweens.add({ targets: tq.sombra, alpha: 0, duration: 200 });
      this.tweens.add({
        targets: tq.bola, x: meta.x, y: meta.y, scale: tq.bolaEsc * (meta.s || 0.8), duration: this.msV(520), ease: "Quad.easeOut",
        onComplete: function () {
          d.sentir();
          self.punch(d.titulo, d.sub, d.color);
          if (despues) self.tweens.add({ targets: tq.bola, x: despues.x, y: despues.y, alpha: 0.4, duration: self.msV(380), ease: "Quad.easeOut" });
          self.time.delayedCall(self.msV(C.desenlace_leer_ms), function () { self.salirCine(); });
        }
      });
    }
  });
})();
