/* ============================================================================
   PAMPA STAR · phaser/sw.js — el SERVICE WORKER de la PWA (V7 §5; rehecho
   en la tanda 1.0, lote L05). El scope es phaser/ (el clásico no se toca).

   ═══ DOS CACHÉS (L05, cache-que-no-se-tira) ═══

   Lo que estaba mal, medido: todo, imágenes de /assets/ incluidas, iba a UNA
   caché, y activate borraba toda caché con otro nombre. Cada versión nueva
   tiraba las poses, caras y fondos ya bajados: unos 12 MB por persona en
   cada deploy (14.102.712 bytes de assets servidos, du sobre git ls-files),
   con datos prepagos. Por eso desde L01 el nombre de la caché quedó
   congelado en "v16-toma" y la versión iba aparte. Y la música no entraba
   NUNCA: el <audio> pide con Range, el server contesta 206 y Cache.put
   rechaza los 206 (lo dice la especificación), así que volvía a bajar en
   cada sesión.

   Ahora:
     · "pampa-codigo-<VERSION>": html, js y json. Se barre en cada versión,
       como antes: el código de una versión no se mezcla con el de otra.
       Desde la revisión L05 eso también vale ADENTRO: solo se escribe con
       lo que se sabe de VERSION (ver "CADA PÁGINA, ATADA…").
     · "pampa-assets": poses, caras, fondos, música, tipografías, motor e
       íconos. SOBREVIVE a las versiones. Cada entrada se guarda con su
       huella en la clave (ruta?h=<huella>, ver ASSETS_HUELLA): si un asset
       cambia, cambia su clave, se baja SOLO ese y activate borra la entrada
       vieja. Lo que no cambió no se vuelve a pedir nunca.
     · la música se pide al server SIN Range (el archivo entero, 200), se
       guarda ese 200 y a cada pedido con Range se le contesta el pedazo que
       pidió (206) sacado de la caché.

   ═══ CON SEÑAL FLOJA (L05, arranque-con-senal-floja) ═══

     · el código va primero a la red, pero con tope de 3 s: si hay copia y
       la red no contestó, contesta la copia (ver "EL CÓDIGO");
     · la instalación es atómica: o baja todo lo crítico o no se activa, y
       la caché anterior queda (ver "LA INSTALACIÓN ATÓMICA");
     · (revisión L05) cada página queda atada a la versión de su
       index.html y su código sale de un solo lado: un deploy con la señal
       floja no arma una página con scripts de dos versiones (ver "CADA
       PÁGINA, ATADA…");
     · (revisión L05) un asset que se está bajando no se pide dos veces, y
       lo que baja se guarda solo si coincide con su huella;
     · abrir el juego sin red con ?ref= o ?embed= en el link cae al
       index.html guardado.

   VERSION es la que se VE (editor, "Algo se trabó", informe de error) y es
   IGUAL a window.PAMPA_VERSION de index.html (informe.test.js). Se sube en
   cada publicación que toque phaser/: ahora eso solo barre el código.
   ========================================================================== */
"use strict";
const VERSION = "v39-barrio-vivo";
const CODIGO = "pampa-codigo-" + VERSION;
const ASSETS = "pampa-assets";
/* los temas que se bajan al instalar, por su clave de data/audio.json: el
   del menú y la intro, y los dos del partido (alternan por fecha).
   El resto entra cuando el <audio> lo pide: ante cualquier pedido de un
   tema sin copia este worker baja el archivo entero (responderAsset).
   Hasta L05 audio/sfx.js creaba los <audio> con preload="auto" y el mapa
   entero se bajaba junto al registrarse (medido: pampa-assets pasó de 3 a
   9 temas en 6 s sin que sonara ninguno). Desde L06 (carga-liviana) nacen
   con preload="none" y se precarga solo el tema que puede venir después
   del que suena (logic/musica.js, siguientes): así el primer toque de un
   tema no espera a que baje entero (ya se pidió antes) y lo que no se
   escucha en la sesión no le pelea la señal a las imágenes. */
const TEMAS_PRECACHE = ["opening", "partido", "partido_alt"];
const PRECACHE = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  /* L08: el ícono que recortan los lanzadores de Android (metadatos.test.js) */
  "./icon-512-maskable.png",
  "./vendor/phaser.min.js",
  "./vendor/three.min.js", "./vendor/GLTFLoader.js",
  "./logic/duel.js", "./logic/perspectiva.js", "./logic/partido.js",
  "./logic/relator.js", "./logic/dialogo.js", "./logic/definicion.js", "./logic/master.js",
  "./logic/temporada.js", "./logic/final.js", "./logic/capitulos.js", "./logic/puesto.js", "./logic/prueba.js", "./logic/avatar.js", "./logic/tiro.js",
  "./logic/jugadon.js", "./logic/toque.js", "./logic/frente.js", "./logic/penal.js", "./logic/flujo.js", "./logic/pared.js", "./logic/tutorial.js", "./logic/vida.js", "./logic/genero.js", "./logic/semana.js", "./logic/piel.js",
  "./logic/escudos.js", "./logic/ambiente.js", "./logic/vestir.js", "./logic/halo.js", "./logic/pierna.js", "./logic/lectura.js", "./logic/drama.js", "./logic/escalera.js",
  /* tanda 1.0 (L05): los seis módulos que index.html carga desde el
     verano y nunca entraron acá. Sin red, la segunda visita abría sin mapa
     de La Pampa, sin cartas, sin cursor y sin música. Desde L05 lo vigila
     sw_precache.test.js: todo lo que carga index.html tiene que estar acá. */
  "./logic/musica.js", "./logic/mapa.js", "./logic/cartas.js", "./logic/foco.js",
  /* tanda 1.0: el informe de error. OJO, VERSION de acá arriba y
     window.PAMPA_VERSION de index.html se suben JUNTAS (informe.test.js) */
  "./logic/informe.js",
  /* tanda 1.0 (L03): el saneo del save del Master y el código de carrera */
  "./logic/save_master.js", "./logic/carrera.js",
  /* tanda 1.0 (L04): qué hace el atrás del teléfono en cada pantalla */
  "./logic/atras.js",
  /* 20/oct: la pantalla de título y sus opciones */
  "./logic/opciones.js", "./scenes/titulo.js", "./logic/cuidado.js",
  /* tanda 1.0 (L05): la carga con señal floja */
  "./logic/carga.js",
  /* tanda 1.0 (L06): el tope de las texturas en memoria */
  "./logic/memoria.js",
  /* tanda 1.0 (L07): dónde corre el juego y la pantalla completa */
  "./logic/entorno.js", "./scenes/pantalla_ui.js",
  /* tanda 1.0 (L08c): las poses vestidas antes, y el hilo aparte que las
     viste (no lo carga index.html: lo pide la página con new Worker y él
     pide logic/vestir.js, que ya está arriba). Si igual no llega, la tabla
     las viste en el hilo de la página (scenes/vestidas_ui.js) */
  "./scenes/vestidas_ui.js", "./logic/vestir_obrero.js",
  "./audio/sfx.js",
  "./scenes/sprites.js", "./scenes/avatar_arte.js", "./scenes/intro.js",
  "./scenes/editor.js", "./scenes/master.js", "./scenes/ceremonia_ui.js", "./scenes/capitulo_ui.js", "./scenes/prueba_ui.js", "./scenes/match.js",
  "./scenes/definicion_ui.js", "./scenes/jugadon_ui.js", "./scenes/toque_ui.js", "./scenes/frente_ui.js", "./scenes/escenas_v9.js", "./scenes/cine_arte.js", "./scenes/toma_remate.js", "./scenes/mundo3d.js", "./scenes/cancha3d.js", "./scenes/muneco3d.js", "./scenes/modelos3d.js", "./scenes/figuras3d.js", "./scenes/prueba3d.js", "./scenes/barrio3d.js", "./scenes/sets3d.js", "./scenes/fondos3d.js", "./scenes/piel_ui.js",
  "./scenes/escudos_ui.js", "./scenes/semana_ui.js", "./scenes/tribuna_ui.js", "./scenes/feel_ui.js", "./scenes/onda_ui.js", "./scenes/reloj.js",
  "./scenes/cartas_ui.js", "./scenes/foco_ui.js",
  "./data/balance.json",
  "../data/eventos_temporada.json", "../data/audio.json",
  "../data/semana.json", "../data/roster_pampeano.json", "../data/portraits_manifest.json",
  "../data/megacosas.json", "../data/relatos.json",
  "../data/poses_manifest.json", "../data/caras_manifest.json", "../data/zonas_manifest.json",
  "../data/divisiones.json", "../data/identidades_manifest.json",
  "../data/entrevista.json", "../data/tribuna.json", "../data/ambientes.json", "../data/final.json",
  "../assets/fonts/PressStart2P-Regular.ttf", "../assets/fonts/VT323-Regular.ttf",
  "../assets/fonts/PixelifySans-Regular.ttf",
  "../assets/fonts/ArchivoBlack-Regular.ttf", "../assets/fonts/BowlbyOne-Regular.ttf"
];

