/* ============================================================================
   PAMPA STAR · phaser/scenes/modelos3d.js — LOS 22 MODELADOS EN BLENDER

   Dic 2026, pedido de Rodri: que en la cancha 3D a pantalla entera corran
   personajes modelados y no los dibujos parados en el pasto. Los cuatro GLB
   (jugador, jugadora, arquero, arquera) salen de herramientas/blender/
   personajes.py y viven en assets/modelos/.

   El archivo no trae color: toda la malla lee un lienzo de 256x256 que acá se
   pinta por jugador. Arriba la tela del torso (el frente en u = 0,75 y la
   espalda, con el número, en u = 0,25); abajo las casillas de color liso y la
   cara. El contorno de tinta es la misma malla inflada y dibujada del revés,
   como en muneco3d.js.

     PampaModelos.cargar(fn)        → fn(juego) con los cuatro leídos, o fn(null)
     PampaModelos.crear(juego, o)   → una instancia vestida, con su animación
     PampaModelos.animar(m, cual, dt)
   ========================================================================== */
(function () {
  "use strict";
  var T = window.THREE;
  if (!T || !T.GLTFLoader) return;

  var NOMBRES = ["jugador", "jugadora", "arquero", "arquera"];
  var CASILLAS = ["piel", "pelo", "manga", "brazo", "antebrazo", "mano", "pantalon", "medias", "botines"];
  var CORTE_DE = { clasico: "corto", colorado: "corto", rulos: "rulos", tranqui: "rulos", melena: "melena", rapado: "rapado", flequillo: "flequillo", mohicano: "mohicano" };
  var TINTA = new T.MeshBasicMaterial({ color: 0x1b1420, side: T.BackSide });
  var GROSOR = 0.03;
  /* el dibujo animado no se mueve en cada cuadro: la pose cambia 12 veces por segundo */
  var PASO = 1 / 12;

  var bytes = null, pedido = null;
  function bajar() {
    if (!pedido) {
      pedido = Promise.all(NOMBRES.map(function (n) {
        return fetch("../assets/modelos/" + n + ".glb").then(function (r) {
          if (!r.ok) throw new Error(n + ".glb: " + r.status);
          return r.arrayBuffer();
        });
      })).then(function (l) { bytes = l; });
    }
    return pedido;
  }

  function inflada(geo) {
    var c = geo.clone(), p = c.attributes.position, n = c.attributes.normal;
    for (var i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * GROSOR, p.getY(i) + n.getY(i) * GROSOR, p.getZ(i) + n.getZ(i) * GROSOR);
    return c;
  }

  /* a cada malla se le suma su contorno una sola vez; las copias lo heredan */
  function conTinta(escena) {
    var mallas = [];
    escena.traverse(function (o) { if (o.isMesh) mallas.push(o); });
    mallas.forEach(function (o) {
      var t;
      if (o.isSkinnedMesh) { t = new T.SkinnedMesh(inflada(o.geometry), TINTA); t.bind(o.skeleton, o.bindMatrix); o.parent.add(t); }
      else { t = new T.Mesh(inflada(o.geometry), TINTA); o.add(t); }
      t.name = "tinta"; t.frustumCulled = false; o.frustumCulled = false;
    });
  }

  /* los cuatro archivos, leídos para ESTE partido: el mundo los libera al irse */
  function cargar(fn) {
    bajar().then(function () {
      var cargador = new T.GLTFLoader(), juego = {}, faltan = NOMBRES.length;
      NOMBRES.forEach(function (n, i) {
        cargador.parse(bytes[i].slice(0), "", function (g) {
          conTinta(g.scene);
          juego[n] = { escena: g.scene, clips: g.animations };
          if (--faltan === 0) fn(juego);
        }, function (e) { console.error("[modelos3d] " + n + ": " + (e && e.message)); if (faltan > 0) { faltan = -1; fn(null); } });
      });
    }).catch(function (e) { console.error("[modelos3d] no se pudieron bajar: " + (e && e.message)); fn(null); });
  }

  /* una copia con su propio esqueleto (lo que hace SkeletonUtils.clone de three) */
  function copiar(origen) {
    var copia = origen.clone(), deOrigen = new Map(), deCopia = new Map();
    (function par(a, b) { deOrigen.set(b, a); deCopia.set(a, b); for (var i = 0; i < a.children.length; i++) par(a.children[i], b.children[i]); })(origen, copia);
    copia.traverse(function (o) {
      if (!o.isSkinnedMesh) return;
      var viejo = deOrigen.get(o).skeleton;
      o.skeleton = viejo.clone();
      o.skeleton.bones = viejo.bones.map(function (h) { return deCopia.get(h); });
      o.bind(o.skeleton, o.bindMatrix);
    });
    return copia;
  }

  /* la cara: 96x96 desde (128, 160); el centro de la cabeza cae en el medio.
     El gesto cambia ojos, cejas y boca: neutro, feliz, esfuerzo, triste,
     grito. Todo con rectángulos y elipses, a escalones, como el resto del pixel */
  function cara(g, piel, gesto, rasgos) {
    g.fillStyle = piel; g.fillRect(128, 160, 96, 96);
    var TN = "#1b1420", n;
    rasgos = rasgos || {};
    /* las arrugas de la frente y de los ojos, un tono más oscuro que la piel */
    if (rasgos.arrugas) {
      g.fillStyle = rasgos.arrugas;
      g.fillRect(160, 190, 32, 2); g.fillRect(164, 184, 24, 2);
      g.fillRect(143, 226, 6, 2); g.fillRect(203, 226, 6, 2);
    }
    [-1, 1].forEach(function (s) {
      var x = 176 + s * 19, y = 219;
      if (gesto === "feliz") {
        /* el ojo que sonríe: un arco hacia arriba, en tres escalones */
        g.fillStyle = TN; g.fillRect(x - 9, y + 1, 5, 4); g.fillRect(x - 5, y - 3, 10, 4); g.fillRect(x + 4, y + 1, 5, 4);
      } else {
        g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, y, 9, gesto === "grito" ? 14 : 13, 0, 0, 6.3); g.fill();
        g.fillStyle = TN; g.beginPath(); g.ellipse(x + s, y + 1, 6, gesto === "triste" ? 8 : 10, 0, 0, 6.3); g.fill();
        g.fillStyle = "#ffffff"; g.fillRect(x - 4, y - 7, 4, 4);
      }
      /* la ceja: baja hacia la nariz en el esfuerzo y hacia afuera en la tristeza */
      var cae = gesto === "esfuerzo" ? 2 : (gesto === "triste" ? -2 : 0), sube = gesto === "grito" || gesto === "feliz" ? -4 : 0;
      g.fillStyle = TN;
      if (!cae) g.fillRect(x - 11, y - 20 + sube, 22, 4);
      else for (n = 0; n < 4; n++) g.fillRect(x - 11 + n * 6, y - 20 + (s > 0 ? 3 - n : n) * cae - (cae > 0 ? 3 : -3), 6, 4);
    });
    g.fillStyle = TN;
    if (gesto === "feliz") {
      g.beginPath(); g.ellipse(176, 237, 11, 10, 0, 0, Math.PI); g.fill();
      g.fillStyle = "#ffffff"; g.fillRect(168, 237, 16, 3);
    } else if (gesto === "esfuerzo") {
      g.fillRect(165, 237, 22, 10); g.fillStyle = "#ffffff"; g.fillRect(167, 239, 18, 6);
      g.fillStyle = TN; g.fillRect(175, 239, 2, 6);
    } else if (gesto === "grito") {
      g.beginPath(); g.ellipse(176, 242, 9, 8, 0, 0, 6.3); g.fill();
      g.fillStyle = "#c2452f"; g.beginPath(); g.ellipse(176, 246, 5, 3, 0, 0, 6.3); g.fill();
    } else if (gesto === "triste") {
      g.fillRect(170, 241, 12, 3); g.fillRect(166, 244, 5, 3); g.fillRect(181, 244, 5, 3);
    } else g.fillRect(169, 241, 14, 3);
    if (rasgos.bigote) { g.fillStyle = rasgos.bigote; g.fillRect(163, 232, 26, 6); g.fillRect(160, 236, 5, 5); g.fillRect(187, 236, 5, 5); }
    if (rasgos.barba) { g.fillStyle = rasgos.barba; g.fillRect(150, 246, 52, 10); g.fillRect(146, 236, 8, 14); g.fillRect(198, 236, 8, 14); }
    if (rasgos.cachetes) { g.fillStyle = rasgos.cachetes; g.fillRect(140, 232, 12, 8); g.fillRect(200, 232, 12, 8); }
    /* los anteojos: el marco de cada vidrio y el puente, en tinta */
    if (rasgos.anteojos) {
      g.fillStyle = rasgos.anteojos;
      [157, 195].forEach(function (x) { g.fillRect(x - 14, 203, 28, 3); g.fillRect(x - 14, 232, 28, 3); g.fillRect(x - 14, 203, 3, 32); g.fillRect(x + 11, 203, 3, 32); });
      g.fillRect(171, 214, 10, 3);
    }
  }

  function lienzoDe(o) {
    var c = document.createElement("canvas"), g, i;
    c.width = c.height = 256; g = c.getContext("2d");
    g.fillStyle = o.camiseta; g.fillRect(0, 0, 256, 128);
    if (o.rayas) { g.fillStyle = o.camiseta2; for (i = 0; i < 4; i++) g.fillRect(0, 18 + i * 30, 256, 15); }
    g.fillStyle = o.cuello || o.camiseta2 || "#f6f4ee"; g.fillRect(0, 0, 256, 7);
    if (o.cierre) { g.fillStyle = o.cierre; g.fillRect(192 - (o.cierreAncho || 8) / 2, 0, o.cierreAncho || 8, 128); }
    if (o.numero != null) {
      g.fillStyle = o.colorNumero; g.strokeStyle = "#1b1420"; g.lineWidth = 6; g.lineJoin = "round";
      g.font = "52px " + ((window.PF && window.PF.display) || "monospace"); g.textAlign = "center"; g.textBaseline = "middle";
      g.strokeText(String(o.numero), 64, 68); g.fillText(String(o.numero), 64, 68);
    }
    var color = { piel: o.piel, pelo: o.pelo, manga: o.camiseta, brazo: o.mangaLarga ? o.camiseta : o.piel, antebrazo: o.mangaLarga ? o.camiseta : o.piel, mano: o.guantes || o.piel, pantalon: o.pantalon, medias: o.medias, botines: o.botines || "#1d1a18" };
    CASILLAS.forEach(function (k, n) { g.fillStyle = color[k]; g.fillRect((n % 8) * 32, 128 + Math.floor(n / 8) * 32, 32, 32); });
    cara(g, o.piel, "neutro", o.rasgos);
    var t = new T.CanvasTexture(c);
    t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false;
    t._g = g; t._piel = o.piel; t._rasgos = o.rasgos || null;
    return t;
  }

  /* o: mujer, arquero, rival, numero, piel, pelo (hex), cara (id del manifiesto
     de caras) y camiseta (hex, solo si eligió una que no es la del equipo) */
  function crear(juego, o) {
    var base = juego[o.arquero ? (o.mujer ? "arquera" : "arquero") : (o.mujer ? "jugadora" : "jugador")];
    var raiz = copiar(base.escena), corte = "pelo_" + (CORTE_DE[o.cara] || "corto"), sobran = [];
    var pinta = o.rival
      ? { camiseta: "#e8642c", camiseta2: "#1d1a18", rayas: true, cuello: "#1d1a18", pantalon: "#1d1a18", medias: "#e8642c", colorNumero: "#f6f4ee" }
      : (o.arquero
        ? { camiseta: "#2f4fd0", cuello: "#f6f4ee", pantalon: "#f6f4ee", medias: "#2f4fd0", colorNumero: "#f6f4ee" }
        : { camiseta: "#6ec3ec", cuello: "#f6f4ee", pantalon: "#f6f4ee", medias: "#6ec3ec", colorNumero: "#f6f4ee" });
    pinta.numero = o.numero; pinta.piel = o.piel; pinta.pelo = o.pelo;
    if (o.camiseta && !o.arquero && !o.rival) {
      pinta.camiseta = pinta.medias = o.camiseta;
      /* sobre una camiseta clara el número va en tinta */
      var cc = new T.Color(o.camiseta);
      if (cc.r * 0.3 + cc.g * 0.59 + cc.b * 0.11 > 0.7) { pinta.colorNumero = "#1b1420"; pinta.cuello = "#6ec3ec"; }
    }
    if (o.arquero) { pinta.mangaLarga = true; pinta.guantes = o.rival ? "#2a2730" : "#c9c9c9"; }
    /* quien no juega (Nelda, el Tuli, Nito, el Profe) trae su ropa de calle y los rasgos de su cara */
    if (o.ropa) for (var kr in o.ropa) pinta[kr] = o.ropa[kr];
    if (o.rasgos) pinta.rasgos = o.rasgos;
    var tela = lienzoDe(pinta), mat = window.PampaMuneco.toon(null, tela), huesos = {};
    raiz.traverse(function (m) {
      if (/^pelo_/.test(m.name) && m.name !== corte) sobran.push(m);
      else if (m.isMesh && m.name !== "tinta") m.material = mat;
      if (m.isBone) huesos[m.name] = m;
    });
    sobran.forEach(function (m) { m.parent.remove(m); });
    if (o.accesorios && huesos.cabeza) o.accesorios.forEach(function (a) { accesorio(huesos.cabeza, a); });
    if (o.ancho) raiz.scale.set(o.ancho, 1, o.ancho);
    var mixer = new T.AnimationMixer(raiz), acc = {};
    base.clips.forEach(function (cl) { acc[cl.name] = mixer.clipAction(cl); });
    acc.patear.setLoop(T.LoopOnce, 1);
    acc.quieto.play();
    return { raiz: raiz, mixer: mixer, acc: acc, cual: "quieto", resto: Math.random() * PASO, huesos: huesos, tela: tela, gesto: "neutro", cadera0: null };
  }

  /* lo que alguien lleva en la cabeza, colgado de su hueso: mallas simples
     con el mismo contorno de tinta. a: { tipo, color, color2 }. La cabeza
     tiene el centro a 0,29 del hueso y unos 0,29 de radio */
  function accesorio(cabeza, a) {
    var MU = window.PampaMuneco, g = new T.Group(), mat = MU.toon(a.color), mat2 = MU.toon(a.color2 || a.color), geo, i;
    function pieza(geo, m, x, y, z) {
      var p = new T.Mesh(geo, m); p.position.set(x, y, z); g.add(p);
      var t = new T.Mesh(inflada(geo), TINTA); t.name = "tinta"; p.add(t);
      return p;
    }
    if (a.tipo === "gorra") {
      geo = new T.SphereGeometry(0.325, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      pieza(geo, mat, 0, 0.43, -0.03).scale.set(1, 0.72, 1.06);
      pieza(new T.BoxGeometry(0.46, 0.035, 0.3), mat2, 0, 0.445, 0.42).rotation.x = 0.1;
      pieza(new T.SphereGeometry(0.035, 6, 4), mat2, 0, 0.67, -0.03);
    } else if (a.tipo === "panuelo") {
      /* el pañuelo atado arriba: la banda que cubre la cabeza y el nudo con sus dos puntas */
      geo = new T.SphereGeometry(0.33, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.4);
      pieza(geo, mat, 0, 0.36, -0.05).scale.set(1, 0.84, 1.06);
      pieza(new T.SphereGeometry(0.075, 6, 5), mat2, 0, 0.6, 0.14);
      [-1, 1].forEach(function (s) { pieza(new T.ConeGeometry(0.07, 0.22, 5), mat2, s * 0.14, 0.64, 0.14).rotation.z = -s * 1.1; });
    } else if (a.tipo === "auriculares") {
      var R = a.radio || 0.36;
      pieza(new T.TorusGeometry(R, 0.03, 5, 12, Math.PI), mat, 0, 0.29, 0);
      [-1, 1].forEach(function (s) { var c = pieza(new T.CylinderGeometry(0.12, 0.12, 0.09, 10), mat, s * R, 0.27, 0); c.rotation.z = Math.PI / 2; });
      if (a.microfono) {
        pieza(new T.BoxGeometry(0.025, 0.025, 0.3), mat, R, 0.14, 0.16).rotation.x = 0.5;
        pieza(new T.SphereGeometry(0.045, 6, 5), mat2, R - 0.02, 0.07, 0.3);
      }
    } else if (a.tipo === "auriculares_cuello") {
      /* colgados del cuello, como los lleva Nito fuera del aire */
      i = pieza(new T.TorusGeometry(0.22, 0.03, 5, 12, Math.PI), mat, 0, 0.0, 0); i.rotation.x = -Math.PI / 2 - 0.25;
      [-1, 1].forEach(function (s) { var c = pieza(new T.CylinderGeometry(0.11, 0.11, 0.08, 10), mat, s * 0.2, -0.07, 0.17); c.rotation.x = Math.PI / 2 - 0.3; c.rotation.z = s * 0.5; });
    }
    cabeza.add(g);
    return g;
  }

  /* la cara cambia de gesto: se repinta su casilla del lienzo */
  function gesto(m, cual) {
    if (m.gesto === cual) return;
    m.gesto = cual;
    cara(m.tela._g, m.tela._piel, cual, m.tela._rasgos);
    m.tela.needsUpdate = true;
  }

  /* una pose puesta a mano (figuras3d.js): giros de three por hueso, en el
     orden XYZ, y cuánto sube la cadera. Frena la animación del archivo */
  function posar(m, p) {
    if (m.cual !== "pose") { m.mixer.stopAllAction(); m.cual = "pose"; }
    for (var h in m.huesos) { var r = p[h]; if (r) m.huesos[h].rotation.set(r[0], r[1], r[2]); }
    if (m.cadera0 == null) m.cadera0 = m.huesos.cadera.position.y;
    m.huesos.cadera.position.y = m.cadera0 + (p.sube || 0);
  }

  function animar(m, cual, dt) {
    if (m.cual === "pose") { m.cual = cual; m.acc[cual].reset().play(); }
    if (cual !== m.cual) {
      var va = m.acc[cual];
      va.reset();
      if (cual === "patear") va.time = 0.5;
      va.play();
      m.acc[m.cual].crossFadeTo(va, 0.15, false);
      m.cual = cual;
    }
    m.resto += dt;
    if (m.resto >= PASO) { m.mixer.update(m.resto); m.resto = 0; }
  }

  window.PampaModelos = { cargar: cargar, crear: crear, animar: animar, gesto: gesto, posar: posar };
})();
