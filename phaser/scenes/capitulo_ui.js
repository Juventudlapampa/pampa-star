/* ============================================================================
   PAMPA STAR · phaser/scenes/capitulo_ui.js — EL CAPÍTULO DE LA DIVISIÓN

   Pedido de Rodri (4/nov): la historia de la carrera, de la localidad a la
   selección. La primera vez que la tabla se abre en una división, antes de
   la tabla va su capítulo (data/final.json, historia): los cortes de texto con
   una pose quieta, la decisión y lo que pasó después. La lógica está en
   logic/capitulos.js; la perilla, en flags.capitulos.
   ========================================================================== */
(function () {
  "use strict";
  if (!window.PampaMasterScene) return;
  var CREMA = "#f6efdc", ORO = "#ffd84d";
  var QUIEN = { profe: "EL PROFE", nito: "NITO CARRIZO · LA RADIO" };

  var VISTAS = {
    capituloPendiente: function () {
      var B = this.game.registry.get("balance") || {};
      if (!B.flags || !B.flags.capitulos || !window.PampaCapitulos) return null;
      return window.PampaCapitulos.pendiente(this.save, (this.game.registry.get("final") || {}).historia);
    },

    /* LA VUELTA (4/nov, auditoría): después del pitazo, una línea de la vuelta
       a casa antes de la tabla. Una vez por resultado: _vueltaDe lo marca */
    /* segunda auditoría del 4/nov: de la tabla a la historia había un corte seco;
       ahora un fundido corto desde el verde oscuro del juego (con MOVIMIENTO SUAVE, corte) */
    entrarALaHistoria: function () {
      if (this.game.registry.get("movimiento") === "suave") return;
      this.cameras.main.fadeIn(450, 6, 18, 11);
    },

    vistaVuelta: function (res) {
      var self = this, C = window.PampaCapitulos;
      var data = (this.game.registry.get("final") || {}).historia;
      var W = this.scale.width, H = this.scale.height;
      this._vueltaDe = res;
      this.entrarALaHistoria();
      this.vaciarVista();
      this._atrasVista = function () { self.vistaTemporada(); };
      if (this.fondoDelMaster) this.fondoDelMaster();
      this.add.rectangle(0, 0, W, H, 0x06120b, 0.72).setOrigin(0, 0);
      this.add.text(24, 52, data.vuelta.rotulo, { fontFamily: window.PF.display, fontSize: window.PampaPiel.nivel(2), color: ORO }).setOrigin(0, 0);
      /* revisión del 4/nov: el marcador nombra a los dos equipos (la fecha ya avanzó: el partido es el de la anterior) */
      var tv = this.save.temporada, jugado = (tv.fixture[tv.fecha - 1] || []).find(function (p) { return p.local === tv.miClub || p.visita === tv.miClub; });
      var rival = jugado ? (jugado.local === tv.miClub ? jugado.visita : jugado.local) : "";
      this.add.text(24, 90, tv.miClub + " " + (res.golesMio | 0) + " · " + rival + " " + (res.golesRival | 0), { fontFamily: window.PF.display, fontSize: "17px", color: CREMA }).setOrigin(0, 0);
      /* revisión jugando del 4/nov: en el teléfono la letra crece y, a 0,7 del
         ancho y con 10 de interlínea, la línea de la tabla caía debajo del
         botón. Sin pose al costado, el texto usa todo el ancho */
      var cuerpo = this.add.text(24, 128, "", { fontFamily: window.PF.display, fontSize: window.PampaPiel.nivel(1), color: CREMA, wordWrap: { width: W - 48 }, lineSpacing: 4 }).setOrigin(0, 0);
      var seguir = function () { if (!self.completarEscritura()) self.vistaTemporada(); };
      var t = this.save.temporada;
      this.escribir(cuerpo, C.lineaDeVuelta(this.save, data, res) + "\n\n" + C.lineaDeRadio(this.save, data, res) + "\n\n" + C.lineaDeTabla(data, this.T.posiciones(t), t.miClub), "semana");
      var b = this.boton(24 + 160, H - 60, 320, "▶ SEGUIR LA CARRERA", 0x7ee08a, seguir);
      if (this.grupoFoco) this.grupoFoco([{ obj: b, cb: seguir }], { inicial: 0, volver: seguir });
    },

    vistaCapitulo: function (cap) {
      var self = this;
      var man = this.game.registry.get("poses") || {};
      var base = man.base || "assets/poses/";
      var pz = man.poses && man.poses[cap.pose];
      var clave = "pose_" + cap.pose;
      this.vaciarVista();
      this._atrasVista = function () { self.irA("titulo"); };
      if (this.fondoDelMaster) this.fondoDelMaster();
      var falta = !this.textures.exists("i_pueblo");
      if (falta) this.load.image("i_pueblo", "../assets/ui/fondo_pueblo.webp");
      if (pz && pz.archivo && !this.textures.exists(clave)) { this.load.image(clave, "../" + base + pz.archivo); falta = true; }
      if (!falta) { this.vistaCapituloArmada(cap, clave); return; }
      this.load.once("complete", function () { self.vistaCapituloArmada(cap, clave); });
      this.load.start();
    },

    vistaCapituloArmada: function (cap, clave) {
      var self = this, C = window.PampaCapitulos;
      var data = (this.game.registry.get("final") || {}).historia;
      var W = this.scale.width, H = this.scale.height;
      var txt = function (s) { return C.poner(s, self.save, data); };
      this.entrarALaHistoria();
      this.vaciarVista();
      this._atrasVista = function () { self.irA("titulo"); };
      if (this.fondoDelMaster) this.fondoDelMaster();
      /* 4/nov, auditoría (tres estilos de arte sin regla): la pintura de la
         intro queda para la historia, como un recuerdo detrás de cada capítulo */
      if (this.textures.exists("i_pueblo")) {
        var f = this.add.image(W / 2, H, "i_pueblo").setOrigin(0.5, 1);
        f.setScale(Math.max(W / f.width, H / f.height));
      }
      this.pedirMusica("espera");
      this.add.rectangle(0, 0, W, H, 0x06120b, 0.72).setOrigin(0, 0);
      if (this.textures.exists(clave)) {
        var im = this.add.image(W * 0.78, H - 20, clave).setOrigin(0.5, 1);
        im.setScale(Math.min((H * 0.72) / im.height, (W * 0.36) / im.width));
      }
      this.add.text(24, 52, cap.rotulo, { fontFamily: window.PF.display, fontSize: window.PampaPiel.nivel(2), color: ORO }).setOrigin(0, 0);
      var colTexto = Math.round(W * 0.56);
      /* 5/nov, en pantalla: con la cara a y 106 y el nombre desde y 104, en el
         teléfono los dos quedaban pegados a la primera línea del cuerpo (y 128).
         Cara y nombre van centrados en y 102: 6 px de aire abajo */
      var quien = this.add.text(24, 102, "", { fontFamily: window.PF.texto, fontSize: "13px", color: ORO }).setOrigin(0, 0.5);
      var cuerpo = this.add.text(24, 128, "", { fontFamily: window.PF.display, fontSize: window.PampaPiel.nivel(1), color: CREMA, wordWrap: { width: colTexto }, lineSpacing: 10 }).setOrigin(0, 0);
      var k = 0, etapa = "cortes", seguir = [];

      /* segunda auditoría del 4/nov: cuando habla el Profe se ve su cara, como en
         la previa; Nito, con su retrato de la entrevista (personaje_nito) */
      var cara = null;
      var mostrarCorte = function () {
        var c = cap.cortes[k];
        if (cara) { cara.destroy(); cara = null; }
        if (c.quien === "profe") cara = self.caraDeRelator(44, 102, 40, "profe");
        if (c.quien === "nito" && self.textures.exists("personaje_nito")) {
          cara = self.add.image(44, 102, "personaje_nito");
          cara.setScale(40 / cara.height);
        }
        quien.setX(cara ? 72 : 24);
        quien.setText(QUIEN[c.quien] || "");
        self.escribir(cuerpo, txt(c.texto), c.quien === "relato" ? "semana" : c.quien);
      };
      var opciones = [];
      var ponerPregunta = function () {
        etapa = "pregunta";
        seguir.forEach(function (o) { o.destroy(); });
        quien.setText("");
        if (cara) { cara.destroy(); cara = null; }
        self.escribir(cuerpo, txt(cap.pregunta), "semana", function () {
          var D = window.PampaDialogo, pielEv = (self.game.registry.get("balance") || {}).piel;
          var items = cap.opciones.map(function (o, i) {
            var y = Math.round(window.PampaPiel.yDeOpcion(i, cap.opciones.length, 72, pielEv));
            var x = Math.round(colTexto / 2) + 24;
            var r = self.add.rectangle(x, y, colTexto, 72, 0xf6efdc, 0.97).setStrokeStyle(3, 0x0a1f13).setInteractive({ useHandCursor: true });
            self.dibujarIcono(x - colTexto / 2 + 32, y, D.iconoDeEfecto(o.efecto));
            var t1 = self.add.text(x + 20, y - 10, (self.sys.game.device.input.touch ? "" : (i + 1) + " · ") + txt(o.texto), { fontFamily: window.PF.display, fontSize: "13px", color: "#0a1f13", align: "center", wordWrap: { width: colTexto - 90 } }).setOrigin(0.5);
            var t2 = self.add.text(x + 20, y + 16, D.bajadaDeEfecto(o.efecto) + ", para siempre", { fontFamily: window.PF.texto, fontSize: "15px", color: "#365a41" }).setOrigin(0.5);
            opciones.push(r, t1, t2);
            var elegirEsta = function () { elegir(i); };
            r.on("pointerdown", function (pp, xx, yy, e2) { if (e2 && e2.stopPropagation) e2.stopPropagation(); elegirEsta(); });
            if (i < 4) self.atajo(["ONE", "TWO", "THREE", "FOUR"][i], elegirEsta);
            return { obj: r, cb: elegirEsta };
          });
          if (self.grupoFoco) self.grupoFoco(items, { inicial: 0 });
        });
      };
      var elegir = function (i) {
        if (etapa !== "pregunta") return;
        etapa = "cierre";
        var op = C.elegir(self.save, data, i);
        var t = self.save.temporada;
        var nuevo = C.equipoDe(self.save, self.save.division);
        if (cap.ficha && t && t.miClub !== nuevo) {
          var mapa = {}; mapa[t.miClub] = nuevo;
          self.T.renombrarEquipos(t, mapa);
        }
        self.guardar();
        opciones.forEach(function (o) { o.destroy(); });
        quien.setText("");
        if (cara) { cara.destroy(); cara = null; }
        var fin = txt(op.cierre) + (cap.epilogo ? "\n\n" + txt(cap.epilogo) : "");
        self.escribir(cuerpo, fin, "semana", function () {
          var b = self.boton(24 + 160, H - 60, 320, "▶ SEGUIR LA CARRERA", 0x7ee08a, function () { self.scene.restart(); });
          if (self.grupoFoco) self.grupoFoco([{ obj: b, cb: function () { self.scene.restart(); } }], { inicial: 0 });
        });
      };
      var avanzar = function () {
        if (etapa !== "cortes") return;
        if (self.completarEscritura()) return;
        k++;
        if (k < cap.cortes.length) mostrarCorte();
        else ponerPregunta();
      };
      var antes = this.children.list.length;
      this.boton(24 + 120, H - 60, 240, "SEGUIR", 0xf6efdc, avanzar);
      seguir = this.children.list.slice(antes);
      this.atajo("ENTER", avanzar);
      this.atajo("SPACE", avanzar);
      mostrarCorte();
    }
  };

  Object.assign(window.PampaMasterScene.prototype, VISTAS);
  /* la vuelta va antes de la tabla, una vez por resultado que llega del partido */
  var tablaSinVuelta = window.PampaMasterScene.prototype.vistaTemporada;
  window.PampaMasterScene.prototype.vistaTemporada = function () {
    var B = this.game.registry.get("balance") || {};
    if (this._ultimo && this._vueltaDe !== this._ultimo && B.flags && B.flags.capitulos && window.PampaCapitulos) { this.vistaVuelta(this._ultimo); return; }
    return tablaSinVuelta.apply(this, arguments);
  };
  window.PampaMasterScene.envolverVistas(["vistaVuelta", "vistaCapitulo", "vistaCapituloArmada"]);
})();
