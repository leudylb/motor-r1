/* Corte 2D: distribución. La cadena une el piñón del cigüeñal con los dos árboles de levas,
   que giran a la mitad de velocidad (principio del motor de 4 tiempos).
   Tamaños de piñones, número de dientes y forma de las guías: ILUSTRATIVOS. Lado del tensor y de cada guía: según el dibujo de la fig. 5 del catálogo. */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el, G = R1.G, rc = R1.rc, ci = R1.ci, rad = R1.rad;
  var CR = { x: 360, y: 610, r: 26 }, CI = { x: 285, y: 170, r: 52 }, CE = { x: 435, y: 170, r: 52 };

  function beltPath(circles) {
    var cx = 0, cy = 0; circles.forEach(function (c) { cx += c.x; cy += c.y; }); cx /= circles.length; cy /= circles.length;
    var cs = circles.slice().sort(function (a, b) { return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx); });
    var tan = [];
    for (var i = 0; i < cs.length; i++) {
      var A = cs[i], B = cs[(i + 1) % cs.length], dx = B.x - A.x, dy = B.y - A.y, D = Math.hypot(dx, dy);
      var base = Math.atan2(dy, dx), al = Math.acos((A.r - B.r) / D), best = null;
      [base + al, base - al].forEach(function (a) {
        var nx = Math.cos(a), ny = Math.sin(a), p = { ax: A.x + A.r * nx, ay: A.y + A.r * ny, bx: B.x + B.r * nx, by: B.y + B.r * ny };
        var mx = (p.ax + p.bx) / 2 - cx, my = (p.ay + p.by) / 2 - cy, out = mx * nx + my * ny;
        if (!best || out > best.out) { p.out = out; best = p; }
      });
      tan.push(best);
    }
    var d = '';
    for (var j = 0; j < cs.length; j++) {
      var t = tan[j], nxt = tan[(j + 1) % cs.length], C = cs[(j + 1) % cs.length];
      d += (j === 0 ? 'M' + t.ax.toFixed(1) + ' ' + t.ay.toFixed(1) : '') + 'L' + t.bx.toFixed(1) + ' ' + t.by.toFixed(1);
      var a1 = Math.atan2(t.by - C.y, t.bx - C.x), a2 = Math.atan2(nxt.ay - C.y, nxt.ax - C.x);
      var diff = R1.wrap(a2 - a1, 2 * Math.PI);
      d += 'A' + C.r + ' ' + C.r + ' 0 ' + (diff > Math.PI ? 1 : 0) + ' 1 ' + nxt.ax.toFixed(1) + ' ' + nxt.ay.toFixed(1);
    }
    return d + 'Z';
  }
  function sprocket(g, r, teeth) {
    var d = '';
    for (var i = 0; i < teeth * 2; i++) { var a = i * Math.PI / teeth, rr = i % 2 ? r - 3 : r + 2; d += (i ? 'L' : 'M') + (rr * Math.cos(a)).toFixed(1) + ' ' + (rr * Math.sin(a)).toFixed(1); }
    el('path', { d: d + 'Z', class: 'f-steel s' }, g);
    ci(g, 0, 0, r * 0.62, 'f-alu2 s');
    ci(g, 0, -r * 0.8, 3.5, '').setAttribute('fill', 'var(--c-power)'); // marca de distribución
  }

  window.R1_VIEWS.distribucion = {
    titulo: '3 · Distribución: cadena y levas',
    fase: 1,
    crank: true,
    viewBox: '0 80 720 620',
    viewBoxCompact: '180 80 360 620',
    aria: 'Cadena de distribución que une el cigüeñal con los dos árboles de levas',
    nota: 'Los árboles de levas dan 1 vuelta por cada 2 del cigüeñal, porque cada válvula se abre una sola vez por ciclo de 4 tiempos (720°). El número de dientes no está publicado: tamaños y formas son ilustrativos. La posición del tensor, las guías y los árboles sigue el dibujo de la fig. 5 del catálogo (adelante = escape).',
    partes: ['f03-01', 'f03-05', 'f05-01', 'f05-02', 'f05-03', 'f05-04', 'f05-07', 'f05-08', 'f05-09', 'f05-10', 'f01-01'],
    build: function (svg, api) {
      var A = api.state;
      // silueta de culata y bloque (referencia)
      var gh = G(svg, 'f01-01'); el('path', { d: 'M205 250H515V120H205Z', class: 'f-head s', opacity: .35 }, gh);
      // cadena
      A.path = beltPath([CR, CI, CE]);
      A.chain = G(svg, 'f05-03');
      el('path', { d: A.path, fill: 'none', stroke: 'var(--chain)', 'stroke-width': 9, 'stroke-linejoin': 'round' }, A.chain);
      A.links = el('path', { d: A.path, fill: 'none', stroke: 'var(--panel)', 'stroke-width': 3, 'stroke-dasharray': '5 5' }, A.chain);
      // guía fija (patín) en el lado derecho y guía móvil del tensor en el izquierdo
      var gd = G(svg, 'f05-07'); el('path', { d: 'M' + (CE.x + CE.r + 12) + ' 240Q' + (CR.x + 60) + ' 420 ' + (CR.x + CR.r + 12) + ' 560', fill: 'none', stroke: 'var(--rocker)', 'stroke-width': 10, 'stroke-linecap': 'round' }, gd);
      var gm = G(svg, 'f05-08'); el('path', { d: 'M' + (CI.x - CI.r - 12) + ' 240Q' + (CR.x - 70) + ' 420 ' + (CR.x - CR.r - 12) + ' 560', fill: 'none', stroke: 'var(--rocker)', 'stroke-width': 10, 'stroke-linecap': 'round' }, gm);
      var gp = G(svg, 'f05-10'); ci(gp, CR.x - CR.r - 12, 560, 5, 'f-void s');
      var gq = G(svg, 'f05-09'); ci(gq, CR.x + CR.r + 12, 560, 5, 'f-void s');
      // tensor
      A.ten = G(svg, 'f05-04'); rc(A.ten, 170, 384, 70, 22, 'f-alu s', 4); A.plunger = rc(A.ten, 238, 389, 22, 12, 'f-steel s', 2);
      // piñones
      A.crank = G(svg, 'f03-05'); A.crank.setAttribute('transform', 'translate(' + CR.x + ' ' + CR.y + ')'); sprocket(A.crank, CR.r, 12);
      A.camI = G(svg, 'f05-01'); sprocket(A.camI, CI.r, 24);
      A.camE = G(svg, 'f05-02'); sprocket(A.camE, CE.r, 24);
      // leva visible en cada árbol
      [A.camI, A.camE].forEach(function (g) { el('path', { d: 'M-14 0A14 14 0 0 1 14 0L0 26Z', class: 'f-alu s', opacity: .9 }, g); });
      var gc = G(svg, 'f03-01'); ci(gc, CR.x, CR.y, 10, 'f-steel s');
      // contadores
      A.cnt = el('text', { x: 360, y: 670, 'text-anchor': 'middle', class: 'svgtitle' }, svg);
      el('text', { x: 360, y: 690, 'text-anchor': 'middle', class: 'svgnote' }, svg).textContent = 'Puntos naranjas: marcas de distribución de cada piñón.';
      api.illus(360, 646, 'Dientes y tamaños: ILUSTRATIVOS', 'middle');
      api.labels([
        { id: 'f05-01', side: 'L', x: 170, y: 120, text: 'Árbol de levas 1\n(admisión, detrás)', anchor: function () { return [CI.x - 40, 150]; } },
        { id: 'f05-03', side: 'L', x: 170, y: 300, text: 'Cadena de\ndistribución', anchor: function () { return [CI.x - 49, 300]; } },
        { id: 'f05-04', side: 'L', x: 160, y: 380, text: 'Tensor de\nla cadena', anchor: function () { return [236, 395]; } },
        { id: 'f05-08', side: 'L', x: 170, y: 470, text: 'Guía del tensor', anchor: function () { return [CR.x - 60, 470]; } },
        { id: 'f05-10', side: 'L', x: 170, y: 560, text: 'Eje de la guía\n(ref. 10)', anchor: function () { return [CR.x - CR.r - 16, 560]; } },
        { id: 'f05-02', side: 'R', x: 550, y: 120, text: 'Árbol de levas 2\n(escape, delante)', anchor: function () { return [CE.x + 40, 150]; } },
        { id: 'f05-07', side: 'R', x: 550, y: 420, text: 'Patín amortiguador\n(delantero)', anchor: function () { return [CR.x + 52, 420]; } },
        { id: 'f05-09', side: 'R', x: 550, y: 556, text: 'Eje (ref. 9)', anchor: function () { return [CR.x + CR.r + 16, 560]; } },
        { id: 'f03-05', side: 'R', x: 550, y: 600, text: 'Piñón del cigüeñal', anchor: function () { return [CR.x + CR.r, CR.y - 6]; } },
        { id: 'f03-01', side: 'R', x: 550, y: 630, text: 'Cigüeñal', anchor: function () { return [CR.x + 8, CR.y + 6]; } },
        { id: 'f01-01', side: 'R', x: 550, y: 250, text: 'Culata (silueta)', anchor: function () { return [515, 240]; } }
      ]);
    },
    update: function (phi, api) {
      var A = api.state, a = R1.wrap(phi);
      A.crank.setAttribute('transform', 'translate(' + CR.x + ' ' + CR.y + ') rotate(' + a.toFixed(2) + ')');
      A.camI.setAttribute('transform', 'translate(' + CI.x + ' ' + CI.y + ') rotate(' + (a / 2).toFixed(2) + ')');
      A.camE.setAttribute('transform', 'translate(' + CE.x + ' ' + CE.y + ') rotate(' + (a / 2).toFixed(2) + ')');
      A.links.setAttribute('stroke-dashoffset', (-rad(a) * CR.r).toFixed(1));
      A.cnt.textContent = 'Cigüeñal: ' + Math.round(a) + '°  ·  Árboles de levas: ' + Math.round(a / 2) + '°  (relación 2:1)';
      A.plunger.setAttribute('x', (238 + 1.5 * Math.sin(rad(a * 4))).toFixed(1));
    }
  };
})();
