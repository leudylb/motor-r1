/* Corte 3D 20: el escape en acción. Usa js/core/flowkit.js.
   Reales: piezas (catálogo figs. 14 y 15); escape de titanio 4-2-1 con silenciador bajo el motor (fichas Yamaha); válvula
   EXUP movida por un servomotor con poleas y cables (catálogo); 2 sensores de oxígeno (catálogo); válvulas de escape de acero
   de Ø 26,5 mm, 2 por cilindro (prensa), holgura en frío 0,18-0,23 mm (manual de servicio); orden de encendido 1-3-2-4 con
   intervalos 270-180-90-180 (manual de servicio y fichas Yamaha): los pulsos de gas salen en ese orden.
   ILUSTRATIVO: posiciones, cómo se emparejan los colectores, forma de la cámara, velocidad y color del gas, momento exacto de
   las válvulas, y cuándo abre la EXUP (no publicado: aquí se elige con un botón). Cilindros dibujados verticales. */
(function () {
  'use strict';
  var R1 = window.R1, K = R1.K;
  var PX = [-112, -37, 37, 112], ZE = 52;   // eje de escape (delante de la culata)

  window.R1_VIEWS.escape3d = R1.flowView({
    titulo: '20 · El escape en acción (3D)',
    fase: 4,
    aria: 'Escape en 3D: válvulas de escape, colectores 4-2-1, sensores de oxígeno, cámara bajo el motor con la válvula EXUP, servomotor, silenciador y sistema de inducción de aire',
    nota: 'Esquema 3D del escape: los gases salen calientes (naranja) por las válvulas de escape, en pulsos que siguen el orden de encendido 1-3-2-4, y se enfrían (gris) por los colectores, la cámara bajo el motor y el silenciador. Reales: las piezas (catálogo), el escape de titanio 4-2-1 con silenciador bajo el motor, la válvula EXUP con su servomotor, poleas y cables, los 2 sensores de oxígeno, las válvulas de escape de acero de Ø 26,5 mm y el orden de encendido. Ilustrativos: posiciones, cómo se emparejan los colectores, la forma de la cámara, la velocidad y el color del gas y el momento de las válvulas. Yamaha no publica a qué régimen abre la EXUP: aquí se elige con el botón.',
    partes: ['f04-02', 'f15-01', 'f15-12', 'f15-13', 'f15-02', 'f15-07', 'f15-27', 'f15-28', 'f15-29', 'f15-18', 'f14-01'],
    cam: [-700, 160, 620], target: [0, 40, 40], dist: 1150, fit: [260, 270],
    controls: '<button class="btn sm" type="button" data-exup aria-pressed="true">Válvula EXUP: abierta</button>' +
      '<button class="btn sm" type="button" data-ais aria-pressed="true">AIS: metiendo aire</button>',
    steps: [
      { t: 'Todo el recorrido', d: 'Cada vez que un cilindro termina su explosión, abre sus válvulas de escape y suelta un pulso de gas caliente. Fíjate en el orden de los pulsos: 1-3-2-4. Usa «Siguiente ▶» para recorrerlo tramo a tramo.' },
      { t: '1 · Válvulas de escape', d: 'Dos válvulas por cilindro, de acero y 26,5 mm de diámetro: más pequeñas que las de admisión, porque el gas sale empujado por el pistón. Su holgura en frío es de 0,18 a 0,23 mm (manual de servicio).' },
      { t: '2 · Colectores 4-2-1', d: 'Los cuatro colectores, de titanio, se unen de dos en dos y luego en uno (fichas de Yamaha). Los pulsos llegan en el orden de encendido 1-3-2-4, con 270°, 180°, 90° y 180° de cigüeñal entre uno y otro: de ahí el sonido irregular del crossplane.' },
      { t: '3 · Sensores de oxígeno', d: 'El catálogo lista dos sensores de oxígeno. Miden el oxígeno que queda en el gas para que la centralita ajuste la cantidad de gasolina.' },
      { t: '4 · Cámara bajo el motor', d: 'Los colectores desembocan en una cámara que va debajo del motor: así el peso queda bajo y centrado, y el silenciador no sale por un lado (fichas de Yamaha).' },
      { t: '5 · Válvula EXUP', d: 'Una mariposa dentro del escape que un servomotor mueve con dos cables y una polea. Cerrándose o abriéndose ajusta el paso del gas según las vueltas para tener más fuerza a medio régimen. Cuándo abre no está publicado: pulsa el botón.' },
      { t: '6 · Silenciador', d: 'El gas sale por el silenciador, que va bajo el motor, como el resto del escape de titanio (fichas de Yamaha).' },
      { t: '7 · Inducción de aire (AIS)', d: 'El sistema de inducción de aire mete aire fresco en los conductos de escape, junto a las válvulas, para que se quemen restos de gasolina y el escape contamine menos. Su válvula de corte lo cierra cuando no hace falta.' }
    ],
    build: function (H) {
      var THREE = H.THREE, V = H.V, S = H.scene;
      var M = { ti: H.std(0x9aa0b4, 0.9, 0.3), dark: H.std(0x50555c, 0.85, 0.45), black: H.std(0x26282c, 0.2, 0.65), steel: H.std(0xb3bac2, 0.95, 0.28), hot: H.std(0xb58a6a, 0.9, 0.35) };
      var st = { exup: true, ais: true };
      H.ghost(new THREE.BoxGeometry(350, 170, 260), V(0, -25, -10));
      H.ghost(new THREE.BoxGeometry(330, 130, 120), V(0, 125, -10));
      H.ghost(new THREE.BoxGeometry(330, 70, 130), V(0, 225, -10));
      // válvulas de escape (acero, 2 por cilindro)
      var valves = [];
      PX.forEach(function (x, ci) {
        [-12, 12].forEach(function (dx) {
          var g = new THREE.Group(); g.position.set(x + dx, 232, ZE - 18); S.add(g);
          H.mesh(g, H.geo(new THREE.CylinderGeometry(2.5, 2.5, 34, 8)), M.steel, 'f04-02', [1]).position.y = 6;
          H.mesh(g, H.geo(new THREE.CylinderGeometry(13.25 * 0.6, 4, 5, 18)), M.steel, 'f04-02', [1]).position.y = -12;
          valves.push({ g: g, c: ci + 1 });
        });
      });
      // colectores: 4 → 2 → 1 (emparejamiento ILUSTRATIVO), cámara, EXUP, silenciador
      var HOT = new THREE.Color(0xff8a3d).convertSRGBToLinear(), GAS = new THREE.Color(0x9a8f86).convertSRGBToLinear();
      function grad(a, b) { return function (u, out) { return out.copy(HOT).lerp(GAS, a + (b - a) * u); }; }
      var MERGE = [V(-62, -40, 168), V(62, -40, 168)], ONE = V(0, -125, 128);
      PX.forEach(function (x, i) {
        var m = MERGE[i < 2 ? 0 : 1];
        H.route([V(x, 228, ZE), V(x, 215, ZE + 40), V(x * 0.95, 160, 150), V(x * 0.8, 80, 178), V(m.x, m.y, m.z)], [1, 2], { solid: 0x9aa0b4, op: 0.42, part: 'f15-01', r: 14, gap: 600, rate: function () { return 0; } });
        H.route([V(x, 228, ZE), V(x, 215, ZE + 40), V(x * 0.95, 160, 150), V(x * 0.8, 80, 178), V(m.x, m.y, m.z)], [1, 2], { free: true, glow: 0.8, r: 3, gap: 12, speed: 1.4, col: grad(0, 0.35),
          rate: (function (c) { return function () { var loc = K.local(R1.clock.phi, c); return loc > 170 && loc < 380 ? 1.5 : 0.12; }; })(i + 1) });
      });
      MERGE.forEach(function (m) {
        H.route([m, V(m.x * 0.6, -80, 160), ONE], [2], { solid: 0x9aa0b4, op: 0.42, part: 'f15-01', r: 20, gap: 600, rate: function () { return 0; } });
        H.route([m, V(m.x * 0.6, -80, 160), ONE], [2, 4], { free: true, glow: 0.8, r: 3, gap: 16, col: grad(0.35, 0.5), rate: function () { return st.exup ? 1 : 0.55; } });
      });
      var o2 = [['f15-12', -1], ['f15-13', 1]].map(function (s) { var g = H.mesh(S, H.geo(new THREE.CylinderGeometry(6, 6, 34, 10)), M.dark, s[0], [3]); g.position.set(s[1] * 50, -55, 186); g.rotation.x = 0.9; return g; });
      var cham = H.see(H.mesh(S, H.geo(new THREE.BoxGeometry(200, 64, 170)), M.ti, 'f15-02', [4]), 0.35); cham.position.set(0, -190, 0);
      H.route([ONE, V(0, -160, 100), V(0, -180, 60), V(-40, -190, 0), V(40, -195, -40), V(60, -200, -80)], [4, 5], { free: true, glow: 0.8, r: 3, gap: 18, col: grad(0.5, 0.7), rate: function () { return st.exup ? 1 : 0.55; } });
      H.route([V(60, -200, -80), V(60, -200, -190), V(60, -200, -300), V(60, -200, -340)], [6], { free: true, glow: 0.8, r: 3, gap: 20, col: grad(0.7, 0.95), rate: function () { return st.exup ? 1 : 0.55; } });
      var sil = H.mesh(S, H.cylZ(42, 200, 24), M.ti, 'f15-18', [6]); sil.position.set(60, -200, -190);
      // EXUP: mariposa en la entrada de la cámara, polea, cables y servomotor
      var flap = H.mesh(S, H.geo(new THREE.CylinderGeometry(19, 19, 3, 24)), M.steel, 'f15-07', [5]); flap.position.set(0, -168, 82);
      H.mesh(S, H.cylX(3, 70), M.steel, 'f15-07', [5]).position.set(30, -168, 82);
      var pulley = H.mesh(S, H.cylX(18, 8, 28), M.dark, 'f15-07', [5]); pulley.position.set(70, -168, 82);
      var servo = H.mesh(S, H.geo(new THREE.BoxGeometry(46, 40, 34)), M.black, 'f15-27', [5]); servo.position.set(190, -70, 90);
      [['f15-28', -10], ['f15-29', 10]].forEach(function (c) {
        H.route([V(176, -70, 90 + c[1] * 0.6), V(140, -110, 92 + c[1]), V(90, -150, 86 + c[1]), V(74, -160 + c[1], 82)], [5], { solid: 0x26282c, part: c[0], r: 2, gap: 600, rate: function () { return 0; } });
      });
      // AIS: válvula de corte y aire fresco hacia los conductos de escape
      var ais = H.mesh(S, H.geo(new THREE.BoxGeometry(44, 32, 32)), M.black, 'f14-01', [7]); ais.position.set(0, 300, 60);
      PX.forEach(function (x) {
        H.route([V(0, 285, 60), V(x * 0.7, 280, 70), V(x, 250, 80), V(x, 230, ZE + 14)], [7], { color: 0x3fc1c9, r: 3, gap: 14, rate: function () { return st.ais ? 0.8 : 0; } });
      });
      // controles
      var host = H.host, be = host.querySelector('[data-exup]'), ba = host.querySelector('[data-ais]');
      function sync() {
        be.setAttribute('aria-pressed', st.exup ? 'true' : 'false'); be.textContent = 'Válvula EXUP: ' + (st.exup ? 'abierta' : 'casi cerrada');
        ba.setAttribute('aria-pressed', st.ais ? 'true' : 'false'); ba.textContent = 'AIS: ' + (st.ais ? 'metiendo aire' : 'cortado');
        H.state.innerHTML = '<b>Orden de los pulsos:</b> 1-3-2-4 (270°-180°-90°-180°). <b>EXUP:</b> ' + (st.exup ? 'abierta, el gas pasa libre' : 'casi cerrada, frena el paso del gas') + ' (régimen de apertura no publicado). <b>AIS:</b> ' + (st.ais ? 'mete aire fresco' : 'cortado') + '.';
        H.need();
      }
      be.addEventListener('click', function () { st.exup = !st.exup; sync(); });
      ba.addEventListener('click', function () { st.ais = !st.ais; sync(); });
      sync();
      var ang = 0;
      return {
        labels: [['f04-02', 'Válvulas de escape', valves[7].g, 0, 26, 0], ['f15-01', 'Colectores 4-2-1', S, -110, 120, 165], ['f15-12', 'Sensores de oxígeno', o2[0], 0, 22, 0], ['f15-02', 'Cámara bajo el motor', cham, -100, 0, 85],
          ['f15-07', 'Válvula EXUP y polea', pulley, 0, 22, 0], ['f15-27', 'Servomotor EXUP', servo, 0, 26, 0], ['f15-18', 'Silenciador', sil, 0, 44, -60], ['f14-01', 'Válvula de corte del AIS', ais, 0, 22, 0]],
        onStep: function (s) { if (s === 7 && !st.ais) { st.ais = true; sync(); } },
        frame: function (H2, dt, dPhi, phi) {
          var tgt = st.exup ? 0 : Math.PI * 0.42; ang += (tgt - ang) * Math.min(1, dt * 5); if (Math.abs(tgt - ang) > 0.005) H.need();
          flap.rotation.set(Math.PI / 2 - ang, 0, 0, 'XYZ'); flap.rotation.x = ang; flap.rotation.z = 0;
          pulley.rotation.x = ang * 2;
          valves.forEach(function (v) { var loc = K.local(phi, v.c), l = loc > 150 && loc < 385 ? Math.sin((loc - 150) / 235 * Math.PI) : 0; v.g.position.y = 232 - l * 8; });
        }
      };
    }
  });
})();
