/* Corte 3D 19: la admisión en acción. Usa js/core/flowkit.js.
   Reales: piezas (catálogo figs. 11-13); caja del filtro de 10,5 L (fichas Yamaha; aquí 330 × 145 × 220 mm = 10,5 L, forma
   ilustrativa); filtro de papel revestido de aceite, cambio cada 40 000 km (manual del propietario); trompetas YCC-I de 2
   posiciones (fichas Yamaha); acelerador electrónico YCC-T; 2 inyectores por cilindro, primario en el cuerpo de aceleración y
   secundario en la caja del filtro (catálogo y prensa); válvulas de admisión de titanio de Ø 33 mm, 2 por cilindro (Technical
   Review y prensa), holgura en frío 0,09-0,17 mm (manual de servicio).
   ILUSTRATIVO: posiciones y tamaños, trazado de los conductos, velocidad del aire, relación puño-mariposa (la decide la ECU),
   cuándo cambian las trompetas y cuándo entra el inyector secundario (no publicados: aquí se eligen con botones), alzada y
   momento de las válvulas. Cilindros dibujados verticales. */
(function () {
  'use strict';
  var R1 = window.R1, K = R1.K;
  var PX = [-112, -37, 37, 112], ZI = -24;   // eje de admisión (detrás de la culata)

  window.R1_VIEWS.admision3d = R1.flowView({
    titulo: '19 · La admisión en acción (3D)',
    fase: 4,
    aria: 'Admisión en 3D: toma de aire, conductos, caja del filtro, filtro, trompetas YCC-I, inyectores secundarios, cuerpos de aceleración YCC-T, inyectores primarios y válvulas de admisión',
    nota: 'Esquema 3D de la admisión: el aire (azul) entra por la toma delantera, se limpia en el filtro, baja por las trompetas, pasa por las mariposas y se mezcla con la gasolina (verde) antes de entrar al cilindro. Reales: las piezas (catálogo), la caja del filtro de 10,5 L (dibujada con ese volumen), el filtro de papel revestido de aceite, las trompetas YCC-I de 2 posiciones, el acelerador electrónico YCC-T, los 2 inyectores por cilindro y las válvulas de admisión de titanio de Ø 33 mm. Ilustrativos: posiciones, conductos, velocidad del aire, cuánto abren las mariposas con el puño (lo decide la ECU) y el momento de las válvulas. Yamaha no publica a qué régimen cambian las trompetas ni cuándo entra el inyector secundario: aquí se eligen con los botones.',
    partes: ['f13-15', 'f13-02', 'f13-03', 'f11-06', 'f11-26', 'f11-30', 'f11-15', 'f11-10', 'f11-28', 'f12-01', 'f12-22', 'f12-19', 'f04-01'],
    cam: [-640, 420, -420], target: [0, 330, 40], dist: 820, fit: [260, 260],
    controls: '<label class="ctl">Puño <input type="range" min="0" max="100" step="1" value="35" data-thr aria-label="Apertura del puño del acelerador"><output data-thro></output></label>' +
      '<button class="btn sm" type="button" data-ycci aria-pressed="false">Trompetas: largas</button>' +
      '<button class="btn sm" type="button" data-inj2 aria-pressed="false">Inyector secundario: apagado</button>',
    steps: [
      { t: 'Todo el recorrido', d: 'El aire entra por delante, se limpia, baja por las trompetas, pasa por las mariposas y se mezcla con la gasolina antes de entrar en el cilindro. Mueve el puño para ver abrirse las mariposas y usa «Siguiente ▶» para recorrerlo tramo a tramo.' },
      { t: '1 · Toma de aire y conductos', d: 'El aire entra por la rejilla delantera y sube por los conductos hasta la caja del filtro. En el conducto hay un sensor de temperatura del aire para que la centralita calcule la gasolina.' },
      { t: '2 · Caja del filtro y filtro', d: 'La caja del filtro tiene 10,5 L (fichas de Yamaha): es un depósito de aire en calma encima del motor. El filtro es de papel revestido de aceite y se cambia cada 40 000 km; no se limpia con aire a presión (manual del propietario).' },
      { t: '3 · Trompetas YCC-I', d: 'Las trompetas tienen dos largos (fichas de Yamaha): largas a pocas vueltas, para más fuerza abajo, y cortas a muchas vueltas, para más potencia arriba. Un motor eléctrico levanta la parte de arriba. El régimen del cambio no está publicado: pulsa «Trompetas».' },
      { t: '4 · Inyector secundario', d: 'Cada cilindro tiene un segundo inyector arriba, en la caja del filtro, que rocía gasolina sobre la boca de la trompeta cuando el motor pide mucha. Cuándo entra no está publicado: pulsa «Inyector secundario».' },
      { t: '5 · Mariposas YCC-T', d: 'El acelerador es electrónico: un sensor lee el puño y la centralita mueve las mariposas con un motor eléctrico; otro sensor (TPS) mide cuánto están abiertas. Aquí la mariposa sigue al puño; en la moto, la centralita decide la apertura final.' },
      { t: '6 · Inyector primario', d: 'En cada cuerpo de aceleración, justo después de la mariposa, el inyector primario pulveriza la gasolina en el aire: desde aquí la mezcla va en verde.' },
      { t: '7 · Válvulas de admisión', d: 'Dos válvulas por cilindro, de titanio y 33 mm de diámetro, dejan pasar la mezcla al cilindro durante la admisión. Su holgura en frío es de 0,09 a 0,17 mm (manual de servicio).' }
    ],
    build: function (H) {
      var THREE = H.THREE, V = H.V, S = H.scene;
      var M = { alu: H.std(0xa7adb4, 0.85, 0.42), dark: H.std(0x50555c, 0.85, 0.45), black: H.std(0x26282c, 0.2, 0.65), plastic: H.std(0x3a3d42, 0.1, 0.7), paper: H.std(0xe9d9a6, 0, 0.9), steel: H.std(0xb3bac2, 0.95, 0.28), ti: H.std(0x9aa0b4, 0.9, 0.3), mach: H.std(0xc9ccd0, 0.95, 0.25) };
      var st = { thr: 0.35, short: false, inj2: false };
      // motor (esquema)
      H.ghost(new THREE.BoxGeometry(350, 170, 260), V(0, -25, -10));
      H.ghost(new THREE.BoxGeometry(330, 130, 120), V(0, 125, -10));
      H.ghost(new THREE.BoxGeometry(330, 70, 130), V(0, 225, -10));
      // caja del filtro (10,5 L) con su tapa y el filtro
      var boxG = new THREE.Group(); boxG.position.set(0, 402, 0); S.add(boxG);
      H.see(H.mesh(boxG, H.geo(new THREE.BoxGeometry(330, 100, 220)), M.plastic, 'f11-06', [2]), 0.16).position.y = -22;
      H.see(H.mesh(boxG, H.geo(new THREE.BoxGeometry(334, 45, 224)), M.plastic, 'f11-26', [2]), 0.12).position.y = 51;
      var filt = H.mesh(boxG, H.geo(new THREE.BoxGeometry(250, 70, 8)), M.paper, 'f11-30', [2]); filt.position.set(0, 0, 62);
      for (var p = 0; p < 12; p++) { var pl = H.mesh(boxG, H.geo(new THREE.BoxGeometry(2, 66, 12)), M.paper, 'f11-30', [2]); pl.position.set(-115 + p * 21, 0, 62); }
      // toma delantera y conductos
      var grille = H.mesh(S, H.geo(new THREE.BoxGeometry(120, 50, 10)), M.black, 'f13-15', [1]); grille.position.set(0, 300, 340);
      var ducts = [-1, 1].map(function (sx) { return H.route([V(sx * 30, 300, 334), V(sx * 70, 320, 270), V(sx * 95, 370, 180), V(sx * 95, 395, 112)], [1, 2], { solid: 0x3a3d42, part: 'f13-02', r: 20, gap: 400, rate: function () { return 0; } }); });
      var tsens = H.mesh(S, H.geo(new THREE.CylinderGeometry(5, 5, 26, 10)), M.dark, 'f13-03', [1]); tsens.position.set(70, 345, 245);
      // trompetas YCC-I (parte baja fija y alta móvil), su motor, inyectores secundarios
      var tops = [];
      PX.forEach(function (x) {
        var lo = H.mesh(S, H.geo(new THREE.CylinderGeometry(19, 17, 34, 24, 1, true)), M.mach, 'f11-15', [3]); lo.position.set(x, 345, ZI); lo.material.side = THREE.DoubleSide;
        var hi = new THREE.Group(); hi.position.set(x, 380, ZI); S.add(hi);
        var hm = H.mesh(hi, H.geo(new THREE.CylinderGeometry(27, 19, 36, 24, 1, true)), M.mach, 'f11-15', [3]); hm.material.side = THREE.DoubleSide;
        H.mesh(hi, H.geo(new THREE.TorusGeometry(27, 2.5, 8, 24)), M.mach, 'f11-15', [3]).rotation.x = Math.PI / 2; hi.children[1].position.y = 18;
        tops.push(hi);
      });
      var yMotor = H.mesh(S, H.geo(new THREE.BoxGeometry(30, 30, 40)), M.dark, 'f11-10', [3]); yMotor.position.set(185, 392, ZI);
      var bar = H.mesh(S, H.cylX(3, 360), M.steel, 'f11-10', [3]); bar.position.set(0, 392, ZI - 30);
      var cone = function (h, r) { var g = new THREE.ConeGeometry(r, h, 18, 1, true); g.translate(0, -h / 2, 0); return H.geo(g); };
      var FUEL = new THREE.Color(0x58b56a).convertSRGBToLinear();
      var DOT = H.geo(new THREE.PointsMaterial({ color: FUEL, size: 4.6, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false }));
      // chorro de gasolina pulverizada: gotitas finas que salen de la punta en abanico + nube que se abre (dibujo ilustrativo)
      function spray(pos, rotX, L, ang) {
        var g = new THREE.Group(); g.position.copy(pos); g.rotation.x = rotX; S.add(g);
        var N = 160, dirs = [], ph = [], arr = new Float32Array(N * 3);
        for (var k = 0; k < N; k++) {
          var a = Math.random() * Math.PI * 2, t = ang * Math.sqrt(Math.random());
          dirs.push(new THREE.Vector3(Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a))); ph.push(Math.random());
        }
        var pg = H.geo(new THREE.BufferGeometry()); pg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        var pts = new THREE.Points(pg, DOT); pts.renderOrder = 3; pts.frustumCulled = false; g.add(pts);
        var mm = H.geo(new THREE.MeshBasicMaterial({ color: FUEL, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
        var cn = new THREE.Mesh(cone(L, L * Math.tan(ang)), mm); cn.renderOrder = 2; g.add(cn);
        return {
          set: function (vis, prog) {
            g.visible = vis; if (!vis) return;
            for (var k = 0; k < N; k++) {
              var f = (prog * 3 + ph[k]) % 1, d = f * L, w = 1 + f * 0.25;
              arr[k * 3] = dirs[k].x * d * w; arr[k * 3 + 1] = dirs[k].y * d; arr[k * 3 + 2] = dirs[k].z * d * w;
            }
            pg.attributes.position.needsUpdate = true;
            var grow = Math.min(1, prog * 4); cn.scale.set(grow, grow, grow); mm.opacity = 0.32 * (1 - Math.max(0, prog - 0.75) * 4);
          }
        };
      }
      var inj2 = [], spray2 = [];
      PX.forEach(function (x) {
        var j = H.mesh(S, H.geo(new THREE.CylinderGeometry(6, 6, 30, 12)), M.dark, 'f11-28', [4]); j.position.set(x, 452, ZI); inj2.push(j);
        spray2.push(spray(new THREE.Vector3(x, 437, ZI), 0, 75, 0.32));
      });
      // cuerpos de aceleración con mariposa, TPS e inyectores primarios
      var flaps = [], spray1 = [];
      PX.forEach(function (x) {
        H.see(H.mesh(S, H.geo(new THREE.CylinderGeometry(22, 22, 52, 24, 1, true)), M.alu, 'f12-01', [5]), 0.45).position.set(x, 300, ZI);
        var f = H.mesh(S, H.geo(new THREE.CylinderGeometry(20, 20, 2, 24)), M.steel, 'f12-01', [5]); f.position.set(x, 305, ZI); flaps.push(f);
        var j = H.mesh(S, H.geo(new THREE.CylinderGeometry(5, 5, 32, 12)), M.dark, 'f12-19', [6]); j.position.set(x + 10, 290, ZI - 30); j.rotation.x = -0.6;
        spray1.push(spray(new THREE.Vector3(x + 10, 290 - 16 * Math.cos(0.6), ZI - 30 + 16 * Math.sin(0.6)), -0.6, 60, 0.3));
      });
      H.mesh(S, H.cylX(4, 330), M.steel, 'f12-01', [5]).position.set(0, 305, ZI);
      var tps = H.mesh(S, H.geo(new THREE.BoxGeometry(18, 30, 30)), M.black, 'f12-22', [5]); tps.position.set(-176, 305, ZI);
      // puertos y válvulas de admisión (titanio, 2 por cilindro)
      var valves = [];
      PX.forEach(function (x, ci) {
        [-13, 13].forEach(function (dx) {
          var g = new THREE.Group(); g.position.set(x + dx, 232, ZI - 4); S.add(g);
          H.mesh(g, H.geo(new THREE.CylinderGeometry(2.5, 2.5, 34, 8)), M.ti, 'f04-01', [7]).position.y = 6;
          H.mesh(g, H.geo(new THREE.CylinderGeometry(16.5 * 0.6, 4, 5, 18)), M.ti, 'f04-01', [7]).position.y = -12;
          valves.push({ g: g, c: ci + 1 });
        });
      });
      // aire: un recorrido por cilindro (azul → verde después del inyector)
      var AIR = new THREE.Color(0x6fb6ef).convertSRGBToLinear(), MIX = new THREE.Color(0x58b56a).convertSRGBToLinear();
      function nearestU(c, p) { var best = 0, bd = 1e9, q = new THREE.Vector3(); for (var i = 0; i <= 200; i++) { c.getPointAt(i / 200, q); var d = q.distanceToSquared(p); if (d < bd) { bd = d; best = i / 200; } } return best; }
      PX.forEach(function (x) {
        var sx = x < 0 ? -1 : 1;
        var P = H.route([V(sx * 30, 300, 334), V(sx * 70, 320, 270), V(sx * 95, 370, 180), V(sx * 95, 395, 112), V(x * 0.8, 400, 80), V(x * 0.9, 410, 30), V(x, 425, ZI), V(x, 380, ZI), V(x, 330, ZI), V(x, 290, ZI), V(x, 250, ZI - 4), V(x, 200, -10)],
          [1, 2, 3, 4, 5, 6, 7], { color: 0x6fb6ef, r: 4, gap: 22, rate: function () { return 0.12 + 0.88 * st.thr; } });
        var u1 = nearestU(P.c, V(x, 285, ZI)), u2 = nearestU(P.c, V(x, 425, ZI));
        P.col = function (u, out) { var start = st.inj2 ? u2 : u1; return out.copy(u > start ? MIX : AIR); };
      });
      // controles
      var host = H.host, thr = host.querySelector('[data-thr]'), thro = host.querySelector('[data-thro]'), by = host.querySelector('[data-ycci]'), bj = host.querySelector('[data-inj2]');
      function sync() {
        thro.textContent = Math.round(st.thr * 100) + ' %';
        by.setAttribute('aria-pressed', st.short ? 'true' : 'false'); by.textContent = 'Trompetas: ' + (st.short ? 'cortas' : 'largas');
        bj.setAttribute('aria-pressed', st.inj2 ? 'true' : 'false'); bj.textContent = 'Inyector secundario: ' + (st.inj2 ? 'rociando' : 'apagado');
        H.state.innerHTML = '<b>Mariposas:</b> abiertas ' + Math.round(st.thr * 100) + ' % (en este esquema siguen al puño). <b>Trompetas:</b> ' + (st.short ? 'cortas, para mucha potencia arriba' : 'largas, para fuerza a pocas vueltas') + '. <b>Gasolina:</b> inyector primario' + (st.inj2 ? ' y secundario' : '') + '.';
        H.need();
      }
      thr.addEventListener('input', function () { st.thr = thr.value / 100; sync(); });
      by.addEventListener('click', function () { st.short = !st.short; sync(); });
      bj.addEventListener('click', function () { st.inj2 = !st.inj2; sync(); });
      sync();
      var lift = 0;
      return {
        labels: [['f13-15', 'Toma de aire', grille, 0, 30, 0], ['f13-02', 'Conductos', S, 95, 370, 180], ['f11-06', 'Caja del filtro (10,5 L)', boxG, -165, 20, 110], ['f11-30', 'Filtro', filt, 125, 0, 0],
          ['f11-15', 'Trompetas YCC-I', tops[0], 0, 30, 0], ['f11-10', 'Motor YCC-I', yMotor, 0, 22, 0], ['f11-28', 'Inyector secundario', inj2[3], 0, 20, 0], ['f12-01', 'Mariposas YCC-T', flaps[0], 0, -22, 0],
          ['f12-19', 'Inyector primario', S, PX[3] + 10, 290, ZI - 40], ['f12-22', 'Sensor TPS', tps, 0, 20, 0], ['f04-01', 'Válvulas de admisión', valves[0].g, 0, -18, 0]],
        onStep: function (s) { if (s === 3 && !st.short) { st.short = true; sync(); } if (s === 4 && !st.inj2) { st.inj2 = true; sync(); } if (s === 5 && st.thr < 0.6) { st.thr = 0.7; thr.value = 70; sync(); } },
        frame: function (H2, dt, dPhi, phi) {
          var target = st.short ? 1 : 0; lift += (target - lift) * Math.min(1, dt * 6); if (Math.abs(target - lift) > 0.01) H.need();
          tops.forEach(function (t) { t.position.y = 380 + lift * 40; });
          flaps.forEach(function (f) { f.rotation.x = Math.PI / 2 - st.thr * Math.PI * 0.45; });
          var on1 = st.thr > 0.02;
          spray1.forEach(function (c, i) { var loc = K.local(phi, i + 1); c.set(on1 && loc > 300 && loc < 560, (loc - 300) / 260); });
          spray2.forEach(function (c, i) { var loc = K.local(phi, i + 1); c.set(st.inj2 && loc > 300 && loc < 560, (loc - 300) / 260); });
          valves.forEach(function (v) { var loc = K.local(phi, v.c), l = loc > 345 && loc < 575 ? Math.sin((loc - 345) / 230 * Math.PI) : 0; v.g.position.y = 232 - l * 9; });
        }
      };
    }
  });
})();
