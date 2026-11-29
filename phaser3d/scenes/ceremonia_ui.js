/* ============================================================================
   PAMPA STAR · phaser/scenes/ceremonia_ui.js — EL FINAL DE LA CARRERA, EN PANTALLA

   Pedido de Rodri (25/oct): "ganar el Mundial es una línea chica y un botón
   que te lo hace jugar de nuevo, y los ascensos no tienen escena". Cuatro
   vistas del Master, con el arte que ya existe y sin dibujar nada nuevo:

     vistaCeremonia   el título con ascenso, el descenso, la gloria del
                      Mundial y el título defendido como leyenda. Tres cortes
                      secos (pose quieta): el titular sobre la tribuna, tu
                      pose con el relator, y la tribuna con la lista de lo que
                      cambia. Un toque o ENTER saltea al último corte.
     vistaCierre      después del Mundial, Nito Carrizo te vuelve a sentar en
                      la radio de la tarde y cita lo que contestaste la
                      primera vez.
     vistaTuCarrera   de dónde saliste, por dónde pasaste, goles y títulos.
     vistaCreditos    los créditos de la página y del README, y la elección:
                      SEGUIR COMO LEYENDA o NUEVA CARRERA.

   Las decisiones están en logic/final.js; los textos, en data/final.json;
   las perillas, en balance.final y flags.carrera_final.
   ========================================================================== */
