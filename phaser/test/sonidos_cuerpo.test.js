/* PAMPA STAR · LA PELOTA SUENA DISTINTO EN LA CABEZA Y EN EL PECHO (15/nov)
   Pedido de Rodri del 14/nov (más humano): los sonidos del cuerpo. Primero,
   el golpe: el cabezazo y el control de pecho sonaban como un botinazo.
   audio/sfx.js saca cabeza() y pecho() de la misma patada grabada, más
   grave y con un pasabajos. Con un contexto de audio de mentira: no suena.
     [1] kick() es la patada tal cual; cabeza() y pecho() la misma muestra,
         más lenta y con pasabajos, el pecho más sordo que la cabeza
     [2] el cabezazo (menú de la pelota alta y EL TOQUE) suena a cabeza y
         BAJARLA suena a pecho
     [3] el arquero que se tira cae con un golpe más sordo que el pecho, donde
         sale el polvo
     [4] el que salta (cabezazo, chilena, palomita) pica: más suave que la
         caída, cuando entra a la escena
     [5] el que le pega fuerte se queja: un quejido grabado (CC0) que rota
         sin repetir, más agudo para VOS jugadora, en el plano del pie, el
         frente y EL TOQUE
     [6] VOS fundido respira agitado (grabación CC0) con la pelota en juego,
         como mucho una vez cada respiro_cada_ms, más agudo si es jugadora
   node phaser/test/sonidos_cuerpo.test.js */
"use strict";
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
let ok = 0, mal = 0;
function assert(c, m) { if (c) ok++; else { mal++; console.error("✗ " + m); } }

global.window = global;
global.localStorage = { getItem: () => null, setItem: () => { } };
const ctxs = [];
const Param = v => ({ value: v, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; },
  exponentialRampToValueAtTime(x) { this.value = x; }, setTargetAtTime() { }, cancelScheduledValues() { } });
function Nodo(tipo, c) { this.tipo = tipo; this.salidas = []; c.nodos.push(this); }
Nodo.prototype.connect = function (n) { this.salidas.push(n); return n; };
function FakeCtx() { this.nodos = []; this.state = "suspended"; this.currentTime = 0; this.sampleRate = 48000; this.destination = new Nodo("destino", this); ctxs.push(this); }
FakeCtx.prototype.createGain = function () { const n = new Nodo("gain", this); n.gain = Param(1); return n; };
FakeCtx.prototype.createBiquadFilter = function () { const n = new Nodo("filtro", this); n.frequency = Param(350); n.Q = Param(1); return n; };
FakeCtx.prototype.createDynamicsCompressor = function () { const n = new Nodo("limitador", this); ["threshold", "knee", "ratio", "attack", "release"].forEach(k => n[k] = Param(0)); return n; };
FakeCtx.prototype.createOscillator = function () { const n = new Nodo("osc", this); n.frequency = Param(440); n.start = () => { }; n.stop = () => { }; return n; };
FakeCtx.prototype.createBuffer = function () { return { getChannelData: () => [] }; };
FakeCtx.prototype.createBufferSource = function () { const n = new Nodo("fuente", this); n.playbackRate = Param(1); n.start = () => { }; n.stop = () => { }; return n; };
FakeCtx.prototype.resume = function () { this.state = "running"; };
FakeCtx.prototype.decodeAudioData = function (ab, bien) { bien({ ruta: ab.ruta, duration: 1 }); };
global.AudioContext = FakeCtx;
global.fetch = ruta => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ ruta: ruta }) });
const esperar = ms => new Promise(r => setTimeout(r, ms || 0));

const S = require(path.join(RAIZ, "phaser/audio/sfx.js"));
const BAL = require(path.join(RAIZ, "phaser/data/balance.json"));

