/* ============================================================================
   PAMPA STAR · phaser/scenes/foco_ui.js — EL CURSOR

   Antes: cuatro navegaciones por teclado, cuatro resaltes caseros distintos, y
   cinco grupos de opciones sin navegación ninguna. Si soltabas el mouse, el
   juego no te contestaba: no había nada en pantalla que dijera dónde estabas
   parado.

   ═══ EL CURSOR ES UNO SOLO Y VIAJA ═══

   No se prende el ítem: se MUEVE un marcador del lugar viejo al nuevo, con un
   tween corto. Eso es lo que hace que el ojo lo siga en vez de tener que buscar
   de nuevo dónde quedó.

   ═══ CUATRO CANALES, NINGUNO SOLO-COLOR ═══

   Rodri es daltónico, así que un resalte que solo cambia de tono no existe.

     1. FORMA      dos escuadras de esquina abrazando el ítem. Es la marca de
                   arcade de toda la vida y se lee sin distinguir un solo color.
     2. ELEVACIÓN  el ítem enfocado SE LEVANTA: escala y sombra. Es la sombra
                   que pidió Rodri, y sale de las mismas perillas que ya usa
                   la piel de los botones.
     3. PULSO      las escuadras respiran, y respiran al MISMO tempo que el
                   mundo (balance.pulso.latido_ms), no a un ritmo inventado.
                   Eso es el "titilando".
     4. VOZ        SFX.ui("mover") al moverse, "confirmar" al elegir,
                   "bloqueado" cuando no se puede.

   ═══ EL DEDO Y EL TECLADO DEJAN EL CURSOR EN EL MISMO LUGAR ═══

   Tocar con el dedo también mueve el cursor. Si cada entrada dejara el foco en
   un lado distinto, el jugador perdería el hilo de dónde estaba.
   ========================================================================== */
