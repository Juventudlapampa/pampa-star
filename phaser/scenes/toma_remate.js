/* ============================================================================
   PAMPA STAR · phaser/scenes/toma_remate.js — LA TOMA DEL REMATE (oct 2026)

   Rodri: "agregale cuando va a patear como que se frene o quede suspendido
   el jugador y haya un movimiento de la cámara, como enfocándolo en 3D,
   mientras va subiendo la pierna o bajándola, para darle más épica".

   La toma, de punta a punta (≈1,6 s; el súper tiro ≈2,3 s):
     ENTRADA   corte seco a la pintura; el jugador en el aire, QUIETO. La
               música se va (bajón) y el polvo queda flotando: el tiempo se
               suspendió.
     CARGA     la cámara GIRA alrededor del jugador —la ilustración montada en
               una malla 3D— y se acerca, mientras la pierna SUBE para atrás
               doblando la rodilla (logic/pierna.js). Un riser que crece.
     GOLPE     la pierna baja de golpe. EL CONTACTO es el cuadro en que pasa
               por la pose dibujada: ahí y solo ahí suena la patada, con el
               destello, el congelado y el temblor. La pelota sale disparada.
     FINAL     el pie termina arriba, la cámara se planta, y corte al viaje.

   La pelota es OTRA malla con la misma cámara: así queda pegada al botín
   mientras todo gira, sin calcular proyecciones a mano. En el contacto se
   esconde y sale una pelota 2D desde ese mismo punto de la pantalla.

   No hay dibujos nuevos ni coordenadas inventadas: es la pose "remate" del
   manifest, con los huesos medidos que viven ahí mismo ("pierna").

   Un toque durante la toma adelanta al golpe; otro, la cierra.
   Sin WebGL (o sin huesos en el manifest) la toma no corre y el remate usa
   la viñeta de siempre: puedeTomaDelRemate() lo decide.
   ========================================================================== */
