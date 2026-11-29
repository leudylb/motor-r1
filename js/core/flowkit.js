/* Motor común de los cortes 3D «en acción» con fluidos (admisión, escape): escena, piezas tocables, tramos paso a paso,
   recorridos con gotas que avanzan al ritmo del cigüeñal compartido, etiquetas numeradas y encuadre en pantallas estrechas.
   Uso: window.R1_VIEWS.x = R1.flowView({ titulo, fase, aria, nota, partes, steps: [{t, d}], cam, target, dist, fit: [ancho/2, alto/2],
        controls: '<html de botones>', build: function (H) { …; return { labels: [[id, nombre, objeto, x, y, z]], frame: fn(H, dt, dPhi, phi), onStep: fn(s) }; } }) */
(function () {
  'use strict';
  var R1 = window.R1;

  // Fluido continuo dentro de un recorrido, con un shader propio (dibujo ILUSTRATIVO):
  //  · líquido: centro más intenso, borde más claro (como un líquido visto a través), reflejos y ondas que corren a lo largo;
  //  · humo / gas (opt.soft): bordes difusos, remolinos que se mueven y se deshacen al final del recorrido.
  // R1.liquid(THREE, curva, largo, {r, color, gap, op, col, closed, noDepth, order, grow, soft, glow, wobble})
  //   → {mesh, mat, set(off, rate, visible, colFn), range(u0, u1), dispose()}
  var LIQ_VS = [
    'attribute vec3 color; uniform float uOff, uRep, uWob, uTime; varying vec2 vUv; varying vec3 vN, vV, vC;',
    'void main() {',
    '  vUv = uv; vC = color; vec3 p = position;',
    '  if (uWob > 0.0) { float s = uv.x; p += vec3(sin(s * 9.0 + uTime * 1.7), cos(s * 7.0 + uTime * 1.3) * 0.6, sin(s * 5.0 - uTime * 1.1)) * uWob * s; }',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz;',
    '  gl_Position = projectionMatrix * mv;',
    '}'].join('\n');
  var LIQ_FS = [
    'uniform float uOff, uRep, uOpacity, uTime, uSoft, uGlow, uFade; varying vec2 vUv; varying vec3 vN, vV, vC;',
    'float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'void main() {',
    '  vec3 N = normalize(vN), V = normalize(vV); if (!gl_FrontFacing) N = -N;',
    '  float edge = 1.0 - abs(dot(N, V));',            // 0 en el centro, 1 en el borde
    '  float x = vUv.x * uRep - uOff;',               // coordenada a lo largo que avanza con el fluido
    '  vec2 q = vec2(x * 2.0, vUv.y * 3.0);',
    '  float n = vn(q) * 0.6 + vn(q * 2.3 + 7.1) * 0.4;',
    '  vec3 c = vC; float a;',
    '  if (uSoft > 0.5) {',
    '    float sw = vn(vec2(x * 1.3 + uTime * 0.25, vUv.y * 4.0 + sin(x) * 0.8)) * 0.65 + vn(q * 3.1 - uTime * 0.3) * 0.35;',
    '    a = pow(1.0 - edge, 1.3) * (0.35 + 0.75 * sw);',
    '    if (uFade > 0.5) a *= smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.55, 1.0, vUv.x));',
    '    c *= 0.85 + 0.3 * sw; c += uGlow * vC * pow(1.0 - edge, 3.0) * 0.8;',
    '  } else {',
    '    vec3 L = normalize(vec3(0.35, 0.85, 0.4));',
    '    float spec = pow(max(dot(reflect(-L, N), V), 0.0), 28.0);',
    '    float band = smoothstep(0.55, 0.95, sin(x * 6.2832) * 0.5 + 0.5);',
    '    float ripple = smoothstep(0.62, 0.9, n);',
    '    c = mix(vC * 0.78, vC * 1.25 + 0.12, edge * edge) + vC * band * 0.18;',
    '    c += (spec * (0.55 + 0.6 * ripple) + ripple * 0.12) * vec3(1.0);',
    '    a = 0.72 + 0.28 * edge;',
    '  }',
    '  gl_FragColor = vec4(c, a * uOpacity);',
    '  gl_FragColor = linearToOutputTexel(gl_FragColor);',
    '}'].join('\n');
  R1.liquid = function (THREE, c, len, opt) {
    var gap = opt.gap || 40;
    var segs = Math.max(8, Math.round(len / 6)), rad = 12;
    var geo = new THREE.TubeGeometry(c, segs, opt.r || 3, rad, !!opt.closed);
    if (opt.grow) {   // radio variable a lo largo (p. ej. un penacho de humo que se ensancha)
      var pa = geo.attributes.position, ctr = new THREE.Vector3(), pv = new THREE.Vector3();
      for (var gi = 0; gi <= segs; gi++) {
        c.getPointAt(Math.min(1, gi / segs), ctr); var sc = opt.grow(gi / segs);
        for (var gj = 0; gj <= rad; gj++) { var gk = gi * (rad + 1) + gj; pv.fromBufferAttribute(pa, gk).sub(ctr).multiplyScalar(sc).add(ctr); pa.setXYZ(gk, pv.x, pv.y, pv.z); }
      }
      pa.needsUpdate = true; geo.computeBoundingSphere();
    }
    var cols = new Float32Array(geo.attributes.position.count * 3), base = new THREE.Color(opt.color == null ? 0xffffff : opt.color);
    for (var ci = 0; ci < cols.length; ci += 3) { cols[ci] = base.r; cols[ci + 1] = base.g; cols[ci + 2] = base.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    var op = opt.op || 0.9;
    var U = { uOff: { value: 0 }, uRep: { value: Math.max(1, len / gap) }, uOpacity: { value: op }, uTime: { value: 0 },
      uSoft: { value: opt.soft ? 1 : 0 }, uGlow: { value: opt.glow || 0 }, uWob: { value: opt.wobble || 0 }, uFade: { value: opt.fade ? 1 : 0 } };
    var mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: LIQ_VS, fragmentShader: LIQ_FS, transparent: true, depthWrite: false,
      depthTest: !opt.noDepth, side: opt.soft ? THREE.DoubleSide : THREE.FrontSide });
    mat.opacity = op;
    var mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = opt.order || 2;
    mesh.onBeforeRender = function () { U.uOpacity.value = mat.opacity; };
    var tc = new THREE.Color(), t0 = performance.now();
    return {
      mesh: mesh,
      set: function (off, rate, vis, colFn) {
        mesh.visible = vis; if (!vis) return;
        U.uOff.value = off / gap; U.uTime.value = (performance.now() - t0) / 1000;
        mat.opacity = op * Math.max(0.15, Math.min(1, rate));
        var fn = colFn || opt.col;
        if (fn) {
          for (var i = 0; i <= segs; i++) {
            fn(i / segs, tc);
            for (var j = 0; j <= rad; j++) { var k = (i * (rad + 1) + j) * 3; cols[k] = tc.r; cols[k + 1] = tc.g; cols[k + 2] = tc.b; }
          }
          geo.attributes.color.needsUpdate = true;
        }
      },
      // dibuja solo el tramo entre u0 y u1 (0…1): un «golpe» de fluido que avanza
      range: function (u0, u1) {
        var a = Math.max(0, Math.floor(Math.min(u0, u1) * segs)), b = Math.min(segs, Math.ceil(Math.max(u0, u1) * segs));
        geo.setDrawRange(a * rad * 6, Math.max(0, b - a) * rad * 6);
      },
      mat: mat,
      dispose: function () { geo.dispose(); mat.dispose(); }
    };
  };

  R1.flowView = function (cfg) {
    function mount(host, api) {
      var THREE = window.THREE, A = api.state;
      host.innerHTML =
        '<div class="dz-bar">' +
          '<button class="btn sm" type="button" data-s="-1">◀ Anterior</button><button class="btn sm primary" type="button" data-s="1">Siguiente ▶</button>' +
          '<button class="btn sm" type="button" data-all>Todo el recorrido</button><span class="small" data-cnt></span>' +
        '</div>' + (cfg.controls ? '<div class="dz-bar">' + cfg.controls + '</div>' : '') +
        '<div class="dz-stage" tabindex="0" aria-label="' + R1.esc(cfg.aria) + '. Arrastra para girar, Ctrl + rueda o pellizco para acercar."><div class="dz-lbls"></div></div>' +
        '<p class="small fk-state" data-state aria-live="polite"></p>' +
        '<div class="dz-step" aria-live="polite"><b data-st></b><p data-sd></p></div>';
      var stage = host.querySelector('.dz-stage'), lblBox = host.querySelector('.dz-lbls');
      if (!THREE) { stage.innerHTML = '<p class="small" style="padding:12px">No se pudo cargar three.js.</p>'; return; }
      var renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0); }
      catch (e) { stage.innerHTML = '<p class="small" style="padding:12px">Este navegador no permite gráficos 3D (WebGL). El corte 2D del recorrido del aire funciona igual.</p>'; return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
      stage.insertBefore(renderer.domElement, lblBox);
      var scene = new THREE.Scene(), pmrem = null;
      if (THREE.RoomEnvironment) { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; }
      scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4450, 0.6));
      var dl = new THREE.DirectionalLight(0xffffff, 1.0); dl.position.set(-300, 500, 400); scene.add(dl);
      var camera = new THREE.PerspectiveCamera(34, 1.6, 5, 6000); camera.position.fromArray(cfg.cam);
      var controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.target.fromArray(cfg.target); controls.enableDamping = !R1.reduceMotion; controls.dampingFactor = 0.12; controls.minDistance = 180; controls.maxDistance = 1800; controls.enablePan = false;
      if (controls.listenToKeyEvents) controls.listenToKeyEvents(stage);
      if (R1.wheelGuard) R1.wheelGuard(controls, renderer.domElement, stage);
      controls.update();

      var disposables = [], pickables = [], paths = [], step = 0, need = true;
      function std(c, m, r) { var mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), metalness: m, roughness: r }); disposables.push(mt); return mt; }
      function geo(g) { disposables.push(g); return g; }
      function mesh(parent, g, mt, part, steps) {
        var m = new THREE.Mesh(g, mt.clone()); disposables.push(m.material);
        m.userData.part = part; m.userData.steps = steps || []; m.userData.base = m.material.color.clone(); parent.add(m); if (part) pickables.push(m); return m;
      }
      function see(m, op) { m.material.transparent = true; m.material.opacity = op; m.material.depthWrite = false; return m; }
      function ghost(g, pos) {
        var mt = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.3, roughness: 0.6, transparent: true, opacity: 0.1, depthWrite: false }); disposables.push(mt);
        var m = new THREE.Mesh(geo(g), mt); m.position.copy(pos); scene.add(m);
        var ed = new THREE.LineSegments(geo(new THREE.EdgesGeometry(g)), new THREE.LineBasicMaterial({ color: 0x8a949e, transparent: true, opacity: 0.35 })); disposables.push(ed.material); ed.position.copy(pos); scene.add(ed);
        return m;
      }
      function cylX(r, len, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 32); g.rotateZ(Math.PI / 2); return geo(g); }
      function cylZ(r, len, seg) { var g = new THREE.CylinderGeometry(r, r, len, seg || 32); g.rotateX(Math.PI / 2); return geo(g); }
      var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
      // recorrido: tubo transparente (o manguera maciza) + líquido que corre por dentro. opt: color, r, gap, speed, free, solid (color de tubo macizo), part, rate(), col(u, color)
      function route(pts, steps, opt) {
        opt = opt || {};
        var col = new THREE.Color(opt.color == null ? 0x6fb6ef : opt.color).convertSRGBToLinear();
        var c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), len = c.getLength();
        var tm = opt.solid != null ? std(opt.solid, 0.6, 0.4) : new THREE.MeshStandardMaterial({ color: col.clone(), metalness: 0.1, roughness: 0.3, transparent: true, opacity: opt.free ? 0 : 0.28, depthWrite: false });
        if (opt.solid == null) disposables.push(tm); else if (opt.op) { tm.transparent = true; tm.opacity = opt.op; tm.depthWrite = false; }
        var tube = new THREE.Mesh(geo(new THREE.TubeGeometry(c, Math.max(8, Math.round(len / 8)), opt.r || 5, 10, false)), tm); scene.add(tube);
        if (opt.part) { tube.userData = { part: opt.part, steps: steps, base: tm.color.clone() }; pickables.push(tube); }
        var liq = null;
        if ((opt.gap || 24) < 300) {
          liq = R1.liquid(THREE, c, len, { r: opt.free ? Math.max(opt.r || 3, 6.5) : (opt.r || 5) * 0.62, color: col, gap: (opt.gap || 24) * 2.2, col: opt.col, soft: !!opt.free, glow: opt.glow || 0 });
          disposables.push(liq); scene.add(liq.mesh);
        }
        var P = { c: c, len: len, tube: tube, liq: liq, steps: steps, off: Math.random() * len, speed: opt.speed || 1, free: !!opt.free, solid: opt.solid != null, rate: opt.rate, col: opt.col, color: col };
        paths.push(P); return P;
      }
      var H = { THREE: THREE, scene: scene, host: host, stage: stage, std: std, geo: geo, mesh: mesh, see: see, ghost: ghost, cylX: cylX, cylZ: cylZ, V: V, route: route,
        need: function () { need = true; }, get step() { return step; }, state: host.querySelector('[data-state]') };
      var B = cfg.build(H) || {};

      var lbls = (B.labels || []).map(function (p, i) {
        var b = R1.h('button', { type: 'button', class: 'dz-lbl', 'data-part': p[0], 'aria-label': p[1] + ' (abrir ficha)' }, '<b>' + (i + 1) + '</b><span>' + R1.esc(p[1]) + '</span>');
        lblBox.appendChild(b); return { el: b, id: p[0], a: p };
      });
      api.legend = (B.labels || []).map(function (p, i) { return { num: i + 1, name: p[1], id: p[0] }; });

      var ui = { st: host.querySelector('[data-st]'), sd: host.querySelector('[data-sd]'), cnt: host.querySelector('[data-cnt]') };
      var S = cfg.steps;
      function setStep(s) {
        step = Math.max(0, Math.min(S.length - 1, s));
        ui.st.textContent = S[step].t; ui.sd.textContent = S[step].d;
        ui.cnt.textContent = step ? 'Tramo ' + step + ' de ' + (S.length - 1) : '';
        host.querySelector('[data-s="-1"]').disabled = step === 0; host.querySelector('[data-s="1"]').disabled = step === S.length - 1;
        if (B.onStep) B.onStep(step);
        need = true;
      }
      R1.$$('[data-s]', host).forEach(function (b) { b.addEventListener('click', function () { setStep(step + (+b.getAttribute('data-s'))); }); });
      host.querySelector('[data-all]').addEventListener('click', function () { setStep(0); });
      var PART_STEP = {}; S.forEach(function (s, i) { if (i) pickables.forEach(function (m) { if (m.userData.steps.indexOf(i) >= 0 && PART_STEP[m.userData.part] == null) PART_STEP[m.userData.part] = i; }); });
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

      var W = 1, Hh = 1, v3 = new THREE.Vector3(), lastNarrow = null, fit = cfg.fit || [220, 200];
      function resize() {
        W = stage.clientWidth || 1; Hh = stage.clientHeight || 1; renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.fov = W < 600 ? 46 : 34; camera.updateProjectionMatrix();
        var narrow = W < 600; if (narrow !== lastNarrow) { lastNarrow = narrow; var t = Math.tan(camera.fov * Math.PI / 360), d = narrow ? Math.max(fit[1] / t, fit[0] / (t * camera.aspect)) * 1.25 : cfg.dist; v3.copy(camera.position).sub(controls.target).setLength(d); camera.position.copy(controls.target).add(v3); controls.update(); }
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
      }
      var raf = 0, phi = R1.clock.phi || 0, lastTot = R1.clock.total || 0, last = performance.now();
      function frame(now) {
        raf = requestAnimationFrame(frame);
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        var tot = R1.clock.total || 0, dPhi = tot - lastTot; lastTot = tot;
        if (dPhi) { phi += dPhi; need = true; }
        if (controls.update()) need = true;
        if (!need || !stage.isConnected) return;
        need = false;
        if (B.frame) B.frame(H, dt, dPhi, phi);
        var adv = dPhi * 0.24;
        paths.forEach(function (P) {
          var inStep = !step || P.steps.indexOf(step) >= 0, rate = P.rate ? P.rate() : 1, vis = inStep && rate > 0.001;
          if (!P.solid) P.tube.material.opacity = P.free ? 0 : inStep ? (step ? 0.45 : 0.28) : 0.05;
          if (!P.liq) return;
          if (vis) { P.off = (P.off + adv * P.speed * rate) % P.len; if (P.off < 0) P.off += P.len; }
          P.liq.set(P.off, rate, vis);
        });
        paint();
        renderer.render(scene, camera);
        lbls.forEach(function (o) {
          var a = o.a; v3.set(a[3], a[4], a[5]); a[2].localToWorld(v3); v3.project(camera);
          var vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; o.el.hidden = !vis; if (!vis) return;
          o.el.style.transform = 'translate(' + ((v3.x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * Hh).toFixed(1) + 'px)';
          o.el.classList.toggle('named', W >= 600 && (!step || PART_STEP[o.id] === step || o.id === R1.selected)); o.el.classList.toggle('on', o.id === R1.selected);
        });
      }
      var selWatch = setInterval(function () { need = true; }, 400);
      setStep(0); raf = requestAnimationFrame(frame);
      A.fk = { destroy: function () {
        cancelAnimationFrame(raf); clearInterval(selWatch); if (ro) ro.disconnect(); if (B.destroy) B.destroy();
        controls.dispose(); disposables.forEach(function (d) { if (d.dispose) d.dispose(); });
        if (scene.environment) scene.environment.dispose(); if (pmrem) pmrem.dispose();
        renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
      } };
    }
    return { titulo: cfg.titulo, fase: cfg.fase, crank: true, aria: cfg.aria, nota: cfg.nota, partes: cfg.partes, mount: mount,
      destroy: function (api) { if (api.state.fk) api.state.fk.destroy(); } };
  };
})();
