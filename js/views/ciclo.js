/* Corte 2D: un cilindro y los 4 tiempos. Calibre (79,0 mm) y carrera (50,9 mm) a escala real;
   largo de biela y alzada/tiempos de válvula ILUSTRATIVOS (no publicados para 2015-2019). */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, K = R1.K, rad = R1.rad, deg = R1.deg;
  var S = 120 / K.BORE;            // unidades SVG por mm (pistón de 79 mm = 120 unidades)
  var AX = 360, CY = 560, R = K.R * S, L = K.L * S, SEAT = 346, CAMY = 222;
  var CYL = 1;                     // cilindro mostrado

  window.R1_VIEWS.ciclo = {
    titulo: '1 · Un cilindro, 4 tiempos',
    fase: 1,
    crank: true,
    viewBox: '0 100 720 680',
    viewBoxCompact: '196 100 330 680',
    aria: 'Corte de un cilindro con pistón, biela, cigüeñal, válvulas y árboles de levas en movimiento',
    nota: 'Calibre y carrera a escala real (manual del propietario). El largo de la biela y los tiempos de apertura de válvulas son ilustrativos: Yamaha no los publica para 2015-2019. Cada cilindro real tiene 2 válvulas de admisión y 2 de escape; aquí se ve una de cada.',
    partes: ['f01-01', 'f01-19', 'f01-20', 'f01-21', 'f02-01', 'f03-01', 'f03-02', 'f03-04', 'f03-10', 'f03-11', 'f03-12', 'f04-01', 'f04-02', 'f04-03', 'f04-11', 'f04-12', 'f04-13', 'f05-01', 'f05-02', 'f16-01', 'f16-04'],
    build: function (svg, api) {
      var A = api.state, g;
      // cárter
      g = G(svg, 'f16-01'); rc(g, 240, 520, 240, 150, 'f-case s', 12); rc(g, 262, 520, 196, 136, 'f-void s', 8); rc(g, 262, 640, 196, 16, 'oil');
      // cilindro con camisas de agua (el bloque es una sola pieza: fig. 2 ref. 1)
      g = G(svg, 'f02-01'); rc(g, AX - 92, 352, 32, 168, 'f-block s'); rc(g, AX + 60, 352, 32, 168, 'f-block s');
      rc(g, AX - 86, 364, 16, 140, 'water s', 3); rc(g, AX + 70, 364, 16, 140, 'water s', 3);
      // junta de culata
      g = G(svg, 'f01-20'); rc(g, AX - 92, 349, 184, 4, 'f-steel s');
      // culata con conductos de admisión (izq.) y escape (der.)
      g = G(svg, 'f01-01'); rc(g, AX - 92, 290, 184, 59, 'f-head s');
      [-32, 32].forEach(function (dx) { rc(g, AX + dx - 4, 290, 8, 50, 'f-void'); });
      el('path', { d: 'M' + (AX - 92) + ' 316C' + (AX - 62) + ' 316 ' + (AX - 38) + ' 322 ' + (AX - 32) + ' 342', class: 'port' }, g);
      el('path', { d: 'M' + (AX + 92) + ' 316C' + (AX + 62) + ' 316 ' + (AX + 38) + ' 322 ' + (AX + 32) + ' 342', class: 'port' }, g);
      A.tIn = el('path', { d: 'M' + (AX - 92) + ' 316C' + (AX - 62) + ' 316 ' + (AX - 38) + ' 322 ' + (AX - 32) + ' 342', class: 'nopt', fill: 'none', stroke: 'rgba(59,143,230,.75)', 'stroke-width': 22, opacity: 0 }, svg);
      A.tEx = el('path', { d: 'M' + (AX + 92) + ' 316C' + (AX + 62) + ' 316 ' + (AX + 38) + ' 322 ' + (AX + 32) + ' 342', class: 'nopt', fill: 'none', stroke: 'rgba(240,120,50,.7)', 'stroke-width': 22, opacity: 0 }, svg);
      var tIn = el('text', { x: AX - 64, y: 302, class: 'svgnote', 'text-anchor': 'middle' }, svg); tIn.textContent = '← admisión';
      var tEx = el('text', { x: AX + 64, y: 302, class: 'svgnote', 'text-anchor': 'middle' }, svg); tEx.textContent = 'escape →';
      // gas en la cámara
      A.gas = el('polygon', { points: '0,0', class: 'nopt' }, svg);
      // tapa de culata (contorno)
      g = G(svg, 'f01-21'); el('path', { d: 'M' + (AX - 100) + ' 290V188Q' + (AX - 100) + ' 176 ' + (AX - 88) + ' 176H' + (AX + 88) + 'Q' + (AX + 100) + ' 176 ' + (AX + 100) + ' 188V290', fill: 'none', stroke: 'var(--stroke)', 'stroke-width': 3 }, g);
      el('line', { x1: AX, y1: 300, x2: AX, y2: 520, class: 'axis' }, svg);
      // rociador de aceite bajo el pistón
      A.oil = G(svg, 'f16-04');
      el('path', { d: 'M' + (AX + 36) + ' 520L' + (AX + 48) + ' 520L' + (AX + 45) + ' 510L' + (AX + 39) + ' 510Z', class: 'f-steel s' }, A.oil);
      A.spray = [0, 1, 2].map(function (i) { return el('line', { x1: AX + 42, y1: 508, x2: AX + 42 + (i - 1) * 6, y2: 480, stroke: '#d89b1d', 'stroke-width': 2.2, 'stroke-dasharray': '3 5', 'stroke-linecap': 'round' }, A.oil); });
      // bujía
      g = G(svg, 'f01-19'); var PX = AX + 2.5;
      rc(g, PX - 2.5, 190, 5, 12, 'f-steel s'); rc(g, PX - 4.5, 201, 9, 90, 'f-ceramic s', 2); rc(g, PX - 6.5, 290, 13, 54, 'f-steel s');
      [298, 308, 318].forEach(function (y) { el('line', { x1: PX - 6.5, y1: y, x2: PX + 6.5, y2: y, stroke: 'var(--stroke)', 'stroke-width': .8 }, g); });
      // bola de fuego de la combustión (forma y tamaño ILUSTRATIVOS)
      A.boom = el('g', { class: 'nopt', opacity: 0 }, svg);
      A.boomO = ci(A.boom, PX, 330, 20, ''); A.boomO.setAttribute('fill', 'rgba(255,110,30,.55)');
      A.boomI = ci(A.boom, PX, 330, 10, ''); A.boomI.setAttribute('fill', 'rgba(255,230,120,.9)');
      A.spark = el('g', { class: 'nopt', opacity: 0 }, svg);
      var sp = ci(A.spark, PX, 350, 7, ''); sp.setAttribute('fill', 'rgba(255,225,80,.9)');
      for (var k = 0; k < 8; k++) { var an = k * Math.PI / 4; el('line', { x1: PX + Math.cos(an) * 6, y1: 350 + Math.sin(an) * 6, x2: PX + Math.cos(an) * 13, y2: 350 + Math.sin(an) * 13, stroke: '#f5c400', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, A.spark); }
      // levas, balancines, pastillas, muelles y válvulas
      var H = 6.4, camD = '';
      for (var a = -180; a <= 180; a += 3) { var r = 16 + H * (Math.abs(a) < 60 ? .5 + .5 * Math.cos(Math.PI * a / 60) : 0); camD += (a === -180 ? 'M' : 'L') + (r * Math.sin(rad(a))).toFixed(2) + ' ' + (r * Math.cos(rad(a))).toFixed(2); }
      camD += 'Z';
      A.sides = [{ n: 'in', sd: -1, cam: 'f05-01', valve: 'f04-01', hw: 25, fill: 'f-ti' }, { n: 'ex', sd: 1, cam: 'f05-02', valve: 'f04-02', hw: 20, fill: 'f-steel' }];
      A.sides.forEach(function (s) {
        s.vx = AX + s.sd * 32; s.cx = AX + s.sd * 55; s.px = AX + s.sd * 80;
        s.camG = G(svg, s.cam); el('path', { d: camD, class: 'f-alu2 s' }, s.camG); ci(s.camG, 0, 0, 5, 'f-void s');
        s.spr = el('polyline', { class: 'spring part', 'data-part': 'f04-03' }, svg);
        s.val = G(svg, s.valve);
        rc(s.val, s.vx - 2.5, 265, 5, 75, 'f-steel s');
        el('polygon', { points: [s.vx - s.hw, SEAT, s.vx + s.hw, SEAT, s.vx + s.hw * .32, SEAT - 6, s.vx - s.hw * .32, SEAT - 6].join(' '), class: s.fill + ' s' }, s.val);
        rc(s.val, s.vx - 7, 271, 14, 3.5, 'f-steel s');
        s.fol = G(svg, 'f04-12');
        rc(s.fol, s.sd < 0 ? AX - 88 : AX + 14, 238, 74, 24, 'f-rocker s', 5);
        var pad = G(s.fol, 'f04-11'); rc(pad, s.vx - 6, 262, 12, 3.5, 'f-bearing s');
        var sh = G(svg, 'f04-13'); ci(sh, s.px, 250, 4.6, 'f-void s');
      });
      // cigüeñal
      A.crank = el('g', {}, svg);
      g = G(A.crank, 'f03-01');
      var cw = '', aa;
      for (aa = 110; aa <= 250; aa += 10) cw += (aa === 110 ? 'M' : 'L') + (50 * Math.sin(rad(aa))).toFixed(1) + ' ' + (-50 * Math.cos(rad(aa))).toFixed(1);
      for (aa = 250; aa >= 110; aa -= 10) cw += 'L' + (18 * Math.sin(rad(aa))).toFixed(1) + ' ' + (-18 * Math.cos(rad(aa))).toFixed(1);
      el('path', { d: cw + 'Z', class: 'f-alu2 s' }, g);
      el('line', { x1: 0, y1: 0, x2: 0, y2: -R, stroke: 'var(--stroke)', 'stroke-width': 32, 'stroke-linecap': 'round' }, g);
      el('line', { x1: 0, y1: 0, x2: 0, y2: -R, stroke: 'var(--steel)', 'stroke-width': 30, 'stroke-linecap': 'round' }, g);
      ci(g, 0, 0, 16, 'f-steel s'); ci(g, 0, 0, 4.5, 'f-void s');
      // pistón, aros, biela, cojinete, bulón
      A.pis = el('g', {}, svg);
      g = G(A.pis, 'f03-10');
      rc(g, -60, -34, 120, 46, 'f-alu s', 3); rc(g, -50, -12, 100, 26, 'f-void');
      rc(g, -50, -10, 24, 22, 'f-alu s'); rc(g, 26, -10, 24, 22, 'f-alu s');
      g = G(A.pis, 'f03-11'); [-29, -23, -17].forEach(function (y) { rc(g, -62, y, 8, 3.4, 'f-ring'); rc(g, 54, y, 8, 3.4, 'f-ring'); });
      A.rod = G(svg, 'f03-02');
      el('polygon', { points: '-5.5,8 5.5,8 9,' + (L - 14) + ' -9,' + (L - 14), class: 'f-ti s' }, A.rod); ci(A.rod, 0, 0, 11, 'f-ti s');
      A.big = el('g', {}, svg);
      g = G(A.big, 'f03-02'); ci(g, 0, 0, 23, 'f-ti s');
      [-1, 1].forEach(function (sg) { rc(g, sg * 19 - 2.2, -9, 4.4, 19, 'f-steel s'); });
      g = G(A.big, 'f03-04'); ci(g, 0, 0, 17.5, 'f-bearing s');
      A.cp = el('g', { class: 'nopt' }, svg); ci(A.cp, 0, 0, 14, 'f-steel s');
      A.pin = G(svg, 'f03-12'); ci(A.pin, 0, 0, 7, 'f-steel s'); ci(A.pin, 0, 0, 3.2, 'f-void');
      api.illus(AX + 160, CY + 100, 'Biela: largo ILUSTRATIVO', 'end');
      // cota de carrera (real)
      var cx = AX - 112;
      el('path', { d: 'M' + cx + ' ' + (SEAT + 12) + 'V' + (SEAT + 12 + 2 * R), stroke: 'var(--accent)', 'stroke-width': 1.2, fill: 'none' }, svg);
      [SEAT + 12, SEAT + 12 + 2 * R].forEach(function (y) { el('line', { x1: cx - 5, y1: y, x2: cx + 5, y2: y, stroke: 'var(--accent)', 'stroke-width': 1.2 }, svg); });
      // línea de tiempo de 720°
      var x0 = 200, kx = 320 / 720, ty = 712;
      A.tl = { x0: x0, k: kx };
      K.STAGES.forEach(function (s, i) {
        var r = rc(svg, x0 + i * 180 * kx, ty, 180 * kx, 22, ''); r.setAttribute('fill', 'var(' + s.c + ')'); r.setAttribute('opacity', .85);
        var t = el('text', { x: x0 + (i * 180 + 90) * kx, y: ty + 15.5, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#0c1520' }, svg); t.textContent = s.k;
      });
      for (var d = 0; d <= 720; d += 90) { var tt = el('text', { x: x0 + d * kx, y: ty + 38, 'text-anchor': 'middle', class: 'svgnote' }, svg); tt.textContent = d + '°'; }
      A.mark = el('path', { d: 'M0 ' + (ty - 6) + 'V' + (ty + 28), stroke: 'var(--ink)', 'stroke-width': 2.5 }, svg);
      A.stageTxt = el('text', { x: 360, y: ty - 12, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      var st = A.st = { pinY: 386, px: AX, py: CY - R, th: 0, liftIn: 0, liftEx: 0 };
      api.labels([
        { id: 'f05-01', side: 'L', x: 196, y: 140, text: 'Árbol de levas\n(lado admisión)', anchor: function () { return [AX - 72, CAMY - 6]; } },
        { id: 'f04-12', side: 'L', x: 196, y: 184, text: 'Balancín de dedo\n(finger follower)', anchor: function () { return [AX - 84, 246]; } },
        { id: 'f04-11', side: 'L', x: 196, y: 228, text: 'Pastilla de reglaje', anchor: function () { return [AX - 39, 264]; } },
        { id: 'f04-13', side: 'L', x: 196, y: 258, text: 'Eje de balancines', anchor: function () { return [AX - 80, 250]; } },
        { id: 'f04-03', side: 'L', x: 196, y: 290, text: 'Muelle de válvula', anchor: function () { return [AX - 39.5, 284]; } },
        { id: 'f04-01', side: 'L', x: 196, y: 330, text: 'Válvula de admisión\n(Ø 33 mm)', anchor: function () { return [AX - 55, SEAT + 1 + st.liftIn]; } },
        { id: 'f02-01', side: 'L', x: 196, y: 420, text: 'Cilindro y camisa\nde agua', anchor: function () { return [AX - 80, 430]; } },
        { id: 'f16-01', side: 'L', x: 196, y: 548, text: 'Cárter', anchor: function () { return [242, 566]; } },
        { id: 'f03-01', side: 'L', x: 196, y: 600, text: 'Cigüeñal\n(crossplane)', anchor: function () { return [AX - 16, CY + 2]; } },
        { id: 'f05-02', side: 'R', x: 524, y: 140, text: 'Árbol de levas\n(lado escape)', anchor: function () { return [AX + 72, CAMY - 6]; } },
        { id: 'f01-21', side: 'R', x: 524, y: 184, text: 'Tapa de culata', anchor: function () { return [AX + 100, 200]; } },
        { id: 'f01-19', side: 'R', x: 524, y: 218, text: 'Bujía NGK LMAR9E-J', anchor: function () { return [AX + 7, 240]; } },
        { id: 'f01-01', side: 'R', x: 524, y: 252, text: 'Culata', anchor: function () { return [AX + 90, 300]; } },
        { id: 'f04-02', side: 'R', x: 524, y: 290, text: 'Válvula de escape\n(Ø 26,5 mm)', anchor: function () { return [AX + 50, SEAT + 1 + st.liftEx]; } },
        { id: 'f01-20', side: 'R', x: 524, y: 334, text: 'Junta de culata', anchor: function () { return [AX + 90, 351]; } },
        { id: 'f03-10', side: 'R', x: 524, y: 384, text: 'Pistón\n(aluminio forjado)', anchor: function () { return [AX + 58, st.pinY - 26]; } },
        { id: 'f03-11', side: 'R', x: 524, y: 428, text: 'Aros del pistón', anchor: function () { return [AX + 61, st.pinY - 23]; } },
        { id: 'f03-12', side: 'R', x: 524, y: 460, text: 'Bulón', anchor: function () { return [AX + 6, st.pinY]; } },
        { id: 'f16-04', side: 'R', x: 524, y: 500, text: 'Rociador de aceite\n(enfría el pistón)', anchor: function () { return [AX + 42, 512]; } },
        { id: 'f03-02', side: 'R', x: 524, y: 560, text: 'Biela', anchor: function () { return [(AX + st.px) / 2 + 5, (st.pinY + st.py) / 2]; } },
        { id: 'f03-04', side: 'R', x: 524, y: 610, text: 'Casquillo de biela', anchor: function () { return [st.px + 17, st.py + 10]; } }
      ]);
      var tc = el('text', { x: cx - 8, y: SEAT + 12 + R, 'text-anchor': 'end', class: 'svgnote' }, svg); tc.textContent = 'carrera 50,9 mm';
    },
    update: function (phi, api) {
      var A = api.state, st = A.st;
      var al = K.local(phi, CYL), th = rad(al % 360);
      var px = AX + R * Math.sin(th), py = CY - R * Math.cos(th);
      var pinY = py - Math.sqrt(L * L - (AX - px) * (AX - px));
      st.pinY = pinY; st.px = px; st.py = py; st.th = th;
      A.crank.setAttribute('transform', 'translate(' + AX + ' ' + CY + ') rotate(' + (al % 360).toFixed(2) + ')');
      A.pis.setAttribute('transform', 'translate(' + AX + ' ' + pinY.toFixed(2) + ')');
      var beta = deg(Math.atan2(-(px - AX) / L, (py - pinY) / L));
      A.rod.setAttribute('transform', 'translate(' + AX + ' ' + pinY.toFixed(2) + ') rotate(' + beta.toFixed(2) + ')');
      A.big.setAttribute('transform', 'translate(' + px.toFixed(2) + ' ' + py.toFixed(2) + ') rotate(' + beta.toFixed(2) + ')');
      A.cp.setAttribute('transform', 'translate(' + px.toFixed(2) + ' ' + py.toFixed(2) + ')');
      A.pin.setAttribute('transform', 'translate(' + AX + ' ' + pinY.toFixed(2) + ')');
      var crown = pinY - 34;
      A.gas.setAttribute('points', (AX - 60) + ',' + SEAT + ' ' + (AX + 60) + ',' + SEAT + ' ' + (AX + 60) + ',' + crown.toFixed(2) + ' ' + (AX - 60) + ',' + crown.toFixed(2));
      A.gas.setAttribute('fill', K.gasColor(al));
      A.sides.forEach(function (s) {
        var b = K.lift(al, s.n), mid = K.VALVE[s.n].mid, d = R1.wrap(al - mid + 360) - 360;
        var ang = Math.atan2(6.4 * b, 25), lift = 48 * Math.tan(ang);
        s.lift = lift; s.b = b;
        s.camG.setAttribute('transform', 'translate(' + s.cx + ' ' + CAMY + ') rotate(' + (d / 2).toFixed(2) + ')');
        s.fol.setAttribute('transform', 'rotate(' + (-s.sd * deg(ang)).toFixed(3) + ' ' + s.px + ' 250)');
        s.val.setAttribute('transform', 'translate(0 ' + lift.toFixed(2) + ')');
        var top = 274.5 + lift, pts = [], N = 7;
        for (var i = 0; i <= 2 * N; i++) pts.push((s.vx + (i % 2 ? 7.5 : -7.5) * (i === 0 || i === 2 * N ? 0 : 1)).toFixed(1) + ',' + (top + (290 - top) * i / (2 * N)).toFixed(1));
        s.spr.setAttribute('points', pts.join(' '));
      });
      st.liftIn = A.sides[0].lift; st.liftEx = A.sides[1].lift;
      A.tIn.setAttribute('opacity', Math.min(1, A.sides[0].b * 1.6).toFixed(2));
      A.tEx.setAttribute('opacity', Math.min(1, A.sides[1].b * 1.6).toFixed(2));
      var aa = al >= 360 ? al - 720 : al, spk = (aa >= -12 && aa <= 8) ? 1 - Math.abs(aa + 2) / 14 : 0;
      A.spark.setAttribute('opacity', Math.max(0, spk).toFixed(2));
      var bk = (aa >= 0 && aa <= 50) ? (aa < 6 ? aa / 6 : 1 - (aa - 6) / 44) : 0, bcy = (SEAT + crown) / 2;
      A.boom.setAttribute('opacity', bk.toFixed(2));
      A.boomO.setAttribute('cy', bcy.toFixed(1)); A.boomI.setAttribute('cy', bcy.toFixed(1));
      A.boomO.setAttribute('r', Math.max(0, Math.min(58, 18 + aa * 1.1)).toFixed(1)); A.boomI.setAttribute('r', Math.max(0, Math.min(36, 8 + aa * 0.7)).toFixed(1));
      A.spray.forEach(function (l, i) { l.setAttribute('y2', (pinY + 14).toFixed(1)); l.setAttribute('stroke-dashoffset', (-(al * .5) + i * 3).toFixed(1)); });
      A.mark.setAttribute('transform', 'translate(' + (A.tl.x0 + al * A.tl.k).toFixed(1) + ' 0)');
      var stg = K.STAGES[K.stage(al)];
      A.stageTxt.textContent = 'Cilindro 1 · ' + stg.k + ' · ' + Math.round(al) + '° del ciclo';
      if (R1.onStage) R1.onStage(K.stage(al));
    }
  };
})();
