/* Corte 2D: recorrido del aire, de la toma delantera al silenciador (fase 4).
   Piezas: catálogo figs. 1, 11-15. YCC-T, YCC-I con 2 posiciones, 2 inyectores por cilindro, escape 4-2-1 con EXUP: Yamaha y prensa.
   ILUSTRATIVO: régimen en que cambian las trompetas, entra el inyector secundario y abre la EXUP (no publicados);
   posiciones y recorridos del dibujo. */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, K = R1.K;
  var AIR = '#6fb6ef', MIX = '#58b56a', GAS = '#9a8f86', AIS = '#3fc1c9';

  window.R1_VIEWS.aire = {
    titulo: '10 · Recorrido del aire',
    fase: 4,
    crank: true,
    viewBox: '-120 30 1040 660',
    viewBoxCompact: '20 30 780 660',
    aria: 'Recorrido del aire: toma delantera, caja del filtro, trompetas YCC-I, cuerpos de aceleración YCC-T, inyectores, culata, cilindro, colectores, cámara con válvula EXUP, silenciador y sistema de inducción de aire',
    nota: 'El aire entra por la toma delantera, se limpia en el filtro y espera en la caja del filtro. Las trompetas (YCC-I) cambian de largo según las vueltas, las mariposas (YCC-T, acelerador electrónico) dejan pasar más o menos aire y los inyectores añaden la gasolina. Tras la combustión, los gases salen por los colectores 4-2-1 a la cámara bajo el motor, donde la válvula EXUP ajusta el paso, y salen por el silenciador. El sistema de inducción de aire (AIS) mete aire fresco en los conductos de escape. Los regímenes exactos de cada cambio no están publicados: son ilustrativos.',
    partes: ['f13-15', 'f13-02', 'f11-06', 'f11-30', 'f11-26', 'f11-15', 'f11-10', 'f11-28', 'f12-01', 'f12-21', 'f12-22', 'f12-19', 'f11-02', 'f01-01', 'f02-01', 'f15-01', 'f15-12', 'f15-02', 'f15-27', 'f15-07', 'f15-18', 'f14-01', 'f14-02', 'f01-26'],
    extra: function (bar, api) {
      var T = R1.trans;
      bar.innerHTML = '<label class="ctl">Puño del acelerador <input type="range" min="0" max="100" step="1" value="30" data-k="thr"><output>30 %</output></label>' +
        '<label class="ctl">Motor <input type="range" min="1200" max="14000" step="100" value="' + T.rpm + '" data-k="rpm"><output></output></label>';
      var thr = bar.querySelector('[data-k=thr]'), rpm = bar.querySelector('[data-k=rpm]'), o = bar.querySelectorAll('output');
      function sync() { api.state.thr = +thr.value / 100; T.rpm = +rpm.value; o[0].textContent = thr.value + ' %'; o[1].textContent = R1.fmtInt(T.rpm) + ' rpm'; api.refresh(); }
      thr.addEventListener('input', sync); rpm.addEventListener('input', function () { T.set('rpm', +rpm.value); sync(); });
      sync();
    },
    build: function (svg, api) {
      var A = api.state, g; A.thr = 0.3;
      // toma de aire y conducto (delante a la izquierda)
      g = G(svg, 'f13-15'); rc(g, -100, 250, 26, 70, 'f-ring', 6);
      g = G(svg, 'f13-02'); el('path', { d: 'M-74 262C0 262 20 150 120 150V200C40 200 10 310 -74 310Z', class: 'f-alu s' }, g);
      el('text', { x: -100, y: 240, class: 'svgnote' }, svg).textContent = '← aire al avanzar';
      // caja del filtro
      g = G(svg, 'f11-06'); el('path', { d: 'M120 140H420V260H120Z', class: 'f-alu s', opacity: .85 }, g);
      g = G(svg, 'f11-26'); el('path', { d: 'M120 140Q270 60 420 140Z', class: 'f-alu2 s' }, g);
      g = G(svg, 'f11-30'); rc(g, 128, 152, 18, 96, 'f-ceramic s', 2); for (var y = 156; y < 246; y += 6) el('line', { x1: 130, y1: y, x2: 144, y2: y, stroke: 'var(--muted)', 'stroke-width': .7 }, g);
      // trompetas YCC-I y su motor
      A.funnel = G(svg, 'f11-15'); A.funTop = el('path', { class: 'f-steel s' }, A.funnel);
      g = G(svg, 'f11-10'); rc(g, 360, 200, 46, 30, 'f-rocker s', 5);
      A.inj2 = G(svg, 'f11-28'); el('path', { d: 'M282 108L296 108L294 140L284 140Z', class: 'f-steel s' }, A.inj2);
      A.spray2 = el('path', { d: 'M289 142L276 176L302 176Z', fill: MIX, opacity: 0 }, svg);
      // cuerpo de aceleración con la mariposa
      g = G(svg, 'f12-01'); rc(g, 262, 260, 54, 70, 'f-alu2 s', 4); A.butterfly = el('line', { stroke: 'var(--stroke)', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
      g = G(svg, 'f12-21'); rc(g, 200, 276, 30, 22, 'f-ring', 4);
      g = G(svg, 'f12-22'); rc(g, 318, 276, 22, 22, 'f-ring', 4);
      A.inj1 = G(svg, 'f12-19'); el('path', { d: 'M318 312L340 300L344 310L322 322Z', class: 'f-steel s' }, A.inj1);
      A.spray1 = el('path', { d: 'M318 320L296 344L310 350Z', fill: MIX, opacity: 0 }, svg);
      // unión de admisión, culata, cilindro
      g = G(svg, 'f11-02'); rc(g, 266, 330, 46, 22, 'f-ring', 4);
      g = G(svg, 'f01-01'); el('path', { d: 'M240 352H600V430H240Z', class: 'f-head s' }, g);
      el('path', { d: 'M289 352C300 400 360 410 380 430', class: 'port' }, g); el('path', { d: 'M560 352C540 400 480 410 460 430', class: 'port' }, g);
      g = G(svg, 'f02-01'); rc(g, 360, 430, 120, 150, 'f-block s', 3); A.cylGas = rc(svg, 372, 430, 96, 60, 'nopt');
      A.pis = rc(svg, 374, 470, 92, 34, 'f-alu s', 3); A.pis.classList.add('nopt');
      // AIS: válvula de corte → manguera → válvula de láminas → conducto de escape
      g = G(svg, 'f14-01'); rc(g, 440, 196, 40, 32, 'f-alu2 s', 5);
      g = G(svg, 'f14-02'); el('path', { d: 'M480 212C560 212 590 260 590 300', fill: 'none', stroke: 'var(--ring)', 'stroke-width': 7 }, g);
      g = G(svg, 'f01-26'); rc(g, 576, 300, 30, 20, 'f-steel s', 3);
      // escape: colectores 4-2-1, cámara con EXUP, silenciador
      g = G(svg, 'f15-01'); el('path', { d: 'M600 400C700 400 720 470 720 560Q720 620 640 620H470', fill: 'none', stroke: 'var(--steel)', 'stroke-width': 22, 'stroke-linecap': 'round' }, g);
      g = G(svg, 'f15-12'); rc(g, 700, 470, 14, 30, 'f-ring', 3);
      g = G(svg, 'f15-02'); rc(g, 300, 590, 180, 70, 'f-alu2 s', 12);
      A.exup = G(svg, 'f15-27'); rc(A.exup, 560, 520, 40, 28, 'f-rocker s', 5);
      A.pul = G(svg, 'f15-07'); ci(A.pul, 400, 625, 13, 'f-steel s'); A.flap = el('line', { x1: 400, y1: 610, x2: 400, y2: 640, stroke: 'var(--stroke)', 'stroke-width': 5, 'stroke-linecap': 'round' }, A.pul);
      el('path', { d: 'M560 534C480 540 430 600 410 618', fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, svg);
      g = G(svg, 'f15-18'); el('path', { d: 'M300 600H160Q120 600 120 630Q120 660 160 660H300', class: 'f-ti s' }, g);
      el('text', { x: 110, y: 690, class: 'svgnote' }, svg).textContent = '← salen los gases';
      // humo a la salida del silenciador (forma y color ILUSTRATIVOS)
      A.smoke = [0, 1, 2, 3, 4, 5, 6].map(function () { var c = ci(svg, 118, 630, 8, 'nopt'); c.setAttribute('fill', '#8d939b'); c.setAttribute('opacity', 0); return c; });
      // flujos
      A.fAir = R1.mkFlow(svg, 'M-90 285C0 285 20 175 130 175H250C270 175 280 160 289 170V300', { n: 22, color: AIR, r: 3.4 });
      A.fMix = R1.mkFlow(svg, 'M289 300V352C300 400 360 410 380 440', { n: 8, color: MIX, r: 3.4 });
      A.fExh = R1.mkFlow(svg, 'M460 440C480 410 540 400 600 400C700 400 720 470 720 560Q720 620 640 620H480L300 625H130', { n: 24, color: GAS, r: 3.6 });
      A.fAis = R1.mkFlow(svg, 'M440 212H460C560 212 590 260 590 310L560 360', { n: 8, color: AIS, r: 2.8 });
      A.info = el('text', { x: 400, y: 70, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      A.info2 = el('text', { x: 400, y: 92, 'text-anchor': 'middle', class: 'svgnote' }, svg);
      api.illus(-100, 720, 'Regímenes de YCC-I, inyector secundario y EXUP: ILUSTRATIVOS (no publicados)');
      var L = function (id, side, y, text, ax, ay) { return { id: id, side: side, x: side === 'L' ? 100 : 780, y: y, text: text, anchor: typeof ax === 'function' ? ax : function () { return [ax, ay]; } }; };
      api.labels([
        L('f13-15', 'L', 340, 'Toma de aire\ndelantera', -88, 320),
        L('f13-02', 'L', 120, 'Conducto de aire', 60, 190),
        L('f11-30', 'L', 400, 'Filtro de aire', 136, 240),
        L('f11-06', 'L', 450, 'Caja del filtro', 160, 258),
        L('f12-21', 'L', 500, 'Sensor del puño\n(APS)', 202, 290),
        L('f11-02', 'L', 550, 'Unión de admisión', 268, 346),
        L('f15-18', 'L', 610, 'Silenciador', 140, 640),
        L('f15-02', 'L', 660, 'Cámara de escape', 310, 650),
        L('f11-26', 'R', 60, 'Tapa de la caja', 380, 118),
        L('f11-28', 'R', 100, 'Inyector secundario', 296, 120),
        L('f11-15', 'R', 140, 'Trompetas YCC-I', function () { return [300, A.funY + 4]; }),
        L('f11-10', 'R', 180, 'Motor YCC-I', 404, 214),
        L('f14-01', 'R', 220, 'Válvula de corte\nde aire (AIS)', 478, 206),
        L('f14-02', 'R', 262, 'Manguera del AIS', 560, 230),
        L('f12-22', 'R', 296, 'Sensor de mariposas\n(TPS)', 338, 286),
        L('f01-26', 'R', 330, 'Válvula de láminas', 604, 310),
        L('f12-01', 'R', 370, 'Cuerpo de aceleración\n(YCC-T, mariposa)', 314, 300),
        L('f12-19', 'R', 410, 'Inyector primario', 340, 306),
        L('f01-01', 'R', 440, 'Culata', 598, 420),
        L('f15-01', 'R', 480, 'Colectores 4-2-1', 718, 520),
        L('f15-12', 'R', 520, 'Sensor de oxígeno', 712, 486),
        L('f02-01', 'R', 560, 'Cilindro', 478, 560),
        L('f15-27', 'R', 600, 'Servomotor EXUP', 598, 534),
        L('f15-07', 'R', 640, 'Válvula EXUP (polea)', 412, 625)
      ]);
    },
    update: function (phi, api) {
      var A = api.state, rpm = R1.trans.rpm, thr = A.thr;
      var high = rpm >= 9000;            // ILUSTRATIVO: régimen de cambio de las trompetas no publicado
      var sec = rpm >= 7000 && thr > 0.4; // ILUSTRATIVO
      var exupOpen = Math.min(1, Math.max(0, (rpm - 5000) / 5000)); // ILUSTRATIVO
      // trompeta: larga o corta
      var top = high ? 186 : 160; A.funY = top;
      A.funTop.setAttribute('d', 'M268 ' + top + 'Q266 ' + (top - 14) + ' 256 ' + (top - 16) + 'H322Q312 ' + (top - 14) + ' 310 ' + top + 'V260H268Z');
      // mariposa
      var ang = 90 - thr * 80, r = 22, cx = 289, cy = 292;
      A.butterfly.setAttribute('x1', (cx - r * Math.cos(R1.rad(ang))).toFixed(1)); A.butterfly.setAttribute('y1', (cy - r * Math.sin(R1.rad(ang))).toFixed(1));
      A.butterfly.setAttribute('x2', (cx + r * Math.cos(R1.rad(ang))).toFixed(1)); A.butterfly.setAttribute('y2', (cy + r * Math.sin(R1.rad(ang))).toFixed(1));
      // inyecciones durante la admisión del cilindro 1
      var al = K.local(phi, 1), intake = al >= 360 && al < 540;
      A.spray1.setAttribute('opacity', intake && thr > 0.02 ? .85 : 0);
      A.spray2.setAttribute('opacity', intake && sec ? .85 : 0);
      // pistón y gas
      var drop = K.pistonDrop(al % 360) * 1.6;
      A.pis.setAttribute('y', (440 + drop).toFixed(1));
      A.cylGas.setAttribute('height', Math.max(2, drop + 10).toFixed(1)); A.cylGas.setAttribute('fill', K.gasColor(al));
      // EXUP
      A.flap.setAttribute('transform', 'rotate(' + (exupOpen * 80).toFixed(1) + ' 400 625)');
      var sp = 0.4 + rpm / 14000 * 1.6, t = phi / 720 * sp;
      A.fAir.update(t, thr > 0.02); A.fMix.update(t * 1.2, intake && thr > 0.02);
      A.fExh.update(t, true);
      A.smoke.forEach(function (c, i) {
        var age = (((t * 1.4 + i / A.smoke.length) % 1) + 1) % 1;
        c.setAttribute('cx', (116 - 60 * age).toFixed(1)); c.setAttribute('cy', (642 - 6 * Math.sin(i * 2.1) * age).toFixed(1));
        c.setAttribute('r', (5 + 11 * age).toFixed(1)); c.setAttribute('opacity', (0.5 * (1 - age) * Math.min(1, age * 8)).toFixed(2));
        c.setAttribute('fill', age < 0.15 ? '#e0874a' : '#8d939b');
      }); A.fAis.update(t * 0.8, thr > 0.05);
      A.info.textContent = 'Puño ' + Math.round(thr * 100) + ' % · ' + R1.fmtInt(rpm) + ' rpm · trompetas ' + (high ? 'cortas' : 'largas') + ' · inyector secundario ' + (sec ? 'activo' : 'parado') + ' · EXUP ' + Math.round(exupOpen * 100) + ' % abierta';
      A.info2.textContent = 'Los umbrales de cambio del dibujo son ilustrativos: Yamaha no publica a qué régimen cambia cada sistema.';
    }
  };
})();
