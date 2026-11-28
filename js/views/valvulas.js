/* Corte 2D: el tren de válvulas de cerca (una válvula). Se puede despiezar.
   Diámetro de cabeza de válvula de admisión 33 mm (Yamaha Technical Review 2015) a escala;
   alzada, forma de la leva y holgura: ILUSTRATIVAS (holgura en mm no confirmada para 2015-2019). */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, rad = R1.rad, K = R1.K;
  var VX = 380, CAM = { x: 392, y: 160 }, PIV = { x: 250, y: 214 };
  var SC = 90 / 33; // unidades por mm (cabeza de 33 mm = 90 u)

  window.R1_VIEWS.valvulas = {
    titulo: '4 · Válvula de cerca',
    fase: 1,
    crank: true,
    viewBox: '0 40 760 620',
    viewBoxCompact: '170 40 420 620',
    aria: 'Tren de válvulas: leva, balancín de dedo, pastilla de reglaje, semiconos, platillo, muelle, retén, guía y válvula',
    nota: 'La leva empuja el balancín de dedo, que empuja la válvula hacia abajo y la abre; el muelle la vuelve a cerrar. Entre el balancín y la pastilla queda una pequeña holgura cuando la válvula está cerrada: se revisa cada 40 000 km y se ajusta cambiando la pastilla (17 grosores, de 1,600 a 2,400 mm). La holgura del dibujo está exagerada; su valor en mm no está confirmado para 2015-2019.',
    partes: ['f05-01', 'f04-12', 'f04-13', 'f04-11', 'f04-07', 'f04-05', 'f04-03', 'f04-09', 'f01-02', 'f04-01', 'f01-01'],
    extra: function (bar, api) {
      bar.innerHTML = '<button class="btn" type="button" data-x>Despiezar</button><label class="ctl">Separación <input type="range" min="0" max="1" step="0.01" value="0"><output>0 %</output></label>';
      var rg = bar.querySelector('input'), out = bar.querySelector('output'), b = bar.querySelector('[data-x]');
      function set(v) { api.state.ex = v; rg.value = v; out.textContent = Math.round(v * 100) + ' %'; b.textContent = v > 0.5 ? 'Armar' : 'Despiezar'; api.refresh(); }
      rg.addEventListener('input', function () { set(+rg.value); });
      b.addEventListener('click', function () {
        var from = api.state.ex, to = from > 0.5 ? 0 : 1, t0 = performance.now();
        if (R1.reduceMotion) return set(to);
        (function step(t) { var k = Math.min(1, (t - t0) / 700); set(from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * k))); if (k < 1) requestAnimationFrame(step); })(t0);
      });
    },
    build: function (svg, api) {
      var A = api.state; A.ex = 0;
      // culata (corte) con asiento y conducto
      A.head = G(svg, 'f01-01');
      el('path', { d: 'M200 330H560V520H200Z', class: 'f-head s' }, A.head);
      el('path', { d: 'M200 470C290 470 330 470 ' + (VX - 46) + ' 520H' + (VX + 46) + 'C' + (VX + 40) + ' 470 ' + (VX + 20) + ' 450 ' + (VX + 20) + ' 430V340H' + (VX - 20) + 'V430C' + (VX - 20) + ' 445 300 440 200 440Z', class: 'f-void s' }, A.head);
      el('text', { x: 210, y: 462, class: 'svgnote' }, A.head).textContent = 'conducto';
      // guía y retén (se separan hacia abajo/arriba al despiezar)
      A.guide = G(svg, 'f01-02'); rc(A.guide, VX - 9, 340, 18, 92, 'f-bearing s', 2);
      A.seal = G(svg, 'f04-09'); rc(A.seal, VX - 13, 324, 26, 16, 'f-ring', 3);
      A.spring = G(svg, 'f04-03'); A.springL = el('polyline', { class: 'spring', 'stroke-width': 3 }, A.spring);
      A.ret = G(svg, 'f04-05'); el('path', { d: 'M' + (VX - 26) + ' 0H' + (VX + 26) + 'L' + (VX + 14) + ' 12H' + (VX - 14) + 'Z', class: 'f-steel s' }, A.ret);
      A.col = G(svg, 'f04-07'); el('path', { d: 'M' + (VX - 12) + ' 0L' + (VX - 4) + ' 0L' + (VX - 4) + ' 16L' + (VX - 9) + ' 16Z M' + (VX + 12) + ' 0L' + (VX + 4) + ' 0L' + (VX + 4) + ' 16L' + (VX + 9) + ' 16Z', class: 'f-steel s' }, A.col);
      A.valve = G(svg, 'f04-01');
      rc(A.valve, VX - 4, 0, 8, 296, 'f-steel s');
      el('path', { d: 'M' + (VX - 45) + ' 300L' + (VX - 6) + ' 268H' + (VX + 6) + 'L' + (VX + 45) + ' 300V306H' + (VX - 45) + 'Z', class: 'f-ti s' }, A.valve);
      A.pad = G(svg, 'f04-11'); rc(A.pad, VX - 10, 0, 20, 9, 'f-bearing s', 1.5);
      A.fol = G(svg, 'f04-12');
      el('path', { d: 'M' + (PIV.x - 12) + ' -17H' + (VX + 18) + 'Q' + (VX + 26) + ' -17 ' + (VX + 26) + ' -7V3H' + (PIV.x - 12) + 'Z', class: 'f-rocker s' }, A.fol);
      A.shaft = G(svg, 'f04-13'); ci(A.shaft, PIV.x, PIV.y, 12, 'f-steel s'); ci(A.shaft, PIV.x, PIV.y, 4, 'f-void');
      A.cam = G(svg, 'f05-01');
      var d = ''; for (var a = -180; a <= 180; a += 3) { var r = 34 + 19.6 * (Math.abs(a) < 62 ? .5 + .5 * Math.cos(Math.PI * a / 62) : 0); d += (a === -180 ? 'M' : 'L') + (r * Math.sin(rad(a))).toFixed(2) + ' ' + (r * Math.cos(rad(a))).toFixed(2); }
      el('path', { d: d + 'Z', class: 'f-alu2 s' }, A.cam); ci(A.cam, 0, 0, 12, 'f-steel s');
      A.gap = el('text', { class: 'illus', 'text-anchor': 'start' }, svg); A.gap.textContent = '← holgura (exagerada)';
      // cota del diámetro
      el('path', { d: 'M' + (VX - 45) + ' 560H' + (VX + 45), stroke: 'var(--accent)', 'stroke-width': 1.2 }, svg);
      el('text', { x: VX, y: 578, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'Ø 33 mm (admisión, a escala)';
      api.illus(560, 600, 'Alzada y holgura: ILUSTRATIVAS', 'end');
      var s = A.s = {};
      api.labels([
        { id: 'f05-01', side: 'L', x: 180, y: 90, text: 'Leva (árbol de levas)', anchor: function () { return [CAM.x - 30, CAM.y - s.camDy]; } },
        { id: 'f04-13', side: 'L', x: 180, y: 160, text: 'Eje de balancines', anchor: function () { return [PIV.x - 10, PIV.y - s.folDy]; } },
        { id: 'f04-12', side: 'L', x: 180, y: 236, text: 'Balancín de dedo\n(con DLC)', anchor: function () { return [300, PIV.y - s.folDy]; } },
        { id: 'f04-07', side: 'L', x: 180, y: 290, text: 'Semiconos', anchor: function () { return [VX - 10, s.colY + 8]; } },
        { id: 'f04-09', side: 'L', x: 180, y: 360, text: 'Retén del vástago', anchor: function () { return [VX - 13, s.sealY + 8]; } },
        { id: 'f01-02', side: 'L', x: 180, y: 400, text: 'Guía de válvula', anchor: function () { return [VX - 9, s.guideY + 40]; } },
        { id: 'f01-01', side: 'L', x: 180, y: 500, text: 'Culata (asiento)', anchor: function () { return [210, 500]; } },
        { id: 'f04-11', side: 'R', x: 580, y: 200, text: 'Pastilla de reglaje', anchor: function () { return [VX + 10, s.padY + 4]; } },
        { id: 'f04-05', side: 'R', x: 580, y: 260, text: 'Platillo del muelle', anchor: function () { return [VX + 22, s.retY + 4]; } },
        { id: 'f04-03', side: 'R', x: 580, y: 310, text: 'Muelle de válvula', anchor: function () { return [VX + 22, s.sprMid]; } },
        { id: 'f04-01', side: 'R', x: 580, y: 470, text: 'Válvula de admisión\n(titanio, Ø 33 mm)', anchor: function () { return [VX + 40, s.valveY + 300]; } }
      ]);
    },
    update: function (phi, api) {
      var A = api.state, s = A.s, e = A.ex || 0;
      var local = K.local(phi, 1), b = K.lift(local, 'in');
      var camRot = (R1.wrap(local - 450 + 360) - 360) / 2;
      var lift = 18 * b, clear = 3 * (1 - b);
      s.camDy = 110 * e; s.folDy = 70 * e;
      var tipY = 226; // altura de la punta de la válvula cerrada (sin despiece)
      s.padY = tipY - 9 + lift - 46 * e;
      s.valveY = tipY + lift + 150 * e;
      s.colY = tipY + 4 + lift - 26 * e;
      s.retY = tipY + 6 + lift - 12 * e;
      s.sealY = 324 + 50 * e; s.guideY = 340 + 92 * e;
      A.cam.setAttribute('transform', 'translate(' + CAM.x + ' ' + (CAM.y - s.camDy) + ') rotate(' + camRot.toFixed(2) + ')');
      var ang = R1.deg(Math.atan2(lift, VX - PIV.x));
      A.fol.setAttribute('transform', 'translate(0 ' + (PIV.y - s.folDy) + ') rotate(' + ang.toFixed(2) + ' ' + PIV.x + ' 0) translate(0 ' + (-clear) + ')');
      A.shaft.setAttribute('transform', 'translate(0 ' + (-s.folDy) + ')');
      A.pad.setAttribute('transform', 'translate(0 ' + s.padY.toFixed(1) + ')');
      A.valve.setAttribute('transform', 'translate(0 ' + (s.valveY).toFixed(1) + ')');
      A.col.setAttribute('transform', 'translate(0 ' + s.colY.toFixed(1) + ')');
      A.ret.setAttribute('transform', 'translate(0 ' + s.retY.toFixed(1) + ')');
      A.seal.setAttribute('transform', 'translate(0 ' + (s.sealY - 324).toFixed(1) + ')');
      A.guide.setAttribute('transform', 'translate(0 ' + (s.guideY - 340).toFixed(1) + ')');
      var top = s.retY + 12, bot = 324 + 30 * e, pts = [], N = 8;
      for (var i = 0; i <= 2 * N; i++) pts.push((VX + (i % 2 ? 22 : -22) * (i === 0 || i === 2 * N ? 0.6 : 1)).toFixed(1) + ',' + (top + (bot - top) * i / (2 * N)).toFixed(1));
      A.springL.setAttribute('points', pts.join(' '));
      s.sprMid = (top + bot) / 2;
      A.gap.setAttribute('x', VX + 30); A.gap.setAttribute('y', (s.padY - 2).toFixed(1));
      A.gap.setAttribute('opacity', e < 0.05 && b < 0.05 ? 1 : 0);
    }
  };
})();
