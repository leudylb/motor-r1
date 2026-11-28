/* Sección de videos: reproductor con capítulos, tarjetas y ventana emergente desde los cortes. */
(function () {
  'use strict';
  var R1 = window.R1, V = window.R1_VIDEOS || [];
  var byId = {}; V.forEach(function (v) { byId[v.id] = v; });
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  function src(v) { return 'videos/' + v.id + '.mp4'; }
  function poster(v) { return 'videos/posters/' + v.id + '.jpg'; }
  function mmss(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  // un reproductor con capítulos que se resaltan solos
  function buildPlayer(box, v, startAt, autoplay) {
    box.innerHTML = '<div class="player"><video controls playsinline preload="metadata" poster="' + poster(v) + '" src="' + src(v) + '" aria-label="Video: ' + R1.esc(v.titulo) + '"></video>' +
      '<div class="vid-prog" aria-hidden="true"><i></i></div>' +
      '<div class="chapters" role="group" aria-label="Capítulos">' + v.caps.map(function (c, i) { return '<button type="button" class="chip" data-cap="' + i + '"><small>' + mmss(c[0]) + '</small>' + R1.esc(c[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="vid-links">' + v.rel.map(function (r, i) { return '<button type="button" class="btn sm" data-rel="' + i + '">' + R1.esc(r[2]) + ' →</button>'; }).join('') + '</div>' +
      '<details><summary class="small" style="cursor:pointer">Texto del video</summary><ul class="small">' + v.texto.map(function (t) { return '<li>' + R1.esc(t) + '</li>'; }).join('') + '</ul></details>' +
      '<p class="small vid-err" hidden>No se encontró el archivo <code>' + src(v) + '</code>. Los videos se generan con HyperFrames desde <code>videos-src/</code>.</p></div>';
    var vid = box.querySelector('video'), bar = box.querySelector('.vid-prog i'), caps = R1.$$('[data-cap]', box);
    caps.forEach(function (b) { b.addEventListener('click', function () { vid.currentTime = v.caps[+b.getAttribute('data-cap')][0] + 0.05; var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }); });
    R1.$$('[data-rel]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var r = v.rel[+b.getAttribute('data-rel')]; vid.pause(); closeModal();
        if (r[0] === 'view') R1.showView(r[1]); else R1.showSection(r[1]);
        window.scrollTo({ top: 0, behavior: R1.reduceMotion ? 'auto' : 'smooth' });
      });
    });
    vid.addEventListener('timeupdate', function () {
      var t = vid.currentTime, cur = 0;
      v.caps.forEach(function (c, i) { if (t >= c[0]) cur = i; });
      caps.forEach(function (b, i) { b.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
      bar.style.width = (vid.duration ? t / vid.duration * 100 : 0).toFixed(1) + '%';
    });
    vid.addEventListener('error', function () { box.querySelector('.vid-err').hidden = false; });
    if (startAt) vid.addEventListener('loadedmetadata', function () { vid.currentTime = startAt; }, { once: true });
    if (autoplay) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
    return vid;
  }

  R1.initVideos = function (host) {
    var first = V[0];
    host.innerHTML = '<div class="card"><h2 style="margin:0 0 4px;font-family:var(--display)">Videos explicativos</h2>' +
      '<p class="small" style="margin:0 0 12px">Cuatro videos cortos, sin sonido: el texto en pantalla lo explica todo. Usan las mismas cifras y fuentes que las fichas; los dibujos son ilustrativos.</p>' +
      '<div id="vidMain"></div></div>' +
      '<div class="vid-grid">' + V.map(function (v) {
        return '<button type="button" class="vid-card" data-vid="' + v.id + '"><span class="vid-thumb" style="background-image:url(\'' + poster(v) + '\')"><span class="vid-play">' + PLAY + '</span><span class="vid-dur">' + mmss(v.dur) + '</span></span>' +
          '<span class="vid-body"><b>' + R1.esc(v.titulo) + '</b><span>' + R1.esc(v.desc) + '</span></span></button>';
      }).join('') + '</div>';
    var main = host.querySelector('#vidMain');
    function select(id, auto) {
      R1.$$('.vid-card', host).forEach(function (c) { c.setAttribute('aria-current', c.getAttribute('data-vid') === id ? 'true' : 'false'); });
      buildPlayer(main, byId[id], 0, auto);
    }
    R1.$$('.vid-card', host).forEach(function (c) {
      c.addEventListener('click', function () { select(c.getAttribute('data-vid'), true); main.scrollIntoView({ block: 'start', behavior: R1.reduceMotion ? 'auto' : 'smooth' }); });
    });
    if (first) select(first.id, false);
  };

  // ventana emergente (desde un corte)
  var dlg = null;
  function closeModal() { if (dlg && dlg.open) { var v = dlg.querySelector('video'); if (v) v.pause(); dlg.close(); } }
  R1.openVideo = function (id, startAt) {
    var v = byId[id]; if (!v) return;
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'vid-modal'; document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) closeModal(); });
      dlg.addEventListener('close', function () { var x = dlg.querySelector('video'); if (x) x.pause(); });
    }
    dlg.innerHTML = '<div class="vm-in"><div class="vm-top"><h3>' + R1.esc(v.titulo) + '</h3><button type="button" class="btn sm" data-x>Cerrar ✕</button></div><div class="vm-body"></div></div>';
    dlg.querySelector('[data-x]').addEventListener('click', closeModal);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    buildPlayer(dlg.querySelector('.vm-body'), v, startAt || 0, true);
  };

  // botón "Ver video" en los cortes que tienen uno
  var FOR_VIEW = {};
  V.forEach(function (v) { v.rel.forEach(function (r) { if (r[0] === 'view' && !FOR_VIEW[r[1]]) FOR_VIEW[r[1]] = v.id; }); });
  var origShowView = R1.showView;
  if (origShowView) R1.showView = function (k) {
    origShowView.apply(this, arguments);
    var bar = document.getElementById('viewVideo'); if (!bar) return;
    var id = FOR_VIEW[k]; bar.hidden = !id; bar.innerHTML = '';
    if (id) { var b = R1.h('button', { class: 'btn sm view-video', type: 'button' }, '▶ Ver video: ' + R1.esc(byId[id].titulo)); b.addEventListener('click', function () { R1.openVideo(id); }); bar.appendChild(b); }
  };
})();
