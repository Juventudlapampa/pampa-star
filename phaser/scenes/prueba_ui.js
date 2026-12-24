/* ============================================================================
   PAMPA STAR · phaser/scenes/prueba_ui.js — LA PRUEBA, LA FICHADA Y EL DEBUT

   Pedido de Rodri (6/dic): que la carrera arranque jugando y que la historia
   venga después. Después de la pinta, el Profe te toma cinco ejercicios
   cortos (velocidad, gambeta, tiro en movimiento, tiro libre y barrida). Con
   las estrellas se arma la fichada: el club de tu localidad siempre, y más
   clubes cuanto mejor te fue. Después la firma (puesto y número) y el debut,
   sin semana. La entrevista de Nito y el capítulo van al volver del debut.

   La lógica está en logic/prueba.js; los números y los textos, en
   balance.prueba; la perilla, en flags.prueba. Cada ejercicio se juega con
   un solo gesto: un toque (o ESPACIO), y en la gambeta arriba o abajo.
   ========================================================================== */
(function () {
  "use strict";
  if (!window.PampaMasterScene) return;
  var CREMA = "#f6efdc", ORO = "#ffd84d", TINTA = "#0a1f13";
  var POSES = ["corriendo", "gambeta_encara", "recibiendo", "quite", "r_corriendo", "bloqueo", "arquero_guardia"];

  var VISTAS = {
    pruebaActiva: function () {
      var B = this.game.registry.get("balance") || {};
      return !!(B.flags && B.flags.prueba && B.prueba && window.PampaPrueba);
    },

    /* corta el ejercicio en curso: el reloj por cuadro y el oyente del apagado */
    pruebaSoltar: function () {
      if (this._pruebaTick) { this.events.off("update", this._pruebaTick); this._pruebaTick = null; }
    },

    pruebaClave: function (id) {
      var G = window.PampaGenero, k = "pose_" + id;
      return G.claveDeVos(k, this.game.registry.get("genero"), this.textures.exists.bind(this.textures));
    },

    /* una figura parada en (x, y) con ese alto; vos: con tu pinta */
    pruebaFigura: function (id, x, y, alto, vos) {
      var k = vos ? this.poseConTuPinta(id) : this.pruebaClave(id);
      var img = this.add.image(x, y, k).setOrigin(0.5, 1);
      img.setScale(alto / img.height);
      return img;
    },

    pruebaPelota: function (x, y, r) {
      var g = this.add.graphics();
      g.fillStyle(0x0a1f13, 1); g.fillCircle(0, 0, r + 2);
      g.fillStyle(0xf6efdc, 1); g.fillCircle(0, 0, r);
      g.fillStyle(0x0a1f13, 1); g.fillCircle(0, 0, r * 0.32);
      return g.setPosition(x, y);
    },

    /* ── la entrada: el Profe, una línea, y a la cancha ── */
    vistaPrueba: function (divId) {
      var self = this, W = this.scale.width, H = this.scale.height;
      var P = this.game.registry.get("balance").prueba;
      this._prueba = { division: divId, casa: this.pueblos[this.pSel], estrellas: {}, i: 0 };
      var man = this.game.registry.get("poses"), base = (man && man.base) || "assets/poses/", faltan = 0;
      POSES.forEach(function (id) {
        var d = man.poses[id];
        if (!self.textures.exists("pose_" + id)) { self.load.image("pose_" + id, "../" + base + d.archivo); faltan++; }
        if (d.jugadora && window.PampaGenero.esFemenino(self.game.registry.get("genero")) && !self.textures.exists("pose_" + id + window.PampaGenero.SUFIJO)) {
          self.load.image("pose_" + id + window.PampaGenero.SUFIJO, "../" + base + d.jugadora); faltan++;
        }
      });
      if (faltan) this.load.start();
      this.vaciarVista();
      this.pruebaSoltar();
      this._atrasVista = function () { self.scene.restart(); };
      this.fondoDeEstilo("master.vistaPrueba");
      this.pedirMusica("espera");
      this.add.text(W / 2, 40, P.textos.titulo, { fontFamily: window.PF.display, fontSize: window.PampaPiel.nivel(1), color: ORO }).setOrigin(0.5);
      var xc = 130, yc = 210, lado = 150;
      var marco = this.add.graphics();
      marco.fillStyle(0x0e2a1a, 1); marco.fillRect(xc - lado / 2 - 6, yc - lado / 2 - 6, lado + 12, lado + 12);
      this.caraDeRelator(xc, yc, lado, "profe");
      marco.lineStyle(3, 0xf5c400, 1); marco.strokeRect(xc - lado / 2 - 6, yc - lado / 2 - 6, lado + 12, lado + 12);
      this.add.text(xc, yc + lado / 2 + 20, "EL PROFE", { fontFamily: window.PF.texto, fontSize: "15px", color: TINTA, backgroundColor: "#f5c400", padding: { x: 6, y: 2 } }).setOrigin(0.5);
      var bx = 236, by = 120, bw = W - 40 - bx, bh = 190;
      this.add.rectangle(bx + bw / 2, by + bh / 2, bw, bh, 0xf6efdc, 0.97).setStrokeStyle(3, 0x0a1f13);
      var cola = this.add.graphics();
      cola.fillStyle(0xf6efdc, 1); cola.fillTriangle(bx + 2, yc - 12, bx + 2, yc + 12, bx - 18, yc);
      this.add.text(bx + 18, by + 16, window.PampaGenero.resolver(P.textos.entrada, this.game.registry.get("genero")), { fontFamily: window.PF.texto, fontSize: "19px", color: TINTA, wordWrap: { width: bw - 36 }, lineSpacing: 4 });
      this.add.text(W / 2, 352, P.textos.lista, { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA, align: "center", backgroundColor: "#0a1f13cc", padding: { x: 8, y: 4 }, wordWrap: { width: 880 } }).setOrigin(0.5, 0);
      var jugar = function () { self.pruebaEjercicio(0); };
      var saltear = function () { self._prueba.salteada = true; self.vistaFichada(); };
      var b1 = this.boton(W / 2 - 200, H - 70, 360, "▶ A LA CANCHA", 0x7ee08a, jugar);
      var b2 = this.boton(W / 2 + 200, H - 70, 360, "SALTEAR LA PRUEBA", 0xf6efdc, saltear, P.textos.saltear_sub);
      if (this.grupoFoco) this.grupoFoco([{ obj: b1, cb: jugar }, { obj: b2, cb: saltear }], { inicial: 0 });
      this.vestirPendientes && this.vestirPendientes();
    },

    /* ── el marco de cada ejercicio: cancha, rótulo, consigna y el gesto ── */
    pruebaEjercicio: function (i) {
      var self = this, W = this.scale.width, H = this.scale.height;
      var PR = window.PampaPrueba, P = this.game.registry.get("balance").prueba;
      var id = PR.EJERCICIOS[i], T = P.textos.ejercicios[id];
      this._prueba.i = i;
      this.vaciarVista();
      this.pruebaSoltar();
      this._atrasVista = function () { self.pruebaSoltar(); self.vistaPrueba(self._prueba.division); };
      var g = this.add.graphics();
      g.fillStyle(0x0b2416, 1); g.fillRect(0, 0, W, H);
      for (var k = 0; k < 8; k++) { g.fillStyle(k % 2 ? 0x1f7a3c : 0x1a6a33, 1); g.fillRect(k * 120, 64, 120, 400); }
      g.lineStyle(3, 0xf6efdc, 0.8); g.strokeRect(2, 66, W - 4, 396);
      this.add.text(16, 32, "LA PRUEBA · " + (i + 1) + " de " + PR.EJERCICIOS.length, { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA }).setOrigin(0, 0.5);
      this.add.text(W / 2, 32, T.nombre, { fontFamily: window.PF.display, fontSize: "20px", color: ORO }).setOrigin(0.5);
      var consigna = this.add.text(W / 2, 500, T.consigna, { fontFamily: window.PF.texto, fontSize: "17px", color: CREMA, align: "center", wordWrap: { width: 900 } }).setOrigin(0.5);
      var marca = this.add.text(W - 16, 32, "", { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA }).setOrigin(1, 0.5);
      var aviso = this.add.text(W / 2, 110, P.textos.arrancar, { fontFamily: window.PF.display, fontSize: "20px", color: TINTA, backgroundColor: ORO, padding: { x: 10, y: 6 } }).setOrigin(0.5).setDepth(50);
      var E = {
        cfg: P[id], T: T, W: W, H: H, marca: marca, consigna: consigna, corriendo: false, tick: null, gesto: null,
        cartel: function (texto, ms) {
          aviso.setText(texto).setVisible(true);
          if (ms) self.time.delayedCall(ms, function () { if (aviso.active) aviso.setVisible(false); });
        },
        fin: function (valor) {
          self.pruebaSoltar();
          E.corriendo = false; E.gesto = null;
          var est = id === "tiro_libre" ? valor : PR.estrellasDe(valor, P[id].umbrales, id === "gambeta");
          self._prueba.estrellas[id] = est;
          self.time.delayedCall(500, function () { self.pruebaCierre(i, est); });
        }
      };
      if (id === "velocidad") this.pruebaDe_velocidad(E);
      else if (id === "gambeta") this.pruebaDe_gambeta(E);
      else if (id === "tiro") this.pruebaDe_tiro(E);
      else if (id === "tiro_libre") this.pruebaDe_tiro_libre(E);
      else this.pruebaDe_barrida(E);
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
      zona.on("pointerdown", function (p) { gesto(p.y < H / 2 ? "arriba" : "abajo"); });
      this.atajo("SPACE", function (ev) { gesto("toque", ev); });
      this.atajo("ENTER", function (ev) { gesto("toque", ev); });
      this.atajo("UP", function (ev) { gesto("arriba", ev); });
      this.atajo("DOWN", function (ev) { gesto("abajo", ev); });
      this._pruebaTick = function (t, dt) { if (E.corriendo && E.tick) E.tick(Math.min(dt, 50) / 1000); };
      this.events.on("update", this._pruebaTick);
      this.events.once("shutdown", function () { self.pruebaSoltar(); });
    },

    /* 1 · VELOCIDAD: toques seguidos durante unos segundos, contra dos más */
    pruebaDe_velocidad: function (E) {
      var C = E.cfg, x0 = 90, x1 = E.W - 110, toques = 0, t = 0;
      var paso = (x1 - x0) / C.meta;
      this.add.rectangle(x1 + 40, 264, 6, 396, 0xf6efdc, 0.9);
      var otros = [this.pruebaFigura("r_corriendo", x0, 200, 104), this.pruebaFigura("r_corriendo", x0, 440, 104)];
      var vos = this.pruebaFigura("corriendo", x0, 320, 120, true);
      var rotulo = this.add.text(x0, 190, "VOS", { fontFamily: window.PF.texto, fontSize: "15px", color: TINTA, backgroundColor: ORO, padding: { x: 5, y: 2 } }).setOrigin(0.5);
      E.gesto = function () { toques++; vos.x = Math.min(x1, x0 + toques * paso); vos.y = 320 - (toques % 2) * 6; rotulo.x = vos.x; };
      E.tick = function (dt) {
        t += dt;
        var f = Math.min(1, t * 1000 / C.ms);
        otros[0].x = x0 + f * C.umbrales[1] * paso;
        otros[1].x = x0 + f * C.umbrales[0] * paso;
        E.marca.setText(Math.max(0, (C.ms / 1000 - t)).toFixed(1).replace(".", ",") + " s");
        if (f >= 1) { E.terminado = true; var S = window.PampaSFX; if (S && S.whistle) S.whistle(); E.fin(toques); }
      };
    },

    /* 2 · GAMBETA: tres carriles, la marca viene de frente, arriba o abajo */
    pruebaDe_gambeta: function (E) {
      var self = this, C = E.cfg, carriles = [200, 320, 440], carril = 1, choques = 0, t = 0, salio = 0;
      var vos = this.pruebaFigura("gambeta_encara", 200, carriles[1], 116, true);
      var pelota = this.pruebaPelota(232, carriles[1] - 8, 7);
      var marcas = [], plan = [[1]];
      for (var k = 1; k < C.rivales; k++) {
        var c = Math.floor(Math.random() * 3);
        plan.push(k >= C.dobles_desde && k % 2 ? [c, (c + 1) % 3] : [c]);
      }
      E.gesto = function (zona) {
        if (zona === "arriba" && carril > 0) carril--;
        else if (zona === "abajo" && carril < 2) carril++;
      };
      E.tick = function (dt) {
        t += dt;
        vos.y += (carriles[carril] - vos.y) * Math.min(1, dt * 18); pelota.y = vos.y - 8;
        while (salio < plan.length && t * 1000 >= salio * C.cada_ms) {
          plan[salio].forEach(function (cc) { marcas.push({ img: self.pruebaFigura("bloqueo", E.W + 60, carriles[cc], 112), c: cc, vivo: true }); });
          salio++;
        }
        marcas.forEach(function (m) {
          m.img.x -= C.vel * dt;
          if (m.vivo && Math.abs(m.img.x - 200) < 34 && Math.abs(carriles[m.c] - vos.y) < 50) {
            m.vivo = false; choques++;
            E.cartel("¡CHOQUE!", 500);
          }
        });
        E.marca.setText("choques: " + choques);
        if (salio >= plan.length && marcas.every(function (m) { return m.img.x < -60; })) { E.terminado = true; E.fin(choques); }
      };
    },

    /* 3 · TIRO EN MOVIMIENTO: corrés de arriba abajo y el arquero también */
    pruebaDe_tiro: function (E) {
      var self = this, C = E.cfg, xArco = E.W - 70, palo0 = 180, palo1 = 380, t = 0, dir = 1, goles = 0, tirados = 0, vuelo = null;
      var g = this.add.graphics();
      g.lineStyle(6, 0xf6efdc, 1); g.strokeRect(xArco, palo0, 50, palo1 - palo0);
      g.lineStyle(1, 0xf6efdc, 0.5);
      for (var y = palo0 + 20; y < palo1; y += 20) g.lineBetween(xArco, y, xArco + 50, y);
      var arq = this.pruebaFigura("arquero_guardia", xArco - 14, 280, 96).setFlipX(true);
      var vos = this.pruebaFigura("corriendo", 250, 280, 116, true);
      var pelota = this.pruebaPelota(286, 270, 8);
      var arqY = function () { return (palo0 + palo1) / 2 + Math.sin(t * C.arquero_vel * (1 + tirados * 0.25)) * C.arquero_amp; };
      E.gesto = function () {
        if (vuelo || tirados >= C.pelotas) return;
        vuelo = { y: vos.y - 10 };
        var S = window.PampaSFX; if (S && S.kick) S.kick();
      };
      E.tick = function (dt) {
        t += dt;
        vos.y += dir * C.corre * dt;
        if (vos.y > 450) { vos.y = 450; dir = -1; } else if (vos.y < 150) { vos.y = 150; dir = 1; }
        arq.y = arqY() + 48;
        if (!vuelo) { pelota.setPosition(286, vos.y - 10); }
        else {
          pelota.x += C.pelota_vel * dt; pelota.y = vuelo.y;
          if (pelota.x >= xArco) {
            var adentro = vuelo.y > palo0 + 8 && vuelo.y < palo1 - 8, tapa = Math.abs(vuelo.y - arqY()) < C.arquero_alcance;
            tirados++;
            if (adentro && !tapa) { goles++; E.cartel("¡GOL!", 700); var S = window.PampaSFX; if (S && S.net) S.net(); }
            else E.cartel(adentro ? "LA TAPÓ" : "AFUERA", 700);
            vuelo = null; pelota.x = 286;
            if (tirados >= C.pelotas) { E.terminado = true; pelota.setVisible(false); E.fin(goles); }
          }
        }
        E.marca.setText("goles: " + goles + " de " + C.pelotas);
      };
    },

    /* 4 · TIRO LIBRE: dos toques, el primero la dirección y el segundo la altura */
    pruebaDe_tiro_libre: function (E) {
      var self = this, C = E.cfg, A = { x0: 300, x1: 660, y0: 130, y1: 290 }, t = 0, paso = 0, intento = 0, mejor = 0, px = 0, py = 0;
      var g = this.add.graphics();
      g.fillStyle(0x0b2416, 0.55); g.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
      g.lineStyle(1, 0xf6efdc, 0.4);
      for (var x = A.x0 + 20; x < A.x1; x += 20) g.lineBetween(x, A.y0, x, A.y1);
      for (var y = A.y0 + 20; y < A.y1; y += 20) g.lineBetween(A.x0, y, A.x1, y);
      g.lineStyle(7, 0xf6efdc, 1); g.strokeRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
      g.lineStyle(2, 0xffd84d, 1);
      g.strokeRect(A.x0 + 4, A.y0 + 4, C.angulo_px, C.angulo_px); g.strokeRect(A.x1 - 4 - C.angulo_px, A.y0 + 4, C.angulo_px, C.angulo_px);
      this.add.text(A.x0 + 8, A.y0 + 8, "ÁNGULO", { fontFamily: window.PF.texto, fontSize: "13px", color: ORO }); this.add.text(A.x1 - 8, A.y0 + 8, "ÁNGULO", { fontFamily: window.PF.texto, fontSize: "13px", color: ORO }).setOrigin(1, 0);
      this.pruebaFigura("arquero_guardia", C.arquero[0] + (C.arquero[1] - C.arquero[0]) / 2, A.y1 + 4, 124);
      [0, 1, 2].forEach(function (k) { self.pruebaFigura("bloqueo", C.barrera[0] + 22 + k * 46, 400, 150); });
      var pelota = this.pruebaPelota(480, 448, 10);
      var mx = this.add.rectangle(A.x0, A.y0 - 22, 8, 32, 0xffd84d, 1).setStrokeStyle(2, 0x0a1f13);
      var my = this.add.rectangle(A.x0 - 34, A.y1, 30, 6, 0xffd84d, 1).setStrokeStyle(2, 0x0a1f13).setVisible(false);
      var ida = function (v, a, b) { var L = b - a, m = v % (2 * L); return a + (m < L ? m : 2 * L - m); };
      var juzgar = function () {
        var adentro = px > A.x0 && px < A.x1 && py > A.y0 && py < A.y1;
        if (!adentro) return Math.min(Math.abs(px - A.x0), Math.abs(px - A.x1)) < 10 && py > A.y0 - 10 && py < A.y1 || Math.abs(py - A.y0) < 10 && px > A.x0 - 10 && px < A.x1 + 10 ? { v: 1, t: "¡EL PALO!" } : { v: 0, t: "AFUERA" };
        if (px > C.barrera[0] && px < C.barrera[1] && py > C.barrera_y) return { v: 0, t: "EN LA BARRERA" };
        if (px > C.arquero[0] && px < C.arquero[1] && py > C.arquero_y) return { v: 1, t: "LA SACÓ" };
        if (py < A.y0 + C.angulo_px && (px < A.x0 + C.angulo_px || px > A.x1 - C.angulo_px)) return { v: 3, t: "¡AL ÁNGULO!" };
        return { v: 2, t: "¡GOL!" };
      };
      E.gesto = function () {
        if (paso === 0) { px = mx.x; paso = 1; t = 0; my.setVisible(true); E.consigna.setText(E.T.consigna_2); return; }
        if (paso !== 1) return;
        py = my.y; paso = 2;
        var S = window.PampaSFX; if (S && S.kick) S.kick();
        self.tweens.add({
          targets: pelota, x: px, y: py, scale: 0.6, duration: 520, ease: "Sine.easeOut",
          onComplete: function () {
            var r = juzgar(); mejor = Math.max(mejor, r.v); intento++;
            E.cartel(r.t, 900);
            if (r.v >= 2 && S && S.net) S.net();
            self.time.delayedCall(1000, function () {
              if (!pelota.active) return;
              if (intento >= C.intentos || mejor === 3) { E.terminado = true; E.fin(mejor); return; }
              pelota.setPosition(480, 448).setScale(1); my.setVisible(false); paso = 0; t = 0; mx.x = A.x0;
              E.consigna.setText(E.T.consigna_otra);
            });
          }
        });
      };
      E.tick = function (dt) {
        t += dt;
        if (paso === 0) mx.x = ida(t * C.vel_x, A.x0 - 50, A.x1 + 50);
        if (paso === 1) my.y = ida(t * C.vel_y, A.y0 - 40, A.y1 + 10);
        E.marca.setText("intento " + Math.min(C.intentos, intento + 1) + " de " + C.intentos);
      };
    },

    /* 5 · BARRIDA: te tirás cuando la pelota entra en la marca del pasto */
    pruebaDe_barrida: function (E) {
      var self = this, C = E.cfg, y = 330, n = 0, limpios = 0, rival = null, tirado = false;
      var g = this.add.graphics();
      g.fillStyle(0xffd84d, 0.3); g.fillRect(C.zona[0], y - 26, C.zona[1] - C.zona[0], 40);
      g.lineStyle(3, 0xffd84d, 1); g.strokeRect(C.zona[0], y - 26, C.zona[1] - C.zona[0], 40);
      this.add.text((C.zona[0] + C.zona[1]) / 2, y + 30, "ACÁ", { fontFamily: window.PF.texto, fontSize: "15px", color: TINTA, backgroundColor: ORO, padding: { x: 5, y: 2 } }).setOrigin(0.5);
      var vos = this.pruebaFigura("recibiendo", 190, y + 10, 120, true);
      var tirada = this.pruebaFigura("quite", 300, y + 14, 104, true).setVisible(false);
      var pelota = this.pruebaPelota(-50, y, 8);
      var sale = function () {
        if (rival) rival.destroy();
        rival = self.pruebaFigura("r_corriendo", E.W + 80, y + 10, 118).setFlipX(true);
        tirado = false; vos.setVisible(true); tirada.setVisible(false);
      };
      var cierra = function (texto, limpio) {
        if (limpio) limpios++;
        n++; E.cartel(texto, 800);
        var estaba = rival; rival = null;
        self.time.delayedCall(900, function () {
          if (!pelota.active) return;
          if (estaba && estaba.active) estaba.destroy();
          if (n >= C.vel.length) { E.terminado = true; E.fin(limpios); } else sale();
        });
        return estaba;
      };
      E.alArrancar = sale;
      E.gesto = function () {
        if (!rival || tirado) return;
        tirado = true; vos.setVisible(false); tirada.setVisible(true);
        var S = window.PampaSFX; if (S && S.caida) S.caida();
        var bx = pelota.x;
        if (bx >= C.zona[0] && bx <= C.zona[1]) { var r = cierra("¡QUITE LIMPIO!", true); self.tweens.add({ targets: r, angle: -70, y: r.y + 20, duration: 260 }); self.tweens.add({ targets: pelota, x: 120, duration: 400 }); }
        else if (bx > C.zona[1]) cierra("TE TIRASTE ANTES", false);
        else cierra("LLEGASTE TARDE", false);
      };
      E.tick = function (dt) {
        if (rival) {
          rival.x -= C.vel[n] * dt; pelota.setPosition(rival.x - 34, y);
          if (!tirado && pelota.x < C.zona[0] - 40) { tirado = true; cierra("SE TE FUE", false); }
        }
        E.marca.setText("quites: " + limpios + " de " + C.vel.length);
      };
    },

    /* ── el cierre de cada ejercicio: las estrellas, con su número ── */
    pruebaCierre: function (i, est) {
      var self = this, W = this.scale.width, H = this.scale.height;
      var PR = window.PampaPrueba, P = this.game.registry.get("balance").prueba;
      var id = PR.EJERCICIOS[i], T = P.textos.ejercicios[id];
      this.soltarAtajos();
      this.add.rectangle(W / 2, H / 2, W, H, 0x06120b, 0.72).setInteractive();
      this.add.rectangle(W / 2, 250, 620, 250, 0xf6efdc, 1).setStrokeStyle(4, 0x0a1f13);
      this.add.text(W / 2, 160, T.nombre, { fontFamily: window.PF.display, fontSize: "20px", color: TINTA }).setOrigin(0.5);
      var g = this.add.graphics();
      [0, 1, 2].forEach(function (k) {
        var x = W / 2 - 70 + k * 70;
        g.lineStyle(4, 0x0a1f13, 1);
        if (k < est) { g.fillStyle(0xf5c400, 1); g.fillCircle(x, 216, 22); }
        g.strokeCircle(x, 216, 22);
      });
      this.add.text(W / 2, 262, est + " de 3", { fontFamily: window.PF.display, fontSize: "17px", color: TINTA }).setOrigin(0.5);
      this.add.text(W / 2, 310, "EL PROFE: «" + T.dice[est] + "»", { fontFamily: window.PF.texto, fontSize: "17px", color: TINTA, align: "center", wordWrap: { width: 560 } }).setOrigin(0.5);
      /* 24/dic: el ESPACIO con el que venías jugando se llevaba puesta la tarjeta sin leerla */
      var desde = this.time.now;
      var sigue = function () { if (self.time.now - desde < 700) return; if (i + 1 < PR.EJERCICIOS.length) self.pruebaEjercicio(i + 1); else self.vistaFichada(); };
      var b = this.boton(W / 2, 430, 300, i + 1 < PR.EJERCICIOS.length ? "▶ EL QUE SIGUE" : "▶ A VER QUÉ DICEN", 0x7ee08a, sigue);
      if (this.grupoFoco) this.grupoFoco([{ obj: b, cb: sigue }], { inicial: 0 });
      this.vestirPendientes && this.vestirPendientes();
    },

    /* ── LA FICHADA: quién te ofrece lugar ── */
    vistaFichada: function () {
      var self = this, W = this.scale.width, H = this.scale.height;
      var PR = window.PampaPrueba, P = this.game.registry.get("balance").prueba, pr = this._prueba;
      var roster = this.game.registry.get("roster");
      var tot = PR.total(pr.estrellas), ofertas = PR.ofertas(pr.estrellas, pr.casa, roster, P);
      this.vaciarVista();
      this.pruebaSoltar();
      this._atrasVista = function () { self.vistaPrueba(pr.division); };
      this.fondoDeEstilo("master.vistaFichada");
      this.add.text(W / 2, 40, P.textos.fichada_titulo, { fontFamily: window.PF.display, fontSize: window.PampaPiel.nivel(1), color: ORO }).setOrigin(0.5);
      var dice = pr.salteada ? P.textos.fichada_salteada : P.textos.fichada[PR.extras(tot, P)];
      var cab = this.add.text(W / 2, 78, (pr.salteada ? "" : "Sumaste " + tot + " de " + PR.EJERCICIOS.length * 3 + ". ") + "EL PROFE: «" + dice + "»" +
        /* 24/dic: no se sabía qué cambiaba al elegir uno u otro */
        (ofertas.length > 1 ? "\nEn cualquiera jugás la misma división: cambian la camiseta, el plantel y la localidad que defendés." : ""), { fontFamily: window.PF.texto, fontSize: "17px", color: CREMA, align: "center", wordWrap: { width: 860 }, backgroundColor: "#0a1f13cc", padding: { x: 8, y: 5 } }).setOrigin(0.5, 0);
      var y0 = Math.max(190, Math.ceil(cab.y + cab.height) + 48), items = [];
      ofertas.forEach(function (o, k) {
        var firmar = function () { self.pruebaFirmar(o); };
        var sub = o.casa ? P.textos.oferta_casa : P.textos.oferta_afuera.replace("{pueblo}", o.pueblo).replace("{km}", o.km);
        var tecla = self.sys.game.device.input.touch ? "" : (k + 1) + " · ";
        var b = self.boton(W / 2, y0 + k * 80, 620, tecla + o.club.toUpperCase(), o.casa ? 0xffd84d : 0xf6efdc, firmar, sub);
        self.atajo(["ONE", "TWO", "THREE", "FOUR"][k], firmar);
        items.push({ obj: b, cb: firmar });
      });
      if (this.grupoFoco) this.grupoFoco(items, { inicial: 0 });
      this.vestirPendientes && this.vestirPendientes();
    },

    pruebaFirmar: function (oferta) {
      var PR = window.PampaPrueba, P = this.game.registry.get("balance").prueba, pr = this._prueba;
      var mej = PR.mejoras(pr.estrellas, P);
      this.pSel = this.pueblos.indexOf(oferta.pueblo);
      this._pruebaSave = { prueba: PR.paraElSave(pr.estrellas, pr.casa, pr.salteada), debut: "pendiente" };
      if (Object.keys(mej).length) this._pruebaSave.mejoras = mej;
      this._prueba = null;
      this._crearCarrera(pr.division, null);
    },

    /* el debut: de la firma a la previa y a la cancha, sin semana */
    vistaDebut: function () {
      var self = this, t = this.save.temporada, mp = this.T.miPartido(t);
      if (!mp) { this.save.debut = "jugado"; this.guardar(); this.vistaTemporada(); return; }
      var rival = mp.local === t.miClub ? mp.visita : mp.local;
      this.pedirMusica("espera");
      this.vistaPrevia(rival, function () { self.irALaCancha(rival); });
    }
  };

  Object.assign(window.PampaMasterScene.prototype, VISTAS);

  /* el orden de la carrera nueva: firma (la pide la tabla), debut, la vuelta,
     la entrevista de Nito y recién después el capítulo y la tabla */
  var antes = window.PampaMasterScene.prototype.vistaTemporada;
  window.PampaMasterScene.prototype.vistaTemporada = function () {
    var s = this.save, cfg = this.cfgDelPuesto && this.cfgDelPuesto();
    if (s && s.debut === "pendiente" && !(cfg && window.PampaPuesto.falta(s, cfg))) { this.vistaDebut(); return; }
    if (s && s.debut === "jugado" && !(this._ultimo && this._vueltaDe !== this._ultimo)) {
      if (this._mundo === "pintado") this.vaciarVista();
      this.vistaOrigen(s.division);
      return;
    }
    return antes.apply(this, arguments);
  };
})();