(async function () {
  /* [1] */
  S.configurarMezcla(BAL.audio_mezcla);
  S.kick();
  S.cargarMuestras("../assets/sonidos/");
  await esperar(); await esperar();
  const golpe = fn => {
    const c = ctxs[0], antes = c.nodos.length;
    fn();
    const nuevos = c.nodos.slice(antes), f = nuevos.find(n => n.tipo === "fuente");
    const filtro = f && f.salidas[0] && f.salidas[0].tipo === "filtro" ? f.salidas[0] : null;
    return { f, filtro };
  };
  const k = golpe(() => S.kick()), cab = golpe(() => S.cabeza()), pe = golpe(() => S.pecho());
  assert(k.f && /patada\.ogg$/.test(k.f.buffer.ruta) && !k.filtro && k.f.playbackRate.value === 1, "[1] kick es la patada tal cual");
  [["cabeza", cab], ["pecho", pe]].forEach(([n, g]) => {
    assert(g.f && /patada\.ogg$/.test(g.f.buffer.ruta), "[1] " + n + " sale de la patada grabada");
    assert(g.f && g.f.playbackRate.value < 1, "[1] " + n + " más grave que la patada (" + (g.f && g.f.playbackRate.value) + ")");
    assert(g.filtro && g.filtro.type === "lowpass", "[1] SÍNTOMA: " + n + " sin pasabajos, suena a botín");
  });
  assert(pe.filtro && cab.filtro && pe.filtro.frequency.value < cab.filtro.frequency.value && pe.f.playbackRate.value < cab.f.playbackRate.value, "[1] el pecho más sordo que la cabeza");
  console.log("[1] cabeza: x" + cab.f.playbackRate.value + " bajo " + cab.filtro.frequency.value + " Hz · pecho: x" + pe.f.playbackRate.value + " bajo " + pe.filtro.frequency.value + " Hz");

  /* [3] */
  const ca = golpe(() => S.caida());
  assert(ca.f && /patada\.ogg$/.test(ca.f.buffer.ruta) && ca.filtro && ca.filtro.type === "lowpass", "[3] caida sale de la patada con pasabajos");
  assert(ca.filtro && ca.filtro.frequency.value < pe.filtro.frequency.value && ca.f.playbackRate.value < pe.f.playbackRate.value, "[3] SÍNTOMA: la caída suena a pelota, no a cuerpo");
  assert(BAL.audio_mezcla.caida > 0, "[3] la caída tiene nivel en balance.audio_mezcla");

  /* [4] */
  const sa = golpe(() => S.salto());
  assert(sa.f && sa.filtro && sa.filtro.type === "lowpass" && sa.f.playbackRate.value < 1, "[4] el salto sale de la patada, grave y con pasabajos");
  assert(sa.f && ca.f && sa.f.playbackRate.value > ca.f.playbackRate.value, "[4] el pique es distinto de la caída");
  assert(BAL.audio_mezcla.salto > 0, "[4] el salto tiene nivel en balance.audio_mezcla");

  /* [5] */
  const es = [0, 1, 2, 3, 4, 5].map(() => golpe(() => S.esfuerzo(false)));
  assert(es.every(g => g.f && /esfuerzo_[1-4]\.ogg$/.test(g.f.buffer.ruta) && g.f.playbackRate.value === 1), "[5] el esfuerzo sale de las cuatro grabaciones, a su tono");
  assert(es.every((g, i) => i === 0 || g.f.buffer.ruta !== es[i - 1].f.buffer.ruta), "[5] no repite el quejido anterior");
  const ag = golpe(() => S.esfuerzo(true));
  assert(ag.f && ag.f.playbackRate.value > 1, "[5] la jugadora, más aguda (" + (ag.f && ag.f.playbackRate.value) + ")");
  assert(BAL.audio_mezcla.esfuerzo > 0, "[5] el esfuerzo tiene nivel en balance.audio_mezcla");
  [1, 2, 3, 4].forEach(n => assert(fs.existsSync(path.join(RAIZ, "assets/sonidos/esfuerzo_" + n + ".ogg")), "[5] esfuerzo_" + n + ".ogg está"));

  /* [6] */
  const rp = golpe(() => S.respiro(false)), rpa = golpe(() => S.respiro(true));
  assert(rp.f && /respiro\.ogg$/.test(rp.f.buffer.ruta) && rp.f.playbackRate.value === 1 && rpa.f.playbackRate.value > 1, "[6] la respiración grabada, más aguda para la jugadora");
  assert(BAL.audio_mezcla.respiro > 0 && BAL.aguante.respiro_desde > 0 && BAL.aguante.respiro_cada_ms > 0, "[6] su nivel y su regla en balance");

  /* [2] */
  const M = fs.readFileSync(path.join(RAIZ, "phaser/scenes/match.js"), "utf8").replace(/\r\n/g, "\n");
  const i = M.indexOf("  dispararAereo(id, ej, prepFirulete) {"), resto = M.slice(i + 10), fin = resto.search(/\n  [A-Za-z_]+\([^)]*\) \{\n/);
  const aereo = M.slice(i, i + 10 + fin);
  assert(/sfx: id === "cabezazo" \? "cabeza" : "kick"/.test(aereo), "[2] el cine del cabezazo suena a cabeza");
  assert(/id === "cabezazo" \? snd\.cabeza\(\) : snd\.kick\(\)/.test(aereo), "[2] sin cine, el cabezazo también");
  assert(/texto: "BAJARLA"[^\n]*this\.SFX\.pecho\(\)/.test(M), "[2] BAJARLA suena a pecho");
  const T = fs.readFileSync(path.join(RAIZ, "phaser/scenes/toque_ui.js"), "utf8").replace(/\r\n/g, "\n");
  assert(/tecnica === "cabezazo" \? this\.SFX\.cabeza\(\) : this\.SFX\.kickFuerte\(\)/.test(T), "[2] EL TOQUE de cabeza suena a cabeza");

  const dust = M.slice(M.indexOf("  dust(x, y) {"), M.indexOf("  dust(x, y) {") + 600);
  assert(/this\.SFX\.caida\(\)/.test(dust.slice(0, dust.indexOf("\n  }\n"))), "[3] el polvo del arquero suena a caída");

  assert(/salto: id === "cabezazo" \|\| id === "chilena" \|\| id === "palomita"/.test(aereo), "[4] cabezazo, chilena y palomita entran saltando");
  assert(/if \(cfg\.salto && this\.SFX\) this\.SFX\.salto\(\);/.test(M), "[4] la escena hace sonar el salto");

  assert(/esfuerzoDe\(j\) \{\s+if \(this\.SFX && this\.SFX\.esfuerzo\) this\.SFX\.esfuerzo\(!!\(j && j\.esVos && this\.game\.registry\.get\("genero"\) === "jugadora"\)\);/.test(M), "[5] la voz aguda es la de VOS jugadora");
  const pie = M.slice(M.indexOf("  planoPie() {"), M.indexOf("  planoViaje() {"));
  assert(/this\.esfuerzoDe\(j\);/.test(pie), "[5] SÍNTOMA: el remate sin el esfuerzo de quien patea");
  assert(/if \(this\.esfuerzoDe\) this\.esfuerzoDe\(fr\.j\);/.test(fs.readFileSync(path.join(RAIZ, "phaser/scenes/frente_ui.js"), "utf8").replace(/\r\n/g, "\n")), "[5] en el frente también");
  assert(/if \(this\.esfuerzoDe\) this\.esfuerzoDe\(tq\.j\);/.test(T), "[5] y en EL TOQUE");

  /* [6] la regla, corrida con la función de verdad */
  const iR = M.indexOf("  respirarSiFundido() {"), cuerpoR = M.slice(iR, M.indexOf("\n  }\n", iR) + 4).replace(/\r/g, "");
  const respirar = new Function("return function " + cuerpoR.trim())();
  const oidos = [];
  const esc = (aguante, estado) => ({ estado, _respiroProx: 0, time: { now: 0 }, BAL: { aguante: BAL.aguante },
    st: { mios: [{ esVos: true, aguante }] }, SFX: { respiro: a => oidos.push(a) }, game: { registry: { get: () => "jugadora" } } });
  const e1 = esc(100, "LIBRE");
  respirar.call(e1); e1.time.now = 3000; respirar.call(e1); e1.time.now = BAL.aguante.respiro_cada_ms + 1; respirar.call(e1);
  assert(oidos.length === 2 && oidos[0] === true, "[6] fundido respira, no más de una vez cada respiro_cada_ms (" + oidos.length + ")");
  respirar.call(esc(900, "LIBRE")); respirar.call(esc(100, "CINE"));
  assert(oidos.length === 2, "[6] entero, o con la pelota quieta, no respira");
  assert(/this\._respiroProx = 0;/.test(M.slice(M.indexOf("  init() {"), M.indexOf("\n  create() {"))), "[6] la cuenta se reinicia en init()");

  if (mal) { console.error("\n✗ " + mal + " fallaron, " + ok + " ok"); process.exit(1); }
  console.log("\n✓ TODOS OK — " + ok + " asserts, 0 fallaron.");
})();
