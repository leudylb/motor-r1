/* Corte 3D 17: el aceite en acción. Recorrido del aceite con gotas que circulan, paso a paso.
   Reales: piezas (catálogo figs. 3, 5, 8, 9, 10, 16 y 20); ORDEN del recorrido según el cuadro de engrase del manual de
   servicio 2015 (págs. 2-35 y 2-36): colador → bomba (trocoidal) → válvula de seguridad → enfriador → filtro → conducto
   principal → cigüeñal, surtidores de los pistones y, por el conducto secundario, tensor y culata; otra rama a la caja.
   Presión en caliente 220 kPa a 5000 rpm y 80 °C (manual de servicio). Capacidades 3,9 L / 4,1 L (manual del propietario).
   ILUSTRATIVO: posición y tamaño de cada pieza, trazado de los conductos, velocidad de las gotas, de dónde toma el giro la
   cadena de la bomba, giro de los rotores y fase de los pistones. Es un esquema, con los cilindros dibujados verticales. */
(function () {
  'use strict';
  var R1 = window.R1;
  var PX = [-112, -37, 37, 112];          // cilindros (esquema)
  var JX = [-150, -75, 0, 75, 150];       // apoyos del cigüeñal (esquema)

  var STEPS = [
    { t: 'Todo el circuito', d: 'La bomba chupa el aceite del cárter de aceite, lo empuja por el enfriador y el filtro y lo reparte por el motor; después cae por su propio peso y vuelve abajo. Usa «Siguiente ▶» para recorrerlo tramo a tramo o toca una pieza para abrir su ficha.' },
    { t: '1 · Cárter de aceite', d: 'El aceite descansa abajo, en el cárter de aceite (cárter húmedo). En un cambio caben 3,9 L, y 4,1 L si también se cambia el filtro (manual del propietario). El nivel se mira por la mirilla con la moto derecha, y se vacía por el tapón de abajo.' },
    { t: '2 · Colador', d: 'La toma de la bomba tiene una rejilla (colador) que retiene trozos grandes antes de que lleguen a la bomba.' },
    { t: '3 · Bomba (trocoidal)', d: 'Un rotor interior de lóbulos gira dentro de otro exterior; los huecos entre los dos se agrandan para chupar y se achican para empujar. La mueve una cadena (catálogo, fig. 8) y gira siempre que gira el motor.' },
    { t: '4 · Válvula de seguridad', d: 'Si la presión sube demasiado (por ejemplo con el aceite frío y espeso), la válvula se abre y devuelve parte del aceite al cárter, para no forzar el circuito.' },
    { t: '5 · Enfriador', d: 'El aceite pasa por el enfriador, que le quita calor. Las dos mangueras del enfriador están en el catálogo (fig. 9).' },
    { t: '6 · Filtro', d: 'El cartucho del filtro retiene la suciedad fina. Se cambia a los 1000 km, a los 20 000 y a los 40 000 km (manual del propietario).' },
    { t: '7 · Conducto principal y cigüeñal', d: 'Del filtro sale el conducto principal, que lleva aceite a presión a los apoyos del cigüeñal y, por dentro de él, a las bielas. Ahí el aceite forma una película que evita el roce de metal con metal.' },
    { t: '8 · Surtidores de los pistones', d: 'Del conducto principal salen los surtidores (rociadores): lanzan un chorro de aceite contra la parte de abajo de cada pistón para enfriarlo.' },
    { t: '9 · Conducto secundario: tensor y culata', d: 'Un conducto secundario sube al tensor de la cadena de distribución y a la culata, donde engrasa los árboles de levas y los balancines.' },
    { t: '10 · Caja de cambios', d: 'Otra rama lleva aceite a la caja de cambios: el mismo aceite engrasa motor, embrague y caja.' },
    { t: '11 · Regreso por gravedad', d: 'Una vez usado, el aceite cae por su propio peso por el interior del motor y vuelve al cárter de aceite, donde la bomba lo vuelve a tomar.' }
  ];

  function mount(host, api) {
    var THREE = window.THREE, A = api.state;
    host.innerHTML =
      '<div class="dz-bar">' +
        '<button class="btn sm" type="button" data-s="-1">◀ Anterior</button><button class="btn sm primary" type="button" data-s="1">Siguiente ▶</button>' +
        '<button class="btn sm" type="button" data-all>Todo el circuito</button><span class="small" data-cnt></span>' +
      '</div>' +
      '<div class="dz-stage" tabindex="0" aria-label="Circuito del aceite en 3D. Arrastra para girar, Ctrl + rueda o pellizco para acercar."><div class="dz-lbls"></div></div>' +
      '<div class="dz-step" aria-live="polite"><b data-st></b><p data-sd></p></div>' +
      '<p class="small oil-p"><b>Presión del aceite:</b> 220 kPa a 5000 rpm con el aceite a 80 °C (manual de servicio 2015). La presión a otros regímenes no está publicada. <span class="tag ilustrativo">Ilustrativo</span> la velocidad de las gotas.</p>';
    var stage = host.querySelector('.dz-stage'), lblBox = host.querySelector('.dz-lbls');
    if (!THREE) { stage.innerHTML = '<p class="small" style="padding:12px">No se pudo cargar three.js.</p>'; return; }
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0); }
    catch (e) { stage.innerHTML = '<p class="small" style="padding:12px">Este navegador no permite gráficos 3D (WebGL). El corte 2D del aceite funciona igual.</p>'; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    stage.insertBefore(renderer.domElement, lblBox);
    var scene = new THREE.Scene(), pmrem = null;
    if (THREE.RoomEnvironment) { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; }
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4450, 0.6));
    var dl = new THREE.DirectionalLight(0xffffff, 1.0); dl.position.set(300, 500, 400); scene.add(dl);
    var camera = new THREE.PerspectiveCamera(34, 1.6, 5, 5000); camera.position.set(-560, 300, 560);
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 10, -20); controls.enableDamping = !R1.reduceMotion; controls.dampingFactor = 0.12; controls.minDistance = 200; controls.maxDistance = 1600; controls.enablePan = false;
    if (controls.listenToKeyEvents) controls.listenToKeyEvents(stage);
    if (R1.wheelGuard) R1.wheelGuard(controls, renderer.domElement, stage);
    controls.update();

    var disposables = [], pickables = [], ghosts = [];
    function std(c, m, r) { var mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), metalness: m, roughness: r }); disposables.push(mt); return mt; }
    function geo(g) { disposables.push(g); return g; }
    function mesh(parent, g, mt, part, steps) {
      var m = new THREE.Mesh(g, mt.clone()); disposables.push(m.material);
      m.userData.part = part; m.userData.steps = steps || []; m.userData.base = m.material.color.clone(); parent.add(m); if (part) pickables.push(m); return m;
    }
    function ghost(g, pos) {   // carcasas transparentes (no se pueden tocar)
      var mt = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.3, roughness: 0.6, transparent: true, opacity: 0.1, depthWrite: false }); disposables.push(mt);
      var m = new THREE.Mesh(geo(g), mt); m.position.copy(pos); scene.add(m);
      var ed = new THREE.LineSegments(geo(new THREE.EdgesGeometry(g)), new THREE.LineBasicMaterial({ color: 0x8a949e, transparent: true, opacity: 0.35 })); disposables.push(ed.material); ed.position.copy(pos); scene.add(ed);
      ghosts.push(m); return m;
    }
    function cylX(r, len, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 32); g.rotateZ(Math.PI / 2); return geo(g); }
    function cylZ(r, len, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 32); g.rotateX(Math.PI / 2); return geo(g); }
    var M = { steel: std(0xb3bac2, 0.95, 0.28), dark: std(0x50555c, 0.85, 0.45), alu: std(0xa7adb4, 0.85, 0.42), blue: std(0x3b6fb6, 0.5, 0.45), black: std(0x2a2c30, 0.2, 0.6), glass: std(0xd7e3ec, 0.1, 0.1) };
    var OIL = new THREE.Color(0xd89b1d).convertSRGBToLinear();

    // ---------- carcasas (esquema)
    ghost(new THREE.BoxGeometry(350, 170, 330), new THREE.Vector3(0, -25, -45));     // cárter del motor (incluye la caja)
    ghost(new THREE.BoxGeometry(330, 130, 120), new THREE.Vector3(0, 125, -10));     // bloque de cilindros
    ghost(new THREE.BoxGeometry(330, 70, 130), new THREE.Vector3(0, 225, -10));      // culata
    // cárter de aceite con el aceite dentro
    var pan = mesh(scene, geo(new THREE.BoxGeometry(320, 60, 220)), M.alu, 'f10-06', [1, 2, 11]); pan.position.set(0, -140, 0);
    pan.material.transparent = true; pan.material.opacity = 0.28; pan.material.depthWrite = false;
    var oilMt = new THREE.MeshStandardMaterial({ color: OIL, metalness: 0.1, roughness: 0.25, transparent: true, opacity: 0.75 }); disposables.push(oilMt);
    var oilBody = new THREE.Mesh(geo(new THREE.BoxGeometry(312, 34, 212)), oilMt); oilBody.position.set(0, -151, 0); scene.add(oilBody);
    var plug = mesh(scene, geo(new THREE.CylinderGeometry(7, 7, 12, 6)), M.dark, 'f10-07', [1]); plug.position.set(60, -176, 30);
    var sight = mesh(scene, cylX(13, 4, 32), M.glass, 'f16-33', [1]); sight.position.set(-176, -122, -50);
    var sightRim = mesh(scene, geo(new THREE.TorusGeometry(13, 2, 8, 32)), M.dark, 'f16-33', [1]); sightRim.rotation.y = Math.PI / 2; sightRim.position.set(-177, -122, -50);

    // ---------- cigüeñal (gira con el reloj compartido) y pistones
    var crankG = new THREE.Group(); scene.add(crankG);
    mesh(crankG, cylX(12, 330), M.steel, 'f03-01', [7]);
    var THROW = [0, 90, 270, 180];
    PX.forEach(function (x, i) {
      var a = THROW[i] * Math.PI / 180, w = mesh(crankG, geo(new THREE.BoxGeometry(14, 52, 34)), M.steel, 'f03-01', [7]);
      w.position.set(x, 12 * Math.cos(a), 12 * Math.sin(a)); w.rotation.x = a;
    });
    JX.forEach(function (x) { var j = mesh(scene, geo(new THREE.TorusGeometry(17, 3.5, 8, 28)), M.dark, 'f03-01', [7]); j.rotation.y = Math.PI / 2; j.position.x = x; });
    var pistons = PX.map(function (x) { var p = mesh(scene, geo(new THREE.CylinderGeometry(28, 28, 34, 32)), M.alu, '', [8]); p.position.set(x, 120, 0); return p; });
    // árboles de levas (mitad de vueltas que el cigüeñal)
    var cams = [-28, 28].map(function (z) { var c = mesh(scene, cylX(9, 320), M.steel, 'f05-01', [9]); c.position.set(0, 232, z); return c; });
    // ---------- colador, bomba trocoidal, cadena, válvula de seguridad
    var strainer = mesh(scene, geo(new THREE.CylinderGeometry(24, 24, 6, 32)), M.dark, 'f08-06', [2]); strainer.position.set(-140, -160, 10);
    var pumpG = new THREE.Group(); pumpG.position.set(-140, -82, 40); scene.add(pumpG);
    var body = mesh(pumpG, cylX(30, 26, 40), M.alu, 'f08-01', [3]); body.material.transparent = true; body.material.opacity = 0.35; body.material.depthWrite = false;
    function lobed(n, R, a, bore) {
      var sh = new THREE.Shape(), N = 96;
      for (var i = 0; i <= N; i++) { var t = i / N * Math.PI * 2, r = R + a * Math.cos(n * t); if (i) sh.lineTo(r * Math.cos(t), r * Math.sin(t)); else sh.moveTo(r * Math.cos(t), r * Math.sin(t)); }
      if (bore) { var hp = new THREE.Path(); hp.absarc(0, 0, bore, 0, Math.PI * 2, true); sh.holes.push(hp); }
      var g = new THREE.ExtrudeGeometry(sh, { depth: 20, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -10); g.rotateY(Math.PI / 2); return geo(g);
    }
    var outerSh = new THREE.Shape(); outerSh.absarc(0, 0, 27, 0, Math.PI * 2, false);
    var hole = new THREE.Path(); for (var oi = 0; oi <= 96; oi++) { var ot = oi / 96 * Math.PI * 2, orr = 19 + 3 * Math.cos(5 * ot); if (oi) hole.lineTo(orr * Math.cos(ot), orr * Math.sin(ot)); else hole.moveTo(orr * Math.cos(ot), orr * Math.sin(ot)); }
    outerSh.holes.push(hole);
    var og = new THREE.ExtrudeGeometry(outerSh, { depth: 20, bevelEnabled: false, curveSegments: 24 }); og.translate(0, 0, -10); og.rotateY(Math.PI / 2); geo(og);
    var outer = mesh(pumpG, og, M.blue, 'f08-01', [3]);
    var innerG = new THREE.Group(); innerG.position.set(0, 3, 0); pumpG.add(innerG);
    var inner = mesh(innerG, lobed(4, 13, 3, 4), M.steel, 'f08-01', [3]);
    var pumpSpr = mesh(pumpG, cylX(14, 6, 18), M.dark, 'f08-05', [3]); pumpSpr.position.x = 22;
    var chainCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-118, -68, 40), new THREE.Vector3(-118, -10, 30), new THREE.Vector3(-118, 22, 20), new THREE.Vector3(-118, -10, 18), new THREE.Vector3(-118, -96, 40)], true);
    mesh(scene, geo(new THREE.TubeGeometry(chainCurve, 60, 2.4, 6, true)), M.black, 'f08-05', [3]);
    var relief = mesh(scene, geo(new THREE.CylinderGeometry(7, 7, 30, 16)), M.steel, 'f10-03', [4]); relief.position.set(-90, -84, 84); relief.rotation.z = Math.PI / 2;
    // ---------- enfriador con sus mangueras, filtro
    var cooler = new THREE.Group(); cooler.position.set(30, -62, 150); scene.add(cooler);
    for (var f = 0; f < 6; f++) { var d = mesh(cooler, cylZ(34, 3.5, 40), M.alu, 'f09-01', [5]); d.position.z = -14 + f * 5.6; }
    mesh(cooler, cylZ(14, 36, 20), M.dark, 'f09-01', [5]);
    [[-22, 'f09-06'], [22, 'f09-09']].forEach(function (h) {
      var c = new THREE.CatmullRomCurve3([new THREE.Vector3(30 + h[0], -36, 160), new THREE.Vector3(30 + h[0] * 1.3, 10, 190), new THREE.Vector3(30 + h[0] * 1.8, 60, 200)]);
      mesh(scene, geo(new THREE.TubeGeometry(c, 20, 5, 10, false)), M.black, h[1], [5]);
    });
    var filt = mesh(scene, cylZ(32, 72, 40), M.blue, 'f10-02', [6]); filt.position.set(115, -62, 160);
    var filtCap = mesh(scene, cylZ(26, 6, 6), M.dark, 'f10-02', [6]); filtCap.position.set(115, -62, 199);
    // ---------- caja de cambios (eje principal de la caja, esquema)
    var gbx = mesh(scene, cylX(11, 280), M.steel, 'f20-01', [10]); gbx.position.set(0, -40, -170);
    [-90, -30, 30, 90].forEach(function (x, i) { var gg = mesh(scene, cylX(26 - i * 3, 12, 28), M.steel, 'f20-01', [10]); gg.position.set(x, -40, -170); });
    // surtidores bajo los pistones
    PX.forEach(function (x) { var j = mesh(scene, geo(new THREE.CylinderGeometry(3, 5, 16, 10)), M.dark, 'f16-04', [8]); j.position.set(x, 48, -26); j.rotation.x = 0.5; });

    // ---------- recorridos del aceite (tubo transparente + gotas)
    var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
    var paths = [];
    function route(pts, steps, opt) {
      opt = opt || {};
      var c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', opt.tension == null ? 0.2 : opt.tension), len = c.getLength();
      var tm = new THREE.MeshStandardMaterial({ color: OIL, metalness: 0.1, roughness: 0.3, transparent: true, opacity: opt.free ? 0 : 0.32, depthWrite: false }); disposables.push(tm);
      var tube = new THREE.Mesh(geo(new THREE.TubeGeometry(c, Math.max(8, Math.round(len / 8)), opt.r || 4, 8, false)), tm); scene.add(tube);
      var n = Math.max(3, Math.round(len / (opt.gap || 26))), drops = [];
      for (var i = 0; i < n; i++) { var dm = new THREE.Mesh(dropGeo, dropMt); scene.add(dm); drops.push(dm); }
      var P = { c: c, len: len, tube: tube, drops: drops, steps: steps, off: Math.random() * len, speed: opt.speed || 1, free: !!opt.free };
      paths.push(P); return P;
    }
    var dropGeo = geo(new THREE.SphereGeometry(3.6, 10, 8));
    var dropMt = new THREE.MeshStandardMaterial({ color: OIL, emissive: OIL, emissiveIntensity: 0.35, metalness: 0.1, roughness: 0.3 }); disposables.push(dropMt);
    var gx = -10, gy = -40;                                              // conducto principal (esquema)
    route([V(-140, -157, 10), V(-140, -120, 25), V(-140, -100, 40), V(-140, -82, 40)], [2, 3]);                       // colador → bomba
    route([V(-140, -82, 40), V(-110, -84, 84), V(-90, -84, 84), V(10, -70, 130), V(30, -62, 136)], [3, 4, 5]);      // bomba → válvula → enfriador
    route([V(-90, -84, 84), V(-80, -105, 90), V(-80, -128, 90)], [4], { gap: 14, speed: 0.7 });                    // la válvula devuelve al cárter
    route([V(30, -62, 166), V(70, -55, 175), V(115, -62, 196)], [5, 6]);                                            // enfriador → filtro
    route([V(115, -62, 124), V(130, -50, 60), V(150, gy, gx), V(0, gy, gx), V(-150, gy, gx)], [6, 7, 8, 9]);        // filtro → conducto principal
    JX.forEach(function (x) { route([V(x, gy, gx), V(x, -26, -4), V(x, -15, 0)], [7], { gap: 12, speed: 0.6 }); });  // a los apoyos del cigüeñal
    PX.forEach(function (x) { route([V(x, 54, -22), V(x, 80, -12), V(x, 102, 0)], [8], { gap: 10, speed: 1.3, free: true, r: 2 }); }); // chorros a los pistones
    PX.forEach(function (x) { route([V(x, gy, gx), V(x, 10, -26), V(x, 48, -26)], [8], { gap: 14, speed: 0.7, r: 2.5 }); });
    route([V(-150, gy, gx), V(-170, -30, -90), V(-170, 100, -95), V(-170, 205, -80), V(-150, 238, -28), V(150, 238, -28)], [9]); // conducto secundario a la culata
    route([V(-150, 238, 0), V(150, 238, 28)], [9], { gap: 22 });
    route([V(150, gy, gx), V(168, -45, -90), V(140, -40, -150), V(-120, -40, -152)], [10]);                          // rama de la caja
    [-120, -20, 80].forEach(function (x, i) { route([V(x, 200, -60), V(x + 6, 120, -66), V(x + 10, 20, -70), V(x + 10, -125, -70)], [11], { free: true, gap: 34, speed: 1.6, r: 2 }); });
    JX.forEach(function (x, i) { if (i % 2) route([V(x, -14, 10), V(x, -60, 20), V(x, -125, 24)], [11], { free: true, gap: 30, speed: 1.6, r: 2 }); });

    // ---------- etiquetas
    var PARTS = [['f10-06', 'Cárter de aceite', pan, -120, -20, 110], ['f08-06', 'Colador', strainer, 0, 0, 0], ['f08-01', 'Bomba (trocoidal)', pumpG, 0, 32, 0],
      ['f10-03', 'Válvula de seguridad', relief, 0, 0, 0], ['f09-01', 'Enfriador', cooler, 0, 36, 0], ['f10-02', 'Filtro', filt, 0, 34, 0],
      ['f03-01', 'Cigüeñal', crankG, -175, 0, 0], ['f16-04', 'Surtidores', scene, 112, 48, -26], ['f05-01', 'Árboles de levas', cams[0], -170, 0, 0],
      ['f20-01', 'Caja de cambios', gbx, -145, 0, 0], ['f16-33', 'Mirilla', sight, 4, 0, 0], ['f10-07', 'Tapón de vaciado', plug, 0, -8, 0]];
    var lbls = PARTS.map(function (p, i) {
      var b = R1.h('button', { type: 'button', class: 'dz-lbl', 'data-part': p[0], 'aria-label': p[1] + ' (abrir ficha)' }, '<b>' + (i + 1) + '</b><span>' + R1.esc(p[1]) + '</span>');
      lblBox.appendChild(b); return { el: b, id: p[0], a: p };
    });
    api.legend = PARTS.map(function (p, i) { return { num: i + 1, name: p[1], id: p[0] }; });

    // ---------- pasos
    var ui = { st: host.querySelector('[data-st]'), sd: host.querySelector('[data-sd]'), cnt: host.querySelector('[data-cnt]') };
    var step = 0, need = true;
    function setStep(s) {
      step = Math.max(0, Math.min(STEPS.length - 1, s));
      ui.st.textContent = STEPS[step].t; ui.sd.textContent = STEPS[step].d;
      ui.cnt.textContent = step ? 'Tramo ' + step + ' de ' + (STEPS.length - 1) : '';
      host.querySelector('[data-s="-1"]').disabled = step === 0; host.querySelector('[data-s="1"]').disabled = step === STEPS.length - 1;
      paths.forEach(function (P) { var on = !step || P.steps.indexOf(step) >= 0; P.on = on; P.tube.material.opacity = P.free ? 0 : on ? (step ? 0.5 : 0.32) : 0.06; P.drops.forEach(function (d) { d.visible = on; }); });
      need = true;
    }
    R1.$$('[data-s]', host).forEach(function (b) { b.addEventListener('click', function () { setStep(step + (+b.getAttribute('data-s'))); }); });
    host.querySelector('[data-all]').addEventListener('click', function () { setStep(0); });
    var PART_STEP = {}; STEPS.forEach(function (s, i) { if (i) pickables.forEach(function (m) { if (m.userData.steps.indexOf(i) >= 0 && PART_STEP[m.userData.part] == null) PART_STEP[m.userData.part] = i; }); });
    lbls.forEach(function (o) { o.el.addEventListener('click', function () { R1.openFicha(o.id); if (PART_STEP[o.id] != null) setStep(PART_STEP[o.id]); }); });

    // clic y paso del ratón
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

    // ---------- tamaño y bucle
    var W = 1, H = 1, v3 = new THREE.Vector3(), lastNarrow = null;
    function resize() {
      W = stage.clientWidth || 1; H = stage.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W < 600 ? 46 : 34; camera.updateProjectionMatrix();
      var narrow = W < 600; if (narrow !== lastNarrow) { lastNarrow = narrow; var t = Math.tan(camera.fov * Math.PI / 360), d = narrow ? Math.max(200 / t, 230 / (t * camera.aspect)) * 1.3 : 1020; v3.copy(camera.position).sub(controls.target).setLength(d); camera.position.copy(controls.target).add(v3); controls.update(); }
      need = true;
    }
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(stage); else window.addEventListener('resize', resize);
    resize();
    var GLOW = new THREE.Color(0xff9a2e).convertSRGBToLinear(), GREY = new THREE.Color(0x8a9097).convertSRGBToLinear();
    function paint() {
      var sel = R1.selected;
      pickables.forEach(function (m) {
        var u = m.userData, on = step && u.steps.indexOf(step) >= 0;
        m.material.color.copy(u.base); if (step && !on) m.material.color.lerp(GREY, 0.45); if (on) m.material.color.lerp(GLOW, 0.35);
        var e = u.part === sel ? 0.3 : u.part === hov ? 0.22 : 0; m.material.emissive.setRGB(0.15 * e, 0.45 * e, 1.0 * e);
      });
      pistons.forEach(function (p) { p.material.color.copy(p.userData.base); if (step && step !== 8) p.material.color.lerp(GREY, 0.45); });
    }
    var raf = 0, phi = 0, lastTot = R1.clock.total || 0;
    function frame() {
      raf = requestAnimationFrame(frame);
      var tot = R1.clock.total || 0, dPhi = tot - lastTot; lastTot = tot;
      if (dPhi) { phi += dPhi; need = true; }
      if (controls.update()) need = true;
      if (!need || !stage.isConnected) return;
      need = false;
      var rad = Math.PI / 180;
      crankG.rotation.x = phi * rad;
      cams.forEach(function (c) { c.rotation.x = phi * rad / 2; });
      pistons.forEach(function (p, i) { p.position.y = 122 + 14 * Math.cos((phi + THROW[i]) * rad); });
      inner.rotation.x = phi * rad * 0.8; outer.rotation.x = phi * rad * 0.8 * 4 / 5; pumpSpr.rotation.x = inner.rotation.x;
      // gotas: avanzan con el giro del motor (velocidad ilustrativa)
      var adv = dPhi * 0.22;
      paths.forEach(function (P) {
        if (!P.on) return;
        P.off = (P.off + adv * P.speed) % P.len; if (P.off < 0) P.off += P.len;
        var n = P.drops.length;
        P.drops.forEach(function (d, i) { var u = ((P.off + i * P.len / n) % P.len) / P.len; P.c.getPointAt(u, d.position); });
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
    setStep(0); raf = requestAnimationFrame(frame);
    A.a3 = { destroy: function () {
      cancelAnimationFrame(raf); clearInterval(selWatch); if (ro) ro.disconnect();
      controls.dispose(); disposables.forEach(function (d) { if (d.dispose) d.dispose(); });
      if (scene.environment) scene.environment.dispose(); if (pmrem) pmrem.dispose();
      renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
    } };
  }

  window.R1_VIEWS.aceite3d = {
    titulo: '17 · El aceite en acción (3D)',
    fase: 2, crank: true,
    aria: 'Circuito del aceite en 3D: cárter de aceite, colador, bomba trocoidal, válvula de seguridad, enfriador, filtro, conducto principal, cigüeñal, surtidores, culata y caja de cambios',
    nota: 'Esquema 3D del engrase con gotas de aceite que recorren el circuito, tramo a tramo. Reales: las piezas (catálogo), el orden del recorrido (cuadro de engrase del manual de servicio 2015, págs. 2-35 y 2-36), la presión de 220 kPa a 5000 rpm y 80 °C (manual de servicio) y las capacidades de 3,9 L y 4,1 L (manual del propietario). Ilustrativos: la posición y el tamaño de cada pieza, el trazado de los conductos, la velocidad de las gotas, de dónde toma el giro la cadena de la bomba y la fase de los pistones; los cilindros se dibujan verticales para ver mejor el circuito.',
    partes: ['f10-06', 'f08-06', 'f08-01', 'f08-05', 'f10-03', 'f09-01', 'f09-06', 'f09-09', 'f10-02', 'f03-01', 'f16-04', 'f05-01', 'f20-01', 'f16-33', 'f10-07'],
    mount: mount,
    destroy: function (api) { if (api.state.a3) api.state.a3.destroy(); }
  };
})();
