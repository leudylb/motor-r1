/* Núcleo compartido: utilidades SVG, cinemática, reloj del cigüeñal y acceso a datos.
   Script clásico (sin módulos) para que funcione abriendo index.html con doble clic. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var R1 = window.R1 = window.R1 || {};

  // ---------- utilidades
  R1.$ = function (s, r) { return (r || document).querySelector(s); };
  R1.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  R1.el = function (tag, at, parent) {
    var e = document.createElementNS(NS, tag);
    if (at) for (var k in at) e.setAttribute(k, at[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  R1.h = function (tag, at, html) {
    var e = document.createElement(tag);
    if (at) for (var k in at) { if (k === 'class') e.className = at[k]; else e.setAttribute(k, at[k]); }
    if (html != null) e.innerHTML = html;
    return e;
  };
  R1.G = function (p, part, cls) { var a = { class: (part ? 'part ' : '') + (cls || '') }; if (part) a['data-part'] = part; return R1.el('g', a, p); };
  R1.rc = function (p, x, y, w, h, cls, rx) { return R1.el('rect', { x: x, y: y, width: w, height: h, class: cls || '', rx: rx || 0 }, p); };
  R1.ci = function (p, x, y, r, cls) { return R1.el('circle', { cx: x, cy: y, r: r, class: cls || '' }, p); };
  R1.fmt = function (n, d) { return Number(n).toFixed(d == null ? 1 : d).replace('.', ','); };
  R1.fmtInt = function (n) { return Math.round(n).toLocaleString('es'); };
  R1.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  R1.rad = function (d) { return d * Math.PI / 180; };
  R1.deg = function (r) { return r * 180 / Math.PI; };
  R1.wrap = function (a, m) { m = m || 720; return ((a % m) + m) % m; };
  R1.reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- datos
  var byId = {};
  (window.R1_PARTS || []).forEach(function (p) { byId[p.id] = p; });
  var srcById = {};
  (window.R1_SOURCES || []).forEach(function (s) { srcById[s.id] = s; });
  R1.part = function (id) { return byId[id]; };
  R1.source = function (id) { return srcById[id]; };
  R1.partName = function (id) { var p = byId[id]; return p ? p.nombre : id; };

  // ---------- cinemática (datos con fuente: calibre y carrera del manual; biela ilustrativa)
  var K = R1.K = {
    BORE: 79.0,            // mm — manual del propietario 2015/2018/2019, pág. 9-1
    STROKE: 50.9,          // mm — ídem
    R: 25.45,              // mm — calculado: carrera / 2
    L: 89,                 // mm — ILUSTRATIVO: Yamaha no publica el largo de la biela
    // Ángulo del ciclo (0-720°) en que cada cilindro empieza su combustión.
    // Intervalos 270-180-90-180 (fichas Yamaha 2015-2018); orden 1-3-2-4 (manual de servicio 2015, págs. 3-7 y 3-8: secuencia de PMS de compresión).
    FIRE: { 1: 0, 3: 270, 2: 450, 4: 540 },
    FIRE_FLAT: { 1: 0, 2: 180, 4: 360, 3: 540 }, // cigüeñal plano: solo para comparar (ilustrativo)
    ORDER: [1, 3, 2, 4],
    REDLINE: 14000,        // rpm — zona roja, manual del propietario
    IDLE: [1200, 1400]     // rpm — manual del propietario
  };
  // distancia del pistón desde el PMS (punto muerto superior), en mm
  K.pistonDrop = function (thetaDeg) {
    var t = R1.rad(thetaDeg), R = K.R, L = K.L, s = R * Math.sin(t);
    return R * (1 - Math.cos(t)) + L - Math.sqrt(L * L - s * s);
  };
  // ángulo local del ciclo para el cilindro c (0 = inicio de la combustión)
  K.local = function (phi, c, flat) { return R1.wrap(phi - (flat ? K.FIRE_FLAT : K.FIRE)[c]); };
  K.STAGES = [
    { k: 'Combustión', c: '--c-power', t: 'La chispa enciende la mezcla y los gases calientes empujan el pistón hacia abajo. Es el único tiempo que produce fuerza.' },
    { k: 'Escape', c: '--c-exh', t: 'Se abren las válvulas de escape y el pistón sube empujando los gases quemados hacia el tubo de escape.' },
    { k: 'Admisión', c: '--c-intake', t: 'Se abren las válvulas de admisión y el pistón baja aspirando aire con gasolina, como una jeringa.' },
    { k: 'Compresión', c: '--c-comp', t: 'Las válvulas se cierran y el pistón sube apretando la mezcla hasta 1/13 de su volumen (compresión 13,0:1 según el manual).' }
  ];
  K.stage = function (local) { return Math.floor(R1.wrap(local) / 180); };
  // alzada de válvula ILUSTRATIVA (los tiempos reales de apertura no están publicados para 2015-2019)
  K.VALVE = { ex: { mid: 270, half: 125 }, in: { mid: 450, half: 125 } };
  K.lift = function (local, which) {
    var v = K.VALVE[which], d = R1.wrap(local - v.mid + 360) - 360;
    return Math.abs(d) < v.half ? 0.5 + 0.5 * Math.cos(Math.PI * d / v.half) : 0;
  };
  K.gasColor = function (a) {
    var GK = [[0, [255, 140, 30, .95]], [60, [255, 120, 30, .8]], [180, [232, 95, 45, .5]], [215, [145, 150, 160, .55]], [350, [145, 150, 160, .3]], [375, [95, 160, 235, .4]], [540, [95, 160, 235, .55]], [720, [125, 105, 235, .85]]];
    a = R1.wrap(a);
    for (var i = 1; i < GK.length; i++) if (a <= GK[i][0]) {
      var A = GK[i - 1], B = GK[i], t = (a - A[0]) / (B[0] - A[0]), c = [];
      for (var j = 0; j < 4; j++) c.push(A[1][j] + (B[1][j] - A[1][j]) * t);
      return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + c[3].toFixed(2) + ')';
    }
    return 'rgba(125,105,235,.85)';
  };

  // ---------- reloj único del cigüeñal (compartido por el 3D y los cortes 2D)
  var C = R1.clock = { phi: 0, total: 0, playing: !R1.reduceMotion, speed: 0.5, subs: [], last: 0 };
  C.set = function (a) { var n = R1.wrap(a), d = R1.wrap(n - C.phi + 360, 720) - 360; C.total += d; C.phi = n; C.emit(); };
  C.emit = function () { for (var i = 0; i < C.subs.length; i++) C.subs[i](C.phi); };
  C.on = function (fn) { C.subs.push(fn); return function () { C.subs = C.subs.filter(function (f) { return f !== fn; }); }; };
  // 1× = un ciclo completo (720°) cada 4 s: cámara muy lenta para poder seguir las piezas
  function frame(t) {
    var dt = C.last ? Math.min(0.1, (t - C.last) / 1000) : 0;
    C.last = t;
    if (C.playing && !document.hidden) { var d = dt * 180 * C.speed; C.total += d; C.phi = R1.wrap(C.phi + d); C.emit(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* Estado de la transmisión (fase 3): marcha, embrague y régimen, compartido por cortes, 3D y acelerador.
   Relaciones: manuales del propietario 2015/2017/2018/2019 (pág. 9-1/9-2). Dientes: catálogo fig. 20. */