(function () {
  "use strict";
  if (!window.PampaMatch) return;
  var W = 960, H = 540;

  /* L06 (trabas-cine) · LOS PESOS DE LA PIERNA, UNA VEZ. Medido en el
     navegador: abrir la toma costaba ~50 ms en la compu en CADA remate, y 31
     de esos eran PampaPierna.pesos sobre los 13.824 vértices de la malla de
     48x48. Esos pesos dependen solo de la medida de la textura, de la malla y
     de los huesos del manifest: son siempre los mismos, así que se guardan
     acá (no en la escena: no son estado del partido, son una cuenta) y el
     precalentamiento del partido los hace antes (prepararTomaDelRemate). Se
     leen y nunca se escriben (PampaPierna.posar). */
  var PESOS = {};
  function claveDePesos(tw, th, GX, n, pierna) { return [tw, th, GX, n, JSON.stringify(pierna)].join("|"); }
  function pesosDeLaToma(plano, tw, th, B, GX, pierna) {
    var vs = plano.vertices, n = vs.length;
    var ck = claveDePesos(tw, th, GX, n, pierna);
    if (PESOS[ck]) return PESOS[ck];
    var rx = new Float32Array(n), ry = new Float32Array(n);
    for (var i = 0; i < n; i++) { rx[i] = vs[i].u * tw; ry[i] = vs[i].v * th; }
    PESOS[ck] = window.PampaPierna.pesos(rx, ry, B);
    return PESOS[ck];
  }

  /* REVISIÓN DEL LOTE L06 · LOS PESOS, POR TRAMOS. El lote los calculaba
     dentro de prepararTomaDelRemate, que la cola corre de una sola vez: 31 ms
     en la compu (con el ensayo de la malla, una tajada de hasta 61), y en un
     teléfono de gama baja 150 o más, en LIBRE si quien juega elige rápido
     el tempo. Ahora es un trabajo que se parte: dónde cae en la textura cada
     vértice de la malla de la toma (uvDeLaMalla, abajo) y
     PampaPierna.pesosTramo de a TRAMO vértices, mirando el reloj. Al final
     quedan en PESOS con la misma clave que usa pesosDeLaToma, así que la
     toma y su ensayo los encuentran hechos. */
  var TRAMO = 1024;
  /* LOS VÉRTICES SIN ARMAR LA MALLA. La primera versión armaba un
     add.plane de GX x GX para leer sus vértices y lo destruía: medido en el
     navegador, ese paso solo eran 10-20 ms (13.824 vértices con sus caras).
     Lo que hace falta es nada más dónde cae cada vértice en la textura, y
     Phaser 3.80.1 lo arma con una cuenta fija (vendor/phaser.min.js,
     GenerateGridVerts, la que usa Plane.setGridSize sin mosaico): los puntos
     de la grilla van de u0 a u1 y de v0 a v1 en GX pasos, y cada celda da
     seis vértices en este orden: (i,j) (i,j+1) (i+1,j) (i,j+1) (i+1,j+1)
     (i+1,j). Se escribe directo en px de la textura (rx, ry), igual que
     pesosDeLaToma con los vértices de la malla; el navegador comparó las
     dos cuentas, vértice por vértice, con una malla de verdad. */
  function uvDeLaMalla(GX, fr, tw, th) {
    var u0 = fr ? fr.u0 : 0, u1 = fr ? fr.u1 : 1, v0 = fr ? fr.v0 : 0, v1 = fr ? fr.v1 : 1;
    var n = 6 * GX * GX, rx = new Float32Array(n), ry = new Float32Array(n), k = 0;
    var W = u1 - u0, H = v1 - v0;
    function punto(i, j) { rx[k] = (u0 + W * (i / GX)) * tw; ry[k] = (v0 + H * (j / GX)) * th; k++; }
    for (var j = 0; j < GX; j++) {
      for (var i = 0; i < GX; i++) {
        punto(i, j); punto(i, j + 1); punto(i + 1, j);
        punto(i, j + 1); punto(i + 1, j + 1); punto(i + 1, j);
      }
    }
    return { rx: rx, ry: ry, n: n };
  }
  window.PampaUvDeLaMalla = uvDeLaMalla;   // lo compara la verificación (y trabas_cine.test.js)
  Object.assign(window.PampaMatch.prototype, {
    trabajoDePesosDeLaToma: function () {
      if (!this.puedeTomaDelRemate()) return null;
      var self = this, def = this.game.registry.get("poses").poses.remate;
      var key = this.poseKey("remate"), img = this.textures.get(key).getSourceImage();
      var GX = ((this.BAL && this.BAL.toma) || {}).malla || 48;
      var PI = window.PampaPierna, tw = img.width, th = img.height;
      if (!PI.pesosTramo) return null;
      var B = PI.huesos(def.pierna, tw, th);
      var fase = 0, rx = null, ry = null, n = 0, ck = null, W8 = null, i = 0;
      return {
        clave: "toma:pesos", partible: true,
        paso: function (fin, ahora) {
          if (!(self.sys && self.sys.settings && self.sys.settings.status === 5)) return true;
          var reloj = typeof ahora === "function" ? ahora : function () { return 0; };
          if (fase === 0) {
            var uv = uvDeLaMalla(GX, self.textures.get(key).get(), tw, th);
            rx = uv.rx; ry = uv.ry; n = uv.n;
            ck = claveDePesos(tw, th, GX, n, def.pierna);
            if (PESOS[ck]) return true;
            W8 = { hw: new Float32Array(n), kw: new Float32Array(n), largo: 0 };
            fase = 1;
            if (reloj() >= fin) return false;
          }
          while (i < n) {
            var hasta = Math.min(n, i + TRAMO);
            PI.pesosTramo(rx, ry, B, i, hasta, W8);
            i = hasta;
            if (i < n && reloj() >= fin) return false;
          }
          if (!PESOS[ck]) PESOS[ck] = W8;
          rx = ry = null;
          return true;
        }
      };
    },
    /* L06 (trabas-cine): los pesos de la toma, antes (los usa la cola de
       precalentamiento del partido). Una malla igual a la de la toma, sin
       agregarla a la escena, para tener los vértices en el mismo orden.
       Y LA PRIMERA MALLA: medido en el navegador, el primer cuadro de la
       PRIMERA toma de la sesión tardaba 51-56 ms aunque ya no hubiera nada
       que teñir ni que pesar (la segunda y la tercera, 13-14 ms): era la
       primera vez que corría el código de las mallas de Phaser con esa
       textura y esa pierna. Una malla IGUAL a la de la toma (la misma
       textura, con tu pinta si la tenés, y los mismos 48x48), con la pierna
       posada tres veces como en la toma y un poco de polvo, casi
       transparente y fuera de cuadro durante unos cuadros tranquilos, lo
       pone en marcha antes. Medido: con una malla chica de la pose sin
       teñir no alcanzaba (dos de tres primeros remates seguían en 53-56 ms);
       con esta, ver docs/TANDA_1_0.md. */
    prepararTomaDelRemate: function () {
      if (!this.puedeTomaDelRemate()) return false;
      var def = this.game.registry.get("poses").poses.remate;
      var key = this.poseKey("remate");
      var vos = this.st && this.st.mios ? this.st.mios.find(function (j) { return j.esVos; }) : null;
      var keyT = (vos && this.poseHeroeTenida && this.poseHeroeTenida(vos, "remate")) || key;
      /* con tu número la copia es más chica (ALTO_COPIA): los pesos se calculan
         con su tamaño, que es el que va a pedir la toma */
      var img = this.textures.get(keyT).getSourceImage();
      var GX = ((this.BAL && this.BAL.toma) || {}).malla || 48;
      var PI = window.PampaPierna, tw = img.width, th = img.height;
      var B = PI.huesos(def.pierna, tw, th);
      /* la malla de ensayo: la de la toma, casi transparente y fuera de
         cuadro, en la lista de dibujo de la escena (se dibuja de verdad), y
         con la pierna posada como en el primer cuadro de la toma */
      var tibia = this.add.plane(-600, -600, keyT, null, GX, GX).setAlpha(0.01).setDepth(-99999);
      var W8 = pesosDeLaToma(tibia, tw, th, B, GX, def.pierna);
      var vs = tibia.vertices, n = vs.length;
      var rx = new Float32Array(n), ry = new Float32Array(n), px = new Float32Array(n), py = new Float32Array(n);
      for (var i = 0; i < n; i++) { rx[i] = vs[i].u * tw; ry[i] = vs[i].v * th; }
      [0, 0.3, 0.6].forEach(function (t) {
        PI.posar(rx, ry, W8, B, PI.coreografia(t), px, py);
        for (var k = 0; k < n; k++) { vs[k].x = px[k] / tw - 0.5; vs[k].y = 0.5 - py[k] / th; }
      });
      var polvo = this.add.particles(-600, -600, "spark", { lifespan: 100, frequency: 50 }).setAlpha(0.01);
      this.time.delayedCall(80, function () { tibia.destroy(); polvo.destroy(); });
      return true;
    },

    puedeTomaDelRemate: function () {
      if (!window.PampaPierna || !window.Phaser) return false;
      /* L11: en MOVIMIENTO SUAVE la toma gira 63° (82° en el súper tiro): vuelve la viñeta */
      if (this.movimientoSuave()) return false;
      if (this.FLAGS && this.FLAGS.toma_remate === false) return false;
      var r = this.sys && this.sys.renderer;
      if (!r || r.type !== Phaser.WEBGL || !this.add.plane) return false;
      var man = this.game.registry.get("poses");
      var def = man && man.poses && man.poses.remate;
      return !!(def && def.pierna && this.poseKey && this.poseKey("remate"));
    },

    /* cfg: { j, especial, etiqueta, titulo, sub, siluetas, alFinal } */
    tomaDelRemate: function (cfg) {
      var self = this, PI = window.PampaPierna, FE = window.PampaFeel;
      var man = this.game.registry.get("poses"), def = man.poses.remate;
      var TB = (this.BAL && this.BAL.toma) || {};
      var especial = !!cfg.especial;
      var T = this.msV(especial ? (TB.especial_ms || 2300) : (TB.ms || 1650));

      /* --- el corte a la toma --- */
      this.estado = "ESCENA";
      if (window.PampaTribunaUI) window.PampaTribunaUI.callar(this);
      this.quitarDuelo(); this.limpiarMenu();
      this.mundoLayer.setVisible(false); this.hudLayer.setVisible(false);
      this.cineLayer.setVisible(true);
      this.uiCam.setZoom(1); this.uiCam.centerOn(W / 2, H / 2);
      this.limpiarContenido();
      this.cineBG.clear();
      var pintado = !!(this.fondoCine && (especial
        ? this.fondoCine("golpe", { bando: "oro", cx: 0.42, cy: 0.5 })
        : this.fondoCine("escena", {})));
      if (!pintado) { this.cineBG.fillStyle(0x0b1c2a, 1); this.cineBG.fillRect(0, 0, W, H); }
      this.cineLabel.setText(cfg.etiqueta || "· EL REMATE ·");
      var fondo = this.cineFondo && this.cineFondo.visible ? this.cineFondo : null;
      var fondoX = fondo ? fondo.x : 0;
      if (fondo) fondo.setScale(fondo.scaleX * 1.06);

      /* --- la ilustración en la malla --- */
      var key = this.poseKey("remate");
      if (window.PampaHaloAsegurar) window.PampaHaloAsegurar(key);
      if (cfg.j && cfg.j.esVos && this.poseHeroeTenida) key = this.poseHeroeTenida(cfg.j, "remate") || key;
      var img = this.textures.get(key).getSourceImage();
      var tw = img.width, th = img.height;
      var B = PI.huesos(def.pierna, tw, th);
      var GX = TB.malla || 48;
      var plano = this.add.plane(W * 0.42, H * 0.47, key, null, GX, GX);
      plano.ignoreDirtyCache = true;
      /* LA CÁMARA DE LA MALLA. Phaser ubica la cámara de cada Plane según el
         alto de SU textura (setViewHeight): con eso, 1 unidad de modelo mide
         en pantalla lo que mide la textura de alto. La pelota es otra malla
         con otra textura (128 px): si no se le da LA MISMA cámara que a la
         pose, proyecta ocho veces más chica y en otro lugar (visto en la
         primera prueba: una pelotita en la cadera). Las dos usan th. */
      plano.setViewHeight(th);
      var PX = th, ALTO = especial ? (TB.alto_especial || 420) : (TB.alto || 400);
      var sy0 = ALTO / PX, sx0 = sy0 * (tw / th);
      plano.modelScale.x = sx0; plano.modelScale.y = sy0;
      var vs = plano.vertices, n = vs.length;
      var rx = new Float32Array(n), ry = new Float32Array(n), px = new Float32Array(n), py = new Float32Array(n);
      for (var i = 0; i < n; i++) { rx[i] = vs[i].u * tw; ry[i] = vs[i].v * th; }
      var W8 = pesosDeLaToma(plano, tw, th, B, GX, def.pierna);   // L06: calculados una vez
      this.cineContent.add(plano);

      /* --- la pelota: otra malla, misma cámara, pegada al botín --- */
      var pel = def.pelota || { x: 0.884, y: 0.737, r: 0.126 };
      var pelPx = [pel.x * tw, pel.y * th], pelR = pel.r * th;
      var TP = this.texPelota ? this.texPelota(pelR * 2 * sy0) : { key: "ball", esc: 1 };
      var bola = this.add.plane(plano.x, plano.y, TP.key, null, 1, 1);
      bola.ignoreDirtyCache = true;
      bola.setViewHeight(th);
      bola.modelScale.x = sx0; bola.modelScale.y = sy0;
      this.cineContent.add(bola);
      var ponerBola = function (cx, cy, giro) {
        /* el cuadrado de la pelota, en el mismo espacio de modelo que la
           pose; girando despacio (el tiempo está suspendido, no muerto) */
        var bv = bola.vertices, c = Math.cos(giro || 0), sn = Math.sin(giro || 0);
        for (var k = 0; k < bv.length; k++) {
          var ox = (bv[k].u - 0.5) * 2 * pelR, oy = (bv[k].v - 0.5) * 2 * pelR;
          var x = cx + ox * c - oy * sn, y = cy + ox * sn + oy * c;
          bv[k].x = x / tw - 0.5; bv[k].y = 0.5 - y / th;
        }
      };

      /* --- lo que flota: el polvo quieto del tiempo suspendido --- */
      var polvo = this.add.particles(0, 0, "spark", {
        x: { min: 120, max: 840 }, y: { min: 80, max: 470 }, lifespan: 2200,
        speed: { min: 4, max: 14 }, scale: { start: 0.5, end: 0.2 }, alpha: { start: 0.55, end: 0 },
        frequency: 70, tint: especial ? 0xffd84d : 0xf6efdc
      });
      this.cineContent.add(polvo);
      /* el velo: la escena se oscurece en la carga y se abre con el golpe */
      var velo = this.add.rectangle(W / 2, H / 2, W, H, 0x050a12, 0).setDepth(1);
      this.cineContent.add(velo);
      this.cineContent.bringToTop(plano); this.cineContent.bringToTop(bola);
      if (cfg.siluetas) {
        var tS = this.add.text(W - 16, 40, "entre vos y el arco: " + cfg.siluetas + " + el arquero", { fontFamily: window.PF.texto, fontSize: "13px", color: "#f6efdc", backgroundColor: "#0a1f13cc", padding: { x: 6, y: 3 } }).setOrigin(1, 0);
        (this.cineInfo || this.cineContent).add(tS);
      }
      if (especial) {
        this.lineasVelocidad(W * 0.42, H * 0.5, 1.4, 0xffd84d);
        if (cfg.titulo !== "") this.punch(cfg.titulo || "¡SÚPER TIRO!", cfg.sub || "", 0xffd84d);
      }

      /* --- el sonido: la música se va y un riser llega justo al golpe --- */
      var co0 = PI.coreografia(0);
      var tGolpe = T * co0.contacto;
      this.musicaDuck(T + 300);
      var snd = this.SFX;
      if (snd) {
        snd.whoosh && snd.whoosh();
        this.time.delayedCall(Math.round(T * 0.12), function () {
          if (est.cerrado) return;
          snd.riser && snd.riser(Math.max(0.3, (tGolpe - T * 0.12) / 1000));
        });
      }

      /* --- la toma corre por un contador (el mismo reloj que todo, ver
             scenes/reloj.js): el progreso maneja pierna, cámara y velo --- */
      var est = { t: 0, contacto: false, cerrado: false, saltada: false };
      var aplicar = function (t) {
        est.t = t;
        var co = PI.coreografia(t);
        PI.posar(rx, ry, W8, B, co, px, py);
        for (var k = 0; k < n; k++) { vs[k].x = px[k] / tw - 0.5; vs[k].y = 0.5 - py[k] / th; }
        var bp = PI.puntoDelPie(pelPx, B, co);
        /* antes del contacto la pelota espera en el piso, donde la va a
           encontrar el pie (no viaja con la pierna hacia atrás) */
        if (!est.contacto) ponerBola(pelPx[0], pelPx[1], t * 1.4); else ponerBola(bp[0], bp[1], t * 1.4);
        var orbit = especial ? 1.3 : 1;
        [plano, bola].forEach(function (m) {
          m.modelRotation.y = co.orbitaY * orbit;
          m.modelRotation.x = co.orbitaX;
          m.modelRotation.z = co.inclinacion;
          m.modelScale.x = sx0 * co.escala; m.modelScale.y = sy0 * co.escala;
        });
        /* el fondo se corre al revés que la cámara: es lo que vende el giro */
        if (fondo) fondo.x = fondoX - co.orbitaY * orbit * 46;
        velo.setAlpha(est.contacto ? 0 : 0.28 * PI.suave(0.05, co0.contacto, t));
        if (!est.contacto && t >= co.contacto) contacto();
      };

      /* --- EL CONTACTO --- */
      var contacto = function () {
        if (est.contacto) return; est.contacto = true;
        /* 20/oct: el remate común también con el golpe fuerte (pedido de
           Rodri: "sonido épico"); el especial se distingue por el flash, el
           temblor y el hitstop */
        snd && snd.kickFuerte();
        if (especial) self.patadaEpica();
        self.destello(self.uiCam, especial ? 140 : 90, 255, 255, 235);
        self.sacudir(self.uiCam, especial ? 300 : 200, especial ? 0.014 : 0.009);
        if (FE && FE.hitstop) FE.hitstop(self, "fuerte", especial ? 3 : 2);
        /* la pelota sale de donde está en la pantalla (su malla ya proyectada) */
        var bv = bola.vertices, sx = 0, sy = 0, cnt = 0;
        for (var k = 0; k < bv.length; k++) { if (bv[k].tx != null) { sx += bv[k].tx; sy += bv[k].ty; cnt++; } }
        var bx = cnt ? sx / cnt : plano.x + 150, by = cnt ? sy / cnt : plano.y + 100;
        bola.setVisible(false);
        var vuela = self.add.sprite(bx, by, TP.key).setScale(TP.esc * 1.1);
        self.cineContent.add(vuela);
        self.tweens.add({ targets: vuela, x: W + 160, y: by - 150, scale: TP.esc * 2.6, angle: 540,
          duration: Math.round(T * 0.2), ease: "Quad.easeIn" });
        self.lineasVelocidad(bx, by, especial ? 1.8 : 1.3, especial ? 0xffd84d : 0xf6efdc);
        if (self.burst) self.burst(bx, by);
        if (!especial) self.punch(cfg.titulo || "¡LE PEGÁS!", cfg.sub || "", 0xffd84d);
      };

      var cerrar = function () {
        if (est.cerrado) return; est.cerrado = true;
        self._escSkip = null;
        if (contador) contador.stop();
        if (polvo && polvo.stop) polvo.stop();
        if (fondo) { fondo.x = fondoX; fondo.setScale(fondo.scaleX / 1.06); }
        self.respirar && self.respirar();
        /* corte seco: un instante de negro y al viaje */
        self.cineBig.setAlpha(0); self.cineSub.setAlpha(0);
        self.cineBlack.setAlpha(self.alfaNegro());
        self.time.delayedCall(60, function () {
          self.cineBlack.setAlpha(0);
          plano.destroy(); bola.destroy();
          self.limpiarContenido();
          if (cfg.alFinal) cfg.alFinal();
        });
      };

      var contador = this.tweens.addCounter({
        from: 0, to: 1, duration: T, ease: "Linear",
        onUpdate: function (tw) { if (!est.cerrado) aplicar(tw.getValue()); },
        onComplete: function () { aplicar(1); self.time.delayedCall(Math.round(T * 0.08), cerrar); }
      });
      aplicar(0);

      /* un toque: al golpe. Otro: afuera. */
      this._escSkip = function () {
        if (!est.contacto) {
          contador.stop();
          var co = PI.coreografia(0);
          aplicar(co.contacto + 0.001);
          var fin = co.contacto + 0.001;
          self.tweens.addCounter({ from: fin, to: 1, duration: Math.round(T * (1 - fin) * 0.5),
            onUpdate: function (tw) { if (!est.cerrado) aplicar(tw.getValue()); },
            onComplete: function () { cerrar(); } });
        } else cerrar();
      };
      return T;
    }
  });
})();
