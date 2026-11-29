/* Ficha de cada pieza: nombre, función, catálogo, datos con fuente y años, torques confiables. */
(function () {
  'use strict';
  var R1 = window.R1;
  var TAGS = { manual: 'Manual', web: 'Web', calculado: 'Calculado', ilustrativo: 'Ilustrativo' };
  var SYS = {
    culata: 'Culata y válvulas', bloque: 'Bloque y cárter', 'cigueñal': 'Cigüeñal, bielas y pistones', distribucion: 'Distribución',
    aceite: 'Lubricación', refrigeracion: 'Refrigeración', embrague: 'Embrague', caja: 'Caja de cambios',
    admision: 'Admisión', escape: 'Escape', arranque: 'Arranque', generador: 'Generador'
  };
  R1.SYS = SYS;

  function srcLine(ids, pag) {
    return (ids || []).map(function (id) {
      var s = R1.source(id); if (!s) return R1.esc(id);
      var name = R1.esc(s.titulo.replace(/\s*\(.*$/, ''));
      var lvl = s.nivel === 'Otro' ? ' <span class="tag otro">fuente no oficial</span>' : '';
      if (s.url) return '<a href="' + R1.esc(s.url) + '" target="_blank" rel="noopener">' + name + '</a>' + lvl;
      return name + (pag ? ', pág. ' + R1.esc(pag) : '') + lvl;
    }).join(' · ');
  }
  R1.srcLine = srcLine;

  function tagFor(d) {
    var t = d.tipo || 'manual';
    var html = '<span class="tag ' + t + '">' + TAGS[t] + '</span>';
    return html;
  }

  // ¿un rango de años como "2016-2018" o "2016" incluye el año y?
  R1.appliesYear = function (anos, y) {
    if (!y || !anos) return true;
    var m = String(anos).match(/(\d{4})(?:\s*[-–]\s*(\d{4}))?/);
    if (!m) return true;
    var a = +m[1], b = m[2] ? +m[2] : a;
    return y >= a && y <= b;
  };

  R1.renderFicha = function (id, box) {
    var p = R1.part(id);
    box = box || R1.$('#ficha');
    if (!p) { box.innerHTML = '<p>Pieza no encontrada.</p>'; return; }
    var h = [], pad2 = function (n) { return String(n).padStart(2, '0'); }, sec = 0;
    var num = function (v) { return /^[\d.\s–-]+$/.test(v) ? String(v).replace(/\./g, ',') : v; };
    var srcBox = function (html) { return '<p class="fx-src"><b>Fuente</b> ' + html + '</p>'; };
    var head = function (t, n) { sec++; return '<h3 class="fx-h"><span class="fx-hn">' + pad2(sec) + '</span>' + t + (n ? '<span class="fx-hc">' + n + '</span>' : '') + '</h3>'; };
    // cabecera: lámina con figura y referencia del catálogo, nombre grande
    h.push('<div class="fx-top"><span>Ficha</span><span class="fx-pill">fig. ' + pad2(p.figura) + ' · ref. ' + R1.esc(p.ref) + '</span><span>' + R1.esc(SYS[p.sistema] || p.sistema) + '</span></div>');
    h.push('<h2 class="fx-name">' + R1.esc(p.nombre) + '</h2>');
    h.push('<p class="fx-cat">En el catálogo: <i>' + R1.esc(p.nombreCatalogo) + '</i> · ' + R1.esc(p.figuraTitulo) + '</p>');
    var in3d = !!(R1.map3d && R1.map3d.has(id));
    if (in3d && R1.map3d.snapshot) h.push('<figure class="ficha-fig fx-fig" hidden><img alt="" width="300" height="170"><figcaption>La pieza en el mapa 3D</figcaption></figure>');
    var acts = [];
    if (in3d) acts.push('<button class="btn sm primary" type="button" data-go3d>Ver en el 3D</button>');
    (R1.viewsFor ? R1.viewsFor(id) : []).forEach(function (k) { acts.push('<button class="btn sm" type="button" data-gov="' + k + '">Corte: ' + R1.esc(window.R1_VIEWS[k].titulo.replace(/^\d+\s*·\s*/, '')) + '</button>'); });
    acts.push('<button class="btn sm" type="button" data-print="ficha">Imprimir o guardar PDF</button>');
    h.push('<div class="ficha-acts">' + acts.join('') + '</div>');
    h.push('<p class="fx-fn">' + R1.esc(p.funcion) + (p.funcionTipo === 'por tipo de pieza' ? ' <span class="small">(explicación general de este tipo de pieza)</span>' : '') + '</p>');
    // cifras clave en rejilla
    h.push('<dl class="fx-key">' +
      '<div><dt>Número de pieza</dt><dd class="fx-big">' + R1.esc(p.numeroPieza) + '</dd><dd><span class="tag manual">Manual</span></dd></div>' +
      '<div><dt>Cantidad por moto</dt><dd class="fx-big">' + R1.esc(p.cantidad) + '</dd></div>' +
      '<div><dt>Página del catálogo</dt><dd class="fx-big">' + R1.esc(p.paginaCatalogo) + '</dd></div>' +
      (p.variantes && p.variantes.length ? '<div class="fx-wide"><dt>Variantes</dt><dd>' + p.variantes.map(R1.esc).join(', ') + '</dd></div>' : '') +
      '</dl>');
    h.push(srcBox(srcLine(['cat2015'], String(p.paginaCatalogo))));

    if (p.datos && p.datos.length) {
      h.push(head('Datos', p.datos.length) + '<ol class="fx-rows">');
      p.datos.forEach(function (d) {
        var v = R1.esc(num(d.valor)) + (d.unidad && d.valor !== 'no publicado' ? ' <small>' + R1.esc(d.unidad) + '</small>' : '');
        var meta = [];
        if (d.fuente && d.fuente.length) meta.push('<b>Fuente</b> ' + srcLine(d.fuente, d.pag));
        if (d.operacion) meta.push('<b>Operación</b> ' + R1.esc(d.operacion));
        if (d.notas) meta.push(R1.esc(d.notas));
        h.push('<li><div class="fx-l">' + R1.esc(d.dato) + '<span>Años ' + R1.esc(d.anos) + '</span></div>' +
          '<div class="fx-v"><span class="val' + (/^[\d.,\s–-]+$/.test(d.valor) ? '' : ' fx-txt') + '">' + v + '</span>' + tagFor(d) + '</div>' +
          (meta.length ? '<div class="fx-s">' + meta.join('<br>') + '</div>' : '') + '</li>');
      });
      h.push('</ol>');
    }
    if (p.torques && p.torques.length) {
      h.push(head('Tornillos y torques', p.torques.length) + '<p class="warnbox">⚠ Verifica siempre en el manual de servicio antes de apretar.</p><ol class="fx-rows">');
      p.torques.forEach(function (t) {
        h.push('<li class="torque"><div class="fx-l">' + R1.esc(t.tornillo) + '</div><div class="fx-v"><span class="val">' + R1.esc(t.valor) + '</span><span class="tag manual">Manual</span></div>' +
          '<div class="fx-s"><b>Fuente</b> ' + srcLine(t.fuente) + ', tabla pág. ' + R1.esc(t.pag) + (t.refManual ? ' (' + R1.esc(t.refManual) + ')' : '') + (t.notas ? '<br>' + R1.esc(t.notas) : '') + '</div></li>');
      });
      h.push('</ol>');
    }
    var wear = (window.R1_DESGASTE ? window.R1_DESGASTE.medidas : []).filter(function (d) { return d.p === id; });
    if (wear.length) {
      var f3 = function (x) { return (Math.round(x * 1000) / 1000).toString().replace('.', ','); };
      h.push(head('Medidas estándar y límites de servicio', wear.length) + '<ol class="fx-rows">' + wear.map(function (d) {
        return '<li><div class="fx-l">' + R1.esc(d.m) + '<span>Años 2015</span></div><div class="fx-v"><span class="val">' + (d.std ? (d.std[0] === d.std[1] ? f3(d.std[0]) : f3(d.std[0]) + '–' + f3(d.std[1])) + ' <small>mm</small>' : '—') + '</span><span class="tag manual">Manual</span></div>' +
          '<div class="fx-s">' + (d.lim != null ? '<b>Límite</b> ' + (d.dir === 'min' ? 'mínimo ' : 'máximo ') + f3(d.lim) + ' mm<br>' : '') + '<b>Fuente</b> ' + srcLine(['sm2015'], d.pag) + '</div></li>';
      }).join('') + '</ol><p class="small" style="margin:4px 0 0">Compara tus medidas en Mantenimiento → «¿Está gastada?».</p>');
    }
    var notas = p.notas || [];
    if (notas.length) {
      h.push(head('Notas') + '<ul class="small fx-notes">' + notas.map(function (n) { return '<li>' + R1.esc(n) + '</li>'; }).join('') + '</ul>');
    }
    box.innerHTML = h.join('');
    // imagen 3D de la pieza (foto del mapa 3D, resaltada); se hace después de pintar la ficha para no retrasarla
    var fig = box.querySelector('.ficha-fig');
    if (fig) setTimeout(function () { if (!fig.isConnected) return; var url = R1.map3d.snapshot([id], 300, 170); if (url) { var im = fig.querySelector('img'); im.src = url; im.alt = 'Imagen 3D: ' + p.nombre; fig.hidden = false; } }, 30);
    if (R1.glossify) R1.glossify(box, 10);
    var g3 = box.querySelector('[data-go3d]'); if (g3) g3.addEventListener('click', function () { R1.goTo3D(id); });
    R1.$$('[data-gov]', box).forEach(function (b) { b.addEventListener('click', function () { R1.goToView(b.getAttribute('data-gov'), id); }); });
  };

  // Abrir ficha (y en teléfono, mostrar la hoja inferior)
  R1.openFicha = function (id) {
    R1.selected = id;
    R1.renderFicha(id);
    R1.$$('[data-part]').forEach(function (n) { n.classList.toggle('sel', n.getAttribute('data-part') === id); });
    R1.$$('.chip[data-chip]').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-chip') === id ? 'true' : 'false'); });
    var side = R1.$('#side');
    if (side && (window.matchMedia('(max-width:920px)').matches || document.body.classList.contains('nx'))) side.classList.add('open');
    if (R1.onSelect) R1.onSelect(id);
  };
})();