(function () {
  'use strict';
  var R1 = window.R1;
  var T = R1.trans = {
    gear: 1,             // 0 = punto muerto
    clutch: 0,           // 0 = suelto (transmite) · 1 = maneta apretada (no transmite)
    rpm: 6000,           // régimen elegido en el acelerador
    PRIMARY: 67 / 41,    // 1,634
    SECONDARY: 41 / 16,  // 2,563
    TEETH: { 1: [15, 39], 2: [17, 37], 3: [19, 35], 4: [19, 30], 5: [21, 29], 6: [24, 30] }, // [piñón, conducido]
    // Circunferencia de la rueda trasera: CALCULADO con el neumático 190/55ZR17 de la R1 (manual 2018, pág. 9-2);
    // el de la R1S no está confirmado. Diámetro = 17 × 25,4 + 2 × 190 × 0,55 = 640,8 mm.
    WHEEL_C: Math.PI * (17 * 25.4 + 2 * 190 * 0.55) / 1000,
    subs: []
  };
  T.ratio = function (g) { var t = T.TEETH[g]; return t ? t[1] / t[0] : 0; };
  T.on = function (fn) { T.subs.push(fn); return function () { T.subs = T.subs.filter(function (f) { return f !== fn; }); }; };
  T.set = function (k, v) { T[k] = v; T.subs.forEach(function (f) { f(T); }); };
  // velocidades (rpm) de cada eje para un régimen dado
  T.speeds = function (rpm) {
    rpm = rpm == null ? T.rpm : rpm;
    var basket = rpm / T.PRIMARY, engaged = T.gear > 0 && T.clutch < 0.5;
    var main = T.clutch < 0.5 ? basket : 0;
    var out = engaged ? main / T.ratio(T.gear) : 0;
    var wheel = out / T.SECONDARY;
    return { engine: rpm, basket: basket, main: main, out: out, wheel: wheel, kmh: wheel * T.WHEEL_C * 60 / 1000 };
  };
})();

/* Rueda del ratón en los lienzos 3D: la página baja con normalidad; para acercar hace falta Ctrl + rueda
   o haber hecho clic en el 3D (se mantiene hasta que el puntero sale). El pellizco táctil funciona siempre. */
(function () {
  'use strict';
  var R1 = window.R1;
  R1.wheelGuard = function (controls, el, host) {
    var engaged = false, tip = null, tt = 0;
    function say() {
      if (!tip) { tip = R1.h('div', { class: 'wheel-tip', role: 'status' }, 'Para acercar: Ctrl + rueda, o haz clic en el 3D primero'); host.appendChild(tip); }
      tip.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { tip.classList.remove('show'); }, 1600);
    }
    el.addEventListener('wheel', function (e) {
      var ok = engaged || e.ctrlKey || e.metaKey;
      controls.enableZoom = ok;
      if (ok) e.preventDefault(); else say();
    }, { capture: true, passive: false });
    el.addEventListener('pointerdown', function () { engaged = true; controls.enableZoom = true; });
    host.addEventListener('pointerleave', function () { engaged = false; });
    host.addEventListener('keydown', function () { controls.enableZoom = true; });
  };
})();
