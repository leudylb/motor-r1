/* Acelerador y sonido sintetizado.
   Velocidad media del pistón y explosiones por segundo: CALCULADO a partir de la carrera (50,9 mm, manual).
   Rango: ralentí (1200 rpm, manual) a zona roja (14 000 rpm, manual).
   El sonido es SINTETIZADO con Web Audio, no una grabación: compara el ritmo crossplane (270-180-90-180)
   con un cigüeñal plano (180-180-180-180, comparación ilustrativa). */
(function () {
  'use strict';
  var R1 = window.R1, K = R1.K;
  var ac = null, master = null, timer = null, nextT = 0, idx = 0, mode = 'cross', rpm = 1300, playing = false;
  var CROSS = [270, 180, 90, 180], FLAT = [180, 180, 180, 180];

  function ensureAudio() {
    if (ac) return true;
    var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return false;
    // iPhone: que el sonido salga aunque el interruptor de silencio esté puesto (Safari 17 o posterior)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* no disponible */ }
    ac = new Ctx();
    // cadena: explosiones → saturación suave → compresor → filtro → salida, con un eco corto de «sala»
    master = ac.createGain(); master.gain.value = 0.55;
    var sat = ac.createWaveShaper(), curve = new Float32Array(1024);
    for (var i = 0; i < 1024; i++) { var x = i / 511.5 - 1; curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
    sat.curve = curve;
    var comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.12;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9500;
    var dly = ac.createDelay(0.2), fb = ac.createGain(), wet = ac.createGain(); dly.delayTime.value = 0.045; fb.gain.value = 0.28; wet.gain.value = 0.22;
    master.connect(sat); sat.connect(comp); comp.connect(lp); lp.connect(ac.destination);
    lp.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(ac.destination);
    // timbre metálico: dos resonancias de tubo (filtros peine con realimentación), como un escape de titanio que «canta»
    metal = ac.createGain(); metal.gain.value = 1; metal.connect(master);
    [[1 / 1180, 0.74], [1 / 1730, 0.62], [1 / 640, 0.55]].forEach(function (c) {
      var d = ac.createDelay(0.01), f = ac.createGain(), damp = ac.createBiquadFilter(), o = ac.createGain();
      d.delayTime.value = c[0]; f.gain.value = c[1]; damp.type = 'lowpass'; damp.frequency.value = 7000; o.gain.value = 0.32;
      metal.connect(d); d.connect(damp); damp.connect(f); f.connect(d); d.connect(o); o.connect(master);
    });
    return true;
  }
  var metal = null;
  var noiseBuf = null;
  function noise() {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.4), ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var n = ac.createBufferSource(); n.buffer = noiseBuf; n.playbackRate.value = 0.9 + Math.random() * 0.2; return n;
  }
  function env(g, t, peak, att, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec); }
  // una explosión (SINTETIZADA, ilustrativa): golpe grave de la combustión, chasquido de la llama y retumbo del escape.
  // cyl (1-4) varía un poco el tono y coloca el sonido de izquierda a derecha, como los cilindros vistos de frente.
  function pulse(t, strength, cyl, lite) {   // lite: a muchas rpm se omiten los detalles finos para no saturar el navegador
    var s = strength || 0.7, v = cyl ? [0, -0.04, 0.03, -0.02, 0.05][cyl] : (Math.random() - 0.5) * 0.08;
    var out = ac.createGain(); out.gain.value = 1;
    if (ac.createStereoPanner) { var pan = ac.createStereoPanner(); pan.pan.value = cyl ? [0, -0.45, -0.15, 0.15, 0.45][cyl] : 0; out.connect(pan); pan.connect(master); } else out.connect(master);
    // 1) golpe grave: la presión de la combustión empuja el pistón
    var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(92 * (1 + v), t); o.frequency.exponentialRampToValueAtTime(38, t + 0.11);
    env(g, t, 1.0 * s, 0.003, 0.14); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
    // 2) chasquido: el frente de llama, ruido agudo muy corto
    var n1 = noise(), b1 = ac.createBiquadFilter(), g1 = ac.createGain(); b1.type = 'bandpass'; b1.frequency.value = 2400 * (1 + v); b1.Q.value = 0.9;
    env(g1, t, 0.55 * s, 0.001, 0.03); n1.connect(b1); b1.connect(g1); g1.connect(out); n1.start(t); n1.stop(t + 0.06);
    // 3) retumbo del escape: el pulso de gas recorre el colector (resonancia grave con un poco de retraso); pasa también por las resonancias de tubo
    var n2 = noise(), b2 = ac.createBiquadFilter(), g2 = ac.createGain(), t2 = t + 0.012; b2.type = 'bandpass'; b2.frequency.value = 230 * (1 + v); b2.Q.value = 2.2;
    env(g2, t2, 1.2 * s, 0.006, 0.22); n2.connect(b2); b2.connect(g2); g2.connect(out); n2.start(t2); n2.stop(t2 + 0.3);
    // aspereza metálica del escape: diente de sierra saturado y filtrado en medios-agudos
    var o3 = ac.createOscillator(), g3 = ac.createGain(); o3.type = 'sawtooth'; o3.frequency.setValueAtTime(116 * (1 + v), t2); o3.frequency.exponentialRampToValueAtTime(74, t2 + 0.14);
    var bp3 = ac.createBiquadFilter(); bp3.type = 'bandpass'; bp3.frequency.value = 950 * (1 + v); bp3.Q.value = 2.5;
    env(g3, t2, 0.42 * s, 0.004, 0.15); o3.connect(bp3); bp3.connect(g3); g3.connect(out); if (metal) g3.connect(metal); o3.start(t2); o3.stop(t2 + 0.22);
    var n4 = noise(), b4 = ac.createBiquadFilter(), g4 = ac.createGain(); b4.type = 'highpass'; b4.frequency.value = 1800;
    env(g4, t2, 0.3 * s, 0.002, 0.07); n4.connect(b4); b4.connect(g4); if (metal) g4.connect(metal); else g4.connect(out); n4.start(t2); n4.stop(t2 + 0.1);
    if (lite) return;
    // 4) «clinc» metálico: parciales inarmónicos que suenan y se apagan rápido, como piezas de acero que vibran
    [1, 2.32, 4.25, 6.63].forEach(function (r, k) {
      var om = ac.createOscillator(), gm = ac.createGain(); om.type = 'sine'; om.frequency.value = 780 * r * (1 + v);
      env(gm, t, (0.16 / (k + 1)) * s, 0.001, 0.12 - k * 0.02); om.connect(gm); gm.connect(out); om.start(t); om.stop(t + 0.16);
    });
    // 5) tictac de la distribución: dos golpecitos agudos de las levas y las válvulas
    [0.034, 0.061].forEach(function (dt, k) {
      var nt = noise(), ht = ac.createBiquadFilter(), gt = ac.createGain(), tt = t + dt + v * 0.01; ht.type = 'bandpass'; ht.frequency.value = 6200 + k * 1400; ht.Q.value = 6;
      env(gt, tt, 0.22 * s, 0.0008, 0.012); nt.connect(ht); ht.connect(gt); gt.connect(out); nt.start(tt); nt.stop(tt + 0.03);
    });
  }
  function schedule() {
    var gaps = mode === 'cross' ? CROSS : FLAT, degPerSec = rpm / 60 * 360;
    while (nextT < ac.currentTime + 0.12) {
      pulse(nextT, 0.8, mode === 'cross' ? K.ORDER[idx % 4] : [1, 2, 4, 3][idx % 4], rpm > 4500);
      nextT += gaps[idx % 4] / degPerSec; idx++;
    }
  }
  function start() {
    if (!ensureAudio()) return false;
    if (ac.state === 'suspended') ac.resume();
    nextT = ac.currentTime + 0.05; idx = 0; playing = true;
    timer = setInterval(schedule, 25); schedule();
    return true;
  }
  // una explosión suelta, para sincronizar el sonido con el mapa 3D (mismo sonido sintetizado)
  R1.enginePulse = function (strength, cyl) {
    if (!ensureAudio()) return false;
    if (ac.state === 'suspended') ac.resume();
    pulse(ac.currentTime + 0.01, strength || 0.7, cyl); return true;
  };
  R1.stopAudio = function () { playing = false; if (timer) clearInterval(timer); timer = null; var b = document.getElementById('sndBtn'); if (b) { b.textContent = '▶ Escuchar (sonido sintetizado)'; b.setAttribute('aria-pressed', 'false'); } };

  R1.initThrottle = function (host) {
    host.innerHTML =
      '<div class="card rpm">' +
      '<h2 style="margin:0 0 4px;font-family:var(--display)">Acelerador</h2>' +
      '<p class="small" style="margin:0 0 8px">Mueve el control desde el ralentí (1200 rpm) hasta la zona roja (14 000 rpm), ambos del manual del propietario. Los resultados se calculan con la carrera de 50,9 mm.</p>' +
      '<label class="ctl" style="display:block"><span>Régimen del motor: <output id="rpmO" style="font-size:20px">1300 rpm</output></span>' +
      '<input type="range" id="rpm" min="' + K.IDLE[0] + '" max="' + K.REDLINE + '" step="50" value="1300" aria-label="Régimen del motor en rpm"></label>' +
      '<div class="gauges">' +
      '<div class="gauge"><div class="k">Velocidad media del pistón</div><div class="v" id="gPs">–</div><div class="f">calculado: 2 × 0,0509 m × rpm ÷ 60 <span class="tag calculado">Calculado</span></div></div>' +
      '<div class="gauge"><div class="k">Explosiones por segundo (motor)</div><div class="v" id="gEx">–</div><div class="f">calculado: rpm ÷ 60 × 4 cilindros ÷ 2 vueltas <span class="tag calculado">Calculado</span></div></div>' +
      '<div class="gauge"><div class="k">Explosiones por segundo (cada cilindro)</div><div class="v" id="gEc">–</div><div class="f">calculado: rpm ÷ 120 <span class="tag calculado">Calculado</span></div></div>' +
      '<div class="gauge"><div class="k">Vueltas del árbol de levas por segundo</div><div class="v" id="gCam">–</div><div class="f">calculado: rpm ÷ 60 ÷ 2 <span class="tag calculado">Calculado</span></div></div>' +
      '</div>' +
      '<p class="small" id="rpmZone"></p>' +
      '</div>' +
      '<div class="card" style="margin-top:12px">' +
      '<h2 style="margin:0 0 4px;font-family:var(--display)">¿Por qué suena distinto el crossplane?</h2>' +
      '<p style="margin:0 0 8px">En el crossplane las 4 explosiones de cada ciclo llegan con separaciones desiguales: <b>270°, 180°, 90° y 180°</b> (fichas de Yamaha). En un cigüeñal plano llegan cada 180°. Escucha la diferencia de ritmo.</p>' +
      '<p class="note"><b>Sonido sintetizado</b> con el navegador: no es una grabación de la moto. Solo reproduce el ritmo de las explosiones. El cigüeñal plano es una comparación ilustrativa (no existe en la R1).</p>' +
      '<div class="bar"><button class="btn primary" id="sndBtn" type="button" aria-pressed="false">▶ Escuchar (sonido sintetizado)</button>' +
      '<span class="chips" role="radiogroup" aria-label="Tipo de cigüeñal"><button class="chip" type="button" role="radio" aria-checked="true" data-m="cross">Crossplane 270-180-90-180</button><button class="chip" type="button" role="radio" aria-checked="false" data-m="flat">Plano 180-180-180-180</button></span></div>' +
      '<svg id="rhythm" class="draw" viewBox="0 0 720 120" role="img" aria-label="Ritmo de explosiones en dos vueltas del cigüeñal"></svg>' +
      '</div>';
    var rg = host.querySelector('#rpm');
    function upd() {
      rpm = +rg.value;
      host.querySelector('#rpmO').textContent = R1.fmtInt(rpm) + ' rpm';
      host.querySelector('#gPs').textContent = R1.fmt(2 * 0.0509 * rpm / 60, 1) + ' m/s';
      host.querySelector('#gEx').textContent = R1.fmt(rpm / 30, 0);
      host.querySelector('#gEc').textContent = R1.fmt(rpm / 120, 1);
      host.querySelector('#gCam').textContent = R1.fmt(rpm / 120, 1);
      var z = host.querySelector('#rpmZone');
      z.textContent = rpm <= K.IDLE[1] ? 'Zona de ralentí según el manual: 1200-1400 rpm.' : (rpm >= K.REDLINE ? 'Zona roja del tacómetro (manual del propietario).' : 'A estas vueltas un pistón recorre su carrera de 50,9 mm ' + R1.fmtInt(rpm * 2 / 60) + ' veces por segundo.');
      rg.setAttribute('aria-valuetext', R1.fmtInt(rpm) + ' rpm');
    }
    rg.addEventListener('input', upd); upd();
    // ---- fase 3: embrague y caja según la marcha (relaciones del manual)
    var T = R1.trans, gc = R1.h('div', { class: 'card', style: 'margin-top:12px' });
    var gh = '<h2 style="margin:0 0 4px;font-family:var(--display)">Embrague y caja</h2>' +
      '<p class="small" style="margin:0 0 8px">Con el régimen de arriba y la marcha elegida, así gira cada parte. Relaciones del manual del propietario: primaria 1,634, secundaria 2,563.</p>' +
      '<div class="bar"><span class="chips" role="radiogroup" aria-label="Marcha">';
    ['N', 1, 2, 3, 4, 5, 6].forEach(function (g, i) { gh += '<button class="chip" type="button" role="radio" data-tg="' + (i ? g : 0) + '">' + g + '</button>'; });
    gh += '</span><button class="chip" type="button" data-cl aria-pressed="false">Maneta del embrague apretada</button></div>' +
      '<div class="gauges">' +
      '<div class="gauge"><div class="k">Campana del embrague</div><div class="v" id="tBas">–</div><div class="f">rpm ÷ 1,634 <span class="tag calculado">Calculado</span></div></div>' +
      '<div class="gauge"><div class="k">Eje secundario de la caja</div><div class="v" id="tOut">–</div><div class="f">campana ÷ relación de la marcha <span class="tag calculado">Calculado</span></div></div>' +
      '<div class="gauge"><div class="k">Rueda trasera</div><div class="v" id="tWh">–</div><div class="f">eje secundario ÷ 2,563 <span class="tag calculado">Calculado</span></div></div>' +
      '<div class="gauge"><div class="k">Velocidad teórica</div><div class="v" id="tKmh">–</div><div class="f">rueda × 2,013 m (neumático 190/55ZR17 de la R1) <span class="tag calculado">Calculado</span></div></div>' +
      '</div><p class="small">La velocidad es teórica: no tiene en cuenta que el neumático se estira a alta velocidad ni que patina. La circunferencia sale del tamaño del neumático: 17 × 25,4 + 2 × 190 × 0,55 = 640,8 mm de diámetro.</p>';
    gc.innerHTML = gh; host.insertBefore(gc, host.children[1]);
    function updT() {
      T.rpm = rpm;
      var sp = T.speeds(rpm);
      gc.querySelector('#tBas').textContent = R1.fmtInt(sp.basket) + ' rpm';
      gc.querySelector('#tOut').textContent = T.gear && T.clutch < 0.5 ? R1.fmtInt(sp.out) + ' rpm' : '0';
      gc.querySelector('#tWh').textContent = T.gear && T.clutch < 0.5 ? R1.fmtInt(sp.wheel) + ' rpm' : '0';
      gc.querySelector('#tKmh').textContent = T.gear && T.clutch < 0.5 ? R1.fmtInt(sp.kmh) + ' km/h' : '–';
      gc.querySelectorAll('[data-tg]').forEach(function (b) { var on = +b.getAttribute('data-tg') === T.gear; b.setAttribute('aria-checked', on); });
      gc.querySelector('[data-cl]').setAttribute('aria-pressed', T.clutch > 0.5 ? 'true' : 'false');
    }
    gc.querySelectorAll('[data-tg]').forEach(function (b) { b.addEventListener('click', function () { T.set('gear', +b.getAttribute('data-tg')); updT(); }); });
    gc.querySelector('[data-cl]').addEventListener('click', function () { T.set('clutch', T.clutch > 0.5 ? 0 : 1); updT(); });
    rg.addEventListener('input', updT); T.on(updT); updT();
    // ritmo dibujado
    var svg = host.querySelector('#rhythm'), el = R1.el;
    function drawRhythm() {
      svg.innerHTML = '';
      [['Crossplane', CROSS, 30, 'cross'], ['Plano (ilustrativo)', FLAT, 80, 'flat']].forEach(function (r) {
        var t = el('text', { x: 10, y: r[2] + 5, class: 'svgnote', 'font-weight': mode === r[3] ? 700 : 400 }, svg); t.textContent = r[0];
        el('line', { x1: 150, y1: r[2], x2: 710, y2: r[2], stroke: 'var(--line)', 'stroke-width': 2 }, svg);
        var a = 0;
        for (var i = 0; i < 5; i++) { R1.ci(svg, 150 + a / 720 * 560, r[2], 8, '').setAttribute('fill', mode === r[3] ? 'var(--c-power)' : 'var(--muted)'); if (i < 4) { var tx = el('text', { x: 150 + (a + r[1][i] / 2) / 720 * 560, y: r[2] - 12, 'text-anchor': 'middle', class: 'svgnote' }, svg); tx.textContent = r[1][i] + '°'; } a += r[1][i % 4]; }
      });
    }
    drawRhythm();
    host.querySelectorAll('[data-m]').forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-m');
        host.querySelectorAll('[data-m]').forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', on); });
        drawRhythm();
      });
    });
    var sb = host.querySelector('#sndBtn');
    sb.addEventListener('click', function () {
      if (playing) { R1.stopAudio(); return; }
      if (start()) { sb.textContent = '■ Detener sonido'; sb.setAttribute('aria-pressed', 'true'); }
      else sb.textContent = 'Este navegador no permite sonido sintetizado';
    });
  };
})();
