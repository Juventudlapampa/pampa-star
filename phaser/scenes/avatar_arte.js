/* ============================================================================
   PAMPA STAR · phaser/scenes/avatar_arte.js — EL DIBUJO del avatar por capas
   Hornea texturas Phaser a partir de un "look" (logic/avatar.js). Todo por
   código, original. Regla daltonismo: cada corte/ojo/boca es una FORMA
   distinta; los colores llegan del catálogo con nombre y HEX.
   Tres tamaños: CARA grande (editor + zoom del cine), JUGADOR de cancha
   (34×50, idle+run) y CINE-JUGADOR (96×112, pose esfuerzo con TU cara).
   ========================================================================== */
window.PampaAvatarArte = (function () {
  "use strict";
  var A = window.PampaAvatar;
  var VINCHA = 0xf6c11d, BLANCO = 0xffffff, TINTA = 0x14110c, BOCA = 0x7a3b2a;
  var CAM_MIA = 0x5bb8e8, RIV1 = 0xe3503e, RIV2 = 0x8a1f3a;

  function bake(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    var g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  /* ============ CARA GRANDE (120×140): editor + primer plano ============ */
  function cara(scene, key, look) {
    var r = A.resolver(look), piel = A.hexNum(r.piel.hex), pelo = A.hexNum(r.colorPelo.hex);
    bake(scene, key, 120, 140, function (g) {
      /* cuello + hombros con la camiseta (celeste del equipo, estilo = forma) */
      g.fillStyle(piel); g.fillRect(50, 96, 20, 14);
      g.fillStyle(CAM_MIA); g.fillRoundedRect(22, 104, 76, 34, 10);
      if (r.camiseta.id === "banda") { g.fillStyle(BLANCO, 0.85); g.fillRect(30, 108, 10, 30); g.fillRect(40, 112, 8, 26); }
      if (r.camiseta.id === "cuello") { g.fillStyle(BLANCO, 0.9); g.fillTriangle(52, 104, 68, 104, 60, 118); g.fillStyle(piel); g.fillTriangle(55, 104, 65, 104, 60, 113); }
      /* orejas + cabeza */
      g.fillStyle(piel); g.fillRoundedRect(24, 54, 10, 16, 4); g.fillRoundedRect(86, 54, 10, 16, 4);
      g.fillStyle(piel); g.fillRoundedRect(30, 26, 60, 74, 18);
      /* PELO por CORTE (forma propia cada uno) */
      g.fillStyle(pelo);
      if (r.corte.id === "rapado") { g.fillRoundedRect(32, 24, 56, 10, 5); }
      else if (r.corte.id === "corto") { g.fillRoundedRect(28, 20, 64, 20, 9); }
      else if (r.corte.id === "flequillo") {
        g.fillRoundedRect(28, 20, 64, 18, 9);
        for (var f = 0; f < 5; f++) g.fillRect(34 + f * 11, 34, 8, 8 + (f % 2) * 4);   // dientes del flequillo
      } else if (r.corte.id === "rulos") {
        g.fillRoundedRect(30, 22, 60, 14, 7);
        for (var q = 0; q < 5; q++) { g.fillCircle(36 + q * 12, 24, 8); }
        g.fillCircle(30, 34, 7); g.fillCircle(90, 34, 7);
      } else if (r.corte.id === "colita") {
        g.fillRoundedRect(28, 20, 64, 18, 9);
        g.fillRoundedRect(88, 30, 14, 34, 6);                                          // la colita al costado
        g.fillStyle(VINCHA); g.fillRect(88, 38, 14, 4); g.fillStyle(pelo);
      } else { /* melena */
        g.fillRoundedRect(28, 20, 64, 20, 9);
        g.fillRoundedRect(26, 32, 12, 48, 5); g.fillRoundedRect(82, 32, 12, 48, 5);    // caída a los costados
      }
      /* VINCHA (banda con puntos, forma clara) */
      if (r.conVincha) {
        g.fillStyle(VINCHA); g.fillRect(29, 38, 62, 9);
        g.fillStyle(TINTA); g.fillRect(36, 41, 4, 3); g.fillRect(58, 41, 4, 3); g.fillRect(80, 41, 4, 3);
      }
      /* CEJAS (forma) */
      g.fillStyle(TINTA);
      if (r.cejas.id === "finas") { g.fillRect(40, 54, 14, 3); g.fillRect(66, 54, 14, 3); }
      else if (r.cejas.id === "gruesas") { g.fillRect(38, 52, 17, 6); g.fillRect(65, 52, 17, 6); }
      else { g.fillRect(40, 52, 14, 4); g.fillRect(50, 56, 5, 4); g.fillRect(66, 56, 14, 4); g.fillRect(65, 52, 5, 4); }  // fruncidas (en ángulo)
      /* OJOS (forma) */
      if (r.ojos.id === "despiertos") {
        g.fillStyle(BLANCO); g.fillRoundedRect(40, 62, 14, 12, 3); g.fillRoundedRect(66, 62, 14, 12, 3);
        g.fillStyle(TINTA); g.fillRect(45, 66, 5, 6); g.fillRect(71, 66, 5, 6);
      } else if (r.ojos.id === "tranquilos") {
        g.fillStyle(BLANCO); g.fillRoundedRect(40, 66, 14, 7, 3); g.fillRoundedRect(66, 66, 14, 7, 3);
        g.fillStyle(TINTA); g.fillRect(45, 68, 5, 4); g.fillRect(71, 68, 5, 4);
        g.fillRect(40, 64, 14, 2); g.fillRect(66, 64, 14, 2);                          // párpado
      } else { /* pícaros: pupilas al costado + un guiño de ceja */
        g.fillStyle(BLANCO); g.fillRoundedRect(40, 62, 14, 11, 3); g.fillRoundedRect(66, 62, 14, 11, 3);
        g.fillStyle(TINTA); g.fillRect(48, 65, 5, 6); g.fillRect(74, 65, 5, 6);
      }
      /* nariz + BOCA (forma) */
      g.fillStyle(TINTA, 0.35); g.fillRect(58, 74, 4, 8);
      if (r.boca.id === "sonrisa") { g.fillStyle(BOCA); g.fillRect(48, 86, 24, 4); g.fillRect(45, 83, 4, 4); g.fillRect(71, 83, 4, 4); }
      else if (r.boca.id === "seria") { g.fillStyle(BOCA); g.fillRect(49, 86, 22, 3); }
      else { g.fillStyle(TINTA); g.fillRoundedRect(49, 82, 22, 13, 5); g.fillStyle(0xc65a4a); g.fillRect(53, 90, 14, 4); }  // gritando
    });
  }

  /* ============ JUGADOR DE CANCHA (34×50, idle + run) ============ */
  function jugador(scene, keyBase, look, esRival) {
    var r = A.resolver(look), piel = A.hexNum(r.piel.hex), pelo = A.hexNum(r.colorPelo.hex);
    var camisa = function (g) {
      if (esRival) {   // el RIVAL siempre A FRANJAS (identidad por forma, no se toca)
        for (var i = 0; i < 16; i += 4) { g.fillStyle(RIV1); g.fillRect(8 + i, 14, 2, 15); g.fillStyle(RIV2); g.fillRect(10 + i, 14, 2, 15); }
        g.fillStyle(0x1a1a1a); g.fillRoundedRect(9, 27, 14, 6, 2);
      } else {
        g.fillStyle(CAM_MIA); g.fillRoundedRect(8, 14, 16, 15, 4);
        if (r.camiseta.id === "banda") { g.fillStyle(BLANCO, 0.9); g.fillRect(11, 14, 3, 15); }
        if (r.camiseta.id === "cuello") { g.fillStyle(BLANCO, 0.9); g.fillTriangle(13, 14, 19, 14, 16, 19); }
        g.fillStyle(0xf6efdc); g.fillRoundedRect(9, 27, 14, 6, 2);
      }
    };
    var cabeza = function (g) {
      /* pelo por corte, chiquito pero con forma */
      g.fillStyle(pelo);
      if (r.corte.id === "rapado") g.fillRoundedRect(10, 3, 12, 4, 2);
      else if (r.corte.id === "rulos") { g.fillRoundedRect(9, 2, 14, 7, 3); g.fillCircle(10, 4, 3); g.fillCircle(16, 2, 3); g.fillCircle(22, 4, 3); }
      else if (r.corte.id === "colita") { g.fillRoundedRect(9, 2, 14, 8, 3); g.fillRect(23, 5, 4, 9); }
      else if (r.corte.id === "melena") { g.fillRoundedRect(9, 2, 14, 8, 3); g.fillRect(8, 6, 3, 10); g.fillRect(21, 6, 3, 10); }
      else g.fillRoundedRect(9, 2, 14, 8, 3);                        // corto / flequillo
      g.fillStyle(piel); g.fillRoundedRect(10, 5, 12, 9, 3);
      if (r.corte.id === "flequillo") { g.fillStyle(pelo); g.fillRect(11, 5, 3, 3); g.fillRect(16, 5, 3, 2); g.fillRect(20, 5, 2, 3); }
      if (r.conVincha) { g.fillStyle(VINCHA); g.fillRect(10, 6, 12, 2); }
      g.fillStyle(BOCA); g.fillRect(13, 12, 6, 1);
      g.fillStyle(TINTA); if (esRival) g.fillRect(12, 8, 2, 2); else g.fillRect(18, 8, 2, 2);
    };
    var pierna = function (g, x, y) { g.fillStyle(piel); g.fillRect(x, y, 4, 8); g.fillStyle(0xe8e4d4); g.fillRect(x, y + 8, 4, 4); g.fillStyle(TINTA); g.fillRect(x - 1, y + 12, 6, 3); };
    var brazo = function (g, x, y, h) {
      g.fillStyle(esRival ? RIV1 : CAM_MIA); g.fillRect(x, y, 3, h);
      if (r.conMunequeras) { g.fillStyle(VINCHA); g.fillRect(x, y + h - 1, 3, 2); }
      g.fillStyle(piel); g.fillRect(x, y + h + 1, 3, 3);
    };
    bake(scene, keyBase + "_idle", 34, 50, function (g) {
      g.fillStyle(0x0a1f13, 0.30); g.fillEllipse(16, 45, 22, 6);
      cabeza(g); camisa(g);
      pierna(g, 11, 32); pierna(g, 19, 32);
      brazo(g, 5, 16, 9); brazo(g, 24, 16, 9);
    });
    bake(scene, keyBase + "_run", 34, 50, function (g) {
      g.fillStyle(0x0a1f13, 0.30); g.fillEllipse(16, 45, 22, 6);
      cabeza(g); camisa(g);
      pierna(g, 8, 32); pierna(g, 21, 30);
      brazo(g, 24, 14, 9); brazo(g, 6, 18, 8);
    });
  }

  /* ============ CINE-JUGADOR (96×112): la pose esfuerzo con TU cara ============ */
  function cineJugador(scene, key, look) {
    var r = A.resolver(look), piel = A.hexNum(r.piel.hex), pelo = A.hexNum(r.colorPelo.hex);
    bake(scene, key, 96, 112, function (g) {
      /* pelo grande por corte */
      g.fillStyle(pelo);
      if (r.corte.id === "rapado") g.fillRoundedRect(32, 6, 32, 8, 4);
      else if (r.corte.id === "rulos") { g.fillRoundedRect(30, 2, 36, 14, 7); g.fillCircle(32, 6, 6); g.fillCircle(48, 1, 6); g.fillCircle(64, 6, 6); }
      else if (r.corte.id === "colita") { g.fillRoundedRect(30, 2, 36, 18, 8); g.fillRoundedRect(64, 8, 9, 22, 4); }
      else if (r.corte.id === "melena") { g.fillRoundedRect(30, 2, 36, 20, 8); g.fillRect(28, 12, 7, 26); g.fillRect(61, 12, 7, 26); }
      else g.fillRoundedRect(30, 2, 36, 20, 8);                                  // corto / flequillo
      /* cara */
      g.fillStyle(piel); g.fillRoundedRect(33, 10, 30, 30, 8);
      if (r.corte.id === "flequillo") { g.fillStyle(pelo); g.fillRect(35, 10, 6, 5); g.fillRect(44, 10, 6, 4); g.fillRect(53, 10, 6, 5); }
      if (r.conVincha) { g.fillStyle(VINCHA); g.fillRect(33, 14, 30, 5); g.fillStyle(TINTA); g.fillRect(40, 16, 2, 2); g.fillRect(54, 16, 2, 2); }
      /* cejas / ojos / boca del look (TU cara en el zoom) */
      g.fillStyle(TINTA);
      if (r.cejas.id === "finas") { g.fillRect(37, 21, 9, 2); g.fillRect(50, 21, 9, 2); }
      else if (r.cejas.id === "gruesas") { g.fillRect(36, 20, 10, 4); g.fillRect(50, 20, 10, 4); }
      else { g.fillRect(37, 20, 9, 3); g.fillRect(43, 23, 3, 3); g.fillRect(50, 23, 9, 3); g.fillRect(50, 20, 3, 3); }
      if (r.ojos.id === "tranquilos") { g.fillStyle(TINTA); g.fillRect(39, 27, 6, 2); g.fillRect(52, 27, 6, 2); }
      else {
        g.fillStyle(BLANCO); g.fillRect(38, 25, 8, 6); g.fillRect(51, 25, 8, 6);
        g.fillStyle(TINTA);
        var ox = r.ojos.id === "picaros" ? 3 : 1;
        g.fillRect(38 + ox + 1, 26, 4, 4); g.fillRect(51 + ox + 1, 26, 4, 4);
      }
      if (r.boca.id === "sonrisa") { g.fillStyle(BOCA); g.fillRect(41, 33, 14, 3); g.fillRect(39, 31, 3, 3); g.fillRect(55, 31, 3, 3); }
      else if (r.boca.id === "seria") { g.fillStyle(BOCA); g.fillRect(42, 33, 12, 3); }
      else { g.fillStyle(TINTA); g.fillRoundedRect(41, 30, 14, 8, 3); g.fillStyle(0xc65a4a); g.fillRect(44, 35, 8, 2); }
      /* torso + estilo de camiseta */
      g.fillStyle(CAM_MIA); g.fillRoundedRect(20, 38, 56, 60, 12);
      g.fillStyle(BLANCO); g.fillRect(24, 44, 48, 3);
      if (r.camiseta.id === "banda") { g.fillStyle(BLANCO, 0.85); g.fillRect(28, 38, 12, 60); }
      if (r.camiseta.id === "cuello") { g.fillStyle(BLANCO, 0.9); g.fillTriangle(40, 38, 56, 38, 48, 52); g.fillStyle(piel); g.fillTriangle(44, 38, 52, 38, 48, 47); }
      /* brazos abiertos por el impulso + muñequeras */
      g.fillStyle(CAM_MIA); g.fillRoundedRect(4, 46, 18, 16, 6); g.fillRoundedRect(74, 46, 18, 16, 6);
      if (r.conMunequeras) { g.fillStyle(VINCHA); g.fillRect(4, 58, 12, 5); g.fillRect(80, 58, 12, 5); }
      g.fillStyle(piel); g.fillCircle(8, 66, 8); g.fillCircle(88, 66, 8);
    });
  }

  /* ============ ETAPA 4 · SPRITE HEROICO (dirección de arte de Rodri) ============
     Pixel art original de CUERPO ENTERO, proporción heroica (~4.5 cabezas),
     visto de ¾ TRASEROS corriendo hacia el arco lejano. 4 frames por animación:
     correr, gambeta, pase, tiro, volea, cabezazo, festejo (+ arquero: parado,
     estirada, atajada, despeje). Kits parametrizables: titular celeste #4FC3F7
     liso con vivos blancos vs rival naranja #FF8A50 A RAYAS con vivos negros —
     la distinción se sostiene por DISEÑO (rayas vs liso) y por el NÚMERO en la
     espalda, nunca por color solo. */
  var KITS = {
    mio: { cam: 0x4fc3f7, vivo: 0xffffff, short: 0xf6efdc, media: 0xffffff, rayas: false },
    rival: { cam: 0xff8a50, vivo: 0x000000, short: 0x1a1a1a, media: 0x000000, rayas: true },
    arqMio: { cam: 0x1d4fd6, vivo: 0xffffff, short: 0x14110c, media: 0xffffff, rayas: false },
    arqRival: { cam: 0xf6c11d, vivo: 0x000000, short: 0x1a1a1a, media: 0x000000, rayas: true }
  };
  var W_H = 48, H_H = 108, AIRE = 14, CX = 24, PISO = 86;   // AIRE arriba: los saltos no se clipean

  function _tramo(g, x0, y0, x1, y1, w, col) {   // "hueso" pixelado: cadena de cuadraditos
    var n = 4;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      g.fillStyle(col);
      g.fillRect(Math.round(x0 + (x1 - x0) * t - w / 2), Math.round(y0 + (y1 - y0) * t - w / 2), w, w);
    }
  }
  function _cuerpo(g, look, kit, numero, p) {
    var r = A.resolver(look), piel = A.hexNum(r.piel.hex), pelo = A.hexNum(r.colorPelo.hex);
    var dy = -(p.salto || 0), lean = p.lean || 0;
    var hipY = 52 + dy, hombroY = 30 + dy, cabX = CX + lean;
    g.fillStyle(0x0a1f13, 0.3); g.fillEllipse(CX, PISO + 3, 26, 5);
    /* piernas: muslo piel → media → botín (pie en p.pi / p.pd) */
    var pierna = function (hx, f) {
      /* rodilla = punto medio real cadera→pie (ambos ABSOLUTOS, con el salto incluido) */
      var px2 = CX + f[0], py2 = f[1] + dy;
      var kx = (hx + px2) / 2 + (f[2] || 0), ky = (hipY + py2) / 2;
      _tramo(g, hx, hipY, kx, ky, 7, piel);
      _tramo(g, kx, ky, px2, py2, 6, kit.media);
      g.fillStyle(0x14110c); g.fillRect(px2 - 4, py2 - 3, 9, 5);   // botín
    };
    pierna(CX - 5, p.pi); pierna(CX + 5, p.pd);
    /* short */
    g.fillStyle(kit.short); g.fillRect(CX - 10 + lean / 2, hipY - 8, 20, 10);
    /* torso DE ESPALDAS: camiseta con diseño del kit + NÚMERO en la espalda */
    g.fillStyle(kit.cam); g.fillRect(CX - 11 + lean, hombroY, 22, hipY - 6 - hombroY);
    if (kit.rayas) { for (var rx = -9; rx <= 9; rx += 6) { g.fillStyle(kit.vivo, 0.85); g.fillRect(CX + rx + lean - 1, hombroY, 3, hipY - 6 - hombroY); } }
    else { g.fillStyle(kit.vivo, 0.9); g.fillRect(CX - 11 + lean, hombroY + 2, 22, 2); g.fillRect(CX - 11 + lean, hipY - 9, 22, 2); }
    /* brazos: hombro → mano (p.bi / p.bd), manga con vivo */
    var brazo = function (sx, m) {
      _tramo(g, sx + lean, hombroY + 3, CX + m[0], m[1] + dy, 5, kit.cam);
      g.fillStyle(piel); g.fillRect(CX + m[0] - 2, m[1] + dy - 2, 5, 5);       // mano
      if (r.conMunequeras) { g.fillStyle(0xf6c11d); g.fillRect(CX + m[0] - 3, m[1] + dy + 2, 7, 2); }
    };
    brazo(CX - 12, p.bi); brazo(CX + 12, p.bd);
    /* número en la espalda (identidad + accesibilidad, no solo color) —
       sobre un PARCHE liso del color de la camiseta: legible también en la rayada */
    if (numero != null && !p.sinNumero) {
      var nx = CX + lean, dígitos = String(numero);
      var anchoNum = dígitos.length * 8 + 2;
      g.fillStyle(kit.cam, 1); g.fillRect(nx - anchoNum / 2 - 1, hombroY + 4, anchoNum + 2, 14);
      g.fillStyle(kit.vivo, 1);
      var seg = { "0": [0,1,2,5,7,10,12,15,17,20,21,22], "1": [2,7,12,17,22], "2": [0,1,2,7,10,11,12,15,20,21,22], "3": [0,1,2,7,10,11,12,17,20,21,22], "4": [0,5,10,11,12,2,7,17,22], "5": [0,1,2,5,10,11,12,17,20,21,22], "6": [0,1,2,5,10,11,12,15,17,20,21,22], "7": [0,1,2,7,12,17,22], "8": [0,1,2,5,7,10,11,12,15,17,20,21,22], "9": [0,1,2,5,7,10,11,12,17,20,21,22] };
      var offX = nx - (dígitos.length * 8 - 2) / 2;
      for (var di = 0; di < dígitos.length; di++) {
        (seg[dígitos[di]] || []).forEach(function (celda) {
          g.fillRect(offX + di * 8 + (celda % 5) * 2, hombroY + 6 + Math.floor(celda / 5) * 2, 2, 2);
        });
      }
    }
    /* cabeza desde atrás (GRANDE, proporción heroica ~3.7 cabezas): nuca con la FORMA del corte */
    g.fillStyle(piel); g.fillRect(cabX - 8, 8 + dy, 16, 20);
    g.fillStyle(piel); g.fillRect(cabX - 10, 16 + dy, 3, 6); g.fillRect(cabX + 7, 16 + dy, 3, 6);
    g.fillStyle(pelo);
    if (r.corte.id === "rapado") g.fillRect(cabX - 8, 8 + dy, 16, 7);
    else if (r.corte.id === "rulos") { g.fillRect(cabX - 9, 6 + dy, 18, 12); g.fillCircle(cabX - 7, 9 + dy, 4); g.fillCircle(cabX, 5 + dy, 4); g.fillCircle(cabX + 7, 9 + dy, 4); }
    else if (r.corte.id === "colita") { g.fillRect(cabX - 9, 6 + dy, 18, 14); g.fillRect(cabX - 2, 20 + dy, 4, 9); }
    else if (r.corte.id === "melena") { g.fillRect(cabX - 9, 6 + dy, 18, 21); }
    else g.fillRect(cabX - 9, 6 + dy, 18, 13);                    // corto / flequillo
    if (r.conVincha) { g.fillStyle(0xf6c11d); g.fillRect(cabX - 9, 18 + dy, 18, 3); }
  }
  /* poses: pi/pd = pie [dx, y, rodillaDx] · bi/bd = mano [dx, y] · salto · lean */
  var POSES = {
    /* Feel B7: ciclo de correr de 6 frames (contacto → transición → paso, espejado) */
    correr: [
      { pi: [-9, PISO], pd: [11, PISO - 13, 3], bi: [-14, 40], bd: [13, 52] },
      { pi: [-6, PISO], pd: [8, PISO - 8, 2], bi: [-14, 43], bd: [13, 49], salto: 1 },
      { pi: [-3, PISO], pd: [5, PISO - 5, 2], bi: [-13, 46], bd: [13, 46] },
      { pi: [11, PISO - 13, 3], pd: [-9, PISO], bi: [13, 52], bd: [-14, 40] },
      { pi: [8, PISO - 8, 2], pd: [-6, PISO], bi: [13, 49], bd: [-14, 43], salto: 1 },
      { pi: [5, PISO - 5, 2], pd: [-3, PISO], bi: [13, 46], bd: [-13, 46] }
    ],
    gambeta: [
      { pi: [-15, PISO], pd: [7, PISO - 5, 2], bi: [-17, 44], bd: [14, 42], lean: -5 },
      { pi: [-6, PISO], pd: [4, PISO], bi: [-14, 48], bd: [14, 48], lean: -2 },
      { pi: [-7, PISO - 5, -2], pd: [15, PISO], bi: [-14, 42], bd: [17, 44], lean: 5 },
      { pi: [-4, PISO], pd: [6, PISO], bi: [-14, 48], bd: [14, 48], lean: 2 }
    ],
    pase: [
      { pi: [-6, PISO], pd: [12, PISO - 3, 4], bi: [-15, 44], bd: [12, 50] },
      { pi: [-6, PISO], pd: [4, PISO - 1, 2], bi: [-15, 46], bd: [13, 48] },
      { pi: [-6, PISO], pd: [16, PISO - 7, 5], bi: [-16, 42], bd: [14, 46] },
      { pi: [-6, PISO], pd: [18, PISO - 11, 5], bi: [-16, 40], bd: [14, 44] }
    ],
    tiro: [
      { pi: [-7, PISO], pd: [-14, PISO - 12, -6], bi: [-16, 40], bd: [15, 44], lean: 4 },
      { pi: [-7, PISO], pd: [2, PISO - 2, 0], bi: [-16, 42], bd: [15, 46], lean: 1 },
      { pi: [-7, PISO], pd: [19, PISO - 18, 7], bi: [-17, 38], bd: [16, 48], lean: -5 },
      { pi: [-7, PISO], pd: [21, PISO - 26, 8], bi: [-17, 36], bd: [16, 50], lean: -7 }
    ],
    volea: [
      { pi: [-8, PISO - 6, -2], pd: [8, PISO - 10, 3], bi: [-15, 42], bd: [15, 42], salto: 6 },
      { pi: [-10, PISO - 12, -3], pd: [18, PISO - 22, 6], bi: [-17, 40], bd: [16, 44], salto: 12, lean: -4 },
      { pi: [-10, PISO - 12, -3], pd: [22, PISO - 26, 8], bi: [-17, 38], bd: [17, 46], salto: 13, lean: -6 },
      { pi: [-8, PISO - 4, -2], pd: [10, PISO - 8, 3], bi: [-15, 44], bd: [15, 44], salto: 5 }
    ],
    cabezazo: [
      { pi: [-7, PISO - 2], pd: [7, PISO - 2], bi: [-16, 52], bd: [16, 52], salto: 3, lean: -4 },
      { pi: [-8, PISO - 10], pd: [8, PISO - 8], bi: [-18, 58], bd: [18, 58], salto: 11, lean: -1 },
      { pi: [-9, PISO - 12], pd: [7, PISO - 9], bi: [-19, 62], bd: [17, 60], salto: 13, lean: 9 },   // la cabeza EMBISTE
      { pi: [-7, PISO - 5], pd: [7, PISO - 5], bi: [-16, 54], bd: [16, 54], salto: 6, lean: 4 }
    ],
    festejo: [
      { pi: [-6, PISO], pd: [6, PISO], bi: [-15, 18], bd: [15, 18] },
      { pi: [-6, PISO - 4], pd: [6, PISO - 4], bi: [-16, 14], bd: [16, 14], salto: 6 },
      { pi: [-6, PISO - 8], pd: [6, PISO - 8], bi: [-16, 12], bd: [16, 12], salto: 11 },
      { pi: [-6, PISO - 2], pd: [6, PISO - 2], bi: [-15, 16], bd: [15, 16], salto: 3 }
    ],
    /* arquero */
    parado: [
      { pi: [-8, PISO], pd: [8, PISO], bi: [-16, 48], bd: [16, 48] },
      { pi: [-8, PISO], pd: [8, PISO], bi: [-17, 46], bd: [17, 46], lean: -2 },
      { pi: [-8, PISO], pd: [8, PISO], bi: [-15, 50], bd: [15, 50], salto: 1 },
      { pi: [-8, PISO], pd: [8, PISO], bi: [-17, 46], bd: [17, 46], lean: 2 }
    ],
    estirada: [
      { pi: [-10, PISO - 2, -3], pd: [6, PISO - 6, 2], bi: [-18, 38], bd: [12, 40], lean: -4 },
      { pi: [-16, PISO - 8, -5], pd: [2, PISO - 14, 0], bi: [-21, 30], bd: [8, 36], lean: -9, salto: 6 },
      { pi: [-20, PISO - 12, -7], pd: [-2, PISO - 20, -2], bi: [-23, 24], bd: [4, 32], lean: -13, salto: 10 },
      { pi: [-21, PISO - 10, -7], pd: [-4, PISO - 16, -2], bi: [-23, 26], bd: [2, 34], lean: -14, salto: 7 }
    ],
    atajada: [
      { pi: [-8, PISO - 2], pd: [8, PISO - 2], bi: [-14, 30], bd: [14, 30], salto: 3 },
      { pi: [-8, PISO - 8], pd: [8, PISO - 8], bi: [-10, 16], bd: [10, 16], salto: 10 },
      { pi: [-8, PISO - 10], pd: [8, PISO - 10], bi: [-6, 12], bd: [6, 12], salto: 13 },
      { pi: [-8, PISO - 4], pd: [8, PISO - 4], bi: [-8, 20], bd: [8, 20], salto: 5 }
    ],
    despeje: [
      { pi: [-8, PISO - 2], pd: [8, PISO - 2], bi: [-15, 46], bd: [12, 34], salto: 3 },
      { pi: [-9, PISO - 8], pd: [7, PISO - 8], bi: [-16, 48], bd: [14, 16], salto: 10 },
      { pi: [-9, PISO - 10], pd: [7, PISO - 10], bi: [-16, 50], bd: [15, 10], salto: 14 },
      { pi: [-8, PISO - 4], pd: [8, PISO - 4], bi: [-15, 48], bd: [13, 24], salto: 5 }
    ]
  };
  function heroico(scene, keyBase, look, kitId, numero, anims, fuerza) {
    var kit = KITS[kitId] || KITS.mio;
    (anims || ["correr", "gambeta", "pase", "tiro", "volea", "cabezazo", "festejo"]).forEach(function (anim) {
      (POSES[anim] || POSES.correr).forEach(function (p, f) {
        var key = keyBase + "_" + anim + "_" + f;
        /* cache por partido; con fuerza se re-hornea (la pinta pudo cambiar en el editor) */
        if (!fuerza && scene.textures.exists(key)) return;
        bake(scene, key, W_H, H_H, function (g) { g.translateCanvas(0, AIRE); _cuerpo(g, look, kit, numero, p); });
        scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      });
    });
    return keyBase;
  }

  /* ============ ANIME v4 Bloque C · RETRATO MODULAR 64×64 ============
     Rostro base + capas intercambiables (pelo, vello facial, accesorio),
     estilo MENOS anime: contorno negro grueso, sombras duras de 2-3 tonos
     (sin dithering), ojos grandes contrastados que se leen chiquitos.
     4 EXPRESIONES (el partido elige): concentrado, frustrado, triunfante,
     dolorido. Determinista por look → mismo id, misma cara siempre.
     El vello facial se DERIVA del look (no rompe saves viejos: campo opcional). */
  function _oscu(hex, f) {
    var r = (hex >> 16) & 255, g2 = (hex >> 8) & 255, b = hex & 255;
    f = f == null ? 0.72 : f;
    return ((r * f) & 255) << 16 | ((g2 * f) & 255) << 8 | (b * f) & 255;
  }
  var VELLOS = ["limpio", "candado", "barba", "bigote"];
  function velloDe(look) {
    if (look && look.vello != null) return VELLOS[Math.abs(look.vello | 0) % VELLOS.length];
    var h = (((look && look.corte) | 0) * 7 + ((look && look.piel) | 0) * 13 + ((look && look.colorPelo) | 0) * 5 + ((look && look.boca) | 0) * 3);
    return VELLOS[Math.abs(h) % VELLOS.length];
  }
  /* expresión → cómo se dibujan cejas/ojos/boca (la FORMA cambia, no solo el color) */
  var EXPR = {
    concentrado: { ceja: "recta", parpado: 0.0, boca: "recta", mejilla: 0 },
    frustrado: { ceja: "enojo", parpado: 0.2, boca: "abajo", mejilla: 0 },
    triunfante: { ceja: "arriba", parpado: 0.0, boca: "sonrisa", mejilla: 1 },
    dolorido: { ceja: "pena", parpado: 0.55, boca: "apretada", mejilla: 0 }
  };
  function retrato64(scene, key, look, expresion) {
    var r = A.resolver(look || A.crearLook());
    var piel = A.hexNum(r.piel.hex), pieloscu = _oscu(piel, 0.8), pielsom = _oscu(piel, 0.66);
    var pelo = A.hexNum(r.colorPelo.hex), pelosom = _oscu(pelo, 0.62);
    var E = EXPR[expresion] || EXPR.concentrado, vello = velloDe(look);
    bake(scene, key, 64, 64, function (g) {
      /* fondo viñeta (bien tenue: el rostro manda) */
      g.fillStyle(0x0a1f13, 1); g.fillRect(0, 0, 64, 64);
      g.fillStyle(0x123524, 1); g.fillRect(0, 40, 64, 24);
      /* ===== contorno negro grueso: silueta de cabeza + cuello ===== */
      g.fillStyle(TINTA); g.fillRoundedRect(12, 8, 40, 42, 12);
      g.fillRect(24, 46, 16, 10);
      /* ===== piel: cara + cuello (con sombra dura a la izquierda) ===== */
      g.fillStyle(piel); g.fillRoundedRect(15, 11, 34, 37, 10);
      g.fillStyle(pielsom); g.fillRect(15, 11, 8, 37);              // sombra dura lateral
      g.fillStyle(pieloscu); g.fillRect(15, 40, 34, 8);            // mentón en sombra
      g.fillStyle(piel); g.fillRect(26, 47, 12, 8);                // cuello
      g.fillStyle(pielsom); g.fillRect(26, 47, 4, 8);
      /* ===== orejas ===== */
      g.fillStyle(TINTA); g.fillRect(12, 26, 5, 9); g.fillRect(47, 26, 5, 9);
      g.fillStyle(pieloscu); g.fillRect(13, 27, 3, 7); g.fillStyle(piel); g.fillRect(48, 27, 3, 7);
      /* ===== pelo por corte (capa, FORMA distinta cada uno) ===== */
      g.fillStyle(pelo);
      var C = r.corte.id;
      if (C === "rapado") { g.fillRect(17, 9, 30, 6); g.fillStyle(pelosom); g.fillRect(17, 9, 8, 6); }
      else if (C === "rulos") { g.fillRoundedRect(13, 5, 38, 16, 8); g.fillCircle(16, 10, 5); g.fillCircle(32, 4, 6); g.fillCircle(48, 10, 5); g.fillStyle(pelosom); g.fillCircle(16, 12, 4); }
      else if (C === "colita") { g.fillRoundedRect(15, 6, 34, 13, 7); g.fillRect(47, 12, 8, 20); g.fillStyle(pelosom); g.fillRect(15, 6, 9, 13); }
      else if (C === "melena") { g.fillRoundedRect(13, 5, 38, 15, 7); g.fillRect(12, 14, 7, 26); g.fillRect(45, 14, 7, 26); g.fillStyle(pelosom); g.fillRect(12, 14, 7, 26); }
      else if (C === "flequillo") { g.fillRoundedRect(15, 6, 34, 12, 6); g.fillRect(17, 15, 6, 5); g.fillRect(27, 15, 6, 4); g.fillRect(37, 15, 6, 5); g.fillStyle(pelosom); g.fillRect(15, 6, 9, 12); }
      else { g.fillRoundedRect(15, 6, 34, 12, 6); g.fillStyle(pelosom); g.fillRect(15, 6, 9, 12); }   // corto
      /* ===== accesorio: vincha ===== */
      if (r.conVincha) { g.fillStyle(VINCHA); g.fillRect(16, 16, 32, 4); }
      /* ===== CEJAS por expresión ===== */
      g.fillStyle(TINTA);
      if (E.ceja === "enojo") { g.fillRect(21, 23, 9, 3); g.fillRect(34, 23, 9, 3); g.fillRect(27, 25, 4, 2); g.fillRect(33, 25, 4, 2); }
      else if (E.ceja === "arriba") { g.fillRect(21, 20, 9, 2); g.fillRect(34, 20, 9, 2); }
      else if (E.ceja === "pena") { g.fillRect(21, 21, 9, 2); g.fillRect(34, 21, 9, 2); g.fillRect(22, 23, 4, 2); g.fillRect(38, 23, 4, 2); }
      else { g.fillRect(21, 22, 9, 3); g.fillRect(34, 22, 9, 3); }   // recta
      /* ===== OJOS grandes contrastados (párpado por expresión) ===== */
      var oy = 27, oh = 8 - Math.round(6 * E.parpado);
      g.fillStyle(BLANCO); g.fillRect(22, oy, 9, oh); g.fillRect(33, oy, 9, oh);
      g.fillStyle(TINTA);
      if (oh > 3) {
        var px = r.ojos.id === "picaros" ? 3 : (r.ojos.id === "tranquilos" ? 1 : 2);
        g.fillRect(22 + px + 1, oy + 1, 4, oh - 1); g.fillRect(33 + px + 1, oy + 1, 4, oh - 1);
      } else { g.fillRect(22, oy + 1, 9, 2); g.fillRect(33, oy + 1, 9, 2); }   // casi cerrados (dolorido)
      /* ===== nariz (sombra corta) ===== */
      g.fillStyle(pielsom); g.fillRect(31, 30, 3, 6);
      /* ===== BOCA por expresión ===== */
      g.fillStyle(BOCA);
      if (E.boca === "sonrisa") { g.fillRect(26, 39, 12, 3); g.fillRect(24, 37, 3, 2); g.fillRect(37, 37, 3, 2); g.fillStyle(BLANCO); g.fillRect(27, 40, 10, 1); }
      else if (E.boca === "abajo") { g.fillRect(26, 40, 12, 3); g.fillRect(24, 42, 3, 2); g.fillRect(37, 42, 3, 2); }
      else if (E.boca === "apretada") { g.fillStyle(TINTA); g.fillRect(27, 40, 10, 2); }
      else { g.fillRect(27, 40, 10, 3); }   // recta
      if (E.mejilla) { g.fillStyle(_oscu(piel, 0.9)); }   // (reservado)
      /* ===== VELLO FACIAL (capa determinista) ===== */
      g.fillStyle(pelosom);
      if (vello === "barba") { g.fillRect(18, 37, 28, 10); g.fillRect(16, 32, 5, 12); g.fillRect(43, 32, 5, 12); g.fillStyle(piel); g.fillRect(26, 39, 12, 3); }
      else if (vello === "candado") { g.fillRect(27, 42, 10, 5); g.fillRect(24, 43, 3, 3); g.fillRect(37, 43, 3, 3); }
      else if (vello === "bigote") { g.fillRect(26, 37, 12, 2); }
      /* ===== marco (celeste/naranja lo pone quien llama; acá neutro) ===== */
      g.lineStyle(2, 0x000000, 0.9); g.strokeRect(1, 1, 62, 62);
    });
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    return key;
  }

  /* ============ EDITOR v2 · TINTE de ilustraciones por tonos planos ============
     Reemplaza los tonos base declarados (manifest) por los del editor,
     PRESERVANDO la luminancia relativa: las sombras duras sobreviven al tinte.
     mapa: [{de: 0xRRGGBB, a: 0xRRGGBB, tol: px}] — cacheado por dstKey. */
  /* L06 (trabas-cine): las reglas y el bucle del teñido, aparte, para que el
     teñido entero (abajo) y el teñido por tajadas (trabajoDeTinte) hagan
     EXACTAMENTE la misma cuenta, píxel por píxel. */
  function reglasDeTinte(mapa, alto, zonas) {
    /* 25/oct (Rodri: "que tenga sentido el pelo y la piel, todo mezclado"):
       si la ilustración tiene máscara de zonas (data/zonas_manifest.json), no
       se busca un tono: cada zona entera va por su MAPA DE DEGRADÉ
       (logic/avatar.js, lutDeZona) y sus sombras pasan a la sombra del color
       elegido. Lo de abajo queda para las que no tienen máscara (las poses
       del rival y los arqueros) */
    if (zonas) {
      var A = window.PampaAvatar, luts = [null, null, null];
      (mapa || []).forEach(function (m) {
        var k = A.ZONAS.indexOf(m.zona), z = zonas.zonas[m.zona];
        if (k >= 0 && z && m.rampa) luts[k] = A.lutDeZona(z.luz, m.rampa);
      });
      return { luts: luts };
    }
    return (mapa || []).filter(function (m) { return m.de != null; }).map(function (m) {
      var r = (m.de >> 16) & 255, g = (m.de >> 8) & 255, b = m.de & 255;
      return {
        r: r, g: g, b: b,
        tr: (m.a >> 16) & 255, tg: (m.a >> 8) & 255, tb: m.a & 255,
        tol2: (m.tol || 70) * (m.tol || 70),
        luma: Math.max(10, 0.299 * r + 0.587 * g + 0.114 * b),
        /* V7-1: banda vertical opcional (0-1) — p.ej. el pelo negro solo ARRIBA,
           así los botines negros de abajo no se tiñen con el color de pelo */
        y0: Math.round((m.y0 || 0) * alto),
        y1: Math.round((m.y1 == null ? 1 : m.y1) * alto),
        /* revisión de OJOS: piso de croma opcional (max-min del RGB). Lo que
           tiene menos color que esto (blancos y grises) no se tiñe aunque
           caiga adentro de la tolerancia. Ver 'croma_min' en mapaDeTinte. */
        cmin: m.cmin || 0
      };
    });
  }
  /* tiñe los bytes RGBA de una banda de filas: d empieza en la fila yBase */
  function tenirFilas(d, ancho, reglas, yBase, mascara) {
    if (reglas.luts) {
      if (!mascara || mascara.length !== d.length) throw new Error("teñido por zonas sin su máscara (" + (mascara ? mascara.length : 0) + " de " + d.length + " bytes)");
      window.PampaAvatar.tenirZonas(d, mascara, reglas.luts);
      return;
    }
    var fila = ancho * 4;
    for (var i = 0; i < d.length; i += 4) {
      /* A4 (playtest): el borde recortado se veía sucio porque los píxeles
         semitransparentes del contorno también se teñían — ahora solo se tiñe
         lo OPACO (alpha >= 128); el antialias del borde queda como está. */
      if (d[i + 3] < 128) continue;
      var r = d[i], g = d[i + 1], b = d[i + 2];
      /* A4: LA TINTA NO SE TIÑE — los contornos negros del dibujo (luma < 30)
         quedan intactos; si no, el tinte de pelo "sangraba" por las líneas de
         la cara y terminaba pintando media ilustración. */
      if (0.299 * r + 0.587 * g + 0.114 * b < 30) continue;
      var py = yBase + ((i / fila) | 0), croma = -1;
      for (var k = 0; k < reglas.length; k++) {
        var R = reglas[k];
        if (py < R.y0 || py >= R.y1) continue;
        if (R.cmin) {
          if (croma < 0) croma = Math.max(r, g, b) - Math.min(r, g, b);
          if (croma < R.cmin) continue;
        }
        var dr = r - R.r, dg = g - R.g, db = b - R.b;
        if (dr * dr + dg * dg + db * db > R.tol2) continue;
        var f = (0.299 * r + 0.587 * g + 0.114 * b) / R.luma;
        d[i] = Math.max(0, Math.min(255, R.tr * f));
        d[i + 1] = Math.max(0, Math.min(255, R.tg * f));
        d[i + 2] = Math.max(0, Math.min(255, R.tb * f));
        break;
      }
    }
  }
  /* 23/oct · el número de la espalda de una pose, borrado en la copia teñida
     (logic/halo.js, borrarNumero): numero es poses.<id>.numero del manifiesto.
     Se lee solo la caja con 9 px de aire, lo que la búsqueda necesita */
  function borrarNumeroEnCanvas(ctx, W, H, numero) {
    var M = 9, Hl = window.PampaHalo;
    var x0 = Math.max(0, Math.round(numero.caja[0] * W) - M), y0 = Math.max(0, Math.round(numero.caja[1] * H) - M);
    var x1 = Math.min(W, Math.round(numero.caja[2] * W) + M + 1), y1 = Math.min(H, Math.round(numero.caja[3] * H) + M + 1);
    var img = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
    Hl.borrarNumero(img.data, img.width, img.height, Hl.cajaDeNumero(numero, W, H, x0, y0));
    ctx.putImageData(img, x0, y0);
  }
  /* 23/oct, Rodri: la ilustración trae pintado el número de otro (el 8 del
     colorado, el 10 en la espalda). Copia en memoria, el archivo no se toca:
     se borra el pintado (borrarNumero, la caja del manifiesto) y se escribe
     el de quien juega con los trazos de logic/halo.js (dorsal), girado y del
     alto del original, blanco con su línea. Con espejo, para la figura que
     se ve con flipX: el número va reflejado sobre su eje (el vertical girado
     con su inclinación) y al espejarla se lee al derecho, inclinado como la
     espalda espejada.
     La copia va achicada a ALTO_COPIA: la de espaldas entera (872x1711) eran
     6 MB y 43 a 94 ms por jugador; en pantalla ninguna pasa de 420 de alto en
     el lienzo de 960x540. El pintado se borra a la medida del dibujo, en un
     pedazo aparte con su caja, y ese pedazo se pega achicado. El pedazo
     borrado es el mismo para todos los que usan ese dibujo: se guarda (lo
     lento era borrar, unos 45 ms, y se hacía una vez por jugador) */
  var ALTO_COPIA = 720, borrados = {};
  function renumerarImagen(scene, srcKey, dstKey, numero, texto, espejo) {
    if (scene.textures.exists(dstKey)) return dstKey;
    if (!scene.textures.exists(srcKey)) return null;
    if (window.PampaHaloAsegurar) window.PampaHaloAsegurar(srcKey);
    var src = scene.textures.get(srcKey).getSourceImage(), Wo = src.width, Ho = src.height;
    var esc = Math.min(1, ALTO_COPIA / Ho), W = Math.round(Wo * esc), H = Math.round(Ho * esc);
    var cv = scene.textures.createCanvas(dstKey, W, H), c = cv.getContext();
    c.drawImage(src, 0, 0, W, H);
    var M = numero.rayas ? 20 : 9, Hl = window.PampaHalo;  // a rayas: aire para leer hacia dónde van
    var x0 = Math.max(0, Math.round(numero.caja[0] * Wo) - M), y0 = Math.max(0, Math.round(numero.caja[1] * Ho) - M);
    var x1 = Math.min(Wo, Math.round(numero.caja[2] * Wo) + M + 1), y1 = Math.min(Ho, Math.round(numero.caja[3] * Ho) + M + 1);
    var pz = borrados[srcKey];
    if (!pz) {
      pz = borrados[srcKey] = document.createElement("canvas"); pz.width = x1 - x0; pz.height = y1 - y0;
      var pc = pz.getContext("2d");
      pc.drawImage(src, x0, y0, pz.width, pz.height, 0, 0, pz.width, pz.height);
      var img = pc.getImageData(0, 0, pz.width, pz.height);
      Hl.borrarNumero(img.data, img.width, img.height, Hl.cajaDeNumero(numero, Wo, Ho, x0, y0));
      pc.putImageData(img, 0, 0);
    }
    c.drawImage(pz, x0 * esc, y0 * esc, pz.width * esc, pz.height * esc);
    var D = window.PampaHalo.dorsal(texto, numero, W, H);
    var a = numero.inclinacion * Math.PI / 180, ex = -Math.sin(a), ey = Math.cos(a), cx = numero.centro[0] * W, cy = numero.centro[1] * H;
    if (espejo) D.trazos = D.trazos.map(function (pl) {
      return pl.map(function (pt) {
        var vx = pt.x - cx, vy = pt.y - cy, k = 2 * (vx * ex + vy * ey);
        return { x: cx + k * ex - vx, y: cy + k * ey - vy };
      });
    });
    c.lineJoin = "round"; c.lineCap = "round";
    [[D.linea, D.grosor + 2 * D.borde], [numero.relleno || "#ffffff", D.grosor]].forEach(function (capa) {
      c.strokeStyle = capa[0]; c.lineWidth = capa[1];
      D.trazos.forEach(function (pl) {
        c.beginPath(); c.moveTo(pl[0].x, pl[0].y);
        for (var i = 1; i < pl.length; i++) c.lineTo(pl[i].x, pl[i].y);
        c.stroke();
      });
    });
    cv.refresh();
    return dstKey;
  }
  /* la máscara de zonas de una textura (index.html la baja con
     data/zonas_manifest.json): { def, img } o null si esa ilustración no
     tiene. Si la tiene y no coincide en tamaño con la fuente, es un error
     del generador (herramientas/mascaras_zonas.py), no algo que se tape */
  function zonasDe(srcKey, src) {
    var Z = window.__PAMPA_ZONAS, def = Z && Z.def && Z.def[srcKey];
    if (!def) return null;
    var img = Z.img[srcKey];
    if (!img) throw new Error("la máscara de " + srcKey + " no se bajó (" + def.mascara + ")");
    if (src && (img.width !== src.width || img.height !== src.height))
      throw new Error("la máscara de " + srcKey + " mide " + img.width + "x" + img.height + " y la ilustración " + src.width + "x" + src.height);
    return { def: def, img: img };
  }
  function lienzoDeMascara(Z) {
    var mc = document.createElement("canvas"); mc.width = Z.img.width; mc.height = Z.img.height;
    var c = mc.getContext("2d", { willReadFrequently: true });
    c.drawImage(Z.img, 0, 0);
    return c;
  }
  function tenirImagen(scene, srcKey, dstKey, mapa, numero) {

    if (scene.textures.exists(dstKey)) return dstKey;
    if (!scene.textures.exists(srcKey)) return null;
    /* V10: la fuente, sin el anillo violeta del recorte (logic/halo.js) */
    if (window.PampaHaloAsegurar) window.PampaHaloAsegurar(srcKey);
    var src = scene.textures.get(srcKey).getSourceImage();
    var Z = zonasDe(srcKey, src);
    var cv = scene.textures.createCanvas(dstKey, src.width, src.height);
    var c2 = cv.getContext();
    c2.drawImage(src, 0, 0);
    var img = c2.getImageData(0, 0, src.width, src.height);
    var mc = Z ? lienzoDeMascara(Z) : null;
    tenirFilas(img.data, src.width, reglasDeTinte(mapa, src.height, Z && Z.def), 0, mc ? mc.getImageData(0, 0, src.width, src.height).data : null);
    c2.putImageData(img, 0, 0);
    if (numero) borrarNumeroEnCanvas(c2, src.width, src.height, numero);
    cv.refresh();
    return dstKey;
  }

  /* ══════════════════════════════════════════════════════════════════════
     L06 (trabas-cine) · EL TEÑIDO POR TAJADAS.
     Teñir una pose entera de una vez cuesta 26-71 ms en la compu (medido en
     el navegador: el remate 25,8 ms, el festejo 70,8; revisión de OJOS: ese
     festejo era pose_festejo.webp, y el de ahora, pose_celebracion.webp,
     tiene 3,2 veces los píxeles: entero 54-75 ms, y el último paso de las
     bandas, el que sube la textura de 8 MB, 14-17; ver la _nota de
     balance.rendimiento) y se hacía en el
     momento en que la pose entraba a escena. Esto lo hace antes, partido:
       1) se arma un lienzo aparte del tamaño de la fuente (sin el halo);
       2) por bandas (BANDA_PX, abajo): se dibuja ese pedazo de la fuente,
          se lee, se tiñe y se escribe; cada banda mira el reloj y la tajada
          corta cuando se le acaba;
       3) al final, si nadie la tiñó entera mientras tanto, se crea la
          textura con la clave de siempre ("poseT_…") y se sube.
     Mientras no termina la textura NO existe: si la escena la pide antes,
     poseTenida la tiñe entera como siempre y esto se descarta al final.
     Devuelve { clave, paso(fin, ahora), partible } para la cola de
     logic/carga.js, o null si no hay nada que teñir.
     REVISIÓN DEL LOTE: el mismo trabajo sirve para cualquier imagen con su
     mapa de tonos (trabajoDeTinteImagen): el busto del duelo con tu pinta o
     con la camiseta naranja del rival (700x700, 48 ms el tuyo en la compu,
     que en la cola iba ENTERO) y la barrida del rival en naranja (12,6 ms).
     Y si la fuente todavía tiene pendiente la limpieza del anillo violeta
     (la cola del halo), espera a que la haga esa cola, de a tajadas: el
     PampaHaloAsegurar de antes la limpiaba ahí mismo, de una sola vez. */
  /* la banda va por PÍXELES y no por filas (revisión del lote): con 48
     filas fijas, una banda de una pose ancha era el doble que una del busto,
     y en el navegador la tajada en LIBRE llegó a 21,6 ms (12 + una banda +
     el dibujo de la fuente entera, que iba de una sola vez al empezar).
     Ahora cada banda dibuja SU pedazo de la fuente y lo tiñe: unos 16.000
     píxeles por banda, nunca menos de 8 filas */
  var BANDA_PX = 16384, BANDA_MIN = 8;
  function trabajoDeTinte(scene, id, lookCrudo) {
    var P = pedidoDeTinte(scene, id, lookCrudo);
    if (!P || scene.textures.exists(P.clave)) return null;
    return trabajoDeTinteImagen(scene, P.base, P.clave, P.mapa);
  }
  function trabajoDeTinteImagen(scene, base, clave, mapa, numero) {
    if (!scene || !base || !clave || !mapa || !mapa.length || scene.textures.exists(clave)) return null;
    var P = { base: base, clave: clave, mapa: mapa, numero: numero };
    var fase = 0, cv = null, c = null, src = null, w = 0, h = 0, y = 0, banda = BANDA_MIN, reglas = null, mc = null;
    function vivo() { return scene.sys && scene.sys.settings && scene.sys.settings.status <= 5 && scene.sys.settings.status >= 2; }
    return {
      clave: "tinte:" + P.clave,
      partible: true,
      paso: function (fin, ahora) {
        if (!vivo() || scene.textures.exists(P.clave) || !scene.textures.exists(P.base)) return true;
        var reloj = typeof ahora === "function" ? ahora : function () { return 0; };
        if (fase === 0) {
          if (window.PampaHaloPendiente && window.PampaHaloPendiente(P.base)) return false;   // la limpia su cola
          if (window.PampaHaloAsegurar) window.PampaHaloAsegurar(P.base);
          src = scene.textures.get(P.base).getSourceImage();
          w = src.width; h = src.height;
          banda = Math.max(BANDA_MIN, Math.floor(BANDA_PX / Math.max(1, w)));
          cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          c = cv.getContext("2d", { willReadFrequently: true });
          var Z = zonasDe(P.base, src);
          reglas = reglasDeTinte(P.mapa, h, Z && Z.def);
          mc = Z ? lienzoDeMascara(Z) : null;
          fase = 1;
          if (reloj() >= fin) return false;
        }
        if (fase === 1) {
          while (y < h) {
            var alto = Math.min(banda, h - y);
            c.drawImage(src, 0, y, w, alto, 0, y, w, alto);
            var img = c.getImageData(0, y, w, alto);
            tenirFilas(img.data, w, reglas, y, mc ? mc.getImageData(0, y, w, alto).data : null);
            c.putImageData(img, 0, y);
            y += alto;
            if (y < h && reloj() >= fin) return false;
          }
          fase = 2;
          if (reloj() >= fin) return false;
        }
        if (P.numero) borrarNumeroEnCanvas(c, w, h, P.numero);
        var ct = scene.textures.createCanvas(P.clave, w, h);
        if (ct) { ct.getContext().drawImage(cv, 0, 0); ct.refresh(); }
        cv = null; c = null; src = null; mc = null;
        return true;
      }
    };
  }

  /* ══════════════════════════════════════════════════════════════════════
     L06 (texturas-presupuesto) · LA POSE CON TU PINTA, UNA SOLA CLAVE.
     El Master (poseConTuPinta) y el partido (poseHeroeTenida) teñían la
     MISMA pose con el MISMO look y la guardaban con dos claves: "poseM_…" y
     "poseV_…". Medido sobre los manifiestos: las nueve poses de la semana
     que también usa el partido eran 45 MB repetidos en la placa de video,
     y el teñido (35 ms o más por pose) se hacía dos veces. Ahora las dos
     escenas piden acá y la clave es una: "poseT_<pose>_<piel>_<pelo>_<cam>".
     Devuelve la clave teñida, o null si no hay nada que teñir (todo en
     Original, la pose sin tonos en el manifest, o sin la pose cargada). */
  function claveTenida(id, look, marcas) {
    var m = marcas || { piel: look.tPiel, pelo: look.tPelo, cam: look.tCam };
    return "poseT_" + id + "_" + m.piel + "_" + m.pelo + "_" + m.cam;
  }
  /* 25/oct · LA MISMA PINTA EN TODOS LADOS. La rampa de cada zona sale del
     color elegido; si quedó en Original y la pose es una de las genéricas
     del héroe (no la corrida dibujada con tu cara, 'de_cara'), la rampa es
     la ORIGINAL DE TU CARA (medida en su ilustración, data/zonas_manifest):
     con los Rulos en Original el remate salía con la piel clara y el pelo
     azul de la pose, y el retrato con la piel trigueña. Si la cara y la pose
     ya traen casi la misma rampa (medio y brillo a menos de 40), no se tiñe. */
  function rampaOriginalDeCara(zona, def, look, caras) {
    var Z = window.__PAMPA_ZONAS;
    if (!Z || !Z.def || !def || def.quien !== "heroe" || def.de_cara || !caras || !caras.caras || !caras.caras.length) return null;
    var cara = caras.caras[look.cara % caras.caras.length];
    var zc = cara && Z.def["cara_" + cara.id], zp = Z.def["pose_" + def._id];
    if (!zc || !zc.zonas[zona] || !zp || !zp.zonas[zona]) return null;
    /* el medio y el brillo de la rampa: desde que el medio del pelo es la
       mediana de la zona, el castaño de los Rulos (#1a1411) y el azul marino
       del Remate (#0a1b2c) quedan a menos de 40 y solo el brillo los separa.
       La sombra no cuenta: depende de cuánta tinta tiene cada dibujo */
    var A = window.PampaAvatar, igual = [1, 2].every(function (i) {
      var a = A.hexNum(zc.zonas[zona].rampa[i]), b = A.hexNum(zp.zonas[zona].rampa[i]);
      var dr = ((a >> 16) & 255) - ((b >> 16) & 255), dg = ((a >> 8) & 255) - ((b >> 8) & 255), db = (a & 255) - (b & 255);
      return dr * dr + dg * dg + db * db < 1600;
    });
    return igual ? null : zc.zonas[zona].rampa;
  }
  /* el mapa de tonos: lo que el manifest declara de origen → lo del catálogo.
     Cada entrada lleva su zona y su rampa (el teñido por zonas) y, si la
     pose declara el tono de origen, también 'de'/'a'/'tol' para el teñido
     por distancia de las ilustraciones sin máscara.
     Revisión de OJOS: 'croma_min' (opcional, por pose) va a TODAS sus reglas.
     En pose_celebracion (la del gol desde OJOS) la sombra gris del short
     queda a 66 del tono de camiseta (#8cc5e9, tolerancia 95): lo que la piel
     dejó de agarrar con 66 lo agarraba la camiseta, y el short salía con
     manchas del color de tu camiseta. Bajar la tolerancia no alcanzaba (con
     60 queda celeste sin teñir en la camiseta); lo que separa el short de la
     camiseta es el COLOR: medido con Pillow, los grises del short tienen
     croma 0-9 y la camiseta casi toda 20 o más. */
  function mapaDeTinte(def, look, caras) {
    var A = window.PampaAvatar, CAT = A && A.CATALOGO, mapa = [];
    mapa.marcas = { piel: 0, pelo: 0, cam: 0 };
    if (!def || !def.tonos || !CAT) return mapa;
    var hx = function (v) { return parseInt(String(v).slice(1), 16); };
    var T = def.tonos, tol = def.tolerancias || {}, cmin = +def.croma_min || 0;
    var cara = caras && caras.caras && caras.caras.length ? caras.caras[look.cara % caras.caras.length] : null;
    if (look.tPelo > 0 && A.tintePeloValido(def, look.tPelo) && (!cara || A.tintePeloValido(cara, look.tPelo))) {
      var cp = CAT.colores_pelo[look.tPelo - 1];
      mapa.push({ zona: "pelo", rampa: A.RAMPAS.pelo[cp.id], de: T.pelo ? hx(T.pelo) : null, a: hx(cp.hex), tol: tol.pelo || 60, y1: def.pelo_y1 != null ? def.pelo_y1 : 0.45, cmin: cmin });
      mapa.marcas.pelo = look.tPelo;
    } else {
      var rp = rampaOriginalDeCara("pelo", def, look, caras);
      if (rp) { mapa.push({ zona: "pelo", rampa: rp }); mapa.marcas.pelo = "o" + look.cara; }
    }
    if (look.tPiel > 0) {
      var pi = CAT.pieles[look.tPiel - 1];
      mapa.push({ zona: "piel", rampa: A.RAMPAS.piel[pi.id], de: T.piel ? hx(T.piel) : null, a: hx(pi.hex), tol: tol.piel || 80, cmin: cmin });
      mapa.marcas.piel = look.tPiel;
    } else {
      var rpi = rampaOriginalDeCara("piel", def, look, caras);
      if (rpi) { mapa.push({ zona: "piel", rampa: rpi }); mapa.marcas.piel = "o" + look.cara; }
    }
    if (look.tCam > 0 && caras && caras.camisetas && caras.camisetas.length) {
      var ca = caras.camisetas[(look.tCam - 1) % caras.camisetas.length];
      mapa.push({ zona: "camiseta", rampa: A.RAMPAS.camiseta[ca.n], de: T.camiseta ? hx(T.camiseta) : null, a: hx(ca.hex), tol: tol.camiseta || 95, cmin: cmin });
      mapa.marcas.cam = look.tCam;
    }
    return mapa;
  }
  /* el busto (las caras del editor, del duelo y del panel): lo elegido, y
     el rival siempre con la camiseta naranja de bando. Mismo mapa que las
     poses; el editor y el partido lo piden acá */
  function mapaDeBusto(cara, look, caras, rival) {
    var A = window.PampaAvatar, CAT = A.CATALOGO, mapa = [];
    var hx = function (v) { return parseInt(String(v).slice(1), 16); };
    var T = cara.tonos || {}, tol = (caras && caras.tolerancias) || {};
    if (look.tPelo > 0 && A.tintePeloValido(cara, look.tPelo)) {
      var cp = CAT.colores_pelo[look.tPelo - 1];
      mapa.push({ zona: "pelo", rampa: A.RAMPAS.pelo[cp.id], de: T.pelo && T.pelo !== T.piel ? hx(T.pelo) : null, a: hx(cp.hex), tol: tol.pelo || 46, y1: cara.pelo_y1 != null ? cara.pelo_y1 : 0.5 });
    }
    if (look.tPiel > 0) {
      var pi = CAT.pieles[look.tPiel - 1];
      mapa.push({ zona: "piel", rampa: A.RAMPAS.piel[pi.id], de: T.piel ? hx(T.piel) : null, a: hx(pi.hex), tol: tol.piel || 85 });
    }
    if (rival) mapa.push({ zona: "camiseta", rampa: A.RAMPAS.camiseta["Naranja rival"], de: T.camiseta ? hx(T.camiseta) : null, a: 0xFF8A50, tol: tol.camiseta || 95 });
    else if (look.tCam > 0 && caras && caras.camisetas && caras.camisetas.length) {
      var ca = caras.camisetas[(look.tCam - 1) % caras.camisetas.length];
      mapa.push({ zona: "camiseta", rampa: A.RAMPAS.camiseta[ca.n], de: T.camiseta ? hx(T.camiseta) : null, a: hx(ca.hex), tol: tol.camiseta || 95 });
    }
    return mapa;
  }
  /* qué hay que teñir: { base, clave, mapa } o null si nada */
  function pedidoDeTinte(scene, id, lookCrudo) {
    var A = window.PampaAvatar, base = claveDePoseDeVos(scene, id);
    if (!A || !scene || !scene.textures.exists(base)) return null;
    var pm = scene.game.registry.get("poses"), def = pm && pm.poses && pm.poses[id];
    if (!def || !def.tonos || !lookCrudo) return null;
    var look;
    try { look = A.validarLook(lookCrudo); } catch (e) { return null; }
    if (!look) return null;
    var mapa = mapaDeTinte(Object.assign({ _id: id }, def), look, scene.game.registry.get("caras"));
    if (!mapa.length) return null;
    return { base: base, clave: claveTenida(id, look, mapa.marcas) + (base === "pose_" + id ? "" : window.PampaGenero.SUFIJO), mapa: mapa };
  }
  /* la pose de VOS: la de jugadora si se eligió y está bajada (logic/genero.js) */
  function claveDePoseDeVos(scene, id) {
    var G = window.PampaGenero;
    return G ? G.claveDeVos("pose_" + id, scene.game.registry.get("genero"), function (k) { return scene.textures.exists(k); }) : "pose_" + id;
  }
  /* la pose de VOS con su pinta; sin tintes, la variante de jugadora si la
     hay, o null (y el que llama pone la de siempre) */
  function poseTenida(scene, id, lookCrudo) {
    var P = pedidoDeTinte(scene, id, lookCrudo);
    if (!P) {
      var v = claveDePoseDeVos(scene, id);
      return v === "pose_" + id ? null : v;
    }
    if (scene.textures.exists(P.clave)) return P.clave;
    try { tenirImagen(scene, P.base, P.clave, P.mapa); } catch (e) { return null; }
    return scene.textures.exists(P.clave) ? P.clave : null;
  }

  return { cara: cara, jugador: jugador, cineJugador: cineJugador, heroico: heroico, retrato64: retrato64, velloDe: velloDe, tenirImagen: tenirImagen, renumerarImagen: renumerarImagen, KITS: KITS, bake: bake,
    claveTenida: claveTenida, mapaDeTinte: mapaDeTinte, pedidoDeTinte: pedidoDeTinte, poseTenida: poseTenida,
    reglasDeTinte: reglasDeTinte, tenirFilas: tenirFilas, trabajoDeTinte: trabajoDeTinte, trabajoDeTinteImagen: trabajoDeTinteImagen,
    mapaDeBusto: mapaDeBusto, zonasDe: zonasDe };
})();
