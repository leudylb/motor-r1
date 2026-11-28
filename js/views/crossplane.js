/* Corte 2D: los 4 cilindros y el cigüeñal crossplane.
   Intervalos 270-180-90-180 (fichas Yamaha 2015-2018). Orden 1-3-2-4: manual de servicio 2015 (págs. 3-7 y 3-8).
   Separación entre cilindros: ILUSTRATIVA (no publicada). */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, K = R1.K, rad = R1.rad, deg = R1.deg;
  var S = 64 / K.BORE, R = K.R * S, L = K.L * S;
  var XS = [150, 250, 350, 450], CY = 470, TOPY = 250;
  var PIN = { 1: 0, 2: 270, 3: 90, 4: 180 }; // ángulo de cada muñequilla en el cigüeñal (deducido de los intervalos)
  var COLS = { 1: '#e4572e', 2: '#3b8fe6', 3: '#2e9e6a', 4: '#a05ad8' };

  window.R1_VIEWS.crossplane = {
    titulo: '2 · Crossplane: los 4 cilindros',
    fase: 1,
    crank: true,
    viewBox: '0 60 860 640',
    viewBoxCompact: '60 60 760 640',
    aria: 'Los cuatro pistones moviéndose con el cigüeñal crossplane, vista del extremo del cigüeñal y línea de encendidos',
    nota: 'Los pistones 1 y 4 se mueven en sentidos opuestos, igual que el 2 y el 3, y entre los dos pares hay 90°. Por eso las explosiones llegan a intervalos desiguales: 270°, 180°, 90° y 180° (fichas técnicas de Yamaha). El orden 1-3-2-4 sale del manual de servicio 2015 (secuencia de PMS de compresión, págs. 3-7 y 3-8). La separación entre cilindros del dibujo es ilustrativa.',
    partes: ['f03-01', 'f03-02', 'f03-10', 'f03-14', 'f02-01'],
    build: function (svg, api) {
      var A = api.state; A.cyl = {};
      var t = el('text', { x: 300, y: 92, 'text-anchor': 'middle', class: 'svgtitle' }, svg); t.textContent = 'Vista lateral (cilindros 1 a 4)';
      // bloque de cilindros
      var gb = G(svg, 'f02-01');
      rc(gb, 92, TOPY - 50, 416, 14, 'f-head s', 3);
      XS.forEach(function (x) { rc(gb, x - 38, TOPY - 36, 6, 150, 'f-block s'); rc(gb, x + 32, TOPY - 36, 6, 150, 'f-block s'); });
      // eje del cigüeñal
      A.crankG = G(svg, 'f03-01');
      rc(A.crankG, 96, CY - 7, 408, 14, 'f-steel s', 7);
      XS.forEach(function (x, i) {
        var c = i + 1, o = A.cyl[c] = {};
        o.gas = el('rect', { x: x - 32, width: 64, class: 'nopt' }, svg);
        o.web = el('g', {}, A.crankG);
        rc(o.web, x - 30, -4, 8, 1, 'f-alu2 s'); // se redibuja en update
        o.pis = G(svg, 'f03-10'); rc(o.pis, -32, -18, 64, 26, 'f-alu s', 3);
        o.rod = G(svg, 'f03-02'); el('polygon', { points: '-4,4 4,4 6,' + (L - 8) + ' -6,' + (L - 8), class: 'f-ti s' }, o.rod);
        o.num = el('text', { x: x, y: TOPY - 58, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 15, fill: COLS[c] }, svg); o.num.textContent = 'Cil. ' + c;
        o.st = el('text', { x: x, y: CY + 52, 'text-anchor': 'middle', 'font-size': 12, fill: 'var(--muted)' }, svg);
        o.flash = ci(svg, x, TOPY - 22, 10, 'nopt'); o.flash.setAttribute('fill', 'rgba(255,215,60,.95)');
      });
      // eje compensador (debajo, gira en sentido contrario; vista simplificada)
      A.bal = G(svg, 'f03-14');
      rc(A.bal, 120, CY + 70, 360, 10, 'f-steel s', 5);
      A.balW = [200, 400].map(function (x) { var w = el('ellipse', { cx: x, cy: CY + 75, rx: 26, ry: 16, class: 'f-alu2 s' }, A.bal); return w; });
      var tb = el('text', { x: 300, y: CY + 104, 'text-anchor': 'middle', class: 'svgnote' }, svg); tb.textContent = 'eje compensador (gira con el cigüeñal; posición y forma simplificadas)';
      api.illus(96, CY + 122, 'Separación entre cilindros: ILUSTRATIVA');

      // vista desde el extremo del cigüeñal
      var EX = 690, EY = 250;
      var t2 = el('text', { x: EX, y: 92, 'text-anchor': 'middle', class: 'svgtitle' }, svg); t2.textContent = 'Visto desde el extremo del cigüeñal';
      ci(svg, EX, EY, 92, 'f-void s');
      A.end = G(svg, 'f03-01'); A.end.setAttribute('transform', 'translate(' + EX + ' ' + EY + ')');
      ci(A.end, 0, 0, 14, 'f-steel s');
      [1, 2, 3, 4].forEach(function (c) {
        var a = rad(PIN[c]), x = 70 * Math.sin(a), y = -70 * Math.cos(a);
        el('line', { x1: 0, y1: 0, x2: x, y2: y, stroke: COLS[c], 'stroke-width': 9, 'stroke-linecap': 'round' }, A.end);
        ci(A.end, x, y, 13, 's').setAttribute('fill', COLS[c]);
        var tx = el('text', { x: x, y: y + 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }, A.end); tx.textContent = c;
      });
      var t3 = el('text', { x: EX, y: EY + 118, 'text-anchor': 'middle', class: 'svgnote' }, svg); t3.textContent = 'Muñequillas a 90°: 1 y 4 opuestas, 2 y 3 opuestas';
      el('text', { x: EX, y: EY - 100, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = '↑ arriba = punto muerto superior';

      // línea de encendidos (720°)
      var x0 = 90, kx = 680 / 720, ty = 610;
      A.tl = { x0: x0, k: kx };
      el('text', { x: x0, y: ty - 26, class: 'svgtitle' }, svg).textContent = 'Encendidos en un ciclo (720°): orden 1-3-2-4';
      var src = el('text', { x: x0 + 680, y: ty - 26, 'text-anchor': 'end', class: 'illus' }, svg); src.textContent = 'orden: manual de servicio 2015';
      rc(svg, x0, ty, 680, 4, 'f-alu2');
      K.ORDER.forEach(function (c) {
        var f = K.FIRE[c], x = x0 + f * kx;
        ci(svg, x, ty + 2, 11, 's').setAttribute('fill', COLS[c]);
        el('text', { x: x, y: ty + 6.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }, svg).textContent = c;
      });
      ci(svg, x0 + 680, ty + 2, 11, 's').setAttribute('fill', COLS[1]);
      el('text', { x: x0 + 680, y: ty + 6.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }, svg).textContent = '1';
      var gaps = [[0, 270], [270, 450], [450, 540], [540, 720]];
      gaps.forEach(function (g2) { var tx = el('text', { x: x0 + (g2[0] + g2[1]) / 2 * kx, y: ty + 34, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: 'var(--ink)' }, svg); tx.textContent = (g2[1] - g2[0]) + '°'; });
      A.mark = el('path', { d: 'M0 ' + (ty - 14) + 'V' + (ty + 18), stroke: 'var(--ink)', 'stroke-width': 2.5 }, svg);

      api.labels([
        { id: 'f02-01', side: 'R', x: 524, y: 140, text: 'Bloque de\ncilindros', anchor: function () { return [508, 200]; } },
        { id: 'f03-10', side: 'R', x: 524, y: 200, text: 'Pistones', anchor: function () { return [482, A.cyl[4].pinY - 8]; } },
        { id: 'f03-02', side: 'R', x: 524, y: 360, text: 'Bielas', anchor: function () { return [456, (A.cyl[4].pinY + A.cyl[4].py) / 2]; } },
        { id: 'f03-01', side: 'R', x: 524, y: 470, text: 'Cigüeñal\ncrossplane', anchor: function () { return [504, CY]; } },
        { id: 'f03-14', side: 'R', x: 524, y: 548, text: 'Eje\ncompensador', anchor: function () { return [480, CY + 75]; } }
      ]);
    },
    update: function (phi, api) {
      var A = api.state;
      [1, 2, 3, 4].forEach(function (c) {
        var o = A.cyl[c], x = XS[c - 1], al = K.local(phi, c), th = rad(al % 360);
        var px = x + R * Math.sin(th), py = CY - R * Math.cos(th);
        var pinY = py - Math.sqrt(L * L - (px - x) * (px - x));
        o.pinY = pinY; o.py = py;
        o.pis.setAttribute('transform', 'translate(' + x + ' ' + pinY.toFixed(2) + ')');
        var beta = deg(Math.atan2(-(px - x) / L, (py - pinY) / L));
        o.rod.setAttribute('transform', 'translate(' + x + ' ' + pinY.toFixed(2) + ') rotate(' + beta.toFixed(2) + ')');
        o.web.innerHTML = '';
        el('line', { x1: x, y1: CY, x2: px, y2: py, stroke: 'var(--steel)', 'stroke-width': 12, 'stroke-linecap': 'round' }, o.web);
        ci(o.web, px, py, 6, 'f-steel s');
        var top = TOPY - 36;
        o.gas.setAttribute('y', top); o.gas.setAttribute('height', Math.max(0, pinY - 18 - top).toFixed(1));
        o.gas.setAttribute('fill', K.gasColor(al));
        o.st.textContent = K.STAGES[K.stage(al)].k;
        var aa = al >= 360 ? al - 720 : al;
        o.flash.setAttribute('opacity', (aa >= -6 && aa <= 20) ? (1 - Math.abs(aa - 4) / 18).toFixed(2) : 0);
      });
      var crankAng = R1.wrap(phi, 360);
      A.end.setAttribute('transform', 'translate(690 250) rotate(' + crankAng.toFixed(2) + ')');
      A.balW.forEach(function (w, i) { w.setAttribute('ry', (16 * Math.abs(Math.cos(rad(crankAng + i * 180)))).toFixed(1)); });
      A.mark.setAttribute('transform', 'translate(' + (A.tl.x0 + R1.wrap(phi) * A.tl.k).toFixed(1) + ' 0)');
    }
  };
})();
