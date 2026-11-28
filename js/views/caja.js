/* Corte 2D: caja de cambios, tambor, horquillas y eje del selector (fase 3).
   Dientes de cada engranaje: catálogo fig. 20. Relaciones primaria, de cada marcha y secundaria: manuales del propietario.
   ILUSTRATIVO: orden de los engranajes a lo largo de los ejes, qué engranaje desliza cada horquilla,
   forma de las ranuras del tambor y su ángulo por marcha (no publicados). */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, T = R1.trans;
  var MY = 200, DY = 330, KT = 1.55;
  var COLS = [ // [marcha, x, id piñón (eje principal), id conducido (eje secundario)]
    [1, 140, 'f20-01', 'f20-31'], [5, 220, 'f20-05', 'f20-29'], [3, 300, 'f20-08', 'f20-28'],
    [4, 360, 'f20-08', 'f20-25'], [6, 440, 'f20-10', 'f20-23'], [2, 520, 'f20-11', 'f20-20']
  ];
  var ORDER = [1, 0, 2, 3, 4, 5, 6]; // secuencia del pedal: 1 - N - 2 - 3 - 4 - 5 - 6

  window.R1_VIEWS.caja = {
    titulo: '9 · Caja de cambios',
    fase: 3,
    crank: true,
    viewBox: '-100 40 1020 680',
    viewBoxCompact: '30 40 680 660',
    aria: 'Caja de cambios de 6 marchas: eje principal, eje secundario, pares de engranajes, tambor, horquillas, eje del selector y pedal',
    nota: 'En una caja de "engrane constante" todos los pares de engranajes están siempre engranados, pero solo uno transmite: el que la horquilla une a su eje con unos dientes laterales (garras). Al mover el pedal, el eje del selector gira el tambor un paso; sus ranuras mueven las horquillas y cambian el par que trabaja. Los dientes y las relaciones son reales; el orden de los engranajes en el eje, qué horquilla mueve cada engranaje y el ángulo del tambor son ilustrativos.',
    partes: ['f20-01', 'f20-05', 'f20-08', 'f20-10', 'f20-11', 'f20-16', 'f20-20', 'f20-23', 'f20-25', 'f20-28', 'f20-29', 'f20-31', 'f20-34', 'f21-01', 'f21-03', 'f21-04', 'f21-05', 'f21-06', 'f22-09', 'f22-12', 'f22-15', 'f22-17', 'f22-27', 'f22-29', 'f19-01'],
    extra: function (bar, api) {
      var h = '<span class="ctl">Marcha:</span><span class="chips" role="radiogroup" aria-label="Marcha">';
      ['N', 1, 2, 3, 4, 5, 6].forEach(function (g, i) { h += '<button class="chip" type="button" role="radio" data-g="' + (i === 0 ? 0 : g) + '">' + g + '</button>'; });
      h += '</span><button class="btn sm" type="button" data-p="-1" aria-label="Bajar una marcha (pisar el pedal)">▼ Bajar</button><button class="btn sm" type="button" data-p="1" aria-label="Subir una marcha (levantar el pedal)">▲ Subir</button>' +
        '<label class="ctl">Motor <input type="range" min="1200" max="14000" step="100" value="' + T.rpm + '" aria-label="Régimen del motor"><output></output></label>';
      bar.innerHTML = h;
      var rg = bar.querySelector('input[type=range]'), out = bar.querySelector('output');
      function sync() { bar.querySelectorAll('[data-g]').forEach(function (b) { var on = +b.getAttribute('data-g') === T.gear; b.setAttribute('aria-checked', on); }); out.textContent = R1.fmtInt(T.rpm) + ' rpm'; }
      function setGear(g) { var from = T.gear; T.set('gear', g); api.state.pedalAnim = { t0: performance.now(), dir: ORDER.indexOf(g) > ORDER.indexOf(from) ? 1 : -1 }; sync(); api.refresh(); }
      bar.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { setGear(+b.getAttribute('data-g')); }); });
      bar.querySelectorAll('[data-p]').forEach(function (b) { b.addEventListener('click', function () { var i = ORDER.indexOf(T.gear) + (+b.getAttribute('data-p')); if (i >= 0 && i < ORDER.length) setGear(ORDER[i]); }); });
      rg.addEventListener('input', function () { T.set('rpm', +rg.value); sync(); api.refresh(); });
      sync();
    },
    build: function (svg, api) {
      var A = api.state, g;
      // ejes
      A.main = G(svg, 'f20-01'); rc(A.main, 70, MY - 8, 600, 16, 'f-steel s', 4);
      A.drive = G(svg, 'f20-16'); rc(A.drive, 70, DY - 8, 620, 16, 'f-steel s', 4);
      el('text', { x: 72, y: MY - 14, class: 'svgnote' }, svg).textContent = 'eje principal (del embrague)';
      el('text', { x: 72, y: DY + 26, class: 'svgnote' }, svg).textContent = 'eje secundario (a la rueda)';
      // embrague en el extremo del eje principal
      g = G(svg, 'f19-01'); rc(g, 670, MY - 60, 40, 120, 'f-alu s', 6); el('text', { x: 690, y: MY + 78, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'embrague';
      // piñón de salida
      g = G(svg, 'f20-34'); rc(g, 690, DY - 30, 16, 60, 'f-steel s', 3);
      el('text', { x: 720, y: DY + 4, class: 'svgnote' }, svg).textContent = '→ cadena';
      // pares de engranajes
      A.pairs = COLS.map(function (c) {
        var t = T.TEETH[c[0]], rp = t[0] * KT, rw = t[1] * KT;
        var gp = G(svg, c[2]), gw = G(svg, c[3]);
        var p = rc(gp, c[1] - 14, MY - rp, 28, rp * 2, 'f-alu2 s', 4);
        var w = rc(gw, c[1] - 14, DY - rw, 28, rw * 2, 'f-alu2 s', 4);
        var tx = el('text', { x: c[1], y: 120, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 14, fill: 'var(--muted)' }, svg); tx.textContent = c[0] + '.ª';
        var tt = el('text', { x: c[1], y: 418, 'text-anchor': 'middle', class: 'svgnote' }, svg); tt.textContent = t[0] + '/' + t[1];
        return { g: c[0], x: c[1], p: p, w: w, tx: tx, mp: el('line', { stroke: 'var(--ink)', 'stroke-width': 2 }, gp), mw: el('line', { stroke: 'var(--ink)', 'stroke-width': 2 }, gw) };
      });
      el('text', { x: 72, y: 418, class: 'svgnote' }, svg).textContent = 'dientes:';
      // tambor, barras guía y horquillas
      A.drum = G(svg, 'f21-01'); rc(A.drum, 150, 470, 360, 50, 'f-alu s', 20);
      A.grooves = [0, 1, 2].map(function () { return el('path', { fill: 'none', stroke: 'var(--stroke)', 'stroke-width': 2.5 }, A.drum); });
      g = G(svg, 'f21-06'); rc(g, 120, 446, 420, 6, 'f-steel s', 3);
      A.forks = [['f21-03', 220], ['f21-04', 330], ['f21-05', 440]].map(function (f) {
        var gg = G(svg, f[0]); el('path', { d: 'M-4 495V' + (DY + 50) + 'H-12V' + (DY + 30) + 'H12V' + (DY + 50) + 'H4V495Z', class: 'f-rocker s' }, gg);
        return { g: gg, x: f[1] };
      });
      // retención y eje del selector, brazo, varilla, sensor y pedal
      A.stop = G(svg, 'f22-12'); el('path', { d: 'M530 545L560 500', stroke: 'var(--rocker)', 'stroke-width': 8, 'stroke-linecap': 'round' }, A.stop); ci(A.stop, 560, 500, 6, 'f-steel s');
      A.star = el('g', {}, svg);
      g = G(svg, 'f22-09'); rc(g, 30, 490, 120, 10, 'f-steel s', 3); rc(g, 26, 490, 10, 110, 'f-steel s', 3);
      A.arm = G(svg, 'f22-15'); el('path', { d: 'M0 0L-40 30', stroke: 'var(--steel)', 'stroke-width': 9, 'stroke-linecap': 'round' }, A.arm);
      A.rodG = G(svg, 'f22-29'); A.rodL = el('line', { stroke: 'var(--steel)', 'stroke-width': 6, 'stroke-linecap': 'round' }, A.rodG);
      A.qss = G(svg, 'f22-27'); A.qssR = rc(A.qss, 0, 0, 22, 14, 'f-ring', 3);
      A.pedal = G(svg, 'f22-17'); el('path', { d: 'M0 0L90 0', stroke: 'var(--steel)', 'stroke-width': 9, 'stroke-linecap': 'round' }, A.pedal); rc(A.pedal, 84, -6, 22, 12, 'f-rocker s', 4);
      // velocidades
      A.spd1 = el('text', { x: 360, y: 640, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      A.spd2 = el('text', { x: 360, y: 662, 'text-anchor': 'middle', class: 'svgnote' }, svg);
      api.illus(-50, 690, 'Orden de engranajes, horquillas y tambor: ILUSTRATIVOS');
      var lab = function (id, side, y, text, fx) { return { id: id, side: side, x: side === 'L' ? 50 : 740, y: y, text: text, anchor: fx }; };
      api.labels([
        lab('f20-01', 'L', 160, 'Eje principal', function () { return [80, MY]; }),
        lab('f20-16', 'L', 360, 'Eje secundario', function () { return [80, DY]; }),
        lab('f21-01', 'L', 470, 'Tambor del cambio', function () { return [154, 495]; }),
        lab('f21-06', 'L', 440, 'Barra guía', function () { return [124, 449]; }),
        lab('f22-09', 'L', 540, 'Eje del selector', function () { return [31, 540]; }),
        lab('f22-15', 'L', 610, 'Brazo del cambio', function () { return [16, 618]; }),
        lab('f22-29', 'L', 640, 'Varilla del cambio', function () { return A.rodMid || [0, 640]; }),
        lab('f22-27', 'L', 670, 'Sensor del cambio\nrápido (QSS)', function () { return A.qssPos || [0, 660]; }),
        lab('f22-17', 'R', 680, 'Pedal de cambio', function () { return A.pedalTip || [200, 680]; }),
        lab('f19-01', 'R', 130, 'Embrague (campana)', function () { return [690, MY - 60]; }),
        lab('f20-34', 'R', 300, 'Piñón de salida\n(16 dientes)', function () { return [706, DY - 20]; }),
        lab('f20-31', 'R', 220, 'Conducido de 1.ª (39)', function () { return [154, DY - 40]; }),
        lab('f20-11', 'R', 168, 'Piñón de 2.ª (17)', function () { return [534, MY]; }),
        lab('f21-03', 'R', 450, 'Horquilla 1', function () { return [A.forks[0].cx + 12, DY + 40]; }),
        lab('f21-04', 'R', 480, 'Horquilla 2', function () { return [A.forks[1].cx + 12, DY + 40]; }),
        lab('f21-05', 'R', 510, 'Horquilla 3', function () { return [A.forks[2].cx + 12, DY + 40]; }),
        lab('f22-12', 'R', 560, 'Palanca de retención', function () { return [545, 523]; })
      ]);
    },
    update: function (phi, api) {
      var A = api.state, sp = T.speeds(), gear = T.gear, c = T.clutch < 0.5;
      // engranajes: el par activo se resalta
      var rotM = c ? phi / T.PRIMARY : 0;
      A.pairs.forEach(function (p) {
        var on = gear === p.g;
        p.p.style.fill = on ? 'var(--c-power)' : ''; p.w.style.fill = on ? 'var(--c-power)' : '';
        p.tx.setAttribute('fill', on ? 'var(--c-power)' : 'var(--muted)');
        var t = T.TEETH[p.g], rp = t[0] * KT, rw = t[1] * KT;
        var yp = MY + rp * Math.cos(R1.rad(rotM * 6)), yw = DY - rw * Math.cos(R1.rad(rotM * 6 * t[0] / t[1]));
        p.mp.setAttribute('x1', p.x - 14); p.mp.setAttribute('x2', p.x + 14); p.mp.setAttribute('y1', yp.toFixed(1)); p.mp.setAttribute('y2', yp.toFixed(1));
        var idle = !(gear === p.g && c);
        p.mw.setAttribute('x1', p.x - 14); p.mw.setAttribute('x2', p.x + 14); p.mw.setAttribute('y1', yw.toFixed(1)); p.mw.setAttribute('y2', yw.toFixed(1));
        p.mw.setAttribute('opacity', 1);
      });
      // tambor: un paso por marcha (ángulo ILUSTRATIVO)
      var idx = ORDER.indexOf(gear), turn = idx * 50;
      A.grooves.forEach(function (gr, i) {
        var x = [220, 330, 440][i], d = '';
        for (var y = 0; y <= 50; y += 5) { var a = R1.rad(turn + y * 7 + i * 120); d += (y ? 'L' : 'M') + (x + 10 * Math.sin(a)).toFixed(1) + ' ' + (470 + y) ; }
        gr.setAttribute('d', d);
      });
      // horquillas: cuál se desplaza según la marcha (ILUSTRATIVO)
      var MAP = { 0: [0, 0, 0], 1: [0, 0, -1], 2: [0, 0, 1], 3: [0, -1, 0], 4: [0, 1, 0], 5: [-1, 0, 0], 6: [1, 0, 0] };
      var COLX = { 1: 140, 2: 520, 3: 300, 4: 360, 5: 220, 6: 440 };
      A.forks.forEach(function (f, i) { var off = MAP[gear][i] * 16; f.cx = f.x + off; f.g.setAttribute('transform', 'translate(' + f.cx + ' 0)'); });
      // pedal: se mueve un momento al cambiar
      var pd = 0;
      if (A.pedalAnim) { var k = Math.min(1, (performance.now() - A.pedalAnim.t0) / 500); pd = Math.sin(Math.PI * k) * 14 * A.pedalAnim.dir; if (k >= 1) A.pedalAnim = null; }
      var ax = 31, ay = 600, ang = -pd;
      A.arm.setAttribute('transform', 'translate(' + ax + ' ' + ay + ') rotate(' + ang.toFixed(1) + ')');
      var armEnd = [ax - 40 * Math.cos(R1.rad(ang)) - 30 * Math.sin(R1.rad(ang)) * -1, ay + 30];
      var px = 230, py = 640 - pd;
      A.rodL.setAttribute('x1', armEnd[0].toFixed(1)); A.rodL.setAttribute('y1', armEnd[1].toFixed(1)); A.rodL.setAttribute('x2', px); A.rodL.setAttribute('y2', py.toFixed(1));
      A.rodMid = [(armEnd[0] + px) / 2, (armEnd[1] + py) / 2];
      A.qssPos = [A.rodMid[0] + 30, A.rodMid[1] + 4];
      A.qss.setAttribute('transform', 'translate(' + (A.qssPos[0] - 11).toFixed(1) + ' ' + (A.qssPos[1] - 7).toFixed(1) + ')');
      A.pedal.setAttribute('transform', 'translate(' + px + ' ' + py.toFixed(1) + ') rotate(' + (-pd * 0.6).toFixed(1) + ')');
      A.pedalTip = [px + 95, py];
      A.spd1.textContent = gear === 0 ? 'Punto muerto: ningún par transmite; el eje secundario no recibe giro' : ('Marcha ' + gear + ' (' + R1.fmt(T.ratio(gear), 3) + ') · rueda ' + R1.fmtInt(sp.wheel) + ' rpm · ' + R1.fmtInt(sp.kmh) + ' km/h');
      A.spd2.textContent = 'Motor ' + R1.fmtInt(sp.engine) + ' → campana ' + R1.fmtInt(sp.basket) + ' → eje secundario ' + R1.fmtInt(sp.out) + ' rpm. Velocidad calculada (teórica) con el neumático 190/55ZR17 de la R1.';
      if (A.pedalAnim) requestAnimationFrame(function () { api.refresh(); });
    }
  };
})();
