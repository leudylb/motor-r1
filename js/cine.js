/* «Una explosión, paso a paso» en el mapa 3D: la cámara va pieza por pieza siguiendo el cilindro 1 durante un ciclo
   (admisión → compresión → chispa → combustión → escape) y termina con los cuatro cilindros.
   Reales: 4 tiempos, compresión 13,0:1, bujía NGK LMAR9E-J, dos inyectores por cilindro (catálogo), orden 1-3-2-4 e
   intervalos 270-180-90-180 (manual de servicio y fichas Yamaha). ILUSTRATIVO: el momento exacto de la chispa (avance de
   encendido no publicado), las cotas de apertura de las válvulas y los encuadres de cámara.
   El dial muestra el tiempo del cilindro 1 (cuartos de 180°, real) y la alzada de válvulas ILUSTRATIVA de R1.K.lift. */
(function () {
  'use strict';
  var R1 = window.R1;
  var STEPS = [
    { t: 'El aire entra', ids: ['f11-30', 'f11-06', 'f11-15'], dir: [0.55, 0.75, 0.45], a: 330, b: 380, flow: 'aire',
      d: 'Todo empieza arriba: el aire atraviesa el filtro de la caja del filtro y baja por las trompetas de admisión hacia los cilindros.' },
    { t: 'La gasolina', ids: ['f12-19', 'f11-28'], dir: [0.6, 0.6, 0.55], a: 380, b: 430, flow: 'aire',
      d: 'Cada cilindro tiene dos inyectores: uno en el cuerpo de aceleración y otro en la caja del filtro (catálogo). Pulverizan la gasolina en el aire que entra.' },
    { t: 'Admisión', ids: ['f04-01', 'f03-10', 'f05-01'], dir: [-0.85, 0.35, 0.5], a: 360, b: 540, k: 2.6, cyl: 1,
      d: 'En el cilindro 1 el árbol de levas abre las válvulas de admisión y el pistón baja: la mezcla de aire y gasolina entra como en una jeringa.' },
    { t: 'Compresión', ids: ['f03-10', 'f04-01', 'f04-02'], dir: [-0.85, 0.35, 0.5], a: 540, b: 712, k: 2.6, cyl: 1,
      d: 'Las válvulas se cierran y el pistón sube apretando la mezcla hasta 1/13 de su volumen (compresión 13,0:1, manual del propietario). Apretada, arde con más fuerza.' },
    { t: 'La chispa', ids: ['f01-19'], dir: [-0.75, 0.55, 0.45], a: 712, b: 724, k: 3, cyl: 1,
      d: 'Con el pistón cerca de arriba, la bujía (NGK LMAR9E-J) hace saltar una chispa. El instante exacto (avance de encendido) lo decide la centralita y no está publicado.' },
    { t: 'Combustión', ids: ['f03-10', 'f03-02', 'f03-01'], dir: [-0.9, 0.3, 0.45], a: 4, b: 180, k: 2.2, cyl: 1, fx: true,
      d: 'La mezcla arde, los gases se expanden y empujan el pistón hacia abajo. La biela pasa ese empujón al cigüeñal, que gira: es el único tiempo de los cuatro que da fuerza.' },
    { t: 'Escape', ids: ['f04-02', 'f15-01'], dir: [-0.4, 0.25, 1], a: 180, b: 360, fx: true, flow: 'aire',
      d: 'Se abren las válvulas de escape y el pistón sube empujando los gases quemados por el colector hacia el silenciador. Después, vuelta a empezar.' },
    { t: 'Y los otros tres', ids: [], a: 0, b: 720, fx: true, play: true,
      d: 'Mientras tanto, los otros tres cilindros hacen lo mismo, desfasados. Explotan en el orden 1-3-2-4, con intervalos de 270°, 180°, 90° y 180° de cigüeñal: es el sonido irregular del crossplane.' }
  ];

  function init() {
    if (!R1.map3d || !R1.map3d.frame) return;
    var host = R1.$('#map3d'), lg = R1.$('#mapLegend');
    var btn = R1.h('button', { class: 'chip cine-chip', type: 'button', 'aria-pressed': 'false' }, '▶ Una explosión, paso a paso');
    lg.insertBefore(btn, lg.firstChild);
    var panel = R1.h('div', { class: 'cine', role: 'dialog', 'aria-label': 'Una explosión, paso a paso' });
    panel.hidden = true;
    panel.innerHTML = '<div class="cine-top"><span class="cine-n" data-n></span><button class="cine-x" type="button" aria-label="Cerrar la explicación">✕</button></div>' +
      '<div class="cine-vis"><svg class="cine-dial" viewBox="-60 -60 120 120" aria-hidden="true" data-dial></svg>' +
      '<div class="cine-side"><h2 data-t></h2><div class="cine-valves" aria-hidden="true"><span>Admisión <i data-vi></i></span><span>Escape <i data-ve></i></span></div></div></div>' +
      '<p data-d></p><div class="cine-dots" data-dots></div>' +
      '<div class="bar"><button class="btn sm" type="button" data-p>◀</button><button class="btn sm primary" type="button" data-nx>Siguiente ▶</button><button class="btn sm" type="button" data-auto aria-pressed="false">Reproducir solo</button></div>';
    host.appendChild(panel);
    var dots = panel.querySelector('[data-dots]');
    // dial: una vuelta del dial = un ciclo completo (720° de cigüeñal); cada cuarto es un tiempo. Colores de los cortes 2D.
    var K = R1.K, dial = panel.querySelector('[data-dial]'), vi = panel.querySelector('[data-vi]'), ve = panel.querySelector('[data-ve]');
    (function () {
      var ns = 'http://www.w3.org/2000/svg', h = '';
      function pt(a, r) { var t = (a / 720) * Math.PI * 2 - Math.PI / 2; return (r * Math.cos(t)).toFixed(2) + ' ' + (r * Math.sin(t)).toFixed(2); }
      K.STAGES.forEach(function (st, k) {
        var a0 = k * 180 + 3, a1 = k * 180 + 177;
        h += '<path class="cd-arc" data-k="' + k + '" d="M ' + pt(a0, 50) + ' A 50 50 0 0 1 ' + pt(a1, 50) + '" style="stroke:var(' + st.c + ')"/>';
      });
      h += '<circle r="38" class="cd-in"/><text class="cd-lbl" y="4" text-anchor="middle" data-lbl></text><text class="cd-deg" y="17" text-anchor="middle" data-deg></text>' +
        '<line class="cd-needle" x1="0" y1="0" x2="0" y2="-56" data-nd/><circle r="4" class="cd-hub"/>';
      dial.innerHTML = h;
    })();
    var ndl = dial.querySelector('[data-nd]'), lbl = dial.querySelector('[data-lbl]'), deg = dial.querySelector('[data-deg]'), lastK = -1;
    function dialSync(phi) {
      if (panel.hidden) return;
      var loc = K.local(phi, 1), k = K.stage(loc);
      ndl.setAttribute('transform', 'rotate(' + (loc / 2).toFixed(1) + ')');
      if (k !== lastK) { lastK = k; lbl.textContent = K.STAGES[k].k; R1.$$('.cd-arc', dial).forEach(function (a) { a.classList.toggle('on', +a.getAttribute('data-k') === k); }); }
      deg.textContent = Math.round(loc) + '°';
      vi.style.width = Math.round(K.lift(loc, 'in') * 100) + '%'; ve.style.width = Math.round(K.lift(loc, 'ex') * 100) + '%';
    }
    R1.clock.on(dialSync);
    STEPS.forEach(function (s, i) { var d = R1.h('button', { type: 'button', 'aria-label': 'Paso ' + (i + 1) + ': ' + s.t }); d.addEventListener('click', function () { go(i); }); dots.appendChild(d); });
    var i = 0, anim = 0, auto = false, autoT = 0, wasFx = false;

    function runPhi(a, b, ms, loop) {
      cancelAnimationFrame(anim);
      R1.setPlaying(false);
      if (R1.reduceMotion) { R1.clock.set(b % 720); return; }
      R1.clock.set(a % 720);
      var t0 = performance.now(), last = a;
      (function st(t) {
        var k = Math.min(1, (t - t0) / ms), e = loop ? k : 0.5 - 0.5 * Math.cos(Math.PI * k), v = a + (b - a) * e;
        R1.clock.set(R1.clock.phi + (v - last)); last = v;
        if (k < 1) anim = requestAnimationFrame(st);
        else if (loop) { t0 = t; last = a; anim = requestAnimationFrame(st); }
      })(t0);
    }
    function go(n) {
      i = Math.max(0, Math.min(STEPS.length - 1, n)); var s = STEPS[i];
      panel.querySelector('[data-n]').textContent = 'Paso ' + (i + 1) + ' de ' + STEPS.length + ' · cilindro 1';
      panel.querySelector('[data-t]').textContent = s.t; panel.querySelector('[data-d]').textContent = s.d;
      panel.querySelector('[data-p]').disabled = i === 0;
      panel.querySelector('[data-nx]').textContent = i === STEPS.length - 1 ? 'Terminar' : 'Siguiente ▶';
      R1.$$('button', dots).forEach(function (d, k) { d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      R1.map3d.flowsOff(); if (s.flow) R1.map3d.setFlow(s.flow, true);
      R1.map3d.effects(!!s.fx);
      if (s.ids.length) R1.map3d.frame(s.ids, s.dir, s.k, s.cyl);
      else { R1.map3d.clear(); R1.map3d.view([520, 330, 620], [0, 60, 0]); }
      if (s.play) runPhi(s.a, s.b, 8000, true); else runPhi(s.a, s.b, 4200 + (s.b - s.a) * 6);
      if (s.ids[0] && !window.matchMedia('(max-width:920px)').matches) R1.openFicha(s.ids[0]);
      clearTimeout(autoT); if (auto && i < STEPS.length - 1) autoT = setTimeout(function () { go(i + 1); }, 9000);
    }
    function open() {
      R1.showSection('mapa'); if (R1.map3d.closeGuide) R1.map3d.closeGuide(); if (R1.map3d.closeRemove) R1.map3d.closeRemove();
      wasFx = R1.map3d.effects(false); R1.map3d.effects(wasFx);
      panel.hidden = false; btn.setAttribute('aria-pressed', 'true'); placeView(); go(0); lastK = -1; dialSync(R1.clock.phi);
      panel.querySelector('[data-nx]').focus({ preventScroll: true });
    }
    function close() {
      cancelAnimationFrame(anim); clearTimeout(autoT); auto = false; setAuto();
      panel.hidden = true; btn.setAttribute('aria-pressed', 'false'); R1.map3d.offset(0, 0);
      R1.map3d.clear(); R1.map3d.flowsOff(); R1.map3d.effects(wasFx); if (!R1.reduceMotion) R1.setPlaying(true);
      btn.focus({ preventScroll: true });
    }
    // el panel tapa la parte de abajo (teléfono) o la izquierda (pantalla ancha): se corre la imagen para que la pieza quede a la vista
    function placeView() { requestAnimationFrame(function () { if (panel.hidden) return; var w = host.clientWidth, h = host.clientHeight, ph = panel.offsetHeight + 16, pw = panel.offsetWidth + 16; if (w < 600) R1.map3d.offset(0, Math.min(0.32, ph / h / 2)); else R1.map3d.offset(Math.min(0.2, pw / w / 2), 0.04); }); }
    if (window.ResizeObserver) new ResizeObserver(placeView).observe(host);
    function setAuto() { var b = panel.querySelector('[data-auto]'); b.setAttribute('aria-pressed', auto ? 'true' : 'false'); b.textContent = auto ? 'Pausar' : 'Reproducir solo'; }
    btn.addEventListener('click', function () { if (panel.hidden) open(); else close(); });
    panel.querySelector('.cine-x').addEventListener('click', close);
    panel.querySelector('[data-p]').addEventListener('click', function () { go(i - 1); });
    panel.querySelector('[data-nx]').addEventListener('click', function () { if (i === STEPS.length - 1) close(); else go(i + 1); });
    panel.querySelector('[data-auto]').addEventListener('click', function () { auto = !auto; setAuto(); if (auto) go(i === STEPS.length - 1 ? 0 : i); else clearTimeout(autoT); });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'ArrowRight' && !/INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); e.stopPropagation(); if (i < STEPS.length - 1) go(i + 1); }
      else if (e.key === 'ArrowLeft' && !/INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); e.stopPropagation(); go(i - 1); }
    });
    R1.cine = { open: open, close: close, go: go, steps: STEPS };
  }
  if (R1.map3d) init(); else window.addEventListener('load', init);
})();
