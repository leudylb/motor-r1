/* Corte 3D 14: embrague pieza por pieza (despiece). Piezas: catálogo fig. 19. Usa js/core/despiecekit.js.
   Reales (manual): 10 discos de fricción (3 + 7), discos de acero de 2,3 mm, 3 muelles, corona de 67 dientes (primaria 67/41).
   Calculado: 9 discos de acero. ILUSTRATIVO: diámetros, grosor de los discos de fricción, formas y orden de los pasos. */
(function () {
  'use strict';
  var R1 = window.R1;
  var NF = 10, NS = 9, TF = 2.8, TS = 2.3;   // fricción 2,72–2,88 y acero 2,18–2,42 mm (manual de servicio 2015, págs. 2-5 y 2-6)

  window.R1_VIEWS.despiece_embrague = R1.despieceView({
    titulo: '14 · Embrague (despiece)',
    aria: 'Despiece 3D del embrague: campana con su corona, buje, 10 discos de fricción, 9 discos de acero, plato de presión, 3 muelles con sus tornillos, tuerca y arandela cónica',
    nota: 'Despiece en 3D del embrague húmedo multidisco (manual). Reales: 10 discos de fricción de 2,72–2,88 mm, discos de acero de 2,18–2,42 mm, 3 muelles de 47,36 mm de largo libre (manual de servicio 2015) y la corona de 67 dientes de la campana (reducción primaria 67/41, manual); 9 discos de acero (8 + 1, manual de servicio). Ilustrativos: los diámetros, la forma de las piezas y el orden de los pasos, que no es el procedimiento del manual de servicio.',
    parts: [['f19-11', 'Tornillos de los muelles'], ['f19-10', 'Muelles'], ['f19-09', 'Plato de presión'], ['f19-05', 'Discos de fricción'], ['f19-08', 'Discos de acero'],
      ['f19-16', 'Tuerca del buje'], ['f19-15', 'Arandela cónica'], ['f19-03', 'Buje'], ['f19-01', 'Campana y corona']],
    steps: [
      { t: 'Embrague armado', ids: [], d: 'Los muelles aprietan el paquete de discos: la campana (movida por el cigüeñal) y el buje (unido a la caja) giran juntos. Al apretar la maneta, el plato se separa y los discos patinan. Mueve «Separar» o pulsa «Paso ▶».' },
      { t: 'Paso 1 · Tornillos de los muelles', ids: ['f19-11'], d: 'Tres tornillos M6 sujetan los muelles; el par está en la ficha (10 Nm, manual de torques).' },
      { t: 'Paso 2 · Muelles', ids: ['f19-10'], d: 'Tres muelles de compresión (manual) dan la fuerza que aprieta los discos. El embrague de la R1 es asistido: unas levas entre el plato y el buje ayudan a apretar al acelerar y lo aflojan al reducir (antirrebote).' },
      { t: 'Paso 3 · Plato de presión', ids: ['f19-09'], d: 'Empuja el paquete de discos contra la campana. Lleva las levas del sistema asistido y antirrebote (Yamaha).' },
      { t: 'Paso 4 · Discos', ids: ['f19-05', 'f19-08'], d: 'Alternan discos de fricción (10, con orejetas que encajan en la campana) y de acero (9, de 2,3 mm, con dientes que encajan en el buje). Apretados, transmiten la fuerza; sueltos, patinan en el aceite.' },
      { t: 'Paso 5 · Tuerca y arandela cónica', ids: ['f19-16', 'f19-15'], d: 'La tuerca M20 sujeta el buje al eje principal de la caja; va a 125 Nm con aceite en la rosca (manual de torques). La arandela cónica hace de muelle para que no se afloje.' },
      { t: 'Paso 6 · Campana y buje', ids: ['f19-01', 'f19-03'], d: 'La campana lleva la corona de 67 dientes que engrana con el piñón de 41 del cigüeñal: el motor da 1,634 vueltas por cada vuelta del embrague (manual). El buje va estriado al eje de la caja.' }
    ],
    fit: { h: [180, 210], w: [110, 470], t0: [0, 0, 0], t1: [105, 0, 0], cam: [240, 120, 300], min: 120, pad: 40 },
    build: function (H) {
      var THREE = H.THREE;
      var M = { basket: H.std(0xb4b9bf, 0.85, 0.45), gear: H.std(0x8f969e, 0.95, 0.32), boss: H.std(0xa3a9b0, 0.85, 0.4), fric: H.std(0x6e5a42, 0.1, 0.85),
        steel: H.std(0xc4c9cf, 0.95, 0.22), plate: H.std(0xaab0b7, 0.85, 0.38), spring: H.std(0x50555c, 0.9, 0.35), bolt: H.std(0x3f4348, 0.9, 0.4), nut: H.std(0x6c727a, 0.95, 0.3) };
      function X(g, x) { return H.alongX(g, x); }
      // campana con corona de 67 dientes
      var basket = H.piece('basket', 'f19-01');
      H.mesh(basket, X(H.extrude(H.ring(70, 64), 52), 1), M.basket);
      H.mesh(basket, X(H.extrude(H.ring(70, 18), 5), -24), M.basket);
      var gs = new THREE.Shape(), T = 67, rg = 78;
      for (var i = 0; i < T * 2; i++) { var a = i * Math.PI / T, rr = i % 2 ? rg - 2.6 : rg + 1.6; if (i) gs.lineTo(rr * Math.cos(a), rr * Math.sin(a)); else gs.moveTo(rr * Math.cos(a), rr * Math.sin(a)); }
      var gh = new THREE.Path(); gh.absarc(0, 0, 60, 0, Math.PI * 2, true); gs.holes.push(gh);
      H.mesh(basket, X(H.extrude(gs, 9), -31), M.gear);
      for (var k = 0; k < 12; k++) { var b = H.mesh(basket, H.box(40, 4, 8), M.gear); var aa = k * Math.PI / 6; b.position.set(4, 67 * Math.cos(aa), 67 * Math.sin(aa)); b.rotation.x = aa; }   // ranuras (dibujadas como guías)
      // buje estriado
      var boss = H.piece('boss', 'f19-03');
      H.mesh(boss, X(H.extrude(H.ring(46, 14), 50), 2), M.boss);
      for (var j = 0; j < 16; j++) { var sp = H.mesh(boss, H.box(48, 3, 3), M.boss); var ab = j * Math.PI / 8; sp.position.set(2, 47 * Math.cos(ab), 47 * Math.sin(ab)); sp.rotation.x = ab; }
      // discos alternados: fricción (orejetas fuera) y acero (dientes dentro)
      var discs = [], x = -21;
      for (var d = 0; d < NF + NS; d++) {
        var fr = d % 2 === 0, th = fr ? TF : TS, g = H.piece('disc' + d, fr ? 'f19-05' : 'f19-08');
        if (fr) {
          var sh = new THREE.Shape(); sh.absarc(0, 0, 63, 0, Math.PI * 2, false);
          var hh = new THREE.Path(); hh.absarc(0, 0, 50, 0, Math.PI * 2, true); sh.holes.push(hh);
          H.mesh(g, X(H.extrude(sh, th)), M.fric);
          for (var t = 0; t < 12; t++) { var tb = H.mesh(g, H.box(th, 7, 6), M.fric); var at = t * Math.PI / 6; tb.position.set(0, 66 * Math.cos(at), 66 * Math.sin(at)); tb.rotation.x = at; }
        } else {
          H.mesh(g, X(H.extrude(H.ring(61, 49), th)), M.steel);
          for (var u = 0; u < 16; u++) { var tt = H.mesh(g, H.box(th, 3, 3), M.steel); var au = u * Math.PI / 8 + 0.2; tt.position.set(0, 48 * Math.cos(au), 48 * Math.sin(au)); tt.rotation.x = au; }
        }
        g.userData.base.set(x + th / 2, 0, 0); x += th; discs.push(g);
      }
      // plato de presión con torres de los muelles
      var plate = H.piece('plate', 'f19-09'), PX = x + 3.5;
      H.mesh(plate, X(H.extrude(H.ring(60, 22), 7), PX), M.plate);
      var SPR = [0, 1, 2].map(function (k2) { var a2 = k2 * Math.PI * 2 / 3 + 0.5; return [30 * Math.cos(a2), 30 * Math.sin(a2)]; });
      SPR.forEach(function (p) { H.mesh(plate, X(H.extrude(H.ring(9.5, 6), 12), PX + 9), M.plate).position.set(0, p[0], p[1]); });
      var springs = SPR.map(function (p, k3) { var g2 = H.piece('spr' + k3, 'f19-10'); var m2 = H.mesh(g2, H.geo(R1.helixGeo(THREE, 7.5, 1.4, PX + 4, PX + 28, 6, 'x')), M.spring); m2.position.set(0, p[0], p[1]); return g2; });
      var bolts = SPR.map(function (p, k4) {
        var g3 = H.piece('bolt' + k4, 'f19-11');
        var sh2 = H.mesh(g3, H.cyl(3, 34, 16), M.bolt); sh2.rotation.z = Math.PI / 2; sh2.position.set(PX + 12, p[0], p[1]);
        var hd = H.mesh(g3, H.geo(new THREE.CylinderGeometry(7, 7, 4, 20)), M.bolt); hd.rotation.z = Math.PI / 2; hd.position.set(PX + 30, p[0], p[1]);
        return g3;
      });
      // tuerca y arandela cónica en el centro
      var washer = H.piece('washer', 'f19-15'); H.mesh(washer, H.lathe([[11, 0], [19, 0], [19, 1.2], [11, 3.4], [11, 0]]), M.nut).rotation.z = -Math.PI / 2; washer.userData.base.set(PX, 0, 0);
      var nut = H.piece('nut', 'f19-16'); var nm = H.mesh(nut, H.geo(new THREE.CylinderGeometry(15, 15, 10, 6)), M.nut); nm.rotation.z = Math.PI / 2; nut.userData.base.set(PX + 9, 0, 0);
      var nh = H.mesh(nut, X(H.extrude(H.ring(10.2, 0), 10.4)), M.boss);
      return {
        anchors: { 'f19-11': [bolts[0], PX + 32, SPR[0][0], SPR[0][1]], 'f19-10': [springs[1], PX + 18, SPR[1][0] + 8, SPR[1][1]], 'f19-09': [plate, PX, 58, 0], 'f19-05': [discs[NF + NS - 1], 0, 0, 66],
          'f19-08': [discs[NF + NS - 2], 0, 61, 0], 'f19-16': [nut, 0, 15, 0], 'f19-15': [washer, 0, -19, 0], 'f19-03': [boss, 26, -46, 0], 'f19-01': [basket, -31, 0, -78] },
        pose: function (s) {
          var s1 = s(1), s2 = s(2), s3 = s(3), s4 = s(4), s5 = s(5), s6 = s(6);
          bolts.forEach(function (g) { g.position.x += 70 * s1 + 70 * s2 + 60 * s3 + 90 * s4; });
          springs.forEach(function (g) { g.position.x += 60 * s2 + 60 * s3 + 90 * s4; });
          plate.position.x += 60 * s3 + 90 * s4;
          discs.forEach(function (g, i) { g.position.x += (12 + i * 4.2) * s4; });
          nut.position.x += 80 * s5; washer.position.x += 55 * s5;
          basket.position.x -= 110 * s6;
        }
      };
    }
  });
})();
