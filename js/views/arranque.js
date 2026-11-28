/* Corte 2D: arranque y generador (fase 4). Piezas: catálogo figs. 18, 43, 44.
   Cadena de mando según el dibujo de la fig. 18: motor de arranque → engranaje intermedio → engranaje grande
   con embrague de una vía → cigüeñal. Tamaños, dientes y posiciones: ILUSTRATIVOS. */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci;
  var S = { x: 450, y: 380, r: 110 }, I = { x: 325.2, y: 286.4, r: 46 }, M = { x: 277.2, y: 250.4, r: 14 }; // distancias entre centros = suma de radios (engranan)

  function gear(g, r, teeth, cls) {
    var d = '';
    for (var i = 0; i < teeth * 2; i++) { var a = i * Math.PI / teeth, rr = i % 2 ? r - 4 : r + 3; d += (i ? 'L' : 'M') + (rr * Math.cos(a)).toFixed(1) + ' ' + (rr * Math.sin(a)).toFixed(1); }
    el('path', { d: d + 'Z', class: (cls || 'f-steel') + ' s' }, g);
    ci(g, 0, 0, r * 0.5, 'f-alu2 s');
    el('line', { x1: 0, y1: 0, x2: 0, y2: -r * 0.8, stroke: 'var(--c-power)', 'stroke-width': 3 }, g);
  }

  window.R1_VIEWS.arranque = {
    titulo: '11 · Arranque y generador',
    fase: 4,
    crank: true,
    viewBox: '-170 40 1120 600',
    viewBoxCompact: '40 40 720 600',
    aria: 'Arranque: motor de arranque, engranaje intermedio, engranaje del arranque con embrague de una vía, cigüeñal y alternador',
    nota: 'Al pulsar el botón de arranque, el motor de arranque gira y, a través del engranaje intermedio, mueve el engranaje grande montado en el cigüeñal. Ese engranaje tiene dentro un embrague de una vía (rueda libre): cuando el motor arranca y gira más rápido, se suelta solo y el motor de arranque se detiene. En el otro extremo del cigüeñal, el rotor del alternador con imanes gira frente a las bobinas del estátor y genera la electricidad. Tamaños y dientes, ilustrativos.',
    partes: ['f44-01', 'f44-02', 'f18-03', 'f18-04', 'f18-01', 'f18-09', 'f03-01', 'f43-01', 'f43-02', 'f17-01'],
    extra: function (bar, api) {
      bar.innerHTML = '<button class="btn primary" type="button" data-s>Pulsar arranque</button><span class="small" style="margin:0">Mantén pulsado: el motor de arranque gira el cigüeñal; al soltar, el motor "arranca" y la rueda libre se separa.</span>';
      var b = bar.querySelector('[data-s]'), A = api.state;
      function on() { A.cranking = true; A.running = false; A.t0 = performance.now(); R1.setPlaying(true); }
      function off() { if (A.cranking) { A.cranking = false; A.running = true; } }
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off);
      b.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!A.cranking) on(); } });
      b.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') off(); });
    },
    build: function (svg, api) {
      var A = api.state, g; A.running = true; A.cranking = false; A.mAng = 0; A.iAng = 0;
      // motor de arranque
      A.motor = G(svg, 'f44-01'); rc(A.motor, 120, 220, 140, 60, 'f-alu s', 10); rc(A.motor, 258, 244, 16, 12, 'f-steel s'); el('text', { x: 190, y: 210, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'batería 12 V →';
      g = G(svg, 'f44-02'); rc(g, 140, 230, 16, 40, 'f-ring', 3);
      A.pin = el('g', {}, svg); gear(A.pin, M.r, 9);
      // engranaje intermedio y su eje
      A.idl = G(svg, 'f18-03'); gear(A.idl, I.r, 26);
      g = G(svg, 'f18-04'); ci(g, I.x, I.y, 8, 'f-steel s');
      // engranaje grande con la rueda libre, sobre el cigüeñal
      A.big = G(svg, 'f18-01'); gear(A.big, S.r, 60, 'f-alu2');
      A.ow = G(svg, 'f18-09'); A.owC = ci(A.ow, S.x, S.y, 56, 'f-bearing s'); A.owR = el('g', {}, A.ow);
      for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; ci(A.owR, 46 * Math.cos(a), 46 * Math.sin(a), 6, 'f-steel s'); }
      A.crank = G(svg, 'f03-01'); ci(A.crank, S.x, S.y, 30, 'f-steel s'); A.crankArm = el('line', { x1: S.x, y1: S.y, x2: S.x, y2: S.y - 26, stroke: 'var(--ink)', 'stroke-width': 6, 'stroke-linecap': 'round' }, A.crank);
      // eje del cigüeñal hacia el alternador
      rc(svg, S.x + 30, S.y - 10, 200, 20, 'f-steel s', 6).classList.add('nopt');
      el('text', { x: S.x + 130, y: S.y - 16, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'cigüeñal';
      // alternador: estátor fijo y rotor que gira, dentro de la tapa 1
      g = G(svg, 'f17-01'); el('path', { d: 'M690 250Q790 250 790 380Q790 510 690 510', fill: 'none', stroke: 'var(--stroke)', 'stroke-width': 4 }, g);
      A.rotor = G(svg, 'f43-01'); ci(A.rotor, 0, 0, 80, 'f-alu2 s'); A.mag = el('g', {}, A.rotor);
      for (var m = 0; m < 12; m++) { var b = m * Math.PI / 6; rc(A.mag, 66 * Math.cos(b) - 6, 66 * Math.sin(b) - 6, 12, 12, m % 2 ? 'f-ring' : 'f-steel'); }
      A.stat = G(svg, 'f43-02'); ci(A.stat, 690, 380, 52, 'f-bearing s');
      for (var s = 0; s < 12; s++) { var c = s * Math.PI / 6; rc(A.stat, 690 + 40 * Math.cos(c) - 5, 380 + 40 * Math.sin(c) - 5, 10, 10, 'f-steel'); }
      A.volt = el('text', { x: 690, y: 560, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      A.st = el('text', { x: 400, y: 600, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      api.illus(-150, 630, 'Tamaños, dientes y posiciones: ILUSTRATIVOS');
      api.labels([
        { id: 'f44-01', side: 'L', x: 0, y: 110, text: 'Motor de arranque', anchor: function () { return [160, 222]; } },
        { id: 'f44-02', side: 'L', x: 0, y: 270, text: 'Escobillas', anchor: function () { return [148, 264]; } },
        { id: 'f18-03', side: 'L', x: 0, y: 330, text: 'Engranaje intermedio', anchor: function () { return [I.x - I.r, I.y + 10]; } },
        { id: 'f18-04', side: 'L', x: 0, y: 370, text: 'Eje del intermedio', anchor: function () { return [I.x - 6, I.y + 4]; } },
        { id: 'f18-01', side: 'L', x: 0, y: 460, text: 'Engranaje del arranque', anchor: function () { return [S.x - S.r, S.y + 30]; } },
        { id: 'f18-09', side: 'L', x: 0, y: 510, text: 'Rueda libre\n(embrague de una vía)', anchor: function () { return [S.x - 50, S.y + 30]; } },
        { id: 'f03-01', side: 'L', x: 0, y: 560, text: 'Cigüeñal', anchor: function () { return [S.x - 20, S.y + 20]; } },
        { id: 'f17-01', side: 'R', x: 810, y: 230, text: 'Tapa 1\n(alternador)', anchor: function () { return [760, 290]; } },
        { id: 'f43-01', side: 'R', x: 810, y: 300, text: 'Rotor con imanes', anchor: function () { return [760, 340]; } },
        { id: 'f43-02', side: 'R', x: 810, y: 470, text: 'Estátor (bobinas)', anchor: function () { return [732, 400]; } }
      ]);
    },
    update: function (phi, api) {
      var A = api.state, crankRot = R1.wrap(phi, 360);
      // cuando arranca, el motor de arranque arrastra al cigüeñal; cuando el motor ya gira solo, el arranque se para
      if (A.cranking) { A.mAng += 24; A.iAng = -A.mAng * M.r / I.r; }
      var bigAng = A.cranking ? A.mAng * M.r / S.r : (A.bigAng || 0);
      A.bigAng = bigAng;
      A.pin.setAttribute('transform', 'translate(' + M.x + ' ' + M.y + ') rotate(' + A.mAng.toFixed(1) + ')');
      A.idl.setAttribute('transform', 'translate(' + I.x + ' ' + I.y + ') rotate(' + A.iAng.toFixed(1) + ')');
      A.big.setAttribute('transform', 'translate(' + S.x + ' ' + S.y + ') rotate(' + bigAng.toFixed(1) + ')');
      A.owR.setAttribute('transform', 'translate(' + S.x + ' ' + S.y + ') rotate(' + (A.cranking ? bigAng : crankRot).toFixed(1) + ')');
      A.crankArm.setAttribute('transform', 'rotate(' + crankRot.toFixed(1) + ' ' + S.x + ' ' + S.y + ')');
      A.rotor.setAttribute('transform', 'translate(690 380) rotate(' + crankRot.toFixed(1) + ')');
      A.owC.style.fill = A.cranking ? 'var(--c-power)' : '';
      A.st.textContent = A.cranking ? 'Arrancando: rueda libre trabada, el arranque mueve el cigüeñal' : 'En marcha: rueda libre suelta, el arranque queda quieto';
      A.volt.textContent = 'El alternador genera electricidad';
    }
  };
})();
