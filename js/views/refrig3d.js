/* Corte 3D 18: la refrigeración en acción. El refrigerante circula y cambia de color con la temperatura; el termostato abre.
   Reales: piezas (catálogo figs. 6 y 7); recorrido bomba → tubería de salida → cilindros y culata → termostato → radiador →
   tubería de entrada de la bomba (manual de servicio 2015, págs. 2-51 a 2-54); termostato abre a 71 °C y del todo a 85 °C,
   tapa del radiador 107,9-137,3 kPa, núcleo 383 × 235,2 × 22 mm, bomba centrífuga con reducción 67/41 × 33/28 = 1,926
   (manual de servicio, pág. 2-3); 2,25 L + 0,25 L (manual del propietario).
   ILUSTRATIVO: posición de las piezas, trazado interno, colores de temperatura, apertura gradual del termostato entre 71 y
   85 °C (lineal), velocidad del líquido y cuándo arrancan los ventiladores (no publicado: aquí se encienden a mano). */
(function () {
  'use strict';
  var R1 = window.R1, T = R1.trans;
  var PX = [-112, -37, 37, 112];
  var PUMP_RED = 1.926;   // 67/41 × 33/28 (manual de servicio)
  var RAD = { w: 383, h: 235.2, d: 22, x: 0, y: 140, z: 250 };   // núcleo del radiador a escala (manual de servicio)

  var STEPS = [
    { t: 'Todo el circuito', d: 'La bomba de agua empuja el refrigerante por el motor; el termostato decide si pasa al radiador. Mueve la temperatura o pulsa «Calentar el motor» para ver cómo se abre. Usa «Siguiente ▶» para recorrerlo tramo a tramo.' },
    { t: '1 · Bomba de agua', d: 'Es centrífuga: un rodete con paletas lanza el líquido hacia fuera. La mueve el motor con una reducción de 67/41 × 33/28 = 1,926 (manual de servicio): gira casi la mitad de rápido que el cigüeñal.' },
    { t: '2 · Cilindros y culata', d: 'El líquido recorre las camisas que rodean los cilindros y sube a la culata, alrededor de las cámaras de combustión, y se lleva el calor.' },
    { t: '3 · Termostato', d: 'Es una válvula que se abre con el calor: empieza a abrir a 71 °C y está abierto del todo a 85 °C (manual de servicio). Con el motor frío, cerrado, el líquido no pasa al radiador y el motor se calienta antes.' },
    { t: '4 · Radiador', d: 'El líquido caliente baja por los tubos finos del radiador; el aire que pasa entre sus aletas lo enfría. El núcleo mide 383 × 235,2 × 22 mm (manual de servicio). La tapa mantiene el circuito a presión y abre entre 107,9 y 137,3 kPa.' },
    { t: '5 · Ventiladores', d: 'Cuando la moto va despacio o parada pasa poco aire: los dos ventiladores lo empujan a través del radiador. La temperatura a la que arrancan no está publicada; aquí se encienden con el botón.' },
    { t: '6 · Depósito de expansión', d: 'El líquido se dilata al calentarse: el sobrante va al depósito y vuelve al enfriarse. Caben 2,25 L en el radiador y los conductos, más 0,25 L en el depósito hasta la marca máxima (manual del propietario).' },
    { t: '7 · Vuelta a la bomba', d: 'Ya frío, el líquido sale por abajo del radiador y vuelve por la manguera a la entrada de la bomba, que lo manda otra vez al motor.' }
  ];

  function mount(host, api) {
    var THREE = window.THREE, A = api.state;
    host.innerHTML =
      '<div class="dz-bar">' +
        '<button class="btn sm" type="button" data-s="-1">◀ Anterior</button><button class="btn sm primary" type="button" data-s="1">Siguiente ▶</button>' +
        '<button class="btn sm" type="button" data-all>Todo el circuito</button><span class="small" data-cnt></span>' +
      '</div>' +
      '<div class="dz-bar">' +
        '<label class="ctl">Refrigerante <input type="range" min="20" max="110" step="1" value="40" data-temp aria-label="Temperatura del refrigerante"><output data-tempo></output></label>' +
        '<button class="btn sm" type="button" data-warm aria-pressed="false">Calentar el motor</button>' +
        '<button class="btn sm" type="button" data-fan aria-pressed="false">Encender ventiladores</button>' +
      '</div>' +
      '<div class="dz-stage" tabindex="0" aria-label="Circuito de refrigeración en 3D. Arrastra para girar, Ctrl + rueda o pellizco para acercar."><div class="dz-lbls"></div></div>' +
      '<p class="small cool-state" data-state aria-live="polite"></p>' +
      '<div class="dz-step" aria-live="polite"><b data-st></b><p data-sd></p></div>';
    var stage = host.querySelector('.dz-stage'), lblBox = host.querySelector('.dz-lbls');
    if (!THREE) { stage.innerHTML = '<p class="small" style="padding:12px">No se pudo cargar three.js.</p>'; return; }
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0); }
    catch (e) { stage.innerHTML = '<p class="small" style="padding:12px">Este navegador no permite gráficos 3D (WebGL). El corte 2D de la refrigeración funciona igual.</p>'; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    stage.insertBefore(renderer.domElement, lblBox);
    var scene = new THREE.Scene(), pmrem = null;
    if (THREE.RoomEnvironment) { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; }
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4450, 0.6));
    var dl = new THREE.DirectionalLight(0xffffff, 1.0); dl.position.set(-300, 500, 400); scene.add(dl);
    var camera = new THREE.PerspectiveCamera(34, 1.6, 5, 5000); camera.position.set(-820, 300, 330);
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 110, 60); controls.enableDamping = !R1.reduceMotion; controls.dampingFactor = 0.12; controls.minDistance = 200; controls.maxDistance = 1700; controls.enablePan = false;
    if (controls.listenToKeyEvents) controls.listenToKeyEvents(stage);
    if (R1.wheelGuard) R1.wheelGuard(controls, renderer.domElement, stage);
    controls.update();

    var disposables = [], pickables = [];
    function std(c, m, r) { var mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), metalness: m, roughness: r }); disposables.push(mt); return mt; }
    function geo(g) { disposables.push(g); return g; }
    function mesh(parent, g, mt, part, steps) {
      var m = new THREE.Mesh(g, mt.clone()); disposables.push(m.material);
      m.userData.part = part; m.userData.steps = steps || []; m.userData.base = m.material.color.clone(); parent.add(m); if (part) pickables.push(m); return m;
    }
    function ghost(g, pos) {
      var mt = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.3, roughness: 0.6, transparent: true, opacity: 0.1, depthWrite: false }); disposables.push(mt);
      var m = new THREE.Mesh(geo(g), mt); m.position.copy(pos); scene.add(m);
      var ed = new THREE.LineSegments(geo(new THREE.EdgesGeometry(g)), new THREE.LineBasicMaterial({ color: 0x8a949e, transparent: true, opacity: 0.35 })); disposables.push(ed.material); ed.position.copy(pos); scene.add(ed);
      return m;
    }
    function cylX(r, len, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 32); g.rotateZ(Math.PI / 2); return geo(g); }
    function cylZ(r, len, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 32); g.rotateX(Math.PI / 2); return geo(g); }
    var M = { alu: std(0xa7adb4, 0.85, 0.42), dark: std(0x50555c, 0.85, 0.45), black: std(0x26282c, 0.2, 0.65), steel: std(0xb3bac2, 0.95, 0.28), plastic: std(0x3a3d42, 0.1, 0.7), tank: std(0xe8eef3, 0.05, 0.3), brass: std(0xb88a3e, 0.8, 0.35) };
    var COLD = new THREE.Color(0x2f86d8).convertSRGBToLinear(), HOT = new THREE.Color(0xe4572e).convertSRGBToLinear();

    // ---------- motor (esquema) con cilindros vistos a través
    ghost(new THREE.BoxGeometry(350, 170, 260), new THREE.Vector3(0, -25, -10));
    ghost(new THREE.BoxGeometry(330, 130, 120), new THREE.Vector3(0, 125, -10));
    ghost(new THREE.BoxGeometry(330, 70, 130), new THREE.Vector3(0, 225, -10));
    PX.forEach(function (x) { var c = mesh(scene, geo(new THREE.CylinderGeometry(31, 31, 120, 32, 1, true)), M.alu, 'f02-01', [2]); c.position.set(x, 125, -10); c.material.side = THREE.DoubleSide; c.material.transparent = true; c.material.opacity = 0.55; });
    var head = mesh(scene, geo(new THREE.BoxGeometry(320, 14, 120)), M.alu, 'f01-01', [2]); head.position.set(0, 198, -10); head.material.transparent = true; head.material.opacity = 0.5;
    // ---------- bomba de agua con rodete
    var pumpG = new THREE.Group(); pumpG.position.set(-150, -50, 70); scene.add(pumpG);
    var pbody = mesh(pumpG, cylX(34, 30, 40), M.alu, 'f06-01', [1]); pbody.material.transparent = true; pbody.material.opacity = 0.4; pbody.material.depthWrite = false;
    var imp = new THREE.Group(); pumpG.add(imp);
    mesh(imp, cylX(5, 70, 16), M.steel, 'f06-02', [1]).position.x = 20;
    for (var v = 0; v < 8; v++) { var bl = mesh(imp, geo(new THREE.BoxGeometry(10, 26, 3)), M.dark, 'f06-02', [1]); bl.position.y = 0; bl.rotation.x = v * Math.PI / 4; bl.geometry.translate(0, 0, 0); bl.position.set(-6, 14 * Math.cos(v * Math.PI / 4), 14 * Math.sin(v * Math.PI / 4)); }
    // ---------- termostato en su caja, sobre la culata
    var thG = new THREE.Group(); thG.position.set(-40, 285, 40); scene.add(thG);
    var thBox = mesh(thG, geo(new THREE.CylinderGeometry(26, 26, 40, 28)), M.alu, 'f07-03', [3]); thBox.material.transparent = true; thBox.material.opacity = 0.35; thBox.material.depthWrite = false;
    var valve = mesh(thG, geo(new THREE.CylinderGeometry(18, 18, 4, 28)), M.brass, 'f07-04', [3]);
    var wax = mesh(thG, geo(new THREE.CylinderGeometry(7, 7, 22, 16)), M.brass, 'f07-04', [3]); wax.position.y = -14;
    // ---------- radiador a escala (núcleo del manual de servicio), tapa, ventiladores y depósito
    var radG = new THREE.Group(); radG.position.set(RAD.x, RAD.y, RAD.z); scene.add(radG);
    var core = mesh(radG, geo(new THREE.BoxGeometry(RAD.w, RAD.h, RAD.d)), M.alu, 'f07-12', [4]); core.material.transparent = true; core.material.opacity = 0.45; core.material.depthWrite = false;
    for (var k = 0; k < 18; k++) { var tb = mesh(radG, geo(new THREE.BoxGeometry(RAD.w - 20, 3, RAD.d + 1)), M.dark, 'f07-12', [4]); tb.position.y = -RAD.h / 2 + 12 + k * (RAD.h - 24) / 17; }
    [-1, 1].forEach(function (s) { var tank = mesh(radG, geo(new THREE.BoxGeometry(18, RAD.h + 10, RAD.d + 8)), M.dark, 'f07-12', [4]); tank.position.x = s * (RAD.w / 2 + 9); });
    var cap = mesh(scene, geo(new THREE.CylinderGeometry(14, 14, 10, 24)), M.steel, 'f07-21', [4]); cap.position.set(RAD.x - RAD.w / 2 - 9, RAD.y + RAD.h / 2 + 12, RAD.z);
    var fans = [[-95, 'f07-13'], [95, 'f07-14']].map(function (f) {
      var g = new THREE.Group(); g.position.set(f[0], RAD.y, RAD.z - 30); scene.add(g);
      mesh(g, geo(new THREE.TorusGeometry(80, 4, 8, 40)), M.plastic, f[1], [5]);
      var rot = new THREE.Group(); g.add(rot);
      mesh(rot, cylZ(16, 20, 20), M.plastic, f[1], [5]);
      for (var b = 0; b < 5; b++) { var bb = mesh(rot, geo(new THREE.BoxGeometry(60, 18, 3)), M.plastic, f[1], [5]); bb.geometry.translate(38, 0, 0); bb.rotation.z = b * Math.PI * 2 / 5; bb.rotation.x = 0.35; }
      return rot;
    });
    var tankG = new THREE.Group(); tankG.position.set(250, 40, 120); scene.add(tankG);
    var tankM = mesh(tankG, geo(new THREE.BoxGeometry(60, 90, 50)), M.tank, 'f07-31', [6]); tankM.material.transparent = true; tankM.material.opacity = 0.55; tankM.material.depthWrite = false;
    var tankLiq = new THREE.Mesh(geo(new THREE.BoxGeometry(56, 50, 46)), new THREE.MeshStandardMaterial({ color: COLD.clone(), transparent: true, opacity: 0.7, roughness: 0.3 })); disposables.push(tankLiq.material); tankLiq.position.y = -18; tankG.add(tankLiq);
    var tcap = mesh(tankG, geo(new THREE.CylinderGeometry(12, 12, 10, 20)), M.plastic, 'f07-33', [6]); tcap.position.set(0, 50, 0);

    // ---------- recorridos (tubos + gotas que cambian de color)
    var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
    var paths = [], dropGeo = geo(new THREE.SphereGeometry(4, 10, 8));
    function route(pts, steps, opt) {
      opt = opt || {};
      var c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), len = c.getLength();
      var tm = new THREE.MeshStandardMaterial({ color: opt.hose ? 0x26282c : COLD.clone(), metalness: 0.1, roughness: opt.hose ? 0.7 : 0.3, transparent: !opt.hose, opacity: opt.hose ? 1 : 0.3, depthWrite: !!opt.hose }); disposables.push(tm);
      var tube = new THREE.Mesh(geo(new THREE.TubeGeometry(c, Math.max(8, Math.round(len / 8)), opt.r || 6, 10, false)), tm); scene.add(tube);
      if (opt.part) { tube.userData = { part: opt.part, steps: steps, base: tm.color.clone() }; tube.material = tm; pickables.push(tube); }
      var n = Math.max(3, Math.round(len / 24)), drops = [];
      for (var i = 0; i < n; i++) { var dm = new THREE.Mesh(dropGeo, new THREE.MeshStandardMaterial({ color: COLD.clone(), emissive: COLD.clone(), emissiveIntensity: 0.3, roughness: 0.3 })); disposables.push(dm.material); dm.renderOrder = 2; scene.add(dm); drops.push(dm); }
      var P = { c: c, len: len, tube: tube, drops: drops, steps: steps, off: Math.random() * len, kind: opt.kind, t0: opt.t0 || 0, t1: opt.t1 == null ? 1 : opt.t1 };
      paths.push(P); return P;
    }
    // kind: 'eng' (siempre circula), 'rad' (solo con el termostato abierto). t0/t1: temperatura relativa al principio y al final (0 frío … 1 motor)
    route([V(-150, -50, 104), V(-150, 0, 110), V(-155, 60, 80), V(-150, 80, 50)], [1, 2], { kind: 'eng', part: 'f06-15', r: 8, t0: 0.2, t1: 0.35 });   // tubería de salida de la bomba
    route([V(-150, 80, 50), V(-112, 90, 32), V(-37, 100, 32), V(37, 110, 32), V(112, 120, 32), V(150, 130, -10), V(112, 140, -52), V(37, 150, -52), V(-37, 160, -52), V(-112, 170, -52), V(-150, 180, -10), V(-100, 215, 30), V(-40, 255, 40)], [2], { kind: 'eng', t0: 0.35, t1: 1 }); // camisas y culata
    route([V(-40, 300, 40), V(-60, 330, 110), V(-150, 320, 200), V(-RAD.w / 2 - 9, RAD.y + RAD.h / 2 - 10, RAD.z)], [3, 4], { kind: 'rad', hose: true, part: 'f07-11', r: 8, t0: 1, t1: 1 });   // manguera termostato → radiador
    var zig = [V(-RAD.w / 2 - 9, RAD.y + RAD.h / 2 - 10, RAD.z)];
    for (var z = 0; z < 5; z++) { var yy = RAD.y + RAD.h / 2 - 25 - z * 46, xs = z % 2 ? -1 : 1; zig.push(V(xs * (RAD.w / 2 - 20), yy, RAD.z), V(xs * (RAD.w / 2 - 20), yy - 23, RAD.z)); }
    zig.push(V(RAD.w / 2 + 9, RAD.y - RAD.h / 2 + 10, RAD.z));
    route(zig, [4], { kind: 'rad', t0: 1, t1: 0, r: 4 });                                                                                      // por dentro del núcleo
    route([V(RAD.w / 2 + 9, RAD.y - RAD.h / 2 + 10, RAD.z), V(150, -10, 220), V(-60, -70, 160), V(-150, -60, 104)], [7], { kind: 'rad', hose: true, part: 'f07-19', r: 8, t0: 0, t1: 0.05 }); // manguera radiador → bomba
    route([V(-RAD.w / 2 - 9, RAD.y + RAD.h / 2 + 12, RAD.z), V(-120, 300, 225), V(120, 290, 200), V(240, 200, 150), V(250, 90, 120)], [6], { kind: 'tank', hose: true, r: 3, t0: 0.6, t1: 0.6 }); // tapa → depósito

    // ---------- etiquetas
    var PARTS = [['f06-01', 'Bomba de agua', pumpG, 0, 38, 0], ['f02-01', 'Cilindros (camisas)', scene, -150, 140, -60], ['f01-01', 'Culata', head, 150, 10, 0],
      ['f07-04', 'Termostato', thG, 0, 30, 0], ['f07-12', 'Radiador', radG, RAD.w / 2 - 40, RAD.h / 2 + 10, 0], ['f07-21', 'Tapa del radiador', cap, 0, 14, 0],
      ['f07-13', 'Ventiladores', scene, 0, RAD.y - 70, RAD.z - 40], ['f07-31', 'Depósito de expansión', tankG, 0, 62, 0], ['f07-11', 'Manguera al radiador', scene, -110, 322, 160], ['f07-19', 'Manguera a la bomba', scene, 40, -55, 175]];
    var lbls = PARTS.map(function (p, i) {
      var b = R1.h('button', { type: 'button', class: 'dz-lbl', 'data-part': p[0], 'aria-label': p[1] + ' (abrir ficha)' }, '<b>' + (i + 1) + '</b><span>' + R1.esc(p[1]) + '</span>');
      lblBox.appendChild(b); return { el: b, id: p[0], a: p };
    });
    api.legend = PARTS.map(function (p, i) { return { num: i + 1, name: p[1], id: p[0] }; });

    // ---------- estado: temperatura, termostato, ventiladores
    var ui = { st: host.querySelector('[data-st]'), sd: host.querySelector('[data-sd]'), cnt: host.querySelector('[data-cnt]'), temp: host.querySelector('[data-temp]'), tempo: host.querySelector('[data-tempo]'),
      warm: host.querySelector('[data-warm]'), fan: host.querySelector('[data-fan]'), state: host.querySelector('[data-state]') };
    var temp = 40, open = 0, fanOn = false, warming = false, step = 0, need = true;
    function openOf(t) { return t <= 71 ? 0 : t >= 85 ? 1 : (t - 71) / 14; }   // gradual entre 71 y 85 °C: ILUSTRATIVO (lineal)
    function syncTemp() {
      open = openOf(temp); ui.temp.value = Math.round(temp); ui.tempo.textContent = Math.round(temp) + ' °C';
      ui.state.innerHTML = '<b>Termostato:</b> ' + (open <= 0 ? 'cerrado (por debajo de 71 °C): el líquido no pasa al radiador.' : open >= 1 ? 'abierto del todo (85 °C o más): todo el caudal pasa por el radiador.' : 'abriéndose, ' + Math.round(open * 100) + ' % (entre 71 y 85 °C; apertura gradual ilustrativa).') +
        ' <b>Bomba:</b> motor ' + R1.fmtInt(T.rpm) + ' rpm → bomba ≈ ' + R1.fmtInt(T.rpm / PUMP_RED) + ' rpm (calculado con la reducción 1,926).';
      need = true;
    }
    ui.temp.addEventListener('input', function () { warming = false; ui.warm.setAttribute('aria-pressed', 'false'); temp = +ui.temp.value; syncTemp(); });
    ui.warm.addEventListener('click', function () { warming = !warming; if (warming && temp >= 95) temp = 20; ui.warm.setAttribute('aria-pressed', warming ? 'true' : 'false'); if (R1.reduceMotion && warming) { temp = 95; warming = false; ui.warm.setAttribute('aria-pressed', 'false'); } syncTemp(); });
    ui.fan.addEventListener('click', function () { fanOn = !fanOn; ui.fan.setAttribute('aria-pressed', fanOn ? 'true' : 'false'); ui.fan.textContent = fanOn ? 'Apagar ventiladores' : 'Encender ventiladores'; need = true; });
    var offT = T.on(function () { syncTemp(); });
    function setStep(s) {
      step = Math.max(0, Math.min(STEPS.length - 1, s));
      ui.st.textContent = STEPS[step].t; ui.sd.textContent = STEPS[step].d;
      ui.cnt.textContent = step ? 'Tramo ' + step + ' de ' + (STEPS.length - 1) : '';
      host.querySelector('[data-s="-1"]').disabled = step === 0; host.querySelector('[data-s="1"]').disabled = step === STEPS.length - 1;
      if (step === 3 || step === 4 || step === 7) { if (temp < 88) { temp = 90; syncTemp(); } }
      if (step === 5 && !fanOn) ui.fan.click();
      need = true;
    }
    R1.$$('[data-s]', host).forEach(function (b) { b.addEventListener('click', function () { setStep(step + (+b.getAttribute('data-s'))); }); });
    host.querySelector('[data-all]').addEventListener('click', function () { setStep(0); });
    var PART_STEP = {}; STEPS.forEach(function (s, i) { if (i) pickables.forEach(function (m) { if (m.userData.steps.indexOf(i) >= 0 && PART_STEP[m.userData.part] == null) PART_STEP[m.userData.part] = i; }); });
    lbls.forEach(function (o) { o.el.addEventListener('click', function () { R1.openFicha(o.id); if (PART_STEP[o.id] != null) setStep(PART_STEP[o.id]); }); });

    var ray = new THREE.Raycaster(), down = null, hov = null, tip = R1.h('div', { class: 'map-tip', role: 'tooltip' }); tip.hidden = true; stage.appendChild(tip);
    function hit(e) { var r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera); var h = ray.intersectObjects(pickables, false)[0]; return h ? h.object.userData.part : null; }
    renderer.domElement.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', function (e) { if (down && Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) < 6) { var p = hit(e); if (p) { R1.openFicha(p); if (PART_STEP[p] != null) setStep(PART_STEP[p]); } } down = null; });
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

    var W = 1, H = 1, v3 = new THREE.Vector3(), lastNarrow = null;
    function resize() {
      W = stage.clientWidth || 1; H = stage.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W < 600 ? 46 : 34; camera.updateProjectionMatrix();
      var narrow = W < 600; if (narrow !== lastNarrow) { lastNarrow = narrow; var t = Math.tan(camera.fov * Math.PI / 360), d = narrow ? Math.max(230 / t, 280 / (t * camera.aspect)) * 1.25 : 1020; v3.copy(camera.position).sub(controls.target).setLength(d); camera.position.copy(controls.target).add(v3); controls.update(); }
      need = true;
    }
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(stage); else window.addEventListener('resize', resize);
    resize();
    var GLOW = new THREE.Color(0xff9a2e).convertSRGBToLinear(), GREY = new THREE.Color(0x8a9097).convertSRGBToLinear(), tmpC = new THREE.Color();
    function tempColor(rel, out) { var hot = Math.max(0, Math.min(1, (temp - 20) / 90)); return out.copy(COLD).lerp(HOT, hot * rel); }
    function paint() {
      var sel = R1.selected;
      pickables.forEach(function (m) {
        var u = m.userData, on = step && u.steps.indexOf(step) >= 0;
        m.material.color.copy(u.base); if (step && !on) m.material.color.lerp(GREY, 0.45); if (on) m.material.color.lerp(GLOW, 0.35);
        var e = u.part === sel ? 0.3 : u.part === hov ? 0.22 : 0; m.material.emissive.setRGB(0.15 * e, 0.45 * e, 1.0 * e);
      });
    }
    var raf = 0, phi = 0, lastTot = R1.clock.total || 0, last = performance.now();
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var tot = R1.clock.total || 0, dPhi = tot - lastTot; lastTot = tot;
      if (dPhi) { phi += dPhi; need = true; }
      if (warming) { temp = Math.min(95, temp + dt * 6); if (temp >= 95) { warming = false; ui.warm.setAttribute('aria-pressed', 'false'); } syncTemp(); }
      if (controls.update()) need = true;
      if (fanOn && R1.clock.playing) need = true;
      if (!need || !stage.isConnected) return;
      need = false;
      var rad = Math.PI / 180;
      imp.rotation.x = -phi * rad / PUMP_RED;
      valve.position.y = 6 + open * 12; wax.scale.y = 1 + open * 0.5;
      if (fanOn) fans.forEach(function (f) { f.rotation.z += dt * (R1.clock.playing ? 14 : 0); });
      tankLiq.scale.y = 0.75 + 0.35 * Math.max(0, Math.min(1, (temp - 20) / 90)); tankLiq.position.y = -40 + 25 * tankLiq.scale.y;
      tempColor(0.85, tankLiq.material.color);
      var adv = dPhi * 0.26;
      paths.forEach(function (P) {
        var rate = P.kind === 'eng' ? (open > 0 ? 1 : 0.3) : P.kind === 'rad' ? open : 0.25;
        var vis = rate > 0.001 && (!step || P.steps.indexOf(step) >= 0);
        if (!P.tube.userData.part) { P.tube.material.opacity = (!step || P.steps.indexOf(step) >= 0) ? (step ? 0.5 : 0.3) : 0.06; tempColor((P.t0 + P.t1) / 2, P.tube.material.color); }
        P.drops.forEach(function (d) { d.visible = vis; });
        if (!vis) return;
        P.off = (P.off + adv * rate) % P.len; if (P.off < 0) P.off += P.len;
        var n = P.drops.length;
        P.drops.forEach(function (d, i) {
          var u = ((P.off + i * P.len / n) % P.len) / P.len; P.c.getPointAt(u, d.position);
          tempColor(P.t0 + (P.t1 - P.t0) * u, tmpC); d.material.color.copy(tmpC); d.material.emissive.copy(tmpC);
        });
      });
      paint();
      renderer.render(scene, camera);
      lbls.forEach(function (o) {
        var a = o.a; v3.set(a[3], a[4], a[5]); a[2].localToWorld(v3); v3.project(camera);
        var vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; o.el.hidden = !vis; if (!vis) return;
        o.el.style.transform = 'translate(' + ((v3.x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * H).toFixed(1) + 'px)';
        o.el.classList.toggle('named', W >= 600 && (!step || PART_STEP[o.id] === step || o.id === R1.selected)); o.el.classList.toggle('on', o.id === R1.selected);
      });
    }
    var selWatch = setInterval(function () { need = true; }, 400);
    syncTemp(); setStep(0); raf = requestAnimationFrame(frame);
    A.r3 = { destroy: function () {
      cancelAnimationFrame(raf); clearInterval(selWatch); offT(); if (ro) ro.disconnect();
      controls.dispose(); disposables.forEach(function (d) { if (d.dispose) d.dispose(); });
      if (scene.environment) scene.environment.dispose(); if (pmrem) pmrem.dispose();
      renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
    } };
  }

  window.R1_VIEWS.refrig3d = {
    titulo: '18 · La refrigeración en acción (3D)',
    fase: 2, crank: true,
    aria: 'Circuito de refrigeración en 3D: bomba de agua, camisas de los cilindros, culata, termostato, radiador, tapa, ventiladores, depósito de expansión y mangueras',
    nota: 'Esquema 3D de la refrigeración: el líquido cambia de azul (frío) a rojo (caliente) y el termostato se abre con la temperatura. Reales: las piezas (catálogo), el recorrido (manual de servicio 2015, págs. 2-51 a 2-54), la apertura del termostato a 71 °C y del todo a 85 °C, la presión de la tapa (107,9-137,3 kPa), las medidas del núcleo del radiador (383 × 235,2 × 22 mm, dibujado a escala), la reducción de la bomba (1,926) y las capacidades (2,25 L + 0,25 L). Ilustrativos: la posición de las piezas, el trazado interno, los colores, la apertura gradual entre 71 y 85 °C, la velocidad del líquido y la temperatura simulada al «calentar el motor». La temperatura a la que arrancan los ventiladores no está publicada: aquí se encienden a mano.',
    partes: ['f06-01', 'f06-02', 'f06-15', 'f02-01', 'f01-01', 'f07-03', 'f07-04', 'f07-11', 'f07-12', 'f07-21', 'f07-13', 'f07-14', 'f07-31', 'f07-33', 'f07-19'],
    mount: mount,
    destroy: function (api) { if (api.state.r3) api.state.r3.destroy(); }
  };
})();