(function () {
  "use strict";

  var FOCO = {

    /* ══════════════════════════════════════════════════════════════════════
       grupoFoco(items, opts) — la única puerta.

       items: [{ obj, cb, bloqueada, motivo }]
         obj  el Rectangle/Text/Image que se enfoca (de ahí salen sus medidas)
         cb   qué pasa al confirmar
       opts: { inicial, volver, sinTeclado }

       Devuelve un manejador con mover/activar/destruir. Al cambiar de vista se
       destruye solo: cuelga del shutdown de la escena, igual que el corte de
       música — nueve scene.start() y alcanzaba con que uno se olvidara.
       ══════════════════════════════════════════════════════════════════════ */
    grupoFoco: function (items, opts) {
      var self = this, F = window.PampaFoco;
      opts = opts || {};
      if (!F || !items || !items.length) return null;
      this.cerrarFoco();

      /* ── LAS CAJAS SE MIDEN UNA SOLA VEZ, ACÁ ─────────────────────────
         Y por eso `it.caja` existe: si el que abre el grupo ANIMA sus botones
         al entrar (PampaFeel.aparecer los trae volando desde el centro con un
         tween de posición y escala), medirlos ahora es medirlos EN VUELO, y el
         cursor navega sobre una geometría que ya no existe cuando el jugador
         toca una tecla.

         Pasó en la cruz del partido y no se veía como un error: bajando desde
         el norte, el cursor SALTEABA el centro. El norte estaba medido con el
         centro corrido 30 px y 24 px más angosto, y con el peso perpendicular
         (x2) esos 30 px alcanzaban para que el sur ganara 106 a 112,5.

         El que sabe dónde van a quedar sus botones los declara y listo. Es la
         misma familia que medir tweens con el reloj equivocado: no da error,
         da un número plausible y equivocado.
         ───────────────────────────────────────────────────────────────── */
      var cajas = items.map(function (it) {
        var o = it.obj;
        if (it.caja) {
          return {
            x: it.caja.x, y: it.caja.y, w: it.caja.w, h: it.caja.h,
            bloqueada: !!it.bloqueada,
            oculta: (o && o.visible === false) || it.caja.w <= 0 || it.caja.h <= 0
          };
        }
        if (!o) return { x: 0, y: 0, w: 0, h: 0, oculta: true };
        var w = o.displayWidth || o.width || 0, h = o.displayHeight || o.height || 0;
        var ox = o.originX != null ? o.originX : 0, oy = o.originY != null ? o.originY : 0;
        return {
          x: o.x - w * ox, y: o.y - h * oy, w: w, h: h,
          bloqueada: !!it.bloqueada,
          oculta: (o.visible === false) || w <= 0 || h <= 0
        };
      });

      var P = (this.game.registry.get("balance") || {}).piel || {};
      var CF = P.foco || {};
      var cap = this.add.container(0, 0).setDepth(CF.depth != null ? CF.depth : 950);
      /* revisión jugando del 4/nov: sobre ARRANCAR (amarillo) el cursor
         amarillo casi no se veía. Ahora cada escuadra es doble: un trazo
         oscuro más ancho abajo, que no pulsa, y el claro encima. Sobre un
         botón claro se ve el oscuro; sobre el pasto, el claro */
      var gOscuro = this.add.graphics();
      var g = this.add.graphics();
      cap.add([gOscuro, g]);

      var G = {
        items: items, cajas: cajas, i: -1, cap: cap, g: g,
        _tw: null, _pulso: null, _teclas: [], vivo: true
      };

      /* ── DIBUJAR LAS ESCUADRAS ── */
      var escalaFoco = CF.escala != null ? CF.escala : 1.04;
      var dibujar = function (c) {
        gOscuro.clear(); g.clear();
        if (!c) return;
        /* el margen se cuenta desde el ítem YA levantado: un botón de 400 px
           crece 8 px por lado y con margen 6 las escuadras quedaban encima de él */
        var m = CF.margen != null ? CF.margen : 6;
        var mx = m + c.w * (escalaFoco - 1) / 2, my = m + c.h * (escalaFoco - 1) / 2;
        var L = CF.largo != null ? CF.largo : 16;
        var gr = CF.grosor != null ? CF.grosor : 3;
        var x0 = c.x - mx, y0 = c.y - my, x1 = c.x + c.w + mx, y1 = c.y + c.h + my;
        var col = c.bloqueada ? (CF.color_bloqueada != null ? CF.color_bloqueada : 0xe3503e)
                              : (CF.color != null ? CF.color : 0xffd84d);
        gOscuro.lineStyle(gr + (CF.contorno != null ? CF.contorno : 4), CF.color_contorno != null ? CF.color_contorno : 0x0a1f13, 1);
        g.lineStyle(gr, col, 1);
        /* las cuatro esquinas, cada una dos trazos */
        [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(function (e) {
          [gOscuro, g].forEach(function (t) {
            t.beginPath(); t.moveTo(e[0] + e[2] * L, e[1]); t.lineTo(e[0], e[1]); t.lineTo(e[0], e[1] + e[3] * L); t.strokePath();
          });
        });
      };

      /* ── LA ELEVACIÓN: el ítem enfocado se levanta ── */
      var elevar = function (idx, si) {
        var o = items[idx] && items[idx].obj;
        if (!o || !o.setScale) return;
        if (si) {
          if (o.__escBase == null) o.__escBase = o.scale != null ? o.scale : 1;
          self.tweens.add({ targets: o, scale: o.__escBase * (CF.escala != null ? CF.escala : 1.04),
            duration: CF.ms != null ? CF.ms : 90, ease: "Quad.easeOut" });
        } else if (o.__escBase != null) {
          self.tweens.add({ targets: o, scale: o.__escBase, duration: CF.ms != null ? CF.ms : 90 });
        }
      };

      /* ── MOVER: el cursor VIAJA, no se teletransporta ── */
      G.mover = function (idx, callado) {
        if (!G.vivo || idx == null || idx < 0 || !G.cajas[idx] || idx === G.i) return false;
        var antes = G.i;
        if (antes >= 0) elevar(antes, false);
        G.i = idx;
        elevar(idx, true);
        var c = G.cajas[idx];
        if (antes < 0) { dibujar(c); cap.setPosition(0, 0); }
        else {
          /* el viaje: se dibuja en el destino y se lleva el contenedor desde
             el desplazamiento del origen hasta cero */
          var a = G.cajas[antes];
          dibujar(c);
          cap.setPosition(a.x - c.x, a.y - c.y);
          if (G._tw) G._tw.stop();
          G._tw = self.tweens.add({ targets: cap, x: 0, y: 0,
            duration: CF.ms != null ? CF.ms : 90, ease: "Quad.easeOut" });
        }
        if (!callado) { var S = window.PampaSFX; if (S && S.ui) S.ui("mover"); }
        if (opts.alMover) opts.alMover(idx, G.items[idx]);
        return true;
      };

      /* ── ACTIVAR ── */
      G.activar = function () {
        if (!G.vivo || G.i < 0) return false;
        var it = G.items[G.i], S = window.PampaSFX;
        if (!it) return false;
        if (it.bloqueada) {
          /* NO es silencio: suena el no, el cursor tiembla y se dice el motivo.
             Antes, Enter sobre una bloqueada no hacía absolutamente nada y el
             jugador creía que el juego se colgó. */
          if (S && S.ui) S.ui("bloqueado");
          var c = G.cajas[G.i];
          self.tweens.add({ targets: cap, x: { from: -4, to: 0 }, duration: 70, yoyo: true, repeat: 1 });
          if (it.motivo && self.avisar) self.avisar("✗ " + it.motivo, { clave: "motivo", toque: true });
          /* revisión del 25/oct: el cursor quedaba en la bloqueada y cada
             ENTER repetía el ✗ (en la cruz, el partido esperando). Después
             del motivo pasa a la primera que se puede usar */
          var otra = F.primero(G.cajas, null);
          if (otra >= 0 && otra !== G.i && !G.cajas[otra].bloqueada) G.mover(otra);
          return false;
        }
        if (S && S.ui) S.ui("confirmar");
        if (it.cb) it.cb();
        return true;
      };

      /* ── EL PULSO: las escuadras respiran al tempo del mundo ── */
      var latido = ((this.game.registry.get("balance") || {}).pulso || {}).latido_ms || 440;
      /* en MOVIMIENTO SUAVE el cursor queda quieto y entero */
      if (!(this.movimientoSuave && this.movimientoSuave())) G._pulso = this.tweens.add({
        targets: g, alpha: { from: 1, to: CF.pulso_min != null ? CF.pulso_min : 0.45 },
        duration: Math.round(latido / 2), yoyo: true, repeat: -1, ease: "Sine.easeInOut"
      });

      /* ── TECLADO ── */
      if (!opts.sinTeclado && this.input.keyboard) {
        var mapa = { LEFT: "izq", RIGHT: "der", UP: "arriba", DOWN: "abajo",
                     A: "izq", D: "der", W: "arriba", S: "abajo" };
        Object.keys(mapa).forEach(function (t) {
          var h = function () { if (G.vivo) G.mover(F.vecino(G.cajas, G.i, mapa[t])); };
          self.input.keyboard.on("keydown-" + t, h);
          G._teclas.push([t, h]);
        });
        var nacio = performance.now();
        ["ENTER", "SPACE"].forEach(function (t) {
          /* L04 · la REPETICIÓN de una tecla sostenida no confirma: confirmar
             es apretar, no seguir apretando. Corregido en la revisión del
             lote: esto NO pasaba en el partido. Ahí ESPACIO y ENTER tienen
             objeto Key (createCursorKeys y addKey("ENTER") en match.js) y en
             Phaser 3.80 KeyboardPlugin.update no emite "keydown-X" para una
             Key que ya estaba apretada (vendor/phaser.min.js:
             "a&&(h=a.isDown,a.onDown(n)),n.cancelled||a&&h||"): la
             repetición nunca llegaba al cursor del final ni de la pausa. Sí
             pasa en las escenas sin objetos Key, como el Master: ENTER
             sostenido sobre ¿EMPEZAR OTRA CARRERA? confirmaba SEGUIR con la
             primera repetición (pausa.test.js [7]). */
          /* revisión jugando del 4/nov: Phaser junta las teclas y las reparte
             en el paso del juego. Si Nito terminaba de escribir en ese mismo
             paso, el ENTER apretado para completar llegaba a las respuestas
             recién puestas y elegía la primera sin que se vieran. Una tecla
             apretada antes de que existiera el cursor no confirma, ni una
             apretada en los primeros piel.foco.gracia_ms: el ENTER que
             completa llegaba apenas después y elegía sin dejar ver nada */
          var h = function (ev) {
            if (ev && typeof ev.timeStamp === "number" && ev.timeStamp < nacio + CF.gracia_ms) return;
            if (G.vivo && !(ev && ev.repeat)) G.activar();
          };
          self.input.keyboard.on("keydown-" + t, h);
          G._teclas.push([t, h]);
        });
        if (opts.volver) {
          var hv = function () {
            if (!G.vivo) return;
            var S = window.PampaSFX; if (S && S.ui) S.ui("volver");
            opts.volver();
          };
          this.input.keyboard.on("keydown-ESC", hv);
          G._teclas.push(["ESC", hv]);
        }
      }

      /* ── EL DEDO TAMBIÉN MUEVE EL CURSOR ── */
      items.forEach(function (it, k) {
        var o = it.obj;
        if (!o || !o.setInteractive) return;
        if (!o.input) o.setInteractive({ useHandCursor: true });
        o.on("pointerdown", function () { G.mover(k, true); });
      });

      G.destruir = function () {
        if (!G.vivo) return;
        G.vivo = false;
        if (G._tw) G._tw.stop();
        if (G._pulso) G._pulso.stop();
        G._teclas.forEach(function (p) { self.input.keyboard && self.input.keyboard.off("keydown-" + p[0], p[1]); });
        G._teclas = [];
        items.forEach(function (it) {
          var o = it.obj;
          if (o && o.__escBase != null && o.setScale) { o.setScale(o.__escBase); o.__escBase = null; }
        });
        if (cap && cap.destroy) cap.destroy(true);
      };

      /* el foco arranca PUESTO: un menú que abre sin nadie elegido te obliga a
         un toque de más antes de poder hacer nada */
      G.mover(F.primero(cajas, opts.inicial), true);
      this._foco = G;

      /* se limpia solo al cambiar de vista o de escena.
         ONCE, no on (tanda 1.0): el emisor de la escena sobrevive al shutdown
         —Phaser reusa la instancia— y la bandera se bajaba en cada apagado,
         así que con `on` cada arranque colgaba un gancho más (medido: 14 → 17
         listeners de shutdown). `once` se borra solo al dispararse y la
         bandera lo vuelve a armar en el próximo grupo: queda siempre uno. */
      if (!this._focoShutdown) {
        this._focoShutdown = true;
        this.events.once("shutdown", function () { self._focoShutdown = false; self.cerrarFoco(); });
      }
      return G;
    },

    cerrarFoco: function () {
      if (this._foco && this._foco.destruir) this._foco.destruir();
      this._foco = null;
    }
  };

  window.PampaFocoUI = FOCO;
})();
