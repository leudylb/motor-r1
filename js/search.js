/* Buscador de piezas: por nombre (español o catálogo), número de pieza (también de la R1S), figura o id.
   Al elegir una pieza se abre su ficha; desde la ficha se puede ir al 3D o a los cortes donde aparece. */
(function () {
  'use strict';
  var R1 = window.R1;
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-'); }
  function digits(s) { return norm(s).replace(/[^0-9a-z]/g, ''); }

  // índice de búsqueda
  var r1s = (window.R1_R1S && window.R1_R1S.partes) || {};
  var IDX = (window.R1_PARTS || []).map(function (p) {
    var extra = (r1s[p.id] || []).map(function (d) { return d.texto; }).join(' ');
    var nums = [p.numeroPieza].concat(p.variantes || []).concat((extra.match(/[0-9A-Z]{3}-[0-9A-Z]{5}(?:-[0-9A-Z]{2}){0,2}/g) || []));
    return { p: p, name: norm(p.nombre), cat: norm(p.nombreCatalogo), nums: nums.map(digits), fig: 'fig ' + p.figura + ' ref ' + p.ref, r1s: extra ? 1 : 0 };
  });

  // vistas (cortes) donde aparece cada pieza
  R1.viewsFor = function (id) {
    var out = [];
    Object.keys(window.R1_VIEWS || {}).forEach(function (k) { var V = window.R1_VIEWS[k]; if (V.partes && V.partes.indexOf(id) >= 0) out.push(k); });
    return out;
  };

  R1.searchParts = function (q, max) {
    var nq = norm(q).trim(); if (!nq) return [];
    var dq = digits(q), toks = nq.split(/\s+/), figm = nq.match(/^fig(?:ura)?\.?\s*(\d+)(?:\s*ref\.?\s*(\d+))?$/);
    var res = [];
    IDX.forEach(function (e) {
      var sc = 0;
      if (figm) { if (+figm[1] === e.p.figura && (!figm[2] || +figm[2] === +e.p.ref)) sc = 50 - (+e.p.ref) / 100; }
      else {
        if (dq.length >= 4 && e.nums.some(function (n) { return n.indexOf(dq) >= 0; })) sc += e.nums[0].indexOf(dq) === 0 ? 120 : 90;
        var all = toks.every(function (t) { return e.name.indexOf(t) >= 0 || e.cat.indexOf(t) >= 0; });
        if (all) {
          sc += 40;
          if (e.name.indexOf(nq) === 0) sc += 30; else if (e.name.indexOf(nq) >= 0) sc += 15;
          if (e.p.funcionTipo === 'propia') sc += 8;               // piezas principales primero
          if (R1.map3d && R1.map3d.has(e.p.id)) sc += 6;
          if (R1.viewsFor(e.p.id).length) sc += 4;
        }
      }
      if (sc > 0) res.push({ e: e, sc: sc });
    });
    res.sort(function (a, b) { return b.sc - a.sc || a.e.p.figura - b.e.p.figura || a.e.p.ref - b.e.p.ref; });
    return res.slice(0, max || 12).map(function (r) { return r.e.p; });
  };

  // ---------- otros resultados: cortes, guías, averías, códigos del tablero y glosario
  function goMant(fn) { R1.showSection('mant'); setTimeout(fn, 80); }
  function scrollTo(el) { if (el) el.scrollIntoView({ block: 'start', behavior: R1.reduceMotion ? 'auto' : 'smooth' }); }
  R1.searchOther = function (q, max) {
    var nq = norm(q).trim(); if (!nq) return [];
    var toks = nq.split(/\s+/), out = [];
    function hit(text) { var t = norm(text); return toks.every(function (k) { return t.indexOf(k) >= 0; }); }
    var cm = nq.match(/^(?:codigo|error|averia|cod\.?)?\s*(\d{1,2}|err)$/);
    var AV = window.R1_AVERIAS;
    if (cm && AV) AV.codigos.forEach(function (c) {
      if (String(c[0]).toLowerCase() === cm[1].replace(/^0+(?=\d)/, '')) out.push({ tipo: 'Código', label: 'Código de avería ' + c[0], meta: c[1], sc: 100, go: function () {
        goMant(function () { var i = R1.$('[data-code]'); if (i) { i.value = String(c[0]); i.dispatchEvent(new Event('input')); scrollTo(i.closest('.averias')); } });
      } });
    });
    Object.keys(window.R1_VIEWS || {}).forEach(function (k) { var V = window.R1_VIEWS[k]; if (hit(V.titulo)) out.push({ tipo: 'Corte', label: V.titulo, meta: 'corte animado', sc: 30, go: function () { R1.showView(k); scrollTo(R1.$('#sec-cortes')); } }); });
    (window.R1_GUIAS || []).forEach(function (g) { if (hit(g.titulo + ' ' + g.datos.join(' '))) out.push({ tipo: 'Guía', label: 'Cómo se hace: ' + g.titulo, meta: 'manual de servicio, págs. ' + g.pag, sc: hit(g.titulo) ? 28 : 12, go: function () {
      goMant(function () { var d = R1.$('details.guide[data-guide="' + g.id + '"]'); if (d) { d.open = true; scrollTo(d); } });
    } }); });
    if (AV) AV.sintomas.forEach(function (s) { if (hit(s.t + ' ' + s.grupos.map(function (g) { return g.c.join(' '); }).join(' '))) out.push({ tipo: 'Avería', label: s.t, meta: 'causas posibles, pág. ' + s.pag, sc: hit(s.t) ? 26 : 10, go: function () {
      goMant(function () { var b = R1.$('[data-sym="' + s.id + '"]'); if (b) { b.click(); scrollTo(b.closest('.averias')); } });
    } }); });
    (window.R1_GLOSARIO || []).forEach(function (g) { if (hit(g.t + ' ' + g.a.join(' '))) out.push({ tipo: 'Glosario', label: g.t, meta: g.d.slice(0, 90) + (g.d.length > 90 ? '…' : ''), sc: 20, go: function () {
      R1.showSection('glosario'); setTimeout(function () { var f = R1.$('#glq'); if (f) { f.value = g.t; f.dispatchEvent(new Event('input')); } }, 80);
    } }); });
    out.sort(function (a, b) { return b.sc - a.sc; });
    return out.slice(0, max || 5);
  };

  // ---------- barra de búsqueda (combobox accesible)
  R1.initSearch = function () {
    var inp = R1.$('#q'), box = R1.$('#qres'); if (!inp) return;
    var items = [], act = -1;
    function close() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); act = -1; }
    function pick(p) { close(); inp.value = ''; if (p.go) p.go(); else R1.openFicha(p.id); }
    function render() {
      var others = R1.searchOther ? R1.searchOther(inp.value, 5) : [];
      var list = R1.searchParts(inp.value, others.length ? 9 : 12);
      if (others.length && others[0].sc >= 100) list = others.concat(list); else list = list.concat(others);
      items = list; act = -1; box.innerHTML = '';
      if (!inp.value.trim()) return close();
      if (!list.length) { box.innerHTML = '<div class="qempty">Sin resultados. Prueba con otra palabra, un número de pieza o "fig 3".</div>'; box.hidden = false; return; }
      list.forEach(function (p, i) {
        if (p.go) {
          var oo = R1.h('div', { class: 'qitem qother', role: 'option', id: 'qopt' + i, 'aria-selected': 'false' },
            '<b>' + R1.esc(p.label) + '</b><span class="qmeta"><span class="tag web">' + R1.esc(p.tipo) + '</span> ' + R1.esc(p.meta) + '</span>');
          oo.addEventListener('mousedown', function (ev) { ev.preventDefault(); pick(p); });
          box.appendChild(oo); return;
        }
        var in3d = R1.map3d && R1.map3d.has(p.id), nv = R1.viewsFor(p.id).length;
        var o = R1.h('div', { class: 'qitem', role: 'option', id: 'qopt' + i, 'aria-selected': 'false' },
          '<b>' + R1.esc(p.nombre) + '</b><span class="qmeta">fig. ' + p.figura + ' · ref. ' + R1.esc(p.ref) + ' · ' + R1.esc(p.numeroPieza) +
          (in3d ? ' · <span class="tag web">3D</span>' : '') + (nv ? ' · <span class="tag manual">corte</span>' : '') +
          ((r1s[p.id] || []).length ? ' · <span class="tag ilustrativo">R1S</span>' : '') + '</span>');
        o.addEventListener('mousedown', function (ev) { ev.preventDefault(); pick(p); });
        box.appendChild(o);
      });
      box.hidden = false; inp.setAttribute('aria-expanded', 'true');
    }
    function move(d) {
      if (!items.length) return;
      act = (act + d + items.length) % items.length;
      R1.$$('.qitem', box).forEach(function (o, i) { o.setAttribute('aria-selected', i === act ? 'true' : 'false'); });
      inp.setAttribute('aria-activedescendant', 'qopt' + act);
      var el = R1.$('#qopt' + act); if (el) el.scrollIntoView({ block: 'nearest' });
    }
    inp.addEventListener('input', render);
    inp.addEventListener('focus', function () { if (inp.value.trim()) render(); });
    inp.addEventListener('blur', function () { setTimeout(close, 120); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); if (items.length) pick(items[act >= 0 ? act : 0]); }
      else if (e.key === 'Escape') { close(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== inp && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); inp.focus(); }
    });
  };
})();
