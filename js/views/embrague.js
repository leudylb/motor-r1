/* Corte 2D: embrague (fase 3). Piezas y orden del paquete de discos: dibujo de la fig. 19 del catálogo.
   10 discos de fricción y 9 de acero (catálogo + Cycle World), 3 muelles, relación primaria 67/41 (manual).
   Grosores y separaciones del dibujo, forma de las levas asistidas/antirrebote: ILUSTRATIVOS. */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, T = R1.trans;
  var CY = 330, X0 = 250;

  window.R1_VIEWS.embrague = {
    titulo: '8 · Embrague',
    fase: 3,
    crank: true,
    viewBox: '-140 40 1030 620',
    viewBoxCompact: '150 40 470 620',
    aria: 'Corte del embrague: campana, buje, discos de fricción y de acero, plato de presión, muelles y mecanismo de empuje',
    nota: 'El cigüeñal mueve la campana a través del engranaje primario (67/41: la campana da 1 vuelta por cada 1,634 del cigüeñal). Con la maneta suelta, los muelles aprietan el paquete de discos y la campana arrastra al buje y al eje de la caja. Al apretar la maneta, el plato de presión se separa y la campana gira sola. Orden de los discos según el dibujo del catálogo; grosores y separaciones, ilustrativos.',
    partes: ['f19-01', 'f19-03', 'f19-04', 'f19-05', 'f19-06', 'f19-08', 'f19-09', 'f19-10', 'f19-11', 'f19-12', 'f19-14', 'f19-16', 'f19-17', 'f19-21', 'f19-22', 'f19-23', 'f19-29', 'f20-01', 'f03-01', 'f17-12'],
    extra: function (bar, api) {
      bar.innerHTML = '<label class="ctl">Maneta del embrague <input type="range" min="0" max="1" step="0.01" value="' + T.clutch + '" aria-label="Maneta del embrague: 0 suelta, 1 apretada"><output></output></label>' +
        '<span class="chips" role="radiogroup" aria-label="Situación (levas asistidas y antirrebote)"><button class="chip" type="button" data-m="acel" role="radio">Acelerando</button><button class="chip" type="button" data-m="red" role="radio">Reduciendo de golpe</button></span>';
      var rg = bar.querySelector('input'), out = bar.querySelector('output');
      function sync() { rg.value = T.clutch; out.textContent = T.clutch < 0.05 ? 'suelta' : (T.clutch > 0.95 ? 'apretada' : Math.round(T.clutch * 100) + ' %'); }
      rg.addEventListener('input', function () { T.set('clutch', +rg.value); sync(); api.refresh(); });
      bar.querySelectorAll('[data-m]').forEach(function (b) { b.addEventListener('click', function () { api.state.mode = b.getAttribute('data-m'); bar.querySelectorAll('[data-m]').forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', on); }); api.refresh(); }); });
      api.state.mode = 'acel'; bar.querySelector('[data-m="acel"]').setAttribute('aria-checked', 'true');
      sync();
    },
    build: function (svg, api) {
      var A = api.state, g;
      // tapa del embrague (contorno)
      g = G(svg, 'f17-12'); el('path', { d: 'M560 150Q680 150 690 330Q680 510 560 510', fill: 'none', stroke: 'var(--stroke)', 'stroke-width': 4 }, g);
      // eje principal
      g = G(svg, 'f20-01'); rc(g, 40, CY - 12, 560, 24, 'f-steel s', 4);
      el('text', { x: 60, y: CY - 18, class: 'svgnote' }, svg).textContent = '← a la caja de cambios';
      // engranaje primario del cigüeñal y corona de la campana
      g = G(svg, 'f03-01'); rc(g, X0 - 40, 470, 40, 90, 'f-steel s', 4); el('text', { x: X0 - 20, y: 585, 'text-anchor': 'middle', class: 'svgnote' }, g).textContent = 'cigüeñal';
      A.basket = G(svg, 'f19-01');
      el('path', { d: 'M' + X0 + ' 160H' + (X0 + 300) + 'V170H' + (X0 + 12) + 'V490H' + (X0 + 300) + 'V500H' + X0 + 'Z', class: 'f-alu s' }, A.basket);
      rc(A.basket, X0 - 6, 470, 30, 60, 'f-alu2 s', 3);
      A.teeth = el('g', {}, A.basket);
      // rodamiento y piñón trasero
      g = G(svg, 'f19-17'); rc(g, X0 + 14, CY - 22, 30, 44, 'f-bearing s', 3);
      g = G(svg, 'f19-21'); rc(g, X0 - 30, CY - 40, 14, 80, 'f-steel s', 2);
      // buje
      A.boss = G(svg, 'f19-03'); rc(A.boss, X0 + 50, 210, 22, 240, 'f-steel s', 3); rc(A.boss, X0 + 50, 210, 230, 14, 'f-steel s'); rc(A.boss, X0 + 50, 436, 230, 14, 'f-steel s');
      g = G(svg, 'f19-16'); rc(g, X0 + 72, CY - 16, 18, 32, 'f-steel s', 2);
      g = G(svg, 'f19-14'); rc(g, X0 + 74, 230, 6, 200, 'f-ring', 2);
      // paquete de discos (orden del dibujo: interior → exterior)
      var seq = ['f19-04'];
      for (var i = 0; i < 7; i++) { seq.push('f19-08'); seq.push('f19-05'); }
      seq.push('f19-06'); seq.push('f19-04'); seq.push('f19-07'); seq.push('f19-04');
      A.plates = seq.map(function (id, k) {
        var fr = /f19-0[45]/.test(id), gg = G(svg, id);
        var r = fr ? rc(gg, 0, 176, 7, 308, 'f-bearing s', 2) : rc(gg, 0, 226, 5, 208, 'f-steel s', 1);
        return { g: gg, k: k, fr: fr };
      });
      // plato de presión, muelles, tornillos y plato 2
      A.pp = G(svg, 'f19-09'); el('path', { d: 'M0 190H22V470H0Z M22 300H60V360H22Z', class: 'f-alu2 s' }, A.pp);
      A.springs = [250, 330, 410].map(function (y) { var gg = G(svg, 'f19-10'); var pl = el('polyline', { class: 'spring' }, gg); return { pl: pl, y: y }; });
      A.screws = G(svg, 'f19-11'); A.plate2 = G(svg, 'f19-12'); rc(A.plate2, 0, 230, 8, 200, 'f-steel s', 2);
      [250, 330, 410].forEach(function (y) { rc(A.screws, 0, y - 3, 70, 6, 'f-steel s', 1); });
      // varilla y palanca de empuje
      A.rod = G(svg, 'f19-22'); rc(A.rod, 0, CY - 5, 120, 10, 'f-steel s', 3);
      A.lever = G(svg, 'f19-23'); el('path', { d: 'M0 -40L14 -40L14 40L0 40Z', class: 'f-rocker s' }, A.lever);
      g = G(svg, 'f19-29'); ci(g, 700, 280, 9, 'f-steel s'); el('text', { x: 700, y: 262, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'cable ↑';
      // levas asistidas / antirrebote (esquema)
      A.cam = el('g', {}, svg);
      el('text', { x: 40, y: 80, class: 'svgtitle' }, svg).textContent = 'Levas asistidas y antirrebote (esquema)';
      A.camTxt = el('text', { x: 40, y: 100, class: 'svgnote' }, svg);
      A.camA = el('path', { d: 'M40 140L80 120L120 140', fill: 'none', stroke: 'var(--stroke)', 'stroke-width': 3 }, svg);
      A.camB = el('path', { d: 'M40 132L80 112L120 132', fill: 'none', stroke: 'var(--accent)', 'stroke-width': 3 }, svg);
      // velocidades
      A.spd = el('text', { x: 380, y: 610, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      api.illus(-120, 650, 'Grosores, separaciones y forma de las levas: ILUSTRATIVOS');
      var st = A.st = { ppx: 0 };
      api.labels([
        { id: 'f17-12', side: 'R', x: 720, y: 140, text: 'Tapa del embrague', anchor: function () { return [640, 190]; } },
        { id: 'f19-29', side: 'R', x: 720, y: 240, text: 'Eje de la palanca\n(cable de la maneta)', anchor: function () { return [700, 289]; } },
        { id: 'f19-23', side: 'R', x: 720, y: 330, text: 'Palanca de empuje', anchor: function () { return [st.ppx + 166, CY + 20]; } },
        { id: 'f19-22', side: 'R', x: 720, y: 370, text: 'Varilla de empuje', anchor: function () { return [st.ppx + 100, CY + 5]; } },
        { id: 'f19-10', side: 'R', x: 720, y: 410, text: 'Muelles (3)', anchor: function () { return [st.ppx + 48, 414]; } },
        { id: 'f19-11', side: 'R', x: 720, y: 440, text: 'Tornillos de los muelles', anchor: function () { return [st.ppx + 80, 410]; } },
        { id: 'f19-12', side: 'R', x: 720, y: 470, text: 'Plato de presión 2', anchor: function () { return [st.ppx + 64, 440]; } },
        { id: 'f19-09', side: 'R', x: 720, y: 500, text: 'Plato de presión\n(con levas)', anchor: function () { return [st.ppx + 6, 470]; } },
        { id: 'f19-04', side: 'R', x: 720, y: 560, text: 'Discos de fricción 2 (3)', anchor: function () { return [A.plates[18].x + 3, 484]; } },
        { id: 'f20-01', side: 'L', x: 30, y: 300, text: 'Eje principal', anchor: function () { return [140, CY]; } },
        { id: 'f19-21', side: 'L', x: 30, y: 200, text: 'Piñón trasero\n(¿bomba de aceite?)', anchor: function () { return [X0 - 24, CY - 40]; } },
        { id: 'f19-17', side: 'L', x: 30, y: 360, text: 'Rodamiento', anchor: function () { return [X0 + 20, CY + 22]; } },
        { id: 'f19-01', side: 'L', x: 30, y: 410, text: 'Campana\n(engranaje primario 67)', anchor: function () { return [X0 + 4, 450]; } },
        { id: 'f03-01', side: 'L', x: 30, y: 520, text: 'Cigüeñal\n(engranaje primario 41)', anchor: function () { return [X0 - 40, 500]; } },
        { id: 'f19-03', side: 'L', x: 30, y: 250, text: 'Buje del embrague', anchor: function () { return [X0 + 52, 230]; } },
        { id: 'f19-16', side: 'L', x: 30, y: 160, text: 'Tuerca del buje', anchor: function () { return [X0 + 80, CY - 16]; } },
        { id: 'f19-14', side: 'L', x: 30, y: 460, text: 'Muelle amortiguador', anchor: function () { return [X0 + 77, 420]; } },
        { id: 'f19-05', side: 'L', x: 30, y: 600, text: 'Discos de fricción (7)', anchor: function () { return [A.plates[2].x + 3, 484]; } },
        { id: 'f19-08', side: 'L', x: 30, y: 630, text: 'Discos de acero (7)', anchor: function () { return [A.plates[1].x + 2, 434]; } }
      ]);
    },
    update: function (phi, api) {
      var A = api.state, c = T.clutch, gap = 3.2 * c, x = X0 + 84;
      A.plates.forEach(function (p) { p.x = x; p.g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)'); x += (p.fr ? 7 : 5) + 1.5 + gap; });
      var ppx = x + 4; A.st.ppx = ppx;
      A.pp.setAttribute('transform', 'translate(' + ppx.toFixed(1) + ' 0)');
      A.plate2.setAttribute('transform', 'translate(' + (ppx + 70).toFixed(1) + ' 0)');
      A.screws.setAttribute('transform', 'translate(' + (X0 + 280 - 0) + ' 0)');
      A.springs.forEach(function (s) {
        var a = ppx + 22, b = ppx + 70, pts = [], N = 6;
        for (var i = 0; i <= 2 * N; i++) pts.push((a + (b - a) * i / (2 * N)).toFixed(1) + ',' + (s.y + (i % 2 ? 9 : -9) * (i === 0 || i === 2 * N ? 0 : 1)).toFixed(1));
        s.pl.setAttribute('points', pts.join(' '));
      });
      A.rod.setAttribute('transform', 'translate(' + (ppx + 40).toFixed(1) + ' 0)');
      A.lever.setAttribute('transform', 'translate(' + (ppx + 160).toFixed(1) + ' ' + CY + ') rotate(' + (-14 * c).toFixed(1) + ')');
      // corona dentada que gira (marca de giro)
      var sp = T.speeds(), rotB = phi / T.PRIMARY;
      A.teeth.innerHTML = '';
      for (var k = 0; k < 6; k++) { var yy = 474 + ((rotB * 0.4 + k * 10) % 60); rc(A.teeth, X0 - 6, yy, 30, 3, 'f-ring'); }
      // levas
      var acel = A.mode !== 'red';
      A.camB.setAttribute('transform', acel ? 'translate(-6 -6)' : 'translate(6 6)');
      A.camTxt.textContent = acel ? 'Acelerando: las levas aprietan más los discos (asistencia; permite muelles más suaves y maneta ligera)' : 'Reduciendo de golpe: las levas separan un poco el plato y el embrague patina (antirrebote; la rueda no salta)';
      A.spd.textContent = 'Motor ' + R1.fmtInt(sp.engine) + ' rpm → campana ' + R1.fmtInt(sp.basket) + ' rpm → eje principal ' + (c < 0.5 ? R1.fmtInt(sp.main) + ' rpm' : 'libre (embrague desacoplado)');
    }
  };
})();
