/* Interfaz «lámina suiza»: pantalla dividida.
   Izquierda: el escenario (el motor 3D tal cual, con sus colores y animaciones, o el corte 2D cuando se está en Cortes).
   Derecha: cuadrícula con líneas finas — cabecera con menú entre paréntesis, contenido de la sección y título grande con contador.
   Abajo, a todo el ancho: una cinta curva con las secciones de la app (es el menú principal).
   Solo reorganiza y presenta; las secciones siguen funcionando igual. Las cifras de la cinta salen de los datos cargados. */
(function () {
  'use strict';
  var R1 = window.R1, $ = R1.$, $$ = R1.$$;
  var NARROW = window.matchMedia('(max-width: 920px)');

  function count(x) { return !x ? 0 : (Array.isArray(x) ? x.length : Object.keys(x).length); }
  // subtítulo de cada sección (las cifras se cuentan de los datos que la app ya tiene cargados)
  function sub(k) {
    switch (k) {
      case 'inicio': return 'Yamaha YZF-R1 · 2015–2019';
      case 'mapa': return (R1.map3d ? R1.map3d.partIds().length : count(window.R1_PARTS)) + ' piezas en 3D · 12 sistemas';
      case 'cortes': return count(window.R1_VIEWS) + ' cortes animados';
      case 'acel': return 'Acelerador, rpm y sonido';
      case 'videos': return count(window.R1_VIDEOS) + ' videos';
      case 'tour': return count(window.R1_TOUR) + ' paradas';
      case 'quiz': return count(window.R1_QUIZ) + ' preguntas';
      case 'mant': return count(window.R1_GUIAS) + ' guías del manual';
      case 'glosario': return count(window.R1_GLOSARIO) + ' términos';
      case 'fuentes': return count(window.R1_SOURCES) + ' fuentes citadas';
    }
    return '';
  }

  function init() {
    var nav = $('.nav'), main = $('#main'), side = $('#side'), wrap = $('.wrap');
    if (!nav || !main || !wrap) return;
    var SECS = $$('.nav .tab').map(function (t) {
      var ic = t.querySelector('.tab-ic'), lbl = t.querySelector('.tab-lbl');
      return { k: t.getAttribute('data-sec'), t: (lbl ? lbl.textContent : t.textContent).trim(), ic: ic ? ic.innerHTML : '' };
    });
    document.body.classList.add('nx');

    // ---------- estructura
    var root = R1.h('div', { class: 'nx-root' });
    var stage = R1.h('section', { class: 'nx-stage', id: 'nxStage', 'aria-label': 'Escenario: el motor y los cortes' });
    stage.innerHTML = '<div class="nx-top" aria-hidden="true"><span class="nx-mark">motor r1</span><span>ES</span><span>Guía de estudio · 2015–2019</span></div>' +
      '<div class="nx-slot" data-slot="3d"></div><div class="nx-slot" data-slot="view"></div><div class="nx-slot" data-slot="tour"></div>';
    var panel = R1.h('div', { class: 'nx-panel', id: 'nxPanel' });
    var head = R1.h('header', { class: 'nx-head' });
    head.innerHTML = '<div class="nx-intro"><b>El motor de la Yamaha R1, pieza a pieza.</b><br>Mapa 3D, cortes animados y fichas con fuente.</div>' +
      '<nav class="nx-menu" aria-label="Herramientas"><button type="button" data-m="buscar">(Buscar)</button>' +
      '<button type="button" data-m="fijar" aria-pressed="false">(Fijar panel)</button><button type="button" data-m="fondo" aria-pressed="true">(Fondo oscuro)</button><button type="button" data-m="tema">(Tema)</button><button type="button" data-m="atajos">(Atajos)</button></nav>';
    var title = R1.h('div', { class: 'nx-title', 'aria-hidden': 'true' });
    title.innerHTML = '<div class="nx-row"><span>Sección</span><span class="nx-ctr" data-ctr>01</span><span data-sub></span></div><div class="nx-big" data-big></div>';
    var ribbon = R1.h('nav', { class: 'nx-ribbon', id: 'nxRibbon', 'aria-label': 'Secciones' });
    ribbon.innerHTML = '<button type="button" class="nx-rb-arr" data-d="-1" aria-label="Sección anterior">‹</button><div class="nx-rb-view"><div class="nx-rb-track"></div></div><button type="button" class="nx-rb-arr" data-d="1" aria-label="Sección siguiente">›</button>';
    var track = ribbon.querySelector('.nx-rb-track');
    SECS.forEach(function (s, i) {
      var b = R1.h('button', { type: 'button', class: 'nx-tile' + (i % 3 === 1 ? ' inv' : ''), 'data-sec': s.k, 'aria-label': (i + 1) + '. ' + s.t });
      b.innerHTML = '<span class="nx-tn">' + String(i + 1).padStart(2, '0') + '</span><span class="nx-ti">' + s.ic + '</span><span class="nx-tt">' + R1.esc(s.t) + '</span>';
      track.appendChild(b);
    });
    panel.appendChild(head); panel.appendChild(main); if (side) panel.appendChild(side); panel.appendChild(title);
    // riel: cuando el panel se oculta solo, queda una tira fina con las secciones agrupadas
    var GROUPS = [['Explorar', ['inicio', 'mapa', 'cortes', 'acel', 'videos']], ['Aprender', ['tour', 'quiz', 'mant']], ['Consultar', ['glosario', 'fuentes']]];
    var rail = R1.h('nav', { class: 'nx-rail', 'aria-label': 'Secciones agrupadas' });
    rail.innerHTML = '<button type="button" class="nx-rail-open" aria-label="Mostrar el panel" aria-expanded="false">‹</button>' +
      GROUPS.map(function (g) {
        return '<div class="nx-rg" role="group" aria-label="' + g[0] + '"><span class="nx-rg-h" aria-hidden="true">' + g[0] + '</span>' +
          g[1].map(function (k) { var s = SECS.filter(function (x) { return x.k === k; })[0]; return s ? '<button type="button" class="nx-rb" data-sec="' + k + '" title="' + R1.esc(s.t) + '" aria-label="' + R1.esc(s.t) + '">' + s.ic + '</button>' : ''; }).join('') + '</div>';
      }).join('');
    root.appendChild(stage); root.appendChild(panel); root.appendChild(rail); root.appendChild(ribbon);
    wrap.parentNode.insertBefore(root, wrap);
    // si la app arrancó en el mapa 3D, la ficha pudo quedar en la pestaña «Pieza» del mapa: vuelve a su cajón
    if (side) {
      [$('#stageCard'), $('#ficha'), $('#chips') && $('#chips').parentNode].forEach(function (n) { if (n && n.parentNode !== side) side.appendChild(n); });
      var pt = $('.mt-tab[data-mt="pieza"]'); if (pt) { pt.hidden = true; if (pt.getAttribute('aria-selected') === 'true') { var st = $('.mt-tab[data-mt="sistemas"]'); if (st) st.click(); } }
    }
    // el pie de página va al final del contenido
    var foot = wrap.querySelector('footer'); if (foot) main.appendChild(foot);
    wrap.appendChild(nav);   // el menú de pestañas original queda (oculto) para los atajos 1–9 y el teclado
    nav.setAttribute('aria-hidden', 'true'); nav.hidden = true;
    // las herramientas de la barra original (buscar, atajos, tema) ya están en el menú entre paréntesis
    var tools = $('.nav-tools'); if (tools) { tools.hidden = true; }
    main.setAttribute('tabindex', '-1');

    // ---------- el escenario
    var slot3d = stage.querySelector('[data-slot="3d"]'), slotView = stage.querySelector('[data-slot="view"]'), slotTour = stage.querySelector('[data-slot="tour"]');
    var map3d = $('#map3d'), viewHost = $('#viewHost'), crank = $('#crankBar');
    if (map3d) slot3d.appendChild(map3d);
    if (viewHost) slotView.appendChild(viewHost);
    if (crank) { stage.appendChild(crank); crank.classList.add('nx-crank'); }

    // ---------- título grande con contador
    var big = title.querySelector('[data-big]'), ctr = title.querySelector('[data-ctr]'), subEl = title.querySelector('[data-sub]'), shown = null;
    function showTitle(k, preview) {
      if (shown === k + (preview ? '?' : '')) return; shown = k + (preview ? '?' : '');
      var i = SECS.map(function (s) { return s.k; }).indexOf(k); if (i < 0) return;
      title.classList.toggle('preview', !!preview);
      big.classList.remove('in'); void big.offsetWidth;
      big.textContent = SECS[i].t; ctr.textContent = String(i + 1).padStart(2, '0'); subEl.textContent = sub(k);
      big.classList.add('in');
    }

    // ---------- cinta curva de secciones (cilindro visto desde dentro; en el teléfono, fila con desplazamiento)
    var tiles = $$('.nx-tile', track), N = tiles.length, pos = 0, target = 0, raf = 0;

    function curSec() { return document.body.getAttribute('data-sec') || 'inicio'; }
    function idxOf(k) { for (var i = 0; i < N; i++) if (tiles[i].getAttribute('data-sec') === k) return i; return 0; }
    function layout() {
      var flat = NARROW.matches, R = flat ? 0 : Math.max(700, ribbon.clientWidth * 0.62);
      var step = flat ? 0 : (158 / R) * 180 / Math.PI;   // grados entre miniaturas: ancho de miniatura + hueco, sobre el radio
      tiles.forEach(function (t, i) {
        if (flat) { t.style.transform = ''; t.style.opacity = ''; return; }
        var d = ((i - pos) % N + N + N / 2) % N - N / 2;   // la cinta da la vuelta: tras la última sección vuelve la primera
        var a = -d * step, vis = Math.abs(a) < 72;   // negativo: la siguiente sección queda a la derecha
        t.style.transform = 'rotateY(' + a.toFixed(2) + 'deg) translateZ(' + (-R) + 'px)';
        t.style.opacity = vis ? 1 : 0; t.style.visibility = vis ? '' : 'hidden';
      });
      track.style.transform = flat ? '' : 'translateZ(' + (R - 260) + 'px)';
    }
    function animate() {
      cancelAnimationFrame(raf);
      if (R1.reduceMotion) { pos = target; return layout(); }
      (function st() { pos += (target - pos) * 0.16; if (Math.abs(target - pos) < 0.002) pos = target; layout(); if (pos !== target) raf = requestAnimationFrame(st); })();
    }
    // va a la miniatura i por el camino más corto (la cinta es circular)
    function toward(i) { var d = ((i - target) % N + N + N / 2) % N - N / 2; return target + d; }
    function center(i) {
      if (NARROW.matches) { var t = tiles[i]; if (t) t.parentNode.parentNode.scrollTo({ left: t.offsetLeft - (t.parentNode.parentNode.clientWidth - t.offsetWidth) / 2, behavior: R1.reduceMotion ? 'auto' : 'smooth' }); return; }
      target = toward(i); animate();
    }
    tiles.forEach(function (t, i) {
      t.addEventListener('click', function () { R1.showSection(t.getAttribute('data-sec')); });
      t.addEventListener('mouseenter', function () { showTitle(t.getAttribute('data-sec'), true); });
      t.addEventListener('focus', function () { showTitle(t.getAttribute('data-sec'), true); if (!NARROW.matches) { target = toward(i); animate(); } });
      t.addEventListener('mouseleave', function () { showTitle(curSec()); });
      t.addEventListener('blur', function () { showTitle(curSec()); });
    });
    ribbon.addEventListener('keydown', function (e) {
      var i = tiles.indexOf(document.activeElement); if (i < 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var j = (i + (e.key === 'ArrowRight' ? 1 : -1) + N) % N; tiles[j].focus(); }
    });
    $$('.nx-rb-arr', ribbon).forEach(function (b) { b.addEventListener('click', function () { var i = (idxOf(curSec()) + (+b.getAttribute('data-d')) + N) % N; R1.showSection(tiles[i].getAttribute('data-sec')); }); });
    // rueda y arrastre giran la cinta sin cambiar de sección
    ribbon.addEventListener('wheel', function (e) {
      if (NARROW.matches) return; e.preventDefault();
      target = target + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / 120; animate();
    }, { passive: false });
    var drag = null;
    ribbon.addEventListener('pointerdown', function (e) { if (NARROW.matches || e.button) return; drag = { x: e.clientX, t: target, moved: false }; });
    window.addEventListener('pointermove', function (e) { if (!drag) return; var dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; if (drag.moved) { target = drag.t - dx / 110; animate(); } });
    window.addEventListener('pointerup', function () { if (drag && drag.moved) { var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; ribbon.addEventListener('click', stop, { capture: true, once: true }); setTimeout(function () { ribbon.removeEventListener('click', stop, true); }, 50); target = Math.round(target); animate(); } drag = null; });

    // ---------- menú entre paréntesis
    head.querySelector('[data-m="buscar"]').addEventListener('click', function () { if (R1.openCommands) R1.openCommands(); });
    // fondo del visor 3D: oscuro (contrasta con el aluminio de las piezas) o claro; se recuerda en el navegador
    var bg = 'dark'; try { bg = localStorage.getItem('r1.stagebg') || 'dark'; } catch (e) { /* sin almacenamiento */ }
    function setBg(v) {
      bg = v; stage.setAttribute('data-bg', v);
      var b = head.querySelector('[data-m="fondo"]'); b.textContent = v === 'dark' ? '(Fondo oscuro)' : '(Fondo claro)'; b.setAttribute('aria-pressed', v === 'dark' ? 'true' : 'false');
      try { localStorage.setItem('r1.stagebg', v); } catch (e) { /* sin almacenamiento */ }
    }
    head.querySelector('[data-m="fondo"]').addEventListener('click', function () { setBg(bg === 'dark' ? 'light' : 'dark'); });
    setBg(bg);
    // alto de la barra del cigüeñal: el visor termina justo encima
    if (crank && window.ResizeObserver) new ResizeObserver(function () { stage.style.setProperty('--crank-h', (crank.hidden ? 0 : crank.offsetHeight) + 'px'); }).observe(crank);
    head.querySelector('[data-m="tema"]').addEventListener('click', function () { var b = $('#themeBtn'); if (b) b.click(); });
    head.querySelector('[data-m="atajos"]').addEventListener('click', function () { if (R1.openShortcuts) R1.openShortcuts(); else { var k = $('.kb-btn'); if (k) k.click(); } });

    // ---------- portada: dos listas como índice (Explorar / Aprender)
    var hb = $('#sec-inicio');
    if (hb && !hb.querySelector('.nx-lists')) {
      var EXP = ['mapa', 'cortes', 'acel', 'videos'], LEA = ['tour', 'quiz', 'mant', 'glosario', 'fuentes'];
      var li = function (ks) { return ks.map(function (k) { var s = SECS[idxOf(k)]; return s ? '<li><button type="button" data-go="' + k + '">' + R1.esc(s.t) + '</button></li>' : ''; }).join(''); };
      var lists = R1.h('div', { class: 'nx-lists' });
      lists.innerHTML = '<div><h2>Explorar</h2><ul>' + li(EXP) + '</ul></div><div><h2>Aprender</h2><ul>' + li(LEA) + '</ul></div>';
      hb.insertBefore(lists, hb.querySelector('.intro-region') || hb.firstChild.nextSibling);
      $$('[data-go]', lists).forEach(function (b) { b.addEventListener('click', function () { R1.showSection(b.getAttribute('data-go')); }); });
    }

    // ---------- colocar cada cosa según la sección
    function place() {
      var sec = curSec(), i = idxOf(sec);
      tiles.forEach(function (t, k) { t.classList.toggle('on', k === i); if (k === i) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
      $$('.nx-rb', rail).forEach(function (b) { var on = b.getAttribute('data-sec') === sec; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      if (autoMode()) openPanel(true);   // al cambiar de sección se muestra su contenido
      center(i); showTitle(sec);
      // escenario: corte 2D en Cortes; el recorrido usa su propio escenario; en lo demás, el motor 3D
      var tStage = $('#tStage');
      if (sec === 'tour' && tStage) { if (tStage.parentNode !== slotTour) slotTour.appendChild(tStage); }
      stage.setAttribute('data-show', sec === 'cortes' ? 'view' : (sec === 'tour' ? 'tour' : '3d'));
      if (map3d && sec !== 'tour' && map3d.parentNode !== slot3d) slot3d.appendChild(map3d);
      if (crank) { crank.hidden = !(sec === 'mapa' || sec === 'cortes' || sec === 'tour' || sec === 'inicio'); if (crank.parentNode !== stage) stage.appendChild(crank); crank.classList.remove('crank-ov'); stage.style.setProperty('--crank-h', (crank.hidden ? 0 : crank.offsetHeight) + 'px'); }
      if (R1.map3d) {
        var on3d = sec !== 'cortes' && !(sec === 'tour' && !R1.tourWantsMap);
        R1.map3d.setActive(on3d || (sec === 'tour' && R1.tourWantsMap));
      }
      main.scrollTop = 0;
    }
    R1.nxPlace = place;
    // el motor entero cabe en el escenario: la cámara se aleja cuando el escenario es alto y estrecho
    var lastAsp = 0;
    function fitView(force) {
      if (!R1.map3d || stage.getAttribute('data-show') !== '3d') return;
      var w = slot3d.clientWidth, h = slot3d.clientHeight; if (!w || !h) return;
      if (root.classList.contains('nx-auto') && root.classList.contains('nx-open')) w = Math.max(w * 0.5, w - panel.offsetWidth);
      var asp = w / h; if (!force && Math.abs(asp - lastAsp) < 0.05) return; lastAsp = asp;
      var k = Math.min(1.6, Math.max(1.12, 1.35 / asp)), T = [0, 40, 0], D = [640, 380, 740];
      R1.map3d.view([T[0] + D[0] * k, T[1] + D[1] * k, T[2] + D[2] * k], T);
    }
    R1.nxFit = fitView;

    // ---------- panel que se oculta solo (escritorio): entra deslizándose sobre el motor y sale al volver a usarlo
    var pinned = false; try { pinned = localStorage.getItem('r1.panel') === 'fijo'; } catch (e) { /* sin almacenamiento */ }
    var closeT = 0, openT = 0;
    function autoMode() { return !pinned && !NARROW.matches; }
    function openPanel(v) {
      clearTimeout(closeT); clearTimeout(openT);
      var on = autoMode() ? v : true;
      root.classList.toggle('nx-open', on);
      panel.inert = !on;
      rail.querySelector('.nx-rail-open').setAttribute('aria-expanded', on ? 'true' : 'false');
      rail.querySelector('.nx-rail-open').setAttribute('aria-label', on ? 'Ocultar el panel' : 'Mostrar el panel');
      rail.querySelector('.nx-rail-open').textContent = on ? '›' : '‹';
      shiftView(autoMode() && on);
      stage.style.setProperty('--panel-cover', (autoMode() && on ? panel.offsetWidth : 0) + 'px');   // las tarjetas de la derecha del visor se corren para no quedar tapadas
    }
    // con el panel encima, la imagen del motor se corre a la izquierda (suave) para que no quede tapada
    var offNow = 0, offRaf = 0;
    function shiftView(on) {
      if (!R1.map3d || !R1.map3d.offset) return;
      var w = slot3d.clientWidth || 1, to = on ? -Math.min(0.3, panel.offsetWidth / w / 2) : 0, from = offNow, t0 = performance.now();
      if (stage.getAttribute('data-show') !== '3d') to = 0;
      cancelAnimationFrame(offRaf);
      if (R1.reduceMotion) { offNow = to; R1.map3d.offset(to, 0); return; }
      (function st() { var k = Math.min(1, (performance.now() - t0) / 480), e = 1 - Math.pow(1 - k, 3); offNow = from + (to - from) * e; R1.map3d.offset(offNow, 0); if (k < 1) offRaf = requestAnimationFrame(st); })();
    }
    function setPinned(v) {
      pinned = v; try { localStorage.setItem('r1.panel', v ? 'fijo' : 'auto'); } catch (e) { /* sin almacenamiento */ }
      root.classList.toggle('nx-auto', autoMode());
      var b = head.querySelector('[data-m="fijar"]'); b.textContent = v ? '(Ocultar solo)' : '(Fijar panel)'; b.setAttribute('aria-pressed', v ? 'true' : 'false');
      openPanel(true);
      setTimeout(function () { fitView(true); }, 480);
    }
    head.querySelector('[data-m="fijar"]').addEventListener('click', function () { setPinned(!pinned); });
    rail.querySelector('.nx-rail-open').addEventListener('click', function () { openPanel(!root.classList.contains('nx-open')); });
    $$('.nx-rb', rail).forEach(function (b) { b.addEventListener('click', function () { R1.showSection(b.getAttribute('data-sec')); openPanel(true); }); });
    rail.addEventListener('mouseenter', function () { if (!autoMode()) return; clearTimeout(closeT); openT = setTimeout(function () { openPanel(true); }, 140); });
    rail.addEventListener('mouseleave', function () { clearTimeout(openT); });
    panel.addEventListener('mouseenter', function () { clearTimeout(closeT); });
    panel.addEventListener('mouseleave', function (e) {
      if (!autoMode() || (side && side.classList.contains('open'))) return;
      if (e.relatedTarget && (rail.contains(e.relatedTarget) || ribbon.contains(e.relatedTarget))) return;
      closeT = setTimeout(function () { if (!panel.contains(document.activeElement)) openPanel(false); }, 900);
    });
    // al arrastrar o hacer zoom sobre el motor, el panel se aparta
    var sd = null;
    stage.addEventListener('pointerdown', function (e) { sd = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener('pointermove', function (e) { if (sd && e.buttons && Math.hypot(e.clientX - sd.x, e.clientY - sd.y) > 10) { sd = null; if (autoMode() && !(side && side.classList.contains('open'))) openPanel(false); } });
    stage.addEventListener('pointerup', function () { sd = null; });
    stage.addEventListener('wheel', function () { if (autoMode() && !(side && side.classList.contains('open'))) openPanel(false); }, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && autoMode() && root.classList.contains('nx-open') && !(side && side.classList.contains('open')) && !document.querySelector('dialog[open]')) openPanel(false); });
    // al abrir una ficha, el panel aparece (la ficha vive en él)
    var origFicha = R1.openFicha;
    R1.openFicha = function () { var r = origFicha.apply(this, arguments); if (autoMode()) openPanel(true); return r; };
    panel.addEventListener('focusin', function () { if (autoMode()) openPanel(true); });
    root.classList.toggle('nx-auto', autoMode());
    var fb = head.querySelector('[data-m="fijar"]'); fb.textContent = pinned ? '(Ocultar solo)' : '(Fijar panel)'; fb.setAttribute('aria-pressed', pinned ? 'true' : 'false');
    openPanel(true);
    NARROW.addEventListener ? NARROW.addEventListener('change', function () { root.classList.toggle('nx-auto', autoMode()); openPanel(true); }) : 0;
    var fitT = 0;
    window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(function () { fitView(false); shiftView(autoMode() && root.classList.contains('nx-open')); }, 200); });
    var orig = R1.showSection;
    R1.showSection = function (sec, keep) { var r = orig.apply(this, arguments); place(); return r; };
    NARROW.addEventListener ? NARROW.addEventListener('change', function () { layout(); place(); }) : NARROW.addListener(function () { layout(); place(); });
    window.addEventListener('resize', layout);
    layout(); place();
    setTimeout(function () { fitView(true); shiftView(autoMode() && root.classList.contains('nx-open')); }, 200);
    // el visor ya está dentro del escenario: que tome su tamaño nuevo
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 50);
    // ---------- teléfono: el panel es una hoja que sube desde abajo (asomada, media o entera)
    var grab = R1.h('button', { type: 'button', class: 'nx-grab', 'aria-label': 'Mostrar más del panel', 'aria-expanded': 'false' });
    panel.insertBefore(grab, panel.firstChild);
    var SNAP = { peek: null, half: 0.42, full: 0 }, sheet = 'half';
    // borde de arriba de la hoja, medido desde arriba de la pantalla (44 px = siempre se ve la barra con el nombre)
    function sheetTop(k) { return k === 'peek' ? 'calc(100% - var(--rib) - var(--peek))' : 'calc(44px + (100% - 44px - var(--rib)) * ' + SNAP[k] + ')'; }
    function setSheet(k) {
      if (!NARROW.matches) { panel.style.removeProperty('--sheet-top'); panel.removeAttribute('data-sheet'); if (R1.map3d && R1.map3d.offset && !autoMode()) R1.map3d.offset(0, 0); return; }
      sheet = k; panel.setAttribute('data-sheet', k); panel.style.setProperty('--sheet-top', sheetTop(k));
      grab.setAttribute('aria-expanded', k === 'peek' ? 'false' : 'true');
      grab.setAttribute('aria-label', k === 'full' ? 'Bajar el panel' : 'Mostrar más del panel');
      // el motor sube para que se vea por encima de la hoja
      if (R1.map3d && R1.map3d.offset && stage.getAttribute('data-show') === '3d') {
        var sh = slot3d.clientHeight || 1, avail = root.clientHeight - 44 - ribbon.offsetHeight, cover = k === 'half' ? Math.max(0, avail * (1 - SNAP.half) - (root.clientHeight - stage.offsetHeight - ribbon.offsetHeight)) : 0;
        R1.map3d.offset(0, k === 'full' ? 0 : Math.min(0.3, cover / sh / 2));
      }
    }
    R1.nxSheet = setSheet;
    grab.addEventListener('click', function () { setSheet(sheet === 'peek' ? 'half' : (sheet === 'half' ? 'full' : 'peek')); });
    // arrastre del asa o del título: la hoja sigue al dedo y al soltar se queda en la posición más cercana (o hacia donde se lanzó)
    var dg = null;
    function dStart(e) { if (!NARROW.matches || (e.button && e.pointerType === 'mouse')) return; dg = { y: e.clientY, t: performance.now(), y0: panel.getBoundingClientRect().top, moved: false, id: e.pointerId }; }
    function dMove(e) {
      if (!dg || e.pointerId !== dg.id) return; var dy = e.clientY - dg.y;
      if (!dg.moved && Math.abs(dy) < 6) return;
      if (!dg.moved) { dg.moved = true; panel.classList.add('dragging'); try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } }
      var top0 = root.getBoundingClientRect().top + 44, h = root.clientHeight - 44 - ribbon.offsetHeight, peekY = h - parseFloat(getComputedStyle(document.body).getPropertyValue('--peek'));
      var y = Math.max(0, Math.min(peekY, dg.y0 - top0 + dy)); panel.style.setProperty('--sheet-top', (44 + y) + 'px'); dg.cur = y; dg.peekY = peekY; dg.h = h; dg.v = dy / Math.max(1, performance.now() - dg.t);
    }
    function dEnd() {
      if (!dg) return; var d = dg; dg = null; panel.classList.remove('dragging'); if (!d.moved) return;
      var h = d.h, pts = [['full', 0], ['half', SNAP.half * h], ['peek', d.peekY]];
      var aim = d.cur + (d.v || 0) * 180, best = pts[0];
      pts.forEach(function (p) { if (Math.abs(p[1] - aim) < Math.abs(best[1] - aim)) best = p; });
      setSheet(best[0]);
      var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; grab.addEventListener('click', stop, { capture: true, once: true }); setTimeout(function () { grab.removeEventListener('click', stop, true); }, 60);
    }
    [grab, title].forEach(function (n) { n.addEventListener('pointerdown', dStart); });
    window.addEventListener('pointermove', dMove); window.addEventListener('pointerup', dEnd); window.addEventListener('pointercancel', dEnd);
    title.addEventListener('click', function () { if (NARROW.matches && sheet === 'peek') setSheet('half'); });
    // al tocar el motor la hoja baja; al cambiar de sección o abrir una ficha, sube
    var sd2 = null;
    stage.addEventListener('pointerdown', function (e) { sd2 = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener('pointermove', function (e) { if (sd2 && Math.hypot(e.clientX - sd2.x, e.clientY - sd2.y) > 12) { sd2 = null; if (NARROW.matches && sheet !== 'peek' && stage.getAttribute('data-show') === '3d' && !(side && side.classList.contains('open'))) setSheet('peek'); } });
    stage.addEventListener('pointerup', function () { sd2 = null; });
    var origFicha2 = R1.openFicha;
    R1.openFicha = function () { var r = origFicha2.apply(this, arguments); if (NARROW.matches && sheet === 'peek') setSheet('half'); return r; };
    var origShow2 = R1.showSection;
    R1.showSection = function () { var r = origShow2.apply(this, arguments); if (NARROW.matches && sheet === 'peek') setSheet('half'); return r; };
    if (NARROW.addEventListener) NARROW.addEventListener('change', function () { setSheet(NARROW.matches ? 'half' : sheet); });
    // al elegir un corte, la hoja baja para dejar ver el dibujo entero
    var vt = $('#viewTabs'); if (vt) vt.addEventListener('click', function (e) { if (e.target.closest('button') && NARROW.matches && sheet !== 'peek') setSheet('peek'); });
    // cuando aparece una tarjeta sobre el motor (orden de apriete, quitar una pieza, desarmar, explosión paso a paso) la hoja baja para no taparla
    var CARDS = '.seq-card,.rm-card,.gd-card,.cine';
    function cardShown() { return $$(CARDS, stage).some(function (c) { return !c.hidden && c.offsetParent !== null; }); }
    var cardWas = false;
    if (window.MutationObserver) new MutationObserver(function () {
      if (!NARROW.matches) return;
      var now = cardShown(); if (now && !cardWas && NARROW.matches && sheet !== 'peek') setSheet('peek'); cardWas = now;
    }).observe(stage, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    setSheet('half');

    // pantalla de entrada (index.html): la app ya está; se espera al modelo 3D detallado como mucho 2,5 s
    var I = window.R1_INTRO;
    if (I && I.finish) {
      I.p = Math.max(I.p, 0.9);
      if (R1.modelsReady) I.finish();
      else {
        if (I.msg) I.msg('Armando las piezas 3D…');
        var creep = setInterval(function () { I.p = Math.min(0.97, I.p + 0.01); }, 120);
        var fin = function () { clearInterval(creep); I.finish(); };
        document.addEventListener('r1:models', fin, { once: true });
        setTimeout(fin, 2500);
      }
    }
  }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', function () { setTimeout(init, 0); });
})();
