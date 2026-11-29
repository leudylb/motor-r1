/* Averías: elige un síntoma y ve sus causas posibles (con las piezas resaltables en el 3D), o escribe el código que
   muestra el tablero. Datos: data/averias.js (manual de servicio YZF-R1 2015, cap. 9). */
(function () {
  'use strict';
  var R1 = window.R1;
  R1.initAverias = function (host) {
    var A = window.R1_AVERIAS; if (!A) return;
    var card = R1.h('div', { class: 'card averias' });
    card.innerHTML = '<h2 style="margin:0 0 4px;font-family:var(--display)">¿Qué le pasa a la moto?</h2>' +
      '<p class="small" style="margin:0 0 10px">Causas posibles según la guía de averías del manual de servicio 2015 (cap. 9). El manual avisa de que no cubre todas las causas: es un punto de partida para revisar.</p>' +
      '<div class="av-sym" role="group" aria-label="Síntomas">' + A.sintomas.map(function (s) { return '<button class="chip" type="button" data-sym="' + s.id + '" aria-pressed="false">' + R1.esc(s.t) + '</button>'; }).join('') + '</div>' +
      '<div class="av-out" aria-live="polite"></div>' +
      '<h3 style="margin:14px 0 4px">Código de avería en el tablero</h3>' +
      '<label class="ctl" style="color:var(--ink)">Número <input type="text" inputmode="numeric" data-code placeholder="ej. 12" aria-label="Número de código de avería" style="width:90px;min-height:38px;border:1px solid var(--line);border-radius:8px;padding:4px 8px;background:var(--panel);color:var(--ink);font:inherit"></label>' +
      '<div class="av-code" aria-live="polite"></div>' +
      '<details class="small" style="margin-top:6px"><summary style="cursor:pointer">Ver todos los códigos (' + A.codigos.length + ')</summary><table class="tbl"><tbody>' +
      A.codigos.map(function (c) { return '<tr><td><b>' + c[0] + '</b></td><td>' + R1.esc(c[1]) + '</td></tr>'; }).join('') + '</tbody></table></details>' +
      '<span class="src">Fuente: ' + R1.srcLine(A.fuente, '9-1 a 9-7') + '. Códigos de la R1/R1M 2015.</span>';
    host.insertBefore(card, host.querySelector('.guides') || null);
    var out = card.querySelector('.av-out');
    function show(id) {
      var s = A.sintomas.filter(function (x) { return x.id === id; })[0];
      R1.$$('[data-sym]', card).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sym') === id ? 'true' : 'false'); });
      out.innerHTML = '<div class="av-res"><h3>' + R1.esc(s.t) + ' <span class="src" style="display:inline">pág. ' + R1.esc(s.pag) + '</span></h3>' +
        (window.R1_DIAG && window.R1_DIAG[id] ? '<div class="diag" data-diag></div>' : '') +
        '<details class="av-all"' + (window.R1_DIAG && window.R1_DIAG[id] ? '' : ' open') + '><summary>Todas las causas posibles del manual</summary>' +
        s.grupos.map(function (g) { return '<p class="av-g">' + R1.esc(g.g) + '</p><ul>' + g.c.map(function (c) { return '<li>' + R1.esc(c) + '</li>'; }).join('') + '</ul>'; }).join('') + '</details>' +
        '<div class="chips">' + s.piezas.map(function (id2) { var p = R1.part(id2); return p ? '<button class="chip" type="button" data-pid="' + id2 + '">' + R1.esc(p.nombre) + '</button>' : ''; }).join('') + '</div>' +
        '<div class="bar" style="margin:6px 0 0"><button class="btn primary sm" type="button" data-av3d>Ver estas piezas en el 3D</button></div></div>';
      if (R1.glossify) R1.glossify(out, 6);
      R1.$$('[data-pid]', out).forEach(function (b) { b.addEventListener('click', function () { R1.openFicha(b.getAttribute('data-pid')); }); });
      out.querySelector('[data-av3d]').addEventListener('click', function () {
        var drawn = s.piezas.filter(function (x) { return R1.map3d && R1.map3d.has(x); });
        R1.showSection('mapa');
        if (R1.map3d && !(R1.map3d.task && R1.map3d.task(s.t, drawn, '<p style="margin:0">' + drawn.length + ' de ' + s.piezas.length + ' piezas relacionadas dibujadas en el 3D, resaltadas.</p>'))) R1.map3d.highlightParts(drawn);
      });
      R1.setChips(s.piezas, 'Piezas de: ' + s.t);
      var dh = out.querySelector('[data-diag]'); if (dh) diag(s, dh);
    }
    // ---------- diagnóstico guiado: preguntas sí/no (orientativas) que llevan a causas del manual (data/diagnostico.js)
    var TOOLS = { compresion: ['.tool-card.comp', 'Abrir el comprobador de compresión'], codigos: ['[data-code]', 'Buscar el código de avería'], desgaste: ['.tool-card.wear', 'Abrir el comprobador de desgaste'] };
    function diag(s, box) {
      var root = window.R1_DIAG[s.id], path = [];
      function cause(ref) { var k = ref.split('.'), g = s.grupos[+k[0]]; return g && g.c[+k[1]] ? { g: g.g, c: g.c[+k[1]] } : null; }
      function render() {
        var node = root; path.forEach(function (a) { node = node[a]; });
        var crumbs = path.length ? '<p class="small diag-n">Pregunta ' + (path.length + (node.q ? 1 : 0)) + (node.q ? '' : ' · resultado') + '</p>' : '';
        if (node.q) {
          box.innerHTML = '<p class="diag-k">🔎 Buscar la causa paso a paso</p>' + crumbs + '<p class="diag-q">' + R1.esc(node.q) + '</p>' +
            '<div class="bar"><button class="btn primary" type="button" data-a="si">Sí</button><button class="btn" type="button" data-a="no">No</button>' +
            (path.length ? '<button class="btn sm" type="button" data-back>← Atrás</button>' : '') + '</div>' +
            '<p class="src">Las preguntas solo ordenan la búsqueda (guía orientativa propia); las causas son las del manual de servicio.</p>';
          R1.$$('[data-a]', box).forEach(function (b) { b.addEventListener('click', function () { path.push(b.getAttribute('data-a')); render(); box.querySelector('button').focus({ preventScroll: true }); }); });
        } else {
          var cs = (node.c || []).map(cause).filter(Boolean), parts = node.p.length ? node.p : [];
          box.innerHTML = '<p class="diag-k">🔎 Resultado</p>' +
            (cs.length ? '<p style="margin:0 0 4px">Según tus respuestas, empieza revisando:</p><ol class="diag-c">' + cs.map(function (x) { return '<li>' + R1.esc(x.c) + ' <span class="src" style="display:inline">(' + R1.esc(x.g) + ')</span></li>'; }).join('') + '</ol>' : '') +
            (node.go ? '<p style="margin:4px 0">Sigue con el síntoma «' + R1.esc(A.sintomas.filter(function (x) { return x.id === node.go; })[0].t) + '».</p>' : '') +
            '<div class="bar">' +
              (parts.length ? '<button class="btn primary sm" type="button" data-d3d>Ver estas piezas en el 3D</button>' : '') +
              (node.tool ? '<button class="btn sm" type="button" data-tool>' + TOOLS[node.tool][1] + '</button>' : '') +
              (node.go ? '<button class="btn sm primary" type="button" data-go>Ir a ese síntoma</button>' : '') +
              '<button class="btn sm" type="button" data-back>← Atrás</button><button class="btn sm" type="button" data-re>Empezar de nuevo</button></div>' +
            '<p class="src">Causas: ' + R1.srcLine(A.fuente, s.pag) + '. El manual avisa de que la lista no cubre todas las causas posibles.</p>';
          var b3 = box.querySelector('[data-d3d]');
          if (b3) b3.addEventListener('click', function () {
            var drawn = parts.filter(function (x) { return R1.map3d && R1.map3d.has(x); });
            R1.showSection('mapa');
            if (R1.map3d && !(R1.map3d.task && R1.map3d.task(s.t, drawn, '<p style="margin:0">' + cs.map(function (x) { return R1.esc(x.c); }).join('<br>') + '</p>'))) R1.map3d.highlightParts(drawn);
          });
          var bt = box.querySelector('[data-tool]');
          if (bt) bt.addEventListener('click', function () { var t = document.querySelector(TOOLS[node.tool][0]); if (t) { if (!/INPUT|BUTTON/.test(t.tagName)) t.setAttribute('tabindex', '-1'); t.scrollIntoView({ behavior: R1.reduceMotion ? 'auto' : 'smooth', block: 'center' }); if (t.focus) t.focus({ preventScroll: true }); } });
          var bg = box.querySelector('[data-go]'); if (bg) bg.addEventListener('click', function () { show(node.go); });
          box.querySelector('[data-re]').addEventListener('click', function () { path = []; render(); });
          if (parts.length) R1.setChips(parts, 'Piezas a revisar: ' + s.t);
        }
        var bb = box.querySelector('[data-back]'); if (bb) bb.addEventListener('click', function () { path.pop(); render(); });
      }
      render();
    }
    R1.$$('[data-sym]', card).forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-sym')); }); });
    var ci = card.querySelector('[data-code]'), co = card.querySelector('.av-code');
    ci.addEventListener('input', function () {
      var v = ci.value.trim(); if (!v) { co.innerHTML = ''; return; }
      var hit = A.codigos.filter(function (c) { return String(c[0]).toLowerCase() === v.toLowerCase().replace(/^0+(?=\d)/, ''); })[0];
      co.innerHTML = hit ? '<p class="av-hit"><b>Código ' + hit[0] + ':</b> ' + R1.esc(hit[1]) + '</p>' : '<p class="small">No está en la tabla del manual de 2015. Revisa el número o consulta el manual de tu modelo.</p>';
    });
  };
})();
