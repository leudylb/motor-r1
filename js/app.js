/* Arranque de la aplicación: secciones, controles del cigüeñal, cortes, chips y ficha. */
(function () {
  'use strict';
  var R1 = window.R1, $ = R1.$, $$ = R1.$$, C = R1.clock, K = R1.K;
  var VIEW_ORDER = ['ciclo', 'crossplane', 'distribucion', 'valvulas', 'bloque', 'aceite', 'refrigeracion', 'embrague', 'caja', 'aire', 'arranque', 'despiece', 'despiece_valvula', 'despiece_embrague', 'despiece_bomba'];
  var current = { sec: 'mapa', view: 'ciclo', mounted: null };

  // ---------- controles del cigüeñal
  var play = $('#play'), spd = $('#spd'), ang = $('#ang');
  function syncPlay() { play.textContent = C.playing ? 'Pausar' : 'Reanudar'; play.setAttribute('aria-pressed', C.playing ? 'true' : 'false'); play.classList.toggle('primary', C.playing); }
  play.addEventListener('click', function () { C.playing = !C.playing; syncPlay(); });
  spd.addEventListener('input', function () { C.speed = +spd.value; $('#spdO').textContent = R1.fmt(C.speed, 1) + '×'; });
  ang.addEventListener('input', function () { C.playing = false; syncPlay(); C.set(+ang.value); });
  $('#stepB').addEventListener('click', function () { C.playing = false; syncPlay(); C.set(C.phi - 5); });
  $('#stepF').addEventListener('click', function () { C.playing = false; syncPlay(); C.set(C.phi + 5); });
  C.speed = +spd.value; syncPlay();
  var lastA = -1;
  C.on(function (phi) { var a = Math.round(phi); if (a !== lastA) { lastA = a; ang.value = a; $('#angO').textContent = a + '°'; } });
  R1.setPlaying = function (v) { C.playing = v; syncPlay(); };

  // ---------- tarjeta del tiempo (cilindro 1)
  var lastStage = -1;
  R1.onStage = function (i) {
    if (i === lastStage) return; lastStage = i;
    var s = K.STAGES[i];
    $('#stageBar').style.background = 'var(' + s.c + ')';
    $('#stageTitle').textContent = 'Cilindro 1: ' + s.k;
    $('#stageText').textContent = s.t;
  };
  var sb = $('#stageBtns');
  [['Combustión', 0, 's-power'], ['Escape', 180, 's-exh'], ['Admisión', 360, 's-intake'], ['Compresión', 540, 's-comp']].forEach(function (b) {
    var btn = R1.h('button', { class: 'btn sm stage ' + b[2], type: 'button' }, 'Ir a ' + b[0].toLowerCase());
    btn.addEventListener('click', function () { R1.setPlaying(false); C.set(b[1] + 60); });
    sb.appendChild(btn);
  });

  // ---------- chips (lista de piezas de la vista actual)
  R1.setChips = function (ids, title) {
    var box = $('#chips'); box.innerHTML = '';
    $('#chipsH').textContent = title || 'Piezas de esta vista';
    ids.forEach(function (id) {
      var p = R1.part(id); if (!p) return;
      var c = R1.h('button', { class: 'chip', type: 'button', 'data-chip': id, 'aria-pressed': R1.selected === id ? 'true' : 'false' }, R1.esc(p.nombre));
      c.addEventListener('click', function () { R1.openFicha(id); });
      box.appendChild(c);
    });
  };

  // ---------- cortes
  var vt = $('#viewTabs');
  VIEW_ORDER.forEach(function (k) {
    var V = window.R1_VIEWS[k]; if (!V) return;
    var b = R1.h('button', { class: 'tab', role: 'tab', type: 'button', 'data-view': k, 'aria-selected': 'false' }, R1.esc(V.titulo));
    b.addEventListener('click', function () { R1.showView(k); });
    vt.appendChild(b);
  });
  R1.showView = function (k) {
    R1.showSection('cortes', true);
    current.view = k;
    $$('[data-view]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-view') === k ? 'true' : 'false'); });
    if (current.mounted) current.mounted.destroy();
    current.mounted = R1.mountView(k, $('#viewHost'));
    var V = window.R1_VIEWS[k];
    $('#stageBtns').hidden = k !== 'ciclo' && k !== 'crossplane';
    $('#stageCard').hidden = k !== 'ciclo';
    R1.setChips(V.partes);
    try { localStorage.setItem('r1.view', k); } catch (e) { /* sin almacenamiento */ }
  };

  // ---------- secciones
  var inited = {};
  R1.showSection = function (sec, keepView) {
    current.sec = sec;
    $$('.nav .tab').forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-sec') === sec ? 'true' : 'false'); });
    $$('[data-section]').forEach(function (s) { s.hidden = s.id !== 'sec-' + sec; });
    $('#crankBar').hidden = !(sec === 'mapa' || sec === 'cortes' || sec === 'tour');
    if (sec !== 'cortes' && current.mounted) { current.mounted.destroy(); current.mounted = null; }
    if (sec === 'cortes' && !keepView && !current.mounted) R1.showView(current.view);
    if (sec !== 'cortes') $('#stageCard').hidden = true;
    if (R1.map3d) R1.map3d.setActive(sec === 'mapa' || (sec === 'tour' && R1.tourWantsMap));
    if (!inited[sec]) {
      inited[sec] = true;
      if (sec === 'acel' && R1.initThrottle) R1.initThrottle($('#sec-acel'));
      if (sec === 'tour' && R1.initTour) R1.initTour($('#sec-tour'));
      if (sec === 'quiz' && R1.initQuiz) R1.initQuiz($('#sec-quiz'));
      if (sec === 'mant' && R1.initMaint) R1.initMaint($('#sec-mant'));
      if (sec === 'videos' && R1.initVideos) R1.initVideos($('#sec-videos'));
      if (sec === 'glosario' && R1.initGlossary) R1.initGlossary($('#sec-glosario'));
      if (sec === 'fuentes' && R1.initSources) R1.initSources($('#sec-fuentes'));
    }
    if (sec === 'mapa' && R1.map3d) R1.setChips(R1.map3d.partIds(), 'Piezas del mapa 3D');
    if (sec !== 'acel' && R1.stopAudio) R1.stopAudio();
  };
  $$('.nav .tab').forEach(function (t) { t.addEventListener('click', function () { R1.showSection(t.getAttribute('data-sec')); }); });
  // flechas entre pestañas
  $('.nav').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var tabs = $$('.nav .tab'), i = tabs.indexOf(document.activeElement); if (i < 0) return;
    var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); n.click();
  });

  // ---------- ficha en teléfono
  $('#closeFicha').addEventListener('click', function () { $('#side').classList.remove('open'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('#side').classList.remove('open'); });

  // ---------- aviso R1S con sus diferencias generales
  var gen = (window.R1_R1S && window.R1_R1S.general) || [];
  if (gen.length) {
    var note = $('#r1sNote');
    var btn = R1.h('button', { class: 'btn sm', type: 'button', 'aria-expanded': 'false', style: 'margin-left:6px' }, 'Ver diferencias de la R1S');
    var list = R1.h('ul', { style: 'margin:6px 0 0;padding-left:18px' }); list.hidden = true;
    list.innerHTML = gen.map(function (d) { return '<li>' + R1.esc(d.texto) + '<span class="src">Fuente: ' + R1.srcLine(d.fuente) + '</span></li>'; }).join('');
    btn.addEventListener('click', function () { list.hidden = !list.hidden; btn.setAttribute('aria-expanded', String(!list.hidden)); btn.textContent = list.hidden ? 'Ver diferencias de la R1S' : 'Ocultar diferencias'; });
    note.appendChild(btn); note.appendChild(list);
    var b3 = R1.h('button', { class: 'btn sm primary', type: 'button', style: 'margin-left:6px' }, 'Ver en el 3D lo que cambia');
    b3.addEventListener('click', function () { R1.showR1SDiff(); });
    note.appendChild(b3);
  }

  // ---------- modo «tu R1S»: resalta en el 3D las piezas que cambian frente a la R1 y explica cada una
  R1.showR1SDiff = function () {
    var D = window.R1_R1S; if (!D || !R1.map3d) return;
    var yr = D.anoModelo, ids = Object.keys(D.partes).filter(function (id) {
      return (D.partes[id] || []).some(function (d) { return R1.appliesYear(d.anos, yr) && !/^Mism[oa]s? /.test(d.texto); });
    });
    var drawn = ids.filter(function (id) { return R1.map3d.has(id); });
    R1.showSection('mapa');
    var html = '<p style="margin:0 0 6px">' + drawn.length + ' de ' + ids.length + ' piezas distintas en tu R1S ' + yr + ' están en el 3D, resaltadas. Toca una para su ficha.</p><ul class="r1s-diff">' +
      ids.map(function (id) {
        var p = R1.part(id), d = (D.partes[id] || []).filter(function (x) { return R1.appliesYear(x.anos, yr); })[0];
        return '<li><button class="chip" type="button" data-pid="' + id + '">' + R1.esc(p ? p.nombre : id) + '</button>' + (R1.map3d.has(id) ? '' : ' <span class="src" style="display:inline">(no dibujada)</span>') +
          '<div class="small">' + R1.esc(d ? d.texto : '') + '</div></li>';
      }).join('') + '</ul>';
    setTimeout(function () { if (!(R1.map3d.task && R1.map3d.task('Lo que cambia en tu R1S ' + yr, drawn, html))) R1.map3d.highlightParts(drawn); }, 40);
  };

  // ---------- ir desde una ficha al 3D o a un corte
  R1.goTo3D = function (id) {
    R1.showSection('mapa');
    if (R1.map3d && R1.map3d.focus) setTimeout(function () { R1.map3d.focus(id); }, 30);
    $('#side').classList.remove('open');
  };
  R1.goToView = function (k, id) { R1.showView(k); if (id) R1.openFicha(id); $('#side').classList.remove('open'); };

  // ---------- inicio
  if (R1.initMap3d) R1.initMap3d($('#map3d'));
  (function () {   // botón del modo «tu R1S» en la leyenda del mapa
    var lg = $('#mapLegend'); if (!lg || !window.R1_R1S) return;
    var c = R1.h('button', { class: 'chip r1s-chip', type: 'button' }, '🏍 Tu R1S: qué cambia');
    c.addEventListener('click', function () { R1.showR1SDiff(); }); lg.appendChild(c);
  })();
  try { var v = localStorage.getItem('r1.view'); if (v && window.R1_VIEWS[v]) current.view = v; } catch (e) { /* nada */ }
  R1.showSection('mapa');
  if (R1.initSearch) R1.initSearch();
})();
