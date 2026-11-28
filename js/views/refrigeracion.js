/* Corte 2D: circuito de refrigeración (fase 2).
   Piezas: catálogo figs. 6 y 7. Capacidades y refrigerante: manuales del propietario.
   Conexiones según el dibujo de la fig. 7 (manguera 11: termostato → radiador; manguera 19: radiador → bomba).
   Termostato: abre a 71 °C y del todo a 85 °C (manual de servicio 2015, pág. 2-3). Temperatura del ventilador: NO PUBLICADA.
   Recorrido (manual de servicio, págs. 2-51 a 2-54): bomba → tubería de salida → cilindros y culata → termostato → radiador →
   tubería de entrada de la bomba. Recorrido interno por el motor y posiciones: ILUSTRATIVOS. */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci;
  var WAT = '#2f86d8', HOT = '#e4572e';

  window.R1_VIEWS.refrigeracion = {
    titulo: '7 · Circuito de refrigeración',
    fase: 2,
    crank: true,
    viewBox: '-120 40 920 620',
    viewBoxCompact: '20 40 600 620',
    aria: 'Circuito de refrigeración: bomba de agua, camisas del motor, termostato, radiador, ventiladores, tapa y depósito',
    nota: 'La bomba de agua empuja el refrigerante por las camisas del cilindro y la culata. Con el motor frío el termostato está cerrado y el líquido no va al radiador; cuando el motor se calienta, se abre y el líquido pasa por el radiador, donde el aire lo enfría. Si la moto va lenta, los ventiladores ayudan. El termostato empieza a abrir a 71 °C y está del todo abierto a 85 °C (manual de servicio 2015); la temperatura a la que arrancan los ventiladores no está publicada. El recorrido sigue los diagramas del manual de servicio (págs. 2-51 a 2-54): bomba, cilindros y culata, termostato, radiador y vuelta a la bomba.',
    partes: ['f06-01', 'f06-02', 'f06-15', 'f07-03', 'f07-04', 'f07-11', 'f07-12', 'f07-13', 'f07-14', 'f07-19', 'f07-21', 'f07-31', 'f07-33', 'f02-01', 'f01-01'],
    extra: function (bar, api) {
      bar.innerHTML = '<span class="ctl">Motor:</span><span class="chips" role="radiogroup" aria-label="Temperatura del motor">' +
        '<button class="chip" type="button" role="radio" data-t="0">Frío</button><button class="chip" type="button" role="radio" data-t="1">Templado</button><button class="chip" type="button" role="radio" data-t="2">Caliente y parado</button></span>' +
        '<span class="small" style="margin:0">(termostato: abre a 71 °C, del todo a 85 °C · manual de servicio; ventiladores: temperatura no publicada)</span>';
      function set(v) { api.state.temp = v; bar.querySelectorAll('[data-t]').forEach(function (b) { var on = +b.getAttribute('data-t') === v; b.setAttribute('aria-checked', on); }); api.refresh(); }
      bar.querySelectorAll('[data-t]').forEach(function (b) { b.addEventListener('click', function () { set(+b.getAttribute('data-t')); }); });
      set(1);
    },
    build: function (svg, api) {
      var A = api.state, g; A.temp = 1;
      // radiador (delante), tapa y ventiladores
      g = G(svg, 'f07-12'); el('path', { d: 'M70 140Q60 280 70 430H170Q160 280 170 140Z', class: 'f-alu s' }, g);
      for (var y = 152; y < 424; y += 8) el('line', { x1: 74, y1: y, x2: 166, y2: y, stroke: 'var(--stroke)', 'stroke-width': .6, opacity: .7 }, g);
      g = G(svg, 'f07-21'); rc(g, 100, 120, 30, 16, 'f-steel s', 4);
      A.fans = [['f07-13', 210], ['f07-14', 350]].map(function (f) { var gg = G(svg, f[0]); ci(gg, 186, f[1], 34, 'f-void s'); var bl = el('g', {}, gg); for (var i = 0; i < 5; i++) el('path', { d: 'M0 0L28 -8L28 8Z', class: 'f-rocker s', transform: 'rotate(' + i * 72 + ')' }, bl); ci(gg, 186, f[1], 6, 'f-steel s'); return { bl: bl, y: f[1] }; });
      el('text', { x: 40, y: 100, class: 'svgnote' }, svg).textContent = '← aire al avanzar';
      // depósito de expansión
      g = G(svg, 'f07-31'); el('path', { d: 'M40 470H120V540Q120 550 110 550H50Q40 550 40 540Z', class: 'f-ceramic s' }, g); rc(g, 44, 512, 72, 34, 'water');
      g = G(svg, 'f07-33'); rc(g, 64, 460, 22, 10, 'f-steel s', 2);
      el('path', { d: 'M115 128C30 140 30 400 75 462', fill: 'none', stroke: 'var(--ring)', 'stroke-width': 3, 'stroke-dasharray': '5 3' }, svg);
      // motor: bloque y culata con camisas de agua
      g = G(svg, 'f02-01'); rc(g, 330, 260, 260, 150, 'f-block s', 4); rc(g, 344, 274, 232, 122, 'water');
      g = G(svg, 'f01-01'); rc(g, 330, 180, 260, 80, 'f-head s', 4); rc(g, 344, 192, 232, 56, 'water');
      [370, 430, 490, 550].forEach(function (x) { rc(svg, x - 20, 284, 40, 100, 'f-void s').classList.add('nopt'); });
      el('text', { x: 460, y: 420, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'camisas de agua del cilindro y la culata';
      // termostato (delante, arriba de la culata)
      A.thG = G(svg, 'f07-03'); rc(A.thG, 260, 170, 60, 44, 'f-alu2 s', 6);
      A.th = G(svg, 'f07-04'); A.thValve = rc(A.th, 278, 186, 24, 12, 'f-steel s', 3);
      // bomba de agua (abajo)
      A.pump = G(svg, 'f06-01'); ci(A.pump, 470, 500, 40, 'f-alu2 s');
      A.imp = G(svg, 'f06-02'); A.impR = el('g', {}, A.imp); for (var j = 0; j < 6; j++) el('path', { d: 'M0 0L24 -5L24 5Z', class: 'f-steel s', transform: 'rotate(' + j * 60 + ')' }, A.impR); ci(A.imp, 470, 500, 6, 'f-void s');
      g = G(svg, 'f06-15'); el('path', { d: 'M470 460V410', fill: 'none', stroke: 'var(--steel)', 'stroke-width': 14 }, g);
      // mangueras del radiador (según dibujo fig. 7)
      g = G(svg, 'f07-11'); el('path', { d: 'M260 192C220 192 230 150 170 150', fill: 'none', stroke: 'var(--ring)', 'stroke-width': 12 }, g);
      g = G(svg, 'f07-19'); el('path', { d: 'M170 420C260 420 300 500 430 500', fill: 'none', stroke: 'var(--ring)', 'stroke-width': 12 }, g);
      // flujos
      A.fEng = R1.mkFlow(svg, 'M470 460V400H360V280H360V200H560V280H560V400H470', { n: 18, color: WAT });
      A.fRad = R1.mkFlow(svg, 'M360 200H300C220 192 230 150 170 150Q160 280 170 420C260 420 300 500 430 500H470V460', { n: 22, color: WAT });
      A.fLoop = R1.mkFlow(svg, 'M360 210H330V440H470', { n: 8, color: HOT });
      A.state2 = el('text', { x: 320, y: 600, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      api.illus(40, 640, 'Posiciones y recorrido interno: ILUSTRATIVOS');
      api.labels([
        { id: 'f07-21', side: 'L', x: 40, y: 70, text: 'Tapa del radiador', anchor: function () { return [104, 124]; } },
        { id: 'f07-12', side: 'R', x: 640, y: 450, text: 'Radiador', anchor: function () { return [168, 300]; }, bdx: -40 },
        { id: 'f07-31', side: 'L', x: 30, y: 590, text: 'Depósito de expansión', anchor: function () { return [60, 545]; } },
        { id: 'f07-33', side: 'R', x: 640, y: 560, text: 'Tapa del depósito', anchor: function () { return [86, 464]; } },
        { id: 'f07-13', side: 'R', x: 640, y: 230, text: 'Ventilador (ref. 13)', anchor: function () { return [220, 210]; } },
        { id: 'f07-14', side: 'R', x: 640, y: 330, text: 'Ventilador (ref. 14)', anchor: function () { return [220, 350]; } },
        { id: 'f07-11', side: 'R', x: 640, y: 100, text: 'Manguera 3\n(termostato → radiador)', anchor: function () { return [215, 158]; } },
        { id: 'f07-03', side: 'R', x: 640, y: 150, text: 'Caja del termostato', anchor: function () { return [318, 176]; } },
        { id: 'f07-04', side: 'R', x: 640, y: 180, text: 'Termostato (válvula)', anchor: function () { return [302, 192]; } },
        { id: 'f01-01', side: 'R', x: 640, y: 214, text: 'Culata', anchor: function () { return [590, 214]; } },
        { id: 'f02-01', side: 'R', x: 640, y: 290, text: 'Cilindro (camisas)', anchor: function () { return [590, 300]; } },
        { id: 'f06-15', side: 'R', x: 640, y: 400, text: 'Tubo 1 de la bomba', anchor: function () { return [477, 430]; } },
        { id: 'f07-19', side: 'R', x: 640, y: 480, text: 'Manguera 7\n(radiador → bomba)', anchor: function () { return [330, 470]; } },
        { id: 'f06-01', side: 'R', x: 640, y: 514, text: 'Bomba de agua', anchor: function () { return [510, 500]; } },
        { id: 'f06-02', side: 'R', x: 640, y: 540, text: 'Rodete (eje de la bomba)', anchor: function () { return [480, 508]; } }
      ]);
    },
    update: function (phi, api) {
      var A = api.state, t = phi / 720 * 1.6, open = A.temp >= 1, fan = A.temp === 2;
      A.fEng.update(t, true);
      A.fRad.update(t, open);
      A.fLoop.update(t * 1.4, !open);
      A.thValve.setAttribute('y', open ? 200 : 186);
      A.thValve.setAttribute('height', open ? 6 : 12);
      A.impR.setAttribute('transform', 'translate(470 500) rotate(' + (phi * 2).toFixed(1) + ')');
      A.fans.forEach(function (f) { f.bl.setAttribute('transform', 'translate(186 ' + f.y + ') rotate(' + (fan ? phi * 6 : 0).toFixed(1) + ')'); });
      A.state2.textContent = A.temp === 0 ? 'Motor frío (menos de 71 °C): termostato cerrado, el líquido se queda en el motor' : (A.temp === 1 ? 'Motor templado (de 71 a 85 °C): el termostato se abre y el líquido pasa por el radiador' : 'Caliente y parado: termostato abierto del todo (85 °C) y ventiladores en marcha');
    }
  };
})();
