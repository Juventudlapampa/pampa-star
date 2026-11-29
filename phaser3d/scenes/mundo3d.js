/* ============================================================================
   PAMPA STAR · phaser/scenes/mundo3d.js — LA CANCHA EN 3D: EL MUNDO

   Nov 2026, pedido de Rodri: la escena de arriba del partido en 3D, como la
   demo de la cancha con figuritas. Lo de arriba y el personaje es lo que
   importa; el mapa de abajo con las fichas queda como está.

   Cómo está armado:
     · Una cancha de verdad (105 x 68), con sus líneas, la tierra gastada, los
       dos arcos con red, la tribuna de la división, los caldenes, el molino
       con el tanque australiano y el alambrado de la localidad. La luz sale de
       data/ambientes.json, la misma paleta que pinta cine_arte.js: la siesta
       en la Primera B, la gran noche con torres en el Mundial.
     · Se dibuja chico (480 x 270) en un lienzo propio y Phaser lo agranda con
       pixel nítido (render.pixelArt), así la cancha 3D tiene el mismo grano
       que el resto del juego.
     · Las poses ilustradas NO entran al 3D: siguen siendo las de siempre,
       quietas y con corte seco, encima. Lo que se mueve es la cámara.
     · La cámara va siempre a nivel (los palos y los postes quedan derechos)
       y el horizonte se ubica corriendo el lente, no inclinando la cámara.
       Así el horizonte cae exactamente donde cada plano lo tenía pintado y
       las poses siguen paradas sobre el pasto donde estaban.

   Dos archivos:
     scenes/mundo3d.js   · window.PampaCancha3D, el mundo. No sabe nada de
                           Phaser.
     scenes/cancha3d.js  · el mixin de PampaMatch: el panel de arriba y los
                           planos del cine (escena, cancha alta, profunda y
                           arco) usan el 3D; los demás planos y todo lo que
                           pasa si no hay WebGL, lo de siempre.

   Se apaga con la opción CANCHA 3D (pampa_cancha3d en localStorage) o con
   balance.flags.cancha3d en false.
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE;
  var LARGO = 105, ANCHO = 68, AW = 7.32, AH = 2.44, AP = 2;
  /* se dibuja a la mitad (RW x RH) y se agranda con pixel nítido al lienzo
     del tamaño del juego (SW x SH): las poses y los planos que ya escalaban
     su fondo contra 960 x 540 siguen igual */
  var RW = 480, RH = 270, PANEL_H = 137;
  var SW = 960, SH = 540, PANEL_SH = PANEL_H * 2;
  var CLAVE = "pampa_cancha3d";
  var BASE_ARTE = "../assets/poses/";

  /* ---------------------------------------------------------------- útiles */
  function col(hex) { return new T.Color(hex); }
  function mezclar(a, b, k) { return col(a).lerp(col(b), k); }
  function rngDe(semilla) {
    var a = 0, s = String(semilla);
    for (var i = 0; i < s.length; i++) a = (a * 31 + s.charCodeAt(i)) | 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lienzo(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function texDe(cv) { var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }

  var soporte = null;
  function hayWebGL() {
    if (soporte !== null) return soporte;
    try {
      var c = lienzo(2, 2);
      soporte = !!(T && window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) { soporte = false; }
    return soporte;
  }

  /* la opción guardada: prendida de fábrica */
  function prendida() {
    try { return window.localStorage.getItem(CLAVE) !== "0"; } catch (e) { return true; }
  }
  function guardar(v) {
    try { window.localStorage.setItem(CLAVE, v ? "1" : "0"); } catch (e) { /* sin almacenamiento vale la sesión */ }
  }

  /* las imágenes que usa el mundo, una vez por página */
  var IMGS = {}, PEDIDAS = {};
  function imagen(nombre, alListo) {
    if (IMGS[nombre]) { alListo(IMGS[nombre]); return; }
    if (PEDIDAS[nombre]) { PEDIDAS[nombre].push(alListo); return; }
    PEDIDAS[nombre] = [alListo];
    var im = new Image();
    im.onload = function () { var lista = nombre === "calden" ? copaEntera(im) : im; IMGS[nombre] = lista; var l = PEDIDAS[nombre]; PEDIDAS[nombre] = null; l.forEach(function (f) { f(lista); }); };
    im.onerror = function () { PEDIDAS[nombre] = null; };
    im.src = BASE_ARTE + nombre + ".webp";
  }

  /* nov 2026, auditoría: el dibujo del caldén llega cortado a los costados
     (la copa toca los dos bordes del archivo) y de cerca se veía una línea
     recta en el aire. Acá los bordes se recortan en gajos redondos, como
     termina una copa, con su línea de tinta. El archivo no se toca. */
  function copaEntera(img) {
    var w = img.width, h = img.height, c = lienzo(w, h), g = c.getContext("2d");
    var R = Math.round(w * 0.05), paso = Math.round(R * 1.8), y;
    g.drawImage(img, 0, 0);
    var m = lienzo(w, h), gm = m.getContext("2d");
    gm.fillStyle = "#000"; gm.fillRect(R, 0, w - 2 * R, h);
    for (y = 0; y < h + R; y += paso) {
      gm.beginPath(); gm.arc(R + ((y / paso) % 2 ? R * 0.25 : 0), y, R, 0, 6.3); gm.fill();
      gm.beginPath(); gm.arc(w - R - ((y / paso) % 2 ? 0 : R * 0.25), y + paso / 2, R, 0, 6.3); gm.fill();
    }
    g.globalCompositeOperation = "destination-in"; g.drawImage(m, 0, 0);
    /* la tinta del borde nuevo, solo donde quedó dibujo */
    g.globalCompositeOperation = "source-atop"; g.strokeStyle = "#16240f"; g.lineWidth = Math.max(3, w * 0.004);
    for (y = 0; y < h + R; y += paso) {
      g.beginPath(); g.arc(R + ((y / paso) % 2 ? R * 0.25 : 0), y, R - g.lineWidth / 2, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
      g.beginPath(); g.arc(w - R - ((y / paso) % 2 ? 0 : R * 0.25), y + paso / 2, R - g.lineWidth / 2, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
    }
    g.globalCompositeOperation = "source-over";
    return c;
  }

  /* una silueta de la hinchada pasada a blanco: el color lo pone cada hincha */
  function siluetaBlanca(img) {
    var w = Math.min(128, img.width), h = Math.round(img.height * w / img.width);
    var c = lienzo(w, h), x = c.getContext("2d");
    x.drawImage(img, 0, 0, w, h);
    x.globalCompositeOperation = "source-in";
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
    return { tex: texDe(c), asp: w / h };
  }

  /* ================================================================ EL MUNDO */
  function Mundo(pal, ambId) {
    this.pal = pal;
    this.ambId = ambId;
    this.r = rngDe("cancha3d_" + ambId);
    this.cv = lienzo(SW, SH);
    this.gl = new T.WebGLRenderer({ canvas: this.cv, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    this.gl.setPixelRatio(1);
    this.gl.setSize(SW, SH, false);
    this.rt = new T.WebGLRenderTarget(RW, RH, { magFilter: T.NearestFilter, minFilter: T.NearestFilter, depthBuffer: true });
    this.rt.texture.colorSpace = T.SRGBColorSpace;
    this.blitEscena = new T.Scene();
    this.blitCam = new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.blitQuad = new T.Mesh(new T.PlaneGeometry(1, 1), conAcabado(new T.MeshBasicMaterial({ map: this.rt.texture, depthTest: false, depthWrite: false })));
    this.blitQuad.position.set(0.5, 0.5, 0);
    this.blitEscena.add(this.blitQuad);
    this.gl.outputColorSpace = T.SRGBColorSpace;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = T.PCFShadowMap;
    this.gl.setScissorTest(true);
    this.escena = new T.Scene();
    this.cam = new T.PerspectiveCamera(50, RW / RH, 0.3, 700);
    this.cam.rotation.order = "YXZ";
    this.cosas = [];
    this.hinchas = [];
    this.redes = [];
    this.aspas = [];
    this.fondos = {};
    this.arcos = [];
    this.t = 0;
    this.armar();
  }

  Mundo.prototype = {
    armar: function () {
      var pal = this.pal, E = this.escena, noche = !!(pal.luces && !pal.sol);
      E.fog = new T.Fog(col(pal.bruma), noche ? 90 : 120, noche ? 330 : 420);
      E.add(new T.HemisphereLight(mezclar(pal.cielo[2], "#ffffff", 0.3), col(pal.campo[1]), noche ? 0.9 : 1.5));
      if (pal.sol) {
        var sol = new T.DirectionalLight(col(pal.sol.halo), 2.3);
        var az = (pal.sol.x - 0.5) * 1.6;
        sol.position.set(Math.sin(az) * 90, 60 + (1 - pal.sol.y) * 40, -Math.cos(az) * 60 + 30);
        sol.castShadow = true;
        sol.shadow.mapSize.set(1024, 1024);
        var sc = sol.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 260;
        sol.shadow.bias = -0.0008;
        E.add(sol); E.add(sol.target);
      }
      if (pal.luces) {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
          var l = new T.DirectionalLight(col("#fff4dc"), noche ? 0.75 : 0.35);
          l.position.set(q[0] * 70, 50, q[1] * 55);
          E.add(l);
        });
      }
      this.suelo();
      this.arco(1); this.arco(-1);
      this.banderines();
      if (pal.tribuna === "pueblo") { this.tribunaPueblo(); this.alambrado(); }
      else this.estadio(pal.tribuna === "estadio_grande");
      this.horizonte();
      /* las sombras no cambian en todo el partido: se calculan una vez */
      this.gl.shadowMap.autoUpdate = false;
      this.gl.shadowMap.needsUpdate = true;
    },

    /* ── los trapos colgados del alambrado de la tribuna: franjas, sin letras ── */
    trapos: function (x0, largo, y, z, giro) {
      var self = this, r = this.r;
      var pares = [["#6ec3ec", "#f6f4ee"], ["#e8642c", "#1d1a18"], ["#f6c11d", "#0a3a22"], ["#f6f4ee", "#6ec3ec"], ["#1d1a18", "#e8642c"]];
      var n = Math.max(3, Math.floor(largo / 11));
      for (var i = 0; i < n; i++) {
        var par = pares[Math.floor(r() * pares.length)], w = 3 + r() * 3, h = 0.9 + r() * 0.5;
        var c = lienzo(64, 16), g = c.getContext("2d"), fr = 3 + Math.floor(r() * 4);
        for (var k = 0; k < fr; k++) { g.fillStyle = par[k % 2]; g.fillRect(k * 64 / fr, 0, 64 / fr + 1, 16); }
        var m = new T.Mesh(new T.PlaneGeometry(w, h, 10, 2), conViento(new T.MeshLambertMaterial({ map: texDe(c), side: T.DoubleSide }), "tela", 0.1));
        var x = x0 - largo / 2 + (i + 0.5) * largo / n + (r() - 0.5) * 3;
        var v = new T.Vector3(x, y - h / 2, z).applyEuler(new T.Euler(0, giro || 0, 0));
        m.position.copy(v); m.rotation.y = giro || 0; m.rotation.z = (r() - 0.5) * 0.06;
        self.guardarCosa(m);
      }
    },

    guardarCosa: function (o) { this.escena.add(o); return o; },

    /* ── el pasto: franjas de corte, cal y tierra gastada ── */
    suelo: function () {
      var pal = this.pal, r = this.r, k = 16;
      var cw = (LARGO + 10) * k, ch = (ANCHO + 10) * k;
      var c = lienzo(cw, ch), g = c.getContext("2d");
      var X = function (m) { return (m + LARGO / 2 + 5) * k; }, Z = function (m) { return (m + ANCHO / 2 + 5) * k; };
      var franjas = 14, ancho = cw / franjas;
      for (var i = 0; i < franjas; i++) { g.fillStyle = i % 2 ? pal.pasto[1] : pal.pasto[2]; g.fillRect(i * ancho, 0, ancho + 1, ch); }
      for (var n = 0; n < 22000; n++) {
        g.fillStyle = r() < 0.5 ? pal.pasto[0] : pal.pasto[3];
        g.globalAlpha = 0.18 + r() * 0.2;
        g.fillRect(r() * cw, r() * ch, 2, 3 + r() * 4);
      }
      g.globalAlpha = 1;
      /* la tierra: el medio, las dos áreas chicas y las peladas de la división */
      var manchas = [[0, 0, 7], [-48, 0, 6], [48, 0, 6], [-41.5, 0, 4], [41.5, 0, 4]];
      for (var p = 0; p < (pal.peladas || 0); p++) manchas.push([(r() - 0.5) * 80, (r() - 0.5) * 50, 2 + r() * 3]);
      manchas.forEach(function (m) {
        var gr = g.createRadialGradient(X(m[0]), Z(m[1]), 0, X(m[0]), Z(m[1]), m[2] * k);
        gr.addColorStop(0, pal.tierra); gr.addColorStop(0.55, pal.tierra); gr.addColorStop(1, "rgba(0,0,0,0)");
        g.globalAlpha = 0.55; g.fillStyle = gr;
        g.beginPath(); g.ellipse(X(m[0]), Z(m[1]), m[2] * k * 1.3, m[2] * k, 0, 0, Math.PI * 2); g.fill();
      });
      g.globalAlpha = 0.92;
      g.strokeStyle = "#f4fff0"; g.lineWidth = 0.13 * k;
      g.strokeRect(X(-52.5), Z(-34), 105 * k, 68 * k);
      g.beginPath(); g.moveTo(X(0), Z(-34)); g.lineTo(X(0), Z(34)); g.stroke();
      g.beginPath(); g.arc(X(0), Z(0), 9.15 * k, 0, Math.PI * 2); g.stroke();
      [-1, 1].forEach(function (s) {
        var x0 = s > 0 ? X(52.5 - 16.5) : X(-52.5);
        g.strokeRect(x0, Z(-20.16), 16.5 * k, 40.32 * k);
        var x1 = s > 0 ? X(52.5 - 5.5) : X(-52.5);
        g.strokeRect(x1, Z(-9.16), 5.5 * k, 18.32 * k);
        g.fillStyle = "#f4fff0";
        g.beginPath(); g.arc(X(s * 41.5), Z(0), 0.2 * k, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(X(s * 41.5), Z(0), 9.15 * k, s > 0 ? Math.PI - 0.93 : -0.93, s > 0 ? Math.PI + 0.93 : 0.93); g.stroke();
      });
      g.beginPath(); g.arc(X(0), Z(0), 0.2 * k, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      var t = texDe(c); t.anisotropy = 4;
      var nubes = pal.sol ? 0.2 : 0.06;
      var m = new T.Mesh(new T.PlaneGeometry(LARGO + 10, ANCHO + 10), conViento(new T.MeshLambertMaterial({ map: t }), "pasto", nubes));
      m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
      this.guardarCosa(m);
      /* la pampa alrededor: el campo, que se pierde en la bruma */
      var cp = lienzo(256, 256), gp = cp.getContext("2d");
      gp.fillStyle = pal.campo[0]; gp.fillRect(0, 0, 256, 256);
      for (n = 0; n < 3000; n++) { gp.fillStyle = r() < 0.5 ? pal.campo[1] : pal.monte_luz; gp.globalAlpha = 0.25; gp.fillRect(r() * 256, r() * 256, 3, 2); }
      var tp = texDe(cp); tp.wrapS = tp.wrapT = T.RepeatWrapping; tp.repeat.set(60, 60);
      var campo = new T.Mesh(new T.PlaneGeometry(1400, 1400), conViento(new T.MeshLambertMaterial({ map: tp }), "pasto", nubes));
      campo.rotation.x = -Math.PI / 2; campo.position.y = -0.03; campo.receiveShadow = true;
      this.guardarCosa(campo);
      /* las matas del borde, entre la cal y el alambrado, y las del campo */
      var L = [];
      for (n = 0; n < 1100; n++) {
        var lado = r() < 0.7;
        var mx = lado ? (r() - 0.5) * 112 : (r() < 0.5 ? -1 : 1) * (53.6 + r() * 2.2);
        var mz = lado ? (r() < 0.5 ? -1 : 1) * (35 + r() * 2.2) : (r() - 0.5) * 74;
        L.push([mx, mz, 0.25 + r() * 0.3]);
      }
      if (pal.tribuna === "pueblo") for (n = 0; n < 700; n++) { var a2 = r() * 6.3, d2 = 62 + r() * 40; L.push([Math.cos(a2) * d2 * 1.2, Math.sin(a2) * d2, 0.4 + r() * 0.6]); }
      this.guardarCosa(matas(L, [pal.pasto[0], pal.pasto[1], pal.monte_luz], r));
    },

    /* ── un arco con su red; s = 1 el de la derecha ── */
    arco: function (s) {
      var grupo = new T.Group(), blanco = new T.MeshLambertMaterial({ color: col("#f6f4ee") });
      var X = s * LARGO / 2, r = 0.065;
      function palo(a, b) {
        var d = new T.Vector3().subVectors(b, a);
        var m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 8), blanco);
        m.position.copy(a).addScaledVector(d, 0.5);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
        m.castShadow = true; grupo.add(m);
      }
      var V = function (x, y, z) { return new T.Vector3(x, y, z); };
      palo(V(X, 0, -AW / 2), V(X, AH, -AW / 2)); palo(V(X, 0, AW / 2), V(X, AH, AW / 2)); palo(V(X, AH, -AW / 2 - r), V(X, AH, AW / 2 + r));
      var fondoX = X + s * AP;
      palo(V(X, AH, -AW / 2), V(fondoX, AH * 0.8, -AW / 2)); palo(V(X, AH, AW / 2), V(fondoX, AH * 0.8, AW / 2));
      var mr = new T.MeshBasicMaterial({ color: col("#eef3f6"), wireframe: true, transparent: true, opacity: 0.5, fog: true });
      var red = new T.Mesh(new T.PlaneGeometry(AW, AH * 0.8, 24, 8), mr);
      red.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; red.position.set(fondoX, AH * 0.4, 0);
      red.userData.base = red.geometry.attributes.position.array.slice();
      grupo.add(red); this.redes.push(red);
      var techo = new T.Mesh(new T.PlaneGeometry(AP, AW, 4, 24), mr);
      techo.rotation.x = -Math.PI / 2; techo.rotation.z = 0; techo.position.set(X + s * AP / 2, AH * 0.9, 0); techo.rotation.y = s * 0.1;
      grupo.add(techo);
      [-1, 1].forEach(function (k) {
        var l = new T.Mesh(new T.PlaneGeometry(AP, AH * 0.9, 4, 8), mr);
        l.position.set(X + s * AP / 2, AH * 0.45, k * AW / 2); grupo.add(l);
      });
      this.guardarCosa(grupo);
      this.arcos.push(grupo);
    },

    banderines: function () {
      var self = this, palo = new T.MeshLambertMaterial({ color: col("#f4f1ea") }), tela = conViento(new T.MeshLambertMaterial({ color: col("#e8642c"), side: T.DoubleSide }), "tela", 0.12);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
        var m = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.5, 5), palo);
        m.position.set(q[0] * 52.5, 0.75, q[1] * 34); self.guardarCosa(m);
        var b = new T.Mesh(new T.PlaneGeometry(0.45, 0.32, 6, 2), tela);
        b.position.set(q[0] * 52.5 + 0.22, 1.32, q[1] * 34); self.guardarCosa(b);
      });
    },

    /* ── la hinchada: planos con la silueta de manifiesto, en instancias ── */
    gente: function (lugares, alto) {
      var self = this, pal = this.pal, r = this.r;
      var tipos = ["hincha_parado", "hincha_mate", "hincha_bombo", "hincha_bandera", "hincha_bebe"];
      var pesos = [6, 2, 1, 1, 1], bolsa = [];
      tipos.forEach(function (t, i) { for (var k = 0; k < pesos[i]; k++) bolsa.push(t); });
      var porTipo = {};
      lugares.forEach(function (l) { var t = bolsa[Math.floor(r() * bolsa.length)]; (porTipo[t] = porTipo[t] || []).push(l); });
      Object.keys(porTipo).forEach(function (tipo) {
        var alCargar = function (img) {
          if (self.muerto) return;
          var s = siluetaBlanca(img), L = porTipo[tipo];
          var geo = new T.PlaneGeometry(alto * s.asp, alto); geo.translate(0, alto / 2, 0);
          var mat = new T.MeshLambertMaterial({ map: s.tex, alphaTest: 0.4, side: T.DoubleSide });
          var im = new T.InstancedMesh(geo, mat, L.length);
          var m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), un = new T.Vector3(1, 1, 1);
          L.forEach(function (l, i) {
            e.set(0, l.giro || 0, 0); q.setFromEuler(e); v.set(l.x, l.y, l.z);
            m4.compose(v, q, un); im.setMatrixAt(i, m4);
            /* la gente queda en la sombra de la tribuna: los tonos claros de la
               paleta se apagan para que no parezcan recortes */
            im.setColorAt(i, col(pal.gente[Math.floor(r() * pal.gente.length)]).multiplyScalar(0.45 + r() * 0.3));
          });
          im.instanceMatrix.setUsage(T.DynamicDrawUsage);
          im.userData = { lugares: L, fases: L.map(function () { return r() * 6.3; }) };
          self.guardarCosa(im);
          self.hinchas.push(im);
        };
        imagen(tipo, alCargar);
      });
    },

    /* ── la tribuna de la localidad: tablones, postes y techo de chapa ── */
    tribunaPueblo: function () {
      var pal = this.pal, self = this;
      var madera = new T.MeshLambertMaterial({ color: mezclar(pal.chapa, "#5a3b22", 0.6) });
      var chapa = new T.MeshLambertMaterial({ color: col(pal.chapa), side: T.DoubleSide });
      var Z0 = -40, L = 64, X0 = -6, gradas = 6, lugares = [];
      for (var i = 0; i < gradas; i++) {
        var b = new T.Mesh(new T.BoxGeometry(L, 0.5, 1.25), madera);
        b.position.set(X0, 0.25 + i * 0.5, Z0 - i * 1.25); b.castShadow = b.receiveShadow = true; this.guardarCosa(b);
        for (var k = 0; k < 44; k++) {
          if (this.r() < 0.2) continue;
          lugares.push({ x: X0 - L / 2 + 0.8 + k * (L - 1.6) / 44 + this.r() * 0.5, y: 0.5 + i * 0.5, z: Z0 - i * 1.25 - 0.1 });
        }
      }
      for (var j = -6; j <= 6; j++) {
        var p = new T.Mesh(new T.BoxGeometry(0.22, 5.8, 0.22), madera);
        p.position.set(X0 + j * L / 12, 2.9, Z0 + 0.5); p.castShadow = true; this.guardarCosa(p);
        var p2 = new T.Mesh(new T.BoxGeometry(0.22, 7.6, 0.22), madera);
        p2.position.set(X0 + j * L / 12, 3.8, Z0 - 7.4); this.guardarCosa(p2);
      }
      var techo = new T.Mesh(new T.BoxGeometry(L + 3, 0.12, 9.2), chapa);
      techo.position.set(X0, 6.75, Z0 - 3.4); techo.rotation.x = -0.13; techo.castShadow = true; this.guardarCosa(techo);
      var fondo = new T.Mesh(new T.BoxGeometry(L, 7.4, 0.18), madera);
      fondo.position.set(X0, 3.7, Z0 - 8); this.guardarCosa(fondo);
      this.gente(lugares, 1.5);
      this.trapos(X0, L - 4, 0.95, Z0 + 0.66, 0);
      /* el banco de suplentes, de este lado */
      var banco = new T.Mesh(new T.BoxGeometry(8, 1.9, 1.6), new T.MeshLambertMaterial({ color: mezclar(pal.chapa, "#ffffff", 0.25) }));
      banco.position.set(0, 0.95, 38.5); banco.castShadow = true; self.guardarCosa(banco);
    },

    /* ── el estadio: gradas de cemento en los cuatro lados y torres de luz ── */
    estadio: function (grande) {
      var pal = this.pal, self = this;
      var cemento = new T.MeshLambertMaterial({ color: mezclar(pal.lejos, "#9a9a92", 0.55) });
      var techoM = new T.MeshLambertMaterial({ color: col(pal.chapa), side: T.DoubleSide });
      var pisos = grande ? 2 : 1, filas = grande ? 7 : 8, lugares = [];
      function bandeja(cx, cz, largo, giro, separacion) {
        var g = new T.Group(); g.position.set(cx, 0, cz); g.rotation.y = giro;
        for (var p = 0; p < pisos; p++) {
          var y0 = p * (filas * 0.55 + 1.6), z0 = -p * (filas * 0.9 + 1.2);
          for (var f = 0; f < filas; f++) {
            var esc = new T.Mesh(new T.BoxGeometry(largo, 0.55, 0.9), cemento);
            esc.position.set(0, y0 + 0.28 + f * 0.55, z0 - f * 0.9); esc.receiveShadow = true; g.add(esc);
            for (var k = 0; k < largo / separacion; k++) {
              if (self.r() < 0.12) continue;
              var lx = -largo / 2 + 0.6 + k * separacion + self.r() * 0.3;
              var w = new T.Vector3(lx, y0 + 0.56 + f * 0.55, z0 - f * 0.9 - 0.1).applyEuler(new T.Euler(0, giro, 0));
              lugares.push({ x: cx + w.x, y: w.y, z: cz + w.z, giro: giro });
            }
          }
          var baranda = new T.Mesh(new T.BoxGeometry(largo, 1.1, 0.25), cemento);
          baranda.position.set(0, y0 + 0.55, z0 + 0.6); g.add(baranda);
        }
        var alto = pisos * (filas * 0.55 + 1.6), fondoZ = -pisos * (filas * 0.9 + 1.2);
        var pared = new T.Mesh(new T.BoxGeometry(largo, alto + 2, 0.4), cemento);
        pared.position.set(0, (alto + 2) / 2, fondoZ); g.add(pared);
        if (grande) {
          var techo = new T.Mesh(new T.BoxGeometry(largo + 2, 0.3, -fondoZ * 0.8), techoM);
          techo.position.set(0, alto + 2.5, fondoZ * 0.6); techo.rotation.x = 0.06; g.add(techo);
        }
        self.guardarCosa(g);
      }
      var sep = grande ? 0.95 : 1.1;
      bandeja(0, -39, 112, 0, sep);
      this.trapos(0, 100, 1.05, -38.3, 0);
      bandeja(0, 39, 112, Math.PI, sep);
      bandeja(60, 0, 74, -Math.PI / 2, sep);
      bandeja(-60, 0, 74, Math.PI / 2, sep);
      this.gente(lugares, 1.45);
      /* las torres de luz en las esquinas */
      var fierro = new T.MeshLambertMaterial({ color: col("#5d6470") });
      var foco = new T.MeshBasicMaterial({ color: col(pal.luces ? "#fffbe8" : "#c9ccd2"), fog: false });
      var halo = null;
      if (pal.luces) {
        var hc = lienzo(64, 64), hg = hc.getContext("2d"), gr = hg.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, "rgba(255,250,230,0.95)"); gr.addColorStop(0.25, "rgba(255,240,200,0.45)"); gr.addColorStop(1, "rgba(255,240,200,0)");
        hg.fillStyle = gr; hg.fillRect(0, 0, 64, 64);
        halo = texDe(hc);
      }
      /* los flashes de las fotos en la tribuna: se prenden con el gol */
      var fc = lienzo(16, 16), fg = fc.getContext("2d"), frr = fg.createRadialGradient(8, 8, 0, 8, 8, 8);
      frr.addColorStop(0, "rgba(255,255,255,1)"); frr.addColorStop(1, "rgba(255,255,255,0)");
      fg.fillStyle = frr; fg.fillRect(0, 0, 16, 16);
      var fmat = new T.SpriteMaterial({ map: texDe(fc), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
      this.flashes = [];
      for (var fi = 0; fi < 40 && lugares.length; fi++) {
        var lu = lugares[Math.floor(this.r() * lugares.length)];
        var fsp = new T.Sprite(fmat); fsp.position.set(lu.x, lu.y + 1.3, lu.z); fsp.scale.set(1.6, 1.6, 1); fsp.visible = false;
        this.guardarCosa(fsp); this.flashes.push(fsp);
      }
      var altoTorre = grande ? 46 : 32;
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
        var x = q[0] * 66, z = q[1] * 47;
        var palo = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, altoTorre, 6), fierro);
        palo.position.set(x, altoTorre / 2, z); self.guardarCosa(palo);
        var panel = new T.Mesh(new T.BoxGeometry(7, 4.2, 0.6), fierro);
        panel.position.set(x, altoTorre + 1.5, z); panel.lookAt(0, altoTorre * 0.4, 0); self.guardarCosa(panel);
        var luzP = new T.Mesh(new T.PlaneGeometry(6.4, 3.6), foco);
        luzP.position.copy(panel.position).add(new T.Vector3(-x, 0, -z).normalize().multiplyScalar(0.35)); luzP.lookAt(0, altoTorre * 0.4, 0);
        self.guardarCosa(luzP);
        if (halo) {
          var sp = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
          sp.position.copy(luzP.position); sp.scale.set(26, 26, 1); self.guardarCosa(sp);
        }
      });
    },

    /* ── el alambrado de la localidad, alrededor de la cancha ── */
    alambrado: function () {
      var madera = new T.MeshLambertMaterial({ color: col("#8a6a48") }), pts = [];
      var X = 56, Z = 37.5, paso = 3;
      for (var x = -X; x <= X; x += paso) { pts.push([x, Z]); pts.push([x, -Z]); }
      for (var z = -Z + paso; z < Z; z += paso) { pts.push([X, z]); pts.push([-X, z]); }
      var geo = new T.BoxGeometry(0.12, 1.25, 0.12);
      var im = new T.InstancedMesh(geo, madera, pts.length), m4 = new T.Matrix4();
      pts.forEach(function (p, i) { m4.makeTranslation(p[0], 0.62, p[1]); im.setMatrixAt(i, m4); });
      im.castShadow = true;
      this.guardarCosa(im);
      var hilos = [];
      [0.45, 0.8, 1.15].forEach(function (y) {
        [[-X, Z, X, Z], [-X, -Z, X, -Z], [X, -Z, X, Z], [-X, -Z, -X, Z]].forEach(function (s) { hilos.push(s[0], y, s[1], s[2], y, s[3]); });
      });
      var gl = new T.BufferGeometry(); gl.setAttribute("position", new T.Float32BufferAttribute(hilos, 3));
      this.guardarCosa(new T.LineSegments(gl, new T.LineBasicMaterial({ color: col("#4a4a44") })));
    },

    /* ── lo que está lejos: caldenes, el monte, el molino y el tanque ── */
    horizonte: function () {
      var self = this, pal = this.pal, r = this.r, noche = !!(pal.luces && !pal.sol);
      var tinte = pal.tinte_ilustrado ? col(pal.tinte_ilustrado) : col("#ffffff");
      var conCalden = function (img) {
        if (self.muerto) return;
        var t = texDe(img), asp = img.width / img.height;
        var mat = new T.SpriteMaterial({ map: t, alphaTest: 0.35, color: tinte, fog: true });
        var cerca = [[72, -24, 11], [80, 20, 13], [-78, -18, 12], [-70, 30, 10], [24, -70, 14], [-30, -66, 12], [58, -58, 10], [-60, -54, 13], [100, -40, 12], [-104, 44, 13], [96, 60, 11], [-20, 76, 12], [36, 82, 10]];
        if (pal.tribuna === "estadio_grande") cerca = cerca.filter(function (c) { return Math.hypot(c[0], c[1]) > 95; });
        cerca.forEach(function (c) {
          var s = new T.Sprite(mat); s.center.set(0.5, 0.02);
          s.position.set(c[0], 0, c[1]); s.scale.set(c[2] * asp, c[2], 1); self.guardarCosa(s);
        });
        /* el monte: la línea de caldenes chicos sobre el horizonte */
        var lejos = new T.SpriteMaterial({ map: t, alphaTest: 0.35, color: mezclar(pal.monte, "#000000", noche ? 0.2 : 0), fog: true });
        for (var i = 0; i < 70; i++) {
          var a = r() * Math.PI * 2, d = 170 + r() * 110, h = 7 + r() * 6;
          var s2 = new T.Sprite(lejos); s2.center.set(0.5, 0.02);
          s2.position.set(Math.cos(a) * d * 1.3, 0, Math.sin(a) * d); s2.scale.set(h * asp, h, 1); self.guardarCosa(s2);
        }
      };
      imagen("calden", conCalden);
      this.molino(-92, -78);
      this.molino(118, 70);
    },

    molino: function (x, z) {
      var fierro = new T.MeshLambertMaterial({ color: col("#6b6e72") }), chapa = new T.MeshLambertMaterial({ color: col("#b9bcbf"), side: T.DoubleSide });
      var g = new T.Group(), alto = 12;
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
        var pata = new T.Mesh(new T.BoxGeometry(0.16, alto, 0.16), fierro);
        pata.position.set(q[0] * 1.1, alto / 2, q[1] * 1.1); pata.rotation.z = -q[0] * 0.085; pata.rotation.x = q[1] * 0.085; g.add(pata);
      });
      for (var y = 2; y < alto; y += 2.5) {
        var w = 2.2 * (1 - y / alto * 0.85);
        [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (q) {
          var trav = new T.Mesh(new T.BoxGeometry(q[0] ? 0.08 : w * 2, 0.08, q[0] ? w * 2 : 0.08), fierro);
          trav.position.set(q[0] * w, y, q[1] * w); g.add(trav);
        });
      }
      var rueda = new T.Group(); rueda.position.set(0, alto + 0.4, 0.6);
      for (var k = 0; k < 18; k++) {
        var aspa = new T.Mesh(new T.BoxGeometry(0.34, 2.2, 0.04), chapa);
        aspa.position.set(0, 1.3, 0); var eje = new T.Group(); eje.rotation.z = k / 18 * Math.PI * 2; eje.add(aspa); rueda.add(eje);
      }
      g.add(rueda); this.aspas.push(rueda);
      var cola = new T.Mesh(new T.BoxGeometry(0.05, 1.2, 2.6), chapa); cola.position.set(0, alto + 0.4, -1.8); g.add(cola);
      var tanque = new T.Mesh(new T.CylinderGeometry(4.5, 4.5, 1.4, 24, 1, true), chapa);
      tanque.position.set(7, 0.7, 2); g.add(tanque);
      g.position.set(x, 0, z); g.lookAt(0, 0, 0); g.rotation.x = 0; g.rotation.z = 0;
      g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
      this.guardarCosa(g);
    },

    /* ── el cielo de cada plano: la pintura de cine_arte.js con el horizonte
       donde cae el horizonte del 3D ── */
    fondo: function (clave, alto, yHor) {
      if (this.fondos[clave]) return this.fondos[clave];
      var P = window.PampaPintor, pal = this.pal, r = rngDe(clave + this.ambId);
      var c = lienzo(SW, alto), g = c.getContext("2d");
      try {
        if (!P) throw new Error("sin pintor");
        P.cielo(g, yHor + 4, pal, r);
        var sol = P.sol(g, yHor, pal);
        P.nubes(g, yHor, pal, r, sol ? sol.x : null);
      } catch (e) {
        var gr = g.createLinearGradient(0, 0, 0, yHor);
        pal.cielo.forEach(function (cc, i) { gr.addColorStop(i / (pal.cielo.length - 1), cc); });
        g.fillStyle = gr; g.fillRect(0, 0, SW, alto);
      }
      g.fillStyle = pal.bruma; g.fillRect(0, yHor + 3, SW, alto);
      var t = texDe(c);
      this.fondos[clave] = t;
      return t;
    },

    /* ── la cámara a nivel con el lente corrido: f es la distancia focal en
       pixeles de pantalla (960x540), (cx, hy) el centro óptico y el
       horizonte en pantalla, w x h el tamaño del plano ── */
    lente: function (f, cx, hy, w, h) {
      var n = this.cam.near, k = n / f;
      this.cam.projectionMatrix.makePerspective(-cx * k, (w - cx) * k, hy * k, (hy - h) * k, n, this.cam.far);
      this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    },

    /* ── el latido de lo que vive: hinchada, aspas del molino, red ── */
    vivir: function (dt, hin) {
      this.t += dt;
      RELOJ.value = this.t;
      var t = this.t;
      this.aspas.forEach(function (a) { a.rotation.z -= dt * 1.4; });
      var amp = hin ? Math.max(0, hin.amp) * 0.045 : 0.08, vel = hin ? hin.vel || 1 : 1, baja = hin ? (hin.hundida || 0) * 0.05 : 0;
      var ht = hin ? hin.t : t;
      var m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), un = new T.Vector3(1, 1, 1);
      this.hinchas.forEach(function (im) {
        var L = im.userData.lugares, F = im.userData.fases;
        for (var i = 0; i < L.length; i++) {
          var salto = Math.abs(Math.sin(ht * 3 + F[i])) * amp - baja;
          e.set(0, L[i].giro || 0, 0); q.setFromEuler(e); v.set(L[i].x, L[i].y + salto, L[i].z);
          m4.compose(v, q, un); im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      });
      if (this.flashes) {
        var fiesta = this.golRed != null && t - this.golRed < 3.5;
        this.flashes.forEach(function (f) { f.visible = fiesta && Math.random() < 0.08; });
      }
      if (this.golRed != null) {
        var tg = t - this.golRed, red = this.redes[this.golLado > 0 ? 0 : 1];
        var amp2 = Math.exp(-tg * 2.4) * Math.sin(Math.min(tg * 10, 1.57)) * 0.9;
        var g = red.geometry.attributes.position, b = red.userData.base;
        for (var n = 0; n < g.count; n++) {
          var d = Math.hypot(b[n * 3] - this.golZ, b[n * 3 + 1]);
          g.array[n * 3 + 2] = amp2 * Math.max(0, 1 - d / 3);
        }
        g.needsUpdate = true;
        if (tg > 3) { this.golRed = null; }
      }
    },

    /* el aparato no da: el grano se agranda (menos pixeles para dibujar) */
    bajarCalidad: function () {
      if (this.baja) return false;
      this.baja = true;
      this.rt.setSize(320, 180);
      return true;
    },

    redGol: function (lado, z) { this.golRed = this.t; this.golLado = lado; this.golZ = z || 0; },

    /* ── dibujar un plano ── */
    dibujar: function (plano) {
      var gl = this.gl, cam = this.cam;
      this.arcos.forEach(function (a) { a.visible = true; });
      if (plano.sinArco === 2) this.arcos.forEach(function (a) { a.visible = false; });
      else if (plano.sinArco) this.arcos[plano.sinArco > 0 ? 0 : 1].visible = false;
      cam.position.set(plano.x, plano.y, plano.z);
      cam.rotation.set(0, plano.giro || 0, 0);
      cam.updateMatrixWorld();
      var esPanel = plano.modo === "panel";
      var w = SW, h = esPanel ? PANEL_H * 2 : SH;
      this.lente(plano.f, plano.cx != null ? plano.cx : w / 2, plano.hy, w, h);
      this.escena.background = this.fondo(plano.fondo, h, plano.hy);
      /* 1 · la cancha, chica, en el render target */
      var tw = this.rt.width, th = this.rt.height;
      var rh = esPanel ? Math.round(th * PANEL_H / RH) : th;
      this.rt.viewport.set(0, th - rh, tw, rh); this.rt.scissor.set(0, th - rh, tw, rh); this.rt.scissorTest = true;
      gl.setRenderTarget(this.rt);
      gl.render(this.escena, cam);
      /* 2 · agrandada sin suavizar al lienzo del juego */
      gl.setRenderTarget(null);
      var mh = esPanel ? PANEL_SH : SH;
      var uv = this.blitQuad.material.map;
      uv.offset.set(0, (th - rh) / th); uv.repeat.set(1, rh / th);
      gl.setViewport(0, SH - mh, SW, mh); gl.setScissor(0, SH - mh, SW, mh);
      gl.render(this.blitEscena, this.blitCam);
    },

    liberar: function () {
      this.muerto = true;
      this.escena.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      for (var k in this.fondos) this.fondos[k].dispose();
      this.fondos = {};
      this.rt.dispose();
      this.blitQuad.geometry.dispose(); this.blitQuad.material.dispose();
      this.gl.renderLists.dispose();
      this.gl.dispose();
      try { this.gl.forceContextLoss(); } catch (e) { /* ya estaba perdido */ }
      this.hinchas = []; this.redes = []; this.aspas = []; this.arcos = [];
    },

    contar: function () { var i = this.gl.info.memory; return { geometrias: i.geometries, texturas: i.textures }; }
  };

  /* ================================================================ SHADERS
     El viento es uno solo para todo: la misma racha que aclara el pasto
     inclina las matas y hace flamear las telas. Las nubes pasan y dejan su
     sombra en la cancha. Todo cuelga del mismo reloj (RELOJ), que avanza
     quien dibuja. */
  var RELOJ = { value: 0 };
  var RUIDO = [
    "float pHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float pRuido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(pHash(i), pHash(i + vec2(1.0, 0.0)), f.x), mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0, 1.0)), f.x), f.y); }",
    "float pFbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * pRuido(p); p *= 2.03; a *= 0.5; } return s; }",
    "float pRacha(vec2 p, float t){ return sin(p.x * 0.35 + t * 1.3 + sin(p.y * 0.5 + t * 0.7) * 1.5); }"
  ].join("\n");
  var VERT = {
    pasto: "vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;",
    tela: "transformed.z += sin(uv.x * 9.0 - uReloj * 5.0 + position.y * 2.0) * uFuerza * uv.x; vMundo = vec3(0.0);",
    mata: [
      "#ifdef USE_INSTANCING",
      "vec3 raiz = instanceMatrix[3].xyz;",
      "#else",
      "vec3 raiz = vec3(0.0);",
      "#endif",
      "transformed.x += (pRacha(raiz.xz, uReloj) * 0.6 + sin(uReloj * 3.1 + raiz.z * 2.0) * 0.25) * uFuerza * uv.y * uv.y; vMundo = vec3(0.0);"
    ].join("\n")
  };
  var FRAG_PASTO = [
    "float racha = pRacha(vMundo.xz, uReloj) * 0.5 + 0.5;",
    "diffuseColor.rgb *= 0.93 + 0.12 * racha;",
    "float nube = smoothstep(0.48, 0.72, pFbm(vMundo.xz * 0.035 + vec2(uReloj * 0.02, uReloj * 0.008)));",
    "diffuseColor.rgb *= 1.0 - uFuerza * nube;"
  ].join("\n");
  /* tipo: "pasto" (rachas y sombra de nubes; fuerza = cuánto oscurece la
     nube), "tela" (flamea desde el borde atado) o "mata" (se inclina desde
     la raíz) */
  function conViento(mat, tipo, fuerza) {
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uReloj = RELOJ;
      sh.uniforms.uFuerza = { value: fuerza };
      sh.vertexShader = "uniform float uReloj; uniform float uFuerza; varying vec3 vMundo;\n" + RUIDO + "\n" +
        sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + VERT[tipo]);
      if (tipo === "pasto") {
        sh.fragmentShader = "uniform float uReloj; uniform float uFuerza; varying vec3 vMundo;\n" + RUIDO + "\n" +
          sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n" + FRAG_PASTO);
      }
    };
    mat.customProgramCacheKey = function () { return "viento_" + tipo; };
    return mat;
  }

  /* las matas de pasto: tres hojas por mata, en instancias, que el viento
     inclina. lugares: [[x, z, alto], ...] */
  function matas(lugares, tonos, r) {
    var pos = [], uv = [], k, a, c, s, w = 0.07;
    for (k = 0; k < 3; k++) {
      a = k * 2.1; c = Math.cos(a); s = Math.sin(a);
      pos.push(-w * c, 0, -w * s, w * c, 0, w * s, c * 0.12, 1, s * 0.12);
      uv.push(0, 0, 1, 0, 0.5, 1);
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    var mat = conViento(new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), "mata", 0.3);
    var im = new T.InstancedMesh(g, mat, lugares.length);
    var m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
    lugares.forEach(function (l, i) {
      e.set(0, r() * 6.3, 0); q.setFromEuler(e); v.set(l[0], 0, l[1]); sc.set(1, l[2], 1);
      m4.compose(v, q, sc); im.setMatrixAt(i, m4);
      im.setColorAt(i, col(tonos[Math.floor(r() * tonos.length)]));
    });
    im.receiveShadow = true;
    return im;
  }

  /* el cielo con shader: el degradé de la paleta, el sol con su halo, nubes
     de borde duro (cel de anime de los 80) que se corren, y estrellas de noche */
  function cieloVivo(pal) {
    var noche = !!(pal.luces && !pal.sol), S = pal.sol;
    var az = S ? (S.x - 0.5) * 1.6 : 0, el = S ? 0.12 + (1 - S.y) * 0.5 : 0.5;
    var mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        c0: { value: col(pal.cielo[0]) }, c1: { value: col(pal.cielo[1]) }, c2: { value: col(pal.cielo[2]) }, c3: { value: col(pal.cielo[3]) },
        uSol: { value: new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize() },
        uSolCol: { value: col(S ? S.halo : "#000000") }, uSolOn: { value: S ? 1 : 0 }, uNoche: { value: noche ? 1 : 0 },
        uNubeLuz: { value: col(pal.nube.luz) }, uNubeSombra: { value: col(pal.nube.sombra) }, uReloj: RELOJ
      },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: [
        "uniform vec3 c0, c1, c2, c3, uSol, uSolCol, uNubeLuz, uNubeSombra; uniform float uSolOn, uNoche, uReloj; varying vec3 vDir;",
        RUIDO,
        "void main(){",
        "  vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0);",
        "  vec3 c = mix(c3, c2, smoothstep(0.0, 0.1, h)); c = mix(c, c1, smoothstep(0.08, 0.38, h)); c = mix(c, c0, smoothstep(0.3, 0.85, h));",
        "  float s = max(dot(d, uSol), 0.0);",
        "  c += uSolCol * (smoothstep(0.9985, 0.9992, s) * 1.2 + pow(s, 14.0) * 0.3) * uSolOn;",
        "  vec2 p = d.xz / (d.y + 0.22) * 1.5 + vec2(uReloj * 0.012, 0.0);",
        "  float n = pFbm(p * 1.25);",
        "  float m = smoothstep(0.55, 0.58, n) * smoothstep(0.015, 0.14, h);",
        "  vec3 nube = mix(uNubeSombra, uNubeLuz, smoothstep(0.66, 0.68, n + s * 0.12));",
        "  c = mix(c, nube, m * 0.95);",
        "  float e = step(0.9975, pHash(floor(d.xz / (d.y + 0.4) * 90.0)));",
        "  c += e * uNoche * (1.0 - m) * smoothstep(0.05, 0.3, h) * 0.9;",
        "  gl_FragColor = vec4(c, 1.0);",
        "  #include <colorspace_fragment>",
        "}"
      ].join("\n")
    });
    var m = new T.Mesh(new T.SphereGeometry(300, 24, 16), mat);
    m.frustumCulled = false; m.renderOrder = -10;
    return m;
  }

  /* el acabado del lienzo: viñeta suave y la paleta recortada con trama,
     como una pantalla de los 80 */
  function conAcabado(mat) {
    mat.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", [
        "#include <dithering_fragment>",
        "vec2 q = vMapUv - 0.5;",
        "gl_FragColor.rgb *= 1.0 - dot(q, q) * 0.3;",
        "float trama = mod(floor(gl_FragCoord.x * 0.5) + floor(gl_FragCoord.y * 0.5) * 2.0, 4.0) / 4.0 - 0.375;",
        "gl_FragColor.rgb = floor(gl_FragColor.rgb * 28.0 + 0.5 + trama) / 28.0;"
      ].join("\n"));
    };
    mat.customProgramCacheKey = function () { return "acabado"; };
    return mat;
  }

  /* el lienzo de un mundo: dibuja chico, agranda con pixel nítido y le da
     el acabado. Lo usan los mundos que no parten la pantalla (el barrio). */
  function Lienzo() {
    this.cv = lienzo(SW, SH);
    this.gl = new T.WebGLRenderer({ canvas: this.cv, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    this.gl.setPixelRatio(1); this.gl.setSize(SW, SH, false);
    this.gl.outputColorSpace = T.SRGBColorSpace;
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = T.PCFShadowMap;
    this.rt = new T.WebGLRenderTarget(RW, RH, { magFilter: T.NearestFilter, minFilter: T.NearestFilter, depthBuffer: true });
    this.rt.texture.colorSpace = T.SRGBColorSpace;
    this.blitEscena = new T.Scene();
    this.blitCam = new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.blitQuad = new T.Mesh(new T.PlaneGeometry(1, 1), conAcabado(new T.MeshBasicMaterial({ map: this.rt.texture, depthTest: false, depthWrite: false })));
    this.blitQuad.position.set(0.5, 0.5, 0);
    this.blitEscena.add(this.blitQuad);
  }
  Lienzo.prototype = {
    dibujar: function (escena, cam) {
      this.gl.setRenderTarget(this.rt); this.gl.render(escena, cam);
      this.gl.setRenderTarget(null); this.gl.render(this.blitEscena, this.blitCam);
    },
    bajar: function () { if (this.baja) return false; this.baja = true; this.rt.setSize(320, 180); return true; },
    liberar: function (escena) {
      if (escena) escena.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
      });
      this.rt.dispose(); this.blitQuad.geometry.dispose(); this.blitQuad.material.dispose();
      this.gl.renderLists.dispose(); this.gl.dispose();
      try { this.gl.forceContextLoss(); } catch (e) { /* ya estaba perdido */ }
    }
  };

  window.PampaCancha3D = {
    hayWebGL: hayWebGL,
    prendida: prendida,
    guardar: guardar,
    Mundo: Mundo,
    RW: RW, RH: RH, PANEL_H: PANEL_H,
    fx: { reloj: RELOJ, imagen: imagen, conViento: conViento, matas: matas, cieloVivo: cieloVivo, lienzo: lienzo, texDe: texDe, rngDe: rngDe },
    Lienzo: Lienzo,
    vivos: 0
  };

})();
