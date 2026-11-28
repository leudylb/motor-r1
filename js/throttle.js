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
    ac = new Ctx();
    master = ac.createGain(); master.gain.value = 0.5;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    master.connect(lp); lp.connect(ac.destination);
    return true;
  }
  var noiseBuf = null;
  function pulse(t, strength) {
    // una explosión: golpe grave + ruido corto
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.05);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * strength, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.08);
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
    var n = ac.createBufferSource(), ng = ac.createGain(); n.buffer = noiseBuf; ng.gain.value = 0.35 * strength;
    n.connect(ng); ng.connect(master); n.start(t);
  }
  function schedule() {
    var gaps = mode === 'cross' ? CROSS : FLAT, degPerSec = rpm / 60 * 360;
    while (nextT < ac.currentTime + 0.12) {
      pulse(nextT, 0.8);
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
  R1.enginePulse = function (strength) {
    if (!ensureAudio()) return false;
    if (ac.state === 'suspended') ac.resume();
    pulse(ac.currentTime + 0.01, strength || 0.7); return true;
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
      '<p class="r1s"><b>En tu R1S:</b> el corte de encendido llega antes. Las pruebas de prensa lo midieron alrededor de 12 200 rpm (otras dicen 12 000 a 12 650). La zona roja de 14 000 rpm es la del manual de la R1. <span class="src">Fuente: ' + R1.srcLine(['p-cw-sibling2016', 'p-autotrader-r1s', 'p-motorcyclist-r1s']) + '</span></p>' +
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
      '</div><p class="small">La velocidad es teórica: no tiene en cuenta que el neumático se estira a alta velocidad ni que patina. La circunferencia sale del tamaño del neumático: 17 × 25,4 + 2 × 190 × 0,55 = 640,8 mm de diámetro. El tamaño del neumático de la R1S no está confirmado.</p>';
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
