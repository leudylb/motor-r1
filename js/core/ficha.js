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
    var h = [];
    h.push('<h2>' + R1.esc(p.nombre) + '</h2>');
    h.push('<p class="cat">Catálogo de piezas 2015 · <b>fig. ' + p.figura + '</b> (' + R1.esc(p.figuraTitulo) + ') · ref. <b>' + R1.esc(p.ref) + '</b> · pág. ' + p.paginaCatalogo + '<br>' +
      'Nombre en el catálogo: <i>' + R1.esc(p.nombreCatalogo) + '</i></p>');
    var in3d = !!(R1.map3d && R1.map3d.has(id));
    if (in3d && R1.map3d.snapshot) h.push('<figure class="ficha-fig" hidden><img alt="" width="300" height="170"><figcaption>La pieza en el mapa 3D</figcaption></figure>');
    var acts = [];
    if (R1.map3d && R1.map3d.has(id)) acts.push('<button class="btn sm primary" type="button" data-go3d>Ver en el 3D</button>');
    (R1.viewsFor ? R1.viewsFor(id) : []).forEach(function (k) { acts.push('<button class="btn sm" type="button" data-gov="' + k + '">Corte: ' + R1.esc(window.R1_VIEWS[k].titulo.replace(/^\d+\s*·\s*/, '')) + '</button>'); });
    acts.push('<button class="btn sm" type="button" data-print="ficha">Imprimir o guardar PDF</button>');
    h.push('<div class="ficha-acts">' + acts.join('') + '</div>');
    h.push('<p>' + R1.esc(p.funcion) + (p.funcionTipo === 'por tipo de pieza' ? ' <span class="small">(explicación general de este tipo de pieza)</span>' : '') + '</p>');
    h.push('<table class="facts"><tbody>');
    h.push('<tr><td>Número de pieza</td><td class="val">' + R1.esc(p.numeroPieza) + ' <span class="tag manual">Manual</span></td></tr>');
    h.push('<tr><td>Cantidad por moto</td><td class="val">' + R1.esc(p.cantidad) + '</td></tr>');
    h.push('<tr><td>Sistema</td><td class="val">' + R1.esc(SYS[p.sistema] || p.sistema) + '</td></tr>');
    if (p.variantes && p.variantes.length) h.push('<tr><td>Variantes</td><td class="val">' + p.variantes.map(R1.esc).join(', ') + '</td></tr>');
    h.push('</tbody></table>');
    h.push('<span class="src">Fuente: ' + srcLine(['cat2015'], String(p.paginaCatalogo)) + '</span>');

    if (p.datos && p.datos.length) {
      h.push('<h3>Datos</h3><table class="facts"><tbody>');
      p.datos.forEach(function (d) {
        var val = /^[\d.\s–-]+$/.test(d.valor) ? String(d.valor).replace(/\./g, ',') : d.valor;
        var v = R1.esc(val) + (d.unidad && d.valor !== 'no publicado' ? ' ' + R1.esc(d.unidad) : '');
        h.push('<tr><td>' + R1.esc(d.dato) + '<span class="src">Años: ' + R1.esc(d.anos) + '</span></td><td><span class="val">' + v + '</span> ' + tagFor(d) +
          (d.operacion ? '<span class="src">Operación: ' + R1.esc(d.operacion) + '</span>' : '') +
          (d.fuente && d.fuente.length ? '<span class="src">Fuente: ' + srcLine(d.fuente, d.pag) + '</span>' : '') +
          (d.notas ? '<span class="src">' + R1.esc(d.notas) + '</span>' : '') + '</td></tr>');
      });
      h.push('</tbody></table>');
    }
    if (p.torques && p.torques.length) {
      h.push('<h3>Tornillos y torques</h3><p class="warnbox">⚠ Verifica siempre en el manual de servicio antes de apretar.</p>');
      p.torques.forEach(function (t) {
        h.push('<div class="torque"><b>' + R1.esc(t.tornillo) + '</b>' + R1.esc(t.valor) + ' <span class="tag manual">Manual</span>' +
          '<span class="src">Fuente: ' + srcLine(t.fuente) + ', tabla pág. ' + R1.esc(t.pag) + (t.refManual ? ' (' + R1.esc(t.refManual) + ')' : '') + '</span>' +
          (t.notas ? '<span class="src">' + R1.esc(t.notas) + '</span>' : '') + '</div>');
      });
    }
    var wear = (window.R1_DESGASTE ? window.R1_DESGASTE.medidas : []).filter(function (d) { return d.p === id; });
    if (wear.length) {
      var f3 = function (x) { return (Math.round(x * 1000) / 1000).toString().replace('.', ','); };
      h.push('<h3>Medidas estándar y límites de servicio</h3><table class="facts"><tbody>' + wear.map(function (d) {
        return '<tr><td>' + R1.esc(d.m) + '<span class="src">Años: 2015</span></td><td><span class="val">' + (d.std ? (d.std[0] === d.std[1] ? f3(d.std[0]) : f3(d.std[0]) + '–' + f3(d.std[1])) + ' mm' : '—') + '</span>' +
          (d.lim != null ? '<span class="src">Límite: ' + (d.dir === 'min' ? 'mínimo ' : 'máximo ') + f3(d.lim) + ' mm</span>' : '') + ' <span class="tag manual">Manual</span><span class="src">Fuente: ' + srcLine(['sm2015'], d.pag) + '</span></td></tr>';
      }).join('') + '</tbody></table><p class="small" style="margin:4px 0 0">Compara tus medidas en Mantenimiento → «¿Está gastada?».</p>');
    }
    var notas = p.notas || [];
    if (notas.length) {
      h.push('<h3>Notas</h3><ul class="small" style="padding-left:18px;margin:0">' + notas.map(function (n) { return '<li>' + R1.esc(n) + '</li>'; }).join('') + '</ul>');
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
