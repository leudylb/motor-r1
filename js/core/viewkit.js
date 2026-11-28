/* Kit común de los cortes 2D: etiquetas con línea guía (o números en teléfono),
   selección por clic/teclado y montaje de cada vista registrada en window.R1_VIEWS. */
(function () {
  'use strict';
  var R1 = window.R1, el = R1.el;
  window.R1_VIEWS = window.R1_VIEWS || {};

  function mkLabels(svg, defs) {
    var g = el('g', { class: 'labels' }, svg);
    return defs.map(function (d, i) {
      var name = d.text.replace(/\n/g, ' ');
      var grp = el('g', { class: 'lbl', 'data-part': d.id, tabindex: '0', role: 'button', 'aria-label': name + ' (abrir ficha)' }, g);
      var line = el('line', { class: 'leader' }, grp), dot = el('circle', { r: 2.4, class: 'ldot' }, grp);
      var t = el('text', { class: 'ltxt', 'text-anchor': d.side === 'L' ? 'end' : 'start', x: d.x, y: d.y }, grp);
      d.lines = d.text.split('\n');
      d.lines.forEach(function (s, k) { var ts = el('tspan', { x: d.x, dy: k ? 13.5 : 0 }, t); ts.textContent = s; });
      var badge = el('g', { class: 'lbadge' }, grp);
      el('circle', { r: 8, class: 'lnumbg' }, badge);
      var n = el('text', { class: 'lnum', 'text-anchor': 'middle', y: 3.8 }, badge); n.textContent = String(i + 1);
      return { d: d, line: line, dot: dot, badge: badge, num: i + 1, name: name };
    });
  }
  function updLabels(list) {
    for (var i = 0; i < list.length; i++) {
      var o = list[i], d = o.d, a = d.anchor();
      var sx = d.x + (d.side === 'L' ? 5 : -5), sy = d.y - 4 + (d.lines.length - 1) * 13.5 / 2;
      o.line.setAttribute('x1', sx); o.line.setAttribute('y1', sy); o.line.setAttribute('x2', a[0]); o.line.setAttribute('y2', a[1]);
      o.dot.setAttribute('cx', a[0]); o.dot.setAttribute('cy', a[1]);
      var bx = a[0] + (d.bdx || 0), by = a[1] + (d.bdy || 0);
      o.badge.setAttribute('transform', 'translate(' + bx.toFixed(1) + ' ' + by.toFixed(1) + ')');
    }
  }

  // ---------- flujo animado: puntos que recorren un camino SVG (aceite, refrigerante, aire)
  R1.mkFlow = function (parent, d, opt) {
    opt = opt || {};
    var g = el('g', { class: 'nopt flow' }, parent);
    var path = el('path', { d: d, fill: 'none', stroke: opt.track || 'none', 'stroke-width': opt.trackW || 0, opacity: opt.trackOp || 1 }, g);
    var n = opt.n || 14, r = opt.r || 3.2, dots = [];
    for (var i = 0; i < n; i++) { var c = el('circle', { r: r, fill: opt.color || '#d89b1d' }, g); dots.push(c); }
    var len = 0;
    return {
      g: g, path: path,
      update: function (t, on) {
        if (!len) len = path.getTotalLength() || 1;
        g.setAttribute('opacity', on === false ? 0 : 1);
        if (on === false) return;
        for (var i = 0; i < n; i++) {
          var p = path.getPointAtLength((((t + i / n) % 1) + 1) % 1 * len);
          dots[i].setAttribute('cx', p.x.toFixed(1)); dots[i].setAttribute('cy', p.y.toFixed(1));
        }
      }
    };
  };

  // ---------- montaje de una vista
  R1.mountView = function (key, host) {
    var V = window.R1_VIEWS[key];
    host.innerHTML = '';
    var wrapper = R1.h('div', { class: 'viewwrap' });
    var extra = R1.h('div', { class: 'bar' }); extra.hidden = true; wrapper.appendChild(extra);
    // una vista puede dibujarse en SVG (build) o montar su propio lienzo, p. ej. 3D (mount)
    var custom = typeof V.mount === 'function';
    if (custom) wrapper.classList.add('custom');
    var svg = custom ? R1.h('div', { class: 'draw custom', role: 'group', 'aria-label': V.aria || V.titulo }) : el('svg', { class: 'draw', viewBox: V.viewBox, role: 'group', 'aria-label': V.aria || V.titulo });
    wrapper.appendChild(svg);
    var legend = R1.h('ol', { class: 'numlegend', 'aria-label': 'Piezas de la vista' });
    wrapper.appendChild(legend);
    if (V.nota) { var notaEl = R1.h('p', { class: 'small' }, V.nota); wrapper.appendChild(notaEl); if (R1.glossify) R1.glossify(notaEl, 6); }
    host.appendChild(wrapper);
    var labels = [];
    var api = {
      svg: svg,
      labels: function (defs) { labels = labels.concat(mkLabels(svg, defs)); return labels; },
      illus: function (x, y, txt, anchor) { var t = el('text', { x: x, y: y, class: 'illus', 'text-anchor': anchor || 'start' }, svg); t.textContent = txt || 'ILUSTRATIVO'; return t; },
      state: {},
      refresh: function () { /* se reemplaza cuando la vista termina de montarse */ }
    };
    if (custom) V.mount(svg, api); else V.build(svg, api);
    if (V.extra) { extra.hidden = false; V.extra(extra, api); }
    // leyenda numerada (teléfono)
    (custom ? (api.legend || []).map(function (x) { return { num: x.num, name: x.name, d: { id: x.id } }; }) : labels).forEach(function (o) {
      var li = R1.h('li'); var b = R1.h('button', { type: 'button' }, '<b>' + o.num + '</b><span>' + R1.esc(o.name) + '</span>');
      b.addEventListener('click', function () { R1.openFicha(o.d.id); });
      li.appendChild(b); legend.appendChild(li);
    });
    // selección
    svg.addEventListener('click', function (e) {
      var n = e.target.closest('[data-part]'); if (n) R1.openFicha(n.getAttribute('data-part'));
    });
    if (!custom) svg.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var n = e.target.closest('[data-part]'); if (n) { e.preventDefault(); R1.openFicha(n.getAttribute('data-part')); }
    });
    function hot(e, on) {
      var n = e.target.closest && e.target.closest('[data-part]'); if (!n) return;
      var id = n.getAttribute('data-part');
      R1.$$('[data-part="' + id + '"]', svg).forEach(function (m) { m.classList.toggle('is-hot', on); });
    }
    svg.addEventListener('pointerover', function (e) { hot(e, true); });
    svg.addEventListener('pointerout', function (e) { hot(e, false); });
    svg.addEventListener('focusin', function (e) { hot(e, true); });
    svg.addEventListener('focusout', function (e) { hot(e, false); });
    // modo compacto (teléfono): números en vez de nombres
    function layout() {
      var compact = wrapper.clientWidth < 600;
      wrapper.classList.toggle('compact', compact);
      if (!custom) svg.setAttribute('viewBox', compact && V.viewBoxCompact ? V.viewBoxCompact : V.viewBox);
    }
    layout();
    var ro = window.ResizeObserver ? new ResizeObserver(layout) : null;
    if (ro) ro.observe(wrapper); else window.addEventListener('resize', layout);
    function upd(phi) { if (V.update) V.update(phi, api); updLabels(labels); }
    api.refresh = function () { upd(R1.clock.phi); };
    upd(R1.clock.phi);
    var off = R1.clock.on(upd);
    if (R1.selected) R1.$$('[data-part="' + R1.selected + '"]', svg).forEach(function (n) { n.classList.add('sel'); });
    return { view: V, api: api, destroy: function () { off(); if (ro) ro.disconnect(); if (V.destroy) V.destroy(api); }, update: upd };
  };
})();
