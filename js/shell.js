/* Organización de la interfaz: portada con rutas guiadas y progreso, iconos en el menú, visor 3D grande con panel lateral
   por pestañas (Pieza · Sistemas · Efectos · Herramientas), notas largas plegables y barra de comandos (Ctrl + K).
   El progreso se guarda solo en este navegador. */
(function () {
  'use strict';
  var R1 = window.R1, $ = R1.$, $$ = R1.$$;
  var WIDE = window.matchMedia('(min-width: 1100px)');
  function curSec() { var s = document.querySelector('[data-section]:not([hidden])'); return s ? s.id.slice(4) : 'inicio'; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function svg(d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var IC = {
    inicio: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
    mapa: svg('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'),
    cortes: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M12 4v16"/>'),
    acel: svg('<path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4-5"/>'),
    videos: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>'),
    tour: svg('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
    quiz: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17h.01"/>'),
    mant: svg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>'),
    glosario: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>'),
    fuentes: svg('<path d="M7 3h10v18l-5-4-5 4z"/>'),
    diag: svg('<path d="M3 12h4l2-5 4 10 2-5h6"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    play: svg('<path d="M7 5l12 7-12 7z"/>')
  };

  // ---------- menú: iconos y botones de búsqueda y atajos
  $$('.nav .tab').forEach(function (t) {
    var k = t.getAttribute('data-sec'); if (t.querySelector('.tab-ic')) return;
    var label = t.textContent.trim(); t.title = label;
    t.innerHTML = (IC[k] ? '<span class="tab-ic">' + IC[k] + '</span>' : '') + '<span class="tab-lbl">' + R1.esc(label) + '</span>';
  });
  var tools = $('.nav-tools');
  if (tools) {
    var kb = R1.h('button', { type: 'button', class: 'icon-btn cmdk-btn', title: 'Barra de comandos (Ctrl + K)', 'aria-label': 'Buscar y abrir la barra de comandos (Ctrl + K)' }, IC.search + '<span class="cmdk-lbl">Buscar</span><kbd>Ctrl K</kbd>');
    tools.insertBefore(kb, tools.firstChild);
    kb.addEventListener('click', function () { openCmd(); });
  }
  setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);   // recolocar el indicador de la pestaña

  // ---------- progreso por rutas (solo en este navegador)
  var PKEY = 'r1.progress';
  function prog() { try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch (e) { return {}; } }
  function mark(route, key) {
    var p = prog(); p[route] = p[route] || {}; if (p[route][key]) return;
    p[route][key] = 1; try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ }
  }
  function count(route) { var o = prog()[route] || {}; return Object.keys(o).filter(function (k) { return k[0] !== '_'; }).length; }
  function quizPct() {
    var n = (window.R1_QUIZ || []).length || 1, b = 0;
    try { b = Math.max((+localStorage.getItem('r1.quizBest.rapido') || 0) / 10, (+localStorage.getItem('r1.quizBest.todas') || 0) / n); } catch (e) { /* nada */ }
    return Math.min(1, b);
  }
  var tourTotal = 0;
  var ROUTES = [
    { k: 'entender', ic: IC.tour, t: 'Entender el motor', d: 'Un recorrido guiado, paso a paso, del ciclo de cuatro tiempos al escape.',
      p: function () { var n = tourTotal || (window.R1_TOUR || []).length || 1; return [count('entender'), n, 'pasos']; }, go: function () { R1.showSection('tour'); } },
    { k: 'dentro', ic: IC.mapa, t: 'Ver por dentro', d: 'El mapa 3D y los cortes animados: toca cualquier pieza y ve cómo se mueve.',
      p: function () { return [count('dentro'), Object.keys(window.R1_VIEWS || {}).length + 1, 'vistas']; }, go: function () { R1.showSection('mapa'); } },
    { k: 'taller', ic: IC.mant, t: 'Mantenimiento', d: 'Plan por kilómetros, cómo se hace cada tarea y los torques del manual.',
      p: function () { return [count('taller'), (window.R1_GUIAS || []).length || 1, 'guías']; }, go: function () { R1.showSection('mant'); } },
    { k: 'diag', ic: IC.diag, t: 'Diagnosticar una avería', d: 'Elige el síntoma, responde sí o no y llega a las causas posibles.',
      p: function () { var A = window.R1_AVERIAS; return [count('diag'), (A && A.sintomas.length) || 1, 'síntomas']; },
      go: function () { R1.showSection('mant'); setTimeout(function () { var a = $('.averias'); if (a) a.scrollIntoView({ block: 'start', behavior: R1.reduceMotion ? 'auto' : 'smooth' }); }, 120); } },
    { k: 'prueba', ic: IC.quiz, t: 'Ponerme a prueba', d: 'Preguntas con imagen 3D, repaso por sistemas y tus fallos para repetir.',
      p: function () { var q = quizPct(); return [Math.round(q * 100), 100, '% de aciertos (tu récord)']; }, go: function () { R1.showSection('quiz'); } }
  ];
  function renderHome() {
    var box = $('#homeBody'); if (!box) return;
    box.innerHTML =
      '<div class="home-quick" role="group" aria-label="Accesos rápidos">' +
        '<button class="btn primary" type="button" data-q="mapa">' + IC.mapa + 'Abrir el motor en 3D</button>' +
        '<button class="btn" type="button" data-q="cine">' + IC.play + 'Una explosión, paso a paso</button>' +
        '<button class="btn" type="button" data-q="gd">🔧 Desarmar el motor paso a paso</button>' +
        '<button class="btn" type="button" data-q="full">' + IC.full + 'Motor a pantalla completa</button>' +
        '<button class="btn" type="button" data-q="cmd">' + IC.search + 'Buscar <kbd>Ctrl K</kbd></button>' +
      '</div>' +
      '<h2 class="home-h">¿Qué quieres hacer?</h2>' +
      '<div class="routes">' + ROUTES.map(function (r) {
        var p = r.p(), pct = Math.max(0, Math.min(100, Math.round(p[0] / p[1] * 100)));
        var started = p[0] > 0;
        return '<button class="route" type="button" data-route="' + r.k + '">' +
          '<span class="route-ic">' + r.ic + '</span><span class="route-t">' + r.t + '</span><span class="route-d">' + r.d + '</span>' +
          '<span class="route-bar" role="progressbar" aria-label="Progreso: ' + r.t + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></span>' +
          '<span class="route-p">' + (r.k === 'prueba' ? (started ? p[0] + ' ' + p[2] : 'Sin intentos todavía') : (started ? p[0] + ' de ' + p[1] + ' ' + p[2] : 'Sin empezar')) + '</span>' +
          '<span class="route-go">' + (started ? 'Seguir →' : 'Empezar →') + '</span></button>';
      }).join('') + '</div>' +
      '<p class="small home-reset">El progreso se guarda solo en este navegador. <button class="linklike" type="button" data-reset>Borrar mi progreso</button></p>';
    $$('[data-route]', box).forEach(function (b) { b.addEventListener('click', function () { ROUTES.filter(function (r) { return r.k === b.getAttribute('data-route'); })[0].go(); }); });
    box.querySelector('[data-q="mapa"]').addEventListener('click', function () { R1.showSection('mapa'); });
    box.querySelector('[data-q="gd"]').addEventListener('click', function () { R1.showSection('mapa'); setTimeout(function () { if (R1.map3d && R1.map3d.guide) R1.map3d.guide(); }, 250); });
    box.querySelector('[data-q="cine"]').addEventListener('click', function () { R1.showSection('mapa'); setTimeout(function () { if (R1.cine) R1.cine.open(); }, 250); });
    box.querySelector('[data-q="full"]').addEventListener('click', function () { R1.showSection('mapa'); setTimeout(function () { if (R1.fullView) R1.fullView.enter(); }, 60); });
    box.querySelector('[data-q="cmd"]').addEventListener('click', function () { openCmd(); });
    box.querySelector('[data-reset]').addEventListener('click', function () {
      if (!window.confirm('¿Borrar tu progreso de las rutas? (No borra tus fallos del quiz ni el plan de mantenimiento)')) return;
      try { localStorage.removeItem(PKEY); } catch (e) { /* nada */ } renderHome(); if (R1.toast) R1.toast('Progreso borrado');
    });
  }
  // qué cuenta como avance
  var origView = R1.showView;
  R1.showView = function (k) { var r = origView.apply(this, arguments); mark('dentro', k); setTimeout(clampNotes, 60); return r; };
  document.addEventListener('toggle', function (e) { var d = e.target; if (d.matches && d.matches('details.guide') && d.open) mark('taller', d.getAttribute('data-guide') || 'x'); }, true);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-sym]'); if (b) mark('diag', b.getAttribute('data-sym')); }, true);
  var tourHost = $('#sec-tour');
  if (tourHost && window.MutationObserver) new MutationObserver(function () {
    var st = $('#tStep'); if (!st) return; var m = /Paso (\d+) de (\d+)/.exec(st.textContent); if (!m) return;
    tourTotal = +m[2]; mark('entender', m[1]);
  }).observe(tourHost, { subtree: true, childList: true, characterData: true });

  // ---------- panel del mapa 3D con pestañas
  var lg = $('#mapLegend'), side = $('#side');
  var TABS = [['pieza', 'Pieza'], ['sistemas', 'Sistemas'], ['efectos', 'Efectos'], ['herr', 'Herramientas']];
  var mtTabs = R1.h('div', { class: 'mt-tabs', role: 'tablist', 'aria-label': 'Panel del mapa 3D' });
  var mtTop = R1.h('div', { class: 'mt-top' });
  var panels = {};
  TABS.forEach(function (t, i) {
    var b = R1.h('button', { class: 'mt-tab', type: 'button', role: 'tab', id: 'mt-t-' + t[0], 'aria-controls': 'mt-p-' + t[0], 'aria-selected': 'false', 'data-mt': t[0], tabindex: '-1' }, t[1]);
    b.addEventListener('click', function () { selectTab(t[0]); });
    mtTabs.appendChild(b);
    panels[t[0]] = R1.h('div', { class: 'mt-panel', role: 'tabpanel', id: 'mt-p-' + t[0], 'aria-labelledby': 'mt-t-' + t[0], 'data-p': t[0], hidden: '' });
  });
  mtTabs.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var vis = $$('.mt-tab', mtTabs).filter(function (b) { return !b.hidden; }), i = vis.indexOf(document.activeElement); if (i < 0) return;
    var n = vis[(i + (e.key === 'ArrowRight' ? 1 : vis.length - 1)) % vis.length]; n.focus(); n.click(); e.preventDefault();
  });
  var mtHints = { sistemas: 'Toca un sistema para resaltarlo en el motor.', efectos: 'Activa cada efecto por separado. Todo es ilustrativo salvo el orden de encendido 1-3-2-4.', herr: '' };
  var curTab = 'sistemas';
  function selectTab(k) {
    curTab = k;
    $$('.mt-tab', mtTabs).forEach(function (b) { var on = b.getAttribute('data-mt') === k; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    Object.keys(panels).forEach(function (p) { panels[p].hidden = p !== k; });
  }
  function classify(n) {
    if (n.nodeType !== 1 || n === mtTabs || n === mtTop || n.classList.contains('mt-panel')) return;
    var txt = n.textContent || '', dest;
    if (n.classList.contains('cine-chip')) dest = mtTop;
    else if (n.hasAttribute('data-sys')) dest = panels.sistemas;
    else if (n.classList.contains('fx-chip') || n.classList.contains('flow-ctl') || /Aceite|Agua|Aire|Sonido/.test(txt)) dest = panels.efectos;
    else dest = panels.herr;
    dest.appendChild(n);
  }
  if (lg) {
    var kids = Array.prototype.slice.call(lg.childNodes);
    lg.classList.add('mtools'); lg.setAttribute('aria-label', 'Panel del mapa 3D');
    lg.appendChild(mtTop); lg.appendChild(mtTabs);
    Object.keys(panels).forEach(function (p) {
      if (mtHints[p]) panels[p].appendChild(R1.h('p', { class: 'mt-hint' }, mtHints[p]));
      lg.appendChild(panels[p]);
    });
    kids.forEach(classify);
    if (window.MutationObserver) new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, classify); }); }).observe(lg, { childList: true });
    selectTab('sistemas');
  }
  // la ficha (y la lista de piezas) entra en la pestaña «Pieza» con el visor grande; si no, vuelve a la columna lateral
  var sideKids = ['#stageCard', '#ficha'].map(function (q) { return $(q); }).concat([$('#chips') && $('#chips').parentNode]).filter(Boolean);
  var crank = $('#crankBar'), main = $('#main');
  function place() {
    var sec = curSec(), mapWide = sec === 'mapa' && WIDE.matches;
    document.body.setAttribute('data-sec', sec);
    // interfaz de pantalla dividida (nx.js): la ficha va en su cajón y los controles del cigüeñal en el escenario
    if (document.body.classList.contains('nx')) { var p0 = mtTabs.querySelector('[data-mt="pieza"]'); if (p0) p0.hidden = true; if (curTab === 'pieza') selectTab('sistemas'); sideKids.forEach(function (n) { if (n.parentNode !== side) side.appendChild(n); }); return; }
    var pt = mtTabs.querySelector('[data-mt="pieza"]');
    if (mapWide) {
      sideKids.forEach(function (n) { if (n.parentNode !== panels.pieza) panels.pieza.appendChild(n); });
      if (pt) pt.hidden = false;
    } else {
      sideKids.forEach(function (n) { if (n.parentNode !== side) side.appendChild(n); });
      if (pt) pt.hidden = true;
      if (curTab === 'pieza') selectTab('sistemas');
    }
    // controles del cigüeñal: flotan sobre el visor grande
    var host = $('#map3d');
    if (mapWide && host && host.parentNode && host.parentNode.id === 'sec-mapa') { if (crank.parentNode !== host) { host.appendChild(crank); crank.classList.add('crank-ov'); } }
    else if (crank.parentNode !== main) { main.insertBefore(crank, main.firstChild); crank.classList.remove('crank-ov'); }
  }
  var origOpen = R1.openFicha;
  R1.openFicha = function (id) {
    // desde la portada (la ficha está oculta allí) se pasa al mapa 3D, y si la pieza está dibujada, la cámara va hacia ella
    if (curSec() === 'inicio') { R1.showSection('mapa'); if (R1.map3d && R1.map3d.has(id)) setTimeout(function () { R1.map3d.focus(id); }, 60); }
    var r = origOpen.apply(this, arguments); if (curSec() === 'mapa' && WIDE.matches && !document.body.classList.contains('nx')) selectTab('pieza'); return r;
  };
  if (WIDE.addEventListener) WIDE.addEventListener('change', place); else if (WIDE.addListener) WIDE.addListener(place);

  // ---------- notas largas: dos líneas y «Leer más»
  function clampNotes() {
    $$('[data-section]:not([hidden]) p.note').forEach(function (p) {
      if (p.getAttribute('data-clamp') || p.closest('.cine')) return;
      p.classList.add('clamp');
      if (p.scrollHeight <= p.clientHeight + 4) { p.classList.remove('clamp'); return; }   // corta: no hace falta
      p.setAttribute('data-clamp', '1');
      var b = R1.h('button', { class: 'linklike note-more', type: 'button', 'aria-expanded': 'false' }, 'Leer más');
      b.addEventListener('click', function () { var open = p.classList.toggle('clamp'); b.textContent = open ? 'Leer más' : 'Leer menos'; b.setAttribute('aria-expanded', open ? 'false' : 'true'); });
      p.insertAdjacentElement('afterend', b);
    });
  }

  // ---------- título principal para lectores de pantalla fuera de la portada (la portada tiene el suyo visible)
  var h1 = R1.h('h1', { class: 'sr-only', id: 'secH1' }); $('#main').insertBefore(h1, $('#main').firstChild);
  function syncH1() {
    var sec = curSec(), t = $('.nav .tab[data-sec="' + sec + '"]');
    h1.hidden = sec === 'inicio';
    h1.textContent = 'Motor R1 por dentro: ' + (t ? t.textContent.trim() : sec);
  }

  // ---------- cambio de sección
  var origShow = R1.showSection;
  R1.showSection = function (sec) {
    var r = origShow.apply(this, arguments);
    place(); syncH1();
    if (sec === 'inicio') renderHome();
    if (sec === 'mapa') mark('dentro', 'mapa');
    try { if (history.replaceState) history.replaceState(null, '', sec === 'inicio' ? location.pathname + location.search : '#' + sec); } catch (e) { /* file:// sin historial */ }
    setTimeout(clampNotes, 80);
    return r;
  };
  place(); syncH1(); if (curSec() === 'inicio') renderHome(); setTimeout(clampNotes, 200);

  // ---------- barra de comandos (Ctrl + K)
  var dlg = null, inp, list, items = [], act = 0;
  function chip(re) { var b = null; $$('#mapLegend button').some(function (x) { if (re.test(x.textContent)) { b = x; return true; } return false; }); return b; }
  function inMap(fn) { return function () { if (curSec() !== 'mapa') R1.showSection('mapa'); setTimeout(fn, 60); }; }
  function actions() {
    var A = [];
    $$('.nav .tab').forEach(function (t) { var k = t.getAttribute('data-sec'); A.push({ t: 'Ir a ' + t.textContent.trim(), k: 'Sección', ic: IC[k] || '', run: function () { R1.showSection(k); } }); });
    A.push({ t: 'Motor a pantalla completa (sin interfaz)', k: 'Mapa 3D', ic: IC.full, run: inMap(function () { if (R1.fullView) R1.fullView.enter(); }) });
    A.push({ t: 'Una explosión, paso a paso', k: 'Mapa 3D', ic: IC.play, run: inMap(function () { if (R1.cine) R1.cine.open(); }) });
    A.push({ t: 'Desarmar el motor paso a paso (y volver a armarlo)', k: 'Mapa 3D', ic: IC.mapa, run: inMap(function () { R1.map3d.guide(); }) });
    A.push({ t: 'Vista inicial del motor', k: 'Mapa 3D', ic: IC.mapa, run: inMap(function () { R1.map3d.clear(); R1.map3d.view([640, 420, 780], [0, 40, 0]); }) });
    [['Explosiones: activar o quitar', /Explosiones/], ['Humo: activar o quitar', /Humo/], ['Flujo de aceite: activar o quitar', /Aceite/], ['Flujo de agua (refrigerante): activar o quitar', /Agua/],
      ['Flujo de aire: activar o quitar', /Aire/], ['Despiezar o montar el motor', /Despiezar|Montar/], ['Carcasas: en corte, transparentes o cerradas', /Carcasas/], ['Aspecto real o colores por sistema', /Aspecto|Colores por sistema/]]
      .forEach(function (a) { A.push({ t: a[0], k: 'Mapa 3D', ic: IC.mapa, run: inMap(function () { var b = chip(a[1]); if (b) b.click(); }) }); });
    A.push({ t: 'Mostrar todas las piezas (quitar resaltado y aislamiento)', k: 'Mapa 3D', ic: IC.mapa, run: inMap(function () { R1.map3d.clear(); }) });
    Object.keys(window.R1_VIEWS || {}).forEach(function (k) { A.push({ t: window.R1_VIEWS[k].titulo, k: 'Corte', ic: IC.cortes, run: function () { R1.showView(k); } }); });
    A.push({ t: 'Cambiar el tema (automático, claro, oscuro)', k: 'Ajuste', ic: '', run: function () { var b = $('#themeBtn'); if (b) b.click(); } });
    A.push({ t: 'Ver los atajos de teclado', k: 'Ayuda', ic: '', run: function () { if (R1.openShortcuts) R1.openShortcuts(); } });
    return A;
  }
  function build() {
    dlg = R1.h('dialog', { class: 'cmdk', 'aria-label': 'Barra de comandos' },
      '<div class="cmdk-in"><div class="cmdk-top">' + IC.search +
      '<input type="text" autocomplete="off" spellcheck="false" placeholder="Busca una pieza, un corte, una sección o una acción…" role="combobox" aria-expanded="true" aria-controls="cmdkList" aria-autocomplete="list" aria-label="Comando o búsqueda">' +
      '<kbd>Esc</kbd></div><ul class="cmdk-list" id="cmdkList" role="listbox" aria-label="Resultados"></ul>' +
      '<p class="cmdk-foot small"><kbd>↑</kbd><kbd>↓</kbd> elegir · <kbd>Enter</kbd> abrir · <kbd>Esc</kbd> cerrar</p></div>');
    document.body.appendChild(dlg);
    inp = dlg.querySelector('input'); list = dlg.querySelector('ul');
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); if (items[act]) run(items[act]); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }
  function render() {
    var q = norm(inp.value).trim(), toks = q.split(/\s+/).filter(Boolean);
    var A = actions().map(function (a) {
      var t = norm(a.t + ' ' + a.k), sc = 0;
      if (!toks.length) sc = a.k === 'Sección' ? 3 : a.k === 'Mapa 3D' ? 2 : 0;
      else if (toks.every(function (k) { return t.indexOf(k) >= 0; })) sc = 10 + (norm(a.t).indexOf(q) === 0 ? 6 : 0);
      return { a: a, sc: sc };
    }).filter(function (x) { return x.sc > 0; }).sort(function (x, y) { return y.sc - x.sc; }).map(function (x) { return x.a; });
    var P = [], O = [];
    if (toks.length) {
      P = (R1.searchParts ? R1.searchParts(inp.value, 8) : []).map(function (p) { return { t: p.nombre, k: 'Pieza', meta: 'fig. ' + p.figura + ' · ' + p.numeroPieza, ic: '', run: function () { R1.openFicha(p.id); if (curSec() === 'mapa' && R1.map3d && R1.map3d.has(p.id)) R1.map3d.focus(p.id); } }; });
      O = (R1.searchOther ? R1.searchOther(inp.value, 5) : []).filter(function (o) { return o.tipo !== 'Corte'; }).map(function (o) { return { t: o.label, k: o.tipo, meta: o.meta, ic: '', run: o.go }; });
    }
    items = (toks.length ? A.slice(0, 6).concat(P, O, A.slice(6, 10)) : A.slice(0, 16));
    act = 0; list.innerHTML = '';
    if (!items.length) { list.innerHTML = '<li class="cmdk-empty">Sin resultados. Prueba con otra palabra o un número de pieza.</li>'; return; }
    items.forEach(function (it, i) {
      var li = R1.h('li', { role: 'option', id: 'cmdk-o' + i, 'aria-selected': i === 0 ? 'true' : 'false', class: 'cmdk-item' },
        '<span class="cmdk-ic">' + (it.ic || '') + '</span><span class="cmdk-t">' + R1.esc(it.t) + (it.meta ? '<small>' + R1.esc(it.meta) + '</small>' : '') + '</span><span class="cmdk-k">' + R1.esc(it.k) + '</span>');
      li.addEventListener('mousedown', function (e) { e.preventDefault(); run(it); });
      li.addEventListener('mousemove', function () { if (act !== i) { act = i; mark2(); } });
      list.appendChild(li);
    });
    mark2();
  }
  function mark2() {
    $$('.cmdk-item', list).forEach(function (o, i) { o.setAttribute('aria-selected', i === act ? 'true' : 'false'); });
    inp.setAttribute('aria-activedescendant', 'cmdk-o' + act);
    var el = document.getElementById('cmdk-o' + act); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function move(d) { if (!items.length) return; act = (act + d + items.length) % items.length; mark2(); }
  function run(it) { dlg.close(); setTimeout(function () { it.run(); }, 10); }
  function openCmd() {
    if (!dlg) build();
    if (R1.fullView && R1.fullView.on) R1.fullView.exit();
    inp.value = ''; render();
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    inp.focus();
  }
  R1.openCommands = openCmd;
  function typing() { var a = document.activeElement; return a && (/input|textarea|select/i.test(a.tagName) || a.isContentEditable); }
  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopPropagation(); if (dlg && dlg.open) dlg.close(); else openCmd(); return; }
    if (e.key === '/' && !typing() && !e.ctrlKey && !e.metaKey && curSec() !== 'inicio') { e.preventDefault(); e.stopPropagation(); openCmd(); return; }
    // Esc en el mapa: deja de aislar una pieza o sistema
    if (e.key === 'Escape' && curSec() === 'mapa' && R1.map3d && R1.map3d.iso && !(R1.fullView && R1.fullView.on) && !document.querySelector('dialog[open]')) R1.map3d.isolate(null);
  }, true);
})();
