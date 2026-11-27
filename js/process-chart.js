// Process Chart tool.
// Keeps a list of steps, checks the numbers, and draws the results.
// All text typed by the visitor is inserted with textContent (never as HTML).
(function () {
  'use strict';

  var SYMBOLS = [
    { id: 'operation',  label: 'Operation',  shape: '<circle class="sym sym-operation" cx="12" cy="12" r="9"/>' },
    { id: 'transport',  label: 'Transport',  shape: '<path class="sym sym-transport" d="M3 9h11V5l7 7-7 7v-4H3z"/>' },
    { id: 'inspection', label: 'Inspection', shape: '<rect class="sym sym-inspection" x="4" y="4" width="16" height="16"/>' },
    { id: 'delay',      label: 'Delay',      shape: '<path class="sym sym-delay" d="M5 4h7a8 8 0 0 1 0 16H5z"/>' },
    { id: 'storage',    label: 'Storage',    shape: '<path class="sym sym-storage" d="M12 21 3 5h18z"/>' }
  ];

  var EXAMPLE = [
    ['Receive part at dock',     'operation',  '2',   ''],
    ['Move to inspection area',  'transport',  '1.5', '20'],
    ['Incoming inspection',      'inspection', '3',   ''],
    ['Wait for machine',         'delay',      '5',   ''],
    ['Drill holes',              'operation',  '4',   ''],
    ['Move to deburring',        'transport',  '1',   '10'],
    ['Deburr edges',             'operation',  '2.5', ''],
    ['Final inspection',         'inspection', '2',   ''],
    ['Store in finished goods',  'storage',    '1',   '']
  ];

  var steps = [];
  var nextId = 1;

  var listEl = document.getElementById('step-list');
  var resultsEl = document.getElementById('results');
  var statusEl = document.getElementById('status');

  // ---------- small helpers ----------

  function symbolById(id) {
    for (var i = 0; i < SYMBOLS.length; i++) {
      if (SYMBOLS[i].id === id) return SYMBOLS[i];
    }
    return SYMBOLS[0];
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgIcon(symbolId, size) {
    var span = document.createElement('span');
    span.innerHTML = '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size +
      '" aria-hidden="true" focusable="false">' + symbolById(symbolId).shape + '</svg>';
    return span.firstChild;
  }

  // Parse text typed into a number box.
  // Returns {empty:true}, {invalid:true} or {value:number}.
  function parseNumber(text) {
    var t = String(text).trim();
    if (t === '') return { empty: true };
    var n = Number(t);
    if (!isFinite(n) || n < 0) return { invalid: true };
    return { value: n };
  }

  function fmt(n) { return String(Number(n.toFixed(2))); }
  function pct(part, whole) { return whole > 0 ? (part / whole * 100).toFixed(1) + '%' : '0.0%'; }

  function newStep(desc, symbol, time, distance) {
    return { id: nextId++, desc: desc || '', symbol: symbol || 'operation', time: time || '', distance: distance || '' };
  }

  // ---------- entry rows ----------

  function field(labelText, control, extraClass) {
    var label = el('label', 'f' + (extraClass ? ' ' + extraClass : ''));
    label.appendChild(el('span', 'f-label', labelText));
    label.appendChild(control);
    return label;
  }

  function textInput(fieldName, value, placeholder, numeric) {
    var input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    input.setAttribute('data-field', fieldName);
    if (placeholder) input.placeholder = placeholder;
    if (numeric) input.setAttribute('inputmode', 'decimal');
    input.autocomplete = 'off';
    return input;
  }

  function actionButton(action, symbol, label) {
    var b = el('button', 'btn btn-small', symbol);
    b.type = 'button';
    b.setAttribute('data-action', action);
    b.setAttribute('aria-label', label);
    return b;
  }

  function buildRows(focusSpec) {
    listEl.textContent = '';
    steps.forEach(function (step, index) {
      var row = el('div', 'row');
      row.setAttribute('role', 'listitem');
      row.setAttribute('data-id', step.id);

      row.appendChild(el('span', 'num', String(index + 1)));

      row.appendChild(field('Step description', textInput('desc', step.desc, 'e.g. Drill holes'), 'f-desc'));

      var select = document.createElement('select');
      select.setAttribute('data-field', 'symbol');
      SYMBOLS.forEach(function (s) {
        var o = el('option', '', s.label);
        o.value = s.id;
        if (s.id === step.symbol) o.selected = true;
        select.appendChild(o);
      });
      row.appendChild(field('Symbol', select));

      row.appendChild(field('Time (min)', textInput('time', step.time, 'e.g. 2.5', true)));
      row.appendChild(field('Distance (m, optional)', textInput('distance', step.distance, 'optional', true)));

      var actions = el('div', 'actions');
      var n = index + 1;
      actions.appendChild(actionButton('up', '↑', 'Move step ' + n + ' up'));
      actions.appendChild(actionButton('down', '↓', 'Move step ' + n + ' down'));
      actions.appendChild(actionButton('delete', '✕', 'Delete step ' + n));
      row.appendChild(actions);

      listEl.appendChild(row);
    });

    if (focusSpec) {
      var target = listEl.querySelector('[data-id="' + focusSpec.id + '"] ' + focusSpec.selector);
      if (target) target.focus();
    }
    update();
  }

  // ---------- calculations ----------

  function compute() {
    var info = {
      rows: [],          // per step: parsed time and distance
      problems: [],      // messages about bad input
      pending: 0,        // steps with no time entered yet
      totalTime: 0,
      totalDistance: 0,
      bySymbol: {}
    };
    SYMBOLS.forEach(function (s) { info.bySymbol[s.id] = { count: 0, time: 0 }; });

    steps.forEach(function (step, index) {
      var n = index + 1;
      var t = parseNumber(step.time);
      var d = parseNumber(step.distance);
      var timeOk = t.value !== undefined;
      var distOk = d.empty || d.value !== undefined;

      if (t.invalid) info.problems.push('Step ' + n + ': time must be a number that is 0 or more.');
      if (t.empty) info.pending++;
      if (d.invalid) info.problems.push('Step ' + n + ': distance must be a number that is 0 or more, or left blank.');

      info.rows.push({ step: step, time: timeOk ? t.value : null, timeBad: !!t.invalid, distBad: !!d.invalid });

      if (timeOk) {
        info.totalTime += t.value;
        info.bySymbol[step.symbol].count++;
        info.bySymbol[step.symbol].time += t.value;
      }
      if (distOk && d.value !== undefined) info.totalDistance += d.value;
    });
    return info;
  }

  // ---------- drawing the results ----------

  function renderResults(info) {
    resultsEl.textContent = '';

    if (!steps.length) {
      resultsEl.appendChild(el('p', 'empty', 'Add a step, or load the example, to see your chart.'));
      return;
    }

    var counted = info.rows.filter(function (r) { return r.time !== null; });
    if (!counted.length) {
      resultsEl.appendChild(el('p', 'empty', 'Enter a time for at least one step to see the totals and bars.'));
    }

    // Summary tiles
    var summary = el('div', 'summary');
    function tile(label, value) {
      var t = el('div', 'tile');
      t.appendChild(el('span', 'label', label));
      t.appendChild(el('span', 'value', value));
      summary.appendChild(t);
    }
    var opTime = info.bySymbol.operation.time;
    tile('Total time', fmt(info.totalTime) + ' min');
    tile('Value-added time', pct(opTime, info.totalTime));
    tile('Steps', String(steps.length));
    tile('Total distance', fmt(info.totalDistance) + ' m');
    resultsEl.appendChild(summary);

    // Process chart
    resultsEl.appendChild(el('h3', '', 'Process chart'));
    var flow = el('ol', 'flow');
    info.rows.forEach(function (r, i) {
      var sym = symbolById(r.step.symbol);
      var li = el('li');
      li.appendChild(svgIcon(sym.id, 28));
      var text = el('span', 'step-text');
      text.appendChild(document.createTextNode((i + 1) + '. ' + (r.step.desc.trim() || '(no description)')));
      var meta = sym.label + ' · ' + (r.time !== null ? fmt(r.time) + ' min' : 'no time yet');
      var dist = parseNumber(r.step.distance);
      if (dist.value !== undefined && dist.value > 0) meta += ' · ' + fmt(dist.value) + ' m';
      text.appendChild(el('span', 'step-meta', meta));
      li.appendChild(text);
      flow.appendChild(li);
    });
    resultsEl.appendChild(flow);

    if (!counted.length) return;

    // Time bars
    resultsEl.appendChild(el('h3', '', 'Time per step'));
    var bars = el('div', 'bars');
    var maxTime = Math.max.apply(null, counted.map(function (r) { return r.time; }));
    counted.forEach(function (r) {
      var number = steps.indexOf(r.step) + 1;
      var row = el('div', 'bar-row');
      row.appendChild(el('div', 'bar-label', number + '. ' + (r.step.desc.trim() || '(no description)')));
      var track = el('div', 'bar-track');
      var bar = el('div', 'bar bar-' + r.step.symbol);
      bar.style.width = (maxTime > 0 ? r.time / maxTime * 100 : 0) + '%';
      track.appendChild(bar);
      row.appendChild(track);
      row.appendChild(el('div', 'bar-value', fmt(r.time) + ' min'));
      bars.appendChild(row);
    });
    resultsEl.appendChild(bars);

    // Totals by symbol
    resultsEl.appendChild(el('h3', '', 'Totals by symbol'));
    var table = el('table');
    var thead = el('thead');
    var hr = el('tr');
    ['Symbol', 'Steps', 'Time (min)', '% of time'].forEach(function (h) {
      var th = el('th', '', h);
      th.scope = 'col';
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = el('tbody');
    SYMBOLS.forEach(function (s) {
      var b = info.bySymbol[s.id];
      var tr = el('tr');
      var first = el('td');
      var cell = el('span', 'sym-cell');
      cell.appendChild(svgIcon(s.id, 20));
      cell.appendChild(document.createTextNode(s.label));
      first.appendChild(cell);
      tr.appendChild(first);
      tr.appendChild(el('td', '', String(b.count)));
      tr.appendChild(el('td', '', fmt(b.time)));
      tr.appendChild(el('td', '', pct(b.time, info.totalTime)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    resultsEl.appendChild(table);
  }

  function renderStatus(info) {
    statusEl.textContent = '';
    if (info.problems.length) {
      var p = el('span', 'problem', info.problems.join(' '));
      statusEl.appendChild(p);
    } else if (info.pending && steps.length) {
      statusEl.textContent = info.pending === 1
        ? '1 step has no time yet. It is left out of the totals until you enter one.'
        : info.pending + ' steps have no time yet. They are left out of the totals until you enter one.';
    }
  }

  function markInvalid(info) {
    info.rows.forEach(function (r) {
      var row = listEl.querySelector('[data-id="' + r.step.id + '"]');
      if (!row) return;
      var timeInput = row.querySelector('[data-field="time"]');
      var distInput = row.querySelector('[data-field="distance"]');
      if (timeInput) timeInput.setAttribute('aria-invalid', r.timeBad ? 'true' : 'false');
      if (distInput) distInput.setAttribute('aria-invalid', r.distBad ? 'true' : 'false');
    });
  }

  function update() {
    var info = compute();
    markInvalid(info);
    renderStatus(info);
    renderResults(info);
  }

  // ---------- events ----------

  function stepFromEvent(e) {
    var row = e.target.closest('.row');
    if (!row) return null;
    var id = Number(row.getAttribute('data-id'));
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].id === id) return { step: steps[i], index: i };
    }
    return null;
  }

  function onFieldChange(e) {
    var name = e.target.getAttribute('data-field');
    if (!name) return;
    var found = stepFromEvent(e);
    if (!found) return;
    found.step[name] = e.target.value;
    update();
  }
  listEl.addEventListener('input', onFieldChange);
  listEl.addEventListener('change', onFieldChange);

  listEl.addEventListener('click', function (e) {
    var button = e.target.closest('button[data-action]');
    if (!button) return;
    var found = stepFromEvent(e);
    if (!found) return;
    var action = button.getAttribute('data-action');
    var i = found.index;

    if (action === 'delete') {
      steps.splice(i, 1);
      buildRows();
      document.getElementById('add-step').focus();
    } else if (action === 'up' && i > 0) {
      steps.splice(i - 1, 0, steps.splice(i, 1)[0]);
      buildRows({ id: found.step.id, selector: '[data-action="up"]' });
    } else if (action === 'down' && i < steps.length - 1) {
      steps.splice(i + 1, 0, steps.splice(i, 1)[0]);
      buildRows({ id: found.step.id, selector: '[data-action="down"]' });
    }
  });

  document.getElementById('add-step').addEventListener('click', function () {
    var step = newStep();
    steps.push(step);
    buildRows({ id: step.id, selector: '[data-field="desc"]' });
  });

  document.getElementById('load-example').addEventListener('click', function () {
    steps = EXAMPLE.map(function (r) { return newStep(r[0], r[1], r[2], r[3]); });
    buildRows();
  });

  document.getElementById('clear-all').addEventListener('click', function () {
    if (steps.length && !window.confirm('Remove all steps?')) return;
    steps = [];
    buildRows();
  });

  // Start with one empty row so it is clear where to type.
  steps.push(newStep());
  buildRows();
})();
