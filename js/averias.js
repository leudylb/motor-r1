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
      '<span class="src">Fuente: ' + R1.srcLine(A.fuente, '9-1 a 9-7') + '. Códigos de la R1/R1M 2015; en tu R1S 2017 pueden variar.</span>';
    host.insertBefore(card, host.querySelector('.guides') || null);
    var out = card.querySelector('.av-out');
    function show(id) {
      var s = A.sintomas.filter(function (x) { return x.id === id; })[0];
      R1.$$('[data-sym]', card).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sym') === id ? 'true' : 'false'); });
      out.innerHTML = '<div class="av-res"><h3>' + R1.esc(s.t) + ' <span class="src" style="display:inline">pág. ' + R1.esc(s.pag) + '</span></h3>' +
        s.grupos.map(function (g) { return '<p class="av-g">' + R1.esc(g.g) + '</p><ul>' + g.c.map(function (c) { return '<li>' + R1.esc(c) + '</li>'; }).join('') + '</ul>'; }).join('') +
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