/* ═══ LA HUELLA DE LOS ASSETS (tanda 1.0, L05) ═══════════════════════════
   Tamaño y los primeros 12 caracteres del SHA-256 de cada archivo de
   assets/ (menos _fuente y los .md), del motor y de los íconos, con la ruta
   desde la raíz del sitio. NO SE EDITA A MANO: la genera
     node phaser/test/sw_precache.test.js --escribir
   y el mismo test pone la suite en rojo si un asset cambió y esto no.
   Por qué: 13 de los 16 commits que tocaron assets/ desde el 17/jul no
   tocaron sw.js, y como los assets salen primero de la caché, quien ya
   había jugado seguía viendo el archivo viejo (d6c88ae: el fondo del menú
   con el logo de una marca). La huella es la que dice qué asset cambió. */
const ASSETS_HUELLA = {
  "assets/fonts/ArchivoBlack-Regular.ttf": "90988-dd9a89a019b4",
  "assets/fonts/BowlbyOne-Regular.ttf": "59856-c46a806d7b51",
  "assets/fonts/PixelifySans-Regular.ttf": "79160-c1d231bf8963",
  "assets/fonts/PressStart2P-Regular.ttf": "118204-034c77f1f05e",
  "assets/fonts/VT323-Regular.ttf": "153116-cf4de751ada7",
  "assets/mascaras/cara_clasico.png": "9221-abff8cd8f116",
  "assets/mascaras/cara_clasico_jugadora.png": "9353-f1272639ef12",
  "assets/mascaras/cara_colorado.png": "9754-f577b64e8395",
  "assets/mascaras/cara_colorado_jugadora.png": "11064-799072f11e69",
  "assets/mascaras/cara_flequillo.png": "10137-61d9499f2b92",
  "assets/mascaras/cara_flequillo_jugadora.png": "9724-463071979a13",
  "assets/mascaras/cara_melena.png": "11007-3a7d6d51fddc",
  "assets/mascaras/cara_melena_jugadora.png": "10189-dc7dead9638c",
  "assets/mascaras/cara_mohicano.png": "8208-900a69987125",
  "assets/mascaras/cara_mohicano_jugadora.png": "7868-ffdb370c3593",
  "assets/mascaras/cara_rapado.png": "6534-e4aeb61f6ac4",
  "assets/mascaras/cara_rapado_jugadora.png": "6471-b4241d9375cc",
  "assets/mascaras/cara_rulos.png": "11328-b7711129fec4",
  "assets/mascaras/cara_rulos_jugadora.png": "10945-7b3a5659e2df",
  "assets/mascaras/pose_cabezazo.png": "9490-920854b7d155",
  "assets/mascaras/pose_cabezazo_jugadora.png": "9998-31251f5e1c37",
  "assets/mascaras/pose_cabezazo_v2.png": "16815-77ab07b6a0e1",
  "assets/mascaras/pose_cansado.png": "17663-ff589c227559",
  "assets/mascaras/pose_cansado_jugadora.png": "17983-a3b03e2197a0",
  "assets/mascaras/pose_celebracion.png": "22501-33a8c59d1661",
  "assets/mascaras/pose_celebracion_jugadora.png": "22078-882ed58d44ee",
  "assets/mascaras/pose_chilena.png": "9529-bd8e2bb8a3e8",
  "assets/mascaras/pose_chilena_jugadora.png": "9628-f416f962cc86",
  "assets/mascaras/pose_corriendo.png": "10065-dd01db5654d5",
  "assets/mascaras/pose_corriendo_1.png": "16039-fa18efeab6fc",
  "assets/mascaras/pose_corriendo_1_jugadora.png": "16117-5c8bae7cb7ec",
  "assets/mascaras/pose_corriendo_2.png": "17793-12541dd11a1a",
  "assets/mascaras/pose_corriendo_2_jugadora.png": "16985-84d30d926187",
  "assets/mascaras/pose_corriendo_3.png": "17547-951c8102fa80",
  "assets/mascaras/pose_corriendo_3_jugadora.png": "16998-77e00e571ff0",
  "assets/mascaras/pose_corriendo_colorado.png": "9935-0feb44fdf353",
  "assets/mascaras/pose_corriendo_colorado_izq.png": "4656-80a76b89e4ad",
  "assets/mascaras/pose_corriendo_colorado_izq_jugadora.png": "4521-5a56302eeea2",
  "assets/mascaras/pose_corriendo_colorado_jugadora.png": "9840-6a84996a0890",
  "assets/mascaras/pose_corriendo_flequillo.png": "9790-7fac3448dbd2",
  "assets/mascaras/pose_corriendo_flequillo_izq.png": "4653-0673d66bfb94",
  "assets/mascaras/pose_corriendo_flequillo_izq_jugadora.png": "4681-f4cc715fbacf",
  "assets/mascaras/pose_corriendo_flequillo_jugadora.png": "9829-0a5527a1c074",
  "assets/mascaras/pose_corriendo_izq.png": "4443-b4be167babbf",
  "assets/mascaras/pose_corriendo_izq_jugadora.png": "5560-ccba51014158",
  "assets/mascaras/pose_corriendo_jugadora.png": "9805-80671b85a5f6",
  "assets/mascaras/pose_corriendo_melena.png": "9987-b362bb7b6285",
  "assets/mascaras/pose_corriendo_melena_izq.png": "4713-00ff9df5133b",
  "assets/mascaras/pose_corriendo_melena_izq_jugadora.png": "4798-3897caf2f18f",
  "assets/mascaras/pose_corriendo_melena_jugadora.png": "10646-eba481a6c2c7",
  "assets/mascaras/pose_corriendo_mohicano.png": "9496-727f99a2917a",
  "assets/mascaras/pose_corriendo_mohicano_izq.png": "4525-d0187ea95cee",
  "assets/mascaras/pose_corriendo_mohicano_izq_jugadora.png": "4383-1d7bad43b581",
  "assets/mascaras/pose_corriendo_mohicano_jugadora.png": "9663-5156402e8adc",
  "assets/mascaras/pose_corriendo_rapado.png": "9093-6c55022a933c",
  "assets/mascaras/pose_corriendo_rapado_izq.png": "4344-13530a08d0f3",
  "assets/mascaras/pose_corriendo_rapado_izq_jugadora.png": "4028-1ba87e6be278",
  "assets/mascaras/pose_corriendo_rapado_jugadora.png": "8915-67115713f59d",
  "assets/mascaras/pose_corriendo_rulos.png": "10076-133a2ee11797",
  "assets/mascaras/pose_corriendo_rulos_izq.png": "4706-4f82efe62953",
  "assets/mascaras/pose_corriendo_rulos_izq_jugadora.png": "4496-e232a7ce5027",
  "assets/mascaras/pose_corriendo_rulos_jugadora.png": "9571-28df2f0438f9",
  "assets/mascaras/pose_de_espaldas.png": "14437-7bc145e004ba",
  "assets/mascaras/pose_de_espaldas_jugadora.png": "16558-7134f4e7f3c0",
  "assets/mascaras/pose_de_espaldas_sin_pelota.png": "13848-7280b3461e13",
  "assets/mascaras/pose_de_espaldas_sin_pelota_jugadora.png": "13735-9c6c17ab63ba",
  "assets/mascaras/pose_festejo.png": "9189-ca59ef207b27",
  "assets/mascaras/pose_festejo_espalda.png": "2988-9d2be6dcf50a",
  "assets/mascaras/pose_festejo_espalda_jugadora.png": "2979-f32c52053cdd",
  "assets/mascaras/pose_festejo_jugadora.png": "9166-97290e5ebb67",
  "assets/mascaras/pose_gambeta_encara.png": "8031-7b77fdac72fc",
  "assets/mascaras/pose_gambeta_encara_jugadora.png": "7778-91fa1a879ec1",
  "assets/mascaras/pose_gambeta_gana.png": "10271-8504b86f4b01",
  "assets/mascaras/pose_gambeta_gana_jugadora.png": "10193-9ef7fea27d36",
  "assets/mascaras/pose_gambeta_pierde.png": "10628-4a580444ef60",
  "assets/mascaras/pose_gambeta_pierde_jugadora.png": "11182-bffa1605176d",
  "assets/mascaras/pose_pared.png": "9250-e8699a1b59d6",
  "assets/mascaras/pose_pared_jugadora.png": "9332-afa654ffabe5",
  "assets/mascaras/pose_pase.png": "15906-64e19a04eefc",
  "assets/mascaras/pose_pase_jugadora.png": "16777-7bb3fa21929e",
  "assets/mascaras/pose_quite.png": "14041-a1b4b18555b9",
  "assets/mascaras/pose_quite_jugadora.png": "14340-b6c9d6c83e79",
  "assets/mascaras/pose_recibiendo.png": "17125-88e6cf2e97bd",
  "assets/mascaras/pose_recibiendo_jugadora.png": "15606-b7facf937fd1",
  "assets/mascaras/pose_remate.png": "9477-a1931461bc28",
  "assets/mascaras/pose_remate_jugadora.png": "9456-5afe3f1f2eac",
  "assets/mascaras/pose_tiro.png": "14997-df5a15e87a9e",
  "assets/mascaras/pose_tiro_jugadora.png": "15500-f40f6c34839f",
  "assets/mascaras/pose_volea.png": "14934-d0c93dae63e5",
  "assets/mascaras/pose_volea_jugadora.png": "14767-bfb7ce11b94b",
  "assets/modelos/arquera.glb": "175864-da2dc1e1d59e",
  "assets/modelos/arquero.glb": "177200-24d616298b76",
  "assets/modelos/jugador.glb": "171764-0c03bf83bceb",
  "assets/modelos/jugadora.glb": "170424-a130227ecfce",
  "assets/musica/After_the_Rain_Stops.ogg": "29880-d00a20d3c137",
  "assets/musica/Beyond_the_Mushroom_Bridge.ogg": "368824-4f5964f7ec9f",
  "assets/musica/Last_Ten_Seconds_loop.ogg": "305385-77fdd914119b",
  "assets/musica/Low_Light_Protocol_loop.ogg": "362507-6f138b2e7eb6",
  "assets/musica/Quiet_Morning_Walk_loop.ogg": "273815-a7fbe9dd1636",
  "assets/musica/The_Longest_Minute_loop.ogg": "805534-c039f7487489",
  "assets/musica/The_Winning_Strike_loop.ogg": "450879-d797830965aa",
  "assets/musica/Under_the_Floodlights.ogg": "382461-53f8f4e800a0",
  "assets/musica/Victory_Lap_At_Dawn.ogg": "252790-d5ddeaad9057",
  "assets/musica/Voltage_Breakaway_loop.ogg": "432621-bf55091720f6",
  "assets/musica/cuarteto_cierre.ogg": "31392-8fddfbd2ae9c",
  "assets/musica/cuarteto_defensa_loop.ogg": "391070-523e6a2403a7",
  "assets/musica/cuarteto_derrota.ogg": "31768-09aa3a2b9100",
  "assets/musica/cuarteto_opening.ogg": "266022-583a39534c7a",
  "assets/musica/cuarteto_partido_loop.ogg": "366427-02237cbdee97",
  "assets/musica/cuarteto_remate.ogg": "138133-c8f774eba094",
  "assets/musica/cuarteto_semana_loop.ogg": "378775-5e5df1388437",
  "assets/musica/cuarteto_tramo_final_loop.ogg": "359599-6cf5647cc536",
  "assets/musica/derrota.ogg": "29955-4cbc16862b58",
  "assets/musica/folklore_defensa_loop.ogg": "651458-668cfee8170f",
  "assets/musica/folklore_remate.ogg": "130164-6506edfce749",
  "assets/musica/intro_completo.ogg": "713793-19cc200663b0",
  "assets/musica/rap_cierre.ogg": "26779-abc7ebfa779e",
  "assets/musica/rap_defensa_loop.ogg": "380760-405e2391ea81",
  "assets/musica/rap_derrota.ogg": "34256-f27e847c6a21",
  "assets/musica/rap_opening.ogg": "245548-315e97dad8d6",
  "assets/musica/rap_partido_loop.ogg": "610645-cd5244b4e0ee",
  "assets/musica/rap_remate.ogg": "110335-417e08899105",
  "assets/musica/rap_semana_loop.ogg": "588351-f2aabb91e436",
  "assets/musica/rap_tramo_final_loop.ogg": "352204-5b513c2e51e9",
  "assets/musica/rock_cierre.ogg": "26430-6611fa364099",
  "assets/musica/rock_defensa_loop.ogg": "316426-651d98e7bf86",
  "assets/musica/rock_derrota.ogg": "33244-52e142bd7d13",
  "assets/musica/rock_opening.ogg": "237654-1b90ad08fb7b",
  "assets/musica/rock_partido_loop.ogg": "287533-49a429013ba2",
  "assets/musica/rock_remate.ogg": "125912-35438711b138",
  "assets/musica/rock_semana_loop.ogg": "596472-d4dc89c7d1e6",
  "assets/musica/rock_tramo_final_loop.ogg": "210685-e65efbfa322e",
  "assets/poses/arbitro_amarilla.webp": "65142-8ea2d7aae81a",
  "assets/poses/arco.webp": "285944-d707de1709b6",
  "assets/poses/banco.webp": "107012-c57ba1a68bc5",
  "assets/poses/banderin.webp": "63552-f37c1ab07606",
  "assets/poses/calden.webp": "242662-ba82b6271c88",
  "assets/poses/caras/cara_clasico.webp": "50224-5ef1ce1e360a",
  "assets/poses/caras/cara_clasico_jugadora.webp": "54448-2d9f16708559",
  "assets/poses/caras/cara_colorado.webp": "71344-51f597e2f440",
  "assets/poses/caras/cara_colorado_jugadora.webp": "79960-ce6b61d128c8",
  "assets/poses/caras/cara_flequillo.webp": "50734-11db8eb27b6f",
  "assets/poses/caras/cara_flequillo_jugadora.webp": "59544-fb547d874569",
  "assets/poses/caras/cara_melena.webp": "57972-17c4376e22fe",
  "assets/poses/caras/cara_melena_jugadora.webp": "55336-144130b61c99",
  "assets/poses/caras/cara_mohicano.webp": "50810-fa1d1fe24bbe",
  "assets/poses/caras/cara_mohicano_jugadora.webp": "47322-157ea11b0d0a",
  "assets/poses/caras/cara_rapado.webp": "39010-a9c67c1680db",
  "assets/poses/caras/cara_rapado_jugadora.webp": "37304-7a7e748459bd",
  "assets/poses/caras/cara_rulos.webp": "60472-9752cfbefc70",
  "assets/poses/caras/cara_rulos_jugadora.webp": "62842-15f73433ea56",
  "assets/poses/caras/cara_tranqui.png": "280940-02126604f58b",
  "assets/poses/fondo_tribuna.webp": "209714-28efab48dfd2",
  "assets/poses/hincha_bandera.webp": "7818-37abb28816f5",
  "assets/poses/hincha_bebe.webp": "6718-31e759129838",
  "assets/poses/hincha_bombo.webp": "11538-33a49b1b19f4",
  "assets/poses/hincha_mate.webp": "7330-8cc92edfa4ab",
  "assets/poses/hincha_parado.webp": "5388-944ad0cbd854",
  "assets/poses/identidades/jugador_colorado.webp": "62914-2e55837c8a2b",
  "assets/poses/identidades/jugador_colorado_remate.webp": "16260-284fabfddeac",
  "assets/poses/identidades/jugador_largo.webp": "75864-f400785dd596",
  "assets/poses/identidades/jugador_largo_izq.webp": "44666-cb3e16a382a6",
  "assets/poses/identidades/jugador_largo_remate.webp": "17268-fac1c4223c6e",
  "assets/poses/identidades/jugador_rapado.webp": "52552-3454ff94c1c5",
  "assets/poses/identidades/jugador_rapado_izq.webp": "32618-a09d90a08c16",
  "assets/poses/identidades/jugador_rapado_remate.webp": "16832-288846e2cfba",
  "assets/poses/identidades/jugador_rulos.webp": "64880-606949850c4a",
  "assets/poses/identidades/jugador_rulos_izq.webp": "38856-1e56001d327f",
  "assets/poses/identidades/jugador_rulos_remate.webp": "16474-9e565e2a6efa",
  "assets/poses/identidades/rival_flequillo.webp": "57596-1cacbaa605bd",
  "assets/poses/identidades/rival_flequillo_izq.webp": "34122-66726bf02a2d",
  "assets/poses/identidades/rival_flequillo_remate.webp": "13346-8a3e8f29afdf",
  "assets/poses/identidades/rival_mohicano.webp": "56420-5ae18dc405ec",
  "assets/poses/identidades/rival_mohicano_izq.webp": "33574-755a6b9c82eb",
  "assets/poses/identidades/rival_mohicano_remate.webp": "14524-3a0f0183c44a",
  "assets/poses/pelota_vieja.webp": "156944-45bcf2226657",
  "assets/poses/poseR_arquero_caido.webp": "44828-35ab71e9e7fa",
  "assets/poses/poseR_arquero_caido_jugadora.webp": "32322-72376c3f6126",
  "assets/poses/poseR_arquero_estirada.webp": "45442-11f8e710ffed",
  "assets/poses/poseR_arquero_estirada_jugadora.webp": "29738-f1b4d43d07a3",
  "assets/poses/poseR_arquero_vuela.webp": "83774-9c2ee3c4604c",
  "assets/poses/poseR_corriendo.webp": "97094-fee5a3a5a94d",
  "assets/poses/poseR_corriendo_jugadora.webp": "95478-251073c5b4fd",
  "assets/poses/poseR_quite.webp": "94810-ec69fd4f3b00",
  "assets/poses/poseR_quite_sin_pelota.webp": "45524-b00fb927ad53",
  "assets/poses/poseR_quite_sin_pelota_jugadora.webp": "33368-a7aacd6dbae2",
  "assets/poses/poseR_superado.webp": "42088-5f69ada8ac40",
  "assets/poses/poseR_superado_jugadora.webp": "29606-91518e055e92",
  "assets/poses/pose_arquero_ataja_celeste.webp": "124132-439450d1fb3c",
  "assets/poses/pose_arquero_ataja_v2.webp": "65794-fafeac4719e5",
  "assets/poses/pose_arquero_ataja_v2_jugadora.webp": "43716-d851575bebcf",
  "assets/poses/pose_arquero_caido_celeste.webp": "56546-0929b8eca6ac",
  "assets/poses/pose_arquero_caido_celeste_jugadora.webp": "34020-66532e64b1d7",
  "assets/poses/pose_arquero_despeje_celeste.webp": "117042-f54edce24b5f",
  "assets/poses/pose_arquero_despeje_celeste_jugadora.webp": "102262-90b9863bbcfb",
  "assets/poses/pose_arquero_estirada_celeste.webp": "58348-516ac3914711",
  "assets/poses/pose_arquero_estirada_celeste_jugadora.webp": "35146-79648fbaef3d",
  "assets/poses/pose_arquero_guardia.webp": "34108-f9485a7135d2",
  "assets/poses/pose_arquero_guardia_celeste.webp": "35032-d609ef567265",
  "assets/poses/pose_arquero_guardia_celeste_jugadora.webp": "30844-029c3c92be73",
  "assets/poses/pose_arquero_guardia_jugadora.webp": "30318-d18dbb59bb42",
  "assets/poses/pose_arquero_vuela_celeste.webp": "85582-80669dc24acf",
  "assets/poses/pose_arquero_vuela_celeste_jugadora.webp": "65370-90df81aeaf7d",
  "assets/poses/pose_arquero_vuela_v2.webp": "65298-be4bfde78e00",
  "assets/poses/pose_arquero_vuela_v2_jugadora.webp": "38732-aa0107009e8d",
  "assets/poses/pose_barrida.webp": "96218-6c868c830341",
  "assets/poses/pose_barrida_jugadora.webp": "58702-f9860ffd7432",
  "assets/poses/pose_bloqueo.webp": "79596-2bf5e12f021c",
  "assets/poses/pose_bloqueo_espaldas.webp": "18028-67d05b65badf",
  "assets/poses/pose_bloqueo_espaldas_jugadora.webp": "28266-bc395f81bd8b",
  "assets/poses/pose_bloqueo_jugadora.webp": "48470-a84cb77da07c",
  "assets/poses/pose_bloqueo_piso.webp": "58848-7a7ecca80b96",
  "assets/poses/pose_bloqueo_piso_jugadora.webp": "60900-e68d68e6d0a0",
  "assets/poses/pose_bloqueo_salto.webp": "50516-1a09e381bf89",
  "assets/poses/pose_bloqueo_salto_jugadora.webp": "50466-34dcdb390250",
  "assets/poses/pose_cabezazo.webp": "80818-7c560a6cf4c0",
  "assets/poses/pose_cabezazo_jugadora.webp": "99408-6bf6b4c38d5d",
  "assets/poses/pose_cabezazo_v2.webp": "103906-eb9a5a08cd9a",
  "assets/poses/pose_cansado.webp": "90458-87eb97f75c9a",
  "assets/poses/pose_cansado_jugadora.webp": "155306-cda1f038f3bc",
  "assets/poses/pose_celebracion.webp": "102914-48c49c0c7c8d",
  "assets/poses/pose_celebracion_jugadora.webp": "174524-3a54237fd827",
  "assets/poses/pose_chilena.webp": "71118-7a3b1a361ae0",
  "assets/poses/pose_chilena_jugadora.webp": "80920-c5725679eb98",
  "assets/poses/pose_corriendo.webp": "96036-2136e823e660",
  "assets/poses/pose_corriendo_1.webp": "71238-a99fd19ec2e6",
  "assets/poses/pose_corriendo_1_jugadora.webp": "78872-540878aaee55",
  "assets/poses/pose_corriendo_2.webp": "79446-b8df13ea37e1",
  "assets/poses/pose_corriendo_2_jugadora.webp": "88452-d3fa2c565091",
  "assets/poses/pose_corriendo_3.webp": "79838-fe3d0ee21a7d",
  "assets/poses/pose_corriendo_3_jugadora.webp": "84850-4801f000ad0e",
  "assets/poses/pose_corriendo_colorado.webp": "92004-45f1b17f1131",
  "assets/poses/pose_corriendo_colorado_izq.webp": "45152-b6ac1506365e",
  "assets/poses/pose_corriendo_colorado_izq_jugadora.webp": "47508-0c177f34e3bd",
  "assets/poses/pose_corriendo_colorado_jugadora.webp": "99306-c63e156edb80",
  "assets/poses/pose_corriendo_flequillo.webp": "81934-bf2a931aec97",
  "assets/poses/pose_corriendo_flequillo_izq.webp": "39954-ad49176a1f67",
  "assets/poses/pose_corriendo_flequillo_izq_jugadora.webp": "45224-b74ea490f242",
  "assets/poses/pose_corriendo_flequillo_jugadora.webp": "91368-d5709e294940",
  "assets/poses/pose_corriendo_izq.webp": "47878-be25eeef6f65",
  "assets/poses/pose_corriendo_izq_jugadora.webp": "47802-56295af14eb2",
  "assets/poses/pose_corriendo_jugadora.webp": "99242-5c2b31b2ee78",
  "assets/poses/pose_corriendo_melena.webp": "89406-4f63242080d3",
  "assets/poses/pose_corriendo_melena_izq.webp": "43912-6e52a079314a",
  "assets/poses/pose_corriendo_melena_izq_jugadora.webp": "45548-4f0daefeaf27",
  "assets/poses/pose_corriendo_melena_jugadora.webp": "95760-2a1b9da522cc",
  "assets/poses/pose_corriendo_mohicano.webp": "83014-9d8daed21922",
  "assets/poses/pose_corriendo_mohicano_izq.webp": "40368-ae8f5cc1a4fc",
  "assets/poses/pose_corriendo_mohicano_izq_jugadora.webp": "40176-c2e4f378a43c",
  "assets/poses/pose_corriendo_mohicano_jugadora.webp": "81342-58a79f64287b",
  "assets/poses/pose_corriendo_rapado.webp": "73922-88f961e55596",
  "assets/poses/pose_corriendo_rapado_izq.webp": "36998-63d0d8de626e",
  "assets/poses/pose_corriendo_rapado_izq_jugadora.webp": "37320-aed4af74e25c",
  "assets/poses/pose_corriendo_rapado_jugadora.webp": "75040-555928f7bded",
  "assets/poses/pose_corriendo_rulos.webp": "76118-b1fc81e4fa4f",
  "assets/poses/pose_corriendo_rulos_izq.webp": "37812-2c3caa543b55",
  "assets/poses/pose_corriendo_rulos_izq_jugadora.webp": "43742-017e1d7a7e6b",
  "assets/poses/pose_corriendo_rulos_jugadora.webp": "83408-03f073952204",
  "assets/poses/pose_de_espaldas.webp": "81136-4c5e262d5a8c",
  "assets/poses/pose_de_espaldas_jugadora.webp": "142834-abc56b137b46",
  "assets/poses/pose_de_espaldas_sin_pelota.webp": "74400-bbc8728b4baa",
  "assets/poses/pose_de_espaldas_sin_pelota_jugadora.webp": "123626-0d51413c691f",
  "assets/poses/pose_festejo.webp": "90114-f5ea764d04cf",
  "assets/poses/pose_festejo_espalda.webp": "16584-aeb5409d2ac6",
  "assets/poses/pose_festejo_espalda_jugadora.webp": "16154-c5bda53a9e0b",
  "assets/poses/pose_festejo_jugadora.webp": "95052-d2e814a3839a",
  "assets/poses/pose_gambeta_encara.webp": "63346-5cc51f26545d",
  "assets/poses/pose_gambeta_encara_jugadora.webp": "74206-1bfff5968dc7",
  "assets/poses/pose_gambeta_gana.webp": "81338-1ad00d9ca5ad",
  "assets/poses/pose_gambeta_gana_jugadora.webp": "83894-58b7814c8c60",
  "assets/poses/pose_gambeta_pierde.webp": "99352-bba9e43a41b7",
  "assets/poses/pose_gambeta_pierde_jugadora.webp": "98716-4fb538f77060",
  "assets/poses/pose_pared.webp": "87668-da3c378de835",
  "assets/poses/pose_pared_jugadora.webp": "93142-5b57b1a5c6ea",
  "assets/poses/pose_pase.webp": "96084-d0f56f6992f0",
  "assets/poses/pose_pase_jugadora.webp": "173588-e244dd0e1cef",
  "assets/poses/pose_quite.webp": "93386-8307d1d49608",
  "assets/poses/pose_quite_jugadora.webp": "156062-39f64ea32cef",
  "assets/poses/pose_recibiendo.webp": "91518-ef4134aa3929",
  "assets/poses/pose_recibiendo_jugadora.webp": "164496-39f1abcea193",
  "assets/poses/pose_remate.webp": "98626-142b32400795",
  "assets/poses/pose_remate_jugadora.webp": "101160-74d2dab5e02c",
  "assets/poses/pose_tiro.webp": "75880-bd3e2073f1cb",
  "assets/poses/pose_tiro_jugadora.webp": "143794-5438088c05ac",
  "assets/poses/pose_volea.webp": "80534-eeb594deb665",
  "assets/poses/pose_volea_jugadora.webp": "139212-e7ba39b309e7",
  "assets/retratos/retrato_dt.webp": "127342-0589d5dede64",
  "assets/retratos/retrato_juvenil.webp": "9772-6d3b47d04e95",
  "assets/retratos/retrato_nelda.webp": "75032-735a8a91cb88",
  "assets/retratos/retrato_nito.webp": "154644-53dad4376b78",
  "assets/retratos/retrato_pibe_1.webp": "21562-040cdcec0c0f",
  "assets/retratos/retrato_pibe_2.webp": "21602-770679e15fb2",
  "assets/retratos/retrato_pibe_3.webp": "22700-6d96d1379809",
  "assets/retratos/retrato_pibe_4.webp": "20654-31c04dac59eb",
  "assets/retratos/retrato_pibe_5.webp": "20396-8a5998cfeb4e",
  "assets/retratos/retrato_pibe_6.webp": "21100-28dbfa397832",
  "assets/retratos/retrato_profe.webp": "59562-3de053e93c62",
  "assets/retratos/retrato_tuli.webp": "76474-ebedd388e6ad",
  "assets/retratos/retrato_utilero.webp": "99640-78080b413dcd",
  "assets/sonidos/esfuerzo_1.ogg": "8274-e0a8682db9ca",
  "assets/sonidos/esfuerzo_2.ogg": "6334-5fbcc1640057",
  "assets/sonidos/esfuerzo_3.ogg": "7736-3c87f79fbec8",
  "assets/sonidos/esfuerzo_4.ogg": "7781-de7ee5732be3",
  "assets/sonidos/guantes.ogg": "7340-79b815bf44d0",
  "assets/sonidos/hinchada_gol.ogg": "37125-91a89f49e5bf",
  "assets/sonidos/hinchada_loop.ogg": "109094-aefc3d7f0632",
  "assets/sonidos/hinchada_uh.ogg": "28645-777c757d120b",
  "assets/sonidos/palo.ogg": "12295-33a83d9516e6",
  "assets/sonidos/patada.ogg": "5795-849b5fd5362a",
  "assets/sonidos/patada_fuerte.ogg": "8361-af4709185e64",
  "assets/sonidos/red.ogg": "12600-e48e778a6f83",
  "assets/sonidos/respiro.ogg": "29612-ab85463d91ee",
  "assets/sonidos/silbato.ogg": "13165-d30bda76e31d",
  "assets/sonidos/silbato_final.ogg": "36377-8e931da00966",
  "assets/sonidos/ui_confirmar.ogg": "5828-056d280a6780",
  "assets/sonidos/ui_mover.ogg": "5352-dc5131cf397a",
  "assets/sonidos/ui_volver.ogg": "5664-4f805d5d1436",
  "assets/sonidos/viento_remate.ogg": "7601-7d5b3ce3426c",
  "assets/ui/bg-01-cielo-atardecer.webp": "39668-2dc7c109d0ba",
  "assets/ui/bg-02-alambrado-campo.webp": "38074-27462b49a253",
  "assets/ui/bg-03-tribuna-tablones.webp": "54468-201d508f0e98",
  "assets/ui/bg-04-tierra-pasto-seco.webp": "219622-1ad7c648f7af",
  "assets/ui/bg-05-horizonte-molino.webp": "26064-dbdabf7d3270",
  "assets/ui/bg-06-noche-luces.webp": "29686-ad4299b2abd1",
  "assets/ui/cartel-pueblo.webp": "47034-b74ed235a1ff",
  "assets/ui/escudo-club.webp": "44754-1ad5080172b0",
  "assets/ui/fondo_menu.webp": "43694-b0a8ae48c949",
  "assets/ui/fondo_pueblo.webp": "64366-6ca0b199d95d",
  "assets/ui/heroe.webp": "85138-5a25598f6d61",
  "assets/ui/logo.webp": "39304-840372f8c6e7",
  "assets/ui/pampa-star-logo-horizontal.webp": "63116-8cc0ef1ded46",
  "assets/ui/pampa-star-logo.webp": "93612-0b26a465433e",
  "assets/ui/portada.webp": "55732-cbb1e9a4ea31",
  "assets/ui/relatores.webp": "64798-7365607f1d93",
  "assets/vinetas/arquero.webp": "22292-de341d2f98bf",
  "assets/vinetas/arquero__jugadora.webp": "28920-15bd753272df",
  "assets/vinetas/asado.webp": "55504-0427f4d3dc31",
  "assets/vinetas/asado__jugadora.webp": "59162-b825cfdb42af",
  "assets/vinetas/barro.webp": "42670-b2e2c968555b",
  "assets/vinetas/barro__jugadora.webp": "55314-0e3f93f7bd5c",
  "assets/vinetas/botines.webp": "43438-560cd4eb59b2",
  "assets/vinetas/botines__jugadora.webp": "62374-e5a0f8394393",
  "assets/vinetas/calor.webp": "44294-3c2323eb2b6a",
  "assets/vinetas/calor__jugadora.webp": "52722-76a99ffc11c5",
  "assets/vinetas/cancha_rival.webp": "55254-a4af8172228b",
  "assets/vinetas/capitan.webp": "39194-4af68ea3f194",
  "assets/vinetas/capitan__jugadora.webp": "61298-c76ed83c906a",
  "assets/vinetas/chicos.webp": "51988-4701df362597",
  "assets/vinetas/clasico.webp": "67602-2a9113022d5d",
  "assets/vinetas/colectivo.webp": "43762-a006f08e0736",
  "assets/vinetas/colectivo__jugadora.webp": "56428-afaef8c5ee6b",
  "assets/vinetas/cosecha.webp": "34994-3015b5676d99",
  "assets/vinetas/descendido.webp": "33266-880076d29ea5",
  "assets/vinetas/descendido__jugadora.webp": "45870-56ba70f93d31",
  "assets/vinetas/diario.webp": "48556-5f4eec17c323",
  "assets/vinetas/diario__jugadora.webp": "65142-7e423a329f9e",
  "assets/vinetas/encomienda.webp": "35122-6e14604de3be",
  "assets/vinetas/estadio_lleno.webp": "51174-a367b9a8dfb0",
  "assets/vinetas/examen.webp": "22170-f44cca02d2a4",
  "assets/vinetas/examen__jugadora.webp": "34872-ab1a828d63fe",
  "assets/vinetas/fiesta.webp": "44128-fca4e14032f0",
  "assets/vinetas/fiesta__jugadora.webp": "56666-e665b1693f7b",
  "assets/vinetas/helada.webp": "34334-d3c8e935f45e",
  "assets/vinetas/helada__jugadora.webp": "48158-1e0eb2511995",
  "assets/vinetas/hermanito.webp": "41876-9b9f0adacdfb",
  "assets/vinetas/himno.webp": "47596-a2c2a2a53631",
  "assets/vinetas/mala_racha.webp": "28610-6da880674522",
  "assets/vinetas/mala_racha__jugadora.webp": "39076-b4af5632f6cc",
  "assets/vinetas/mate_terraza.webp": "30384-0e781cae1871",
  "assets/vinetas/mate_terraza__jugadora.webp": "39176-b36956ee35bb",
  "assets/vinetas/micro.webp": "40470-3b2a17cc2ea7",
  "assets/vinetas/milanesas.webp": "37970-80b75a93bda8",
  "assets/vinetas/nueve.webp": "40332-7c5ef1340cf3",
  "assets/vinetas/nueve__jugadora.webp": "51718-745630a863b7",
  "assets/vinetas/pampero.webp": "47708-28adf51506bb",
  "assets/vinetas/pampero__jugadora.webp": "56586-3b9eeee7527c",
  "assets/vinetas/pelea.webp": "47066-0c7cde47bf9c",
  "assets/vinetas/pelea__jugadora.webp": "55678-804005dd0fe6",
  "assets/vinetas/pension_fria.webp": "25408-c6fdbd0f8238",
  "assets/vinetas/primera_fecha.webp": "26030-de8114905a5b",
  "assets/vinetas/puntero.webp": "34040-01fe5d2127e0",
  "assets/vinetas/puntero__jugadora.webp": "48734-50fe0eac15fc",
  "assets/vinetas/racha.webp": "57356-8087dd89750f",
  "assets/vinetas/radio.webp": "39996-af55e5857424",
  "assets/vinetas/subte.webp": "45784-6fe3f98da095",
  "assets/vinetas/tecnico.webp": "38274-866c850ee7ab",
  "assets/vinetas/tecnico__jugadora.webp": "49690-acfcceea3a6a",
  "assets/vinetas/veedor.webp": "48442-649c93811aae",
  "assets/vinetas/viaje_largo.webp": "23878-53b3a6c0eb9e",
  "phaser/icon-192.png": "5547-3f00ab2c0d5c",
  "phaser/icon-512-maskable.png": "19167-ebe6694fca13",
  "phaser/icon-512.png": "18225-880063768ecc",
  "phaser/vendor/GLTFLoader.js": "112673-dd7b0393ada5",
  "phaser/vendor/phaser.min.js": "1181917-62081f6a1b51",
  "phaser/vendor/three.min.js": "690487-e1c3a61e527e"
};

