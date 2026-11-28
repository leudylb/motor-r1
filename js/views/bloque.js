/* Corte 2D: culata, bloque y cárter apilados, con despiece. Muestra dónde va cada junta
   y los tornillos que se aprietan por etapas. Proporciones ILUSTRATIVAS (vista esquemática). */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, rad = R1.rad;
  var X0 = 170, W = 380;

  window.R1_VIEWS.bloque = {
    titulo: '5 · Culata, bloque y cárter',
    fase: 1,
    crank: true,
    viewBox: '0 20 760 700',
    viewBoxCompact: '150 20 420 700',
    aria: 'Vista esquemática despiezable de la tapa de culata, culata, junta, cilindros, cárter, cigüeñal y eje compensador',
    nota: 'Vista frontal esquemática (proporciones ilustrativas). Toca un tornillo o pieza para ver su torque: los pernos de culata (M9 × 10) y los de bancada del cárter (M9 × 10) se aprietan por etapas y con ángulo, en el orden numerado del manual.',
    partes: ['f01-21', 'f01-23', 'f01-01', 'f01-17', 'f03-10', 'f01-20', 'f02-01', 'f02-02', 'f16-01', 'f16-07', 'f03-01', 'f03-09', 'f03-14', 'f16-04', 'f16-33'],
    extra: function (bar, api) {
      bar.innerHTML = '<button class="btn" type="button" data-x>Despiezar</button><label class="ctl">Separación <input type="range" min="0" max="1" step="0.01" value="0"><output>0 %</output></label>';
      var rg = bar.querySelector('input'), out = bar.querySelector('output'), b = bar.querySelector('[data-x]');
      function set(v) { api.state.ex = v; rg.value = v; out.textContent = Math.round(v * 100) + ' %'; b.textContent = v > 0.5 ? 'Armar' : 'Despiezar'; api.refresh(); }
      rg.addEventListener('input', function () { set(+rg.value); });
      b.addEventListener('click', function () {
        var from = api.state.ex, to = from > 0.5 ? 0 : 1, t0 = performance.now();
        if (R1.reduceMotion) return set(to);
        (function step(t) { var k = Math.min(1, (t - t0) / 800); set(from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * k))); if (k < 1) requestAnimationFrame(step); })(t0);
      });
    },
    build: function (svg, api) {
      var A = api.state; A.ex = 0; A.layers = [];
      function layer(part, y, dy, draw) { var g = G(svg, part); draw(g); A.layers.push({ g: g, y: y, dy: dy }); return g; }
      layer('f01-21', 120, -150, function (g) { el('path', { d: 'M' + (X0 + 10) + ' 150V112Q' + (X0 + 10) + ' 96 ' + (X0 + 26) + ' 96H' + (X0 + W - 26) + 'Q' + (X0 + W - 10) + ' 96 ' + (X0 + W - 10) + ' 112V150Z', class: 'f-alu s' }, g); });
      layer('f01-23', 150, -110, function (g) { rc(g, X0 + 10, 150, W - 20, 5, 'f-ring'); });
      layer('f01-01', 155, -70, function (g) {
        rc(g, X0, 155, W, 95, 'f-head s', 4);
        for (var i = 0; i < 4; i++) { var cx = X0 + 55 + i * 90; ci(g, cx, 185, 9, 'f-void s'); ci(g, cx + 22, 185, 9, 'f-void s'); el('path', { d: 'M' + (cx - 20) + ' 250Q' + (cx + 11) + ' 215 ' + (cx + 42) + ' 250', class: 'f-void s' }, g); }
      });
      A.bolts = layer('f01-17', 155, -70, function (g) {
        for (var i = 0; i < 5; i++) { var x = X0 + 10 + i * 90; rc(g, x - 4, 140, 8, 128, 'f-steel s', 2); rc(g, x - 9, 134, 18, 9, 'f-steel s', 2); }
      });
      layer('f01-20', 250, -30, function (g) { rc(g, X0, 250, W, 5, 'f-steel s'); });
      layer('f02-01', 255, 0, function (g) {
        rc(g, X0, 255, W, 130, 'f-block s', 3);
        for (var i = 0; i < 4; i++) { var cx = X0 + 66 + i * 90; rc(g, cx - 32, 255, 64, 130, 'f-void s'); rc(g, cx - 42, 265, 6, 110, 'water'); }
      });
      A.pis = layer('f03-10', 255, 0, function (g) { g.setAttribute('data-part', 'f03-10'); });
      layer('f02-02', 385, 30, function (g) { rc(g, X0, 385, W, 4, 'f-ring'); });
      layer('f16-01', 389, 70, function (g) {
        el('path', { d: 'M' + X0 + ' 389H' + (X0 + W) + 'V540Q' + (X0 + W) + ' 600 ' + (X0 + W - 60) + ' 600H' + (X0 + 60) + 'Q' + X0 + ' 600 ' + X0 + ' 540Z', class: 'f-case s' }, g);
        el('line', { x1: X0, y1: 470, x2: X0 + W, y2: 470, stroke: 'var(--stroke)', 'stroke-width': 1.5, 'stroke-dasharray': '6 3' }, g);
        el('text', { x: X0 + W - 8, y: 465, 'text-anchor': 'end', class: 'svgnote' }, g).textContent = 'unión de las dos mitades';
        rc(g, X0 + 20, 572, W - 40, 20, 'oil');
      });
      layer('f16-33', 389, 70, function (g) { ci(g, X0 + W - 34, 560, 9, 'f-ceramic s'); el('line', { x1: X0 + W - 40, y1: 560, x2: X0 + W - 28, y2: 560, stroke: 'var(--oil)', 'stroke-width': 3 }, g); });
      layer('f16-04', 389, 70, function (g) { for (var i = 0; i < 4; i++) { var cx = X0 + 66 + i * 90 + 20; el('path', { d: 'M' + (cx - 5) + ' 400H' + (cx + 5) + 'L' + (cx + 3) + ' 392H' + (cx - 3) + 'Z', class: 'f-steel s' }, g); } });
      A.crank = layer('f03-01', 389, 70, function (g) { rc(g, X0 + 14, 464, W - 28, 12, 'f-steel s', 6); });
      layer('f03-09', 389, 70, function (g) { for (var i = 0; i < 5; i++) { var x = X0 + 21 + i * 90; rc(g, x - 9, 461, 18, 18, 'f-bearing s', 3); } });
      layer('f16-07', 389, 70, function (g) { for (var i = 0; i < 5; i++) { var x = X0 + 21 + i * 90; rc(g, x - 3, 478, 6, 70, 'f-steel s', 2); rc(g, x - 7, 548, 14, 7, 'f-steel s', 2); } });
      A.bal = layer('f03-14', 389, 70, function (g) { rc(g, X0 + 40, 520, W - 80, 9, 'f-steel s', 4); });
      A.webs = el('g', { class: 'nopt' }, svg);
      api.illus(X0, 650, 'Vista esquemática: proporciones ILUSTRATIVAS');
      var L = function (id, side, y, text, ax, ay, layerIdx) {
        return { id: id, side: side, x: side === 'L' ? 150 : 570, y: y, text: text, anchor: function () { var l = A.layers[layerIdx]; return [ax, ay + l.dy * A.ex]; } };
      };
      api.labels([
        L('f01-21', 'L', 112, 'Tapa de culata', X0 + 12, 125, 0),
        L('f01-23', 'L', 150, 'Junta de tapa', X0 + 12, 152, 1),
        L('f01-01', 'L', 205, 'Culata', X0 + 4, 205, 2),
        L('f01-20', 'L', 252, 'Junta de culata', X0 + 4, 252, 4),
        L('f02-01', 'L', 320, 'Bloque de cilindros', X0 + 4, 320, 5),
        L('f02-02', 'L', 386, 'Junta de base', X0 + 4, 387, 7),
        L('f16-01', 'L', 430, 'Cárter (2 mitades)', X0 + 4, 430, 8),
        L('f03-09', 'L', 500, 'Casquillos de bancada', X0 + 21, 470, 12),
        L('f03-14', 'L', 530, 'Eje compensador', X0 + 42, 524, 14),
        L('f01-17', 'R', 140, 'Pernos de culata\nM9 × 10 (por etapas)', X0 + 370, 138, 3),
        L('f16-04', 'R', 380, 'Rociadores de aceite', X0 + 356, 396, 10),
        L('f03-01', 'R', 470, 'Cigüeñal', X0 + W - 14, 470, 11),
        L('f16-07', 'R', 530, 'Pernos de bancada\nM9 × 10 (por etapas)', X0 + 381, 548, 13),
        L('f16-33', 'R', 580, 'Mirilla de nivel\nde aceite', X0 + W - 26, 560, 9)
      ]);
    },
    update: function (phi, api) {
      var A = api.state, e = A.ex || 0;
      A.layers.forEach(function (l) { l.g.setAttribute('transform', 'translate(0 ' + (l.dy * e).toFixed(1) + ')'); });
      // pistones (posición según cada cilindro) y codos del cigüeñal, a escala simplificada
      var dyC = 70 * e, dyB = 0;
      A.pis.innerHTML = ''; A.webs.innerHTML = '';
      [1, 2, 3, 4].forEach(function (c, i) {
        var cx = X0 + 66 + i * 90, al = R1.K.local(phi, c), drop = R1.K.pistonDrop(al % 360) * 1.1;
        rc(A.pis, cx - 30, 262 + drop, 60, 34, 'f-alu s', 3);
        var th = rad(al % 360), px = cx + 18 * Math.sin(th), py = 470 + dyC - 18 * Math.cos(th);
        el('line', { x1: cx, y1: 470 + dyC, x2: px, y2: py, stroke: 'var(--steel)', 'stroke-width': 9, 'stroke-linecap': 'round' }, A.webs);
        if (e < 0.05) el('line', { x1: cx, y1: 290 + drop, x2: px, y2: py, stroke: 'var(--ti)', 'stroke-width': 6, opacity: .8 }, A.webs);
      });
    }
  };
})();
