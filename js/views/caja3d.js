/* Corte 3D 16: la caja de cambios en acción. Usa el estado compartido de la transmisión (R1.trans: marcha, embrague, rpm).
   Reales: dientes de cada par (catálogo fig. 20), relaciones 1.ª-6.ª, primaria 67/41 y secundaria 41/16 (manuales),
   caja de 6 velocidades de engrane constante (manual de servicio 2015, pág. 2-6), secuencia del pedal 1-N-2-3-4-5-6.
   ILUSTRATIVO (no publicado): disposición de los engranajes a lo largo de los ejes, qué par mueve cada horquilla, ángulos del
   tambor, tamaños. La disposición se simplifica a propósito: cada horquilla mueve un collarín de garras entre dos marchas. */
(function () {
  'use strict';
  var R1 = window.R1, T = R1.trans;
  var ORDER = [1, 0, 2, 3, 4, 5, 6];                 // secuencia del pedal
  var GX = { 1: -125, 2: -75, 3: -25, 4: 25, 5: 75, 6: 125 }; // posición de cada par (ilustrativa)
  var SL = [[1, 2, -100], [3, 4, 0], [5, 6, 100]];   // collarín: marcha hacia la izquierda, hacia la derecha, x
  var PID = { 1: ['f20-01', 'f20-31'], 2: ['f20-11', 'f20-20'], 3: ['f20-08', 'f20-28'], 4: ['f20-08', 'f20-25'], 5: ['f20-05', 'f20-29'], 6: ['f20-10', 'f20-23'] };
  var FORK = ['f21-03', 'f21-04', 'f21-05'];
  var MY = 46, DY = -46, C = 92, DRY = -125;          // ejes principal y secundario, distancia entre ejes, tambor

  function mount(host, api) {
    var THREE = window.THREE, A = api.state;
    host.innerHTML =
      '<div class="dz-bar">' +
        '<span class="ctl">Marcha:</span><span class="chips" role="radiogroup" aria-label="Marcha">' + ['N', 1, 2, 3, 4, 5, 6].map(function (g, i) { return '<button class="chip" type="button" role="radio" data-g="' + (i ? g : 0) + '">' + g + '</button>'; }).join('') + '</span>' +
        '<button class="btn sm" type="button" data-p="-1">▼ Bajar</button><button class="btn sm" type="button" data-p="1">▲ Subir</button>' +
        '<button class="btn sm" type="button" data-cl aria-pressed="false">Apretar el embrague</button>' +
        '<label class="ctl">Motor <input type="range" min="1200" max="14000" step="100" data-rpm aria-label="Régimen del motor"><output data-rpmo></output></label>' +
        '<button class="btn sm primary" type="button" data-slow aria-pressed="false">▶ Cámara lenta: de 2.ª a 3.ª</button>' +
      '</div>' +
      '<div class="dz-stage" tabindex="0" aria-label="Caja de cambios en 3D. Arrastra para girar, Ctrl + rueda o pellizco para acercar."><div class="dz-lbls"></div></div>' +
      '<div class="dz-step" aria-live="polite"><b data-st></b><p data-sd></p></div>' +
      '<div class="bar slow-bar" hidden><span class="small" data-sn></span><button class="btn sm" type="button" data-sp>◀ Anterior</button><button class="btn sm primary" type="button" data-sx>Siguiente ▶</button><button class="btn sm" type="button" data-sq>Salir de la cámara lenta</button></div>';
    var stage = host.querySelector('.dz-stage'), lblBox = host.querySelector('.dz-lbls');
    if (!THREE) { stage.innerHTML = '<p class="small" style="padding:12px">No se pudo cargar three.js.</p>'; return; }
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0); }
    catch (e) { stage.innerHTML = '<p class="small" style="padding:12px">Este navegador no permite gráficos 3D (WebGL). El corte 2D de la caja funciona igual.</p>'; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    stage.insertBefore(renderer.domElement, lblBox);
    var scene = new THREE.Scene(), pmrem = null;
    if (THREE.RoomEnvironment) { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; }
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4450, 0.55));
    var dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(200, 400, 300); scene.add(dl);
    var camera = new THREE.PerspectiveCamera(34, 1.6, 5, 4000); camera.position.set(300, 190, 560);
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, -30, 0); controls.enableDamping = !R1.reduceMotion; controls.dampingFactor = 0.12; controls.minDistance = 160; controls.maxDistance = 1200; controls.enablePan = false;
    if (controls.listenToKeyEvents) controls.listenToKeyEvents(stage);
    if (R1.wheelGuard) R1.wheelGuard(controls, renderer.domElement, stage);
    controls.update();

    var disposables = [], pickables = [];
    function std(c, m, r) { var mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), metalness: m, roughness: r }); disposables.push(mt); return mt; }
    function geo(g) { disposables.push(g); return g; }
    function mesh(parent, g, mt, part, role) { var m = new THREE.Mesh(g, mt.clone()); disposables.push(m.material); m.userData.part = part; m.userData.role = role || ''; m.userData.base = m.material.color.clone(); parent.add(m); pickables.push(m); return m; }
    // engranaje a lo largo de X con su número real de dientes (radio primitivo r)
    function gearGeo(teeth, r, w, bore) {
      var sh = new THREE.Shape(), n = teeth * 2, h = Math.min(2.6, r * 0.11);
      for (var i = 0; i <= n; i++) { var a = i / n * Math.PI * 2, rr = i % 2 ? r - h : r + h * 0.7; if (i) sh.lineTo(rr * Math.cos(a), rr * Math.sin(a)); else sh.moveTo(rr * Math.cos(a), rr * Math.sin(a)); }
      var hp = new THREE.Path(); hp.absarc(0, 0, bore, 0, Math.PI * 2, true); sh.holes.push(hp);
      var g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 1, curveSegments: 4 });
      g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return geo(g);
    }
    function cylX(r, len, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 32); g.rotateZ(Math.PI / 2); return geo(g); }
    var M = { steel: std(0xa9b0b8, 0.95, 0.3), gear: std(0xc4c9cf, 0.95, 0.28), dark: std(0x5b6067, 0.9, 0.4), drum: std(0x8f969e, 0.9, 0.35), fork: std(0x6e747c, 0.9, 0.4), alu: std(0xb4b9bf, 0.85, 0.45) };

    // ejes, embrague (entrada) y piñón de salida
    var mainG = new THREE.Group(); mainG.position.y = MY; scene.add(mainG);
    var driveG = new THREE.Group(); driveG.position.y = DY; scene.add(driveG);
    mesh(mainG, cylX(8, 330), M.steel, 'f20-01', 'in');
    mesh(driveG, cylX(9, 360), M.steel, 'f20-16', 'out');
    var basket = mesh(mainG, cylX(52, 30, 48), M.alu, 'f19-01', 'in'); basket.position.x = 200;
    var spr = mesh(driveG, gearGeo(16, 16, 10, 9), M.dark, 'f20-34', 'out'); spr.position.x = -195;
    // pares: piñón fijo al eje principal y engranaje loco en el secundario (gira libre hasta que el collarín lo une al eje)
    var pairs = {};
    [1, 2, 3, 4, 5, 6].forEach(function (g) {
      var t = T.TEETH[g], m = 2 * C / (t[0] + t[1]), rp = t[0] * m / 2, rw = t[1] * m / 2;   // módulo por par para que todos engranen a la misma distancia (ilustrativo)
      var p = mesh(mainG, gearGeo(t[0], rp, 12, 8.2), M.gear, PID[g][0], 'g' + g); p.position.x = GX[g];
      var wg = new THREE.Group(); wg.position.x = GX[g]; driveG.add(wg);
      var w = mesh(wg, gearGeo(t[1], rw, 12, 9.2), M.gear, PID[g][1], 'g' + g);
      var side = SL.filter(function (s) { return s[0] === g || s[1] === g; })[0], dir = side[0] === g ? 1 : -1;
      for (var k = 0; k < 6; k++) {                                     // ventanas de enganche en la cara del engranaje (donde entran las garras)
        var a = k * Math.PI / 3, win = mesh(wg, geo(new THREE.BoxGeometry(3, 5, 5)), M.dark, PID[g][1], 'g' + g);
        win.position.set(dir * 6.4, 15 * Math.cos(a), 15 * Math.sin(a));
      }
      pairs[g] = { p: p, wg: wg, w: w, t: t, ang: 0 };
    });
    // collarines de garras (deslizan sobre el eje secundario estriado) y horquillas
    var sliders = SL.map(function (s, i) {
      var g = new THREE.Group(); g.position.x = s[2]; driveG.add(g);
      mesh(g, cylX(19, 10, 40), M.steel, FORK[i], 's' + i);
      mesh(g, cylX(21, 3, 40), M.dark, FORK[i], 's' + i);
      for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3 + 0.2; [-1, 1].forEach(function (d) { var dg = mesh(g, geo(new THREE.BoxGeometry(4, 4.4, 4.4)), M.steel, FORK[i], 's' + i); dg.position.set(d * 7, 15 * Math.cos(a), 15 * Math.sin(a)); }); }
      return { g: g, x: s[2], off: 0, target: 0, left: s[0], right: s[1] };
    });
    // tambor con 3 ranuras, barra guía y horquillas
    var drumG = new THREE.Group(); drumG.position.y = DRY; scene.add(drumG);
    mesh(drumG, cylX(24, 260, 48), M.drum, 'f21-01');
    var star = mesh(drumG, gearGeo(6, 26, 8, 4), M.dark, 'f21-01'); star.position.x = 140;
    var bar = mesh(scene, cylX(5, 280), M.steel, 'f21-06'); bar.position.set(0, (DY + DRY) / 2 - 8, -34);
    var forks = SL.map(function (s, i) {
      var g = new THREE.Group(); g.position.x = s[2]; scene.add(g);
      var boss = mesh(g, cylX(9, 14), M.fork, FORK[i]); boss.position.set(0, (DY + DRY) / 2 - 8, -34);
      var arm = mesh(g, geo(new THREE.BoxGeometry(5, 64, 6)), M.fork, FORK[i]); arm.position.set(0, DY - 26, -26); arm.rotation.x = 0.25;
      var claw = mesh(g, geo(new THREE.TorusGeometry(22, 2.2, 8, 24, Math.PI)), M.fork, FORK[i]); claw.rotation.y = Math.PI / 2; claw.rotation.x = Math.PI; claw.position.set(0, DY, 0);
      var pin = mesh(g, cylX(4, 8), M.fork, FORK[i]); pin.rotation.z = 0; pin.position.set(0, DRY + 22, -6);
      return g;
    });
    // ranuras del tambor (anillos que se tuercen al girar: ILUSTRATIVO)
    var grooves = SL.map(function (s) { var r = mesh(drumG, geo(new THREE.TorusGeometry(24.4, 1.6, 6, 48)), M.dark, 'f21-01'); r.rotation.y = Math.PI / 2; r.position.x = s[2]; return r; });

    // etiquetas
    var PARTS = [['f19-01', 'Embrague (entrada)', basket, 0, 54, 0], ['f20-01', 'Eje principal', mainG, -165, 10, 0], ['f20-16', 'Eje secundario', driveG, 170, -12, 0],
      ['f20-34', 'Piñón de salida (16)', spr, 0, -20, 0], ['f21-01', 'Tambor del cambio', drumG, -110, -26, 0], ['f21-04', 'Horquilla y collarín', forks[1], 0, DY - 50, -30], ['f21-06', 'Barra guía', bar, 120, 0, 0]];
    var lbls = PARTS.map(function (p, i) {
      var b = R1.h('button', { type: 'button', class: 'dz-lbl', 'data-part': p[0], 'aria-label': p[1] + ' (abrir ficha)' }, '<b>' + (i + 1) + '</b><span>' + R1.esc(p[1]) + '</span>');
      lblBox.appendChild(b); return { el: b, id: p[0], a: p };
    });
    api.legend = PARTS.map(function (p, i) { return { num: i + 1, name: p[1], id: p[0] }; });

    // ---------- interfaz y estado
    var ui = { st: host.querySelector('[data-st]'), sd: host.querySelector('[data-sd]'), rpm: host.querySelector('[data-rpm]'), rpmo: host.querySelector('[data-rpmo]'), cl: host.querySelector('[data-cl]') };
    var drumAng = 0, need = true;
    // ---------- cámara lenta de un cambio de 2.ª a 3.ª (secuencia ILUSTRATIVA, relaciones reales)
    var slow = -1, ovr = {}, rpm2 = 0;
    var SLOW = [
      { t: 'Vas en 2.ª', f: PID[2], d: 'El collarín de garras de la izquierda está metido en el engranaje de 2.ª: ese par lleva la fuerza (en naranja). Pulsa «Siguiente ▶».',
        go: function () { T.set('clutch', 0); T.set('gear', 2); ovr = {}; } },
      { t: '1 · Aprietas el embrague', f: ['f19-01'], d: 'La maneta separa los discos: la caja deja de recibir fuerza del motor. Así las garras pueden salir sin estar empujadas.',
        go: function () { T.set('gear', 2); T.set('clutch', 1); ovr = {}; } },
      { t: '2 · Levantas el pedal: gira el tambor', f: ['f21-01'], d: 'El pedal mueve el eje del cambio, que gira el tambor un paso. Sus ranuras tienen curvas: al girar, empujan las horquillas a un lado o al otro.',
        go: function () { T.set('gear', 2); T.set('clutch', 1); ovr = { drum: ORDER.indexOf(3) * 50 }; } },
      { t: '3 · Sale el collarín de 2.ª', f: ['f21-03'], d: 'La primera horquilla lleva su collarín al centro: el engranaje de 2.ª vuelve a girar suelto. Por un instante no hay ninguna marcha metida.',
        go: function () { T.set('gear', 2); T.set('clutch', 1); ovr = { drum: ORDER.indexOf(3) * 50, sl: [0, 0, 0] }; } },
      { t: '4 · Entra el collarín en 3.ª', f: ['f21-04'].concat(PID[3]), d: 'La segunda horquilla empuja su collarín hacia el engranaje de 3.ª y las garras entran en sus ventanas: ahora ese engranaje queda unido al eje secundario.',
        go: function () { T.set('gear', 3); T.set('clutch', 1); ovr = {}; } },
      { t: '5 · Sueltas el embrague', f: PID[3], d: '', go: function () { T.set('gear', 3); T.set('clutch', 0); ovr = {}; } }
    ];
    function slowText() {
      var S = SLOW[slow]; ui.st.textContent = S.t;
      if (slow === SLOW.length - 1) {
        var r3 = Math.round(rpm2 * T.ratio(3) / T.ratio(2) / 10) * 10;
        ui.sd.textContent = 'Los discos vuelven a apretarse y la fuerza pasa por el par de 3.ª (' + T.TEETH[3][1] + '/' + T.TEETH[3][0] + '). A la misma velocidad, el motor baja de ' + R1.fmtInt(rpm2) + ' a unas ' + R1.fmtInt(r3) + ' rpm (calculado: ' + R1.fmt(T.ratio(2), 3) + ' → ' + R1.fmt(T.ratio(3), 3) + ').';
      } else ui.sd.textContent = S.d;
      host.querySelector('[data-sn]').textContent = 'Paso ' + (slow + 1) + ' de ' + SLOW.length;
      host.querySelector('[data-sp]').disabled = slow === 0;
      host.querySelector('[data-sx]').textContent = slow === SLOW.length - 1 ? 'Repetir' : 'Siguiente ▶';
    }
    function slowGo(n) { slow = n; SLOW[n].go(); sync(); }
    function slowStart() { rpm2 = T.rpm; host.querySelector('.slow-bar').hidden = false; ui.slow.setAttribute('aria-pressed', 'true'); slowGo(0); host.querySelector('[data-sx]').focus({ preventScroll: true }); }
    function slowStop() { slow = -1; ovr = {}; host.querySelector('.slow-bar').hidden = true; ui.slow.setAttribute('aria-pressed', 'false'); sync(); ui.slow.focus({ preventScroll: true }); }
    function sync() {
      R1.$$('[data-g]', host).forEach(function (b) { b.setAttribute('aria-checked', +b.getAttribute('data-g') === T.gear ? 'true' : 'false'); });
      ui.rpm.value = T.rpm; ui.rpmo.textContent = R1.fmtInt(T.rpm) + ' rpm';
      ui.cl.setAttribute('aria-pressed', T.clutch > 0.5 ? 'true' : 'false'); ui.cl.textContent = T.clutch > 0.5 ? 'Soltar el embrague' : 'Apretar el embrague';
      sliders.forEach(function (s, i) { s.target = ovr.sl ? ovr.sl[i] : T.gear === s.left ? -10 : T.gear === s.right ? 10 : 0; });
      var g = T.gear, sp = T.speeds();
      if (slow >= 0) slowText();
      else if (g === 0) { ui.st.textContent = 'Punto muerto'; ui.sd.textContent = 'Los tres collarines están en el centro: todos los engranajes del eje secundario giran sueltos y el eje no recibe fuerza.'; }
      else {
        ui.st.textContent = 'Marcha ' + g + ': ' + T.TEETH[g][1] + '/' + T.TEETH[g][0] + ' = ' + R1.fmt(T.ratio(g), 3);
        ui.sd.textContent = (T.clutch > 0.5 ? 'Con el embrague apretado no llega fuerza aunque la marcha esté puesta. ' : 'El collarín de garras une el engranaje de ' + g + '.ª al eje secundario: es el único par que transmite (en naranja). ') +
          'Motor ' + R1.fmtInt(sp.engine) + ' → embrague ' + R1.fmtInt(sp.basket) + ' → eje secundario ' + R1.fmtInt(sp.out) + ' rpm → rueda ' + R1.fmtInt(sp.wheel) + ' rpm ≈ ' + R1.fmtInt(sp.kmh) + ' km/h (calculado, neumático 190/55ZR17, sin patinar).';
      }
      need = true;
    }
    function setGear(g) { T.set('gear', g); sync(); }
    R1.$$('[data-g]', host).forEach(function (b) { b.addEventListener('click', function () { setGear(+b.getAttribute('data-g')); }); });
    R1.$$('[data-p]', host).forEach(function (b) { b.addEventListener('click', function () { var i = ORDER.indexOf(T.gear) + (+b.getAttribute('data-p')); if (i >= 0 && i < ORDER.length) setGear(ORDER[i]); }); });
    ui.cl.addEventListener('click', function () { T.set('clutch', T.clutch > 0.5 ? 0 : 1); sync(); });
    ui.rpm.addEventListener('input', function () { T.set('rpm', +ui.rpm.value); sync(); });
    ui.slow = host.querySelector('[data-slow]');
    ui.slow.addEventListener('click', function () { if (slow >= 0) slowStop(); else slowStart(); });
    host.querySelector('[data-sp]').addEventListener('click', function () { if (slow > 0) slowGo(slow - 1); });
    host.querySelector('[data-sx]').addEventListener('click', function () { slowGo(slow === SLOW.length - 1 ? 0 : slow + 1); });
    host.querySelector('[data-sq]').addEventListener('click', slowStop);
    R1.$$('[data-g],[data-p],[data-cl]', host).forEach(function (b) { b.addEventListener('click', function () { if (slow >= 0) slowStop(); }, true); });
    var offT = T.on(function () { sync(); });

    // clic y paso del ratón
    var ray = new THREE.Raycaster(), down = null, hov = null, tip = R1.h('div', { class: 'map-tip', role: 'tooltip' }); tip.hidden = true; stage.appendChild(tip);
    function hit(e) { var r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera); var h = ray.intersectObjects(pickables, false)[0]; return h ? h.object.userData.part : null; }
    renderer.domElement.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', function (e) { if (down && Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) < 6) { var p = hit(e); if (p) R1.openFicha(p); } down = null; });
    renderer.domElement.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons) { tip.hidden = true; return; }
      var p = hit(e); if (p !== hov) { hov = p; need = true; } renderer.domElement.style.cursor = p ? 'pointer' : '';
      if (!p) { tip.hidden = true; return; }
      var pp = R1.part(p), r = renderer.domElement.getBoundingClientRect();
      tip.innerHTML = '<b>' + R1.esc(pp ? pp.nombre : p) + '</b><span>Clic para abrir la ficha</span>';
      tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 200) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; tip.hidden = false;
    });
    renderer.domElement.addEventListener('pointerleave', function () { tip.hidden = true; hov = null; need = true; });
    controls.addEventListener('change', function () { need = true; });

    // ---------- tamaño, color del camino de la fuerza y bucle
    var W = 1, H = 1, v3 = new THREE.Vector3();
    function resize() { W = stage.clientWidth || 1; H = stage.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W < 600 ? 46 : 34; camera.updateProjectionMatrix();
      var narrow = W < 600; if (narrow !== lastNarrow) { lastNarrow = narrow; var t = Math.tan(camera.fov * Math.PI / 360), d = narrow ? Math.max(120 / t, 205 / (t * camera.aspect)) * 1.38 : 663; v3.copy(camera.position).sub(controls.target).setLength(d); camera.position.copy(controls.target).add(v3); controls.update(); }
      need = true; }
    var lastNarrow = null;
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(stage); else window.addEventListener('resize', resize);
    resize();
    var ORANGE = new THREE.Color(0xff8a2a).convertSRGBToLinear();
    function paintFlow() {
      var g = T.gear, on = g > 0 && T.clutch < 0.5, sel = R1.selected;
      pickables.forEach(function (m) {
        var p = m.userData.part, role = m.userData.role, si = SL.map(function (x) { return x[0] === g || x[1] === g; }).indexOf(true);
        var flow = on && (role === 'in' || role === 'out' || role === 'g' + g || role === 's' + si);
        m.material.color.copy(m.userData.base); if (flow) m.material.color.lerp(ORANGE, 0.55);
        var foc = slow >= 0 && SLOW[slow].f.indexOf(p) >= 0;
        var e = p === sel ? 0.3 : p === hov ? 0.22 : foc ? 0.35 + 0.15 * Math.sin(performance.now() / 180) : 0; m.material.emissive.setRGB(0.15 * e, 0.45 * e, 1.0 * e);
      });
      if (slow >= 0) need = true;
    }
    var raf = 0, last = performance.now(), mainAng = 0, lastTot = R1.clock.total || 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      // giro: el eje principal sigue al cigüeñal del reloj compartido (reducción primaria 67/41)
      var tot = R1.clock.total || 0, dPhi = tot - lastTot; lastTot = tot;
      var dMain = T.clutch < 0.5 ? dPhi / T.PRIMARY : 0;
      if (dMain) { mainAng += dMain; need = true; }
      // animación del cambio: collarines y tambor van hacia su posición
      var tgtDrum = ovr.drum != null ? ovr.drum : ORDER.indexOf(T.gear) * 50, rate = slow >= 0 && !R1.reduceMotion ? 1.6 : 10;
      if (Math.abs(drumAng - tgtDrum) > 0.1) { drumAng += (tgtDrum - drumAng) * Math.min(1, dt * rate); need = true; }
      sliders.forEach(function (s) { if (Math.abs(s.off - s.target) > 0.02) { s.off += (s.target - s.off) * Math.min(1, dt * rate); need = true; } });
      if (controls.update()) need = true;
      if (!need || !stage.isConnected) return;
      need = false;
      var rad = Math.PI / 180;
      mainG.rotation.x = mainAng * rad;
      var g = T.gear, engaged = g > 0 && sliders.some(function (s) { return Math.abs(Math.abs(s.off) - 10) < 2; });
      [1, 2, 3, 4, 5, 6].forEach(function (k) { var P = pairs[k]; P.wg.rotation.x = -mainAng * rad * P.t[0] / P.t[1]; });
      driveG.rotation.x = engaged ? -mainAng * rad * T.TEETH[g][0] / T.TEETH[g][1] : driveG.rotation.x;
      // los engranajes locos van dentro de driveG: se compensa su giro para que sigan su propia velocidad
      [1, 2, 3, 4, 5, 6].forEach(function (k) { var P = pairs[k]; P.wg.rotation.x = -mainAng * rad * P.t[0] / P.t[1] - driveG.rotation.x; });
      sliders.forEach(function (s, i) { s.g.position.x = s.x + s.off; forks[i].position.x = s.x + s.off; });
      drumG.rotation.x = drumAng * rad;
      grooves.forEach(function (gr, i) { gr.rotation.z = Math.sin((drumAng + i * 120) * rad) * 0.35; });
      paintFlow();
      renderer.render(scene, camera);
      lbls.forEach(function (o) {
        var a = o.a; v3.set(a[3], a[4], a[5]); a[2].localToWorld(v3); v3.project(camera);
        var vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; o.el.hidden = !vis; if (!vis) return;
        o.el.style.transform = 'translate(' + ((v3.x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * H).toFixed(1) + 'px)';
        o.el.classList.toggle('named', W >= 600); o.el.classList.toggle('on', o.id === R1.selected);
      });
    }
    var selWatch = setInterval(function () { need = true; }, 400);
    sync(); raf = requestAnimationFrame(frame);
    A.c3 = { destroy: function () {
      cancelAnimationFrame(raf); clearInterval(selWatch); offT(); if (ro) ro.disconnect();
      controls.dispose(); disposables.forEach(function (d) { if (d.dispose) d.dispose(); });
      if (scene.environment) scene.environment.dispose(); if (pmrem) pmrem.dispose();
      renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
    } };
  }

  window.R1_VIEWS.caja3d = {
    titulo: '16 · La caja en acción (3D)',
    fase: 3, crank: true,
    aria: 'Caja de cambios en 3D: eje principal y secundario, 6 pares de engranajes, collarines de garras, horquillas, tambor y piñón de salida',
    nota: 'Caja de 6 velocidades de engrane constante (manual de servicio 2015): los 6 pares están siempre engranados. Los piñones van fijos al eje principal y los engranajes del eje secundario giran sueltos; al cambiar, el pedal gira el tambor, sus ranuras mueven una horquilla y esta empuja un collarín de garras que se mete en las ventanas de un engranaje y lo une al eje secundario. Reales: los dientes de cada par, las relaciones y la secuencia del pedal (1-N-2-3-4-5-6). Ilustrativos: la disposición de los engranajes (simplificada para ver el mecanismo: cada horquilla mueve un collarín entre dos marchas), los ángulos del tambor y los tamaños. En la R1 real, algunas marchas se enganchan deslizando los propios engranajes, que llevan las garras.',
    partes: ['f20-01', 'f20-16', 'f20-31', 'f20-11', 'f20-20', 'f20-08', 'f20-28', 'f20-25', 'f20-05', 'f20-29', 'f20-10', 'f20-23', 'f20-34', 'f21-01', 'f21-03', 'f21-04', 'f21-05', 'f21-06', 'f19-01'],
    mount: mount,
    destroy: function (api) { if (api.state.c3) api.state.c3.destroy(); }
  };
})();
