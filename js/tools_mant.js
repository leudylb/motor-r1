/* Herramientas de mantenimiento con los datos y el método del manual de servicio YZF-R1 2015 (sm2015):
   - Calculadora de pastillas de reglaje (págs. 3-6 a 3-10): diferencia entre holgura medida y especificada + grosor actual,
     redondeo de la última cifra (0-2 → 0; 3-6 → 5; 7-9 → 10), gama A60–B40 (1,60–2,40 mm en pasos de 0,05 mm).
   - Revisor de la compresión (págs. 5-1 y 5-2): 1260–1630 kPa a 250 rpm, diferencia máxima entre cilindros 100 kPa,
     y diagnóstico de la prueba con aceite.
   Lo que se guarda (medidas) se queda solo en este navegador. */
(function () {
  'use strict';
  var R1 = window.R1;
  var SPEC = { in: [0.09, 0.17], ex: [0.18, 0.23] };   // holgura en frío, mm (pág. 2-4 y 3-6)
  var KEY = 'r1.shims';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
  function num(v) { v = String(v || '').trim().replace(',', '.'); return v === '' ? NaN : parseFloat(v); }
  function f2(x) { return x.toFixed(2).replace('.', ','); }
  // "A60" → 1,60 mm · "B30" → 2,30 mm · también admite "1,60"
  function shimMm(t) {
    t = String(t || '').trim().toUpperCase().replace(',', '.');
    var m = /^([AB])\s*(\d{2})$/.exec(t); if (m) return (m[1] === 'A' ? 1 : 2) + (+m[2]) / 100;
    var v = parseFloat(t); return isNaN(v) ? NaN : v;
  }
  function shimCode(mm) { var c = Math.round(mm * 100); return (c >= 200 ? 'B' : 'A') + ('0' + (c % 100)).slice(-2); }
  // método del manual: redondeo de la última cifra de las centésimas
  function roundManual(mm) {
    var c = Math.round(mm * 100), d = c % 10, base = c - d;
    return (d <= 2 ? base : d <= 6 ? base + 5 : base + 10) / 100;
  }
  function clamp(mm) { return Math.max(1.6, Math.min(2.4, mm)); }

  // devuelve el cálculo paso a paso
  R1.shimCalc = function (kind, measured, current) {
    var s = SPEC[kind], r = { kind: kind, measured: measured, current: current, ok: measured >= s[0] && measured <= s[1] };
    if (r.ok) { r.msg = 'Dentro de la holgura especificada: no hace falta cambiar la pastilla.'; return r; }
    var lim = measured > s[1] ? s[1] : s[0];
    r.diff = Math.round((measured - lim) * 100) / 100;
    r.sum = Math.round((current + r.diff) * 100) / 100;
    r.rounded = clamp(roundManual(r.sum));
    r.predicted = Math.round((measured + current - r.rounded) * 100) / 100;
    // si el redondeo del manual deja la holgura fuera de rango (pasa en holguras escasas), se busca la pastilla de 0,05 mm más cercana que sí entre
    r.inSpec = r.predicted >= s[0] - 1e-9 && r.predicted <= s[1] + 1e-9;
    if (!r.inSpec) {
      var best = null;
      for (var c = 160; c <= 240; c += 5) { var p = Math.round((measured + current - c / 100) * 100) / 100; if (p >= s[0] - 1e-9 && p <= s[1] + 1e-9 && (best === null || Math.abs(c / 100 - r.sum) < Math.abs(best - r.sum))) best = c / 100; }
      if (best !== null) { r.alt = best; r.altPredicted = Math.round((measured + current - best) * 100) / 100; }
    }
    r.newShim = r.alt || r.rounded;
    r.outOfRange = r.sum < 1.6 - 1e-9 || r.sum > 2.4 + 1e-9;
    return r;
  };

  var VALVES = [];
  [1, 3, 2, 4].forEach(function (c) { [['in', 'Admisión', 'izq.'], ['in', 'Admisión', 'der.'], ['ex', 'Escape', 'izq.'], ['ex', 'Escape', 'der.']].forEach(function (v) { VALVES.push({ id: c + v[0] + v[2], cyl: c, kind: v[0], name: v[1] + ' ' + v[2] }); }); });

  R1.initShimCalc = function (host) {
    var st = load();
    var card = R1.h('div', { class: 'card tool-card' });
    card.innerHTML = '<h2 style="margin:0 0 4px;font-family:var(--display)">Calculadora de pastillas de reglaje</h2>' +
      '<p class="small" style="margin:0 0 8px">Escribe la holgura medida en frío y la marca de la pastilla actual (por ejemplo <b>A60</b> = 1,60 mm; <b>B30</b> = 2,30 mm). Usa el método del manual de servicio 2015, págs. 3-8 y 3-9: diferencia con la holgura especificada + grosor actual, y redondeo de la última cifra. Orden de medición: cilindros #1, #3, #2 y #4. Las medidas se guardan solo en este navegador.</p>' +
      '<p class="small" style="margin:0 0 8px">Holgura en frío: <b>admisión 0,09–0,17 mm</b> · <b>escape 0,18–0,23 mm</b> · pastillas A60–B40 (1,60–2,40 mm) en pasos de 0,05 mm.</p>' +
      '<div class="scrollx"><table class="tbl shim-tbl"><thead><tr><th>Cilindro</th><th>Válvula</th><th>Holgura medida (mm)</th><th>Pastilla actual</th><th>Resultado</th></tr></thead><tbody>' +
      VALVES.map(function (v, i) {
        var o = st[v.id] || {};
        return '<tr data-v="' + v.id + '"' + (i % 4 === 0 ? ' class="cyl-start"' : '') + '><td>' + (i % 4 === 0 ? '<b>#' + v.cyl + '</b>' : '') + '</td><td>' + v.name + '</td>' +
          '<td><input type="text" inputmode="decimal" aria-label="Holgura medida, cilindro ' + v.cyl + ', ' + v.name + '" data-m value="' + R1.esc(o.m || '') + '" placeholder="mm"></td>' +
          '<td><input type="text" aria-label="Pastilla actual, cilindro ' + v.cyl + ', ' + v.name + '" data-s value="' + R1.esc(o.s || '') + '" placeholder="marca"></td><td class="shim-out" aria-live="polite"></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="bar"><button class="btn sm" type="button" data-shim-clear>Borrar medidas</button><button class="btn sm" type="button" data-print="shims">Imprimir o guardar PDF</button></div>' +
      '<details class="small"><summary style="cursor:pointer">Cómo calcula (ejemplo del manual)</summary><p>Holgura de admisión medida 0,20 mm; máximo 0,17 mm → diferencia 0,03 mm. Pastilla actual A60 (1,60 mm) → 1,60 + 0,03 = 1,63 mm (A63). Última cifra 3 → se redondea a 5 → <b>nueva pastilla A65</b>. Si la holgura es escasa, la resta sale negativa (pastilla más fina); cuando el redondeo deja la holgura prevista fuera de rango, la calculadora propone la pastilla de 0,05 mm más cercana que sí entra y lo indica (calculado).</p></details>' +
      '<p class="warnbox">⚠ Es una ayuda de cálculo. Vuelve a medir después de montar, como indica el manual, y sigue el manual de servicio.</p>' +
      '<span class="src">Fuente: ' + R1.srcLine(['sm2015'], '3-6 a 3-10') + '</span>';
    host.appendChild(card);
    function upd(tr) {
      var v = VALVES.filter(function (x) { return x.id === tr.getAttribute('data-v'); })[0];
      var mi = tr.querySelector('[data-m]'), si = tr.querySelector('[data-s]'), out = tr.querySelector('.shim-out');
      st[v.id] = { m: mi.value, s: si.value }; save(st);
      var m = num(mi.value), s = shimMm(si.value);
      if (isNaN(m)) { out.innerHTML = ''; tr.className = tr.className.replace(/\s*st-\w+/g, ''); return; }
      var spec = SPEC[v.kind];
      if (m >= spec[0] && m <= spec[1]) { out.innerHTML = '<span class="tag manual">Bien</span> dentro de ' + f2(spec[0]) + '–' + f2(spec[1]); setSt(tr, 'ok'); return; }
      if (isNaN(s) || s < 1.2 || s > 2.8) { out.innerHTML = '<span class="tag ilustrativo">Fuera</span> escribe la marca de la pastilla actual para calcular'; setSt(tr, 'bad'); return; }
      var r = R1.shimCalc(v.kind, m, s);
      out.innerHTML = '<b>Nueva: ' + shimCode(r.newShim) + '</b> (' + f2(r.newShim) + ' mm)' +
        '<span class="src">' + f2(m) + ' − ' + f2(m > spec[1] ? spec[1] : spec[0]) + ' = ' + (r.diff >= 0 ? '' : '−') + f2(Math.abs(r.diff)) + ' · ' + f2(s) + ' ' + (r.diff >= 0 ? '+' : '−') + ' ' + f2(Math.abs(r.diff)) + ' = ' + f2(r.sum) + ' → ' + shimCode(r.rounded) +
        (r.alt ? ' · el redondeo dejaría ' + f2(r.predicted) + ' mm, fuera de rango: se propone ' + shimCode(r.alt) + ' (calculado)' : '') + ' · holgura prevista ' + f2(r.alt ? r.altPredicted : r.predicted) + ' mm</span>' +
        (r.outOfRange ? '<span class="src">⚠ El cálculo sale de la gama A60–B40: revisa la medida.</span>' : '');
      setSt(tr, 'bad');
    }
    function setSt(tr, k) { tr.className = (tr.className.replace(/\s*st-\w+/g, '') + ' st-' + k).trim(); }
    R1.$$('tr[data-v]', card).forEach(function (tr) { R1.$$('input', tr).forEach(function (i) { i.addEventListener('input', function () { upd(tr); }); }); upd(tr); });
    card.querySelector('[data-shim-clear]').addEventListener('click', function () { st = {}; save(st); R1.$$('input', card).forEach(function (i) { i.value = ''; }); R1.$$('tr[data-v]', card).forEach(upd); });
  };

  R1.initCompression = function (host) {
    var card = R1.h('div', { class: 'card tool-card comp' });
    card.innerHTML = '<h2 style="margin:0 0 4px;font-family:var(--display)">Revisor de la compresión</h2>' +
      '<p class="small" style="margin:0 0 8px">Escribe la presión de cada cilindro (kPa a 250 rpm, motor caliente, acelerador abierto del todo). Límites del manual de servicio 2015 (págs. 5-1 y 5-2): estándar 1450 kPa, mínimo 1260, máximo 1630, y no más de 100 kPa de diferencia entre cilindros.</p>' +
      '<div class="comp-grid">' + [1, 2, 3, 4].map(function (c) { return '<label class="ctl">Cilindro #' + c + ' <input type="text" inputmode="numeric" data-c="' + c + '" placeholder="1450" aria-label="Compresión del cilindro ' + c + ' en kPa"></label>'; }).join('') + '</div>' +
      '<div class="comp-out" aria-live="polite"></div>' +
      '<p class="warnbox">⚠ Antes de medir hay que desconectar bobinas e inyectores (lo indica el manual) y comprobar la holgura de válvulas.</p>' +
      '<span class="src">Fuente: ' + R1.srcLine(['sm2015'], '5-1 y 5-2') + '</span>';
    host.appendChild(card);
    var out = card.querySelector('.comp-out');
    function upd() {
      var v = R1.$$('[data-c]', card).map(function (i) { return num(i.value); }), ok = v.filter(function (x) { return !isNaN(x); });
      if (!ok.length) { out.innerHTML = ''; return; }
      var lines = v.map(function (x, i) {
        if (isNaN(x)) return '';
        var t = x < 1260 ? '<span class="tag ilustrativo">Baja</span>' : x > 1630 ? '<span class="tag ilustrativo">Alta</span>' : '<span class="tag manual">Bien</span>';
        return '<li>Cilindro #' + (i + 1) + ': ' + x + ' kPa ' + t + '</li>';
      }).join('');
      var spread = ok.length > 1 ? Math.max.apply(null, ok) - Math.min.apply(null, ok) : 0, h = '<ul class="small" style="margin:6px 0">' + lines + '</ul>';
      if (ok.length > 1) h += '<p class="small" style="margin:0 0 6px">Diferencia entre cilindros: <b>' + spread + ' kPa</b> ' + (spread > 100 ? '<span class="tag ilustrativo">más de 100</span>' : '<span class="tag manual">dentro de 100</span>') + '</p>';
      if (ok.some(function (x) { return x > 1630; })) h += '<p class="small" style="margin:0 0 6px"><b>Alta:</b> el manual manda buscar carbonilla en la culata, las válvulas y la corona del pistón.</p>';
      if (ok.some(function (x) { return x < 1260; })) h += '<p class="small" style="margin:0 0 6px"><b>Baja:</b> el manual manda echar una cucharadita de aceite de motor por el orificio de la bujía y volver a medir. Si sube, los aros están gastados o dañados; si queda igual, probablemente fallan el pistón, las válvulas o la junta de culata.</p>';
      out.innerHTML = h;
    }
    R1.$$('[data-c]', card).forEach(function (i) { i.addEventListener('input', upd); });
  };

  // ---------- líquidos y lubricantes (manual de servicio 2015, págs. 2-2, 2-3, 2-31, 2-32 y 3-37) y conversor de pares
  R1.initFluids = function (host) {
    var card = R1.h('div', { class: 'card tool-card' });
    var rows = [
      ['Aceite de motor', 'YAMALUBE totalmente sintético SAE 10W-40 o 15W-50, API SG o superior, JASO MA', '3,90 L sin filtro · 4,10 L con filtro · 4,90 L con el motor desarmado', '2-2'],
      ['Refrigerante', 'Anticongelante de etilenglicol para motores de aluminio, mezcla 1:1 con agua destilada', '2,25 L en el circuito + 0,25 L en el depósito', '2-3 y 3-37'],
      ['Aceite de disulfuro de molibdeno (M)', 'Al montar: lóbulos y apoyos de levas, vástagos de válvula, pastillas de reglaje y engranajes de la caja', '', '2-31 y 2-32'],
      ['Grasa de jabón de litio (LS)', 'Al montar: labios de los retenes, juntas tóricas, rotores de la bomba de aceite, barra de empuje del embrague', '', '2-31'],
      ['Fluido de silicona (S)', 'Al montar: retenes de vástago de válvula; «agua o S» en juntas tóricas y uniones del refrigerante', '', '2-31'],
      ['Selladores', 'Yamaha n.º 1215 (ThreeBond 1215): unión del cárter y cable del estátor · ThreeBond 1541C: tapa de culata', '', '2-32'],
      ['Fijador de roscas (LT)', 'Donde la ficha del perno lo indica (por ejemplo, perno del eje de balancines)', '', 'tablas de pares']
    ];
    card.innerHTML = '<h2 style="margin:0 0 4px;font-family:var(--display)">Líquidos y lubricantes</h2>' +
      '<p class="small" style="margin:0 0 8px">Qué lleva el motor y qué se pone al montar cada pieza (manual de servicio 2015). En la ficha de cada pieza figura su «Lubricante al montar».</p>' +
      '<div class="scrollx"><table class="tbl"><thead><tr><th>Qué</th><th>Tipo o dónde</th><th>Cantidad</th><th>Pág.</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td><b>' + R1.esc(r[0]) + '</b></td><td>' + R1.esc(r[1]) + '</td><td>' + R1.esc(r[2]) + '</td><td>' + R1.esc(r[3]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h3 style="margin:14px 0 4px">Conversor de pares de apriete</h3>' +
      '<p class="small" style="margin:0 0 6px">Escribe un valor en cualquier unidad. 1 kgf·m = 9,80665 N·m · 1 lb·ft = 1,35582 N·m (conversión calculada; el manual da los tres valores).</p>' +
      '<div class="comp-grid"><label class="ctl">N·m <input type="text" inputmode="decimal" data-tq="nm" aria-label="Par en newton metro"></label>' +
      '<label class="ctl">kgf·m <input type="text" inputmode="decimal" data-tq="kgf" aria-label="Par en kilogramo fuerza metro"></label>' +
      '<label class="ctl">lb·ft <input type="text" inputmode="decimal" data-tq="lbft" aria-label="Par en libra pie"></label></div>' +
      '<span class="src">Fuente: ' + R1.srcLine(['sm2015'], '2-2, 2-3, 2-31, 2-32 y 3-37') + '</span>';
    host.appendChild(card);
    var F = { nm: 1, kgf: 9.80665, lbft: 1.35582 }, ins = R1.$$('[data-tq]', card);
    ins.forEach(function (i) {
      i.addEventListener('input', function () {
        var v = num(i.value); if (isNaN(v)) { ins.forEach(function (o) { if (o !== i) o.value = ''; }); return; }
        var nm = v * F[i.getAttribute('data-tq')];
        ins.forEach(function (o) { if (o !== i) { var k = o.getAttribute('data-tq'), x = nm / F[k]; o.value = (k === 'kgf' ? x.toFixed(2) : x.toFixed(1)).replace('.', ','); } });
      });
    });
  };

  // ---------- comprobador de desgaste (estándar y límites del manual de servicio 2015, págs. 2-2 a 2-6)
  function f3(x) { return (Math.round(x * 1000) / 1000).toString().replace('.', ','); }
  R1.wearStatus = function (d, v) {
    var s = d.std, lo = s ? s[0] : null, hi = s ? s[1] : null;
    if (d.dir === 'max') {
      if (s && v < lo - 1e-9) return ['low', 'Por debajo del estándar: revisa la medida'];
      if ((!s && d.lim != null && v <= d.lim + 1e-9) || (s && v <= hi + 1e-9)) return ['ok', s ? 'Dentro del estándar' : 'Dentro del límite'];
      if (d.lim != null && v <= d.lim + 1e-9) return ['worn', 'Gastada, pero dentro del límite de servicio'];
      return ['bad', d.lim != null ? 'Fuera del límite: cambiar o reparar' : 'Fuera del estándar'];
    }
    if (s && v > hi + 1e-9) return ['low', 'Por encima del estándar: revisa la medida'];
    if (s && v >= lo - 1e-9) return ['ok', 'Dentro del estándar'];
    if (d.lim != null && v >= d.lim - 1e-9) return ['worn', 'Gastada, pero dentro del límite de servicio'];
    return ['bad', d.lim != null ? 'Fuera del límite: cambiar' : 'Fuera del estándar'];
  };
  R1.initWear = function (host) {
    var W = window.R1_DESGASTE; if (!W) return;
    var st = {}; try { st = JSON.parse(localStorage.getItem('r1.wear') || '{}'); } catch (e) { /* nada */ }
    var groups = []; W.medidas.forEach(function (d, i) { d.i = i; if (groups.indexOf(d.g) < 0) groups.push(d.g); });
    var card = R1.h('div', { class: 'card tool-card wear' });
    card.innerHTML = '<h2 style="margin:0 0 4px;font-family:var(--display)">¿Está gastada? Comprobador de medidas</h2>' +
      '<p class="small" style="margin:0 0 8px">Escribe lo que mediste (en mm) y la app lo compara con la medida estándar y el límite de servicio del manual de servicio 2015 (págs. 2-2 a 2-6). Las medidas se guardan solo en este navegador.</p>' +
      groups.map(function (g) {
        var ms = W.medidas.filter(function (d) { return d.g === g; });
        return '<details class="guide"><summary><b>' + R1.esc(g) + '</b> <span class="src" style="display:inline">' + ms.length + ' medidas</span></summary><div class="guide-in"><div class="scrollx"><table class="tbl wear-tbl"><thead><tr><th>Pieza y medida</th><th>Estándar</th><th>Límite</th><th>Tu medida</th><th>Resultado</th></tr></thead><tbody>' +
          ms.map(function (d) {
            var p = R1.part(d.p);
            return '<tr data-w="' + d.i + '"><td><button class="chip" type="button" data-pid="' + d.p + '">' + R1.esc(p ? p.nombre : d.p) + '</button><div class="small">' + R1.esc(d.m) + ' <span class="src" style="display:inline">pág. ' + d.pag + '</span></div></td>' +
              '<td>' + (d.std ? (d.std[0] === d.std[1] ? f3(d.std[0]) : f3(d.std[0]) + '–' + f3(d.std[1])) : '—') + '</td><td>' + (d.lim != null ? (d.dir === 'min' ? 'mín. ' : 'máx. ') + f3(d.lim) : '—') + '</td>' +
              '<td><input type="text" inputmode="decimal" data-wv aria-label="' + R1.esc(d.m) + ', tu medida en mm" value="' + R1.esc(st[d.i] || '') + '"></td><td class="wear-out" aria-live="polite"></td></tr>';
          }).join('') + '</tbody></table></div></div></details>';
      }).join('') +
      '<div class="bar"><button class="btn sm" type="button" data-wear-clear>Borrar medidas</button><button class="btn sm" type="button" data-print="tool">Imprimir o guardar PDF</button></div>' +
      '<p class="warnbox">⚠ Mide con el instrumento que indica el manual (micrómetro, galga, comparador) y sigue el manual de servicio para decidir.</p>' +
      '<span class="src">Fuente: ' + R1.srcLine(W.fuente, '2-2 a 2-6') + '. Los pistones, los aros y el cigüeñal cambiaron en 2016: sus medidas son de la R1 2015.</span>';
    host.appendChild(card);
    function upd(tr) {
      var d = W.medidas[+tr.getAttribute('data-w')], inp = tr.querySelector('[data-wv]'), out = tr.querySelector('.wear-out');
      st[d.i] = inp.value; try { localStorage.setItem('r1.wear', JSON.stringify(st)); } catch (e) { /* nada */ }
      var v = num(inp.value); tr.className = '';
      if (isNaN(v)) { out.innerHTML = ''; return; }
      var r = R1.wearStatus(d, v), tag = { ok: 'manual', worn: 'calculado', bad: 'ilustrativo', low: 'web' }[r[0]];
      out.innerHTML = '<span class="tag ' + tag + '">' + { ok: 'Bien', worn: 'Gastada', bad: 'Cambiar', low: 'Revisar' }[r[0]] + '</span> ' + R1.esc(r[1]);
      tr.className = 'w-' + r[0];
    }
    R1.$$('tr[data-w]', card).forEach(function (tr) { tr.querySelector('[data-wv]').addEventListener('input', function () { upd(tr); }); upd(tr); });
    R1.$$('[data-pid]', card).forEach(function (b) { b.addEventListener('click', function () { R1.openFicha(b.getAttribute('data-pid')); }); });
    card.querySelector('[data-wear-clear]').addEventListener('click', function () { st = {}; R1.$$('[data-wv]', card).forEach(function (i) { i.value = ''; }); R1.$$('tr[data-w]', card).forEach(upd); });
  };
})();
