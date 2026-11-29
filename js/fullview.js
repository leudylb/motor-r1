/* Pantalla completa del mapa 3D: solo el motor, sin la interfaz.
   Usa la API de pantalla completa del navegador; donde no existe (iPhone), ocupa toda la ventana.
   Un mando mínimo (reproducir / salir) aparece al mover el ratón o tocar, y se oculta solo. Teclas: F entra o sale, Esc sale. */
(function () {
  'use strict';
  var R1 = window.R1;
  function init() {
    var host = document.getElementById('map3d'); if (!host || host.querySelector('.fv-open')) return;
    var open = R1.h('button', { class: 'fv-open', type: 'button', title: 'Pantalla completa (F)', 'aria-label': 'Ver el motor a pantalla completa, sin la interfaz' },
      '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    var bar = R1.h('div', { class: 'fv-bar', role: 'toolbar', 'aria-label': 'Pantalla completa' },
      '<button type="button" class="fv-btn" data-fv-play></button>' +
      '<button type="button" class="fv-btn" data-fv-exit aria-label="Salir de pantalla completa">✕ Salir</button>');
    host.appendChild(open); host.appendChild(bar);
    var playB = bar.querySelector('[data-fv-play]'), timer = 0, on = false, fitted = false;
    function syncPlay() { var p = R1.clock.playing; playB.textContent = p ? '❚❚ Pausar' : '▶ Reproducir'; playB.setAttribute('aria-pressed', p ? 'true' : 'false'); }
    function wake() {
      if (!on) return; host.classList.remove('fv-idle'); clearTimeout(timer);
      timer = setTimeout(function () { if (!bar.contains(document.activeElement)) host.classList.add('fv-idle'); }, 2500);
    }
    function nativeFs() { return document.fullscreenElement || document.webkitFullscreenElement; }
    function enter() {
      if (on) return; on = true; host.classList.add('fv-on'); document.documentElement.classList.add('fv-lock');
      var rq = host.requestFullscreen || host.webkitRequestFullscreen;
      if (rq) { try { var pr = rq.call(host); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
      syncPlay(); wake(); host.focus({ preventScroll: true });
      // en pantallas verticales (teléfono) alejar la cámara para que quepa el motor entero
      setTimeout(function () { var asp = host.clientWidth / Math.max(1, host.clientHeight); fitted = asp < 0.9;
        if (fitted && R1.map3d && R1.map3d.view) { var k = Math.min(2.4, 1.05 / asp); R1.map3d.view([640 * k, 420 * k, 780 * k], [0, 40, 0]); } }, 120);
      if (R1.toast) R1.toast('Pantalla completa: Esc o «Salir» para volver');
    }
    function exit() {
      if (!on) return; on = false; clearTimeout(timer);
      host.classList.remove('fv-on', 'fv-idle'); document.documentElement.classList.remove('fv-lock');
      if (nativeFs()) { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { try { var pr = ex.call(document); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} } }
      if (R1.nxFit) setTimeout(function () { R1.nxFit(true); }, 150);
      else if (fitted && R1.map3d && R1.map3d.view) setTimeout(function () { R1.map3d.view([640, 420, 780], [0, 40, 0]); }, 120);
      fitted = false; open.focus({ preventScroll: true });
    }
    open.addEventListener('click', function (e) { e.stopPropagation(); enter(); });
    bar.addEventListener('click', function (e) { e.stopPropagation(); });
    bar.querySelector('[data-fv-exit]').addEventListener('click', exit);
    playB.addEventListener('click', function () { R1.setPlaying(!R1.clock.playing); syncPlay(); wake(); });
    ['pointermove', 'pointerdown', 'wheel', 'keydown'].forEach(function (ev) { host.addEventListener(ev, wake, { passive: true }); });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) { document.addEventListener(ev, function () { if (on && !nativeFs()) exit(); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && on) { exit(); return; }
      var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.key === 'f' || e.key === 'F') && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!on && !host.offsetWidth) return;   // el motor 3D no está a la vista
        e.preventDefault(); on ? exit() : enter();
      }
    });
    setInterval(function () { if (on) syncPlay(); }, 500);
    R1.fullView = { enter: enter, exit: exit, get on() { return on; } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