/* ═══ RUTAS Y CLAVES ════════════════════════════════════════════════════ */

/* la raíz del sitio, donde viven assets/ y data/ (sw.js está en phaser/) */
const RAIZ = new URL("../", self.location.href).href;
const RAIZ_RUTA = new URL(RAIZ).pathname;
const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/* "assets/poses/x.webp", "phaser/logic/x.js"… o null si es de otro origen o
   de afuera de la raíz: en el hosting del sitio todos los repos de una cuenta
   comparten el origen, y lo de otro sitio no es asunto de este worker */
function rutaDe(url) {
  let u;
  try { u = new URL(url, self.location.href); } catch (err) { return null; }
  if (u.origin !== self.location.origin || u.pathname.indexOf(RAIZ_RUTA) !== 0) return null;
  const r = u.pathname.slice(RAIZ_RUTA.length);
  try { return decodeURIComponent(r); } catch (err) { return r; }
}
/* asset = lo que tiene huella, más cualquier cosa nueva debajo de assets/
   que todavía no la tenga (sale con la clave "?h=sin" y se barre en cada
   activación; sw_precache.test.js no deja que eso llegue a publicarse) */
function esAsset(ruta) { return !!ruta && (tiene(ASSETS_HUELLA, ruta) || ruta.indexOf("assets/") === 0); }
function claveAsset(ruta) { return RAIZ + ruta + "?h=" + (tiene(ASSETS_HUELLA, ruta) ? ASSETS_HUELLA[ruta] : "sin"); }
/* el código se guarda sin la parte de "?": un ?v= o un ?ref= no apila
   copias del mismo archivo */
