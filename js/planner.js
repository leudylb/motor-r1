/* Planificador de mantenimiento: con los km de tu moto calcula qué está atrasado y qué viene, según el cuadro
   del manual del propietario (págs. 7-3 a 7-8). Regla del manual: a partir de 50 000 km se repiten los intervalos
   empezando por el de 10 000 km. El historial se guarda solo en este navegador (localStorage). */
(function () {
  'use strict';
  var R1 = window.R1, KEY = 'r1.plan';
  // piezas extra para mostrar torques útiles de cada tarea (además de las enlazadas en el cuadro)
  var EXTRA = {
    'Aceite de motor': ['f10-07', 'f10-12', 'f10-06'], 'Cartucho del filtro de aceite del motor': ['f10-02', 'f10-01'],
    'Bujías': ['f01-19', 'f01-29'], 'Holgura de la válvula': ['f04-11', 'f01-29', 'f01-11'], 'Sistema de refrigeración': ['f06-13', 'f07-21', 'f07-31'],
    'Filtro de aire': ['f11-30', 'f11-32'], 'Sistema EXUP': ['f15-27', 'f15-17', 'f15-35'], 'Sistema de escape': ['f15-15', 'f15-06', 'f15-41'],
    'Inyección de gasolina': ['f12-01', 'f12-18'], 'Sistema de inducción de aire': ['f14-01', 'f01-26', 'f01-28']
  };
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { km: '', hist: [] }; } catch (e) { return { km: '', hist: [] }; } }
  function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* sin almacenamiento */ } }

  // hitos del cuadro: 1000, 10 000 … 40 000; luego 50 000 = columna de 10 000, 60 000 = 20 000, etc.
  function colFor(m) { if (m === 1000) return '1000'; if (m <= 40000) return String(m); var k = ((m / 10000 - 5) % 4 + 4) % 4 + 1; return String(k * 10000); }
  function milestones(upTo) { var out = [1000]; for (var m = 10000; m <= upTo + 40000; m += 10000) out.push(m); return out; }
  function ops() {
    var list = [];
    (window.R1_MAINT.filas || []).forEach(function (f) {
      f.operaciones.forEach(function (o, i) {
        var km = (o.intervalo || '').match(/Cada ([\d\s]+) km/), yr = (o.intervalo || '').match(/Cada (\d+) años/);
        list.push({ key: f.cuadro[0] + f.n + '-' + i, fila: f, op: o, kmEvery: km ? +km[1].replace(/\s/g, '') : 0, yrEvery: yr ? +yr[1] : 0, annual: !!o.marcas.anual });
      });
    });
    return list;
  }
  function lastDone(st, key) { var h = st.hist.filter(function (x) { return x.k === key; }); h.sort(function (a, b) { return b.km - a.km; }); return h[0] || null; }
  function addYears(d, y) { var x = new Date(d); x.setFullYear(x.getFullYear() + y); return x; }
  function fmtDate(d) { return new Date(d).toLocaleDateString('es'); }

  // estado de cada operación
  function evaluate(st) {
    var K = +st.km || 0, today = new Date(), res = [];
    var ms = milestones(K);
    ops().forEach(function (it) {
      var ld = lastDone(st, it.key), base = ld ? ld.km : null, r = { it: it, ld: ld, status: 'ok', dueKm: null, dueDate: null };
      if (it.kmEvery) {                                   // cada X km (holgura, filtro de aire, cadena, basculante)
        var from = base != null ? base : 0;
        r.dueKm = from + it.kmEvery;
        if (base == null) { r.dueKm = Math.ceil((K + 1) / it.kmEvery) * it.kmEvery; if (it.kmEvery === 800) r.dueKm = K + 800; }
      } else if (it.yrEvery) {                            // cada X años (líquido de frenos, tubos, refrigerante)
        r.dueDate = ld ? addYears(ld.date, it.yrEvery) : null;
      } else {                                            // por hitos del cuadro
        var due = ms.filter(function (m) { return it.op.marcas[colFor(m)]; });
        var after = base != null ? base : -1;
        // sin historial se supone el mantenimiento al día hasta el último hito ya pasado
        if (base == null) { var past = due.filter(function (m) { return m <= K; }); after = past.length ? past[past.length - 1] : -1; }
        var nx = due.filter(function (m) { return m > after; })[0];
        r.dueKm = nx || null;
      }
      if (r.dueKm != null && r.dueKm <= K) r.status = 'late';
      else if (r.dueKm != null && r.dueKm - K <= 1500) r.status = 'soon';
      if (r.dueDate && r.dueDate <= today) r.status = 'late';
      if (it.annual && ld && addYears(ld.date, 1) <= today) { r.status = r.status === 'ok' ? 'soon' : r.status; r.annualDue = true; }
      if (it.yrEvery && !ld) r.status = 'unknown';
      res.push(r);
    });
    return res;
  }

  function torquesFor(fila) {
    var ids = {}; fila.piezas.concat(EXTRA[fila.elemento] || []).forEach(function (i) { ids[i] = 1; });
    var out = [];
    Object.keys(ids).forEach(function (id) { var p = R1.part(id); if (p && p.torques) p.torques.forEach(function (t) { out.push({ p: p, t: t }); }); });
    return out.slice(0, 6);
  }

  R1.initPlanner = function (host) {
    var st = load();
    var card = R1.h('div', { class: 'card planner' }); host.insertBefore(card, host.firstChild);
    function itemHtml(r) {
      var f = r.it.fila, o = r.it.op, tq = torquesFor(f);
      var when = r.dueKm != null ? 'a los ' + R1.fmtInt(r.dueKm) + ' km' + (r.status === 'late' ? ' (atrasado ' + R1.fmtInt((+st.km || 0) - r.dueKm) + ' km)' : ' (faltan ' + R1.fmtInt(r.dueKm - (+st.km || 0)) + ' km)') :
        (r.dueDate ? 'el ' + fmtDate(r.dueDate) : (r.it.yrEvery ? 'cada ' + r.it.yrEvery + ' años: registra la última vez para calcular la fecha' : ''));
      var parts = f.piezas.concat(EXTRA[f.elemento] || []).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 6);
      return '<li class="pl-item st-' + r.status + '"><div class="pl-head"><b>' + R1.esc(f.elemento) + '</b>' + (f.concesionario ? ' <span class="tag otro">concesionario</span>' : '') +
        '<span class="pl-when">' + R1.esc(when) + (r.annualDue ? ' · pasó más de un año' : '') + '</span></div>' +
        '<div class="small" style="margin:2px 0 6px">' + R1.esc(o.texto) + (r.ld ? ' · última vez: ' + R1.fmtInt(r.ld.km) + ' km, ' + fmtDate(r.ld.date) : '') + '</div>' +
        (parts.length ? '<div class="chips">' + parts.map(function (id) { var p = R1.part(id); return p ? '<button class="chip" type="button" data-pid="' + id + '">' + R1.esc(p.nombre) + '</button>' : ''; }).join('') + '</div>' : '') +
        (tq.length ? '<details class="pl-tq"><summary>Torques del manual (' + tq.length + ')</summary><ul>' + tq.map(function (x) { return '<li><b>' + R1.esc(x.t.tornillo) + ':</b> ' + R1.esc(x.t.valor) + '</li>'; }).join('') + '</ul><p class="warnbox">⚠ Verifica siempre en el manual de servicio antes de apretar.</p></details>' : '') +
        '<button class="btn sm" type="button" data-done="' + r.it.key + '">Marcar como hecho</button></li>';
    }
    function render() {
      var K = +st.km || 0, ev = K ? evaluate(st) : [];
      var late = ev.filter(function (r) { return r.status === 'late'; });
      var soon = ev.filter(function (r) { return r.status === 'soon'; });
      var chain = ev.filter(function (r) { return r.it.kmEvery === 800; });
      var nextKm = ev.filter(function (r) { return r.dueKm != null && r.dueKm > K && r.it.kmEvery !== 800; }).map(function (r) { return r.dueKm; }).sort(function (a, b) { return a - b; })[0];
      var next = ev.filter(function (r) { return r.dueKm === nextKm && r.status !== 'late' && r.it.kmEvery !== 800; });
      var time = ev.filter(function (r) { return r.it.yrEvery; });
      var h = ['<h2 style="margin:0 0 4px;font-family:var(--display)">Plan de mantenimiento de tu moto</h2>',
        '<p class="small" style="margin:0 0 10px">Escribe los km del cuentakilómetros. Sin historial, la app supone que el mantenimiento está al día hasta el último servicio ya pasado. Marca cada tarea cuando la hagas: se guarda solo en este navegador.</p>',
        '<div class="bar"><label class="ctl" style="color:var(--ink)">Km actuales <input id="plKm" type="number" min="0" step="100" inputmode="numeric" value="' + R1.esc(st.km) + '" style="width:120px;min-height:40px;border:1px solid var(--line);border-radius:8px;padding:4px 8px;background:var(--panel)"></label>',
        '<button class="btn sm" type="button" id="plExport">Exportar historial</button><label class="btn sm" style="display:inline-flex;align-items:center">Importar<input id="plImport" type="file" accept="application/json" hidden></label>',
        '<button class="btn sm" type="button" id="plClear">Borrar historial</button><button class="btn sm" type="button" data-print="plan">Imprimir o guardar PDF</button></div>'];
      if (!K) h.push('<p class="note">Escribe los km actuales para ver tu plan.</p>');
      else {
        h.push('<p class="note">Tabla del manual del propietario de la R1 (2015, 2018 y 2019). La de la R1S 2017 no se pudo consultar; las tareas del motor coinciden en los tres manuales consultados.</p>');
        late = late.filter(function (r) { return r.it.kmEvery !== 800; });
        if (late.length) h.push('<h3 class="pl-h late">Atrasado (' + late.length + ')</h3><ul class="pl-list">' + late.map(itemHtml).join('') + '</ul>');
        if (next.length) h.push('<h3 class="pl-h">Próximo servicio: a los ' + R1.fmtInt(nextKm) + ' km (faltan ' + R1.fmtInt(nextKm - K) + ' km)</h3><ul class="pl-list">' + next.map(itemHtml).join('') + '</ul>');
        var soonOther = soon.filter(function (r) { return next.indexOf(r) < 0 && r.it.kmEvery !== 800; });
        if (soonOther.length) h.push('<h3 class="pl-h">Pronto</h3><ul class="pl-list">' + soonOther.map(itemHtml).join('') + '</ul>');
        h.push('<h3 class="pl-h">Siempre: cadena de transmisión</h3><ul class="pl-list">' + chain.map(itemHtml).join('') + '</ul>');
        h.push('<h3 class="pl-h">Por tiempo</h3><ul class="pl-list">' + time.map(itemHtml).join('') + '</ul>');
      }
      if (st.hist.length) {
        h.push('<details style="margin-top:10px"><summary><b>Historial (' + st.hist.length + ')</b></summary><table class="tbl"><thead><tr><th>Tarea</th><th>Km</th><th>Fecha</th><th></th></tr></thead><tbody>');
        st.hist.slice().sort(function (a, b) { return b.km - a.km; }).forEach(function (x) {
          var it = ops().filter(function (o) { return o.key === x.k; })[0];
          h.push('<tr><td>' + R1.esc(it ? it.fila.elemento + ': ' + it.op.texto : x.k) + '</td><td>' + R1.fmtInt(x.km) + '</td><td>' + fmtDate(x.date) + '</td><td><button class="btn sm" type="button" data-del="' + x.id + '" aria-label="Borrar registro">✕</button></td></tr>');
        });
        h.push('</tbody></table></details>');
      }
      card.innerHTML = h.join('');
      card.querySelector('#plKm').addEventListener('change', function (e) { st.km = e.target.value; save(st); render(); });
      R1.$$('[data-done]', card).forEach(function (b) { b.addEventListener('click', function () { st.hist.push({ id: Date.now() + Math.random(), k: b.getAttribute('data-done'), km: +st.km || 0, date: new Date().toISOString() }); save(st); render(); }); });
      R1.$$('[data-del]', card).forEach(function (b) { b.addEventListener('click', function () { st.hist = st.hist.filter(function (x) { return String(x.id) !== b.getAttribute('data-del'); }); save(st); render(); }); });
      R1.$$('[data-pid]', card).forEach(function (b) { b.addEventListener('click', function () { R1.openFicha(b.getAttribute('data-pid')); }); });
      card.querySelector('#plExport').addEventListener('click', function () {
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' }));
        a.download = 'mantenimiento-r1s.json'; document.body.appendChild(a); a.click(); a.remove();
      });
      card.querySelector('#plImport').addEventListener('change', function (e) {
        var f = e.target.files[0]; if (!f) return; var rd = new FileReader();
        rd.onload = function () { try { var d = JSON.parse(rd.result); if (d && Array.isArray(d.hist)) { st = { km: d.km || '', hist: d.hist }; save(st); render(); } } catch (er) { /* archivo no válido */ } };
        rd.readAsText(f);
      });
      card.querySelector('#plClear').addEventListener('click', function () { if (window.confirm('¿Borrar todo el historial de mantenimiento guardado en este navegador?')) { st.hist = []; save(st); render(); } });
    }
    render();
  };
})();
