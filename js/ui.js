/* Interfaz 2: indicador de pestaña deslizante, tema claro/oscuro, ondas al tocar, aparición suave,
   avisos flotantes y botón para volver arriba. Solo presentación; todo funciona sin él. */
(function () {
  'use strict';
  var R1 = window.R1, $ = R1.$, $$ = R1.$$;
  var reduce = R1.reduceMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- avisos flotantes
  var toasts = document.createElement('div'); toasts.className = 'toasts'; toasts.setAttribute('role', 'status'); toasts.setAttribute('aria-live', 'polite');
  document.body.appendChild(toasts);
  R1.toast = function (msg, ms) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; toasts.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 260); }, ms || 2200);
  };

  // ---------- navegación: pista con indicador
  var nav = $('.nav');
  var track = document.createElement('div'); track.className = 'nav-track';
  $$('.tab', nav).forEach(function (t) { track.appendChild(t); });
  var ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); track.insertBefore(ind, track.firstChild);
  nav.appendChild(track);
  track.setAttribute('role', 'tablist'); track.setAttribute('aria-label', nav.getAttribute('aria-label') || 'Secciones'); nav.removeAttribute('role');
  nav.style.display = 'flex'; nav.style.alignItems = 'center';
  function moveInd() {
    var sel = $('.tab[aria-selected="true"]', track); if (!sel) return;
    ind.style.width = sel.offsetWidth + 'px'; ind.style.transform = 'translateX(' + sel.offsetLeft + 'px)';
    var l = sel.offsetLeft, r = l + sel.offsetWidth;
    if (l < track.scrollLeft || r > track.scrollLeft + track.clientWidth) track.scrollTo({ left: l - 20, behavior: reduce ? 'auto' : 'smooth' });
  }
  if (reduce) ind.style.transition = 'none';
  window.addEventListener('resize', moveInd);
  // si cambia el ancho de alguna pestaña (iconos, fuentes, nombres cortos) el indicador se recoloca
  if (window.ResizeObserver) { var roInd = new ResizeObserver(function () { moveInd(); }); $$('.tab', track).forEach(function (t) { roInd.observe(t); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);

  // ---------- tema: automático → claro → oscuro
  var tools = document.createElement('div'); tools.className = 'nav-tools';
  var ICON = {
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'
  };
  var NAME = { auto: 'automático', light: 'claro', dark: 'oscuro' };
  var theme = 'auto'; try { theme = localStorage.getItem('r1.theme') || 'auto'; } catch (e) { /* sin almacenamiento */ }
  var tb = document.createElement('button'); tb.type = 'button'; tb.className = 'icon-btn'; tb.id = 'themeBtn';
  function applyTheme(announce) {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', theme);
    tb.innerHTML = ICON[theme]; tb.setAttribute('aria-label', 'Tema: ' + NAME[theme] + '. Cambiar tema'); tb.title = 'Tema: ' + NAME[theme];
    try { localStorage.setItem('r1.theme', theme); } catch (e) { /* nada */ }
    if (announce) R1.toast('Tema ' + NAME[theme]);
    if (R1.map3d && R1.map3d.refresh) R1.map3d.refresh();
  }
  tb.addEventListener('click', function () { theme = theme === 'auto' ? 'light' : theme === 'light' ? 'dark' : 'auto'; applyTheme(true); });
  tools.appendChild(tb); nav.appendChild(tools);
  applyTheme(false);

  // ---------- onda al tocar botones, pestañas y chips
  document.addEventListener('pointerdown', function (e) {
    if (reduce) return;
    var b = e.target.closest && e.target.closest('.btn, .chip, .subnav .tab'); if (!b) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('span');
    s.className = 'ripple'; s.style.width = s.style.height = d + 'px';
    s.style.left = (e.clientX - r.left - d / 2) + 'px'; s.style.top = (e.clientY - r.top - d / 2) + 'px';
    b.appendChild(s); setTimeout(function () { s.remove(); }, 600);
  });

  // ---------- tarjetas que aparecen al entrar en pantalla
  var io = (!reduce && 'IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -40px 0px' }) : null;
  function revealIn(sec) {
    if (!io || !sec) return;
    $$('.card, .vid-card, .pl-item, .gl-item, .gauge', sec).forEach(function (el, i) {
      if (el.dataset.rv) return; el.dataset.rv = '1';
      var r = el.getBoundingClientRect(); if (r.top < window.innerHeight) return;   // lo que ya se ve no se anima
      el.classList.add('reveal'); el.style.transitionDelay = Math.min(i, 6) * 40 + 'ms'; io.observe(el);
    });
  }

  // ---------- cada cambio de sección: mover el indicador y preparar la aparición suave
  var orig = R1.showSection;
  R1.showSection = function (sec) {
    orig.apply(this, arguments);
    moveInd();
    setTimeout(function () { revealIn(document.getElementById('sec-' + sec)); }, 30);
  };
  moveInd();

  // ---------- avisos en acciones que guardan algo
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-done]');
    if (t) setTimeout(function () { R1.toast('Guardado en tu historial de mantenimiento'); }, 50);
  });

  // ---------- volver arriba
  var up = document.createElement('button'); up.type = 'button'; up.className = 'icon-btn totop'; up.setAttribute('aria-label', 'Volver arriba');
  up.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  up.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  document.body.appendChild(up);
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { up.classList.toggle('show', window.scrollY > 700); ticking = false; });
  }, { passive: true });

  // ---------- cifras de la portada que cuentan hasta su valor
  if (!reduce) {
    $$('.stats dd').forEach(function (dd) {
      var node = dd.firstChild; if (!node || node.nodeType !== 3) return;
      var txt = node.nodeValue, m = /^(\d+)(,(\d))?\s*$/.exec(txt.trim()); if (!m) return;
      var target = parseFloat(m[1] + (m[3] ? '.' + m[3] : '')), dec = m[3] ? 1 : 0, t0 = performance.now();
      (function step(t) {
        var k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3), v = target * e;
        node.nodeValue = (dec ? v.toFixed(1).replace('.', ',') : Math.round(v)) + ' ';
        if (k < 1) requestAnimationFrame(step); else node.nodeValue = txt;
      })(t0);
    });
  }
})();