function claveCodigo(url) { const u = new URL(url, self.location.href); return u.origin + u.pathname; }
/* ¿esta entrada de "pampa-assets" sigue valiendo? Solo si su huella es la
   de ahora */
function vigente(clave) {
  let u;
  try { u = new URL(clave); } catch (err) { return false; }
  const ruta = rutaDe(u.origin + u.pathname);
  return !!ruta && tiene(ASSETS_HUELLA, ruta) && ASSETS_HUELLA[ruta] === u.searchParams.get("h");
}
/* las cachés que son NUESTRAS y viejas: las de código de otra versión y
   las del esquema de antes ("pampa-star-v7-1" … "v16-toma", sacados de git
   log de este archivo). Antes activate borraba TODA caché con otro nombre, y
   en el mismo origen puede haber otros juegos de la cuenta con las suyas. */
function esNuestraVieja(nombre) {
  if (nombre === CODIGO || nombre === ASSETS) return false;
  return nombre.indexOf("pampa-codigo-") === 0 || /^pampa-star-v\d/.test(nombre) || /^v1\d-/.test(nombre);
}

/* la misma huella que genera phaser/test/_huella.js: tamaño-12 hex del
   SHA-256. Se usa para no guardar con la huella nueva un archivo viejo */
async function huellaDe(res) {
  const buf = await res.clone().arrayBuffer();
  const dig = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  let hex = "";
  for (let i = 0; i < 6; i++) hex += (dig[i] < 16 ? "0" : "") + dig[i].toString(16);
  return buf.byteLength + "-" + hex;
}

