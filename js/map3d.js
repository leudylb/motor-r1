/* Mapa 3D esquemático (three.js r147, UMD, sin internet).
   A escala real: calibre 79,0 mm y carrera 50,9 mm (manual del propietario).
   Aproximado (ilustrativo): separación entre cilindros, alturas de bloque/culata/cárter, largo de biela,
   tamaño de piñones y cadena, posición del eje compensador, cilindros dibujados verticales. */
(function () {
  'use strict';
  var R1 = window.R1, K = R1.K, rad = R1.rad;
  var SYS_VIEW = { culata: 'valvulas', bloque: 'bloque', 'cigueñal': 'crossplane', distribucion: 'distribucion', aceite: 'aceite', refrigeracion: 'refrigeracion', embrague: 'embrague', caja: 'caja', admision: 'aire', escape: 'aire', arranque: 'arranque', generador: 'arranque' };
  var PIN = { 1: 0, 2: 270, 3: 90, 4: 180 };
  var PITCH = 90; // mm entre cilindros: ILUSTRATIVO
  var XC = [-1.5, -0.5, 0.5, 1.5].map(function (k) { return k * PITCH; });

  R1.initMap3d = function (host) {
    if (!window.THREE) { host.innerHTML = '<p class="small" style="padding:12px">No se pudo cargar three.js.</p>'; return; }
    var THREE = window.THREE;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0); }
    catch (e) { host.innerHTML = '<p class="small" style="padding:12px">Este navegador no permite gráficos 3D (WebGL). Los cortes 2D funcionan igual.</p>'; return; }
    // Gráficos: "detallados" (piezas de Blender, ~7 MB) o "simples" (formas básicas). Se recuerda la elección;
    // la primera vez se elige "simples" solo en equipos con muy poca memoria o muy pocos núcleos (los teléfonos actuales van en detallados).
    var gfx = null;
    try { gfx = localStorage.getItem('r1.gfx'); } catch (e) { /* sin almacenamiento */ }
    if (gfx !== 'simple' && gfx !== 'detail') {
      var weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
      gfx = weak ? 'simple' : 'detail';
    }
    var COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    function pixelRatio() { return gfx === 'simple' ? 1 : Math.min(window.devicePixelRatio || 1, COARSE ? 2 : 1.75); }
    renderer.setPixelRatio(pixelRatio());
    host.appendChild(renderer.domElement);
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 1.6, 10, 5000);
    camera.position.set(640, 420, 780);
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 40, 0);
    controls.enableDamping = !R1.reduceMotion; controls.dampingFactor = 0.12;
    controls.minDistance = 220; controls.maxDistance = 1600;
    controls.update();
    if (R1.wheelGuard) R1.wheelGuard(controls, renderer.domElement, host);
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    if (THREE.RoomEnvironment) { var pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; }
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4450, 0.55));
    var dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(350, 650, 450); scene.add(dl);
    // sombras: la luz principal proyecta sombras suaves sobre las piezas y sobre un suelo invisible
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048); dl.shadow.bias = -0.0004; dl.shadow.normalBias = 1.2;
    var sc0 = dl.shadow.camera; sc0.left = sc0.bottom = -560; sc0.right = sc0.top = 560; sc0.near = 200; sc0.far = 2000; sc0.updateProjectionMatrix();
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.2 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -200; ground.receiveShadow = true; scene.add(ground);
    var dl2 = new THREE.DirectionalLight(0x9fc4ff, 0.35); dl2.position.set(-500, 200, -300); scene.add(dl2);

    var css = getComputedStyle(document.documentElement);
    function cssColor(v) { return new THREE.Color((css.getPropertyValue(v) || '#888').trim()).convertSRGBToLinear(); }
    var sysColor = {};
    ['culata', 'bloque', 'cigueñal', 'distribucion', 'aceite', 'refrigeracion', 'embrague', 'caja', 'admision', 'escape', 'arranque', 'generador'].forEach(function (s) { sysColor[s] = cssColor('--sys-' + s); });
    function themeBg() { css = getComputedStyle(document.documentElement); scene.background = null; need = true; }

    var meshes = [], shells = [], groups = {};
    var mode = 'real', shellMode = 'corte', CLIPZ = 18;
    var clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), CLIPZ); // en "corte" se quita lo que está delante de z = 18
    // corte en vivo: un plano que contiene el eje de los cuatro cilindros (inclinados 33°) y quita la mitad delantera de TODO el motor.
    // Las caras cortadas se pintan con rayado de plano técnico (son las caras de atrás de cada pieza, vistas a través del corte).
    var CUT = { on: false, d: 0, plane: new THREE.Plane(new THREE.Vector3(0, Math.sin(rad(33)), -Math.cos(rad(33))), 0), u: { value: 0 }, col: { value: new THREE.Color(0xc8452c).convertSRGBToLinear() } };
    function capify(mt) {
      mt.onBeforeCompile = function (sh) {
        sh.uniforms.uCapOn = CUT.u; sh.uniforms.uCapCol = CUT.col;
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uCapOn; uniform vec3 uCapCol;\nvoid main() {')
          .replace(/}\s*$/, '  if (uCapOn > 0.5 && !gl_FrontFacing) { float hz = step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 10.0)); gl_FragColor = vec4(uCapCol * (0.78 + 0.22 * hz), 1.0); }\n}');
      };
      return mt;
    }
    // ---- texturas generadas (sin archivos): fundición, aletas del radiador y tono de calor del escape
    function canvasTex(w, h, draw, rx, ry) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); return t; }
    var texCast = canvasTex(128, 128, function (x, w, h) { var d = x.createImageData(w, h); for (var i = 0; i < d.data.length; i += 4) { var v = 150 + Math.random() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }, 3, 3);
    var texBrush = canvasTex(256, 16, function (x, w, h) { for (var i = 0; i < w; i++) { var v = 120 + Math.random() * 110; x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(i, 0, 1, h); } }, 2, 1);
    var texFins = canvasTex(64, 8, function (x, w, h) { x.fillStyle = '#3a3e44'; x.fillRect(0, 0, w, h); x.fillStyle = '#16181b'; for (var i = 0; i < w; i += 4) x.fillRect(i, 0, 2, h); }, 30, 20);
    var texHeat = canvasTex(256, 4, function (x, w, h) { var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#d9c27a'); g.addColorStop(0.08, '#b98a3c'); g.addColorStop(0.16, '#6b4f8f'); g.addColorStop(0.24, '#3f5f9e'); g.addColorStop(0.34, '#9c7a4a'); g.addColorStop(0.5, '#c9c9c4'); g.addColorStop(1, '#d6d6d2'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    texHeat.wrapS = THREE.ClampToEdgeWrapping; texHeat.repeat.set(1, 1); texHeat.encoding = THREE.sRGBEncoding; texFins.encoding = THREE.sRGBEncoding;
    // ---- biblioteca de aspectos (colores ILUSTRATIVOS: el catálogo no publica acabados)
    var LOOK = {
      cast:   { c: 0x8f959c, m: 0.8, r: 0.55, rmap: texCast },
      mach:   { c: 0xd6dade, m: 0.95, r: 0.28, rmap: texBrush },
      steel:  { c: 0x9097a0, m: 0.95, r: 0.32, rmap: texBrush },
      dark:   { c: 0x4d5258, m: 0.85, r: 0.45 },
      forged: { c: 0x7c838b, m: 0.9, r: 0.42 },
      cover:  { c: 0x3c4046, m: 0.45, r: 0.55, rmap: texCast },
      rubber: { c: 0x1a1b1d, m: 0.0, r: 0.9 },
      plastic:{ c: 0x24262a, m: 0.0, r: 0.55 },
      paper:  { c: 0xd8c9a2, m: 0.0, r: 0.95 },
      fins:   { c: 0xffffff, m: 0.5, r: 0.6, map: texFins },
      header: { c: 0xffffff, m: 0.9, r: 0.3, map: texHeat },
      ti:     { c: 0xa3a39b, m: 0.85, r: 0.38, rmap: texBrush },
      ss:     { c: 0xb3b0a8, m: 0.9, r: 0.34, rmap: texBrush },
      ceramic:{ c: 0xeeeeea, m: 0.0, r: 0.4 },
      copper: { c: 0xb8733a, m: 0.9, r: 0.35 },
      gasket: { c: 0x6c5b4a, m: 0.2, r: 0.7 },
      filter: { c: 0x2f4c78, m: 0.4, r: 0.5 },
      tank:   { c: 0xe9eef2, m: 0.0, r: 0.3, op: 0.55 }
    };
    var LOOK_BY_PART = {
      'f16-01': 'cast', 'f02-01': 'cast', 'f01-01': 'cast', 'f01-20': 'gasket', 'f01-21': 'cover', 'f01-19': 'ceramic',
      'f03-01': 'steel', 'f03-14': 'steel', 'f03-10': 'mach', 'f03-02': 'forged', 'f03-05': 'dark',
      'f05-01': 'steel', 'f05-02': 'steel', 'f05-03': 'dark', 'f05-04': 'cast', 'f04-01': 'steel', 'f04-02': 'steel', 'f04-03': 'dark',
      'f10-06': 'cast', 'f10-07': 'steel', 'f08-06': 'dark', 'f08-01': 'cast', 'f09-01': 'fins', 'f10-02': 'filter',
      'f09-06': 'rubber', 'f09-09': 'rubber', 'f07-11': 'rubber', 'f07-19': 'rubber', 'f07-12': 'fins', 'f07-21': 'steel',
      'f07-13': 'plastic', 'f07-14': 'plastic', 'f06-01': 'cast', 'f07-03': 'cast', 'f07-31': 'tank',
      'f20-01': 'steel', 'f20-16': 'steel', 'f21-01': 'steel', 'f20-34': 'dark', 'f19-01': 'cast', 'f19-03': 'cast', 'f19-09': 'cast',
      'f17-12': 'cover', 'f17-01': 'cover', 'f11-06': 'plastic', 'f11-30': 'paper', 'f13-02': 'plastic', 'f12-01': 'cast', 'f11-15': 'mach',
      'f15-01': 'header', 'f15-02': 'ss', 'f15-18': 'ti', 'f15-27': 'plastic', 'f15-12': 'steel', 'f14-01': 'plastic',
      'f44-01': 'plastic', 'f18-01': 'steel', 'f18-03': 'steel', 'f43-01': 'dark', 'f43-02': 'copper'
    };
    function lookFor(part, sys) { return LOOK_BY_PART[part] || (/^f2[01]/.test(part) ? 'steel' : 'cast'); }
    function realMat(look, shell) {
      var L = LOOK[look];
      var mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(L.c).convertSRGBToLinear(), metalness: L.m, roughness: L.r, envMapIntensity: 1.0 });
      if (L.map) mt.map = L.map; if (L.rmap) mt.roughnessMap = L.rmap;
      if (L.op) { mt.transparent = true; mt.opacity = L.op; }
      return capify(mt);
    }
    function mat(sys, shell) {
      return capify(new THREE.MeshStandardMaterial({ color: sysColor[sys].clone(), roughness: shell ? 0.25 : 0.38, metalness: shell ? 0.1 : 0.55, envMapIntensity: 0.9, transparent: !!shell, opacity: shell ? 0.22 : 1, depthWrite: !shell }));
    }
    var FRONT = { 'f07-12': 1, 'f07-13': 1, 'f07-14': 1, 'f07-21': 1, 'f09-01': 1, 'f09-06': 1, 'f09-09': 1, 'f07-11': 1, 'f07-19': 1, 'f15-01': 1, 'f15-12': 1, 'f13-02': 1, 'f07-31': 1, 'f07-03': 1 };
    function add(geo, sys, part, parent, shell) {
      var mSys = mat(sys, shell), mReal = realMat(lookFor(part, sys), shell);
      var m = new THREE.Mesh(geo, mode === 'real' ? mReal : mSys);
      m.userData = { sys: sys, part: part, shell: !!shell, front: !!FRONT[part], mSys: mSys, mReal: mReal, baseSys: mSys.color.clone(), baseReal: mReal.color.clone(), opReal: mReal.opacity };
      (parent || scene).add(m); meshes.push(m); if (shell) shells.push(m);
      return m;
    }
    var P = {}; // referencias a piezas en movimiento
    // ---- cilindros inclinados hacia delante: unos 33° respecto del fondo del cárter de aceite, medidos sobre el dibujo
    // lateral del manual de servicio 2015 (pág. 2-39: del centro del cigüeñal al punto medio de los árboles de levas). APROXIMADO.
    var TILT = rad(33);
    var TG = new THREE.Group(); TG.rotation.x = TILT; scene.add(TG); P.tilt = TG;
    function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
    function tiltPt(v, w) { if (!w) return v; var a = TILT * w, y = v.y, z = v.z; v.y = y * Math.cos(a) - z * Math.sin(a); v.z = y * Math.sin(a) + z * Math.cos(a); return v; }
    function wH(y) { return smooth((y - 20) / 125); }                   // colectores: se doblan desde la culata hasta abajo
    function wY(y) { return smooth((y - 40) / 110); }                    // 0 en el cárter, 1 desde la culata
    var DZF = 45;                                                        // radiador y ventiladores adelantados 45 mm para dejar sitio a la culata inclinada (ilustrativo)
    function rubber(m) { m.userData.mSys.metalness = 0; m.userData.mSys.roughness = 0.85; return m; }
    function rbox(w, h, d, r) { return THREE.RoundedBoxGeometry ? new THREE.RoundedBoxGeometry(w, h, d, 4, r || 10) : new THREE.BoxGeometry(w, h, d); }
    // engranaje con su numero de dientes (radio primitivo r), extruido a lo largo del eje X
    function gearGeo(teeth, r, width) {
      var sh = new THREE.Shape(), n = teeth * 2, h = Math.min(4, r * 0.12);
      for (var i = 0; i <= n; i++) { var a = i / n * Math.PI * 2, rr = i % 2 ? r - h : r + h * 0.6; var x = rr * Math.cos(a), y = rr * Math.sin(a); if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
      var hole = new THREE.Path(); hole.absarc(0, 0, Math.max(6, r * 0.28), 0, Math.PI * 2, true); sh.holes.push(hole);
      var g = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false, curveSegments: 6 });
      g.translate(0, 0, -width / 2); g.rotateY(Math.PI / 2); return g;
    }
    // codo del cigueñal con contrapeso (perfil en Y-Z, espesor en X)
    function webGeo() {
      var sh = new THREE.Shape(), R = K.R;
      sh.moveTo(18, R); sh.absarc(0, R, 18, 0, Math.PI, false); sh.lineTo(-43.2, -15.7);
      sh.absarc(0, 0, 46, Math.PI + 0.35, Math.PI * 2 - 0.35, false); sh.lineTo(18, R);
      var g = new THREE.ExtrudeGeometry(sh, { depth: 10, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 2, curveSegments: 16 });
      g.translate(0, 0, -5); g.rotateY(Math.PI / 2); return g;
    }
    // biela: ojo grande, ojo pequeño y cuerpo afinado (perfil en Y-Z, espesor en X). Largo ILUSTRATIVO.
    function rodGeo() {
      var h = K.L / 2, sh = new THREE.Shape();
      sh.absarc(0, -h, 24, Math.PI * 0.75, Math.PI * 2.25, false);
      sh.lineTo(8, h - 9);
      sh.absarc(0, h, 13, -0.6, Math.PI + 0.6, false);
      sh.lineTo(-17, -h + 17);
      var b = new THREE.Path(); b.absarc(0, -h, 17, 0, Math.PI * 2, true); sh.holes.push(b);
      var sm = new THREE.Path(); sm.absarc(0, h, 7.5, 0, Math.PI * 2, true); sh.holes.push(sm);
      var g = new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 2, curveSegments: 20 });
      g.translate(0, 0, -8); g.rotateY(Math.PI / 2); return g;
    }
    // leva con perfil de "huevo" (espesor en X)
    function lobeGeo() {
      var sh = new THREE.Shape();
      for (var i = 0; i <= 64; i++) { var a = i / 64 * Math.PI * 2, c = Math.max(0, Math.cos(a)), r = 13 + 9 * c * c * c; var x = r * Math.cos(a), y = r * Math.sin(a); if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
      var g = new THREE.ExtrudeGeometry(sh, { depth: 10, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 1 });
      g.translate(0, 0, -5); g.rotateY(Math.PI / 2); return g;
    }
    // bloque con los 4 cilindros huecos (calibre real 79,0 mm)
    function blockGeo(w, d, hgt) {
      var sh = new THREE.Shape(), r = 10, x0 = -w / 2, y0 = -d / 2;
      sh.moveTo(x0 + r, y0); sh.lineTo(x0 + w - r, y0); sh.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0); sh.lineTo(x0 + w, y0 + d - r);
      sh.absarc(x0 + w - r, y0 + d - r, r, 0, Math.PI / 2); sh.lineTo(x0 + r, y0 + d); sh.absarc(x0 + r, y0 + d - r, r, Math.PI / 2, Math.PI); sh.lineTo(x0, y0 + r); sh.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
      XC.forEach(function (x) { var hole = new THREE.Path(); hole.absarc(x, 0, K.BORE / 2 + 0.5, 0, Math.PI * 2, true); sh.holes.push(hole); });
      var g = new THREE.ExtrudeGeometry(sh, { depth: hgt, bevelEnabled: false, curveSegments: 32 });
      g.rotateX(-Math.PI / 2); g.translate(0, -hgt / 2, 0); return g;
    }
    // piston con falda, ranuras de aros y cabeza ligeramente abombada (torno)
    function pistonGeo() {
      var r = K.BORE / 2, pts = [[r - 1.2, -20], [r - 0.6, -2], [r, 0], [r, 4], [r - 1.5, 4.5], [r - 1.5, 6], [r, 6.5], [r, 10], [r - 1.5, 10.5], [r - 1.5, 12], [r, 12.5], [r, 16], [r - 3, 17.5], [r * 0.6, 18.8], [0.01, 19.5]];
      return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 40);
    }

    // ---------- cárter y bloque (carcasas semitransparentes)
    var W = 4 * PITCH + 40;
    var ck = add(rbox(W, 140, 190, 18), 'bloque', 'f16-01', null, true); ck.position.set(0, -35, 0);
    var blk = add(blockGeo(W, 120, 110), 'bloque', 'f02-01', null, true); blk.position.set(0, 92, 0);
    var hd = add(rbox(W, 62, 150, 12), 'culata', 'f01-01', null, true); hd.position.set(0, 180, 0);
    var hg = add(new THREE.BoxGeometry(W, 3, 122), 'culata', 'f01-20', null, true); hg.position.set(0, 148.5, 0);
    var cv = add(rbox(W - 10, 34, 140, 14), 'culata', 'f01-21', null, true); cv.position.set(0, 228, 0);

    // ---------- cigüeñal crossplane
    var crank = new THREE.Group(); scene.add(crank); P.crank = crank;
    var shaft = add(new THREE.CylinderGeometry(16, 16, W - 10, 24), 'cigueñal', 'f03-01', crank); shaft.rotation.z = Math.PI / 2;
    XC.forEach(function (x, i) {
      var c = i + 1, a = rad(PIN[c]);
      var py = K.R * Math.cos(a), pz = K.R * Math.sin(a);
      var pin = add(new THREE.CylinderGeometry(16, 16, 22, 20), 'cigueñal', 'f03-01', crank); pin.rotation.z = Math.PI / 2; pin.position.set(x, py, pz);
      [-1, 1].forEach(function (s) {
        var web = add(webGeo(), 'cigueñal', 'f03-01', crank);
        web.position.set(x + s * 16, 0, 0);
        web.rotation.x = a;
      });
    });
    // eje compensador (posición ILUSTRATIVA)
    var bal = new THREE.Group(); bal.position.set(0, -70, 70); scene.add(bal); P.bal = bal;
    var bs = add(new THREE.CylinderGeometry(9, 9, W - 60, 16), 'cigueñal', 'f03-14', bal); bs.rotation.z = Math.PI / 2;
    [-110, 110].forEach(function (x) { var w = add(new THREE.CylinderGeometry(26, 26, 14, 20, 1, false, 0, Math.PI), 'cigueñal', 'f03-14', bal); w.rotation.z = Math.PI / 2; w.position.x = x; });

    // ---------- pistones y bielas
    P.cyl = XC.map(function (x, i) {
      var c = i + 1;
      var pis = add(pistonGeo(), 'cigueñal', 'f03-10');
      var rod = add(rodGeo(), 'cigueñal', 'f03-02');
      var plug = add(new THREE.CylinderGeometry(5, 5, 70, 10), 'culata', 'f01-19'); plug.position.set(x, 225, 0);
      return { c: c, x: x, pis: pis, rod: rod };
    });

    // ---------- distribución: árboles de levas, piñones y cadena (lado derecho)
    var CAMY = 196, CAMZ = 30, CHX = W / 2 - 6;
    P.cams = [-1, 1].map(function (s, j) {
      var g = new THREE.Group(); g.position.set(0, CAMY, s * CAMZ); scene.add(g);
      var part = j === 0 ? 'f05-01' : 'f05-02';
      var sh = add(new THREE.CylinderGeometry(9, 9, W - 20, 14), 'distribucion', part, g); sh.rotation.z = Math.PI / 2;
      XC.forEach(function (x, ci) { [-14, 14].forEach(function (dx) { var lobe = add(lobeGeo(), 'distribucion', part, g); lobe.position.set(x + dx, 0, 0); lobe.rotation.x = -rad(K.FIRE[ci + 1] / 2 + (j === 0 ? 225 : 135)); }); });
      var spr = add(gearGeo(24, 36, 8), 'distribucion', part, g); spr.position.x = CHX;
      return g;
    });
    XC.forEach(function (x) {
      [[-1, 'f04-01', 16.5], [1, 'f04-02', 13.25]].forEach(function (v) {
        [-14, 14].forEach(function (dx) {
          var stem = add(new THREE.CylinderGeometry(2.6, 2.6, 46, 8), 'culata', v[1]); stem.position.set(x + dx, 166, v[0] * 24); stem.rotation.x = v[0] * 0.2;
          var head = add(new THREE.CylinderGeometry(v[2], v[2] * 0.4, 4, 20), 'culata', v[1]); head.position.set(x + dx, 144, v[0] * 28.5); head.rotation.x = v[0] * 0.2;
          var spr = add(new THREE.CylinderGeometry(7, 7, 18, 10, 1, true), 'culata', 'f04-03'); spr.position.set(x + dx, 176, v[0] * 22); spr.rotation.x = v[0] * 0.2; spr.userData.mReal.side = THREE.DoubleSide;
        });
      });
    });
    var cspr = add(gearGeo(12, 18, 8), 'distribucion', 'f03-05', crank); cspr.position.x = CHX;
    var pts = [new THREE.Vector3(CHX, -22, 0), new THREE.Vector3(CHX, 40, -44), new THREE.Vector3(CHX, CAMY - 20, -CAMZ - 40), new THREE.Vector3(CHX, CAMY + 38, -CAMZ),
      new THREE.Vector3(CHX, CAMY + 38, CAMZ), new THREE.Vector3(CHX, CAMY - 20, CAMZ + 40), new THREE.Vector3(CHX, 40, 30), new THREE.Vector3(CHX, -10, 18)];
    pts.forEach(function (v) { tiltPt(v, wY(v.y)); });
    var chainCurve = new THREE.CatmullRomCurve3(pts, true);
    add(new THREE.TubeGeometry(chainCurve, 120, 3.2, 6, true), 'distribucion', 'f05-03');
    var ten = add(new THREE.BoxGeometry(12, 26, 40), 'distribucion', 'f05-04'); ten.position.set(CHX + 8, 100, -78);

    // ---------- FASE 2: aceite y refrigeración (posiciones y formas ILUSTRATIVAS; delante = +Z)
    var pan = add(rbox(W - 60, 34, 150, 12), 'aceite', 'f10-06'); pan.position.set(0, -122, 0);
    var drain = add(new THREE.CylinderGeometry(7, 7, 12, 12), 'aceite', 'f10-07'); drain.position.set(20, -145, 10);
    var strainer = add(new THREE.CylinderGeometry(6, 6, 50, 10), 'aceite', 'f08-06'); strainer.position.set(-40, -95, 0);
    var opump = add(new THREE.BoxGeometry(60, 34, 46), 'aceite', 'f08-01'); opump.position.set(-40, -62, 10);
    var ocool = add(new THREE.BoxGeometry(200, 60, 14), 'aceite', 'f09-01', null, true); ocool.position.set(0, -10, 170); ocool.rotation.x = -0.25;
    var ofilt = add(new THREE.CylinderGeometry(33, 33, 64, 20), 'aceite', 'f10-02'); ofilt.position.set(-80, -70, 108); ofilt.rotation.x = Math.PI / 2;
    var hoseO = new THREE.CatmullRomCurve3([new THREE.Vector3(-40, -62, 34), new THREE.Vector3(-110, -50, 120), new THREE.Vector3(-90, -12, 165)]);
    rubber(add(new THREE.TubeGeometry(hoseO, 20, 5, 6, false), 'aceite', 'f09-06'));
    var hoseO2 = new THREE.CatmullRomCurve3([new THREE.Vector3(90, -12, 165), new THREE.Vector3(30, -60, 140), new THREE.Vector3(-80, -70, 140)]);
    rubber(add(new THREE.TubeGeometry(hoseO2, 20, 5, 6, false), 'aceite', 'f09-09'));
    var radM = add(rbox(W + 20, 190, 18, 6), 'refrigeracion', 'f07-12', null, true); radM.position.set(0, 140, 210 + DZF); radM.rotation.x = -0.22;
    var cap = add(new THREE.CylinderGeometry(14, 14, 12, 14), 'refrigeracion', 'f07-21'); cap.position.set(-150, 248, 232 + DZF);
    [['f07-13', -95], ['f07-14', 95]].forEach(function (f) { var fan = add(new THREE.CylinderGeometry(62, 62, 10, 24), 'refrigeracion', f[0], null, true); fan.rotation.x = Math.PI / 2 - 0.22; fan.position.set(f[1], 140, 190 + DZF); P[f[0]] = fan; });
    var wpump = add(new THREE.CylinderGeometry(36, 36, 30, 20), 'refrigeracion', 'f06-01'); wpump.rotation.z = Math.PI / 2; wpump.position.set(-W / 2 - 18, -40, 40);
    var therm = add(new THREE.BoxGeometry(40, 30, 30), 'refrigeracion', 'f07-03'); therm.position.set(-60, 200, 100);
    var tank = add(new THREE.BoxGeometry(50, 60, 40), 'refrigeracion', 'f07-31'); tank.position.set(W / 2 + 40, 60, 150);
    var hTop = new THREE.CatmullRomCurve3([tiltPt(new THREE.Vector3(-60, 200, 115), 1), new THREE.Vector3(-110, 215, 200), new THREE.Vector3(-150, 225, 205 + DZF)]);
    rubber(add(new THREE.TubeGeometry(hTop, 20, 9, 8, false), 'refrigeracion', 'f07-11'));
    var hBot = new THREE.CatmullRomCurve3([new THREE.Vector3(-150, 60, 225 + DZF), new THREE.Vector3(-230, 0, 160), new THREE.Vector3(-W / 2 - 18, -40, 60)]);
    rubber(add(new THREE.TubeGeometry(hBot, 24, 9, 8, false), 'refrigeracion', 'f07-19'));
    // partículas de flujo (no seleccionables)
    // textura de gota brillante (centro claro y borde suave) y de bocanada de humo
    var glowTex = (function () {
      var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
    })();
    var smokeTex = (function () {
      var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d');
      [[64, 64, 52], [44, 58, 30], [84, 54, 32], [60, 84, 30], [80, 80, 26]].forEach(function (b) {
        var g = x.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
        g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      });
      return new THREE.CanvasTexture(c);
    })();
    var CW_COLD = new THREE.Color(0x2f86d8).convertSRGBToLinear(), CW_HOT = new THREE.Color(0xe8492e).convertSRGBToLinear();
    function flow(points, color, n, size, opt) {
      var curve = new THREE.CatmullRomCurve3(points.map(function (p) { var v = new THREE.Vector3(p[0], p[1], p[2]); if (v.z > 150) v.z += DZF; else tiltPt(v, wY(v.y)); return v; }), true);
      var len = curve.getLength();
      var liq = R1.liquid(THREE, curve, len, { r: (size || 16) * 0.36, color: new THREE.Color(color), gap: 70, closed: true, noDepth: true, order: 6, op: 0.85, col: opt && opt.col });
      liq.mesh.visible = false; scene.add(liq.mesh);
      return { curve: curve, len: len, liq: liq, on: false, color: new THREE.Color(color), size: size || 16 };
    }
    P.flows = {
      aceite: flow([[0, -128, 0], [-40, -95, 0], [-40, -62, 10], [-110, -50, 120], [-90, -12, 168], [90, -12, 168], [-80, -70, 140], [-80, -40, 60], [0, 0, 0], [60, 60, 0], [60, 190, 0], [0, 190, -20], [-60, 120, -40], [0, -100, -20]], 0xd89b1d, 54, 17),
      refrigeracion: flow([[-W / 2 - 18, -40, 40], [-W / 2 + 10, 60, 50], [-100, 150, 55], [0, 185, 60], [-60, 200, 100], [-90, 230, 170], [-150, 225, 205], [0, 230, 215], [120, 140, 215], [0, 60, 230], [-150, 60, 225], [-230, 0, 150]], 0x2f86d8, 54, 19, { col: function (u, out) {
        // temperatura elegida (ILUSTRATIVO el reparto del color): con el motor frío todo va azul; caliente, rojo en el motor y se enfría en el radiador
        var T = R1.coolTemp == null ? 85 : R1.coolTemp, heat = Math.max(0, Math.min(1, (T - 20) / 75)), h;
        if (u < 0.18) h = u / 0.18; else if (u < 0.55) h = 1; else if (u < 0.85) h = 1 - (u - 0.55) / 0.3 * (T >= 71 ? 1 : 0.3); else h = T >= 71 ? 0 : 0.7;
        return out.copy(CW_COLD).lerp(CW_HOT, h * heat); } })
    };

    // ---------- FASE 3: embrague y caja (detrás del cigüeñal; posiciones y tamaños ILUSTRATIVOS; dientes reales)
    var MZ = -105, MY3 = -20, DZ = -150, DY3 = -55;
    P.mainG = new THREE.Group(); P.mainG.position.set(0, MY3, MZ); scene.add(P.mainG);
    P.driveG = new THREE.Group(); P.driveG.position.set(0, DY3, DZ); scene.add(P.driveG);
    var ms = add(new THREE.CylinderGeometry(10, 10, W - 20, 12), 'caja', 'f20-01', P.mainG); ms.rotation.z = Math.PI / 2;
    var ds = add(new THREE.CylinderGeometry(11, 11, W + 30, 12), 'caja', 'f20-16', P.driveG); ds.rotation.z = Math.PI / 2;
    var GEARX = { 1: -130, 5: -80, 3: -30, 4: 10, 6: 60, 2: 110 };
    var GEARP = { 1: 'f20-01', 5: 'f20-05', 3: 'f20-08', 4: 'f20-08', 6: 'f20-10', 2: 'f20-11' };
    var GEARW = { 1: 'f20-31', 5: 'f20-29', 3: 'f20-28', 4: 'f20-25', 6: 'f20-23', 2: 'f20-20' };
    P.gearMeshes = {};
    [1, 2, 3, 4, 5, 6].forEach(function (g) {
      var t = R1.trans.TEETH[g], kq = 0.95;
      var gp = add(gearGeo(t[0], t[0] * kq, 14), 'caja', GEARP[g], P.mainG); gp.position.x = GEARX[g];
      var gw = add(gearGeo(t[1], t[1] * kq, 14), 'caja', GEARW[g], P.driveG); gw.position.x = GEARX[g];
      P.gearMeshes[g] = [gp, gw];
    });
    var spro = add(gearGeo(16, 22, 10), 'caja', 'f20-34', P.driveG); spro.position.x = -(W + 30) / 2;
    var drum = add(new THREE.CylinderGeometry(22, 22, 200, 16), 'caja', 'f21-01'); drum.rotation.z = Math.PI / 2; drum.position.set(-10, -85, -125); P.drum = drum;
    P.clutch = new THREE.Group(); P.clutch.position.set(W / 2 + 22, MY3, MZ); scene.add(P.clutch);
    var bas = add(new THREE.CylinderGeometry(70, 70, 50, 32, 1, true), 'embrague', 'f19-01', P.clutch); bas.rotation.z = Math.PI / 2; bas.material.side = THREE.DoubleSide;
    var boss = add(new THREE.CylinderGeometry(52, 52, 44, 24), 'embrague', 'f19-03', P.clutch); boss.rotation.z = Math.PI / 2;
    var pplate = add(new THREE.CylinderGeometry(60, 60, 8, 24), 'embrague', 'f19-09', P.clutch); pplate.rotation.z = Math.PI / 2; pplate.position.x = 30; P.pplate = pplate;
    var c2 = add(new THREE.SphereGeometry(95, 20, 12, 0, Math.PI), 'embrague', 'f17-12', null, true); c2.rotation.y = Math.PI / 2; c2.scale.set(1, 1, 0.45); c2.position.set(W / 2 + 30, MY3, MZ + 20);
    var c1 = add(new THREE.SphereGeometry(80, 20, 12, 0, Math.PI), 'embrague', 'f17-01', null, true); c1.rotation.y = -Math.PI / 2; c1.scale.set(1, 1, 0.4); c1.position.set(-W / 2 - 5, 0, 0);

    // ---------- FASE 4: admisión, escape, arranque y generador (posiciones ILUSTRATIVAS; admisión detrás = -Z, escape delante = +Z)
    var abox = add(rbox(W - 20, 70, 170, 24), 'admision', 'f11-06', null, true); abox.position.set(0, 300, -40);
    var afil = add(new THREE.BoxGeometry(W - 60, 6, 120), 'admision', 'f11-30'); afil.position.set(0, 270, -40);
    var duct = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 300, 60), new THREE.Vector3(0, 290, 200), new THREE.Vector3(0, 250, 300)]);
    add(new THREE.TubeGeometry(duct, 20, 26, 10, false), 'admision', 'f13-02');
    XC.forEach(function (x) {
      var tb = add(new THREE.CylinderGeometry(22, 22, 50, 16), 'admision', 'f12-01'); tb.position.set(x, 228, -62); tb.rotation.x = -0.35;
      var fun = add(new THREE.CylinderGeometry(28, 20, 34, 16, 1, true), 'admision', 'f11-15'); fun.position.set(x, 268, -72); fun.rotation.x = -0.35; fun.material.side = THREE.DoubleSide;
      var hdr = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 175, 70), new THREE.Vector3(x * 0.9, 150, 150), new THREE.Vector3(x * 0.6, 40, 175), new THREE.Vector3(x * 0.25, -120, 150), new THREE.Vector3(x * 0.1, -170, 60)].map(function (v) { return tiltPt(v, wH(v.y)); }));
      add(new THREE.TubeGeometry(hdr, 30, 14, 10, false), 'escape', 'f15-01');
    });
    var cham = add(rbox(180, 60, 160, 20), 'escape', 'f15-02'); cham.position.set(0, -190, -10);
    var sil = add(new THREE.CylinderGeometry(42, 42, 200, 18), 'escape', 'f15-18'); sil.rotation.x = Math.PI / 2; sil.position.set(60, -200, -190);
    var exup = add(new THREE.BoxGeometry(40, 30, 30), 'escape', 'f15-27'); exup.position.set(120, -150, 60);
    var o2 = add(new THREE.CylinderGeometry(6, 6, 30, 8), 'escape', 'f15-12'); o2.position.set(-40, -40, 175);
    var aisv = add(new THREE.BoxGeometry(40, 30, 30), 'admision', 'f14-01'); aisv.position.set(120, 260, 40);
    var smot = add(new THREE.CylinderGeometry(30, 30, 120, 16), 'arranque', 'f44-01'); smot.rotation.z = Math.PI / 2; smot.position.set(-60, 60, -110);
    var sidl = add(gearGeo(26, 30, 10), 'arranque', 'f18-03'); sidl.position.set(-W / 2 + 30, 20, -60); P.sidl = sidl;
    var sgear = add(gearGeo(60, 60, 10), 'arranque', 'f18-01'); sgear.position.set(-W / 2 + 18, 0, 0);
    P.rotor = add(new THREE.CylinderGeometry(70, 70, 26, 28), 'generador', 'f43-01'); P.rotor.rotation.z = Math.PI / 2; P.rotor.position.set(-W / 2 - 2, 0, 0);
    var stat = add(new THREE.CylinderGeometry(48, 48, 22, 20), 'generador', 'f43-02'); stat.rotation.z = Math.PI / 2; stat.position.set(-W / 2 - 4, 0, 0);
    // ---------- EFECTOS (ILUSTRATIVOS): explosiones en cada cilindro según su reloj (orden de encendido 1-3-2-4: manual de servicio 2015),
    // humo a la salida del escape y colores de temperatura del refrigerante. Colores, tamaños y duraciones son ilustrativos.
    var FX = { on: false, expl: false, smk: false, flash: [], lights: [], smoke: [] };
    XC.forEach(function (x) {
      var core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff1a8, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff6a1a, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      core.position.set(x, 158, 0); halo.position.set(x, 158, 0); core.renderOrder = halo.renderOrder = 8;
      core.visible = halo.visible = false;   // (ya no se dibujan: el fuego llena la cámara)
      var li = new THREE.PointLight(0xff8a2a, 0, 240, 2); li.position.set(x, 158, 40); scene.add(li);
      FX.flash.push({ core: core, halo: halo }); FX.lights.push(li);
    });
    // gas dentro de cada cilindro, con el color del tiempo en que está (mismos colores que los cortes 2D)
    var DECK = 147, CLIPA = [clipPlane];   // cara inferior de la culata (junta)
    FX.gas3 = XC.map(function (x) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(K.BORE / 2 - 0.6, K.BORE / 2 - 0.6, 1, 40, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xff8c1e, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide }));
      var cap = new THREE.Mesh(new THREE.CircleGeometry(K.BORE / 2 - 0.6, 40), m.material); cap.rotation.x = Math.PI / 2; cap.position.y = 0.5; m.add(cap);
      m.position.set(x, 120, 0); m.renderOrder = 5; m.visible = false; scene.add(m); return m;
    });
    // llama de la combustión (ILUSTRATIVA): llena el espacio entre la culata y la corona del pistón.
    // Sale de la bujía (arriba en el centro), el frente avanza con turbulencia, el gas quemado se enfría de amarillo a rojo.
    var FLAME_VS = [
      'uniform float uH; varying vec3 vP;',
      'void main() { vP = vec3(position.x, position.y * uH, position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'].join('\n');
    var FLAME_FS = [
      'uniform float uFront, uK, uTime, uMax, uR, uGain; varying vec3 vP;',
      'float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      'float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),',
      '             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }',
      'float fbm(vec3 p) { return 0.55 * vn(p) + 0.3 * vn(p * 2.1 + 3.7) + 0.15 * vn(p * 4.3 + 7.1); }',
      'void main() {',
      '  float d = length(vP) / uMax;',                                              // 0 en la bujía, 1 en el punto más lejano
      '  float tu = fbm(vP * 0.07 + vec3(0.0, uTime * 3.0, uTime * 1.3));',
      '  float fr = uFront + (tu - 0.5) * 0.28;',                                    // frente arrugado por la turbulencia
      '  float inside = 1.0 - smoothstep(fr - 0.03, fr + 0.015, d);',
      '  float edge = (1.0 - smoothstep(0.0, 0.05, abs(d - fr))) * step(0.02, uFront);', // frente fino, el más caliente
      '  float age = clamp((fr - d) / 0.7, 0.0, 1.0);',                             // cuánto hace que pasó el frente
      '  float fl = 0.55 + 0.9 * fbm(vP * 0.13 - vec3(0.0, uTime * 9.0, uTime * 2.0));',
      '  vec3 hot = vec3(1.0, 0.86, 0.45), mid = vec3(1.0, 0.45, 0.08), cool = vec3(0.65, 0.1, 0.03);',
      '  vec3 c = mix(mix(hot, mid, smoothstep(0.0, 0.45, age)), cool, smoothstep(0.45, 1.0, age)) * fl;',
      '  c = mix(c, vec3(0.75, 0.85, 1.0), edge * 0.65);',                           // borde azulado: la mezcla recién encendida
      '  float sp = (1.0 - smoothstep(0.0, 0.16, d)) * (1.0 - smoothstep(0.05, 0.22, uFront));',   // chispa de la bujía
      '  c = mix(c, vec3(1.0, 0.98, 0.92), sp);',
      '  float a = max(inside * (0.42 + 0.45 * (1.0 - age)) * (0.7 + 0.3 * fl) + edge * 0.85, sp) * uK;',
      '  gl_FragColor = linearToOutputTexel(vec4(c * uGain, clamp(a, 0.0, 1.0)));',
      '}'].join('\n');
    var glowTex = (function () {
      var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,244,200,0.95)'); g.addColorStop(0.45, 'rgba(255,170,60,0.45)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
    })();
    FX.flame = XC.map(function (x) {
      var R = K.BORE / 2 - 1.2;
      // volumen de altura 1 (de y = −1 a 0): la parte de arriba toca la culata; se estira hasta la corona del pistón
      var side = new THREE.CylinderGeometry(R, R, 1, 48, 1, true); side.translate(0, -0.5, 0);
      var top = new THREE.CircleGeometry(R, 48); top.rotateX(Math.PI / 2);
      var bot = new THREE.CircleGeometry(R, 48); bot.rotateX(-Math.PI / 2); bot.translate(0, -1, 0);
      var mat = new THREE.ShaderMaterial({ uniforms: { uFront: { value: 0 }, uK: { value: 0 }, uTime: { value: 0 }, uH: { value: 20 }, uMax: { value: R }, uR: { value: R }, uGain: { value: 1 } },
        vertexShader: FLAME_VS, fragmentShader: FLAME_FS, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
      var m = new THREE.Group();
      [side, top, bot].forEach(function (g) { var mm = new THREE.Mesh(g, mat); mm.renderOrder = 8; m.add(mm); });
      m.position.set(x, DECK - 0.5, 0); m.visible = false; m.material = mat; scene.add(m);
      // chispa: destello en la punta de la bujía
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
      sp.position.set(x, DECK - 2, 0); sp.renderOrder = 9; sp.visible = false; scene.add(sp); m.userData.spark = sp;
      return m;
    });
    function rgba(str) { var v = /rgba?\(([^)]+)\)/.exec(str); if (!v) return [1, 0.5, 0.1, 0.6]; var a = v[1].split(',').map(Number); return [a[0] / 255, a[1] / 255, a[2] / 255, a[3] == null ? 1 : a[3]]; }
    var EXIT = new THREE.Vector3(60, -200, -292);   // salida del silenciador
    for (var si = 0; si < 4 * 3 * 2; si++) {
      var sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0x9aa0a8, transparent: true, depthWrite: false, opacity: 0 }));
      sm.renderOrder = 7; sm.visible = false; FX.smoke.push(sm);
    }
    // humo: penacho continuo que sale del silenciador, sube y se ensancha (ILUSTRATIVO)
    var plumeCur = new THREE.CatmullRomCurve3([EXIT.clone(), new THREE.Vector3(EXIT.x + 60, EXIT.y + 10, EXIT.z - 30), new THREE.Vector3(EXIT.x + 160, EXIT.y + 60, EXIT.z - 70),
      new THREE.Vector3(EXIT.x + 250, EXIT.y + 140, EXIT.z - 100), new THREE.Vector3(EXIT.x + 310, EXIT.y + 240, EXIT.z - 120)]);
    FX.plume = R1.liquid(THREE, plumeCur, plumeCur.getLength(), { r: 9, gap: 90, order: 7, op: 0.75, soft: true, fade: true, wobble: 22, glow: 0.4, grow: function (u) { return 1 + u * 6.5; },
      col: function (u, out) { return out.setHex(0xffa040).convertSRGBToLinear().lerp(new THREE.Color(0x8d939b).convertSRGBToLinear(), Math.min(1, u * 5)); } });
    FX.plume.mat.roughness = 1; FX.plume.mesh.visible = false; scene.add(FX.plume.mesh);
    var C_FIRE = new THREE.Color(0xffa040), C_SMOKE = new THREE.Color(0x8d939b);
    // pulsos de gas caliente: de la lumbrera de escape de cada cilindro, por el colector 4-2-1, hasta el silenciador (recorrido ILUSTRATIVO)
    FX.gas = XC.map(function (x) {
      var cur = new THREE.CatmullRomCurve3([[x, 160, 70], [x, 120, 150], [x * 0.75, 30, 182], [x * 0.35, -110, 160], [0, -180, 40], [30, -195, -110], [60, -200, -200], [60, -200, -292]].map(function (q) { return tiltPt(new THREE.Vector3(q[0], q[1], q[2]), wH(q[1])); }));
      var lq = R1.liquid(THREE, cur, cur.getLength(), { r: 9, gap: 50, noDepth: true, soft: true, glow: 0.9, order: 7, op: 1,
        col: function (u, out) { return out.copy(C_FIRE).lerp(C_SMOKE, Math.min(1, u * 1.3)); } });
      lq.mesh.visible = false; scene.add(lq.mesh);
      return { cur: cur, lq: lq };
    });
    var C_FLAME = new THREE.Color(0xfff1a8), C_FIRE2 = new THREE.Color(0xff6a1a);
    function lerpC(a, b, t) { return a.clone().lerp(b, Math.max(0, Math.min(1, t))); }
    var C_COLD = new THREE.Color(0x2f86d8), C_HOT = new THREE.Color(0xe8492e), C_OIL = new THREE.Color(0xd89b1d), C_OIL2 = new THREE.Color(0xf3c443);
    function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
    function fxPose(phi) {
      var show = FX.expl && expl < 0.02, showS = FX.smk && expl < 0.02, fire = [];
      // explosiones: brillan al empezar la combustión de cada cilindro (de 0° a ~50° tras el punto muerto superior)
      P.cyl.forEach(function (o, i) {
        var al = K.local(phi, o.c), k = 0;
        if (al < 55) k = al < 8 ? al / 8 : Math.pow(1 - (al - 8) / 47, 1.6);
        var f = FX.flash[i];
        // ILUSTRATIVO: chispa en la bujía (0°), el frente de llama cruza la cámara en ~22° y el fuego se apaga hacia los 70°
        var kf = al < 70 ? (al < 26 ? 1 : 1 - (al - 26) / 44) : 0;
        fire[i] = Math.max(k, kf * 0.8);
        var fl = FX.flame[i], fu = fl.material.uniforms, spk = fl.userData.spark; fl.visible = show && kf > 0.01;
        if (fl.visible) {
          // alto del volumen: de la culata a la corona del pistón (baja con él mientras arde)
          var pg = o.pis.geometry; if (!pg.boundingBox) pg.computeBoundingBox();
          var crown = o.pis.position.y + pg.boundingBox.max.y * o.pis.scale.y, hh = Math.max(2, DECK - 0.5 - crown);
          fl.scale.y = hh; fu.uH.value = hh; fu.uMax.value = Math.sqrt(fu.uR.value * fu.uR.value + hh * hh);
          fu.uFront.value = Math.min(1.2, 0.02 + al / 18); fu.uK.value = Math.min(1, kf * 1.2); fu.uTime.value = performance.now() / 1000;
        }
        // chispa: brilla en los primeros grados y se apaga cuando la llama ya avanza
        var ks = al < 9 ? 1 - al / 9 : 0; spk.visible = show && ks > 0.02;
        if (spk.visible) { var ss = 10 + 22 * ks + 4 * Math.sin(performance.now() / 23); spk.scale.set(ss, ss, 1); spk.material.opacity = Math.min(1, ks * 1.4); }
        FX.lights[i].intensity = show && gfx === 'detail' ? 2.2 * k : 0;
      });
      // gas caliente: sale al abrir el escape (~180°) y recorre el colector en ~360° (también con el flujo de aire)
      var showG = (FX.expl || P.flows.aire.on) && expl < 0.02;
      P.cyl.forEach(function (o, i) {
        var d = R1.wrap(K.local(phi, o.c) - 180), G = FX.gas[i], u = d / 380;
        var vis = showG && u >= 0 && u < 1.25;
        G.lq.set(-d * 0.6, 1, vis); if (!vis) return;
        G.lq.range(Math.max(0, u - 0.3), Math.min(1, u)); G.lq.mat.opacity = (u < 0.08 ? 1.25 : 1) * (1 - Math.min(1, u) * 0.5) * Math.min(1, (1.25 - u) * 4);
      });
      // gas de color entre la corona del pistón y la culata
      P.cyl.forEach(function (o, i) {
        var g = FX.gas3[i]; g.visible = show;
        if (!show) return;
        var geo = o.pis.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
        var crown = o.pis.position.y + geo.boundingBox.max.y * o.pis.scale.y, h = Math.max(1, DECK - crown);
        g.scale.y = h; g.position.y = crown + h / 2;
        var c = rgba(K.gasColor(K.local(phi, o.c))), k = fire[i] || 0;
        g.material.color.setRGB(c[0], c[1], c[2]).lerp(C_FLAME, k); g.material.opacity = 0.72 + 0.28 * k;
        g.material.clippingPlanes = CUT.on ? [CUT.plane] : (shellMode === 'corte' ? CLIPA : null);
      });
      // humo: una bocanada por cilindro cuando abre su escape (~180° tras el encendido), que sube, crece y se desvanece
      var puff = 0;
      P.cyl.forEach(function (o) { var d = R1.wrap(K.local(phi, o.c) - 180); puff += Math.exp(-d / 160); });
      FX.plume.set(R1.clock.total * 0.35, 1, showS);
      if (showS) FX.plume.mat.opacity = 0.55 + 0.4 * Math.min(1, puff);
      var n = 0;
      if (false) P.cyl.forEach(function (o) {
        var d = R1.wrap(K.local(phi, o.c) - 180);
        for (var j = 0; j < 3; j++) {
          for (var b = 0; b < 2; b++) {
            var sm = FX.smoke[n++], age = (d + j * 720) / 2160, seed = o.c * 7 + j * 3 + b + Math.floor((R1.clock.total - d) / 720) * 13;
            if (!show || age > 1) { sm.visible = false; continue; }
            var spread = 0.6 + hash(seed) * 0.8;
            sm.visible = true;
            sm.position.set(EXIT.x + 30 + 300 * Math.sqrt(age) + b * 10, EXIT.y + 10 + 170 * age * spread, EXIT.z - 20 - 90 * age + (hash(seed + 1) - 0.5) * 60 * age);
            sm.scale.setScalar(30 + 150 * age * spread);
            sm.material.color.copy(lerpC(C_FIRE, C_SMOKE, age * 6));
            sm.material.opacity = (age < 0.05 ? age / 0.05 : 1) * 0.75 * (1 - age);
            sm.material.rotation = hash(seed + 2) * 6 + age * 1.5;
          }
        }
      });
      // refrigerante: azul (frío) al salir de la bomba, se calienta en el motor (rojo) y se enfría en el radiador
      intakePose(phi, P.flows.aire && P.flows.aire.on && expl < 0.02);
      fireHud(phi, show);
    }
    P.flows.aire = flow([[0, 250, 300], [0, 290, 200], [0, 300, 60], [0, 300, -40], [-30, 268, -72], [-30, 228, -62], [-30, 175, -30], [-30, 120, 0], [-30, 175, 70], [-30, 150, 150], [-15, 40, 175], [-5, -120, 150], [0, -190, -10], [60, -200, -190], [60, -200, -300], [0, 120, 320]], 0x6fb6ef, 50);

    (function () {
      var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 128; var cx = cv2.getContext('2d');
      var gr = cx.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(1000, 760), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv2), transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = -262; scene.add(sh);
    })();

    // ---------- etiqueta de escala
    var allParts = {}; meshes.forEach(function (m) { allParts[m.userData.part] = 1; });

    // ---------- piezas modeladas en Blender (data/models.js): reemplazan a las formas simples cuando cargan
    var modelsState = 'none'; // none | loading | ready | failed
    function loadModels() {
      if (modelsState !== 'none') return;
      if (window.R1_MODELS_GLB) return parseModels();
      modelsState = 'loading'; setGfxLabel();
      function addScript(src, ok) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = function () { modelsState = 'failed'; setGfxLabel(); }; document.head.appendChild(sc); }
      // el cargador glTF, su descompresor (meshopt) y el modelo (unos 3 MB) se piden en orden, después de mostrar la app
      var queue = [];
      if (!THREE.GLTFLoader) queue.push('vendor/GLTFLoader.js');
      if (!window.MeshoptDecoder) queue.push('vendor/meshopt_decoder.js');
      queue.push('data/models.js');
      (function next() { var u = queue.shift(); if (!u) { modelsState = 'none'; parseModels(); return; } addScript(u, next); })();
    }
    function parseModels() {
      if (!window.R1_MODELS_GLB || !THREE.GLTFLoader) { modelsState = 'failed'; setGfxLabel(); return; }
      modelsState = 'loading';
      var firstNew = meshes.length;
      try {
        var bin = atob(window.R1_MODELS_GLB), buf = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        var ldr = new THREE.GLTFLoader(); if (window.MeshoptDecoder) ldr.setMeshoptDecoder(window.MeshoptDecoder);
        ldr.parse(buf.buffer, '', function (g) {
          var by = {};
          g.scene.updateMatrixWorld(true);
          g.scene.traverse(function (o) { if (o.isMesh) by[o.name] = o; });
          // el modelo viene cuantizado (KHR_mesh_quantization): se pasa a coma flotante antes de aplicar la posición del nodo
          function toFloat(g) {
            Object.keys(g.attributes).forEach(function (k) {
              var at = g.attributes[k], n = at.itemSize, f = new Float32Array(at.count * n);
              for (var i = 0; i < at.count; i++) { f[i * n] = at.getX(i); if (n > 1) f[i * n + 1] = at.getY(i); if (n > 2) f[i * n + 2] = at.getZ(i); if (n > 3) f[i * n + 3] = at.getW(i); }
              g.setAttribute(k, new THREE.BufferAttribute(f, n));
            });
            return g;
          }
          function geoOf(n) { var o = by[n]; if (!o) return null; var gg = toFloat(o.geometry.clone()); gg.applyMatrix4(o.matrixWorld); return gg; }
          function swap(mesh, n, reset) {
            var gg = geoOf(n); if (!gg) return false;
            mesh.userData.simple = { geo: mesh.geometry, rot: mesh.rotation.clone(), scale: mesh.scale.clone() };
            mesh.geometry = gg; if (reset) { mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1); }
            mesh.userData.detail = { geo: gg, rot: mesh.rotation.clone(), scale: mesh.scale.clone() };
            return true;
          }
          swap(ck, 'crankcase'); swap(blk, 'block'); swap(hd, 'head'); swap(cv, 'camcover'); swap(pan, 'oilpan');
          if (!swap(bas, 'basket2', true)) swap(bas, 'basket', true); swap(c2, 'cover_clutch', true); swap(c1, 'cover_alt', true);
          P.cyl.forEach(function (o) { if (swap(o.pis, 'piston')) o.pisOff = 0; swap(o.rod, 'rod'); });
          var cg = geoOf('crank');
          if (cg) {
            crank.children.forEach(function (m) { if (m.userData && m.userData.part === 'f03-01') m.userData.retired = true; });
            add(cg, 'cigueñal', 'f03-01', crank);
          }
          // segunda tanda: caja, escape, admisión y auxiliares
          function byPart(id) { return meshes.filter(function (m) { return m.userData.part === id && !m.userData.retired; }); }
          [1, 2, 3, 4, 5, 6].forEach(function (g) { var t = R1.trans.TEETH[g]; swap(P.gearMeshes[g][0], 'gear_' + t[0]); swap(P.gearMeshes[g][1], 'gear_' + t[1]); });
          swap(ms, 'shaft_main', true); swap(ds, 'shaft_drive', true);
          if (swap(P.drum, 'drum', true)) { /* el giro del tambor lo pone pose() */ }
          [['fork1', 'f21-03'], ['fork2', 'f21-04'], ['fork3', 'f21-05'], ['forkbar', 'f21-06']].forEach(function (f) { var gg = geoOf(f[0]); if (gg) add(gg, 'caja', f[1]); });
          var hg = geoOf('headers'); if (hg) { var hp = hg.attributes.position, hv = new THREE.Vector3(); for (var hi = 0; hi < hp.count; hi++) { hv.fromBufferAttribute(hp, hi); tiltPt(hv, wH(hv.y)); hp.setXYZ(hi, hv.x, hv.y, hv.z); } hp.needsUpdate = true; hg.computeVertexNormals(); byPart('f15-01').forEach(function (m) { m.userData.retired = true; }); add(hg, 'escape', 'f15-01'); }
          swap(cham, 'chamber'); swap(sil, 'silencer', true);
          byPart('f12-01').forEach(function (m) { swap(m, 'tbody'); });
          byPart('f11-15').forEach(function (m) { swap(m, 'funnel'); });
          swap(abox, 'airbox'); swap(radM, 'radiator'); swap(ofilt, 'oilfilter');
          swap(wpump, 'wpump', true); swap(smot, 'starter', true); swap(P.rotor, 'rotor', true);
          // tercera tanda: distribución, culata y piezas pequeñas
          P.cams.forEach(function (gC, j) {
            var gg = geoOf(j === 0 ? 'cam_in' : 'cam_ex'); if (!gg) return;
            gC.children.forEach(function (m) { if (m.userData) m.userData.retired = true; });
            add(gg, 'distribucion', j === 0 ? 'f05-01' : 'f05-02', gC);
          });
          var vin = geoOf('valve_in'), vex = geoOf('valve_ex'), vsp = geoOf('vspring');
          if (vin && vex && vsp) {
            ['f04-01', 'f04-02', 'f04-03'].forEach(function (id) { byPart(id).forEach(function (m) { m.userData.retired = true; }); });
            XC.forEach(function (x) {
              [[-1, 'f04-01', vin], [1, 'f04-02', vex]].forEach(function (v) {
                [-14, 14].forEach(function (dx) {
                  // cara de la válvula en su asiento, en el techo de la cámara (~6 mm sobre la junta) y no dentro del cilindro:
                  // así no toca el pistón en el punto muerto superior. Eje inclinado 0,2 rad (~11°, ILUSTRATIVO), igual que los asientos.
                  var ca = Math.cos(0.2), sa = Math.sin(0.2), hy = DECK + 5.5, hz = v[0] * 14;
                  var vm = add(v[2], 'culata', v[1]); vm.position.set(x + dx, hy + 15 * ca, hz + v[0] * 15 * sa); vm.rotation.x = v[0] * 0.2;
                  var sm = add(vsp, 'culata', 'f04-03'); sm.position.set(x + dx, hy + 18 * ca, hz + v[0] * 18 * sa); sm.rotation.x = v[0] * 0.2;
                });
              });
            });
          }
          byPart('f01-19').forEach(function (m) { swap(m, 'plug'); });
          var bg = geoOf('balancer'); if (bg) { P.bal.children.forEach(function (m) { if (m.userData) m.userData.retired = true; }); add(bg, 'cigueñal', 'f03-14', P.bal); }
          swap(boss, 'clutchboss', true); swap(pplate, 'pressureplate', true);
          swap(opump, 'oilpump'); swap(ocool, 'oilcooler'); swap(therm, 'thermostat'); swap(tank, 'tank'); swap(cap, 'radcap');
          ['f07-13', 'f07-14'].forEach(function (k) { swap(P[k], 'fan'); });
          swap(stat, 'stator', true); swap(afil, 'airfilter'); swap(o2, 'o2sensor'); swap(exup, 'servo'); swap(aisv, 'aisvalve'); swap(drain, 'drainplug');
          swap(ten, 'tensioner');
          // cadena de distribución con eslabones reales que avanzan con el cigüeñal
          var lg2 = geoOf('chainlink');
          if (lg2) {
            byPart('f05-03').forEach(function (m) { m.userData.retired = true; });
            var N = 120, mSys = mat('distribucion'), mReal = realMat('dark');
            var im = new THREE.InstancedMesh(lg2, mode === 'real' ? mReal : mSys, N);
            im.userData = { sys: 'distribucion', part: 'f05-03', shell: false, front: false, mSys: mSys, mReal: mReal, baseSys: mSys.color.clone(), baseReal: mReal.color.clone(), opReal: 1 };
            scene.add(im); meshes.push(im); P.chain = im; P.chainLen = chainCurve.getLength();
          }
          // cuarta tanda: balancines, primaria, discos, inyectores, uniones de admisión y selector
          var fol = geoOf('follower'), rsh = geoOf('rockershaft');
          if (fol) XC.forEach(function (x) {
            [-1, 1].forEach(function (side) { [-14, 14].forEach(function (dx) {
              var f = add(fol, 'culata', 'f04-12'); f.position.set(x + dx, 184, side * 30); if (side > 0) f.rotation.y = Math.PI;
            }); });
          });
          if (rsh) [-1, 1].forEach(function (side) { [-90, 90].forEach(function (x) { var r = add(rsh, 'culata', 'f04-13'); r.position.set(x, 184, side * 14); }); });
          var pg = geoOf('primary_crank'); if (pg) { var pm = add(pg, 'cigueñal', 'f03-01', crank); pm.position.x = W / 2 - 4; }
          var cp = geoOf('clutchpack'); if (cp) add(cp, 'embrague', 'f19-05', P.clutch);
          var inj = geoOf('injector');
          if (inj) XC.forEach(function (x) {
            var a1 = add(inj, 'admision', 'f12-19'); a1.position.set(x + 20, 238, -40); a1.rotation.x = -0.9;
            var a2 = add(inj, 'admision', 'f11-28'); a2.position.set(x, 312, -70);
          });
          [['rail_sec', 'f11-19'], ['rail_pri', 'f12-09'], ['shifter', 'f22-09']].forEach(function (r) { var gg = geoOf(r[0]); if (gg) add(gg, r[0] === 'shifter' ? 'caja' : 'admision', r[1]); });
          var boot = geoOf('intakeboot');
          if (boot) XC.forEach(function (x, i) { var b = add(boot, 'admision', i < 2 ? 'f11-02' : 'f11-04'); b.position.set(x, 200, -52); b.rotation.x = -0.35; });
          // quinta tanda: tapas de levas, bulones, pernos de culata, colador, abrazaderas, sensores y detalles
          var cc = geoOf('camcap');
          if (cc) [-30, 30].forEach(function (z) { [-180, -90, 0, 90, 180].forEach(function (x) { var m = add(cc, 'culata', 'f01-01'); m.position.set(x, 196, z); }); });
          var pin = geoOf('pistonpin'); if (pin) P.cyl.forEach(function (o) { add(pin, 'cigueñal', 'f03-12', o.pis); });
          var hb = geoOf('headbolt'); if (hb) [-62, 62].forEach(function (z) { [-180, -90, 0, 90, 180].forEach(function (x) { var m = add(hb, 'culata', 'f01-17'); m.position.set(x, 212, z); }); });
          swap(strainer, 'strainer');
          // carcasa de la caja (parte trasera del cárter): solo con las carcasas cerradas o transparentes
          var gcg = geoOf('gearcase'); if (gcg) { var gcm = add(gcg, 'bloque', 'f16-01', null, true); gcm.userData.closedOnly = true; }
          var clg = geoOf('clamp');
          if (clg) [[hTop, 0], [hTop, 1], [hBot, 0], [hBot, 1]].forEach(function (c) {
            var m = add(clg, 'refrigeracion', 'f07-20'); m.position.copy(c[0].getPointAt(c[1] ? 0.97 : 0.03));
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c[0].getTangentAt(c[1] ? 0.97 : 0.03));
          });
          var tg = geoOf('tps');
          if (tg) { var t1 = add(tg, 'admision', 'f12-22'); t1.position.set(XC[0] - 40, 228, -62); var t2 = add(tg, 'admision', 'f12-21'); t2.position.set(XC[3] + 40, 228, -62); t2.rotation.y = Math.PI; }
          var sv = geoOf('servo'); if (sv) { var ym = add(sv, 'admision', 'f11-10'); ym.position.set(150, 300, -135); }
          var hs = geoOf('heatshield'); if (hs) { var h1 = add(hs, 'escape', 'f15-23'); h1.position.set(60, -168, -190); }
          var fc = geoOf('fillercap'); if (fc) { var f1 = add(fc, 'embrague', 'f17-17'); f1.position.set(W / 2 + 64, 30, -95); }
          FRONT['f21-03'] = 0;
          for (var k = firstNew; k < meshes.length; k++) meshes[k].userData.detailOnly = true;
          modelsState = 'ready'; P.applyTilt(); applyGfx(); R1.modelsReady = true; try { document.dispatchEvent(new Event('r1:models')); } catch (e) { /* navegador antiguo */ }
        }, function () { modelsState = 'failed'; setGfxLabel(); });
      } catch (e) { modelsState = 'failed'; setGfxLabel(); }
    }

    // ---------- PARTÍCULAS DE ADMISIÓN (ILUSTRATIVO el recorrido): el aire entra por la toma delantera a la caja de aire (continuo)
    // y de ahí a cada cilindro solo mientras su válvula de admisión está abierta, en el orden de encendido 1-3-2-4.
    // Una de cada cuatro partículas es gasolina pulverizada (ámbar), que aparece en el cuerpo de aceleración.
    var PTS_VS = 'attribute float aA; attribute vec3 aC; varying float vA; varying vec3 vC; uniform float uScale;\n' +
      'void main() { vA = aA; vC = aC; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aA > 0.0 ? max(1.5, uScale * 5.5 / -mv.z) : 0.0; gl_Position = projectionMatrix * mv; }';
    var PTS_FS = 'varying float vA; varying vec3 vC;\n' +
      'void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float a = vA * smoothstep(0.5, 0.12, d); gl_FragColor = linearToOutputTexel(vec4(vC * (1.0 + 0.6 * smoothstep(0.25, 0.0, d)), a)); }';
    var ptsU = { uScale: { value: 400 } };
    function lut(cur, n) { var a = []; for (var i = 0; i <= n; i++) a.push(cur.getPointAt(i / n)); return a; }
    function at(L, t) { var f = Math.max(0, Math.min(0.9999, t)) * (L.length - 1), i = Math.floor(f), k = f - i; return [L[i].x + (L[i + 1].x - L[i].x) * k, L[i].y + (L[i + 1].y - L[i].y) * k, L[i].z + (L[i + 1].z - L[i].z) * k]; }
    function ptsMesh(n, parent) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      var m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: ptsU, vertexShader: PTS_VS, fragmentShader: PTS_FS, transparent: true, depthWrite: false, depthTest: false }));
      m.frustumCulled = false; m.renderOrder = 7; m.visible = false; (parent || scene).add(m); return m;
    }
    var C_AIR = new THREE.Color(0x8fd0ff).convertSRGBToLinear(), C_FUEL = new THREE.Color(0xffb13b).convertSRGBToLinear();
    var INT = XC.map(function (x, i) {
      // en coordenadas de la culata inclinada (grupo TG): embudo, cuerpo de aceleración, conducto de admisión y válvula
      var cur = new THREE.CatmullRomCurve3([[x, 302, -86], [x, 270, -73], [x, 232, -63], [x, 196, -48], [x, 170, -28], [x, 152, -13], [x, 136, -4]].map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); }));
      var N = 64, m = ptsMesh(N, TG), col = m.geometry.attributes.aC.array, seed = [];
      for (var j = 0; j < N; j++) { var fuel = j % 4 === 3, c = fuel ? C_FUEL : C_AIR; col[j * 3] = c.r; col[j * 3 + 1] = c.g; col[j * 3 + 2] = c.b; seed.push([hash(j * 3.1 + i * 17), (hash(j * 5.7 + i) - 0.5) * 9, (hash(j * 9.3 + i * 3) - 0.5) * 9, fuel]); }
      return { m: m, L: lut(cur, 120), seed: seed, N: N };
    });
    var INLET = (function () {
      var cur = new THREE.CatmullRomCurve3([[0, 250, 300], [0, 290, 200], [0, 300, 60], [0, 302, -20]].map(function (q) { return new THREE.Vector3(q[0], q[1], q[2] + (q[2] > 150 ? DZF : 0)); }));
      var N = 48, m = ptsMesh(N), col = m.geometry.attributes.aC.array, seed = [];
      for (var j = 0; j < N; j++) { col[j * 3] = C_AIR.r; col[j * 3 + 1] = C_AIR.g; col[j * 3 + 2] = C_AIR.b; seed.push([hash(j * 7.7), (hash(j * 2.3) - 0.5) * 30, (hash(j * 4.1) - 0.5) * 18]); }
      return { m: m, L: lut(cur, 120), seed: seed, N: N };
    })();
    function intakePose(phi, on) {
      INLET.m.visible = on; INT.forEach(function (o) { o.m.visible = on; });
      if (!on) return;
      var pa = INLET.m.geometry.attributes.position.array, aa = INLET.m.geometry.attributes.aA.array, tot = R1.clock.total;
      INLET.seed.forEach(function (sd, j) { var t = (sd[0] + tot / 720) % 1, q = at(INLET.L, t); pa[j * 3] = q[0] + sd[1]; pa[j * 3 + 1] = q[1] + sd[2] * 0.6; pa[j * 3 + 2] = q[2]; aa[j] = 0.55 * Math.min(1, t * 8, (1 - t) * 8); });
      INLET.m.geometry.attributes.position.needsUpdate = true; INLET.m.geometry.attributes.aA.needsUpdate = true;
      P.cyl.forEach(function (c, i) {
        var o = INT[i], al = K.local(phi, c.c), lift = K.lift(al, 'in'), p = o.m.geometry.attributes.position.array, a = o.m.geometry.attributes.aA.array;
        o.seed.forEach(function (sd, j) {
          var t0 = sd[3] ? 0.35 + sd[0] * 0.3 : 0, t = t0 + (1 - t0) * ((sd[0] * 7 + al / 125) % 1), q = at(o.L, t), sq = 1 - t * 0.7;
          p[j * 3] = q[0] + sd[1] * sq; p[j * 3 + 1] = q[1]; p[j * 3 + 2] = q[2] + sd[2] * sq;
          a[j] = lift > 0.02 ? Math.min(1, lift * 1.6) * Math.min(1, (1 - t) * 6) * (sd[3] ? 0.95 : 0.8) : 0;
        });
        o.m.geometry.attributes.position.needsUpdate = true; o.m.geometry.attributes.aA.needsUpdate = true;
      });
    }
    // ---------- ORDEN DE ENCENDIDO a la vista (manual de servicio 2015: 1-3-2-4; intervalos de las fichas Yamaha 2015-2018)
    var hud = R1.h('div', { class: 'fire-hud', 'aria-hidden': 'true' }); hud.hidden = true; host.appendChild(hud);
    (function () {
      var O = K.ORDER, h = '<span class="fh-t">Orden de encendido</span><span class="fh-row">';
      O.forEach(function (c, i) { var nx = O[(i + 1) % O.length], gap = R1.wrap(K.FIRE[nx] - K.FIRE[c]); h += '<b data-c="' + c + '">' + c + '</b><i>' + gap + '°</i>'; });
      hud.innerHTML = h + '</span>';
    })();
    var hudB = {}; R1.$$('b[data-c]', hud).forEach(function (b) { hudB[b.getAttribute('data-c')] = b; });
    function fireHud(phi, on) {
      hud.hidden = !on; if (!on) return;
      K.ORDER.forEach(function (c) { var al = K.local(phi, c), k = al < 70 ? 1 - al / 70 : 0; hudB[c].style.setProperty('--k', k.toFixed(2)); hudB[c].classList.toggle('on', al < 70); });
    }
    // vibración: cada explosión da un golpecito al motor (amplitud ILUSTRATIVA, ~1 mm)
    function shake(phi) {
      var s = 0; P.cyl.forEach(function (o) { var al = K.local(phi, o.c); if (al < 45) s += Math.exp(-al / 9); });
      return s;
    }
    // ---------- POST-PROCESO (gráficos detallados en ordenador): brillo de la llama y del gas caliente, tono fílmico y viñeta suave
    var post = null, postState = 'none', bloom = null, postErr = '';
    function wantPost() { return gfx === 'detail' && !COARSE && renderer.capabilities.isWebGL2 && postState === 'ready'; }
    function loadPost() {
      if (postState !== 'none' || gfx !== 'detail' || COARSE || !renderer.capabilities.isWebGL2) return;
      postState = 'loading';
      var sc = document.createElement('script'); sc.src = 'vendor/post.js';
      sc.onload = function () { postState = THREE.EffectComposer && THREE.UnrealBloomPass ? 'ready' : 'failed'; buildPost(); };
      sc.onerror = function () { postState = 'failed'; };
      document.head.appendChild(sc);
    }
    function buildPost() {
      if (postState !== 'ready' || post) return;
      try {
        var rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
        post = new THREE.EffectComposer(renderer, rt);
        var rp = new THREE.RenderPass(scene, camera); rp.clearAlpha = 0; post.addPass(rp);
        bloom = new THREE.UnrealBloomPass(new THREE.Vector2(2, 2), 0.5, 0.5, 0.92);
        // el brillo se suma al color sin tapar el fondo transparente (que es el degradado de la página)
        var bm = bloom.materialCopy; bm.blending = THREE.CustomBlending; bm.blendEquation = THREE.AddEquation; bm.blendSrc = THREE.OneFactor; bm.blendDst = THREE.OneFactor; bm.blendSrcAlpha = THREE.ZeroFactor; bm.blendDstAlpha = THREE.OneFactor;
        post.addPass(bloom);
        post.addPass(new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null }, uVig: { value: 0.22 } },
          vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: 'uniform sampler2D tDiffuse; uniform float uVig; varying vec2 vUv;\nvoid main() { vec4 c = texture2D(tDiffuse, vUv); vec2 q = vUv - 0.5; c.rgb *= 1.0 - uVig * dot(q, q) * 2.2; gl_FragColor = c;\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));
        FX.flame.forEach(function (f) { f.material.uniforms.uGain.value = 1.9; });
        resize();
      } catch (e) { post = null; postState = 'failed'; postErr = String(e && e.message || e); }
    }

    // ---------- tamaño y render
    var need = true, active = false;
    function resize() {
      var w = host.clientWidth, h = host.clientHeight || w / 1.6; if (!w) return;   // oculto: se ajusta al mostrarse
      renderer.setSize(w, h, false); camera.aspect = w / h;
      if (post) { post.setPixelRatio(renderer.getPixelRatio()); post.setSize(w, h); }
      ptsU.uScale.value = h * renderer.getPixelRatio() / (2 * Math.tan(rad(camera.fov / 2)));
      if (viewOff) camera.setViewOffset(w, h, -viewOff[0] * w, viewOff[1] * h, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix(); need = true;
    }
    var snapCache = {};
    var viewOff = null;   // desplaza la imagen (fracción del ancho y del alto) para dejar sitio a un panel encima del 3D
    // ---------- despiece: cada pieza se separa según su sistema (dirección y distancia ILUSTRATIVAS)
    var expl = 0;
    var EXV = {
      admision: [0, 230, -50], escape: [0, -70, 190], refrigeracion: [0, 40, 240], aceite: [0, -170, 0],
      caja: [0, -50, -150], embrague: [150, 0, -40], arranque: [-60, 30, -170], generador: [-170, 0, 0],
      culata: [0, 110, 0], distribucion: [0, 150, 0], bloque: [0, 45, 0], 'cigueñal': [0, 0, 0]
    };
    var EXP = { 'f01-21': [0, 190, 0], 'f01-20': [0, 75, 0], 'f16-01': [0, -95, 0], 'f17-12': [250, 0, -40], 'f17-01': [-250, 0, 0],
      'f03-10': [0, 45, 0], 'f03-02': [0, 22, 0], 'f03-12': [0, 0, 0], 'f03-14': [0, -40, 70], 'f01-17': [0, 135, 0] };
    function exVec(u) { var v = EXP[u.part] || EXV[u.sys] || [0, 0, 0]; return v; }
    var GROUPS = null;
    // implosión (armar por etapas): cada sistema vuelve a su sitio por turnos, acelerando hacia dentro.
    // El ORDEN es ILUSTRATIVO (de dentro hacia fuera), no el orden de montaje del manual de servicio.
    var IMPL_ORDER = ['cigueñal', 'piston', 'bloque', 'caja', 'aceite', 'embrague', 'culata', 'distribucion', 'generador', 'arranque', 'refrigeracion', 'admision', 'escape'];
    var IMPL_STEP = 0.32, IMPL_DUR = 0.6, impl = null;   // impl: { s: segundos transcurridos, order: etapas presentes }
    function exK(key) {
      if (!impl) return expl;
      var i = impl.order.indexOf(key); if (i < 0) i = impl.order.length - 1;
      var l = Math.max(0, Math.min(1, (impl.s - i * IMPL_STEP) / IMPL_DUR));
      return 1 - l * l * l;   // empieza despacio y entra rápido: efecto de implosión
    }
    function applyExplode() {
      if (!GROUPS) GROUPS = [[crank, 'cigueñal', 'cigueñal'], [P.bal, 'f03-14', 'cigueñal'], [P.clutch, 'embrague', 'embrague'], [P.mainG, 'caja', 'caja'], [P.driveG, 'caja', 'caja']].concat(P.cams.map(function (g) { return [g, 'distribucion', 'distribucion']; }));
      GROUPS.forEach(function (gp, gi) {
        var g = gp[0]; if (!g.userData.base) g.userData.base = g.position.clone();
        var v = EXP[gp[1]] || EXV[gp[1]] || [0, 0, 0], k = gd ? gdK('G' + gi) : exK(gp[2]);
        g.position.set(g.userData.base.x + v[0] * k, g.userData.base.y + v[1] * k, g.userData.base.z + v[2] * k);
      });
      meshes.forEach(function (m) {
        if ((m.parent !== scene && m.parent !== TG) || /^f03-1[02]$|^f03-02$/.test(m.userData.part)) return;   // pistones y bielas los mueve pose()
        if (!m.userData.base) m.userData.base = m.position.clone();
        var v = exVec(m.userData), k = gd ? gdK('P:' + m.userData.part) : exK(m.userData.sys);
        m.position.set(m.userData.base.x + v[0] * k, m.userData.base.y + v[1] * k, m.userData.base.z + v[2] * k);
      });
      Object.keys(P.flows).forEach(function (k) { if (expl > 0.02) P.flows[k].liq.mesh.visible = false; });
    }
    function pose(phi) {
      var a = rad(R1.wrap(phi, 360));
      P.crank.rotation.x = a + TILT;
      P.bal.rotation.x = -a;
      P.cams.forEach(function (g) { g.rotation.x = a / 2; });
      P.cyl.forEach(function (o) {
        var al = K.local(phi, o.c) % 360, th = rad(al);
        var py = K.R * Math.cos(th), pz = K.R * Math.sin(th);
        var pinY = py + Math.sqrt(K.L * K.L - pz * pz);
        var kp = gd ? gdK('piston') : exK('piston');
        o.pis.position.set(o.x, pinY + (o.pisOff == null ? 12 : o.pisOff) + 45 * kp, 0);
        o.rod.position.set(o.x, (py + pinY) / 2 + 45 * kp, pz / 2);   // al despiezar, biela y pistón suben juntos (no se separan en el bulón)
        o.rod.rotation.x = -Math.asin(pz / K.L);
      });
      // flujos de aceite y refrigerante (velocidad ligada al reloj del cigüeñal)
      // velocidad: sigue al reloj del cigüeñal y crece con las rpm elegidas (proporción ILUSTRATIVA)
      var dT = R1.clock.total - (P.lastTotal == null ? R1.clock.total : P.lastTotal); P.lastTotal = R1.clock.total;
      var rpmF = Math.max(0.2, Math.min(2.4, (R1.trans ? R1.trans.rpm : 6000) / 6000));
      Object.keys(P.flows).forEach(function (k) {
        var f = P.flows[k]; f.off = ((f.off || 0) + dT / 720 * 0.5 * f.len * rpmF) % f.len;
        f.liq.set(f.off, 1, f.on && expl < 0.02 && k !== 'aire');   // el aire se dibuja con partículas, al ritmo de cada cilindro
      });
      fxPose(phi);
      ['f07-13', 'f07-14'].forEach(function (k) { P[k].rotation.y = a * 3; });
      if (P.chain) {
        var dm = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), N = P.chain.count;
        var adv = (R1.clock.total / 360) * 2 * Math.PI * 18 / P.chainLen; // avance: radio del piñón del cigüeñal (18) × ángulo girado
        for (var i = 0; i < N; i++) {
          var u = (((i / N + adv) % 1) + 1) % 1, pt = chainCurve.getPointAt(u), tg = chainCurve.getTangentAt(u);
          q.setFromUnitVectors(up, tg); dm.compose(pt, q, new THREE.Vector3(1, 1, 1)); P.chain.setMatrixAt(i, dm);
        }
        P.chain.instanceMatrix.needsUpdate = true;
      }
      // embrague y caja según la marcha y la maneta (estado compartido R1.trans)
      var Tr = R1.trans, engaged = Tr.clutch < 0.5, tot = R1.clock.total, aBas = rad(R1.wrap(tot / Tr.PRIMARY, 360));
      // la campana engrana con el cigüeñal (67/41): gira al revés y más lenta
      P.clutch.rotation.x = -aBas; P.pplate.position.x = 30 + 10 * Tr.clutch;
      P.mainG.rotation.x = engaged ? -aBas : 0;
      P.driveG.rotation.x = engaged && Tr.gear > 0 ? rad(R1.wrap(tot / Tr.PRIMARY / Tr.ratio(Tr.gear), 360)) : 0;
      P.drum.rotation.x = rad([1, 0, 2, 3, 4, 5, 6].indexOf(Tr.gear) * 50);
      Object.keys(P.gearMeshes).forEach(function (g) { P.gearMeshes[g].forEach(function (m) { m.material.emissive = new THREE.Color(+g === Tr.gear ? 0x7a3a00 : 0x000000); }); });
      if (expl > 0 || explWas) { applyExplode(); explWas = expl > 0; }
      if (rm) rmApply();
      need = true;
    }
    var explWas = false;
    R1.clock.on(function (phi) { if (active) pose(phi); });
    R1.trans.on(function () { if (active) pose(R1.clock.phi); });
    controls.addEventListener('change', function () { need = true; });
    var lastFrame = 0, frameSum = 0, frameN = 0, slowDismissed = false;
    function loop() {
      requestAnimationFrame(loop);
      if (!active) return;
      if (controls.enableDamping) controls.update();
      if (need) {
        var t0 = performance.now(), sk = FX.expl && expl < 0.02 && R1.clock.playing && !R1.reduceMotion ? shake(R1.clock.phi) : 0, so = null;
        if (sk > 0.01) { var tt = performance.now() / 1000; so = new THREE.Vector3(Math.sin(tt * 97) * sk * 0.9, Math.cos(tt * 83) * sk * 0.9, 0).applyQuaternion(camera.quaternion); camera.position.add(so); }
        if (post && wantPost()) post.render(); else renderer.render(scene, camera);
        if (so) camera.position.sub(so);
        need = false;
        if (gfx === 'detail' && modelsState === 'ready' && !slowDismissed) {
          var now = performance.now(), dt = now - (lastFrame || now); lastFrame = now;
          if (dt > 0 && dt < 1000) { frameSum += dt; frameN++; }
          if (frameN >= 90) { if (frameSum / frameN > 55 && slowHint) slowHint.hidden = false; frameSum = 0; frameN = 0; }
        }
      }
    }

    // ---------- selección
    var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), down = null, xray = true, hiSys = null, hiParts = null, iso = null;   // iso: ver solo una pieza o un sistema
    function paint() {
      if (typeof hovSaved !== 'undefined') { hovSaved = []; hovPart = null; }
      xray = shellMode === 'xray';
      meshes.forEach(function (m) {
        var u = m.userData, on = hiParts ? hiParts[u.part] : (hiSys ? u.sys === hiSys : true);
        var mt = mode === 'real' ? u.mReal : u.mSys; m.material = mt;
        mt.color.copy(mode === 'real' ? u.baseReal : u.baseSys);
        if (!on) mt.color.lerp(new THREE.Color(0x8a939c).convertSRGBToLinear(), 0.7);
        mt.emissive = new THREE.Color(on && (hiSys || hiParts) ? 0x2a3550 : 0x000000);
        var trans = u.shell && shellMode === 'xray';
        var baseOp = mode === 'real' && u.opReal < 1 ? u.opReal : 1;
        mt.opacity = trans ? (on && (hiSys || hiParts) ? 0.38 : 0.18) : baseOp;
        mt.transparent = trans || baseOp < 1; mt.depthWrite = !trans;
        mt.clippingPlanes = CUT.on ? [CUT.plane] : (u.shell && shellMode === 'corte' ? [clipPlane] : null);
        mt.side = CUT.on || (u.shell && shellMode === 'corte') ? THREE.DoubleSide : (mt === u.mReal && u.part === 'f04-03' ? THREE.DoubleSide : THREE.FrontSide);
        if (CUT.on && trans) { mt.opacity = baseOp; mt.transparent = baseOp < 1; mt.depthWrite = true; }   // en el corte, las carcasas se ven macizas
        mt.clipShadows = true;
        mt.vertexColors = !!(m.geometry.attributes && m.geometry.attributes.color);   // oclusión horneada en Blender
        m.castShadow = !mt.transparent; m.receiveShadow = true;
        var det = gfx === 'detail' && modelsState === 'ready';
        m.visible = (det ? !u.retired : !u.detailOnly) && !(u.front && shellMode === 'corte') && !(u.closedOnly && shellMode === 'corte') && !u.seqHidden && (!iso || (iso.part ? u.part === iso.part : u.sys === iso.sys));
        mt.needsUpdate = true;
      });
      need = true;
    }
    function shownInMode(m) { var det = gfx === 'detail' && modelsState === 'ready'; return det ? !m.userData.retired : !m.userData.detailOnly; }
    function pickable() { return meshes.filter(function (m) { return m.visible && !(xray && m.userData.shell); }); }
    function firstHit(hits) { for (var i = 0; i < hits.length; i++) { var o = hits[i].object; if (!(o.userData.shell && shellMode === 'corte' && hits[i].point.z > CLIPZ)) return hits[i]; } return null; }
    var card = R1.h('div', { class: 'map-card', hidden: '' }); host.appendChild(card);
    var touchUI = window.matchMedia('(pointer:coarse)').matches;
    var hint = R1.h('div', { class: 'map-hint' }, touchUI ? 'Arrastra para girar · pellizca para acercar · toca una pieza · toca dos veces para desarmarla' : 'Arrastra para girar · Ctrl + rueda para acercar · clic en una pieza · doble clic para desarmarla'); host.appendChild(hint);
    // la cámara vuela suavemente hacia unas mallas (sin cambiar el ángulo de vista)
    function flyTo(ms, k) {
      if (!ms.length) return;
      var b = new THREE.Box3(); ms.forEach(function (m) { b.expandByObject(m); });
      var c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y, sz.z);
      var dir = camera.position.clone().sub(controls.target).normalize();
      var dist = Math.min(controls.maxDistance, Math.max(controls.minDistance, (r * (k || 2.2) + 170) * Math.max(1, 1.2 / camera.aspect)));
      R1.map3d.view(c.clone().add(dir.multiplyScalar(dist)).toArray(), c.toArray());
    }
    function setIso(v) { iso = v; paint(); if (R1.map3d && R1.map3d.onIso) R1.map3d.onIso(iso); }
    function showCard(sys, part) {
      hiSys = sys; hiParts = null; paint();
      var p = R1.part(part), name = p ? p.nombre : part;
      card.hidden = false;
      card.innerHTML = '<h3>' + R1.esc(name) + '</h3><p class="small" style="margin:2px 0 8px">' + R1.esc(R1.SYS[sys]) + '</p>' +
        '<div class="bar" style="margin:0"><button class="btn sm" type="button" data-a="solo" aria-pressed="' + (iso && iso.part === part ? 'true' : 'false') + '">Solo esta pieza</button>' +
        '<button class="btn sm" type="button" data-a="sys" aria-pressed="' + (iso && iso.sys === sys ? 'true' : 'false') + '">Solo su sistema</button>' +
        (iso ? '<button class="btn sm" type="button" data-a="all">Mostrar todo</button>' : '') +
        '<button class="btn sm" type="button" data-a="rm">Quitar y poner</button><button class="btn primary sm" type="button" data-a="corte">Corte 2D</button><button class="btn sm" type="button" data-a="x" aria-label="Cerrar">✕</button></div>';
      card.querySelector('[data-a="corte"]').onclick = function () { R1.showView(SYS_VIEW[sys]); };
      card.querySelector('[data-a="rm"]').onclick = function () { rmOpen(part); };
      card.querySelector('[data-a="solo"]').onclick = function () { setIso(iso && iso.part === part ? null : { part: part }); showCard(sys, part); flyTo(meshes.filter(function (m) { return m.userData.part === part && m.visible; }), 1.8); };
      card.querySelector('[data-a="sys"]').onclick = function () { setIso(iso && iso.sys === sys ? null : { sys: sys }); showCard(sys, part); flyTo(meshes.filter(function (m) { return m.userData.sys === sys && m.visible; }), 1.1); };
      var all = card.querySelector('[data-a="all"]'); if (all) all.onclick = function () { setIso(null); showCard(sys, part); };
      card.querySelector('[data-a="x"]').onclick = function () { card.hidden = true; hiSys = null; paint(); };
      R1.openFicha(part);
    }
    renderer.domElement.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; tip.hidden = true; if (typeof setHover === 'function') setHover(null); });
    // nombre de la pieza al pasar el cursor (solo ratón; en pantallas táctiles se usa el toque)
    var tip = R1.h('div', { class: 'map-tip', role: 'tooltip' }); tip.hidden = true; host.appendChild(tip);
    var lastMove = 0;
    // brillo suave en todas las mallas de la pieza bajo el cursor (se guarda y se devuelve el brillo que tenían)
    var hovPart = null, hovSaved = [];
    function setHover(part) {
      if (part === hovPart) return;
      hovSaved.forEach(function (x) { x[0].emissive.copy(x[1]); }); hovSaved = [];
      hovPart = part;
      if (part) meshes.forEach(function (m) {
        if (m.userData.part !== part || !m.visible) return;
        var mt = m.material; if (!mt.emissive) return;
        hovSaved.push([mt, mt.emissive.clone()]); mt.emissive.setRGB(0.10, 0.24, 0.55);
      });
      need = true;
    }
    renderer.domElement.addEventListener('pointerleave', function () { tip.hidden = true; setHover(null); });
    renderer.domElement.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons) { tip.hidden = true; return; }
      var now = performance.now(); if (now - lastMove < 60) return; lastMove = now;
      var r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var hit = firstHit(ray.intersectObjects(pickable(), false));
      if (!hit) { tip.hidden = true; renderer.domElement.style.cursor = ''; setHover(null); return; }
      var u = hit.object.userData, p = R1.part(u.part); setHover(u.part);
      tip.innerHTML = '<b>' + R1.esc(p ? p.nombre : u.part) + '</b><span>' + R1.esc(R1.SYS[u.sys] || '') + '</span>';
      tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 220) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px';
      tip.hidden = false; renderer.domElement.style.cursor = 'pointer';
    });
    renderer.domElement.addEventListener('pointerleave', function () { tip.hidden = true; });
    renderer.domElement.addEventListener('pointerup', function (e) {
      if (rm) return;   // mientras se quita una pieza, los clics no abren otra tarjeta
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      var r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var hit = firstHit(ray.intersectObjects(pickable(), false));
      if (!hit && xray) hit = firstHit(ray.intersectObjects(shells, false));
      if (gd) { if (hit) gdTap(unitOf(hit.object)); return; }
      if (hit) { var hp = hit.object.userData.part; showCard(hit.object.userData.sys, hp); flyTo(meshes.filter(function (m) { return m.userData.part === hp && m.visible; })); }
    });
    // doble toque en pantallas táctiles (no todos los navegadores móviles generan dblclick)
    var lastTap = null, dblGuard = 0;
    renderer.domElement.addEventListener('pointerup', function (e) {
      if (e.pointerType !== 'touch' || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
      var now = performance.now();
      if (lastTap && now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
        lastTap = null; renderer.domElement.dispatchEvent(new MouseEvent('dblclick', { clientX: e.clientX, clientY: e.clientY, bubbles: true }));
      } else lastTap = { t: now, x: e.clientX, y: e.clientY };
    });
    renderer.domElement.addEventListener('dblclick', function (e) {
      if (gd) return;
      if (performance.now() - dblGuard < 450) return; dblGuard = performance.now();
      var r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var hit = firstHit(ray.intersectObjects(pickable(), false));
      if (!hit && xray) hit = firstHit(ray.intersectObjects(shells, false));
      if (hit && rm && hit.object.userData.part === rm.part) { e.preventDefault(); return; }   // los toques ya los maneja la guía
      if (hit) { e.preventDefault(); rmOpen(hit.object.userData.part); }
    });
    // teclado: flechas giran, +/- acercan
    host.addEventListener('keydown', function (e) {
      var off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off), used = true;
      if (e.key === 'ArrowLeft') sph.theta -= 0.12; else if (e.key === 'ArrowRight') sph.theta += 0.12;
      else if (e.key === 'ArrowUp') sph.phi = Math.max(0.15, sph.phi - 0.1); else if (e.key === 'ArrowDown') sph.phi = Math.min(Math.PI - 0.15, sph.phi + 0.1);
      else if (e.key === '+' || e.key === '=') sph.radius = Math.max(controls.minDistance, sph.radius * 0.88);
      else if (e.key === '-') sph.radius = Math.min(controls.maxDistance, sph.radius * 1.12);
      else used = false;
      if (used) { e.preventDefault(); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); controls.update(); need = true; }
    });

    // ---------- leyenda de sistemas
    var lg = R1.$('#mapLegend');
    ['cigueñal', 'culata', 'distribucion', 'bloque', 'aceite', 'refrigeracion', 'embrague', 'caja', 'admision', 'escape', 'arranque', 'generador'].forEach(function (s) {
      var b = R1.h('button', { class: 'chip', type: 'button', 'data-sys': s }, '<span class="sw" style="background:var(--sys-' + s + ')"></span>' + R1.esc(R1.SYS[s]));
      b.addEventListener('click', function () {
        var first = meshes.filter(function (m) { return m.userData.sys === s; })[0];
        showCard(s, first.userData.part);
      });
      lg.appendChild(b);
    });
    var flowBtn = {};
    var fctl = R1.h('div', { class: 'flow-ctl', hidden: '' },
      '<label>Régimen <input type="range" min="1000" max="14000" step="250" data-frpm aria-label="Régimen del motor en rpm"> <output data-frpmo></output></label>' +
      '<label data-ftw>Temperatura del motor <input type="range" min="20" max="110" step="1" data-ftemp aria-label="Temperatura del refrigerante en grados"> <output data-ftempo></output></label>' +
      '<span class="small">Más rpm: el aceite y el agua corren más rápido (proporción ilustrativa). El termostato abre a 71–85 °C (manual de servicio 2015).</span>');
    var frpm = fctl.querySelector('[data-frpm]'), ftemp = fctl.querySelector('[data-ftemp]');
    function syncFctl() {
      var rpm = R1.trans ? R1.trans.rpm : 6000, T = R1.coolTemp == null ? 85 : R1.coolTemp;
      frpm.value = rpm; fctl.querySelector('[data-frpmo]').textContent = rpm.toLocaleString('es') + ' rpm';
      ftemp.value = T; fctl.querySelector('[data-ftempo]').textContent = T + ' °C' + (T < 71 ? ' · termostato cerrado' : T < 85 ? ' · termostato abriéndose' : ' · termostato abierto');
      var any = Object.keys(P.flows).some(function (k) { return P.flows[k].on; }); fctl.hidden = !any;
      fctl.querySelector('[data-ftw]').hidden = !P.flows.refrigeracion.on;
    }
    frpm.addEventListener('input', function () { if (R1.trans) R1.trans.set('rpm', +frpm.value); syncFctl(); });
    ftemp.addEventListener('input', function () { R1.coolTemp = +ftemp.value; syncFctl(); pose(R1.clock.phi); });
    if (R1.trans) R1.trans.on(function () { if (!fctl.hidden) syncFctl(); });
    function setFlow(k, on) { var fl = P.flows[k]; if (!fl) return; fl.on = on; flowBtn[k].setAttribute('aria-pressed', on ? 'true' : 'false'); syncFctl(); pose(R1.clock.phi); }
    [['aceite', '🛢️ Aceite'], ['refrigeracion', '💧 Agua (refrigerante)'], ['aire', '🌬️ Aire']].forEach(function (f) {
      var b = R1.h('button', { class: 'chip', type: 'button', 'aria-pressed': 'false' }, f[1]); flowBtn[f[0]] = b;
      b.addEventListener('click', function () { setFlow(f[0], !P.flows[f[0]].on); });
      lg.appendChild(b);
    });
    lg.appendChild(fctl);
    var fxb = R1.h('button', { class: 'chip fx-chip', type: 'button', 'aria-pressed': 'false' }, '💥 Explosiones');
    var smb = R1.h('button', { class: 'chip fx-chip', type: 'button', 'aria-pressed': 'false' }, '💨 Humo');
    function setPart(kind, on) {
      FX[kind] = on; (kind === 'expl' ? fxb : smb).setAttribute('aria-pressed', on ? 'true' : 'false'); FX.on = FX.expl || FX.smk;
      if (on && kind === 'expl' && shellMode === 'cerrado') { shellMode = 'corte'; xb.textContent = SHM[shellMode]; paint(); }
      if (on && !R1.clock.playing && !R1.reduceMotion) R1.setPlaying(true);
      pose(R1.clock.phi);
    }
    function setFx(on, flows) {
      if (flows !== false) { setFlow('aceite', on); setFlow('refrigeracion', on); }
      setPart('smk', on); setPart('expl', on);
    }
    fxb.addEventListener('click', function () { setPart('expl', !FX.expl); });
    smb.addEventListener('click', function () { setPart('smk', !FX.smk); });
    lg.appendChild(fxb); lg.appendChild(smb);
    // sonido: un golpe sintetizado cada vez que un cilindro empieza su combustión, al ritmo del 3D (ILUSTRATIVO)
    var sndb = R1.h('button', { class: 'chip', type: 'button', 'aria-pressed': 'false', title: 'Sonido sintetizado, no una grabación' }, '🔊 Sonido de cada explosión');
    var sndOn = false, prevLoc = {};
    // botón de sonido sobre el motor (a mano también en el teléfono): enciende las explosiones con su sonido
    var sndq = R1.h('button', { class: 'snd-open', type: 'button', 'aria-pressed': 'false', title: 'Explosiones con sonido', 'aria-label': 'Explosiones con sonido (sintetizado)' },
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>');
    host.appendChild(sndq);
    function setSnd(on) {
      sndOn = on; prevLoc = {};
      [sndb, sndq].forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (on) {
        if (R1.enginePulse) R1.enginePulse(0.0001);   // el navegador solo deja sonar después de un toque: se prepara aquí
        if (!FX.expl) setPart('expl', true);
        if (!R1.clock.playing && !R1.reduceMotion) R1.setPlaying(true);
        if (R1.toast) R1.toast('Sonido sintetizado (no es una grabación): una explosión por cilindro, en el orden 1-3-2-4 del manual de servicio. En el iPhone, sube el volumen.');
      }
    }
    sndb.addEventListener('click', function () { setSnd(!sndOn); });
    sndq.addEventListener('click', function () { setSnd(!sndOn); });
    lg.appendChild(sndb);
    // corte en vivo (en la pestaña Efectos)
    var cutb = R1.h('button', { class: 'chip fx-chip', type: 'button', 'aria-pressed': 'false' }, '✂️ Corte en vivo');
    var cutc = R1.h('div', { class: 'flow-ctl', hidden: '' }, '<label>Plano del corte <input type="range" min="-60" max="70" step="1" value="0" data-cutd aria-label="Posición del plano de corte en milímetros"> <output data-cuto>0 mm</output></label>' +
      '<span class="small">0 mm = justo por el eje de los cilindros. Se quita la mitad delantera de todo el motor; las caras cortadas van rayadas en rojo. Formas ilustrativas.</span>');
    function setCut(on) {
      CUT.on = on; CUT.u.value = on ? 1 : 0; cutb.setAttribute('aria-pressed', on ? 'true' : 'false'); cutc.hidden = !on;
      meshes.forEach(function (m) { [m.userData.mReal, m.userData.mSys].forEach(function (mt) { if (mt) mt.needsUpdate = true; }); });
      if (on && !R1.clock.playing && !R1.reduceMotion) R1.setPlaying(true);
      paint(); pose(R1.clock.phi);
    }
    cutb.addEventListener('click', function () { setCut(!CUT.on); });
    cutc.querySelector('[data-cutd]').addEventListener('input', function (e) { CUT.d = +e.target.value; CUT.plane.constant = CUT.d; cutc.querySelector('[data-cuto]').textContent = CUT.d + ' mm'; need = true; });
    lg.appendChild(cutb); lg.appendChild(cutc);
    R1.clock.on(function (phi) {
      if (!sndOn || !active || !R1.clock.playing) { prevLoc = {}; return; }
      [1, 2, 3, 4].forEach(function (c) {
        var a = K.local(phi, c), p = prevLoc[c];
        if (p != null && p > 540 && a < 180 && R1.enginePulse) R1.enginePulse(0.75, c);   // pasó por 0°: empieza la combustión de ese cilindro
        prevLoc[c] = a;
      });
    });
    var gb = R1.h('button', { class: 'chip', type: 'button' }, '');
    // aviso de carga sobre el 3D (barra indeterminada: abriendo con doble clic el navegador no informa del progreso)
    var loadPill = R1.h('div', { class: 'load-pill', role: 'status', 'aria-live': 'polite' }, '<span>Cargando piezas detalladas (unos 10 MB)… mientras tanto ves las formas simples</span><i></i>');
    loadPill.hidden = true; host.appendChild(loadPill);
    function setGfxLabel() {
      if (loadPill) loadPill.hidden = !(gfx === 'detail' && modelsState === 'loading');
      gb.textContent = gfx === 'simple' ? 'Gráficos: simples' : (modelsState === 'loading' ? 'Gráficos: cargando…' : (modelsState === 'failed' ? 'Gráficos: detallados (no cargaron)' : 'Gráficos: detallados'));
      gb.setAttribute('aria-pressed', gfx === 'detail' ? 'true' : 'false');
    }
    // aplica el modo: geometrías detalladas o simples, posición de los pistones y resolución
    function applyGfx() {
      var det = gfx === 'detail' && modelsState === 'ready';
      meshes.forEach(function (m) {
        var v = det ? m.userData.detail : m.userData.simple; if (!v) return;
        m.geometry = v.geo; m.rotation.copy(v.rot); m.scale.copy(v.scale);
      });
      P.cyl.forEach(function (o) { o.pisOff = det && o.pis.userData.detail ? 0 : null; });
      renderer.setPixelRatio(pixelRatio()); resize();
      renderer.shadowMap.enabled = gfx !== 'simple';
      if (gfx === 'detail') loadPost();
      setGfxLabel(); paint(); pose(R1.clock.phi); placeGround();
    }
    // el suelo de las sombras, justo debajo de la pieza más baja
    function placeGround() {
      var b = new THREE.Box3();
      meshes.forEach(function (m) { if (m.visible && !m.userData.shell) b.expandByObject(m); });
      if (!b.isEmpty()) ground.position.y = b.min.y - 2;
      need = true;
    }
    function setGfx(v) {
      gfx = v; try { localStorage.setItem('r1.gfx', v); } catch (e) { /* nada */ }
      slowHint.hidden = true;
      if (v === 'detail' && modelsState !== 'ready') loadModels();
      applyGfx();
    }
    gb.addEventListener('click', function () { setGfx(gfx === 'detail' ? 'simple' : 'detail'); });
    lg.appendChild(gb);
    // aviso si en modo detallado el 3D va lento
    var slowHint = R1.h('div', { class: 'map-card', role: 'status' }); slowHint.hidden = true;
    slowHint.innerHTML = '<p style="margin:0 0 8px">El 3D va lento en este equipo.</p><div class="bar" style="margin:0"><button class="btn primary sm" type="button" data-s>Usar gráficos simples</button><button class="btn sm" type="button" data-x>Seguir así</button></div>';
    host.appendChild(slowHint);
    slowHint.querySelector('[data-s]').onclick = function () { setGfx('simple'); };
    slowHint.querySelector('[data-x]').onclick = function () { slowHint.hidden = true; slowDismissed = true; };
    // ---------- orden de apriete interactivo (manual de sujeciones y torques: procedimientos P-1, P-4 y P-6)
    var SEQ = {
      culata: { titulo: 'Pernos de culata M9 × 10 (P-1)', fuente: 'Manual de torques, tabla pág. 2-18 y lámina 2-21', part: 'f01-17',
        aviso: 'Orden de los números según la lámina 2-21 (vista desde arriba, admisión detrás). La posición exacta de cada perno es aproximada.',
        // escape (delante, z = +62): 8 6 2 4 10 · admisión (detrás, z = −62): 9 3 1 5 7  (de izquierda a derecha, lado del cilindro 1 a la izquierda)
        pernos: (function () { var xs = [-180, -90, 0, 90, 180], top = [8, 6, 2, 4, 10], bot = [9, 3, 1, 5, 7], o = [];
          xs.forEach(function (x, i) { o.push({ n: top[i], p: [x, 214, 62] }); o.push({ n: bot[i], p: [x, 214, -62] }); }); return o; })(),
        pasos: ['Apretar todos a 10 Nm, en orden', 'Apretar todos a 25 Nm, en orden', 'Apretar todos a 45 Nm, en orden', 'Uno por uno: aflojar, apretar a 15 Nm y girar 160°'],
        extra: 'Aceite de motor en la rosca.', cam: [60, 660, 250], target: [0, 214, 0] },
      embrague: { titulo: 'Pernos de la tapa del embrague M6 × 10 (P-6)', fuente: 'Manual de torques, tabla pág. 2-19 y láminas 2-22/2-23', part: 'f17-21',
        aviso: 'Orden alrededor de la tapa según la lámina 2-23 (empieza arriba a la derecha y sigue en sentido horario). Posiciones aproximadas.',
        pernos: (function () { var o = []; for (var k = 0; k < 10; k++) { var a = k * Math.PI * 2 / 10; o.push({ p: [W / 2 + 46, -20 + 91 * Math.sin(a), -85 - 91 * Math.cos(a)], sx: -(-85 - 91 * Math.cos(a) + 85), sy: 91 * Math.sin(a) }); } return o; })(),
        pasos: ['Apretar todos a 6 Nm, en orden', 'Uno por uno: aflojar, apretar a 3,0 Nm y girar 90°'], cam: [W / 2 + 420, 40, -60], target: [W / 2 + 30, -20, -85] },
      alternador: { titulo: 'Pernos de la tapa del alternador M6 × 8 (P-4)', fuente: 'Manual de torques, tabla pág. 2-18 y lámina 2-22', part: 'f17-08',
        aviso: 'Orden alrededor de la tapa según la lámina 2-22 (empieza arriba a la derecha y sigue en sentido horario). Posiciones aproximadas.',
        pernos: (function () { var o = []; for (var k = 0; k < 8; k++) { var a = k * Math.PI * 2 / 8; o.push({ p: [-W / 2 - 22, 76 * Math.sin(a), -76 * Math.cos(a)], sx: -76 * Math.cos(a), sy: 76 * Math.sin(a) }); } return o; })(),
        pasos: ['Apretar todos a 6 Nm, en orden', 'Uno por uno: aflojar, apretar a 3,0 Nm y girar 90°'], cam: [-W / 2 - 420, 60, 40], target: [-W / 2, 0, 0] }
    };
    // numerar en sentido horario empezando arriba a la derecha (visto desde fuera de la tapa)
    ['embrague', 'alternador'].forEach(function (k) {
      var ps = SEQ[k].pernos; ps.forEach(function (b) { var ang = Math.atan2(b.sx, b.sy); if (ang < 0.15) ang += Math.PI * 2; b.ang = ang; });
      ps.sort(function (a, b) { return a.ang - b.ang; }); ps.forEach(function (b, i) { b.n = i + 1; });
    });
    function numSprite(n) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(32, 32, 28, 0, Math.PI * 2); x.fill(); x.lineWidth = 5; x.strokeStyle = '#1c4ed8'; x.stroke();
      x.fillStyle = '#142030'; x.font = 'bold 30px Segoe UI, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 32, 34);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); sp.scale.set(22, 22, 1); sp.renderOrder = 10; return sp;
    }
    var seqState = null, seqGroup = new THREE.Group(); scene.add(seqGroup);
    var seqPanel = R1.h('div', { class: 'map-card seq-card', role: 'region', 'aria-label': 'Orden de apriete' }); seqPanel.hidden = true; host.appendChild(seqPanel);
    function seqDraw() {
      var S = SEQ[seqState.k], tot = S.pernos.length, st = seqState;
      S.pernos.forEach(function (b) {
        var done = st.paso > 0 || (st.paso === 0 && b.n < st.n), cur = b.n === st.n;
        b.mk.material.color.set(cur ? 0xf08a24 : (done || st.fin ? 0x1f9d55 : 0x9aa6b2)); b.mk.scale.setScalar(cur ? 1.6 : 1);
      });
      var last = st.paso === S.pasos.length - 1 && st.n === tot;
      seqPanel.innerHTML = '<h3>' + R1.esc(S.titulo) + '</h3>' +
        (st.fin ? '<p><b>¡Listo!</b> Todos los pasos completados.</p>' : '<p class="seq-step">Paso ' + (st.paso + 1) + ' de ' + S.pasos.length + ': <b>' + R1.esc(S.pasos[st.paso]) + '</b></p><p>Perno <b>' + st.n + '</b> de ' + tot + '</p>') +
        (S.extra ? '<p class="small" style="margin:0 0 6px">' + R1.esc(S.extra) + '</p>' : '') +
        '<div class="bar" style="margin:0 0 6px"><button class="btn sm" type="button" data-q="prev">◀ Anterior</button><button class="btn primary sm" type="button" data-q="next">' + (st.fin ? 'Reiniciar' : (last ? 'Terminar' : 'Siguiente ▶')) + '</button><button class="btn sm" type="button" data-q="x">Cerrar</button></div>' +
        '<p class="warnbox" style="margin:0 0 4px">⚠ Verifica siempre en el manual de servicio antes de apretar.</p>' +
        '<p class="small" style="margin:0">' + R1.esc(S.aviso) + ' Fuente: ' + R1.esc(S.fuente) + '.</p>';
      seqPanel.querySelector('[data-q="next"]').onclick = function () { seqMove(1); };
      seqPanel.querySelector('[data-q="prev"]').onclick = function () { seqMove(-1); };
      seqPanel.querySelector('[data-q="x"]').onclick = seqClose;
      need = true;
    }
    function seqMove(d) {
      var S = SEQ[seqState.k], tot = S.pernos.length, st = seqState;
      if (st.fin) { st.fin = false; st.paso = 0; st.n = 1; return seqDraw(); }
      st.n += d;
      if (st.n > tot) { if (st.paso < S.pasos.length - 1) { st.paso++; st.n = 1; } else { st.n = tot; st.fin = true; } }
      if (st.n < 1) { if (st.paso > 0) { st.paso--; st.n = tot; } else st.n = 1; }
      seqDraw();
    }
    function seqClose() {
      seqPanel.hidden = true; seqGroup.clear(); seqState = null; meshes.forEach(function (m) { m.userData.seqHidden = false; }); cv.visible = true; R1.map3d.clear(); paint();
    }
    function seqOpen(k) {
      var S = SEQ[k]; seqGroup.clear(); card.hidden = true;
      if (k === 'culata') { shellMode = 'cerrado'; xb.textContent = SHM[shellMode]; }
      else { shellMode = 'cerrado'; xb.textContent = SHM[shellMode]; }
      if (k === 'culata') meshes.forEach(function (m) { if (m.userData.sys === 'admision') m.userData.seqHidden = true; });
      paint(); if (k === 'culata') cv.visible = false;
      (k === 'culata' ? TG : scene).add(seqGroup);
      S.pernos.forEach(function (b) {
        var mk = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9aa6b2, depthTest: false })); mk.renderOrder = 9;
        mk.position.fromArray(b.p); seqGroup.add(mk); b.mk = mk;
        var sp = numSprite(b.n); sp.position.fromArray(b.p); sp.position.y += 16; seqGroup.add(sp);
      });
      seqState = { k: k, paso: 0, n: 1, fin: false };
      var tgt = S.target; if (k === 'culata') { var tv = tiltPt(new THREE.Vector3().fromArray(S.target), 1); tgt = tv.toArray(); }
      seqPanel.hidden = false; R1.map3d.view(S.cam, tgt); seqDraw();
    }
    // ---------- quitar y poner una pieza (doble clic): GUÍA POR PASOS que hace el usuario (tocar, arrastrar),
    // con «Hazlo por mí» en cada paso y «Reproducir todo».
    // La dirección y la distancia de salida son ILUSTRATIVAS (salen del despiece por sistemas o del centro del motor);
    // el orden real de desmontaje y lo que hay que quitar antes están en el manual de servicio. Los pares sí vienen del manual.
    var rm = null;
    var rmPanel = R1.h('div', { class: 'map-card rm-card', role: 'region', 'aria-label': 'Quitar y poner la pieza' }); rmPanel.hidden = true; host.appendChild(rmPanel);
    var rmArrow = null, rmGhosts = [];
    var ghostMat = new THREE.MeshBasicMaterial({ color: 0xf08a24, transparent: true, opacity: 0.22, depthWrite: false, wireframe: false });
    function ease(t) { return t * t * (3 - 2 * t); }
    function rmApply() {
      var t = rm.t, e = rm.goingIn ? 1 - Math.pow(1 - t, 3) : ease(t);
      if (rm.goingIn && t < 0.06) e -= Math.sin(t / 0.06 * Math.PI) * 0.012;   // pequeño rebote al encajar
      // al empezar a salir (y al terminar de entrar) la pieza "se suelta" con un pequeño temblor
      var sh = t > 0 && t < 0.14 ? Math.sin(t * 140) * 3 * (1 - t / 0.14) : 0;
      rm.items.forEach(function (it) { it.m.position.copy(it.base).addScaledVector(it.dir, rm.dist * e + sh); });
      rmGhosts.forEach(function (g) { g.visible = rm.t > 0.03; });
      if (rmArrow) rmArrow.visible = rm.t < 0.97 && (rm.stage === 'sacar' || rm.stage === 'poner');
      need = true;
    }
    // tornillos de la pieza (solo las tapas con orden de apriete en el manual de torques: P-1, P-4 y P-6).
    // Para quitar no hay orden en el manual de torques: se quitan en cualquier orden.
    // Para poner, se tocan en el ORDEN DE APRIETE del manual. Posiciones aproximadas.
    var BOLT_OF = { 'f17-12': 'embrague', 'f17-01': 'alternador', 'f01-01': 'culata' };
    var boltGeo = null, boltMat = null, boltHi = null;
    function boltsMake(k, dirW) {
      var S = SEQ[k]; if (!S) return null;
      if (!boltGeo) {
        var head = new THREE.CylinderGeometry(6.5, 6.5, 5, 6); head.translate(0, 2.5, 0);
        var shank = new THREE.CylinderGeometry(3.2, 3.2, 26, 10); shank.translate(0, -13, 0);
        boltGeo = [head, shank];
        boltMat = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.85, roughness: 0.32 });
        boltHi = new THREE.MeshStandardMaterial({ color: 0xffb347, metalness: 0.4, roughness: 0.4, emissive: 0x7a3a00 });
      }
      var par = k === 'culata' ? TG : scene;
      var axis = dirW.clone(); if (par !== scene) axis.applyQuaternion(par.quaternion.clone().invert());
      axis.normalize();
      var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
      var list = S.pernos.map(function (b) {
        var g = new THREE.Group(), bo = { n: b.n, p: 0 };
        boltGeo.forEach(function (geo) { var m = new THREE.Mesh(geo, boltMat); m.castShadow = false; m.userData.bolt = bo; g.add(m); });
        // zona de toque más grande que el tornillo (invisible), para que sea fácil acertar con el dedo
        var hit = new THREE.Mesh(new THREE.SphereGeometry(13, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.bolt = bo; g.add(hit);
        var base = new THREE.Vector3().fromArray(b.p).addScaledVector(axis, 2);
        g.position.copy(base); g.quaternion.copy(q); g.renderOrder = 6; par.add(g);
        var lab = numSprite(b.n); lab.scale.set(16, 16, 1); lab.visible = false; par.add(lab);
        bo.g = g; bo.lab = lab; bo.base = base; bo.hit = hit;
        return bo;
      });
      return { k: k, list: list, axis: axis, q: q, N: list.length, par: par, next: 1 };
    }
    // p: 0 = apretado en su sitio; 0,55 = flotando junto al agujero, listo para poner; 1 = fuera (se aparta y desaparece)
    function boltPose(b) {
      var B = rm.bolts, p = b.p, lift = p * 46 + (p > 0.6 ? (p - 0.6) * 420 : 0);
      b.g.position.copy(b.base).addScaledVector(B.axis, lift);
      b.g.quaternion.copy(B.q); b.g.rotateY(p * Math.PI * 6);   // gira como al desenroscar
      b.g.visible = p < 0.999;
      b.lab.visible = rm.stage === 'apretar' && b.p > 0.01 && b.g.visible;
      b.lab.position.copy(b.g.position).addScaledVector(B.axis, 18);
      var hi = (rm.stage === 'tornillos' && p < 0.01) || (rm.stage === 'apretar' && b.n === B.next && p > 0.01);
      b.g.children.forEach(function (m) { if (m !== b.hit) m.material = hi ? boltHi : boltMat; });
      need = true;
    }
    function boltAnim(b, to, ms, done) {
      var from = b.p, t0 = performance.now(), id = b.anim = {};
      if (R1.reduceMotion) { b.p = to; boltPose(b); if (done) done(); return; }
      (function st() {
        if (!rm || b.anim !== id) return;
        var k = Math.min(1, (performance.now() - t0) / ms); b.p = from + (to - from) * ease(k); boltPose(b);
        if (k < 1) requestAnimationFrame(st); else { b.anim = null; if (done) done(); }
      })();
    }
    function boltsLeft() { return rm.bolts.list.filter(function (b) { return b.p < 0.5; }).length; }
    function boltsClear() { if (!rm || !rm.bolts) return; rm.bolts.list.forEach(function (b) { b.anim = null; b.g.parent.remove(b.g); b.lab.parent.remove(b.lab); }); rm.bolts = null; }
    // ---- pasos de la guía
    function stagesOf() { return rm.bolts ? ['tornillos', 'sacar', 'poner', 'apretar', 'listo'] : ['sacar', 'poner', 'listo']; }
    var STAGE_LBL = { tornillos: 'Tornillos', sacar: 'Sacar', poner: 'Poner', apretar: 'Apretar', listo: 'Listo' };
    function setStage(s) {
      rm.doing = false;   // un paso nuevo siempre puede hacerse con «Hazlo por mí»
      rm.stage = s;
      if (s === 'apretar') {   // los tornillos vuelven y quedan flotando junto a su agujero, numerados
        rm.bolts.next = 1;
        rm.bolts.list.forEach(function (b) { b.p = 1; b.anim = null; boltAnim(b, 0.55, 700); });
      }
      if (rm.bolts) rm.bolts.list.forEach(boltPose);
      rmApply(); rmDraw();
    }
    function rmMsg(html) { var m = rmPanel.querySelector('.rm-say'); if (m) { m.innerHTML = html; m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); } }
    function rmAnim(to, done) {
      if (!rm) return; var from = rm.t, t0 = performance.now(), ms = (to < from ? 750 : 1100) * Math.abs(to - from) + 1;
      rm.goingIn = to < from;
      var id = rm.anim = {};
      if (R1.reduceMotion) { rm.t = to; rmApply(); rm.anim = null; rmArrived(); if (done) done(); return; }
      (function step() {
        if (!rm || rm.anim !== id) return;
        var k = Math.min(1, (performance.now() - t0) / ms); rm.t = from + (to - from) * k; rmApply();
        if (k < 1) requestAnimationFrame(step); else { rm.anim = null; rm.goingIn = false; rmArrived(); if (done) done(); }
      })();
    }
    // al llegar a un extremo
    function rmArrived() {
      if (rm.t >= 0.999 && rm.stage === 'sacar') return setStage('poner');
      if (rm.t <= 0.001 && rm.stage === 'poner') {
        // destello verde de "encajada"
        var saved = rm.items.map(function (it) { var mt = it.m.material; return [mt, mt.emissive ? mt.emissive.clone() : null]; });
        saved.forEach(function (x) { if (x[1]) x[0].emissive.setRGB(0.15, 0.75, 0.3); });
        rmGhosts.forEach(function (g) { g.visible = true; g.scale.multiplyScalar(1.06); });
        setTimeout(function () { rmGhosts.forEach(function (g) { g.scale.divideScalar(1.06); g.visible = false; }); need = true; }, 260);
        setTimeout(function () { saved.forEach(function (x) { if (x[1]) x[0].emissive.copy(x[1]); }); need = true; }, 650);
        return setStage(rm.bolts ? 'apretar' : 'listo');
      }
    }
    // tocar un tornillo
    function boltTap(b) {
      if (rm.stage === 'tornillos') {
        if (b.p > 0.01) return;
        boltAnim(b, 1, 650, function () { if (rm && rm.stage === 'tornillos' && !boltsLeft()) setStage('sacar'); else rmDraw(); });
      } else if (rm.stage === 'apretar') {
        if (b.p < 0.01) return;
        if (b.n !== rm.bolts.next) { rmMsg('Ese es el <b>n.º ' + b.n + '</b>. Sigue el orden de apriete: toca el <b>n.º ' + rm.bolts.next + '</b>.'); return; }
        rm.bolts.next++;
        rm.bolts.list.forEach(boltPose);
        boltAnim(b, 0, 450, function () { if (rm && rm.stage === 'apretar' && rm.bolts.next > rm.bolts.N) setStage('listo'); else rmDraw(); });
      } else if (rm.stage === 'sacar' || rm.stage === 'poner') {
        rmMsg('Los tornillos ya están ' + (rm.stage === 'sacar' ? 'fuera' : 'apartados') + '. Ahora ' + (rm.stage === 'sacar' ? 'saca' : 'pon') + ' la pieza.');
      }
    }
    // tocar la pieza (sin arrastrar)
    function partTap() {
      if (rm.anim) return;
      if (rm.stage === 'tornillos') rmMsg('<b>Primero quita los tornillos.</b> Quedan ' + boltsLeft() + ': tócalos uno a uno.');
      else if (rm.stage === 'sacar') rmAnim(1);
      else if (rm.stage === 'poner') rmAnim(0);
      else if (rm.stage === 'apretar') rmMsg('La pieza ya está en su sitio. Ahora toca el tornillo <b>n.º ' + rm.bolts.next + '</b>.');
    }
    // «Hazlo por mí»: hace el paso actual
    // con «reducir movimiento» todo ocurre al instante (sin esperas entre tornillos)
    function later(fn, ms) { if (ms && !R1.reduceMotion) setTimeout(fn, ms); else fn(); }
    function doStage(done) {
      if (!rm || rm.doing) return;
      var s = rm.stage, fin = function () { if (rm) rm.doing = false; if (done) later(done, 650); };
      rm.doing = true;
      if (s === 'tornillos') {
        var left = rm.bolts.list.filter(function (b) { return b.p < 0.01; }), n = left.length;
        if (!n) { setStage('sacar'); return fin(); }
        left.forEach(function (b, i) { later(function () { if (!rm || rm.stage !== 'tornillos') return; boltAnim(b, 1, 650, function () { if (!--n && rm && rm.stage === 'tornillos') { setStage('sacar'); fin(); } }); }, i * 70); });
      } else if (s === 'sacar') rmAnim(1, fin);
      else if (s === 'poner') rmAnim(0, fin);
      else if (s === 'apretar') {
        var go = function () {
          if (!rm || rm.stage !== 'apretar') return;
          var b = rm.bolts.list.filter(function (x) { return x.n === rm.bolts.next; })[0];
          if (!b) return; rm.bolts.next++; rm.bolts.list.forEach(boltPose);
          boltAnim(b, 0, 380, function () { if (!rm) return; if (rm.bolts.next > rm.bolts.N) { setStage('listo'); fin(); } else later(go, 120); });
        };
        later(go, rm.bolts.list.some(function (b) { return b.anim; }) ? 750 : 0);
      } else fin();
    }
    function autoRun() {
      if (!rm || !rm.auto) return;
      if (rm.stage === 'listo') { rm.auto = false; return rmDraw(); }
      var wait = rm.stage === 'poner' ? 900 : 200;   // con la pieza fuera, una pausa para verla
      setTimeout(function () { if (rm && rm.auto) doStage(autoRun); }, wait);
    }
    function rmDraw() {
      var p = R1.part(rm.part), name = p ? p.nombre : rm.part, st = rm.stage, ss = stagesOf(), cur = ss.indexOf(st);
      var tq = (p && p.torques || []).slice(0, 3), B = rm.bolts, S = B ? SEQ[B.k] : null;
      var gu = (window.R1_GUIAS || []).filter(function (g) { return g.piezas.indexOf(rm.part) >= 0; })[0];
      var tap = touchUI ? 'Toca' : 'Haz clic en', drag = touchUI ? 'con el dedo' : 'con el ratón';
      var nPaso = '<span class="rm-n">Paso ' + (cur + 1) + ' de ' + ss.length + '</span> ';
      var say = {
        tornillos: nPaso + '<b>Quita los tornillos.</b> ' + tap + ' cada tornillo resaltado para sacarlo. Quedan <b>' + (B ? boltsLeft() : 0) + '</b> de ' + (B ? B.N : 0) + '.',
        sacar: nPaso + '<b>Saca la pieza.</b> Arrástrala ' + drag + ' siguiendo la flecha naranja, o ' + (touchUI ? 'tócala' : 'haz clic en ella') + '.',
        poner: nPaso + '<b>La pieza está fuera.</b> Gira la vista para verla por todos lados. Para ponerla, arrástrala a su silueta o ' + (touchUI ? 'tócala' : 'haz clic en ella') + '.',
        apretar: nPaso + '<b>Pon los tornillos en el orden de apriete.</b> ' + tap + ' el tornillo <b>n.º ' + (B ? Math.min(B.next, B.N) : 1) + '</b>.',
        listo: '<b>✓ Hecho.</b> ' + (B ? 'Pieza puesta y tornillos colocados en el orden del manual. Después se aprietan por pasos (abajo).' : 'La pieza está otra vez en su sitio.')
      }[st];
      rmPanel.innerHTML = '<h2 class="rm-h">' + R1.esc(name) + '</h2>' +
        '<ol class="rm-steps">' + ss.map(function (k, i) { return '<li class="' + (i < cur || st === 'listo' ? 'done' : (i === cur ? 'on' : '')) + '"' + (i === cur ? ' aria-current="step"' : '') + '>' + STAGE_LBL[k] + '</li>'; }).join('') + '</ol>' +
        '<p class="rm-say" aria-live="polite">' + say + '</p>' +
        '<div class="bar" style="margin:0 0 6px">' +
        (st === 'listo' ? '<button class="btn primary sm" type="button" data-r="again">Repetir</button>' :
          '<button class="btn primary sm" type="button" data-r="do">Hazlo por mí</button>' +
          '<button class="btn sm" type="button" data-r="auto" aria-pressed="' + (rm.auto ? 'true' : 'false') + '">' + (rm.auto ? 'Pausar' : '▶ Reproducir todo') + '</button>') +
        '<button class="btn sm" type="button" data-r="x">Cerrar</button></div>' +
        (S && (st === 'apretar' || st === 'listo') ? '<details class="rm-tq"' + (st === 'listo' ? ' open' : '') + '><summary>Apriete por pasos (manual de torques)</summary><ol class="small">' +
          S.pasos.map(function (x) { return '<li>' + R1.esc(x) + '</li>'; }).join('') + '</ol>' + (S.extra ? '<p class="small" style="margin:2px 0">' + R1.esc(S.extra) + '</p>' : '') +
          '<p class="small" style="margin:2px 0">Fuente: ' + R1.esc(S.fuente) + '. Posiciones de los tornillos aproximadas.</p>' +
          '<button class="btn sm" type="button" data-r="seq">Practicar el orden de apriete</button></details>' : '') +
        (tq.length && (st === 'poner' || st === 'listo') ? '<details class="rm-tq"><summary>Pares de esta pieza (manual de torques)</summary><ul class="small">' + tq.map(function (q) {
          return '<li>' + R1.esc(q.tornillo) + ': <b>' + R1.esc(q.valor) + '</b>' + (q.pag ? ' (pág. ' + R1.esc(q.pag) + ')' : '') + '</li>'; }).join('') + '</ul></details>' : '') +
        (gu ? '<p class="small" style="margin:4px 0"><button class="btn sm" type="button" data-r="guia">Guía paso a paso: ' + R1.esc(gu.titulo) + '</button></p>' : '') +
        '<p class="small rm-note">Movimiento ilustrativo: la dirección de salida no es la del manual' + (B ? '; para aflojar, el manual de torques no da orden' : '') + '. Qué hay que quitar antes: manual de servicio.</p>';
      var q = function (k) { return rmPanel.querySelector('[data-r="' + k + '"]'); };
      if (q('do')) q('do').onclick = function () { rm.auto = false; doStage(); };
      if (q('do') && rm.doing) q('do').disabled = true;
      if (q('auto')) q('auto').onclick = function () { rm.auto = !rm.auto; rmDraw(); if (rm.auto) autoRun(); };
      if (q('again')) q('again').onclick = function () { var pp = rm.part; rmClose(); rmOpen(pp); };
      q('x').onclick = rmClose;
      if (q('seq')) { var kk = B.k; q('seq').onclick = function () { rmClose(); seqOpen(kk); }; }
      if (q('guia')) q('guia').onclick = function () { rmClose(); R1.showSection('mant'); setTimeout(function () { var d = R1.$('details.guide[data-guide="' + gu.id + '"]'); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }, 120); };
    }
    function rmClose() {
      if (!rm) return;
      rm.anim = null; rm.auto = false; rm.t = 0; rmApply(); boltsClear();
      if (rmArrow) { scene.remove(rmArrow); rmArrow = null; }
      rmGhosts.forEach(function (g) { g.parent.remove(g); }); rmGhosts = [];
      if (rm.wasPlaying) R1.clock.playing = true;
      if (rm.off) R1.map3d.offset(0, 0);
      controls.enabled = true; renderer.domElement.style.cursor = '';
      rm = null; rmPanel.hidden = true; hiParts = null; paint();
    }
    function rmOpen(part) {
      if (rm) rmClose();
      if (seqState) seqClose();
      if (gd) gdClose();
      var ms = meshes.filter(function (m) { return m.userData.part === part && m.visible; });
      if (!ms.length) return false;
      var sys = ms[0].userData.sys, wasPlaying = R1.clock.playing;
      R1.clock.playing = false;   // el motor se detiene mientras se quita la pieza
      // dirección de salida (en coordenadas del mundo)
      var b = new THREE.Box3(); ms.forEach(function (m) { b.expandByObject(m); });
      var c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y, sz.z);
      var v = EXP[part] || EXV[sys] || [0, 0, 0], dir = new THREE.Vector3().fromArray(v);
      if (dir.length() < 1) { dir.copy(c).setY(c.y - 40); if (dir.length() < 30) dir.set(0, -1, 0); }
      dir.normalize();
      var dist = Math.min(420, r * 1.1 + 110);
      var items = ms.map(function (m) {
        var inv = new THREE.Matrix3().setFromMatrix4(m.parent.matrixWorld).invert();
        var ld = dir.clone().applyMatrix3(inv); var sc = ld.length() || 1; ld.divideScalar(sc * sc);   // el padre puede estar escalado
        return { m: m, base: m.position.clone(), dir: ld };
      });
      rm = { part: part, sys: sys, items: items, dist: dist, t: 0, c: c, wdir: dir, wasPlaying: wasPlaying, stage: 'sacar', auto: false };
      if (BOLT_OF[part]) { rm.bolts = boltsMake(BOLT_OF[part], dir); if (rm.bolts) rm.stage = 'tornillos'; }
      // resaltar la pieza y volver transparente lo demás
      card.hidden = true; hiSys = null; hiParts = {}; hiParts[part] = 1; paint();
      meshes.forEach(function (m) {
        var mt = m.material;
        if (m.userData.part === part) { mt.transparent = false; mt.opacity = 1; mt.depthWrite = true; mt.clippingPlanes = null; mt.needsUpdate = true; return; }
        if (!m.visible) return;
        mt.transparent = true; mt.opacity = Math.min(mt.opacity, m.userData.shell ? 0.08 : 0.16); mt.depthWrite = false; m.castShadow = false; mt.needsUpdate = true;
      });
      // silueta en el sitio de la pieza: muestra dónde vuelve a encajar
      ms.forEach(function (m) {
        var g = new THREE.Mesh(m.geometry, ghostMat); g.position.copy(m.position); g.quaternion.copy(m.quaternion); g.scale.copy(m.scale);
        g.renderOrder = 7; g.visible = false; g.raycast = function () {}; m.parent.add(g); rmGhosts.push(g);
      });
      // flecha que marca el camino de salida
      rmArrow = new THREE.ArrowHelper(dir, c, dist, 0xf08a24, Math.min(40, dist * 0.18), Math.min(24, dist * 0.1));
      rmArrow.line.material.depthTest = false; rmArrow.cone.material.depthTest = false; rmArrow.renderOrder = 8; scene.add(rmArrow);
      // encuadrar la pieza puesta y quitada
      var far = b.clone().translate(dir.clone().multiplyScalar(dist)); b.union(far);
      var cc = b.getCenter(new THREE.Vector3()), rr = Math.max.apply(null, b.getSize(new THREE.Vector3()).toArray());
      var cd = camera.position.clone().sub(controls.target).normalize();
      var dd = Math.min(controls.maxDistance, Math.max(controls.minDistance, (rr * 1.5 + 150) * Math.max(1, 1.2 / camera.aspect)));
      R1.map3d.view(cc.clone().add(cd.multiplyScalar(dd)).toArray(), cc.toArray());
      rmPanel.hidden = false; setStage(rm.stage);
      // teléfono: el panel tapa la parte de abajo, así que la imagen se corre hacia arriba
      if (host.clientWidth < 600) { var ph = rmPanel.offsetHeight + 12; rm.off = true; R1.map3d.offset(0, Math.min(0.3, ph / host.clientHeight / 2)); }
      var f = rmPanel.querySelector('[data-r="do"]'); if (f) f.focus({ preventScroll: true });
      return true;
    }
    // ---- puntero: tocar tornillos, tocar o arrastrar la pieza a lo largo de su camino
    var rmDrag = null, rmTapBolt = null;
    function rayAt(e) {
      var r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
    }
    function boltAt(e) {
      if (!rm.bolts) return null; rayAt(e);
      var objs = []; rm.bolts.list.forEach(function (b) { if (b.g.visible) objs.push(b.hit); });
      var h = ray.intersectObjects(objs, false); return h.length ? h[0].object.userData.bolt : null;
    }
    function rmHit(e) { rayAt(e); return ray.intersectObjects(rm.items.map(function (it) { return it.m; }), false).length > 0; }
    function toScreen(p) { var r = renderer.domElement.getBoundingClientRect(), v = p.clone().project(camera); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
    host.addEventListener('pointerdown', function (e) {
      if (!rm || e.target !== renderer.domElement) return;
      var bo = boltAt(e);
      if (bo) { rmTapBolt = { b: bo, x: e.clientX, y: e.clientY }; e.stopPropagation(); return; }
      if (!rmHit(e)) return;
      var a = toScreen(rm.c), bb = toScreen(rm.c.clone().addScaledVector(rm.wdir, rm.dist));
      var dx = bb[0] - a[0], dy = bb[1] - a[1], L2 = Math.max(400, dx * dx + dy * dy);
      var canDrag = (rm.stage === 'sacar' || rm.stage === 'poner') && !rm.anim;
      rmDrag = { dx: dx, dy: dy, L2: L2, t0: rm.t, x0: e.clientX, y0: e.clientY, can: canDrag, moved: 0 };
      if (canDrag) { rm.auto = false; controls.enabled = false; renderer.domElement.style.cursor = 'grabbing'; }
      try { renderer.domElement.setPointerCapture(e.pointerId); } catch (er) {}
      e.stopPropagation(); e.preventDefault();
    }, true);
    renderer.domElement.addEventListener('pointermove', function (e) {
      if (!rm) return;
      if (rmDrag) {
        var mx = e.clientX - rmDrag.x0, my = e.clientY - rmDrag.y0; rmDrag.moved = Math.max(rmDrag.moved, Math.hypot(mx, my));
        if (!rmDrag.can) return;
        rm.t = Math.max(0, Math.min(1, rmDrag.t0 + (mx * rmDrag.dx + my * rmDrag.dy) / rmDrag.L2));
        rmApply(); return;
      }
      if (e.pointerType === 'mouse' && !e.buttons) renderer.domElement.style.cursor = boltAt(e) || rmHit(e) ? (rm.stage === 'sacar' || rm.stage === 'poner' ? 'grab' : 'pointer') : '';
    });
    function rmDragEnd(e) {
      if (rmTapBolt) { var tb = rmTapBolt; rmTapBolt = null; if (rm && e && Math.hypot(e.clientX - tb.x, e.clientY - tb.y) < 8) boltTap(tb.b); return; }
      if (!rmDrag) return; var d = rmDrag; rmDrag = null; controls.enabled = true; renderer.domElement.style.cursor = '';
      if (!rm) return;
      if (d.moved < 6) return partTap();   // fue un toque, no un arrastre
      if (!d.can) return;
      // al soltar, la pieza termina el movimiento hacia el lado más cercano (sale del todo o encaja)
      rmAnim(rm.t > 0.5 ? 1 : 0);
    }
    renderer.domElement.addEventListener('pointerup', rmDragEnd);
    renderer.domElement.addEventListener('pointercancel', function () { rmTapBolt = null; if (rmDrag) { rmDrag = null; controls.enabled = true; } });
    host.addEventListener('keydown', function (e) { if (e.key === 'Escape' && rm) { rmClose(); e.stopPropagation(); } });
    // ---------- desarmar el motor entero, PASO A PASO (y volver a armarlo).
    // En cada paso se resalta un sistema; el usuario toca sus piezas una a una (o «Hazlo por mí» / «Reproducir todo»).
    // El ORDEN es ILUSTRATIVO (de fuera hacia dentro), no el orden de desmontaje del manual de servicio.
    var GD_ORDER = ['escape', 'admision', 'refrigeracion', 'arranque', 'generador', 'distribucion', 'culata', 'embrague', 'aceite', 'caja', 'bloque', 'piston'];
    var GD_TXT = {
      escape: 'Colector y silenciador: por aquí salen los gases quemados. Van por fuera del motor, así que salen primero.',
      admision: 'Caja del filtro, cuerpos de aceleración e inyectores: por aquí entran el aire y la gasolina, encima del motor.',
      refrigeracion: 'Radiador, bomba de agua y mangueras: el circuito del refrigerante que enfría el motor.',
      arranque: 'Motor de arranque y sus engranajes: hace girar el cigüeñal para arrancar.',
      generador: 'Alternador: produce la electricidad con el giro del cigüeñal.',
      distribucion: 'Árboles de levas, cadena y tensor: abren y cierran las válvulas al ritmo del cigüeñal.',
      culata: 'Culata con válvulas y bujías: cierra los cilindros por arriba.',
      embrague: 'Embrague: une y separa el motor de la caja de cambios.',
      aceite: 'Cárter de aceite, bomba y filtro: el circuito de lubricación.',
      caja: 'Caja de cambios: los ejes y engranajes de las marchas.',
      bloque: 'Bloque y cárter: la carcasa que sostiene los cilindros y el cigüeñal.',
      piston: 'Pistones y bielas: suben y bajan dentro de los cilindros y mueven el cigüeñal.'
    };
    var gd = null;
    var gdPanel = R1.h('div', { class: 'cine gd-card', role: 'region', 'aria-label': 'Desarmar el motor paso a paso' }); gdPanel.hidden = true; host.appendChild(gdPanel);
    // unidad que se mueve junta: un grupo animado (cigüeñal, caja, levas…), los pistones con sus bielas, o una pieza
    function unitOf(m) {
      if (/^f03-10$|^f03-02$|^f03-12$/.test(m.userData.part)) return 'piston';
      if (GROUPS) for (var o = m; o && o !== scene; o = o.parent) for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i][0] === o) return 'G' + i;
      return 'P:' + m.userData.part;
    }
    function stepOfUnit(u, m) {
      if (u === 'piston') return 'piston';
      if (u.charAt(0) === 'G') return GROUPS[+u.slice(1)][2];
      return m.userData.sys;
    }
    function gdK(u) { return gd && gd.out[u] ? gd.out[u] * 1.5 : 0; }
    function gdOpen() {
      if (rm) rmClose(); if (seqState) seqClose(); if (impl) return;
      if (!GROUPS) applyExplode();   // crea la lista de grupos
      var units = {}, steps = {};
      meshes.forEach(function (m) {
        if (!m.visible || !shownInMode(m)) return;
        var u = unitOf(m), s = stepOfUnit(u, m);
        if (s === 'cigueñal') return;   // el cigüeñal se queda: es lo último
        if (!units[u]) { units[u] = { u: u, step: s, ms: [] }; (steps[s] = steps[s] || []).push(u); }
        units[u].ms.push(m);
      });
      var order = GD_ORDER.filter(function (s) { return steps[s] && steps[s].length; });
      gd = { units: units, steps: steps, order: order, i: 0, out: {}, tgt: {}, dir: 1, auto: false, wasPlaying: R1.clock.playing };
      R1.clock.playing = false; card.hidden = true;
      expl = 1; exBtn.disabled = true; exRg.disabled = true;   // oculta los flujos; las posiciones las da la guía
      gdPanel.hidden = false; gdGo(0);
      var f = gdPanel.querySelector('[data-g="do"]'); if (f) f.focus({ preventScroll: true });
      return true;
    }
    function gdClose() {
      if (!gd) return;
      var wp = gd.wasPlaying; gd = null; expl = 0; exBtn.disabled = false; exRg.disabled = false; setExpl(0);
      gdPanel.hidden = true; hiParts = null; hiSys = null; paint(); R1.map3d.offset(0, 0);
      if (wp) R1.clock.playing = true;
    }
    function stepUnits(i) { return gd.steps[gd.order[i]] || []; }
    function stepDone(i) { var us = stepUnits(i), want = gd.dir > 0 ? 1 : 0; return us.every(function (u) { return gd.tgt[u] === want; }); }
    function gdPaint() {
      var cur = {}; stepUnits(gd.i).forEach(function (u) { cur[u] = 1; });
      // el resto del motor se apaga (gris) para que destaque lo que toca en este paso
      hiSys = null; hiParts = {}; Object.keys(cur).forEach(function (u) { gd.units[u].ms.forEach(function (m) { hiParts[m.userData.part] = 1; }); });
      if (gd.fin) hiParts = null;
      paint();
      Object.keys(gd.units).forEach(function (u) {
        var U = gd.units[u], isCur = cur[u], removed = gd.tgt[u] === 1;
        U.ms.forEach(function (m) {
          var mt = m.material;
          if (isCur && ((gd.dir > 0 && !removed) || (gd.dir < 0 && removed))) { mt.emissive = new THREE.Color(0xb85c00); if (removed) { mt.transparent = true; mt.opacity = 0.6; mt.depthWrite = false; } }
          else if (removed) { mt.transparent = true; mt.opacity = 0.1; mt.depthWrite = false; m.castShadow = false; }
          mt.needsUpdate = true;
        });
      });
      need = true;
    }
    function gdAnimUnit(u, to, done) {
      gd.tgt[u] = to; var from = gd.out[u] || 0, t0 = performance.now(), ms = 700, id = {}; gd['a' + u] = id;
      if (R1.reduceMotion) { gd.out[u] = to; pose(R1.clock.phi); if (done) done(); return; }
      (function st() {
        if (!gd || gd['a' + u] !== id) return;
        var k = Math.min(1, (performance.now() - t0) / ms), e = to > from ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 3);
        gd.out[u] = from + (to - from) * e; pose(R1.clock.phi);
        if (k < 1) requestAnimationFrame(st); else if (done) done();
      })();
    }
    function gdFrame() {
      var ms = []; stepUnits(gd.i).forEach(function (u) { ms = ms.concat(gd.units[u].ms); });
      if (ms.length) flyTo(ms, 1.6);
    }
    function gdGo(i) {
      gd.i = Math.max(0, Math.min(gd.order.length - 1, i)); gdPaint(); gdDraw(); gdFrame();
    }
    function gdUnitDone() {
      gdPaint(); gdDraw();
      if (stepDone(gd.i) && gd.auto) setTimeout(gdNext, 700);
    }
    function gdTap(u) {
      var cur = stepUnits(gd.i);
      if (cur.indexOf(u) < 0) {
        var s = gd.units[u] && gd.units[u].step, nm = s === 'piston' ? 'Pistones y bielas' : (R1.SYS[s] || s);
        gdSay(gd.dir > 0 ? 'Esa pieza (' + R1.esc(nm) + ') va en otro paso. Ahora toca las piezas <b>resaltadas</b>.' : 'Esa pieza se pone en otro paso. Toca las piezas <b>resaltadas</b>.');
        return;
      }
      var want = gd.dir > 0 ? 1 : 0; if (gd.tgt[u] === want) return;
      gdAnimUnit(u, want, gdUnitDone); gd.tgt[u] = want; gdPaint(); gdDraw();
    }
    function gdDo(done) {
      var us = stepUnits(gd.i), want = gd.dir > 0 ? 1 : 0, left = us.filter(function (u) { return gd.tgt[u] !== want; }), n = left.length;
      if (!n) { if (done) done(); return; }
      left.forEach(function (u, k) { later(function () { if (!gd) return; gdAnimUnit(u, want, function () { if (!--n) { gdUnitDone(); if (done) done(); } }); gd.tgt[u] = want; if (k === 0) { gdPaint(); gdDraw(); } }, k * 90); });
    }
    function gdNext() {
      if (!gd) return;
      if (!stepDone(gd.i)) return gdDo(function () { later(gdNext, 500); });
      if (gd.i < gd.order.length - 1) { gdGo(gd.i + 1); if (gd.auto) setTimeout(function () { if (gd && gd.auto) gdDo(); }, 700); }
      else { gd.fin = true; gd.auto = false; gdPaint(); gdDraw(); if (gd.dir > 0) R1.map3d.view([520, 330, 620], [0, 60, 0]); else R1.map3d.view([640, 420, 780], [0, 40, 0]); }
    }
    function gdReverse() {   // armar: mismos pasos al revés
      gd.dir = -gd.dir; gd.order.reverse(); gd.fin = false; gd.auto = false; gdGo(0);
    }
    function gdSay(html) { var m = gdPanel.querySelector('.gd-say'); if (m) { m.innerHTML = html; m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); } }
    function gdDraw() {
      var s = gd.order[gd.i], us = stepUnits(gd.i), want = gd.dir > 0 ? 1 : 0;
      var done = us.filter(function (u) { return gd.tgt[u] === want; }).length, tot = us.length, ok = done === tot;
      var name = s === 'piston' ? 'Pistones y bielas' : (R1.SYS[s] || s), tap = touchUI ? 'Toca' : 'Haz clic en';
      var arm = gd.dir < 0, h;
      if (gd.fin) {
        h = '<div class="cine-top"><span class="cine-n">' + (arm ? 'Motor armado' : 'Motor desarmado') + '</span><button class="cine-x" type="button" data-g="x" aria-label="Cerrar">✕</button></div>' +
          '<h2>' + (arm ? '✓ Otra vez entero' : '✓ Solo queda el cigüeñal') + '</h2>' +
          '<p>' + (arm ? 'Todas las piezas están otra vez en su sitio.' : 'Has quitado ' + gd.order.length + ' grupos, de fuera hacia dentro. El cigüeñal es el corazón: todo lo demás se monta a su alrededor.') + '</p>' +
          '<div class="bar">' + (arm ? '<button class="btn sm primary" type="button" data-g="rev">Desarmar otra vez</button>' : '<button class="btn sm primary" type="button" data-g="rev">Armar paso a paso</button>') +
          '<button class="btn sm" type="button" data-g="x2">Cerrar</button></div>';
      } else {
        h = '<div class="cine-top"><span class="cine-n">' + (arm ? 'Armar' : 'Desarmar') + ' · paso ' + (gd.i + 1) + ' de ' + gd.order.length + '</span><button class="cine-x" type="button" data-g="x" aria-label="Cerrar">✕</button></div>' +
          '<h2><span class="sw" style="background:var(--sys-' + (s === 'piston' ? 'cigueñal' : s) + ')"></span>' + R1.esc(name) + '</h2>' +
          '<p>' + R1.esc(GD_TXT[s] || '') + '</p>' +
          '<p class="gd-say" aria-live="polite">' + (ok ? '<b>✓ Paso completado.</b> Pulsa «Siguiente».' : tap + ' cada pieza <b>resaltada</b> para ' + (arm ? 'ponerla' : 'quitarla') + ': ' + done + ' de ' + tot + '.') + '</p>' +
          '<div class="gd-prog" aria-hidden="true"><i style="width:' + Math.round(done / tot * 100) + '%"></i></div>' +
          '<div class="cine-dots" aria-hidden="true">' + gd.order.map(function (x, k) { return '<span class="' + (k === gd.i ? 'on' : (k < gd.i ? 'done' : '')) + '"></span>'; }).join('') + '</div>' +
          '<div class="bar">' + (ok ? '<button class="btn sm primary" type="button" data-g="next">' + (gd.i === gd.order.length - 1 ? 'Terminar' : 'Siguiente ▶') + '</button>' : '<button class="btn sm primary" type="button" data-g="do">Hazlo por mí</button>') +
          '<button class="btn sm" type="button" data-g="auto" aria-pressed="' + (gd.auto ? 'true' : 'false') + '">' + (gd.auto ? 'Pausar' : '▶ Reproducir todo') + '</button></div>' +
          '<p class="small gd-note">Orden ilustrativo, de fuera hacia dentro: no es el orden del manual de servicio.</p>';
      }
      gdPanel.innerHTML = h;
      var q = function (k) { return gdPanel.querySelector('[data-g="' + k + '"]'); };
      if (q('x')) q('x').onclick = gdClose; if (q('x2')) q('x2').onclick = gdClose;
      if (q('rev')) q('rev').onclick = gdReverse;
      if (q('do')) q('do').onclick = function () { gd.auto = false; gdDo(); };
      if (q('next')) q('next').onclick = function () { gdNext(); var f = gdPanel.querySelector('[data-g="do"],[data-g="next"],[data-g="rev"]'); if (f) f.focus({ preventScroll: true }); };
      if (q('auto')) q('auto').onclick = function () { gd.auto = !gd.auto; gdDraw(); if (gd.auto) { if (stepDone(gd.i)) gdNext(); else gdDo(); } };
      // teléfono: el panel tapa la parte de abajo
      requestAnimationFrame(function () { if (!gd) return; if (host.clientWidth < 600) R1.map3d.offset(0, Math.min(0.3, (gdPanel.offsetHeight + 12) / host.clientHeight / 2)); else R1.map3d.offset(Math.min(0.2, (gdPanel.offsetWidth + 16) / host.clientWidth / 2), 0.04); });
    }
    gdPanel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); gdClose(); } });
    var exWrap = R1.h('span', { class: 'chip ex-ctl' }, '<button type="button" class="ex-btn" aria-pressed="false">Despiezar</button><input type="range" min="0" max="1" step="0.01" value="0" aria-label="Separación del despiece">');
    var exBtn = exWrap.querySelector('button'), exRg = exWrap.querySelector('input');
    function setExpl(v) { expl = v; exRg.value = v; exBtn.textContent = v > 0.5 ? 'Armar' : 'Despiezar'; exBtn.setAttribute('aria-pressed', v > 0.5 ? 'true' : 'false'); pose(R1.clock.phi); }
    exRg.addEventListener('input', function () { setExpl(+exRg.value); });
    var implToast = R1.h('div', { class: 'impl-toast', role: 'status', 'aria-live': 'polite' }); implToast.hidden = true; host.appendChild(implToast);
    function implode() {
      if (rm) rmClose(); if (gd) gdClose();
      var have = {}; meshes.forEach(function (m) { if (m.visible) have[m.userData.sys] = 1; }); have.piston = 1;
      var order = IMPL_ORDER.filter(function (k) { return have[k]; });
      if (expl < 0.999) setExpl(1);
      if (R1.reduceMotion) return setExpl(0);
      impl = { s: 0, order: order }; exBtn.disabled = true; exRg.disabled = true;
      var total = (order.length - 1) * IMPL_STEP + IMPL_DUR, t0 = performance.now(), lastStage = -1;
      implToast.hidden = false;
      (function st() {
        if (!impl) return;
        impl.s = (performance.now() - t0) / 1000;
        var cur = Math.min(order.length - 1, Math.floor(impl.s / IMPL_STEP));
        if (cur !== lastStage) {
          lastStage = cur; var k = order[cur];
          implToast.innerHTML = '<b>Armando</b> ' + (cur + 1) + ' / ' + order.length + ' · ' + R1.esc(k === 'piston' ? 'Pistones y bielas' : (R1.SYS[k] || k));
        }
        exRg.value = Math.max(0, 1 - impl.s / total);
        pose(R1.clock.phi);
        if (impl.s < total) requestAnimationFrame(st);
        else {
          impl = null; exBtn.disabled = false; exRg.disabled = false; setExpl(0);
          implToast.innerHTML = '<b>✓ Motor armado</b>'; setTimeout(function () { if (!impl) implToast.hidden = true; }, 1400);
        }
      })();
    }
    exBtn.addEventListener('click', function () {
      if (expl > 0.5) return implode();   // armar = implosión por etapas
      var from = expl, to = 1, t0 = performance.now();
      if (R1.reduceMotion) return setExpl(to);
      (function st(t) { var k = Math.min(1, (t - t0) / 900), e = 0.5 - 0.5 * Math.cos(Math.PI * k); setExpl(from + (to - from) * e); if (k < 1) requestAnimationFrame(st); })(t0);
    });
    lg.appendChild(exWrap);
    var gdb = R1.h('button', { class: 'chip', type: 'button', 'data-gd': '1' }, '🔧 Desarmar paso a paso');
    gdb.addEventListener('click', function () { if (gd) gdClose(); else gdOpen(); });
    lg.appendChild(gdb);
    var sb = R1.h('select', { class: 'chip', 'aria-label': 'Orden de apriete' });
    sb.innerHTML = '<option value="">Orden de apriete…</option><option value="culata">Culata (P-1)</option><option value="embrague">Tapa del embrague (P-6)</option><option value="alternador">Tapa del alternador (P-4)</option>';
    sb.addEventListener('change', function () { if (sb.value) { R1.setPlaying(false); seqOpen(sb.value); } sb.value = ''; });
    lg.appendChild(sb);
    var mb = R1.h('button', { class: 'chip', type: 'button', 'aria-pressed': 'true' }, 'Aspecto real');
    mb.addEventListener('click', function () { mode = mode === 'real' ? 'sys' : 'real'; mb.setAttribute('aria-pressed', mode === 'real' ? 'true' : 'false'); mb.textContent = mode === 'real' ? 'Aspecto real' : 'Colores por sistema'; paint(); });
    lg.appendChild(mb);
    var SHM = { corte: 'Carcasas: en corte', xray: 'Carcasas: transparentes', cerrado: 'Carcasas: cerradas' }, ORD = ['corte', 'xray', 'cerrado'];
    var xb = R1.h('button', { class: 'chip', type: 'button' }, SHM[shellMode]);
    xb.addEventListener('click', function () { shellMode = ORD[(ORD.indexOf(shellMode) + 1) % 3]; xb.textContent = SHM[shellMode]; paint(); });
    lg.appendChild(xb);
    var rb = R1.h('button', { class: 'chip', type: 'button' }, 'Vista inicial');
    rb.addEventListener('click', function () { R1.map3d.view([640, 420, 780], [0, 40, 0]); });
    lg.appendChild(rb);
    function tiltable(u) {
      var KEEP = { 'f05-03': 1, 'f03-05': 1, 'f11-06': 1, 'f11-30': 1, 'f13-02': 1, 'f14-01': 1, 'f11-10': 1 };
      if (KEEP[u.part]) return false;
      return u.sys === 'culata' || u.sys === 'distribucion' || u.sys === 'admision' || { 'f02-01': 1, 'f03-10': 1, 'f03-02': 1, 'f07-03': 1, 'f07-04': 1 }[u.part] === 1;
    }
    function applyTilt() {
      meshes.forEach(function (m) { var u = m.userData; if (u.tilted) return; u.tilted = true; if (m.parent === scene && tiltable(u)) TG.add(m); });
      P.cams.forEach(function (g) { if (g.parent !== TG) TG.add(g); });
      FX.lights.forEach(function (l) { TG.add(l); }); (FX.gas3 || []).forEach(function (g) { TG.add(g); }); (FX.flame || []).forEach(function (g) { TG.add(g); if (g.userData.spark) TG.add(g.userData.spark); });
      // radiador y ventiladores en su forma detallada: misma posición adelantada (las mallas ya estaban colocadas)
    }
    P.applyTilt = applyTilt;
    R1.$('#mapNote').innerHTML = '<b>Escala:</b> calibre (79,0 mm) y carrera (50,9 mm) son reales. La separación entre cilindros, las alturas del bloque, la culata y el cárter, el largo de la biela, los piñones, la cadena y la posición del eje compensador son <b>aproximados (ilustrativo)</b>. Los cilindros van <b>inclinados unos 33° hacia delante</b>: ángulo medido sobre el dibujo lateral del manual de servicio 2015 (pág. 2-39), <b>aproximado</b>. Las piezas de aceite y refrigeración (fase 2), el embrague y la caja (fase 3), la admisión, el escape y el arranque (fase 4) y el recorrido de los flujos están en posiciones <b>ilustrativas</b> (los dientes de los engranajes sí son reales): el orden de cada circuito sigue los diagramas del manual de servicio 2015 (págs. 2-35 y 2-51), pero el trazado dibujado es aproximado. En <b>aspecto real</b>, los colores y acabados (aluminio, acero, goma, tono de calor del escape) son <b>ilustrativos</b>; el escape se pinta con un tono de calor ilustrativo. En la vista <b>en corte</b> se ocultan las piezas delanteras (radiador, colectores) para ver el interior. Los <b>efectos</b> (explosiones, gas caliente, humo y colores de aceite y refrigerante: azul frío, rojo caliente) son <b>ilustrativos</b>: el momento de cada explosión sigue el ciclo de cada cilindro y el orden 1-3-2-4, que sale del <b>manual de servicio 2015</b> (secuencia de PMS de compresión, págs. 3-7 y 3-8).';

    // ---------- API pública (recorrido guiado y mantenimiento)
    applyTilt();
    setFx(true, false);   // explosiones, gas de color y humo visibles desde el inicio
    R1.map3d = {
      setActive: function (v) { active = v; if (v) { resize(); pose(R1.clock.phi); } },
      partIds: function () { var o = {}; meshes.forEach(function (m) { if (shownInMode(m)) o[m.userData.part] = 1; }); return Object.keys(o); },
      highlightParts: function (ids) { hiSys = null; hiParts = null; if (ids && ids.length) { hiParts = {}; ids.forEach(function (i) { hiParts[i] = 1; }); } card.hidden = true; paint(); },
      highlightSys: function (s) { hiParts = null; hiSys = s; paint(); },
      clear: function () { if (rm) rmClose(); if (gd) gdClose(); hiParts = null; hiSys = null; iso = null; card.hidden = true; paint(); },
      removePart: function (id) { return rmOpen(id); },
      removeStep: function () { if (rm) doStage(); },
      get removeStage() { return rm ? rm.stage : null; },
      guide: function () { return gdOpen(); },
      guideDo: function () { if (gd) gdDo(); },
      guideNext: function () { if (gd) gdNext(); },
      closeGuide: function () { gdClose(); },
      get guiding() { return gd ? { step: gd.i, steps: gd.order.length, dir: gd.dir, fin: !!gd.fin } : null; },
      closeRemove: function () { rmClose(); },
      get removing() { return rm ? rm.part : null; },
      isolate: function (v) { setIso(v || null); },
      get iso() { return iso; },
      has: function (id) { return meshes.some(function (m) { return m.userData.part === id && shownInMode(m); }); },
      // lleva la cámara hasta una pieza y la resalta (si está oculta por la vista en corte, pasa a carcasas transparentes)
      focus: function (id) {
        var ms = meshes.filter(function (m) { return m.userData.part === id && shownInMode(m); });
        if (!ms.length) return false;
        if (shellMode === 'corte' && ms.some(function (m) { return m.userData.front || m.userData.shell; })) { shellMode = 'xray'; xb.textContent = SHM[shellMode]; }
        hiSys = null; hiParts = {}; hiParts[id] = 1; card.hidden = true; paint();
        var b = new THREE.Box3(); ms.forEach(function (m) { b.expandByObject(m); });
        var c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y, sz.z);
        var dir = camera.position.clone().sub(controls.target).normalize();
        var dist = Math.min(controls.maxDistance, Math.max(controls.minDistance, r * 2.2 + 160));
        R1.map3d.view(c.clone().add(dir.multiplyScalar(dist)).toArray(), c.toArray());
        var p = R1.part(id); card.hidden = false;
        card.innerHTML = '<h3>' + R1.esc(p ? p.nombre : id) + '</h3><p>' + R1.esc(R1.SYS[ms[0].userData.sys] || '') + '</p><div class="bar" style="margin:0"><button class="btn sm" type="button" data-a="x">Quitar resaltado</button></div>';
        card.querySelector('[data-a="x"]').onclick = function () { card.hidden = true; hiParts = null; paint(); };
        return true;
      },
      // tarea de mantenimiento: resalta varias piezas, encuadra la cámara sobre ellas y muestra una tarjeta con los torques
      task: function (title, ids, html) {
        var ms = meshes.filter(function (m) { return ids.indexOf(m.userData.part) >= 0 && shownInMode(m); });
        if (!ms.length) return false;
        if (shellMode === 'corte' && ms.some(function (m) { return m.userData.front || m.userData.shell; })) { shellMode = 'xray'; xb.textContent = SHM[shellMode]; }
        hiSys = null; hiParts = {}; ids.forEach(function (i) { hiParts[i] = 1; }); paint();
        var b = new THREE.Box3(); ms.forEach(function (m) { b.expandByObject(m); });
        var c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y, sz.z);
        var dir = camera.position.clone().sub(controls.target).normalize();
        var dist = Math.min(controls.maxDistance, Math.max(controls.minDistance, r * 1.6 + 220));
        R1.map3d.view(c.clone().add(dir.multiplyScalar(dist)).toArray(), c.toArray());
        card.hidden = false;
        card.innerHTML = '<h3>' + R1.esc(title) + '</h3>' + (html || '') + '<div class="bar" style="margin:6px 0 0"><button class="btn sm" type="button" data-a="x">Quitar resaltado</button></div>';
        card.querySelector('[data-a="x"]').onclick = function () { card.hidden = true; hiParts = null; paint(); };
        R1.$$('[data-pid]', card).forEach(function (bt) { bt.onclick = function () { R1.openFicha(bt.getAttribute('data-pid')); }; });
        return true;
      },
      // encuadra y resalta piezas sin tarjeta (para la explicación paso a paso); dir = dirección opcional de la cámara
      frame: function (ids, dir, k, cyl) {
        var ms = meshes.filter(function (m) { return ids.indexOf(m.userData.part) >= 0 && shownInMode(m); });
        if (!ms.length) return false;
        if (cyl) {   // solo las piezas de ese cilindro (las que caen sobre su eje), si las hay
          var cx = XC[cyl - 1], bb = new THREE.Box3(), only = ms.filter(function (m) { bb.setFromObject(m); var sx = bb.max.x - bb.min.x; return sx < PITCH * 1.2 && Math.abs((bb.min.x + bb.max.x) / 2 - cx) < PITCH * 0.5; });
          if (only.length) ms = only;
        }
        if (shellMode === 'cerrado') { shellMode = 'corte'; xb.textContent = SHM[shellMode]; }
        hiSys = null; hiParts = {}; ids.forEach(function (i) { hiParts[i] = 1; }); card.hidden = true; paint();
        var b = new THREE.Box3(); ms.forEach(function (m) { b.expandByObject(m); });
        var c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()), r = Math.max(sz.x, sz.y, sz.z);
        var d = dir ? new THREE.Vector3().fromArray(dir).normalize() : camera.position.clone().sub(controls.target).normalize();
        var dist = Math.min(controls.maxDistance, Math.max(controls.minDistance, (r * (k || 1.5) + 230) * Math.max(1, 1.3 / camera.aspect)));
        R1.map3d.view(c.clone().add(d.multiplyScalar(dist)).toArray(), c.toArray());
        return true;
      },
      // foto del motor encuadrada en unas piezas (resaltadas), como imagen PNG con fondo transparente; null si no están dibujadas
      snapshot: function (ids, w, h) {
        var key = ids.join(',') + '|' + w + 'x' + h + '|' + modelsState + '|' + mode;
        if (snapCache[key]) return snapCache[key];
        var ms = meshes.filter(function (m) { return ids.indexOf(m.userData.part) >= 0 && shownInMode(m); });
        if (!ms.length) return null;
        var pHi = hiParts, pSys = hiSys, pShell = shellMode;
        if (shellMode === 'cerrado') shellMode = 'corte';
        hiSys = null; hiParts = {}; ids.forEach(function (i) { hiParts[i] = 1; }); paint();
        var b = new THREE.Box3(); ms.forEach(function (m) { b.expandByObject(m); });
        var c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
        var cam = new THREE.PerspectiveCamera(30, w / h, 1, 6000), dist = r / Math.sin(15 * Math.PI / 180) * Math.max(1, 1.1 / (w / h)) + 90;
        cam.position.copy(c).add(new THREE.Vector3(0.8, 0.5, 0.65).normalize().multiplyScalar(dist)); cam.lookAt(c);
        var size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(), url = null;
        try {
          renderer.setPixelRatio(2); renderer.setSize(w, h, false); renderer.render(scene, cam);
          url = renderer.domElement.toDataURL('image/png');
        } catch (e) { url = null; }
        renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false);
        hiParts = pHi; hiSys = pSys; shellMode = pShell; paint(); need = true;
        if (url) snapCache[key] = url;
        return url;
      },
      offset: function (fx, fy) { viewOff = fx || fy ? [fx, fy] : null; resize(); },
      setFlow: function (k, on) { setFlow(k, on); },
      setCut: function (on) { setCut(!!on); },
      // comprobación geométrica: puntos de las válvulas que quedarían dentro del cilindro por debajo de la corona del pistón
      // en el punto muerto superior (debe dar 0). La usan las pruebas automáticas.
      valveClash: function () {
        var bad = 0, v = new THREE.Vector3();
        var pis = P.cyl.map(function (o) { var g = o.pis.geometry; if (!g.boundingBox) g.computeBoundingBox(); return { x: o.x, top: K.R + K.L + (o.pisOff == null ? 12 : o.pisOff) + g.boundingBox.max.y * o.pis.scale.y }; });
        meshes.forEach(function (m) {
          var u = m.userData; if ((u.part !== 'f04-01' && u.part !== 'f04-02') || u.retired || !m.visible) return;
          m.updateMatrixWorld(true); var pa = m.geometry.attributes.position;
          for (var i = 0; i < pa.count; i += 3) {
            v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); TG.worldToLocal(v);
            pis.forEach(function (c) { if (Math.hypot(v.x - c.x, v.z) < K.BORE / 2 - 1 && v.y < c.top - 0.2) bad++; });
          }
        });
        return bad;
      },
      get cutOn() { return CUT.on; },
      get postOn() { return !!(post && wantPost()); },
      get postState() { return postState + (postErr ? ': ' + postErr : ''); },
      flowsOff: function () { Object.keys(P.flows).forEach(function (k) { setFlow(k, false); }); },
      explode: function (v) { setExpl(v); },
      implode: function () { implode(); },
      get imploding() { return !!impl; },
      effects: function (on) { setFx(!!on); return FX.on; },
      torqueSequence: function (k) { if (SEQ[k]) { seqOpen(k); return true; } return false; },
      torqueNext: function () { if (seqState) seqMove(1); },
      view: function (pos, target) {
        var p0 = camera.position.clone(), t0 = controls.target.clone(), p1 = new THREE.Vector3().fromArray(pos), t1 = new THREE.Vector3().fromArray(target || [0, 60, 0]);
        if (R1.reduceMotion) { camera.position.copy(p1); controls.target.copy(t1); controls.update(); need = true; return; }
        var s0 = performance.now();
        (function st(t) { var k = Math.min(1, (t - s0) / 900), e = 0.5 - 0.5 * Math.cos(Math.PI * k); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(t0, t1, e); controls.update(); need = true; if (k < 1) requestAnimationFrame(st); })(s0);
      }
    };
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeBg);
    themeBg(); resize(); pose(R1.clock.phi); paint(); loop(); setGfxLabel(); if (gfx === 'detail') { loadModels(); loadPost(); }
  };
})();
