/* Corte 3D 13: válvula y balancín pieza por pieza (despiece). Piezas: catálogo figs. 1, 4 y 5. Usa js/core/despiecekit.js.
   Reales: Ø de cabeza de la válvula de admisión 33 mm (Yamaha Technical Review y prensa), 16 balancines de dedo,
   pastillas de 1,600 a 2,400 mm en pasos de 0,050 mm (manual) y revisión de holgura cada 40 000 km (manual).
   Manual de servicio 2015 (págs. 2-3 y 2-4): vástago de 5 mm, muelle montado de 35,4 mm, círculo base de la leva de 28,2 mm
   y alzada de leva calculada (35,26 − 28,20 = 7,06 mm), eje de balancines de 8 mm.
   ILUSTRATIVO: el resto de medidas, la forma de las piezas, el trozo de culata y el orden de los pasos. */
(function () {
  'use strict';
  var R1 = window.R1;

  function helix(THREE, r, wire, y0, y1, turns, axis) {
    var pts = [], n = Math.round(turns * 24);
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = t * turns * Math.PI * 2, y = y0 + (y1 - y0) * t;
      pts.push(axis === 'x' ? new THREE.Vector3(y, r * Math.cos(a), r * Math.sin(a)) : new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.round(turns * 40), wire, 8, false);
  }
  R1.helixGeo = helix;

  window.R1_VIEWS.despiece_valvula = R1.despieceView({
    titulo: '13 · Válvula y balancín (despiece)',
    aria: 'Despiece 3D de una válvula de admisión con su guía, retén, muelle, platillo, chavetas, pastilla de reglaje, balancín de dedo, eje de balancines y árbol de levas',
    nota: 'Despiece en 3D de una de las 16 válvulas (una de admisión). Reales: la cabeza de la válvula de admisión (32,90–33,10 mm; la de escape 26,40–26,60 mm), el vástago de 5 mm, el muelle montado de 35,4 mm, el círculo base de la leva (28,2 mm) y el eje de balancines de 8 mm (manual de servicio 2015); los 16 balancines y las pastillas de reglaje de 1,600 a 2,400 mm en pasos de 0,050 mm (manual). Calculado: la alzada de la leva, 35,26 − 28,20 = 7,06 mm. Ilustrativos: las demás medidas, la forma de cada pieza, el trozo de culata dibujado y el orden de los pasos, que sirve para entender las piezas y no es el procedimiento del manual de servicio.',
    parts: [['f05-01', 'Árbol de levas'], ['f04-13', 'Eje de balancines'], ['f04-12', 'Balancín de dedo'], ['f04-11', 'Pastilla de reglaje'], ['f04-07', 'Chavetas'],
      ['f04-05', 'Platillo'], ['f04-03', 'Muelle'], ['f04-09', 'Retén'], ['f04-01', 'Válvula de admisión'], ['f01-02', 'Guía de válvula'], ['f01-01', 'Culata (trozo)']],
    steps: [
      { t: 'Conjunto armado', ids: [], d: 'La leva gira, empuja el balancín de dedo y este abre la válvula; el muelle la vuelve a cerrar. Mueve «Separar» o pulsa «Paso ▶» para ver cada pieza.' },
      { t: 'Paso 1 · Árbol de levas', ids: ['f05-01'], d: 'Gira a la mitad de vueltas que el cigüeñal y lo mueve una cadena por el lado derecho (manual de servicio). Cada leva tiene forma de huevo: la parte saliente sobresale unos 7 mm del círculo base y es la que abre la válvula (calculado con las medidas del manual de servicio).' },
      { t: 'Paso 2 · Eje de balancines', ids: ['f04-13'], d: 'Un eje por fila de válvulas (4 en el motor, catálogo). Los balancines de dedo pivotan sobre él.' },
      { t: 'Paso 3 · Balancín de dedo', ids: ['f04-12'], d: 'Uno por válvula: 16 en total (manual). Hace de palanca entre la leva y la válvula; en la R1 lleva recubrimiento DLC (Yamaha). Es más ligero que un empujador de cazoleta y permite levas más agresivas.' },
      { t: 'Paso 4 · Pastilla de reglaje', ids: ['f04-11'], d: 'Un disco calibrado sobre el vástago: su grosor fija la holgura de la válvula. Hay 17 medidas, de 1,600 a 2,400 mm en pasos de 0,050 mm, y la holgura se revisa cada 40 000 km (manual). En frío debe estar entre 0,09 y 0,17 mm en admisión y entre 0,18 y 0,23 mm en escape (manual de servicio).' },
      { t: 'Paso 5 · Chavetas (semiconos)', ids: ['f04-07'], d: 'Dos medias cuñas encajan en la ranura del vástago y sujetan el platillo. El muelle las aprieta: cuanto más empuja, más fuerte agarran.' },
      { t: 'Paso 6 · Platillo', ids: ['f04-05'], d: 'El tope de arriba del muelle. Transmite la fuerza del muelle al vástago a través de las chavetas.' },
      { t: 'Paso 7 · Muelle', ids: ['f04-03'], d: 'Cierra la válvula cuando la leva deja de empujar. El de admisión mide 40,67 mm suelto y 35,4 mm montado, apretado con 171–197 N (manual de servicio). Si fuese débil, a muchas vueltas la válvula no llegaría a cerrar a tiempo.' },
      { t: 'Paso 8 · Retén de vástago', ids: ['f04-09'], d: 'Un pequeño sello de goma sobre la guía: deja pasar solo la película de aceite justa y evita que el aceite baje a la cámara y se queme.' },
      { t: 'Paso 9 · Válvula de admisión', ids: ['f04-01'], d: 'De titanio en la R1 (fichas de Yamaha), con 33 mm de cabeza. Al bajar abre el paso de la mezcla; al subir cierra contra su asiento en la culata.' }
    ],
    fit: { h: [160, 280], w: [100, 150], t0: [-12, 72, 0], t1: [-12, 78, 0], cam: [230, 150, 300], min: 90, pad: 30 },
    build: function (H) {
      var THREE = H.THREE;
      var M = { head: H.std(0x9aa1a9, 0.6, 0.55, 0.22), guide: H.std(0xb08a5a, 0.8, 0.4), valve: H.std(0xb7b4aa, 0.85, 0.3), seal: H.std(0x2a2b2e, 0, 0.8),
        spring: H.std(0x6b7078, 0.9, 0.35), ret: H.std(0xa9b0b8, 0.9, 0.3), cot: H.std(0x5a6068, 0.9, 0.35), shim: H.std(0xc9ced4, 0.95, 0.2),
        fol: H.std(0x34373c, 0.8, 0.3), shaft: H.std(0x8f969e, 0.9, 0.3), cam: H.std(0x7f868e, 0.95, 0.28) };
      function alongY(g) { g.rotateX(-Math.PI / 2); return g; }
      // trozo de culata (semitransparente) y guía
      var head = H.piece('head', 'f01-01'); var hb = H.mesh(head, H.box(96, 66, 52), M.head); hb.position.set(-8, 30, 0);
      var guide = H.piece('guide', 'f01-02'); var gm = H.mesh(guide, alongY(H.extrude(H.ring(5.6, 2.55), 40)), M.guide); gm.position.y = 42;
      // válvula
      var valve = H.piece('valve', 'f04-01');
      H.mesh(valve, H.lathe([[0.01, 0], [16.5, 0], [16.5, 1.2], [15.5, 2.4], [8, 6.5], [4, 11], [2.49, 17], [2.49, 92], [2.05, 92.6], [2.05, 95.4], [2.49, 96], [2.49, 104], [0.01, 104]]), M.valve);
      // retén, muelle, platillo, chavetas, pastilla
      var seal = H.piece('seal', 'f04-09'); H.mesh(seal, H.lathe([[2.8, 60], [6.6, 60], [6.6, 66], [4.5, 68], [2.8, 68], [2.8, 60]]), M.seal);
      var spring = H.piece('spring', 'f04-03'); H.mesh(spring, H.geo(helix(THREE, 11.5, 1.6, 57.1, 92.5, 7)), M.spring);
      var ret = H.piece('ret', 'f04-05'); H.mesh(ret, H.lathe([[3.4, 93], [12.8, 93], [13.2, 94.6], [9.5, 99], [3.6, 99], [3.4, 93]]), M.ret);
      var cots = [0, Math.PI].map(function (a, i) {
        var g = H.piece('cot' + i, 'f04-07'); H.mesh(g, H.lathe([[2.3, 92.4], [3.3, 92.4], [4.1, 99], [2.3, 99], [2.3, 92.4]], a + 0.12, Math.PI - 0.24, 16), M.cot);
        g.userData.dir = a; return g;
      });
      var shim = H.piece('shim', 'f04-11'); var sm = H.mesh(shim, H.cyl(5, 2, 32), M.shim); sm.position.y = 105;
      // balancín de dedo, eje y árbol de levas
      var fs = new THREE.Shape();
      fs.moveTo(-34, 118); fs.absarc(-34, 112, 7.5, Math.PI / 2, Math.PI * 1.5, false); fs.lineTo(-20, 104.5); fs.lineTo(-2, 105); fs.quadraticCurveTo(6, 106, 5, 110);
      fs.lineTo(-6, 112.5); fs.quadraticCurveTo(-14, 121, -22, 117.5); fs.lineTo(-34, 118);
      var hole = new THREE.Path(); hole.absarc(-34, 112, 4.05, 0, Math.PI * 2, true); fs.holes.push(hole);
      var fol = H.piece('fol', 'f04-12'); H.mesh(fol, H.extrude(fs, 10, true), M.fol);
      var rsh = H.piece('rsh', 'f04-13'); var rm = H.mesh(rsh, H.cyl(4, 44, 24), M.shaft); rm.rotation.x = Math.PI / 2; rm.position.set(-34, 112, 0);
      var cam = H.piece('cam', 'f05-01');
      var lobe = new THREE.Shape();
      for (var i = 0; i <= 64; i++) { var a = i / 64 * Math.PI * 2, c = Math.max(0, Math.cos(a)), r = 14.1 + 7.06 * c * c * c; var x = r * Math.cos(a + Math.PI / 2), y = r * Math.sin(a + Math.PI / 2); if (i) lobe.lineTo(x, y); else lobe.moveTo(x, y); }
      var lm = H.mesh(cam, H.extrude(lobe, 14, true), M.cam); lm.position.set(-14, 133.6, 0);
      var cs = H.mesh(cam, H.cyl(10, 70, 32), M.cam); cs.rotation.x = Math.PI / 2; cs.position.set(-14, 133.6, 0);
      return {
        anchors: { 'f05-01': [cam, -14, 154, 0], 'f04-13': [rsh, -34, 112, 22], 'f04-12': [fol, -16, 104, 5], 'f04-11': [shim, 5, 106, 0], 'f04-07': [cots[0], 4, 96, 0],
          'f04-05': [ret, 13, 95, 0], 'f04-03': [spring, 12, 78, 0], 'f04-09': [seal, 6.6, 64, 0], 'f04-01': [valve, 16, 1, 0], 'f01-02': [guide, 5.6, 30, 0], 'f01-01': [head, -56, 50, 26] },
        pose: function (s) {
          var s1 = s(1), s2 = s(2), s3 = s(3), s4 = s(4), s5 = s(5), s6 = s(6), s7 = s(7), s8 = s(8), s9 = s(9);
          cam.position.y += 80 * s1;
          rsh.position.z += 80 * s2;
          fol.position.y += 34 * s3; fol.position.x -= 40 * s3;
          shim.position.y += 52 * s4 + 18 * s5;
          cots.forEach(function (g) { var d = g.userData.dir; g.position.x += Math.cos(d) * 18 * s5; g.position.z -= Math.sin(d) * 18 * s5; g.position.y += 28 * s5; });
          ret.position.y += 50 * s6;
          spring.position.y += 18 * s7; spring.position.x += 42 * s7;
          seal.position.y += 14 * s8; seal.position.x -= 26 * s8;
          valve.position.y -= 70 * s9;
        }
      };
    }
  });
})();