/* ═══ CUÁNTO VINO DE LA RED (window.__PAMPA_RED, se ve con ?perf=1) ═════
   Es un diagnóstico: no se manda a ningún lado, vive en la memoria de la
   página. Dos avisos:
     · lo que este worker bajó DE VERDAD: el transferSize de sus propios
       tiempos de recurso. Se probó primero con el Content-Length de cada
       respuesta y en el navegador daba 2,5 MB para una instalación que
       casi no tocó la red: un pedido "no-cache" que el server contesta 304
       le llega al worker como el 200 entero de la caché HTTP. transferSize
       cuenta los pocos bytes del 304, y 0 para lo que no salió a la red.
       Va a todas las ventanas (una entrada de tiempos no dice de qué
       página vino el pedido);
     · cada respuesta que sale de las cachés de acá, a la página que la
       pidió. */
if (typeof PerformanceObserver !== "undefined") {
  try {
    new PerformanceObserver((lista) => {
      let bytes = 0, pedidos = 0;
      const detalle = [];
      lista.getEntries().forEach((en) => {
        if (!(en.transferSize > 0)) return;
        bytes += en.transferSize; pedidos++;
        if (detalle.length < 20) detalle.push([rutaDe(en.name) || en.name, en.transferSize]);
      });
      if (pedidos) avisarATodos({ tipo: "pampa-red", origen: "red", bytes: bytes, pedidos: pedidos, detalle: detalle });
      try { performance.clearResourceTimings(); } catch (err) { }
    }).observe({ type: "resource" });
  } catch (err) { }
}
function avisar(clientId, datos) {
  if (!clientId || !self.clients || !self.clients.get) return Promise.resolve();
  return self.clients.get(clientId)
    .then((c) => { if (c) c.postMessage(Object.assign({ tipo: "pampa-red" }, datos)); })
    .catch(() => { });
}
function avisarATodos(datos) {
  if (!self.clients || !self.clients.matchAll) return Promise.resolve();
  return self.clients.matchAll({ type: "window", includeUncontrolled: true })
    .then((cs) => cs.forEach((c) => c.postMessage(datos)))
    .catch(() => { });
}

