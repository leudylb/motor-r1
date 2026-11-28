/* Corte 2D: circuito del aceite (fase 2).
   Piezas y su existencia: catálogo figs. 8, 9, 10 y 16. Cárter húmedo, capacidades: manuales del propietario.
   El ORDEN del recorrido (colador → bomba → válvula de seguridad → enfriador → filtro → conducto principal → cigüeñal,
   compensador, surtidores de los pistones y, por el conducto secundario, tensor y culata) es el del cuadro de engrase del
   manual de servicio 2015 (págs. 2-35 y 2-36). La POSICIÓN de cada pieza en el dibujo sigue siendo ILUSTRATIVA. */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci;
  var OIL = '#d89b1d';

  window.R1_VIEWS.aceite = {
    titulo: '6 · Circuito del aceite',
    fase: 2,
    crank: true,
    viewBox: '-100 40 860 640',
    viewBoxCompact: '30 40 590 640',
    aria: 'Circuito del aceite: cárter de aceite, colador, bomba, válvula de alivio, enfriador, filtro, conductos, cojinetes, rociadores y culata',
    nota: 'La bomba chupa el aceite del cárter de aceite a través del colador y lo empuja por el enfriador y el filtro hacia los cojinetes del cigüeñal y las bielas, los rociadores que enfrían los pistones y la culata; después cae por gravedad de vuelta al cárter. El orden del recorrido es el del cuadro de engrase del manual de servicio 2015 (págs. 2-35 y 2-36): colador, bomba (trocoidal), válvula de seguridad, enfriador, filtro y conducto principal; de ahí al cigüeñal, al eje compensador y a los surtidores de los pistones, y por un conducto secundario al tensor de la cadena y a la culata. Otra rama lleva aceite a la caja de cambios. Presión en caliente: 220 kPa a 5000 rpm y 80 °C (manual de servicio). La posición de cada pieza en el dibujo es ilustrativa.',
    partes: ['f10-06', 'f10-07', 'f10-09', 'f08-06', 'f08-01', 'f08-05', 'f10-03', 'f09-01', 'f09-06', 'f09-09', 'f10-01', 'f10-02', 'f08-21', 'f08-14', 'f16-04', 'f16-33', 'f16-01', 'f03-01', 'f05-01'],
    build: function (svg, api) {
      var A = api.state, g;
      // silueta del motor (cárter y culata)
      g = G(svg, 'f16-01');
      el('path', { d: 'M250 120H590V470H250Z', class: 'f-case s', opacity: .35 }, g);
      el('text', { x: 580, y: 140, 'text-anchor': 'end', class: 'svgnote' }, g).textContent = 'motor (silueta)';
      // árbol de levas (destino superior)
      g = G(svg, 'f05-01'); ci(g, 360, 160, 16, 'f-alu2 s'); ci(g, 470, 160, 16, 'f-alu2 s');
      // cigüeñal con sus apoyos
      A.crank = G(svg, 'f03-01'); ci(A.crank, 420, 360, 30, 'f-steel s'); A.crankArm = el('line', { x1: 420, y1: 360, x2: 420, y2: 335, stroke: 'var(--stroke)', 'stroke-width': 8, 'stroke-linecap': 'round' }, A.crank);
      // rociadores bajo los pistones
      g = G(svg, 'f16-04'); [330, 510].forEach(function (x) { el('path', { d: 'M' + (x - 6) + ' 300H' + (x + 6) + 'L' + (x + 3) + ' 290H' + (x - 3) + 'Z', class: 'f-steel s' }, g); });
      [330, 510].forEach(function (x) { rc(svg, x - 36, 220, 72, 40, 'f-alu s', 4).classList.add('nopt'); });
      el('text', { x: 420, y: 214, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'pistones';
      // cárter de aceite con el aceite
      A.pan = G(svg, 'f10-06');
      el('path', { d: 'M260 470H580L560 560Q555 575 540 575H300Q285 575 280 560Z', class: 'f-alu s' }, A.pan);
      el('path', { d: 'M272 520H568L558 560Q554 568 542 568H298Q286 568 282 560Z', class: 'oil' }, A.pan);
      el('text', { x: 560, y: 515, 'text-anchor': 'end', class: 'svgnote' }, A.pan).textContent = 'nivel de aceite';
      g = G(svg, 'f10-09'); rc(g, 300, 505, 240, 5, 'f-steel s');
      g = G(svg, 'f10-07'); rc(g, 412, 575, 16, 14, 'f-steel s', 2);
      g = G(svg, 'f16-33'); ci(g, 572, 500, 9, 'f-ceramic s'); el('line', { x1: 565, y1: 502, x2: 579, y2: 502, stroke: OIL, 'stroke-width': 3 }, g);
      // colador y bomba
      g = G(svg, 'f08-06'); el('path', { d: 'M300 556V440', fill: 'none', stroke: 'var(--steel)', 'stroke-width': 10 }, g); rc(g, 284, 548, 32, 14, 'f-steel s', 3);
      A.pump = G(svg, 'f08-01'); rc(A.pump, 280, 400, 70, 44, 'f-alu2 s', 6); A.rot = el('g', {}, A.pump); ci(A.rot, 0, 0, 14, 'f-steel s'); el('line', { x1: -10, y1: 0, x2: 10, y2: 0, stroke: 'var(--stroke)', 'stroke-width': 3 }, A.rot);
      // cadena de la bomba (hacia el lado del embrague: fase 3)
      g = G(svg, 'f08-05'); el('path', { d: 'M350 410L470 404M350 436L470 442', stroke: 'var(--chain)', 'stroke-width': 5, 'stroke-dasharray': '4 3' }, g); ci(g, 480, 423, 20, 'f-void s');
      el('text', { x: 480, y: 458, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'la mueve una cadena (fase 3)';
      // válvula de alivio
      g = G(svg, 'f10-03'); rc(g, 236, 404, 30, 22, 'f-steel s', 3);
      // enfriador de aceite y mangueras
      g = G(svg, 'f09-01'); rc(g, 70, 200, 70, 130, 'f-alu s', 4); for (var y = 210; y < 325; y += 9) el('line', { x1: 74, y1: y, x2: 136, y2: y, stroke: 'var(--stroke)', 'stroke-width': .7 }, g);
      el('text', { x: 105, y: 192, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = '↓ aire';
      var h1 = G(svg, 'f09-06'); el('path', { d: 'M280 420C200 420 190 330 140 320', fill: 'none', stroke: 'var(--ring)', 'stroke-width': 8 }, h1);
      var h2 = G(svg, 'f09-09'); el('path', { d: 'M140 215C200 215 180 470 196 470', fill: 'none', stroke: 'var(--ring)', 'stroke-width': 8 }, h2);
      // filtro sobre su perno de unión
      g = G(svg, 'f10-01'); rc(g, 214, 466, 36, 10, 'f-steel s', 2);
      g = G(svg, 'f10-02'); rc(g, 176, 470, 40, 64, 'f-alu2 s', 8); for (var k = 0; k < 6; k++) el('line', { x1: 180 + k * 6.5, y1: 474, x2: 180 + k * 6.5, y2: 530, stroke: 'var(--stroke)', 'stroke-width': .7 }, g);
      // conductos hacia el cigüeñal y la culata
      g = G(svg, 'f08-21'); el('path', { d: 'M250 471H390V390', fill: 'none', stroke: 'var(--steel)', 'stroke-width': 7 }, g);
      g = G(svg, 'f08-14'); el('path', { d: 'M600 360V176H486', fill: 'none', stroke: 'var(--steel)', 'stroke-width': 6 }, g);
      // flujo (ilustrativo)
      var dMain = 'M300 552V440L300 420H280C200 420 190 330 140 320L140 215C200 215 180 470 196 470H250H390V390L420 360';
      A.f1 = R1.mkFlow(svg, dMain, { n: 26, color: OIL, r: 3.4 });
      A.f2 = R1.mkFlow(svg, 'M390 380H600V176H486', { n: 12, color: OIL });
      A.f3 = R1.mkFlow(svg, 'M390 300H330V300M390 300H510', { n: 8, color: OIL });
      A.drips = [330, 420, 510, 365, 470].map(function (x, i) { return R1.mkFlow(svg, 'M' + x + ' ' + (i < 3 ? 260 : 176) + 'V520', { n: 3, color: OIL, r: 2.6 }); });
      A.relief = R1.mkFlow(svg, 'M251 426V500', { n: 3, color: OIL, r: 2.6 });
      api.illus(40, 640, 'Recorrido y posiciones: ILUSTRATIVOS');
      api.labels([
        { id: 'f09-01', side: 'L', x: 60, y: 160, text: 'Enfriador\nde aceite', anchor: function () { return [72, 230]; } },
        { id: 'f09-09', side: 'L', x: 60, y: 360, text: 'Manguera 2', anchor: function () { return [176, 360]; } },
        { id: 'f09-06', side: 'L', x: 60, y: 392, text: 'Manguera 1', anchor: function () { return [200, 380]; } },
        { id: 'f10-03', side: 'L', x: 60, y: 430, text: 'Válvula de alivio', anchor: function () { return [238, 415]; } },
        { id: 'f10-01', side: 'L', x: 60, y: 470, text: 'Perno de unión', anchor: function () { return [216, 470]; } },
        { id: 'f10-02', side: 'L', x: 60, y: 510, text: 'Filtro de aceite\n(cartucho)', anchor: function () { return [178, 505]; } },
        { id: 'f08-06', side: 'L', x: 60, y: 560, text: 'Colador\n(toma de aceite)', anchor: function () { return [286, 556]; } },
        { id: 'f10-07', side: 'L', x: 60, y: 600, text: 'Tapón de vaciado', anchor: function () { return [414, 584]; } },
        { id: 'f05-01', side: 'R', x: 640, y: 120, text: 'Árboles de levas', anchor: function () { return [486, 160]; } },
        { id: 'f08-14', side: 'R', x: 640, y: 200, text: 'Tubo de suministro 5\n(hacia la culata)', anchor: function () { return [600, 260]; } },
        { id: 'f16-04', side: 'R', x: 640, y: 290, text: 'Rociadores\n(enfrían los pistones)', anchor: function () { return [516, 296]; } },
        { id: 'f03-01', side: 'R', x: 640, y: 350, text: 'Cigüeñal y bielas', anchor: function () { return [450, 360]; } },
        { id: 'f08-21', side: 'R', x: 640, y: 384, text: 'Tubo de suministro 2', anchor: function () { return [390, 400]; } },
        { id: 'f08-01', side: 'R', x: 640, y: 414, text: 'Bomba de aceite', anchor: function () { return [350, 410]; } },
        { id: 'f08-05', side: 'R', x: 640, y: 444, text: 'Cadena de la bomba', anchor: function () { return [470, 442]; } },
        { id: 'f16-33', side: 'R', x: 640, y: 492, text: 'Mirilla de nivel', anchor: function () { return [580, 500]; } },
        { id: 'f10-09', side: 'R', x: 640, y: 522, text: 'Placa deflectora', anchor: function () { return [540, 507]; } },
        { id: 'f10-06', side: 'R', x: 640, y: 556, text: 'Cárter de aceite\n(R1: magnesio · R1S: aluminio)', anchor: function () { return [558, 560]; } },
        { id: 'f16-01', side: 'R', x: 640, y: 152, text: 'Cárter del motor', anchor: function () { return [590, 150]; } }
      ]);
    },
    update: function (phi, api) {
      var A = api.state, t = phi / 720 * 2;
      A.f1.update(t); A.f2.update(t * 1.3); A.f3.update(t * 1.6);
      A.drips.forEach(function (f, i) { f.update(t * 1.5 + i * .2); });
      A.relief.update(t * 1.2);
      A.rot.setAttribute('transform', 'translate(315 422) rotate(' + (phi * 1.5).toFixed(1) + ')');
      A.crankArm.setAttribute('transform', 'rotate(' + R1.wrap(phi, 360).toFixed(1) + ' 420 360)');
    }
  };
})();
