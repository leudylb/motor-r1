/* Corte 3D 15: bomba de agua pieza por pieza (despiece). Piezas: catálogo fig. 6. Usa js/core/despiecekit.js.
   Real: las piezas y su cantidad (catálogo), refrigerante 2,25 L en el circuito (manual del propietario).
   ILUSTRATIVO: medidas, forma de las piezas (rodete, caracol) y orden de los pasos. */
(function () {
  'use strict';
  var R1 = window.R1;

  window.R1_VIEWS.despiece_bomba = R1.despieceView({
    titulo: '15 · Bomba de agua (despiece)',
    aria: 'Despiece 3D de la bomba de agua: carcasa, tapa, junta tórica, eje con el rodete, sello mecánico, retén de aceite, rodamiento y circlip',
    nota: 'Despiece en 3D de la bomba de agua. Las piezas son las del catálogo (fig. 6). Ilustrativos: las medidas, la forma del rodete y del caracol y el orden de los pasos, que sirve para entender las piezas y no es el procedimiento del manual de servicio.',
    parts: [['f06-03', 'Tapa'], ['f06-08', 'Junta tórica'], ['f06-02', 'Eje con rodete'], ['f06-07', 'Sello mecánico'], ['f06-06', 'Retén de aceite'],
      ['f06-11', 'Circlip'], ['f06-05', 'Rodamiento'], ['f06-04', 'Carcasa']],
    steps: [
      { t: 'Bomba armada', ids: [], d: 'El rodete gira dentro del caracol y empuja el refrigerante hacia los cilindros; sale caliente y vuelve frío del radiador (2,25 L en el circuito, manual). Mueve «Separar» o pulsa «Paso ▶».' },
      { t: 'Paso 1 · Tapa', ids: ['f06-03'], d: 'Cierra el caracol y lleva la boquilla por donde entra el refrigerante que vuelve del radiador.' },
      { t: 'Paso 2 · Junta tórica', ids: ['f06-08'], d: 'Un anillo de goma entre la tapa y la carcasa: impide que el refrigerante gotee por la unión.' },
      { t: 'Paso 3 · Eje con rodete', ids: ['f06-02'], d: 'El rodete es una rueda de paletas: al girar lanza el líquido hacia fuera y el caracol lo conduce a la salida. El catálogo lo vende junto con su eje.' },
      { t: 'Paso 4 · Sello mecánico', ids: ['f06-07'], d: 'Separa el lado del refrigerante del lado del aceite mientras el eje gira.' },
      { t: 'Paso 5 · Retén de aceite', ids: ['f06-06'], d: 'El otro sello: impide que el aceite del motor llegue hasta el sello mecánico.' },
      { t: 'Paso 6 · Circlip', ids: ['f06-11'], d: 'Un anillo elástico que fija el rodamiento en su alojamiento.' },
      { t: 'Paso 7 · Rodamiento', ids: ['f06-05'], d: 'Sostiene el eje para que gire suave y centrado.' }
    ],
    fit: { h: [90, 190], w: [90, 290], t0: [0, 0, 0], t1: [10, 30, 0], cam: [170, 90, 210], min: 70, pad: 25 },
    build: function (H) {
      var THREE = H.THREE;
      var M = { house: H.std(0xa3a9b0, 0.8, 0.5), cover: H.std(0x9097a0, 0.8, 0.45), oring: H.std(0x1d1e20, 0, 0.8), shaft: H.std(0xc4c9cf, 0.95, 0.22), imp: H.std(0x3b3f45, 0.2, 0.55),
        seal: H.std(0xb08a5a, 0.6, 0.4), lip: H.std(0x2a2b2e, 0, 0.8), brg: H.std(0xbfc4ca, 0.95, 0.2), clip: H.std(0x6c727a, 0.9, 0.35) };
      function X(g, x) { return H.alongX(g, x); }
      // carcasa con caracol (abierta hacia +X) y boquilla de salida
      var house = H.piece('house', 'f06-04');
      H.mesh(house, X(H.extrude(H.ring(36, 30), 24), -12), M.house);
      var vol = H.mesh(house, X(H.extrude(H.ring(28, 22), 24), -12), M.house); vol.position.set(0, -10, -12);
      H.mesh(house, X(H.extrude(H.ring(36, 9), 5), -26), M.house);
      H.mesh(house, X(H.extrude(H.ring(16, 7), 30), -42), M.house);
      var nip = H.mesh(house, H.cyl(7, 30, 24), M.house); nip.position.set(-8, 0, 44); nip.rotation.x = Math.PI / 2;
      // tapa con boquilla de entrada y pernos
      var cover = H.piece('cover', 'f06-03');
      H.mesh(cover, X(H.extrude(H.ring(37, 0), 6), 3), M.cover);
      var inl = H.mesh(cover, H.cyl(8, 26, 24), M.cover); inl.rotation.z = Math.PI / 2; inl.position.set(18, 0, 0);
      for (var k = 0; k < 3; k++) { var a = k * Math.PI * 2 / 3 + 0.4, bh = H.mesh(cover, H.geo(new THREE.CylinderGeometry(4.5, 4.5, 4, 6)), M.clip); bh.rotation.z = Math.PI / 2; bh.position.set(8, 31 * Math.cos(a), 31 * Math.sin(a)); }
      // junta tórica
      var oring = H.piece('oring', 'f06-08'); var om = H.mesh(oring, H.geo(new THREE.TorusGeometry(33, 1.3, 10, 64)), M.oring); om.rotation.y = Math.PI / 2; oring.userData.base.set(0.5, 0, 0);
      // eje con rodete
      var shaft = H.piece('shaft', 'f06-02');
      var sm = H.mesh(shaft, H.cyl(5, 70, 24), M.shaft); sm.rotation.z = Math.PI / 2; sm.position.x = -30;
      H.mesh(shaft, X(H.extrude(H.ring(25, 5), 3), -8), M.imp);
      for (var v = 0; v < 8; v++) {
        var vs = new THREE.Shape(); vs.moveTo(6, -1); vs.quadraticCurveTo(16, 4, 24, 1); vs.lineTo(24, -1.5); vs.quadraticCurveTo(16, 1.5, 6, -3); vs.lineTo(6, -1);
        var vm = H.mesh(shaft, X(H.extrude(vs, 9), -2), M.imp); vm.rotation.x = v * Math.PI / 4;
      }
      // sellos, rodamiento y circlip a lo largo del eje
      var seal = H.piece('seal', 'f06-07'); H.mesh(seal, X(H.extrude(H.ring(12, 5.2), 6), -14), M.seal);
      var lip = H.piece('lip', 'f06-06'); H.mesh(lip, X(H.extrude(H.ring(11, 5.2), 5), -23), M.lip);
      var brg = H.piece('brg', 'f06-05');
      H.mesh(brg, X(H.extrude(H.ring(15, 12.5), 10), -33), M.brg); H.mesh(brg, X(H.extrude(H.ring(8, 5.2), 10), -33), M.brg);
      for (var b = 0; b < 9; b++) { var ab = b * Math.PI * 2 / 9, ball = H.mesh(brg, H.geo(new THREE.SphereGeometry(2.3, 12, 8)), M.brg); ball.position.set(-33, 10.2 * Math.cos(ab), 10.2 * Math.sin(ab)); }
      var clip = H.piece('clip', 'f06-11'); var cm = H.mesh(clip, H.geo(new THREE.TorusGeometry(15.2, 0.9, 8, 40, Math.PI * 2 - 0.6)), M.clip); cm.rotation.y = Math.PI / 2; clip.userData.base.set(-40, 0, 0);
      return {
        anchors: { 'f06-03': [cover, 30, 0, 0], 'f06-08': [oring, 0, 33, 0], 'f06-02': [shaft, -8, 25, 0], 'f06-07': [seal, -14, 12, 0], 'f06-06': [lip, -23, -11, 0],
          'f06-11': [clip, 0, 15, 0], 'f06-05': [brg, -33, 15, 0], 'f06-04': [house, -12, -36, 0] },
        pose: function (s) {
          var s1 = s(1), s2 = s(2), s3 = s(3), s4 = s(4), s5 = s(5), s6 = s(6), s7 = s(7);
          cover.position.x += 120 * s1;
          oring.position.x += 80 * s2;
          shaft.position.x += 60 * s3; shaft.position.y += 70 * s3;
          seal.position.x += 42 * s4;
          lip.position.x += 22 * s5; lip.position.y -= 34 * s5;
          clip.position.x -= 30 * s6;
          brg.position.x -= 62 * s7;
        }
      };
    }
  });
})();