/* ═══ LOS ASSETS ═══════════════════════════════════════════════════════ */

/* un asset de la red: SIN Range (el archivo entero, para poder guardarlo:
   Cache.put rechaza los 206) y revalidando contra el server ("no-cache"),
   para que una copia de antes del deploy que quedó en la caché HTTP del
   navegador no se guarde con la huella nueva */
function pedirAsset(ruta, modo) {
  return fetch(new Request(RAIZ + ruta, { cache: modo || "no-cache" }));
}
/* ¿lo que devolvió la red ES el archivo de la huella de ahora? (revisión
   L05) El "no-cache" de pedirAsset esquiva la caché HTTP del navegador,
   pero no la copia vieja que puede tener la CDN del hosting mientras se
   propaga un deploy. responderAsset e instalar guardaban sin mirar (calentar
   y la mudanza sí miraban), y esa copia quedaba con la clave de la huella
   NUEVA hasta el próximo cambio de ese asset. Un asset sin huella todavía
   ("?h=sin") no tiene contra qué comparar: se guarda y se barre solo. */
async function esLaDeAhora(ruta, res) {
  return !tiene(ASSETS_HUELLA, ruta) || (await huellaDe(res)) === ASSETS_HUELLA[ruta];
}
/* al instalar, una copia con otra huella cuenta como NO bajada: con el
   reintento de conReintento, si sigue vieja la instalación atómica no
   termina y el worker anterior sigue con su caché (el navegador vuelve a
   probar en la próxima visita) */
async function bajarAsset(ruta) {
  const res = await pedirAsset(ruta);
  if (!res.ok || res.status !== 200) throw new Error("asset " + res.status + " " + ruta);
  if (!(await esLaDeAhora(ruta, res))) throw new Error("asset con otra huella (¿una copia vieja de la CDN?) " + ruta);
  return res;
}

/* el pedazo que pidió el <audio> (Range: bytes=a-b), sacado del 200 entero */
async function recortar(res, rango) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(rango).trim());
  if (!m || (m[1] === "" && m[2] === "")) return res;      // un formato que no sé cortar: el archivo entero
  const blob = await res.blob();
  const total = blob.size;
  let ini, fin;
  if (m[1] === "") { ini = Math.max(0, total - Number(m[2])); fin = total - 1; }
  else { ini = Number(m[1]); fin = m[2] === "" ? total - 1 : Math.min(Number(m[2]), total - 1); }
  if (ini >= total || ini > fin) {
    return new Response(null, { status: 416, statusText: "Range Not Satisfiable", headers: { "Content-Range": "bytes */" + total } });
  }
  return new Response(blob.slice(ini, fin + 1), {
    status: 206, statusText: "Partial Content",
    headers: {
      "Content-Type": res.headers.get("content-type") || "application/octet-stream",
      "Content-Range": "bytes " + ini + "-" + fin + "/" + total,
      "Content-Length": String(fin - ini + 1),
      "Accept-Ranges": "bytes"
    }
  });
}

/* LAS DESCARGAS EN VUELO (revisión L05). Con señal floja el loader de
   Phaser da por vencido un archivo (balance.red_floja.loader_timeout_ms) y
   lo vuelve a pedir una vez. El pedido que venció NO corta la descarga de
   acá (pedirAsset arma un Request nuevo, sin la señal del de la página), y
   el reintento arrancaba OTRA: medido en node con cara_colorado colgada,
   el pedido, 15 s y el reintento: dos pedidos a la red por la misma cara,
   hasta el doble de datos prepagos. Ahora un asset que ya se está bajando
   no se vuelve a pedir: el pedido nuevo espera a que termine esa descarga y
   lo saca de la caché. Si esa descarga falló (no quedó en la caché), lo
   pide él. clave → promesa que se cumple cuando la descarga terminó. */
const enVuelo = new Map();

/* primero la caché (con la huella de ahora), después la red */
async function responderAsset(e, ruta) {
  const cache = await caches.open(ASSETS);
  const clave = claveAsset(ruta);
  let res;
  for (;;) {
    res = await cache.match(clave, { ignoreVary: true });
    const vuelo = res ? null : enVuelo.get(clave);
    if (!vuelo) break;
    await vuelo;
  }
  if (res) {
    avisar(e.clientId, { origen: "cache", ruta: ruta });
  } else {
    /* se anota ANTES de esperar a la red (sin un await entre la mirada de
       arriba y esto): una descarga colgada antes de los encabezados también
       cuenta como "en vuelo" */
    let terminar;
    const vuelo = new Promise((r) => { terminar = r; });
    enVuelo.set(clave, vuelo);
    const soltar = () => { if (enVuelo.get(clave) === vuelo) enVuelo.delete(clave); terminar(); };
    try { res = await pedirAsset(ruta); } catch (err) { soltar(); throw err; }
    if (res.ok && res.status === 200) {
      /* se sirve igual (es lo que hay), pero con otra huella no se guarda:
         el pedido siguiente vuelve a la red */
      const copia = res.clone();
      e.waitUntil(esLaDeAhora(ruta, copia)
        .then((si) => (si ? cache.put(clave, copia) : null))
        .catch(() => { }).then(soltar));
    } else soltar();
  }
  const rango = e.request.headers.get("range");
  if (rango && res.status === 200) return recortar(res, rango);
  return res;
}

