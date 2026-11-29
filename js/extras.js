/* Extras: recorrido guiado, quiz, guía de mantenimiento y lista de fuentes. */
(function () {
  'use strict';
  var R1 = window.R1, $ = R1.$;
  var FASE = 4; // fase actual del proyecto

  // ---------- recorrido guiado
  R1.initTour = function (host) {
    var steps = (window.R1_TOUR || []).filter(function (s) { return s.fase <= FASE; }), i = 0;
    host.innerHTML = '<div class="card"><p class="tour-step" id="tStep"></p><h2 id="tTit" style="margin:0;font-family:var(--display)"></h2><p class="tour-text" id="tTxt"></p>' +
      '<div class="bar"><button class="btn" type="button" id="tPrev">← Anterior</button><button class="btn primary" type="button" id="tNext">Siguiente →</button><button class="btn" type="button" id="tGo">Ver en grande</button></div>' +
      '<p class="small">El recorrido cambia de vista, mueve el motor y resalta la pieza. Puedes tocar cualquier pieza mientras tanto.</p></div><div id="tStage" style="margin-top:12px"></div>';
    var stage = host.querySelector('#tStage'), mounted = null, mapHost = $('#map3d');
    function show() {
      var s = steps[i];
      host.querySelector('#tStep').textContent = 'Paso ' + (i + 1) + ' de ' + steps.length + ' · Fase ' + s.fase;
      host.querySelector('#tTit').textContent = s.titulo;
      host.querySelector('#tTxt').textContent = s.texto;
      host.querySelector('#tPrev').disabled = i === 0;
      host.querySelector('#tNext').textContent = i === steps.length - 1 ? 'Volver al inicio' : 'Siguiente →';
      R1.setPlaying(false); R1.clock.set(s.phi || 0);
      if (mounted) { mounted.destroy(); mounted = null; }
      if (s.sec === 'mapa') {
        R1.tourWantsMap = true;
        stage.appendChild(mapHost); R1.map3d && R1.map3d.setActive(true);
        if (R1.map3d) { R1.map3d.view(s.cam, s.target); if (s.sys) R1.map3d.highlightSys(s.sys); else R1.map3d.clear(); }
        if (R1.map3d && R1.map3d.flowsOff) { R1.map3d.flowsOff(); var FK = { aceite: 'aceite', refrigeracion: 'refrigeracion', admision: 'aire', escape: 'aire' }; if (FK[s.sys]) R1.map3d.setFlow(FK[s.sys], true); }
        R1.setChips(R1.map3d ? R1.map3d.partIds() : [], 'Piezas del mapa 3D');
      } else {
        R1.tourWantsMap = false;
        R1.map3d && R1.map3d.setActive(false);
        $('#sec-mapa').insertBefore(mapHost, $('#mapLegend'));
        stage.innerHTML = '';
        var box = R1.h('div'); stage.appendChild(box);
        mounted = R1.mountView(s.view, box);
        R1.setChips(window.R1_VIEWS[s.view].partes);
      }
      if (s.part) R1.openFicha(s.part);
    }
    host.querySelector('#tPrev').addEventListener('click', function () { if (i > 0) { i--; show(); } });
    host.querySelector('#tNext').addEventListener('click', function () { i = (i + 1) % steps.length; show(); });
    host.querySelector('#tGo').addEventListener('click', function () { var s = steps[i]; if (s.sec === 'mapa') R1.showSection('mapa'); else R1.showView(s.view); });
    // al salir del recorrido, devolver el mapa a su sitio
    var orig = R1.showSection;
    R1.showSection = function (sec, k) {
      if (sec !== 'tour') { if (mounted) { mounted.destroy(); mounted = null; } R1.tourWantsMap = false; $('#sec-mapa').insertBefore(mapHost, $('#mapLegend')); }
      orig(sec, k);
      if (sec === 'tour') show();
    };
    show();
  };

  // ---------- quiz
  R1.initQuiz = function (host) {
    var ALL = (window.R1_QUIZ || []).filter(function (q) { return q.fase <= FASE; });
    var qs = [], i = 0, score = 0, answered = false, mode = 'rapido', fails = [];
    function best(m, v) {
      var k = 'r1.quizBest.' + m;
      try { if (v != null) { var o = +localStorage.getItem(k) || 0; if (v > o) localStorage.setItem(k, v); } return +localStorage.getItem(k) || 0; } catch (e) { return 0; }
    }
    function shuffle(a) { a = a.slice(); for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[r]; a[r] = t; } return a; }
    // repaso por sistemas (según la pieza de cada pregunta) y fallos guardados en este navegador
    function sysOf(q) { var p = q.parts && q.parts[0] && R1.part(q.parts[0]); return p ? p.sistema : 'otros'; }
    var BY = {}; ALL.forEach(function (q) { var k = sysOf(q); (BY[k] = BY[k] || []).push(q); });
    function savedFails(v) {
      try { if (v) localStorage.setItem('r1.quizFails', JSON.stringify(v)); return JSON.parse(localStorage.getItem('r1.quizFails') || '[]'); } catch (e) { return v || []; }
    }
    function markFail(q, wrong) { var f = savedFails().filter(function (t) { return t !== q.q; }); if (wrong) f.push(q.q); savedFails(f); }
    function modeName(m) { return m === 'rapido' ? 'modo rápido' : m === 'todas' ? 'modo completo' : m === 'fallos' ? 'repaso de fallos' : 'repaso: ' + (R1.SYS[m.slice(4)] || m.slice(4)).toLowerCase(); }
    function start(m) {
      mode = m; i = 0; score = 0; fails = [];
      var src = m === 'fallos' ? ALL.filter(function (q) { return savedFails().indexOf(q.q) >= 0; }) : m.indexOf('sys:') === 0 ? (BY[m.slice(4)] || []) : ALL;
      if (!src.length) { intro(); return; }
      var pool = shuffle(src); qs = (m === 'rapido' ? pool.slice(0, 10) : pool).map(function (q) {
        var order = shuffle(q.opts.map(function (o, k) { return k; }));
        return { q: q, opts: order.map(function (k) { return q.opts[k]; }), ok: order.indexOf(q.ok) };
      });
      render();
    }
    function intro() {
      host.innerHTML = '<div class="card"><h2 style="font-family:var(--display);margin:0 0 6px">Quiz del motor</h2>' +
        '<p class="small" style="margin:0 0 10px">' + ALL.length + ' preguntas con respuesta comprobable en las fuentes. Las preguntas y las opciones salen en orden aleatorio cada vez.</p>' +
        '<div class="quiz-modes"><button class="btn primary" type="button" data-m="rapido">Rápido: 10 preguntas<small>récord ' + best('rapido') + ' / 10</small></button>' +
        '<button class="btn" type="button" data-m="todas">Completo: ' + ALL.length + ' preguntas<small>récord ' + best('todas') + ' / ' + ALL.length + '</small></button>' +
        (function () { var n = savedFails().filter(function (t) { return ALL.some(function (q) { return q.q === t; }); }).length; return n ? '<button class="btn" type="button" data-m="fallos">Repetir mis fallos<small>' + n + ' pregunta' + (n > 1 ? 's' : '') + ' pendiente' + (n > 1 ? 's' : '') + '</small></button>' : ''; })() + '</div>' +
        '<h3 style="margin:14px 0 6px">Repaso por sistema</h3><p class="small" style="margin:0 0 8px">Solo preguntas de una parte del motor. Los fallos se guardan en este navegador para repetirlos.</p>' +
        '<div class="chips quiz-sys">' + Object.keys(BY).filter(function (k) { return BY[k].length >= 2 && k !== 'otros'; }).sort(function (a, b) { return BY[b].length - BY[a].length; }).map(function (k) {
          return '<button class="chip" type="button" data-m="sys:' + k + '"><span class="sw" style="background:var(--sys-' + k + ')"></span>' + R1.esc(R1.SYS[k] || k) + ' (' + BY[k].length + ')</button>'; }).join('') + '</div></div>';
      R1.$$('[data-m]', host).forEach(function (b) { b.addEventListener('click', function () { start(b.getAttribute('data-m')); }); });
    }
    function render() {
      if (i >= qs.length) {
        var rec = best(mode), nuevo = score > rec; best(mode, score);
        host.innerHTML = '<div class="card"><h2 style="font-family:var(--display);margin:0 0 6px">Resultado: ' + score + ' de ' + qs.length + (nuevo ? ' <span class="tag manual">¡nuevo récord!</span>' : '') + '</h2>' +
          '<p>' + (score === qs.length ? '¡Perfecto!' : 'Récord en este modo: ' + Math.max(rec, score) + ' de ' + qs.length + '.') + '</p>' +
          (fails.length ? '<h3 style="margin:10px 0 4px">Para repasar</h3><ul class="quiz-fails">' + fails.map(function (f) { return '<li><b>' + R1.esc(f.q) + '</b><br><span class="small">' + R1.esc(f.exp) + '</span></li>'; }).join('') + '</ul>' : '') +
          '<div class="bar"><button class="btn primary" type="button" id="qAgain">Otra ronda</button><button class="btn" type="button" id="qModes">Cambiar de modo</button></div></div>';
        host.querySelector('#qAgain').onclick = function () { start(mode); };
        host.querySelector('#qModes').onclick = intro;
        return;
      }
      var e = qs[i], q = e.q; answered = false;
      host.innerHTML = '<div class="card"><div class="quiz-prog" aria-hidden="true"><i style="width:' + (i / qs.length * 100).toFixed(1) + '%"></i></div>' +
        '<p class="tour-step">Pregunta ' + (i + 1) + ' de ' + qs.length + ' · aciertos: ' + score + ' · ' + modeName(mode) + ' <button class="linklike" type="button" data-modes>otros modos y repaso por sistema</button></p><div class="quiz-body"><div class="quiz-main"><p class="quiz-q">' + R1.esc(q.q) + '</p><div class="quiz-opts" role="group" aria-label="Opciones"></div></div><figure class="quiz-fig" hidden><img alt="" width="320" height="200"><figcaption></figcaption></figure></div><div id="qExp" aria-live="polite"></div></div>';
      host.querySelector('[data-modes]').onclick = intro;
      // imagen 3D de la pieza (foto del mapa 3D); el nombre se muestra al responder para no dar pistas
      var fig = host.querySelector('.quiz-fig'), drawn = (q.parts || []).filter(function (id) { return R1.map3d && R1.map3d.has(id); });
      if (drawn.length && R1.map3d.snapshot) {
        var url = R1.map3d.snapshot(drawn, 320, 200);
        if (url) { fig.querySelector('img').src = url; fig.querySelector('img').alt = 'Imagen 3D de la pieza de la pregunta'; fig.querySelector('figcaption').textContent = 'La pieza, resaltada en el mapa 3D'; fig.hidden = false; }
      }
      var box = host.querySelector('.quiz-opts');
      e.opts.forEach(function (o, k) {
        var b = R1.h('button', { class: 'btn', type: 'button' }, R1.esc(o));
        b.addEventListener('click', function () {
          if (answered) return; answered = true;
          if (k === e.ok) score++; else fails.push(q);
          markFail(q, k !== e.ok);
          box.querySelectorAll('button').forEach(function (x, j) { x.classList.toggle('ok', j === e.ok); x.classList.toggle('ko', j === k && k !== e.ok); x.disabled = j !== e.ok && j !== k; });
          host.querySelector('#qExp').innerHTML = '<p style="margin:10px 0 4px"><b>' + (k === e.ok ? 'Correcto.' : 'No exactamente.') + '</b> ' + R1.esc(q.exp) + '</p>' +
            '<p class="src">' + (q.fuente && q.fuente.length ? 'Fuente: ' + R1.srcLine(q.fuente) : 'Principio general de los motores de 4 tiempos.') + '</p>' +
            '<div class="bar"><button class="btn primary" type="button" id="qNext">' + (i === qs.length - 1 ? 'Ver resultado' : 'Siguiente pregunta →') + '</button>' +
            (drawn.length ? '<button class="btn" type="button" id="q3d">Ver la pieza en el mapa 3D</button>' : '') + '</div>';
          if (!fig.hidden) { fig.querySelector('figcaption').textContent = drawn.map(function (id) { return R1.partName(id); }).join(' · '); fig.querySelector('img').alt = 'Imagen 3D: ' + fig.querySelector('figcaption').textContent; }
          if (drawn.length) host.querySelector('#q3d').onclick = function () { if (R1.map3d.highlightParts) { R1.showSection('mapa'); R1.map3d.task(drawn.map(function (id) { return R1.partName(id); }).join(' · '), drawn, ''); } };
          host.querySelector('#qNext').onclick = function () { i++; render(); };
          host.querySelector('#qNext').focus();
        });
        box.appendChild(b);
      });
    }
    start('rapido');
  };

  // ---------- mantenimiento
  R1.initMaint = function (host) {
    var M = window.R1_MAINT, cols = { '1000': '1000 km', '10000': '10 000 km', '20000': '20 000 km', '30000': '30 000 km', '40000': '40 000 km', anual: 'Anual' };
    var h = ['<div class="card"><h2 style="margin:0 0 4px;font-family:var(--display)">Guía de mantenimiento</h2>',
      '<p class="small" style="margin:0 0 8px">Cuadro del manual del propietario (págs. 7-3 a 7-8). Toca una fila: se resaltan en el mapa 3D las piezas afectadas que ya están dibujadas (fase ' + FASE + ').</p>',
      '<div class="scrollx"><table class="tbl"><thead><tr><th>Elemento</th><th>Qué hacer</th>'];
    M.columnas.forEach(function (c) { h.push('<th class="c">' + cols[c] + '</th>'); });
    h.push('</tr></thead><tbody>');
    M.filas.forEach(function (f, r) {
      f.operaciones.forEach(function (o, k) {
        h.push('<tr class="row" tabindex="0" data-r="' + r + '">');
        if (k === 0) h.push('<td rowspan="' + f.operaciones.length + '"><b>' + R1.esc(f.elemento) + '</b>' + (f.concesionario ? ' <span class="src">concesionario Yamaha</span>' : '') + '<span class="src">' + R1.esc(f.cuadro) + ' · n.º ' + f.n + ' · pág. ' + f.pag + '</span></td>');
        h.push('<td>' + R1.esc(o.texto) + '</td>');
        if (o.intervalo) h.push('<td colspan="' + M.columnas.length + '" class="c">' + R1.esc(o.intervalo) + '</td>');
        else M.columnas.forEach(function (c) { h.push('<td class="c">' + (o.marcas[c] ? '✓' : '') + '</td>'); });
        h.push('</tr>');
      });
    });
    h.push('</tbody></table></div><ul class="small">' + M.notas.map(function (n) { return '<li>' + R1.esc(n) + '</li>'; }).join('') + '</ul>');
    h.push('<p class="src">Fuente: ' + R1.srcLine(['um2018', 'y-om2019', 'y-om2015']) + '</p></div>');
    h.push('<div class="card" id="mSel" style="margin-top:12px" hidden></div>');
    host.innerHTML = h.join('');
    function pick(r) {
      var f = M.filas[r];
      host.querySelectorAll('tr.row').forEach(function (tr) { tr.classList.toggle('sel', +tr.getAttribute('data-r') === r); });
      var drawn = f.piezas.filter(function (id) { return R1.map3d && R1.map3d.has(id); });
      var box = host.querySelector('#mSel'); box.hidden = false;
      box.innerHTML = '<h3 style="margin:0 0 6px">' + R1.esc(f.elemento) + '</h3>' +
        (f.piezas.length ? '<p class="small" style="margin:0 0 6px">Piezas afectadas (' + f.piezas.length + '). En el mapa 3D están dibujadas: ' + (drawn.length ? drawn.length : 'ninguna todavía (se añaden en su fase)') + '.</p>' : '<p class="small">Esta fila no afecta a piezas del motor (chasis, frenos o electrónica).</p>') +
        '<div class="chips"></div>' + (drawn.length ? '<p style="margin:8px 0 0"><button class="btn primary sm" type="button" id="mGo">Ver en el mapa 3D</button></p>' : '');
      var chips = box.querySelector('.chips');
      f.piezas.forEach(function (id) { var p = R1.part(id); var c = R1.h('button', { class: 'chip', type: 'button' }, R1.esc(p.nombre) + ' <span class="src" style="display:inline">fig. ' + p.figura + ' · fase ' + p.fase + '</span>'); c.onclick = function () { R1.openFicha(id); }; chips.appendChild(c); });
      var go = box.querySelector('#mGo');
      if (go) go.onclick = function () {
        R1.showSection('mapa');
        // tarjeta en el 3D: piezas dibujadas y torques confiables de esas piezas (los mismos que en sus fichas)
        var tq = [];
        f.piezas.forEach(function (id) { var p = R1.part(id); (p && p.torques || []).forEach(function (t) { tq.push({ p: p, t: t }); }); });
        var html = '<p style="margin:0 0 6px">' + drawn.length + ' de ' + f.piezas.length + ' piezas dibujadas en el 3D, resaltadas.</p>' +
          '<div class="chips" style="margin:0 0 6px">' + drawn.map(function (id) { return '<button class="chip" type="button" data-pid="' + id + '">' + R1.esc(R1.part(id).nombre) + '</button>'; }).join('') + '</div>' +
          (tq.length ? '<p style="margin:0 0 4px"><b>Torques del manual</b></p><ul class="small" style="margin:0 0 6px;padding-left:18px">' + tq.slice(0, 6).map(function (x) { return '<li><b>' + R1.esc(x.t.tornillo) + ':</b> ' + R1.esc(x.t.valor) + '</li>'; }).join('') + '</ul>' +
            '<p class="warnbox" style="margin:0">⚠ Verifica siempre en el manual de servicio antes de apretar.</p>' : '');
        if (!(R1.map3d.task && R1.map3d.task(f.elemento, drawn, html))) R1.map3d.highlightParts(drawn);
      };
      R1.setChips(f.piezas, 'Piezas de: ' + f.elemento);
    }
    host.querySelectorAll('tr.row').forEach(function (tr) {
      tr.addEventListener('click', function () { pick(+tr.getAttribute('data-r')); });
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(+tr.getAttribute('data-r')); } });
    });
    if (R1.initGuides) R1.initGuides(host);
    if (R1.initAverias) R1.initAverias(host);
    if (R1.initShimCalc) R1.initShimCalc(host);
    if (R1.initCompression) R1.initCompression(host);
    if (R1.initWear) R1.initWear(host);
    if (R1.initFluids) R1.initFluids(host);
    if (R1.initPlanner) R1.initPlanner(host);
  };

  // ---------- guías paso a paso (resumen propio del manual de servicio 2015, capítulo 3)
  R1.initGuides = function (host) {
    var G = window.R1_GUIAS || []; if (!G.length) return;
    var card = R1.h('div', { class: 'card guides' });
    card.innerHTML = '<h2 style="margin:0 0 4px;font-family:var(--display)">Cómo se hace</h2>' +
      '<p class="small" style="margin:0 0 10px">Resumen con palabras propias de los procedimientos del manual de servicio 2015 (capítulo 3). Sirve para entender el trabajo; para hacerlo, sigue el manual de servicio.</p>' +
      G.map(function (g) {
        return '<details class="guide" data-guide="' + g.id + '"><summary><b>' + R1.esc(g.titulo) + '</b> <span class="src" style="display:inline">manual de servicio, págs. ' + R1.esc(g.pag) + '</span></summary>' +
          '<div class="guide-in"><h3>Datos</h3><ul class="small">' + g.datos.map(function (d) { return '<li>' + R1.esc(d) + '</li>'; }).join('') + '</ul>' +
          '<h3>Pasos</h3><ol>' + g.pasos.map(function (p) { return '<li>' + R1.esc(p) + '</li>'; }).join('') + '</ol>' +
          '<div class="chips">' + g.piezas.map(function (id) { var p = R1.part(id); return p ? '<button class="chip" type="button" data-pid="' + id + '">' + R1.esc(p.nombre) + '</button>' : ''; }).join('') + '</div>' +
          '<p class="warnbox">⚠ Verifica siempre en el manual de servicio antes de apretar.</p>' +
          '<div class="bar" style="margin:6px 0 0"><button class="btn primary sm" type="button" data-g3d>Ver las piezas en el 3D</button><button class="btn sm" type="button" data-print="guia">Imprimir o guardar PDF</button></div>' +
          '<span class="src">Fuente: ' + R1.srcLine(g.fuente, g.pag) + '</span></div></details>';
      }).join('');
    var plan = host.querySelector('.planner'); host.insertBefore(card, plan || null);
    R1.$$('[data-pid]', card).forEach(function (b) { b.addEventListener('click', function () { R1.openFicha(b.getAttribute('data-pid')); }); });
    R1.$$('details.guide', card).forEach(function (d) {
      var g = G.filter(function (x) { return x.id === d.getAttribute('data-guide'); })[0];
      d.querySelector('[data-g3d]').addEventListener('click', function () {
        var drawn = g.piezas.filter(function (id) { return R1.map3d && R1.map3d.has(id); });
        R1.showSection('mapa');
        var html = '<p style="margin:0 0 6px">' + drawn.length + ' de ' + g.piezas.length + ' piezas dibujadas en el 3D, resaltadas.</p><ul class="small" style="margin:0 0 6px;padding-left:18px">' +
          g.datos.slice(0, 4).map(function (x) { return '<li>' + R1.esc(x) + '</li>'; }).join('') + '</ul><p class="warnbox" style="margin:0">⚠ Verifica siempre en el manual de servicio antes de apretar.</p>';
        if (R1.map3d && !(R1.map3d.task && R1.map3d.task(g.titulo, drawn, html))) R1.map3d.highlightParts(drawn);
      });
      d.addEventListener('toggle', function () { if (d.open) R1.setChips(g.piezas, 'Piezas de: ' + g.titulo); });
    });
  };

  // ---------- fuentes
  R1.initSources = function (host) {
    var h = ['<div class="card"><h2 style="margin:0 0 4px;font-family:var(--display)">Fuentes</h2><p class="small">Jerarquía: catálogo de piezas &gt; manual de servicio 2015 y manual de torques (que sale de sus tablas) &gt; manual del propietario &gt; inventario de tornillería &gt; web (Yamaha &gt; prensa &gt; otros). Las fuentes "Otro" son webs no oficiales y se marcan en cada dato.</p><div class="scrollx"><table class="tbl tbl-cards"><thead><tr><th>Fuente</th><th>Nivel</th><th>Dónde</th></tr></thead><tbody>'];
    (window.R1_SOURCES || []).forEach(function (s) {
      h.push('<tr><td>' + R1.esc(s.titulo) + (s.nota ? '<span class="src">' + R1.esc(s.nota) + '</span>' : '') + '</td><td data-k="Nivel">' + R1.esc(s.nivel) + '</td><td data-k="Dónde">' + (s.url ? '<a href="' + R1.esc(s.url) + '" target="_blank" rel="noopener">enlace</a>' : R1.esc(s.archivo)) + '</td></tr>');
    });
    h.push('</tbody></table></div></div>');
    host.innerHTML = h.join('');
  };
})();