(function () {
  "use strict";
  if (!window.PampaMasterScene) return;
  var F = function () { return window.PampaFinal; };
  var CREMA = "#f6efdc", ORO = "#ffd84d", OSCURO = "#0a1f13", VERDE = "#7ee08a";

  var VISTAS = {
    /* los marcadores de los textos de data/final.json para esta temporada */
    datosDeCeremonia: function (v) {
      var fin = this.game.registry.get("final") || {};
      var nom = function (id) {
        return (fin.divisiones && fin.divisiones[id]) || { n: id, de: "de " + id, en: "en " + id, a: "a " + id };
      };
      var d = nom(this.save.temporada.division), p = nom(v.proximaDivision);
      var def = ((this.save.leyenda || {}).defendidos | 0) + (v.defendido ? 1 : 0);
      return {
        club: window.PampaCapitulos ? window.PampaCapitulos.equipoDe(this.save, this.save.temporada.division) : this.save.club, pueblo: this.save.pueblo || "La Pampa", posicion: v.posicion,
        titulos: F().titulosTexto((this.save.titulos || []).length),
        defendidos: def, defendidos_texto: def === 1 ? "1 título defendido" : def + " títulos defendidos",
        div: d.n, div_de: d.de, div_en: d.en, div_a: d.a,
        prox: p.n, prox_de: p.de, prox_en: p.en, prox_a: p.a,
        grande: ((this.game.registry.get("final") || {}).historia || {}).grande || "",
        seleccion: ((this.game.registry.get("final") || {}).historia || {}).seleccion || ""
      };
    },

    /* lo que dice la lista de la ceremonia: qué cambia y qué se destraba */
    listaDeCeremonia: function (tipo, v, C, datos) {
      var Fi = F(), divs = this.Ma.DIVISIONES;
      if (tipo === "titulo" || tipo === "descenso") {
        var items = Fi.cambiosDeDivision(divs, this.save.temporada.division, v.proximaDivision);
        if (tipo === "titulo") {
          var antes = this.nivelDeLaCarrera();
          var despues = Math.max(antes, this.Ma.nivelDeDivision(v.proximaDivision));
          items = items.concat(Fi.desbloqueosDe(antes, despues, this.game.registry.get("megacosas"), this.game.registry.get("balance")));
        } else items.push({ marca: "■", texto: Fi.poner(C.conservas, datos) });
        return items;
      }
      return [{ marca: "▶", texto: Fi.poner(C.sigue, datos) }];
    },

    /* el arte de la ceremonia que todavía no está: las poses pedidas, la
       tribuna y la hinchada. Lo encola y devuelve cuántas; el que llama hace
       load.start. La usan la ceremonia y la tabla de la última fecha */
    pedirArteDeCeremonia: function (poses) {
      var self = this, man = this.game.registry.get("poses") || {};
      var base = man.base || "assets/poses/";
      var faltan = 0;
      var pedir = function (clave, ruta) {
        if (self.textures.exists(clave) || !ruta) return;
        self.load.image(clave, "../" + ruta);
        faltan++;
      };
      poses.forEach(function (id) {
        var pz = man.poses && man.poses[id];
        pedir("pose_" + id, pz && pz.archivo ? base + pz.archivo : null);
      });
      var tr = man.fondos && man.fondos.tribuna;
      pedir("fondo_tribuna", tr && tr.archivo ? base + tr.archivo : null);
      var H = man.hinchada;
      if (H && Array.isArray(H.siluetas)) H.siluetas.forEach(function (s) { pedir("pose_" + s.id, (H.base || base) + s.archivo); });
      return faltan;
    },

    /* ══════════════════════════════════════════════════════════════════════
       LA CEREMONIA. La tabla de la última fecha ya pidió su arte; después de
       un partido está todo (el partido baja las poses y la tribuna).
       5/nov, cuarta auditoría: si falta algo (se recargó la página con la
       temporada terminada) la ceremonia ya no espera con "..." sobre el
       fondo: se arma enseguida y la tribuna y tu pose entran al llegar. */
    vistaCeremonia: function (v) {
      var self = this, Fi = F();
      var fin = this.game.registry.get("final");
      var tipo = Fi.ceremoniaDe(v), C = fin.ceremonias[tipo];
      /* 5/nov, cuarta auditoría: el título del Regional cobra la promesa del
         capítulo de la prueba y el del Nacional no sube tu equipo al Mundial */
      var propia = tipo === "titulo" && fin.historia && fin.historia.ceremonia && fin.historia.ceremonia[this.save.temporada.division];
      if (propia) C = Object.assign({}, C, { bajada: propia.bajada, dice: propia.dice });
      var poses = [C.pose];
      /* y el capítulo que abre SEGUIR: su pose y el fondo de la localidad (scenes/capitulo_ui.js) */
      var cap = tipo === "titulo" && fin.historia && fin.historia.capitulos && fin.historia.capitulos[v.proximaDivision];
      if (cap && cap.pose) poses.push(cap.pose);
      var faltan = this.pedirArteDeCeremonia(poses);
      if (cap && !this.textures.exists("i_pueblo")) { this.load.image("i_pueblo", "../assets/ui/fondo_pueblo.webp"); faltan++; }
      this.pedirMusica(tipo === "descenso" ? "derrota" : "hype");
      var rellenar = this.vistaCeremoniaArmada(v, tipo, C);
      if (!faltan) return;
      this.load.once("complete", rellenar);
      this.load.start();
    },

    vistaCeremoniaArmada: function (v, tipo, C) {
      var self = this, Fi = F();
      var W = this.scale.width, H = this.scale.height;
      var bal = this.game.registry.get("balance") || {};
      var ms = ((bal.final || {}).plano_ms) || 1500;
      var datos = this.datosDeCeremonia(v);
      var festejo = tipo !== "descenso";
      this.vaciarVista();
      /* atrás no cierra la temporada: vuelve a la tabla, que la cierra con NUEVA TEMPORADA */
      this._atrasVista = function () {
        if (k < cortes.length) { saltar(); return; }
        self.save.ceremoniaVista = self.save.temporadaN;
        self.guardar();
        self.scene.restart();
      };
      this.fondoDeEstilo("master.vistaCeremoniaArmada");
      var vuelta = Fi.vueltaDeCeremonia(this.save, tipo);
      var elegir = function (lista) { return lista && lista.length ? lista[vuelta % lista.length] : null; };

      /* fondo: la tribuna a lo ancho, la hinchada abajo y un velo para leer.
         Van por debajo de todo (profundidad negativa): si llegan tarde, entran
         detrás de lo que ya está */
      var conTribuna = false, tarde = false;
      /* 7/nov: lo que llega tarde entra con un fundido corto, el de volver de
         una pantalla (piel.transicion.entrada_ms); con MOVIMIENTO SUAVE, corte */
      var entrar = function (objs) {
        if (!tarde || self.game.registry.get("movimiento") === "suave") return;
        objs.forEach(function (o) { o.setAlpha(0); });
        self.tweens.add({ targets: objs, alpha: 1, duration: bal.piel.transicion.entrada_ms, ease: "Sine.easeOut" });
      };
      var ponerTribuna = function () {
        if (conTribuna || !self.textures.exists("fondo_tribuna")) return;
        conTribuna = true;
        var fondo = self.add.image(W / 2, H / 2, "fondo_tribuna").setDepth(-5), nuevos = [fondo];
        fondo.setScale(Math.max(W / fondo.width, H / fondo.height));
        var man = self.game.registry.get("poses") || {};
        var sil = ((man.hinchada || {}).siluetas || []).filter(function (s) { return self.textures.exists("pose_" + s.id); });
        var cuantas = festejo ? 6 : 2;
        for (var h = 0; h < Math.min(cuantas, sil.length * 2); h++) {
          var s = sil[(h + vuelta) % sil.length];
          var im = self.add.image(70 + h * ((W - 140) / Math.max(1, cuantas - 1)), H + 10, "pose_" + s.id).setOrigin(0.5, 1).setDepth(-4);
          im.setScale(150 / im.height);
          if (h % 2) im.setFlipX(true);
          nuevos.push(im);
        }
        nuevos.push(self.add.rectangle(0, 0, W, H, 0x06120b, festejo ? 0.5 : 0.7).setOrigin(0, 0).setDepth(-3));
        entrar(nuevos);
      };
      ponerTribuna();

      var rotulo = this.add.text(W - 16, 14, C.rotulo, { fontFamily: window.PF.texto, fontSize: "13px", color: CREMA, backgroundColor: "#0a1f13cc", padding: { x: 6, y: 3 } }).setOrigin(1, 0);
      var fin = this.game.registry.get("final");
      var cortes = [], k = 0, ev = null, botonSeguir = null, finGlobo = 0, finNumeros = 0, conPose = false;
      var ponerPose = function () {
        var clave = self.poseConTuPinta(C.pose);
        if (conPose || !clave) return;
        conPose = true;
        var p = self.add.image(160, H - 6, clave).setOrigin(0.5, 1);
        p.setScale(360 / p.height);
        entrar([p]);
        /* PLAN_VIERNES: una jugadora sin su ilustración ve la de siempre con aviso */
        var G = window.PampaGenero, gen = self.game.registry.get("genero"), base = "pose_" + C.pose;
        if (G.generoDe(gen) === "jugadora" && G.claveDeVos(base, gen, function (x) { return self.textures.exists(x); }) === base) {
          self.add.text(160, H - 12, fin.aviso_jugadora, { fontFamily: window.PF.texto, fontSize: "13px", color: ORO, align: "center",
            wordWrap: { width: 280 }, backgroundColor: "#0a1f13e6", padding: { x: 8, y: 5 } }).setOrigin(0.5, 1);
        }
      };
      var seguir = function () {
        if (k < cortes.length) { saltar(); return; }
        /* 5/nov, cuarta auditoría: entre la ceremonia y el capítulo la tabla
           repetía "¡CAMPEÓN! SUBÍS A..." con NUEVA TEMPORADA, un clic sin nada
           nuevo. SEGUIR cierra la temporada como ese botón y abre lo que sigue */
        if (tipo === "gloria") {
          self.save.ceremoniaVista = self.save.temporadaN;
          self.guardar();
          self.vistaCierre(v);
          return;
        }
        Fi.cerrarTemporada(self.T, self.save, v, self.Ma.DIVISIONES, { crear: function (d, n) { return self.temporadaNueva(d, n); } });
        self.guardar();
        self.scene.restart();
      };
      var siguiente = function () {
        if (k >= cortes.length) return;
        cortes[k++]();
        if (k < cortes.length) ev = self.time.delayedCall(ms, siguiente);
      };
      var saltar = function () {
        if (ev) { ev.remove(false); ev = null; }
        while (k < cortes.length) cortes[k++]();
      };

      /* CORTE 1 · el titular */
      cortes.push(function () {
        var t1 = self.add.text(W / 2, 74, Fi.poner(C.titular, datos).toUpperCase(), {
          fontFamily: window.PF.display, fontSize: "34px", color: festejo ? ORO : "#f0b0a8",
          stroke: OSCURO, strokeThickness: 6, align: "center"
        }).setOrigin(0.5);
        if (t1.width > W - 40) t1.setScale((W - 40) / t1.width);
        self.add.text(W / 2, 122, Fi.poner(C.bajada, datos).toUpperCase(), {
          fontFamily: window.PF.texto, fontSize: "19px", fontStyle: "bold", color: CREMA,
          stroke: OSCURO, strokeThickness: 4
        }).setOrigin(0.5);
        /* el número de la temporada, con tus goles si se anotaron */
        var N = fin.numeros, f = Fi.filaDeTemporada(self.T, self.save, v);
        var dato = Fi.poner(N.texto, f);
        if (f.golesTuyos === 1) dato += " " + N.tuyo;
        else if (f.golesTuyos > 1) dato += " " + Fi.poner(N.tuyos, { goles: f.golesTuyos });
        var tN = self.add.text(W / 2, 140, dato, {
          fontFamily: window.PF.texto, fontSize: "15px", color: CREMA, backgroundColor: "#0a1f13cc", padding: { x: 6, y: 2 },
          align: "center", wordWrap: { width: W - 80 }
        }).setOrigin(0.5, 0);
        finNumeros = Math.ceil(tN.getBounds().bottom);
        if (festejo) self.destello(self.cameras.main, 70, 255, 255, 255);
      });

      /* CORTE 2 · tu pose y el relator */
      cortes.push(function () {
        ponerPose();
        var REL = self.game.registry.get("relatos") || {};
        var rel = (REL.relatores || []).filter(function (r) { return r.id === C.relator; })[0];
        var dice = Fi.poner(elegir(C.dice) || "", datos);
        var xg = 330, yg = Math.max(166, finNumeros + 10);
        if (rel && self.textures.exists("relatores")) {
          var marco = self.add.graphics();
          marco.fillStyle(0x0e2a1a, 1); marco.fillRect(xg - 2, yg - 2, 72, 72);
          self.caraDeRelator(xg + 34, yg + 34, 68, rel.id);
          marco.lineStyle(3, 0xf5c400, 1); marco.strokeRect(xg - 2, yg - 2, 72, 72);
        }
        var bx = xg + 86, bw = W - 24 - bx;
        var txt = self.add.text(bx + 14, yg + 26, dice, { fontFamily: window.PF.texto, fontSize: "17px", color: OSCURO, wordWrap: { width: bw - 28 }, lineSpacing: 2 });
        var quien = self.add.text(bx + 14, yg + 6, rel ? rel.nombre.toUpperCase() : "EL RELATOR", { fontFamily: window.PF.texto, fontSize: "13px", fontStyle: "bold", color: "#365a41" }).setDepth(1);
        /* en el teléfono el nombre crece: la frase baja a dejarlo libre */
        txt.y = Math.max(txt.y, Math.ceil(quien.getBounds().bottom) - 2);
        var alto = Math.max(72, txt.y - (yg + 26) + txt.height + 36);
        finGlobo = yg - 2 + alto;
        var globo = self.add.graphics();
        globo.fillStyle(0xf6efdc, 0.97); globo.fillRoundedRect(bx, yg - 2, bw, alto, 6);
        globo.fillTriangle(bx + 1, yg + 22, bx + 1, yg + 42, bx - 14, yg + 32);
        globo.lineStyle(3, 0x0a1f13, 1); globo.strokeRoundedRect(bx, yg - 2, bw, alto, 6);
        txt.setDepth(1);
      });

      /* CORTE 3 · la tribuna, la lista y SEGUIR */
      cortes.push(function () {
        var trib = self.game.registry.get("tribuna") || {};
        var nombres = {};
        (trib.personajes || []).forEach(function (p) { nombres[p.id] = p.nombre; });
        var y = 262;
        /* EL TELÉFONO LEGIBLE (25/oct): con la letra grande el globo del
           relator crece y cada renglón de la tribuna puede ir en dos. Lo de
           abajo queda en su lugar o baja lo justo para no pisar lo de arriba
           (en la PC entra y nada se mueve); la cara va con su renglón */
        var dichos = (elegir(C.tribuna) || []).map(function (d, i) {
          /* quién habla, por el nombre y la cara. Sin el ▲ y el ▼ de la
             franja del partido: acá esos signos dicen subir y bajar */
          return self.add.text(368, y + i * 34, (nombres[d.quien] || d.quien).toUpperCase() + ": " + d.texto, {
            fontFamily: window.PF.texto, fontSize: "16px", color: CREMA, backgroundColor: "#0a1f13cc", padding: { x: 6, y: 3 },
            wordWrap: { width: W - 392 }
          }).setOrigin(0, 0.5);
        });
        if (dichos.length) {
          var baja = Math.max(0, finGlobo + 2 - dichos[0].getBounds().y);
          dichos.forEach(function (t) { t.y += baja; });
        }
        var finDichos = window.PampaPiel.apilarSiPisa(dichos, 4);
        (elegir(C.tribuna) || []).forEach(function (d, i) {
          var yy = dichos[i].y;
          var clave = "personaje_" + d.quien;
          if (self.textures.exists(clave)) {
            var R = 14, im = self.add.image(346, yy, clave);
            im.setScale((R * 2.2) / im.height);
            var mk = self.make.graphics({ x: 0, y: 0, add: false });
            mk.fillStyle(0xffffff); mk.fillCircle(346, yy, R);
            im.setMask(mk.createGeometryMask());
          }
        });
        var items = self.listaDeCeremonia(tipo, v, C, datos);
        var yl = Math.max(340, Math.ceil(finDichos + 14)), paso = items.length > 4 ? 21 : 26;
        var caja = self.add.rectangle(330, yl - 8, W - 354, 30 + items.length * paso, 0x0a1f13, 0.88).setOrigin(0, 0).setStrokeStyle(2, 0xf5c400, 0.9);
        var renglones = [self.add.text(346, yl, Fi.poner(C.lista, datos).toUpperCase(), { fontFamily: window.PF.texto, fontSize: "15px", fontStyle: "bold", color: ORO })];
        items.forEach(function (it, i) {
          renglones.push(self.add.text(346, yl + 24 + i * paso, it.marca + " " + it.texto, { fontFamily: window.PF.texto, fontSize: "16px", color: CREMA, wordWrap: { width: W - 390 } }));
        });
        var finLista = window.PampaPiel.apilarSiPisa(renglones, 2) + 4;
        if (finLista > yl - 8 + caja.height) caja.setSize(caja.width, finLista - (yl - 8));
        botonSeguir = self.boton(W - 190, H - 34, 320, tipo === "gloria" ? "▶ A LA RADIO" : "▶ SEGUIR", festejo ? 0xffd84d : 0x7ee08a, seguir);
        if (self.grupoFoco) self.grupoFoco([{ obj: botonSeguir, cb: seguir }], { inicial: 0, volver: self._atrasVista });
        if (self.vestirPendientes) self.vestirPendientes();
      });

      /* un toque en cualquier lado (o ENTER) saltea al último corte */
      var zona = this.add.zone(0, 0, W, H).setOrigin(0, 0).setInteractive();
      zona.setDepth(-2);
      zona.on("pointerdown", function (p, x, y, e) { if (e && e.stopPropagation) e.stopPropagation(); if (k < cortes.length) saltar(); });
      this.atajo("ENTER", function () { if (k < cortes.length) saltar(); });
      this.atajo("SPACE", function () { if (k < cortes.length) saltar(); });
      siguiente();
      /* lo que llega tarde vale mientras esta ceremonia siga a la vista */
      return function () {
        if (!rotulo.scene) return;
        tarde = true;
        ponerTribuna();
        if (k >= 2) ponerPose();
      };
    },

    /* ══════════════════════════════════════════════════════════════════════
       LA SEGUNDA ENTREVISTA. Los mismos dos retratos y el mismo globo de la
       primera (globosDeLaEntrevista), una voz por vez. Un toque, ENTER o
       SEGUIR completan la frase o pasan a la siguiente. */
    vistaCierre: function (v) {
      var self = this, Fi = F();
      var W = this.scale.width, H = this.scale.height;
      var fin = this.game.registry.get("final"), E = this.game.registry.get("entrevista") || {};
      var vida = this.game.registry.get("vida") || {};
      this.vaciarVista();
      this._atrasVista = function () { self.scene.restart(); };
      this.fondoDeEstilo("master.vistaCierre");
      this.pedirMusica("espera");
      var lineas = Fi.segundaEntrevista(this.save, vida.origen, E, fin.cierre, v, fin.historia);
      this.add.text(W / 2, 34, fin.cierre.rotulo, { fontFamily: window.PF.display, fontSize: "13px", color: ORO }).setOrigin(0.5);
      var voces = this.globosDeLaEntrevista(E);
      /* LA LIBRETITA: lo que contestaste la primera vez, a la vista mientras
         Nito lo lee. El renglón del que se habla lleva ► (forma, no color) */
      var el = this.save.origen && this.save.origen.elecciones;
      var renglones = [], cajaLib = null, tituloLib = null;
      if (lineas.some(function (l) { return l.ref != null; })) {
        cajaLib = this.add.rectangle(W / 2, 236, 820, 156, 0x0a1f13, 0.86).setOrigin(0.5, 0).setStrokeStyle(2, 0xf5c400, 0.9);
        tituloLib = this.add.text(W / 2 - 394, 248, "LA LIBRETITA DE NITO · LA PRIMERA ENTREVISTA", { fontFamily: window.PF.texto, fontSize: "13px", color: "#f6c11d" });
        (vida.origen || []).forEach(function (p, k) {
          var qe = E.preguntas && E.preguntas[p.id];
          if (!qe || !qe.respuestas || !el) return;
          renglones[k] = self.add.text(W / 2 - 394, 274 + k * 38, "  " + p.pregunta + "  «" + qe.respuestas[el[k]] + "»", {
            fontFamily: window.PF.texto, fontSize: "15px", color: CREMA, wordWrap: { width: 780 } });
        });
      }
      /* en el teléfono una respuesta larga va en dos renglones (y el marcado,
         en negrita, puede ocupar uno más): cada uno baja lo justo para no
         pisar al de arriba y la caja crece con ellos; en la PC no se mueve */
      var acomodarLibretita = function () {
        if (!cajaLib) return;
        renglones.forEach(function (r, k) { if (r) r.y = 274 + k * 38; });
        var fondo = window.PampaPiel.apilarSiPisa([tituloLib].concat(renglones), 4);
        cajaLib.setSize(cajaLib.width, Math.max(156, Math.ceil(fondo) + 10 - 236));
      };
      var i = 0;
      var cuenta = this.add.text(W / 2, H - 92, "", { fontFamily: window.PF.texto, fontSize: "13px", color: CREMA }).setOrigin(0.5);
      var mostrar = function () {
        cuenta.setText((i + 1) + " de " + lineas.length);
        renglones.forEach(function (r, k) {
          if (!r) return;
          var hoy = lineas[i].ref === k;
          r.setText((hoy ? "► " : "  ") + r.text.slice(2));
          r.setColor(hoy ? ORO : CREMA);
          r.setFontStyle(hoy ? "bold" : "normal");
        });
        acomodarLibretita();
        voces.decir(lineas[i].quien, lineas[i].texto, null);
      };
      var seguir = function () {
        if (self.completarEscritura()) return;
        if (i < lineas.length - 1) { i++; mostrar(); return; }
        self.vistaTuCarrera(v);
      };
      var zona = this.add.zone(0, 0, W, H).setOrigin(0, 0).setInteractive();
      zona.setDepth(-2);
      zona.on("pointerdown", function (p, x, y, e) { if (e && e.stopPropagation) e.stopPropagation(); seguir(); });
      var b = this.boton(W / 2, H - 50, 300, "▸ SEGUIR", 0xffd84d, seguir);
      if (this.grupoFoco) this.grupoFoco([{ obj: b, cb: seguir }], { inicial: 0 });
      mostrar();
    },

    /* ══════════════════════════════════════════════════════════════════════
       TU CARRERA. Lo que el save tiene anotado; lo que no, se dice que no. */
    vistaTuCarrera: function (v) {
      var self = this, Fi = F();
      var W = this.scale.width, H = this.scale.height;
      this.vaciarVista();
      this._atrasVista = function () { self.scene.restart(); };
      this.fondoDeEstilo("master.vistaTuCarrera");
      this.pedirMusica("opening");
      var r = Fi.tuCarrera(this.T, this.save, this.Ma.DIVISIONES, v, this.game.registry.get("final"));
      this.add.text(W / 2, 30, "TU CARRERA", { fontFamily: window.PF.display, fontSize: "19px", color: ORO }).setOrigin(0.5);
      /* de dónde saliste: la localidad y dónde aprendiste, con el rótulo corto
         de la entrevista. Sin comillas (revisión del 25/oct): la cita palabra
         por palabra es la de Nito, y dos citas distintas no cerraban */
      var vida = this.game.registry.get("vida") || {};
      var el = this.save.origen && this.save.origen.elecciones;
      var donde = el && vida.origen && vida.origen[0] && vida.origen[0].opciones[el[0]];
      var cab = this.add.text(W / 2, 50, r.club + (donde ? " · aprendiste: " + donde.corto : ""), {
        fontFamily: window.PF.texto, fontSize: "15px", color: CREMA }).setOrigin(0.5, 0);
      /* 5/nov, cuarta auditoría: los capítulos que viviste, lo que emociona,
         van antes que los números, uno por renglón */
      var yC = Math.ceil(cab.getBounds().bottom) + 10;
      if (r.capitulos.length) {
        var caps = this.add.text(W / 2, yC, r.capitulos.join("\n"), { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA, align: "center", lineSpacing: 3, wordWrap: { width: 860 } }).setOrigin(0.5, 0);
        yC = Math.ceil(caps.getBounds().bottom) + 12;
      }

      /* y la camiseta con que se jugó cada temporada (logic/final.js, equipo) */
      var COLS = [
        { n: "TEMP.", x: 60, d: 1 }, { n: "DIVISIÓN", x: 72, d: 0 }, { n: "CAMISETA", x: 205, d: 0 }, { n: "PUESTO", x: 420, d: 1 },
        { n: "PTS", x: 465, d: 1 }, { n: "G-E-P", x: 545, d: 1 }, { n: "GF-GC", x: 625, d: 1 },
        { n: "TUS GOLES", x: 725, d: 1 }, { n: "", x: 740, d: 0 }
      ];
      var y0 = yC, Pi = window.PampaPiel;
      COLS.forEach(function (c) { self.add.text(c.x, y0, c.n, { fontFamily: window.PF.texto, fontSize: "13px", color: "#f6c11d" }).setOrigin(c.d, 0); });
      /* las filas que entran entre el encabezado y los totales, sin pisar el botón */
      var MAX = Math.max(1, Math.floor((H - 150 - (y0 + 22)) / 22)), filas = r.filas.slice(-MAX);
      filas.forEach(function (f, i) {
        var y = y0 + 22 + i * 22;
        /* 8/nov, auditoría jugando: la ceremonia decía CAMPEONA DEL MUNDO y esta
           lista, CAMPEÓN */
        var marca = window.PampaGenero.resolver(f.gloria ? "★ CAMPE{ÓN|ONA} DEL MUNDO" : f.defendido ? "★ DEFENDIDO" : f.asciende ? "★ CAMPE{ÓN|ONA} ▲ SUBISTE"
          : f.campeon ? "★ CAMPE{ÓN|ONA}" : f.desciende ? "▼ BAJASTE" : "", self.save);
        var camiseta = Pi && Pi.nombreCorto ? Pi.nombreCorto(f.equipo, 16) : String(f.equipo).toUpperCase();
        var est = { fontFamily: window.PF.texto, fontSize: "15px", color: f.campeon ? ORO : CREMA, fontStyle: f.campeon ? "bold" : "normal" };
        var vals = f.soloTitulo
          ? [String(f.temporada), f.divisionN, camiseta]
          : [String(f.temporada), f.divisionN, camiseta, f.puesto + "º", String(f.pts), f.g + "-" + f.e + "-" + f.p, f.gf + "-" + f.gc,
            typeof f.golesTuyos === "number" ? String(f.golesTuyos) : "—", marca];
        COLS.forEach(function (c, k) { if (vals[k]) self.add.text(c.x, y, vals[k], est).setOrigin(c.d, 0); });
        if (f.soloTitulo) self.add.text(COLS[3].x - 30, y, window.PampaGenero.resolver("★ CAMPE{ÓN|ONA} (sin la tabla anotada)", self.save), est);
      });
      var yT = y0 + 22 + Math.max(1, filas.length) * 22 + 12;
      var totales = "★ " + Fi.titulosTexto(r.titulos) + " · " + r.temporadas + (r.temporadas === 1 ? " temporada" : " temporadas")
        + " · " + r.golesEquipo + " goles de tu equipo · " + r.golesTuyos + (r.golesTuyos === 1 ? " tuyo" : " tuyos");
      this.add.text(W / 2, yT, totales, { fontFamily: window.PF.texto, fontSize: "15px", fontStyle: "bold", color: ORO, backgroundColor: "#0a1f13cc", padding: { x: 8, y: 4 } }).setOrigin(0.5, 0);
      var notas = [];
      if (r.filas.length > MAX) notas.push("Se ven las últimas " + MAX + " de " + r.filas.length + ".");
      if (r.temporadasSinAnotar > 0) notas.push((r.temporadasSinAnotar === 1 ? "Una temporada se jugó" : r.temporadasSinAnotar + " temporadas se jugaron") + " antes de que el juego anotara la tabla: de esas quedan los títulos.");
      if (r.golesSinAnotar) notas.push("Tus goles se cuentan desde que el juego empezó a anotarlos.");
      var yN = yT + 34;
      if (notas.length) this.add.text(W / 2, yN, notas.join(" "), { fontFamily: window.PF.texto, fontSize: "13px", color: CREMA, align: "center", wordWrap: { width: 820 } }).setOrigin(0.5, 0);
      var b = this.boton(W / 2, H - 40, 300, "▶ CRÉDITOS", 0xffd84d, function () { self.vistaCreditos(v); });
      if (this.grupoFoco) this.grupoFoco([{ obj: b, cb: function () { self.vistaCreditos(v); } }], { inicial: 0 });
    },

    /* ══════════════════════════════════════════════════════════════════════
       LOS CRÉDITOS Y LA ELECCIÓN. Desde acá el Mundial ganado no se vuelve a
       jugar como si nada: o se sigue como leyenda (otra cuenta, sin
       descenso) o se empieza otra carrera, con esta respaldada. */
    vistaCreditos: function (v) {
      var self = this, Fi = F();
      var W = this.scale.width, H = this.scale.height;
      var fin = this.game.registry.get("final"), cr = fin.creditos, el = fin.eleccion;
      var bal = this.game.registry.get("balance") || {};
      this.vaciarVista();
      this._atrasVista = function () { self.vistaTuCarrera(v); };
      this.fondoDeEstilo("master.vistaCreditos");
      this.pedirMusica("opening");
      if (!this.save.final_visto) { this.save.final_visto = true; this.guardar(); }
      this.add.text(W / 2, 30, cr.rotulo, { fontFamily: window.PF.display, fontSize: "19px", color: ORO }).setOrigin(0.5);
      /* la localidad y cada camiseta de la carrera, con el escudo de la tabla */
      var rec = Fi.tuCarrera(this.T, this.save, this.Ma.DIVISIONES, v, fin).recorrido;
      var tRec = this.add.text(W / 2, 54, Fi.poner(cr.recorrido, { pueblo: this.save.pueblo || "La Pampa" }), { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA }).setOrigin(0.5, 0);
      var paso = 250, x0 = W / 2 - (rec.length - 1) * paso / 2, yE = Math.ceil(tRec.getBounds().bottom) + 24;
      var nombres = rec.map(function (r, i) {
        if (window.PampaEscudosUI && window.PampaEscudos) {
          var rivales = ((self.DIV.divisiones[r.division] || {}).rivales) || [];
          window.PampaEscudosUI.dibujar(self, x0 + i * paso, yE, 34, window.PampaEscudosUI.deClub(self, r.equipo, [r.equipo].concat(rivales), r.division));
        }
        return self.add.text(x0 + i * paso, yE + 22, r.equipo, { fontFamily: window.PF.texto, fontSize: "15px", fontStyle: "bold", color: ORO, align: "center", wordWrap: { width: paso - 16 } }).setOrigin(0.5, 0);
      });
      var y = Math.ceil(Math.max.apply(null, nombres.map(function (t) { return t.getBounds().bottom; }).concat([yE + 22]))) + 18;
      cr.lineas.forEach(function (l) {
        var rubro = self.add.text(W / 2, y, l.rubro.toUpperCase(), { fontFamily: window.PF.texto, fontSize: "13px", color: "#f6c11d" }).setOrigin(0.5, 0);
        var t = self.add.text(W / 2, y + 17, l.texto, { fontFamily: window.PF.texto, fontSize: "15px", color: CREMA, align: "center", wordWrap: { width: 780 } }).setOrigin(0.5, 0);
        /* en el teléfono el rubro crece: el texto baja a dejarlo libre */
        window.PampaPiel.apilarSiPisa([rubro, t], -1);
        y = t.y + t.height + 12;
      });
      var datos = { div_en: (fin.divisiones[(bal.final || {}).leyenda_division] || {}).en || "" };
      this.add.text(W / 2, Math.max(y + 8, 372), el.rotulo, { fontFamily: window.PF.display, fontSize: "15px", color: ORO }).setOrigin(0.5);
      var leyenda = function () {
        Fi.seguirComoLeyenda(self.T, self.save, v, self.Ma.DIVISIONES, { crear: function (d, n) { return self.temporadaNueva(d, n); } }, bal.final);
        self.guardar();
        self.scene.restart();
      };
      var nueva = function () { self.vistaBorrarCarrera(); };
      var bL = this.boton(W / 2 - 228, H - 64, 430, el.leyenda, 0xffd84d, leyenda, Fi.poner(el.leyenda_sub, datos));
      var bN = this.boton(W / 2 + 228, H - 64, 430, el.nueva, 0xf6efdc, nueva, el.nueva_sub);
      /* el cursor arranca en volver: un ENTER de más al pasar desde TU
         CARRERA no elige la leyenda sin haber leído la elección. Arriba a la
         derecha: a la izquierda va SONIDO */
      var volver = function () { self.vistaTuCarrera(v); };
      var bV = this.add.text(W - 16, 14, "◀ TU CARRERA", { fontFamily: window.PF.texto, fontSize: "13px", color: CREMA, backgroundColor: "#0a1f13cc", padding: { x: 6, y: 4 } }).setOrigin(1, 0)
        .setInteractive({ useHandCursor: true });
      bV.on("pointerdown", volver);
      if (this.grupoFoco) this.grupoFoco([{ obj: bV, cb: volver }, { obj: bL, cb: leyenda }, { obj: bN, cb: nueva }], { inicial: 0, volver: volver });
    }
  };

  Object.assign(window.PampaMasterScene.prototype, VISTAS);
  window.PampaMasterScene.envolverVistas(["vistaCeremonia", "vistaCeremoniaArmada", "vistaCierre", "vistaTuCarrera", "vistaCreditos"]);
})();
