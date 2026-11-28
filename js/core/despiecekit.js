/* Kit común de los despieces 3D (corte 12 en adelante): lienzo three.js propio, control «Separar» con pasos,
   etiquetas numeradas sobre el 3D, clic para abrir la ficha, resaltado del paso y de la pieza elegida,
   encuadre automático y limpieza al salir. Cada despiece aporta sus piezas, su geometría y cómo se separan.
   Uso:  window.R1_VIEWS.clave = R1.despieceView({ titulo, aria, nota, parts: [[id, nombre]], steps: [{ t, ids, d }],
           fit: { h: [alto armado, alto separado], w: [...], t0: [x,y,z], t1: [x,y,z], cam: [x,y,z] },
           build: function (H) { ...; return { anchors: { id: [objeto, x, y, z] }, pose: function (s) {...} }; },
           extraHtml: '...', init: function (host, built, H) {...} }); */
(function () {
  'use strict';
  var R1 = window.R1;
  function ease(s) { s = Math.max(0, Math.min(1, s)); return s * s * (3 - 2 * s); }

  function mount(host, api, cfg) {
    var THREE = window.THREE, A = api.state, STEPS = cfg.steps, N = STEPS.length - 1, PARTS = cfg.parts;
    host.innerHTML =
      '<div class="dz-bar">' +
        '<button class="btn primary" type="button" data-dz="play">Desarmar</button>' +
        '<button class="btn sm" type="button" data-dz="prev" aria-label="Paso anterior">◀ Paso</button>' +
        '<button class="btn sm" type="button" data-dz="next" aria-label="Paso siguiente">Paso ▶</button>' +
        '<label class="ctl">Separar <input type="range" min="0" max="700" step="1" value="0" data-dz="t"><output data-dz="o">0 / ' + N + '</output></label>' +
        (cfg.extraHtml || '') +
      '</div>' +
      '<div class="dz-stage" tabindex="0" aria-label="' + R1.esc(cfg.aria) + '. Arrastra para girar, Ctrl + rueda o pellizco para acercar, flechas para girar."><div class="dz-lbls"></div></div>' +
      '<div class="dz-step" aria-live="polite"><b data-dz="st"></b><p data-dz="sd"></p></div>';
    var stage = host.querySelector('.dz-stage'), lblBox = host.querySelector('.dz-lbls');
    if (!THREE) { stage.innerHTML = '<p class="small" style="padding:12px">No se pudo cargar three.js.</p>'; return; }
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0); }
    catch (e) { stage.innerHTML = '<p class="small" style="padding:12px">Este navegador no permite gráficos 3D (WebGL). Los demás cortes funcionan igual.</p>'; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    stage.insertBefore(renderer.domElement, lblBox);
    var scene = new THREE.Scene(), pmrem = null;
    if (THREE.RoomEnvironment) { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; }
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4450, 0.55));
    var dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(300, 500, 400); scene.add(dl);
    var dl2 = new THREE.DirectionalLight(0x9fc4ff, 0.35); dl2.position.set(-400, 100, -300); scene.add(dl2);
    var fit = cfg.fit, camera = new THREE.PerspectiveCamera(34, 1.6, 2, 4000);
    camera.position.fromArray(fit.cam);
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.fromArray(fit.t0); controls.enableDamping = !R1.reduceMotion; controls.dampingFactor = 0.12;
    controls.minDistance = fit.min || 60; controls.maxDistance = fit.max || 1500; controls.enablePan = false;
    if (controls.listenToKeyEvents) controls.listenToKeyEvents(stage);
    if (R1.wheelGuard) R1.wheelGuard(controls, renderer.domElement, stage);
    controls.update();

    // ---------- ayudas para construir piezas (mm; Y arriba)
    var disposables = [], pieces = {}, pickables = [];
    function std(c, m, r, op) {
      var mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), metalness: m, roughness: r, envMapIntensity: 1 });
      if (op) { mt.transparent = true; mt.opacity = op; mt.depthWrite = false; }
      disposables.push(mt); return mt;
    }
    function geo(g) { disposables.push(g); return g; }
    var H = {
      THREE: THREE, K: R1.K, std: std, geo: geo,
      lathe: function (pts, a0, len, seg) { return geo(new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 48, a0 || 0, len || Math.PI * 2)); },
      alongX: function (g, x0) { g.rotateY(Math.PI / 2); if (x0) g.translate(x0, 0, 0); return g; },
      extrude: function (shape, depth, bevel) { var g = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: !!bevel, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 2, curveSegments: 28 }); g.translate(0, 0, -depth / 2); return geo(g); },
      annulus: function (ro, ri, a0, a1) { var s = new THREE.Shape(); s.absarc(0, 0, ro, a0, a1, false); s.absarc(0, 0, ri, a1, a0, true); return s; },
      ring: function (ro, ri) { var s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2, false); if (ri > 0) { var h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(h); } return s; },
      cyl: function (r, h, seg) { return geo(new THREE.CylinderGeometry(r, r, h, seg || 32)); },
      box: function (x, y, z) { return geo(new THREE.BoxGeometry(x, y, z)); },
      piece: function (key, part) { var g = new THREE.Group(); g.userData = { part: part, base: new THREE.Vector3() }; scene.add(g); pieces[key] = g; return g; },
      mesh: function (g, gg, mt) { var m = new THREE.Mesh(gg, mt); m.userData.part = g.userData.part; g.add(m); pickables.push(m); return m; },
      need: function () { need = true; }
    };
    var built = cfg.build(H);

    // ---------- etiquetas
    var lbls = PARTS.map(function (p, i) {
      var b = R1.h('button', { type: 'button', class: 'dz-lbl', 'data-part': p[0], 'aria-label': p[1] + ' (abrir ficha)' }, '<b>' + (i + 1) + '</b><span>' + R1.esc(p[1]) + '</span>');
      lblBox.appendChild(b); return { el: b, id: p[0], a: built.anchors[p[0]] };
    });
    api.legend = PARTS.map(function (p, i) { return { num: i + 1, name: p[1], id: p[0] }; });

    // ---------- pasos
    var t = 0, target = 0, need = true, sel = null;
    function s(i) { return ease(t * N - (i - 1)); }
    function pose() { Object.keys(pieces).forEach(function (k) { pieces[k].position.copy(pieces[k].userData.base); }); built.pose(s); }
    function curStep() { return t < 0.002 ? 0 : Math.min(N, Math.ceil(t * N - 0.03)); }
    var ui = {}; R1.$$('[data-dz]', host).forEach(function (e) { ui[e.getAttribute('data-dz')] = e; });
    var lastStep = -1;
    function syncUI() {
      ui.t.value = Math.round(t * 700); ui.o.textContent = (Math.round(t * N * 10) / 10).toString().replace('.', ',') + ' / ' + N;
      ui.play.textContent = target >= 1 || (t >= 0.999 && target !== 0) ? 'Armar' : 'Desarmar';
      var k = curStep(); if (k !== lastStep) { lastStep = k; ui.st.textContent = STEPS[k].t; ui.sd.textContent = STEPS[k].d; if (R1.glossify) R1.glossify(ui.sd, 4); }
    }
    function go(v) { target = Math.max(0, Math.min(1, v)); if (R1.reduceMotion) { t = target; frameCam(); } need = true; syncUI(); }
    ui.play.addEventListener('click', function () { go(t >= 0.999 || target === 1 ? 0 : 1); });
    ui.next.addEventListener('click', function () { go((Math.floor(t * N + 1e-3) + 1) / N); });
    ui.prev.addEventListener('click', function () { go((Math.ceil(t * N - 1e-3) - 1) / N); });
    ui.t.addEventListener('input', function () { t = target = ui.t.value / 700; need = true; syncUI(); frameCam(); });
    if (cfg.init) cfg.init(host, built, H);

    // ---------- elegir una pieza con clic o toque (sin arrastrar)
    var ray = new THREE.Raycaster(), down = null;
    renderer.domElement.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', function (e) {
      if (!down || Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 6) { down = null; return; }
      down = null;
      var r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
      var hit = ray.intersectObjects(pickables, false)[0];
      if (hit) R1.openFicha(hit.object.userData.part);
    });
    controls.addEventListener('change', function () { need = true; });
    var hov = null, tip = R1.h('div', { class: 'map-tip', role: 'tooltip' }); tip.hidden = true; stage.appendChild(tip);
    var lastMv = 0;
    renderer.domElement.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons) { tip.hidden = true; return; }
      var now = performance.now(); if (now - lastMv < 50) return; lastMv = now;
      var r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
      var hit = ray.intersectObjects(pickables, false)[0], part = hit ? hit.object.userData.part : null;
      if (part !== hov) { hov = part; need = true; }
      renderer.domElement.style.cursor = part ? 'pointer' : '';
      if (!part) { tip.hidden = true; return; }
      var p = R1.part(part), nm = PARTS.filter(function (x) { return x[0] === part; })[0];
      tip.innerHTML = '<b>' + R1.esc(nm ? nm[1] : (p ? p.nombre : part)) + '</b><span>Clic para abrir la ficha</span>';
      tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 200) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; tip.hidden = false;
    });
    renderer.domElement.addEventListener('pointerleave', function () { tip.hidden = true; if (hov) { hov = null; need = true; } });

    // ---------- resaltado
    function highlight() {
      var on = STEPS[curStep()].ids;
      pickables.forEach(function (m) {
        var mt = m.material, p = m.userData.part, lvl = p === sel ? 0.32 : p === hov ? 0.24 : on.indexOf(p) >= 0 ? 0.16 : 0;
        if (!mt.emissive) return;
        if (lvl && !m.userData.own) { m.material = mt.clone(); disposables.push(m.material); m.userData.own = mt; mt = m.material; }
        if (!lvl && m.userData.own) { m.material = m.userData.own; m.userData.own = null; return; }
        if (lvl) { var o = m.userData.own; mt.color.copy(o.color); mt.roughness = o.roughness; mt.opacity = o.opacity; mt.emissive.setRGB(0.15 * lvl, 0.45 * lvl, 1.0 * lvl); }
      });
    }

    // ---------- encuadre automático (respeta el zoom del usuario)
    var zoomK = 1, W = 1, Hh = 1, v3 = new THREE.Vector3();
    function lerp(a, b) { return a + (b - a) * t; }
    function fitDist() {
      var f = Math.tan(camera.fov * Math.PI / 360), hs = lerp(fit.h[0], fit.h[1]) / 2, ws = lerp(fit.w[0], fit.w[1]) / 2;
      return Math.max(hs / f, ws / (f * camera.aspect)) * 1.3 + (fit.pad || 30);
    }
    function frameCam() {
      var dir = camera.position.clone().sub(controls.target).normalize();
      controls.target.set(lerp(fit.t0[0], fit.t1[0]), lerp(fit.t0[1], fit.t1[1]), lerp(fit.t0[2], fit.t1[2]));
      camera.position.copy(controls.target).addScaledVector(dir, fitDist() * zoomK);
    }
    controls.addEventListener('end', function () { zoomK = camera.position.distanceTo(controls.target) / fitDist(); });
    function resize() {
      W = stage.clientWidth || 1; Hh = stage.clientHeight || 1;
      renderer.setSize(W, Hh, false); camera.aspect = W / Hh;
      camera.fov = W < 600 ? 44 : 34; camera.updateProjectionMatrix(); frameCam(); need = true;
    }
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(stage); else window.addEventListener('resize', resize);
    resize();
    function placeLabels() {
      var on = STEPS[curStep()].ids, wide = W >= 600;
      lbls.forEach(function (o) {
        var a = o.a; if (!a) { o.el.hidden = true; return; }
        v3.set(a[1], a[2], a[3]); a[0].localToWorld(v3); v3.project(camera);
        var vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
        o.el.hidden = !vis; if (!vis) return;
        o.el.style.transform = 'translate(' + ((v3.x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * Hh).toFixed(1) + 'px)';
        o.el.classList.toggle('named', wide && (t > 0.97 || on.indexOf(o.id) >= 0 || o.id === sel));
        o.el.classList.toggle('on', on.indexOf(o.id) >= 0 || o.id === sel);
      });
    }
    var raf = 0, last = performance.now(), dur = cfg.dur || N * 0.6;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (t !== target) {
        var sp = dt / dur;
        t = Math.abs(target - t) <= sp ? target : t + (target > t ? sp : -sp);
        need = true; syncUI(); frameCam();
      }
      if (controls.update()) need = true;
      if (R1.selected !== sel) { sel = R1.selected; need = true; }
      if (!need || !stage.isConnected) return;
      need = false; pose(); highlight(); renderer.render(scene, camera); placeLabels();
    }
    syncUI(); raf = requestAnimationFrame(frame);

    A.dz = {
      set: function (v) { t = target = Math.max(0, Math.min(1, v)); need = true; syncUI(); frameCam(); },
      get t() { return t; },
      destroy: function () {
        cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        controls.dispose();
        disposables.forEach(function (d) { d.dispose(); });
        if (scene.environment) scene.environment.dispose(); if (pmrem) pmrem.dispose();
        renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
      }
    };
    R1.despiece = A.dz;
  }

  R1.despieceView = function (cfg) {
    return {
      titulo: cfg.titulo, fase: 4, aria: cfg.aria, nota: cfg.nota,
      partes: cfg.parts.map(function (p) { return p[0]; }),
      mount: function (host, api) { mount(host, api, cfg); },
      destroy: function (api) { if (api.state.dz) { api.state.dz.destroy(); if (R1.despiece === api.state.dz) R1.despiece = null; } }
    };
  };
})();
