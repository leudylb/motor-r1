/* Glosario: sección propia y enlaces automáticos en el texto (la primera vez que aparece cada término en un bloque). */
(function () {
  'use strict';
  var R1 = window.R1, G = window.R1_GLOSARIO || [];
  var byId = {}; G.forEach(function (g) { byId[g.id] = g; });
  // alias ordenados de más largo a más corto para que "cárter húmedo" gane a "cárter"
  var ALIAS = [];
  G.forEach(function (g) { g.a.forEach(function (a) { ALIAS.push({ a: a, id: g.id }); }); });
  ALIAS.sort(function (x, y) { return y.a.length - x.a.length; });
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var LET = 'a-záéíóúüñ0-9';
  var RX = new RegExp('(^|[^' + LET + '])(' + ALIAS.map(function (x) { return esc(x.a); }).join('|') + ')(?![' + LET + '])', 'i');
  function idFor(text) { var t = text.toLowerCase(); for (var i = 0; i < ALIAS.length; i++) if (ALIAS[i].a === t) return ALIAS[i].id; return null; }

  // envuelve términos en un elemento (solo nodos de texto; una vez por término y bloque)
  R1.glossify = function (root, max) {
    if (!root || !G.length) return;
    var used = {}, count = 0, limit = max || 12;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode; if (!p || p.closest('button, a, .gl, .src, .tag, script, style, h2, h3, summary')) return NodeFilter.FILTER_REJECT;
      return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var guard = 0;
      while (node && count < limit && guard++ < 20) {
        var m = RX.exec(node.nodeValue); if (!m) break;
        var id = idFor(m[2]); var start = m.index + m[1].length, end = start + m[2].length;
        if (!id || used[id]) {
          // saltar este término y seguir buscando en el resto del texto
          var rest = node.splitText(end); node = rest; continue;
        }
        used[id] = 1; count++;
        var mid = node.splitText(start); var after = mid.splitText(m[2].length);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'gl'; b.setAttribute('data-gl', id); b.textContent = mid.nodeValue;
        b.setAttribute('aria-label', mid.nodeValue + ': ver definición');
        mid.parentNode.replaceChild(b, mid); node = after;
      }
    });
  };

  // ventanita con la definición
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.gl');
    if (!b) { if (pop && !e.target.closest('.gl-pop')) closePop(); return; }
    e.preventDefault(); e.stopPropagation(); closePop();
    var g = byId[b.getAttribute('data-gl')]; if (!g) return;
    pop = R1.h('div', { class: 'gl-pop', role: 'dialog', 'aria-label': g.t }, '<b>' + R1.esc(g.t) + '</b><p>' + R1.esc(g.d) + '</p><div class="bar" style="margin:0"><button class="btn sm" type="button" data-glgo>Ver en el glosario</button><button class="btn sm" type="button" data-glx>Cerrar</button></div>');
    document.body.appendChild(pop);
    var r = b.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 24);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + window.scrollX)) + 'px';
    pop.style.top = (r.bottom + window.scrollY + 6) + 'px';
    pop.querySelector('[data-glx]').onclick = closePop;
    pop.querySelector('[data-glgo]').onclick = function () { closePop(); R1.showSection('glosario'); var el = document.getElementById('gl-' + g.id); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('gl-hit'); setTimeout(function () { el.classList.remove('gl-hit'); }, 1500); } };
    pop.querySelector('[data-glx]').focus();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });

  // sección del glosario
  R1.initGlossary = function (host) {
    var list = G.slice().sort(function (a, b) { return a.t.localeCompare(b.t, 'es'); });
    host.innerHTML = '<div class="card"><h2 style="margin:0 0 4px;font-family:var(--display)">Glosario</h2><p class="small" style="margin:0 0 10px">Los términos técnicos de esta guía explicados en simple. En las fichas y en los cortes, los términos subrayados abren su definición.</p>' +
      '<input id="glq" type="search" placeholder="Filtrar términos…" aria-label="Filtrar términos del glosario" style="width:100%;min-height:42px;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--panel);margin-bottom:10px">' +
      '<dl class="gl-list">' + list.map(function (g) { return '<div id="gl-' + g.id + '" class="gl-item"><dt>' + R1.esc(g.t) + '</dt><dd>' + R1.esc(g.d) + '</dd></div>'; }).join('') + '</dl></div>';
    var q = host.querySelector('#glq');
    q.addEventListener('input', function () {
      var v = q.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      R1.$$('.gl-item', host).forEach(function (it) { it.hidden = v && it.textContent.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(v) < 0; });
    });
  };
})();