/* LA MUDANZA. Quien ya jugó tiene sus poses en una caché del esquema viejo
   ("v16-toma"). Antes de bajar nada, lo que está ahí y coincide con la
   huella (tamaño y SHA-256 recalculados acá) pasa a "pampa-assets". Sin
   esto, el deploy que trae las dos cachés le hacía bajar todo una vez más
   a cada persona que ya había jugado. */
async function rescatar(assets) {
  let n = 0;
  const nombres = (await caches.keys()).filter(esNuestraVieja);
  for (const nombre of nombres) {
    const vieja = await caches.open(nombre);
    for (const req of await vieja.keys()) {
      const ruta = rutaDe(req.url);
      if (!ruta || !tiene(ASSETS_HUELLA, ruta)) continue;
      const clave = claveAsset(ruta);
      if (await assets.match(clave, { ignoreVary: true })) continue;
      const res = await vieja.match(req);
      if (!res || res.status !== 200) continue;
      if ((await huellaDe(res)) !== ASSETS_HUELLA[ruta]) continue;
      await assets.put(clave, res);
      n++;
    }
  }
  return n;
}

/* los temas de TEMAS_PRECACHE, a lo que dé: si no bajan, la instalación
   sigue (sin música el juego igual se juega). La carpeta es la misma que usa
   logic/musica.js (base "../assets/musica/"). */
async function precachearMusica(assets, codigo) {
  try {
    const r = await codigo.match(claveCodigo(new URL("../data/audio.json", self.location.href).href), { ignoreVary: true });
    const temas = ((r && await r.json()) || {}).temas || {};
    for (const id of TEMAS_PRECACHE) {
      const t = temas[id];
      if (!t || !t.archivo) continue;
      const ruta = "assets/musica/" + t.archivo;
      const clave = claveAsset(ruta);
      if (await assets.match(clave, { ignoreVary: true })) continue;
      try { await assets.put(clave, await bajarAsset(ruta)); } catch (err) { }
    }
  } catch (err) { }
}

/* EL CALENTAMIENTO. En la primera visita el worker se registra cuando
   termina la intro (index.html, LA RED: desde la revisión de L06; antes, en
   "load" y después al abrir la intro), así que la página ya bajó sola el
   logo, lo del opening y quizás las caras del editor ANTES de que él la
   controlara: eso no pasó por acá y sin red, en la segunda visita, faltaba. Cuando la
   página queda controlada manda la lista de lo que bajó por su cuenta, y
   acá se guarda sacándolo de la caché HTTP del navegador ("force-cache": ya
   está bajado, no cuesta red). Como esa copia puede ser de antes de un
   deploy, se guarda solo si su huella es la de ahora. La música no: el
   <audio> la pidió en pedazos y traerla entera sería bajarla otra vez. */
async function calentar(urls) {
  const assets = await caches.open(ASSETS);
  const vistas = {};
  let n = 0;
  for (const u of urls.slice(0, 400)) {
    const ruta = rutaDe(u);
    if (!ruta || vistas[ruta] || !tiene(ASSETS_HUELLA, ruta) || ruta.indexOf("assets/musica/") === 0) continue;
    vistas[ruta] = true;
    const clave = claveAsset(ruta);
    if (await assets.match(clave, { ignoreVary: true })) continue;
    try {
      const res = await pedirAsset(ruta, "force-cache");
      if (!res.ok || res.status !== 200) continue;
      if ((await huellaDe(res)) !== ASSETS_HUELLA[ruta]) continue;
      await assets.put(clave, res);
      n++;
    } catch (err) { }
  }
  return n;
}

/* ═══ EL CÓDIGO: LA RED PRIMERO, PERO CON TOPE ══════════════════════════
   (L05, arranque-con-senal-floja) La meta es la localidad con mala señal,
   donde la red casi nunca FALTA: se CUELGA. Antes era
   fetch(e.request).then(guardar).catch(() => caches.match(...)): la caché
   contestaba solo si la red FALLABA, no si tardaba, y una raya de señal
   dejaba esperando cada uno de los 50 scripts y 14 JSON del arranque.
   Ahora:
     · la red tiene TOPE_RED_MS (3 s). Si no contestó y hay copia, contesta
       la copia; la red sigue de fondo y, cuando llega, actualiza la caché;
     · pasado un tope, la señal queda "floja" FLOJA_MS (30 s): mientras,
       todo lo que tenga copia sale de la caché al toque, sin esperar otros
       3 s por archivo (si no, el arranque serían 3 s de la página + 3 de los
       scripts + 3 de los JSON). Una respuesta de la red a tiempo la apaga;
     · sin copia, se espera a la red lo que haga falta (la página pone sus
       propios topes: index.html a los JSON, el loader de Phaser a cada
       archivo);
     · una NAVEGACIÓN (abrir el juego) cae a index.html sin mirar lo que va
       después del "?": un link con ?ref= o ?embed= abre igual sin red.

   ═══ CADA PÁGINA, ATADA A LA VERSIÓN DE SU index.html (revisión L05) ═══
   Lo que estaba mal, medido en node (red_lenta.test.js [f]): recién hecho
   un deploy y con la señal floja, la página traía index.html y duel.js
   nuevos de la red y match.js VIEJO de la caché a los 3,1 s: código de dos
   versiones en la misma carga. Y al revés: con index.html de la caché, una
   respuesta rápida de la red apagaba lo "flojo" y lo que seguía venía del
   deploy nuevo. Además cada respuesta de la red se guardaba en
   pampa-codigo-<VERSION> aunque fuera de otro deploy: la caché de esta
   versión terminaba con duel.js de la siguiente. Ahora la navegación decide
   de qué versión es la página (atar) y su código sale de un solo lado:
     · index.html de la CACHÉ → la página es VERSION (esta caché solo
       guarda VERSION): su código sale de la caché, y de la red solo lo que
       no tenga copia (sin guardarlo: no se sabe de qué versión es);
     · index.html de la RED → se lee window.PAMPA_VERSION en sus primeros
       bytes (a 14,7 KB del principio; el primer <script src>, a 49 KB):
         - igual a VERSION: la red y la caché son la misma versión. La red
           primero con tope, la copia de respaldo, y lo que baja se guarda;
         - otra (o no se encuentra): hay un deploy que este worker todavía
           no tiene. Su código va SOLO a la red, sin tope y sin respaldo (la
           copia es de otra versión), y no se guarda. Mientras, el navegador
           instala el worker nuevo;
     · una página que el worker no ató (la primera visita, que se registró
       con la página ya abierta) sigue como antes, pero lo que baja no se
       guarda.
   Lo atado vive en memoria y en la caché "pampa-paginas": el navegador mata
   al worker a los 30 s sin eventos, y el partido pide su manifest de
   identidades mucho después del arranque. */
const TOPE_RED_MS = 3000;
const FLOJA_MS = 30000;
let flojaHasta = 0;

const PAGINAS = "pampa-paginas";
const PAGINAS_MAX = 20;            // las últimas páginas abiertas; más viejas no piden nada
const MARCA_MAX = 65536;           // hasta dónde se busca la marca de versión en index.html
const paginas = new Map();         // clientId → promesa de { v: versión de su index.html, deCache }
function clavePagina(id) { return RAIZ + "__pagina/" + encodeURIComponent(id); }

/* la página (resultingClientId de la navegación) queda atada a lo que
   resuelva vinculo; se anota también en pampa-paginas */
function atar(id, vinculo, e) {
  if (!id) return;
  paginas.set(id, vinculo);
  if (paginas.size > PAGINAS_MAX) paginas.delete(paginas.keys().next().value);
  e.waitUntil(vinculo.then(async (v) => {
    if (!v) return;
    const c = await caches.open(PAGINAS);
    await c.put(clavePagina(id), new Response(JSON.stringify(v), { headers: { "Content-Type": "application/json" } }));
    const ks = await c.keys();
    await Promise.all(ks.slice(0, Math.max(0, ks.length - PAGINAS_MAX)).map((k) => c.delete(k)));
  }).catch(() => { }));
}
async function vinculoDe(id) {
  if (!id) return null;
  if (paginas.has(id)) return paginas.get(id);
  try {
    const r = await (await caches.open(PAGINAS)).match(clavePagina(id));
    const v = r ? await r.json() : null;
    if (v) paginas.set(id, Promise.resolve(v));
    return v;
  } catch (err) { return null; }
}

/* window.PAMPA_VERSION de un index.html que vino de la red, leído de a
   pedazos sin esperar el archivo entero. El clon se hace YA (antes de que
   la página empiece a leer la respuesta); devuelve la versión o null */
function leerVersion(res) {
  let lector;
  try { lector = res.clone().body.getReader(); } catch (err) { return Promise.resolve(null); }
  return (async () => {
    const dec = new TextDecoder();
    let txt = "";
    try {
      while (txt.length < MARCA_MAX) {
        const { done, value } = await lector.read();
        if (done) break;
        txt += dec.decode(value, { stream: true });
        const m = /window\.PAMPA_VERSION\s*=\s*"([^"]+)"/.exec(txt);
        if (m) return m[1];
      }
      return null;
    } catch (err) { return null; }
    finally { lector.cancel().catch(() => { }); }
  })();
}

