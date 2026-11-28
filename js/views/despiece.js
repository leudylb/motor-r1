/* Corte 3D 12: pistón y biela pieza por pieza (despiece). Piezas: catálogo 1P2CR-300E1, fig. 3. Usa js/core/despiecekit.js.
   Real: calibre 79,0 mm (manual del propietario, pág. 9-1), rosca M9 de los pernos de biela (manual de torques),
   bulón de 17 mm y 3 aros por pistón (manual de servicio 2015, pág. 2-5).
   ILUSTRATIVO: largo de la biela (K.L), diámetro de la muñequilla, forma de cada pieza y de los aros, colores
   y el orden en que se separan (no es el procedimiento del manual de servicio). */
(function () {
  'use strict';
  var R1 = window.R1;
  var ROD = { r1s: { c: 0x8c939b, r: 0.34 }, r1: { c: 0xa9a596, r: 0.4 } };

  window.R1_VIEWS.despiece = R1.despieceView({
    titulo: '12 · Pistón y biela (despiece)',
    aria: 'Despiece 3D del conjunto pistón-biela: pistón, aros, bulón, circlips, biela con su tapa, cojinetes, pernos y muñequilla del cigüeñal',
    nota: 'Despiece en 3D de uno de los cuatro conjuntos. A escala real: el calibre (79,0 mm, diámetro del pistón), el bulón de 17 mm (manual de servicio 2015), los 3 aros por pistón y la rosca M9 de los pernos de biela. Ilustrativos: el largo de la biela (Yamaha no lo publica, tampoco en el manual de servicio), el diámetro de la muñequilla, la forma de cada pieza y de los aros y los colores. El orden de los pasos sirve para entender las piezas; no es el procedimiento de desmontaje del manual de servicio. La biela de la R1 es de titanio partida por fractura; la de tu R1S 2016-2018 es de acero, también partida por fractura: elige cuál se dibuja.',
    parts: [['f03-10', 'Pistón'], ['f03-11', 'Aros'], ['f03-12', 'Bulón'], ['f03-13', 'Circlips'], ['f03-02', 'Biela y tapa'], ['f03-04', 'Cojinetes'], ['f03-03', 'Pernos de biela'], ['f03-01', 'Muñequilla del cigüeñal']],
    steps: [
      { t: 'Conjunto armado', ids: [], d: 'Así trabaja el conjunto: la explosión empuja el pistón, el bulón lo une a la biela y la biela abraza la muñequilla del cigüeñal. Mueve el control «Separar» o pulsa «Paso ▶» para ver cada pieza.' },
      { t: 'Paso 1 · Pernos de biela', ids: ['f03-03'], d: 'Dos pernos por biela unen la tapa al cuerpo de la biela. Rosca M9 (manual de torques). Se aprietan por etapas: el par está en la ficha.' },
      { t: 'Paso 2 · Tapa de biela', ids: ['f03-02'], d: 'La cabeza de la biela está partida por fractura: se fabrica entera y luego se rompe en dos, de modo que la tapa y el cuerpo encajan por su superficie rota. Por eso cada tapa va solo con su biela.' },
      { t: 'Paso 3 · Cojinetes de biela', ids: ['f03-04'], d: 'Dos medias cañas por biela (8 en el motor, catálogo). El aceite a presión forma una película entre ellas y la muñequilla, así el metal no roza con metal. Se venden en 6 grados por color para ajustar la holgura.' },
      { t: 'Paso 4 · Circlips', ids: ['f03-13'], d: 'Dos anillos elásticos por pistón (8 en el motor, catálogo) se alojan en una ranura y evitan que el bulón se salga de lado y raye el cilindro.' },
      { t: 'Paso 5 · Bulón', ids: ['f03-12'], d: 'El pasador que une el pistón con el pie de la biela. Mide 17 mm de diámetro (manual de servicio 2015) y en la R1 lleva recubrimiento DLC (carbono tipo diamante, prensa), por eso se dibuja oscuro.' },
      { t: 'Paso 6 · Pistón', ids: ['f03-10'], d: 'Aluminio forjado y falda corta (fichas de Yamaha). Su diámetro es el calibre: 79,0 mm, a escala real en este dibujo. Recibe el empuje de la explosión.' },
      { t: 'Paso 7 · Aros', ids: ['f03-11'], d: 'Tres aros por pistón (manual de servicio 2015): el superior, de perfil de barril, y el 2.º, cónico, sellan la compresión; el de engrase, abajo, rasca el aceite de la pared. El catálogo los vende como un juego; su forma dibujada es ilustrativa.' }
    ],
    fit: { h: [150, 400], w: [130, 300], t0: [0, -45, 0], t1: [14, -25, 0], cam: [330, 120, 390], min: 160, pad: 60 },
    extraHtml: '<span class="dz-seg" role="group" aria-label="Biela que se dibuja"><button class="btn sm" type="button" data-rod="r1s">Tu R1S: acero</button><button class="btn sm" type="button" data-rod="r1">R1: titanio</button></span>',
    build: function (H) {
      var THREE = H.THREE, K = H.K, R = K.BORE / 2, L = K.L, PINR = 8.5, CPR = 16.5, SH = 1.8, BIG = CPR + SH;
      var rodType = 'r1s'; try { rodType = localStorage.getItem('r1.dzRod') === 'r1' ? 'r1' : 'r1s'; } catch (e) { /* nada */ }
      var M = { piston: H.std(0xd3d7db, 0.9, 0.3), ring: H.std(0x4a4f56, 0.9, 0.35), pin: H.std(0x2c2e33, 0.8, 0.25), clip: H.std(0x9aa1a9, 0.95, 0.3),
        rod: H.std(ROD[rodType].c, 0.92, ROD[rodType].r), shell: H.std(0xc8b98f, 0.85, 0.32), bolt: H.std(0x5b6067, 0.9, 0.35), crank: H.std(0x9097a0, 0.9, 0.35, 0.35) };
      // pistón
      var pis = H.piece('piston', 'f03-10');
      H.mesh(pis, H.lathe([[R - 5, 4], [R - 0.3, 4], [R - 0.3, 7.5], [R - 3.4, 7.5], [R - 3.4, 10.5], [R - 0.3, 10.5], [R - 0.3, 12.8], [R - 3.2, 12.8], [R - 3.2, 14.2], [R - 0.3, 14.2],
        [R - 0.3, 16.3], [R - 3.2, 16.3], [R - 3.2, 17.7], [R - 0.3, 17.7], [R - 0.3, 19], [R - 2, 20], [R * 0.55, 20.8], [0.01, 21], [0.01, 13], [R - 5, 13], [R - 5, 4]]), M.piston);
      [0, Math.PI].forEach(function (a) { H.mesh(pis, H.lathe([[R - 3.5, 4], [R - 0.3, 4], [R - 0.5, -6], [R - 1.1, -16], [R - 3.5, -16], [R - 3.5, 4]], a - 0.96, 1.92), M.piston); });
      [-1, 1].forEach(function (sg) {
        var w = H.mesh(pis, H.box(3, 18, 46), M.piston); w.position.set(sg * 25.5, -4, 0);
        H.mesh(pis, H.alongX(H.extrude(H.ring(12, PINR + 0.1), 16), sg * 20), M.piston);
      });
      // aros
      var RINGY = [17, 13.5, 9], RINGH = [1.2, 1.2, 2.8];
      var rings = RINGY.map(function (y, i) {
        var g = H.piece('ring' + i, 'f03-11');
        H.mesh(g, H.lathe([[R - 3.1, -RINGH[i] / 2], [R - 0.1, -RINGH[i] / 2], [R - 0.1, RINGH[i] / 2], [R - 3.1, RINGH[i] / 2], [R - 3.1, -RINGH[i] / 2]], 0.06 + i, Math.PI * 2 - 0.12), M.ring);
        g.userData.base.set(0, y, 0); return g;
      });
      // bulón y circlips
      var pin = H.piece('pin', 'f03-12'); H.mesh(pin, H.alongX(H.extrude(H.ring(PINR, 5.2), 52)), M.pin);
      var clips = [-1, 1].map(function (sg) {
        var g = H.piece('clip' + sg, 'f03-13');
        var t = H.mesh(g, H.geo(new THREE.TorusGeometry(PINR - 0.4, 0.8, 8, 32, Math.PI * 2 - 0.5)), M.clip); t.rotation.y = Math.PI / 2;
        g.userData.base.set(sg * 27, 0, 0); return g;
      });
      // biela y tapa
      var bs = new THREE.Shape();
      bs.moveTo(-30, -L); bs.lineTo(-BIG, -L); bs.absarc(0, -L, BIG, Math.PI, 0, true); bs.lineTo(30, -L); bs.lineTo(30, -L + 9);
      bs.lineTo(9, -L + 30); bs.lineTo(7, -10); bs.absarc(0, 0, 12, -0.6, Math.PI + 0.6, false); bs.lineTo(-9, -L + 30); bs.lineTo(-30, -L + 9); bs.lineTo(-30, -L);
      var se = new THREE.Path(); se.absarc(0, 0, PINR + 0.1, 0, Math.PI * 2, true); bs.holes.push(se);
      var rod = H.piece('rod', 'f03-02'); H.mesh(rod, H.alongX(H.extrude(bs, 18, true)), M.rod);
      var cs = new THREE.Shape();
      cs.moveTo(-30, -L); cs.lineTo(-BIG, -L); cs.absarc(0, -L, BIG, Math.PI, Math.PI * 2, false); cs.lineTo(30, -L); cs.lineTo(30, -L - 7);
      cs.quadraticCurveTo(28, -L - 25, 0, -L - 25); cs.quadraticCurveTo(-28, -L - 25, -30, -L - 7); cs.lineTo(-30, -L);
      var cap = H.piece('cap', 'f03-02'); H.mesh(cap, H.alongX(H.extrude(cs, 18, true)), M.rod);
      var shells = [[0, Math.PI], [Math.PI, Math.PI * 2]].map(function (a, i) {
        var g = H.piece('shell' + i, 'f03-04'), m = H.mesh(g, H.alongX(H.extrude(H.annulus(BIG - 0.05, CPR, a[0], a[1]), 16)), M.shell);
        m.position.y = -L; return g;
      });
      var bolts = [-24, 24].map(function (z, i) {
        var g = H.piece('bolt' + i, 'f03-03');
        var sh = H.mesh(g, H.cyl(4.5, 40, 16), M.bolt); sh.position.y = 20;
        var hd = H.mesh(g, H.geo(new THREE.CylinderGeometry(7.6, 7.6, 6, 6)), M.bolt); hd.position.y = -3;
        g.userData.base.set(0, -L - 14, z); return g;
      });
      var crk = H.piece('crank', 'f03-01');
      var cp = H.mesh(crk, H.alongX(H.extrude(H.ring(CPR - 0.2, 0), 44)), M.crank); cp.position.y = -L;
      [-1, 1].forEach(function (sg) {
        var w = new THREE.Shape(); w.moveTo(-22, 0); w.absarc(0, 0, 22, Math.PI, 0, true); w.lineTo(22, 0); w.absarc(0, -K.R, 44, -0.3, Math.PI + 0.3, true); w.lineTo(-22, 0);
        var m = H.mesh(crk, H.alongX(H.extrude(w, 10)), M.crank); m.position.set(sg * 27, -L, 0);
      });
      return {
        M: M, rodType: rodType,
        anchors: { 'f03-10': [pis, 0, 22, 0], 'f03-11': [rings[0], 0, 0, R], 'f03-12': [pin, 26, 0, 0], 'f03-13': [clips[1], 0, 8, 0], 'f03-02': [rod, 0, -45, 9],
          'f03-04': [shells[0], 0, -L + BIG, 0], 'f03-03': [bolts[1], 0, -6, 0], 'f03-01': [crk, -22, -L, 0] },
        pose: function (s) {
          var s1 = s(1), s2 = s(2), s3 = s(3), s4 = s(4), s5 = s(5), s6 = s(6), s7 = s(7);
          bolts.forEach(function (g) { g.position.y -= 60 * s1 + 45 * s2; });
          cap.position.y -= 45 * s2; shells[1].position.y -= 45 * s2;
          shells.forEach(function (g) { g.position.x -= 80 * s3; });
          clips.forEach(function (g, i) { g.position.x += (i ? 1 : -1) * 34 * s4; g.position.y += 26 * s4; });
          pin.position.x += 112 * s5;
          pis.position.y += 72 * s6;
          rings.forEach(function (g, i) { g.position.y += 72 * s6 + [74, 54, 34][i] * s7; });
        }
      };
    },
    init: function (host, built, H) {
      function setRod(k) {
        try { localStorage.setItem('r1.dzRod', k); } catch (e) { /* nada */ }
        built.M.rod.color.set(ROD[k].c).convertSRGBToLinear(); built.M.rod.roughness = ROD[k].r; H.need();
        R1.$$('[data-rod]', host).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-rod') === k ? 'true' : 'false'); });
      }
      R1.$$('[data-rod]', host).forEach(function (b) { b.addEventListener('click', function () { setRod(b.getAttribute('data-rod')); }); });
      setRod(built.rodType);
    }
  });
})();