/* Imprimir (o guardar como PDF desde el diálogo de impresión) la ficha abierta o el plan de mantenimiento.
   Se copia el contenido a un área propia y la hoja de estilos de impresión oculta todo lo demás. */
(function () {
  'use strict';
  var R1 = window.R1;
  var area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area);
  function done() { document.body.classList.remove('printing'); area.innerHTML = ''; }
  R1.printPart = function (kind) {
    var src = kind === 'plan' ? document.querySelector('.planner') : kind === 'guia' ? (R1._printFrom && R1._printFrom.closest('details.guide')) : (kind === 'shims' || kind === 'tool') ? (R1._printFrom && R1._printFrom.closest('.tool-card')) : document.getElementById('ficha'); if (!src) return;
    var head = '<p class="print-head">Motor Yamaha YZF-R1 2015-2019 · ' + (kind === 'plan' ? 'Plan de mantenimiento' : kind === 'guia' ? 'Guía de mantenimiento' : kind === 'shims' ? 'Holgura de válvulas y pastillas' : kind === 'tool' ? 'Comprobación de medidas' : 'Ficha de pieza') + ' · ' + new Date().toLocaleDateString('es') + '</p>';
    area.innerHTML = head + src.outerHTML +
      '<p class="print-foot">Guía de estudio hecha con el catálogo de piezas 2015, el manual de servicio 2015, el manual de torques 2015-2019 y los manuales del propietario. No reemplaza al manual de servicio.</p>';
    var srcIn = R1.$$('input', src), cpIn = R1.$$('input', area);   // los valores escritos no viajan en outerHTML
    cpIn.forEach(function (inp, i) { var sp = document.createElement('span'); sp.className = 'print-val'; sp.textContent = (srcIn[i] && srcIn[i].value) || '—'; inp.parentNode.replaceChild(sp, inp); });
    R1.$$('details', area).forEach(function (d) { d.open = true; });
    R1.$$('[id]', area).forEach(function (e) { e.id = ''; });
    document.body.classList.add('printing');
    window.print();
    setTimeout(done, 500);
  };
  window.addEventListener('afterprint', done);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-print]'); if (b) { R1._printFrom = b; R1.printPart(b.getAttribute('data-print')); } });
})();