async function buscarCodigo(clave, navega) {
  try {
    const c = await caches.open(CODIGO);
    let hit = await c.match(clave, { ignoreVary: true });
    if (!hit && navega) hit = await c.match(new URL("./index.html", self.location.href).href, { ignoreSearch: true, ignoreVary: true });
    /* a una navegación no se le puede contestar con una respuesta que vino
       de una redirección: se rearma limpia */
    if (hit && navega && hit.redirected) hit = new Response(await hit.blob(), { status: hit.status, statusText: hit.statusText, headers: hit.headers });
    return hit;
  } catch (err) { return undefined; }
}

/* la red primero. op (revisión L05: quién puede contestar depende de la
   versión de la página, ver arriba):
     respaldo   si la copia de la caché puede contestar;
     conTope    si se le da TOPE_RED_MS a la red (y cuenta lo "flojo"); sin
                tope se espera a la red, y la copia solo si la red FALLA;
     guardar()  → promesa de sí/no: si lo que bajó se guarda en CODIGO;
     alLlegar(res)            la respuesta de la red, antes que nadie la lea;
     alContestar(res, deCache) quién contestó. */
function redPrimero(e, op) {
  const req = e.request;
  const navega = req.mode === "navigate";
  const clave = claveCodigo(req.url);
  const ruta = rutaDe(req.url);
  const t0 = Date.now();
  /* "no-cache": que la caché HTTP del navegador no conteste con un archivo
     de antes del deploy (el hosting lo deja fresco 10 minutos) y se
     mezclen versiones. Pasó en el navegador de prueba: después de un deploy
     la página trajo index.html nuevo y logic/carga.js viejo. Si el archivo
     no cambió, el server contesta 304: unos 300 bytes. */
  let guardar = Promise.resolve();
  const red = fetch(req, { cache: "no-cache" }).then((res) => {
    if (Date.now() - t0 < TOPE_RED_MS) flojaHasta = 0;
    if (op.alLlegar) op.alLlegar(res);
    if (op.guardar && res.ok && res.status === 200 && !res.redirected) {
      const copia = res.clone();
      guardar = Promise.resolve(op.guardar())
        .then((si) => (si ? caches.open(CODIGO).then((c) => c.put(clave, copia)) : null))
        .catch(() => { });
    }
    return res;
  });
  /* la red sigue viva aunque conteste la caché: cuando llega, actualiza
     (si op.guardar dice que es de esta versión) */
  e.waitUntil(red.then(() => guardar, () => { }));
  const enCache = op.respaldo ? buscarCodigo(clave, navega) : Promise.resolve(undefined);
  return new Promise((resolve) => {
    let listo = false;
    const dar = (r, deCache) => {
      if (listo || !r) return;
      listo = true;
      if (deCache) avisar(e.clientId, { origen: "cache", ruta: ruta });
      if (op.alContestar) op.alContestar(r, deCache);
      resolve(r);
    };
    let reloj = null;
    if (op.conTope) {
      if (Date.now() < flojaHasta) enCache.then((hit) => dar(hit, true));
      reloj = setTimeout(() => {
        flojaHasta = Date.now() + FLOJA_MS;
        enCache.then((hit) => dar(hit, true));
      }, TOPE_RED_MS);
    }
    red.then((res) => {
      clearTimeout(reloj);
      if (res.ok || res.type === "opaqueredirect") dar(res, false);
      else enCache.then((hit) => (hit ? dar(hit, true) : dar(res, false)));
    }, () => {
      clearTimeout(reloj);
      enCache.then((hit) => (hit ? dar(hit, true) : dar(Response.error(), false)));
    });
  });
}

/* abrir el juego: la red con tope y la copia de respaldo, como siempre; lo
   nuevo es que la página queda atada a la versión de lo que contestó, y que
   un index.html de la red se guarda solo si es de VERSION */
function navegar(e) {
  let resolverVinculo;
  const vinculo = new Promise((r) => { resolverVinculo = r; });
  atar(e.resultingClientId, vinculo, e);
  let versionRed = Promise.resolve(null);
  return redPrimero(e, {
    respaldo: true, conTope: true,
    alLlegar: (res) => { if (res.ok && res.body) versionRed = leerVersion(res); },
    guardar: () => versionRed.then((v) => v === VERSION),
    alContestar: (res, deCache) => {
      if (deCache) resolverVinculo({ v: VERSION, deCache: true });
      else versionRed.then((v) => resolverVinculo({ v: v || "?", deCache: false }));
    }
  });
}

/* el código que pide una página, según a qué versión quedó atada */
async function responderCodigo(e) {
  const vin = await vinculoDe(e.clientId);
  if (vin && vin.v !== VERSION) return redPrimero(e, { respaldo: false, conTope: false });
  if (vin && vin.deCache) {
    const hit = await buscarCodigo(claveCodigo(e.request.url), false);
    if (hit) { avisar(e.clientId, { origen: "cache", ruta: rutaDe(e.request.url) }); return hit; }
    return redPrimero(e, { respaldo: false, conTope: false });
  }
  return redPrimero(e, { respaldo: true, conTope: true, guardar: vin ? () => true : null });
}

/* ═══ INSTALAR Y ACTIVAR ═══════════════════════════════════════════════ */

/* LA INSTALACIÓN ATÓMICA (L05). Antes era Promise.allSettled y después
   skipWaiting: si la señal cortaba a mitad, el worker nuevo se activaba
   igual, activate borraba la caché anterior, y lo que no había bajado se
   perdía con ella (sin red, el juego abría a medias). Ahora todo lo crítico
   (el PRECACHE) se baja PRIMERO a memoria, con un reintento por archivo; si
   algo no baja, la instalación falla entera: no hay skipWaiting, este
   worker no se activa y el anterior sigue con su caché intacta (el
   navegador vuelve a intentar en la próxima visita). Recién con todo en la
   mano se escribe. La música va aparte y a lo que dé. */
async function bajarCodigo(url) {
  const res = await fetch(new Request(url, { cache: "no-cache" }));
  if (!res.ok || res.status !== 200) throw new Error("código " + res.status + " " + url);
  return res;
}
async function conReintento(f) {
  try { return await f(); } catch (err) { return f(); }
}
async function instalar() {
  const assets = await caches.open(ASSETS);
  try { await rescatar(assets); } catch (err) { }
  const bajados = await Promise.all(PRECACHE.map(async (u) => {
    const url = new URL(u, self.location.href).href;
    const ruta = rutaDe(url);
    if (esAsset(ruta)) {
      const clave = claveAsset(ruta);
      if (await assets.match(clave, { ignoreVary: true })) return null;   // ya está con esta huella: ni se pide
      return { aAssets: true, clave: clave, res: await conReintento(() => bajarAsset(ruta)) };
    }
    return { aAssets: false, clave: claveCodigo(url), res: await conReintento(() => bajarCodigo(url)) };
  }));
  /* (revisión L05) el index.html que bajó tiene que ser de ESTA versión.
     Mientras la CDN del hosting propaga un deploy puede servir sw.js nuevo
     con index.html viejo: se guardaba en pampa-codigo-<VERSION> la página
     de otra versión, y las páginas que abrieran desde la caché quedaban
     atadas a VERSION con el index.html equivocado. Si no coincide, la
     instalación no termina (atómica) y el navegador vuelve a probar */
  const claveIndex = claveCodigo(new URL("./index.html", self.location.href).href);
  const idx = bajados.find((b) => b && !b.aAssets && b.clave === claveIndex);
  if (idx && (await leerVersion(idx.res)) !== VERSION) throw new Error("index.html de otra versión (¿la CDN propagando un deploy?)");
  /* si la caché de código ya existía (sw.js cambió sin subir VERSION) es la
     que está usando el worker activo: si la escritura falla, no se borra */
  const yaEstaba = await caches.has(CODIGO);
  const codigo = await caches.open(CODIGO);
  try {
    await Promise.all(bajados.filter(Boolean).map((b) => (b.aAssets ? assets : codigo).put(b.clave, b.res)));
  } catch (err) {
    if (!yaEstaba) await caches.delete(CODIGO);
    throw err;
  }
  await precachearMusica(assets, codigo);
}

async function activar() {
  const nombres = await caches.keys();
  await Promise.all(nombres.filter(esNuestraVieja).map((k) => caches.delete(k)));
  /* de los assets, solo lo que cambió de huella (o ya no existe) */
  const assets = await caches.open(ASSETS);
  const claves = await assets.keys();
  await Promise.all(claves.filter((r) => !vigente(r.url)).map((r) => assets.delete(r)));
  await self.clients.claim();
  /* L05 (sw-robusto): a las páginas abiertas, qué versión entró. index.html
     compara con la suya y, si es otra, ofrece "Hay una versión nueva · TOCÁ
     PARA ACTUALIZAR" fuera del partido */
  await avisarATodos({ tipo: "pampa-version", version: VERSION });
}

self.addEventListener("install", (e) => {
  e.waitUntil(instalar().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(activar());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const ruta = rutaDe(req.url);
  if (ruta === null) return;                 // otro origen u otro sitio de la cuenta
  if (esAsset(ruta)) e.respondWith(responderAsset(e, ruta));
  else if (req.mode === "navigate") e.respondWith(navegar(e));
  else e.respondWith(responderCodigo(e));
});

self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.tipo === "calentar" && Array.isArray(d.urls)) e.waitUntil(calentar(d.urls));
  /* la página pregunta qué versión es este worker (al cambiar de worker) */
  else if (d.tipo === "version?" && e.source && e.source.postMessage) e.source.postMessage({ tipo: "pampa-version", version: VERSION });
});