/* App instalable y sin internet: solo cuando la página se sirve desde http/https (con doble clic, file://, no aplica). */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  function link(rel, href, extra) { var l = document.createElement('link'); l.rel = rel; l.href = href; if (extra) Object.keys(extra).forEach(function (k) { l.setAttribute(k, extra[k]); }); document.head.appendChild(l); }
  link('manifest', 'manifest.webmanifest');
  link('apple-touch-icon', 'icons/icon-192.png');
  link('icon', 'icons/icon.svg', { type: 'image/svg+xml' });
  var m = document.createElement('meta'); m.name = 'theme-color'; m.content = '#1c4ed8'; document.head.appendChild(m);
  // en el servidor local de pruebas no se instala (guardaría copias viejas de los archivos que se están editando); con ?sw sí
  var devHost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !/[?&]sw\b/.test(location.search);
  if (devHost && navigator.serviceWorker) navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); });
  if ('serviceWorker' in navigator && !devHost) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* sin service worker: la app funciona igual */ }); });
})();

/* Transición suave al cambiar de sección y panel de atajos de teclado («?»). */
(function () {
  'use strict';
  var R1 = window.R1;
  var reduce = R1.reduceMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var orig = R1.showSection, lastSec = null;
  R1.showSection = function (sec) {
    orig.apply(this, arguments);
    if (reduce || sec === lastSec) { lastSec = sec; return; }
    lastSec = sec;
    var el = document.getElementById('sec-' + sec); if (!el) return;
    el.classList.remove('sec-in'); void el.offsetWidth; el.classList.add('sec-in');
    setTimeout(function () { el.classList.remove('sec-in'); }, 420);
  };
  // atajos
  var dlg = null;
  var KEYS = [['Ctrl + K', 'Barra de comandos: buscar piezas, cortes, secciones y acciones'], ['/', 'Buscar (en la portada) o abrir la barra de comandos'], ['?', 'Ver estos atajos'], ['1 – 9', 'Cambiar de sección (Inicio, Mapa 3D, Cortes…)'], ['F', 'Mapa 3D a pantalla completa, sin la interfaz'], ['Doble clic', 'Sobre una pieza del mapa 3D: desarmarla (luego se puede volver a poner)'], ['Espacio', 'Pausar o reanudar el giro del motor'],
    ['← →', 'En el recorrido guiado: paso anterior o siguiente'], ['Flechas', 'Sobre el 3D: girar el motor (haz clic en él antes)'], ['Ctrl + rueda', 'Acercar o alejar el 3D'], ['Esc', 'Cerrar la ficha o esta ventana']];
  function openHelp() {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'vid-modal kb-modal'; document.body.appendChild(dlg);
      dlg.innerHTML = '<div class="vm-in"><div class="vm-top"><h3>Atajos de teclado</h3><button type="button" class="btn sm" data-x>Cerrar ✕</button></div>' +
        '<table class="tbl kb-tbl"><tbody>' + KEYS.map(function (k) { return '<tr><td><kbd>' + k[0] + '</kbd></td><td>' + k[1] + '</td></tr>'; }).join('') + '</tbody></table></div>';
      dlg.querySelector('[data-x]').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  R1.openShortcuts = openHelp;
  function typing() { var a = document.activeElement; return a && (/input|textarea|select/i.test(a.tagName) || a.isContentEditable); }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || typing()) return;
    if (document.querySelector('dialog[open]') && e.key !== 'Escape') return;
    if (e.key === '?') { e.preventDefault(); openHelp(); return; }
    if (/^[1-9]$/.test(e.key)) {
      var tabs = R1.$$('.nav .tab'), t = tabs[+e.key - 1];
      if (t) { e.preventDefault(); t.click(); }
      return;
    }
    if (e.key === ' ' && !(document.activeElement && /button|a/i.test(document.activeElement.tagName))) {
      var bar = document.getElementById('crankBar'); if (bar && !bar.hidden) { e.preventDefault(); R1.setPlaying(!R1.clock.playing); }
      return;
    }
    var tour = document.getElementById('sec-tour');
    if (tour && !tour.hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var b = document.getElementById(e.key === 'ArrowRight' ? 'tNext' : 'tPrev'); if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  });
  // botón «?» junto al del tema
  var tools = document.querySelector('.nav-tools');
  if (tools) {
    var kb = document.createElement('button'); kb.type = 'button'; kb.className = 'icon-btn kb-btn'; kb.setAttribute('aria-label', 'Atajos de teclado'); kb.title = 'Atajos de teclado (?)';
    kb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>';
    kb.addEventListener('click', openHelp); tools.insertBefore(kb, tools.firstChild);
  }
})();
