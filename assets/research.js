// Small, self-contained models for the Research page. No paper results or user data.
(() => {
  const el = id => document.getElementById(id);
  const blue = 'var(--plot)', orange = 'var(--orange)', ink = 'var(--ink)';
  const series = (n, fn) => Array.from({length: n}, (_, i) => fn(i));
  const point = (x, y) => x.toFixed(2) + ',' + y.toFixed(2);
  const line = (points, color, width = 1.5, attrs = '') =>
    '<path d="M' + points.join('L') + '" stroke="' + color + '" stroke-width="' + width + '" fill="none" ' + attrs + '/>';
  const label = (x, y, text, anchor = 'middle') =>
    '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + text + '</text>';
  const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

  // X_t = sqrt(1-t) X_0 + sqrt(t) Z. Equal weights, means (+/-2,0), covariance .36 I.
  const noise = el('noise');
  function surface() {
    const t = noise.value / 100;
    const mean = 2 * Math.sqrt(1 - t);
    const variance = .36 * (1 - t) + t;
    function project(x, y) {
      const bell = m => Math.exp(-((x - m) ** 2 + y * y) / (2 * variance));
      const z = (bell(mean) + bell(-mean)) / (2 * variance);
      return point(260 + 45 * x - 15 * y, 200 + 16 * y - 113 * z);
    }
    // Paint rows from back to front, masking hidden edges of the mesh.
    const row = y => series(105, i => project((i - 52) / 12, y));
    let back = row(-3.6), mesh = '';
    for (let j = 1; j <= 36; j++) {
      const front = row((j - 18) / 5);
      mesh += '<path fill="var(--paper)" d="M' + back.join('L') + 'L' + [...front].reverse().join('L') + 'Z"/>';
      const cross = series(53, i => 'M' + back[i * 2] + 'L' + front[i * 2]).join('');
      mesh += '<path d="M' + back.join('L') + cross + '" stroke="' + blue + '" fill="none"/>';
      back = front;
    }
    el('density').innerHTML = mesh + line(back, blue, 1) + line(row(0), orange, 3.4);
    noise.nextElementSibling.value = noise.value + '%';
  }
  const reverse = el('reverse');
  let animation;
  function stop() {
    cancelAnimationFrame(animation);
    animation = null;
    reverse.textContent = 'Play in reverse';
  }
  noise.oninput = () => { stop(); surface(); };
  reverse.onclick = () => {
    if (animation) return stop();
    const start = performance.now();
    reverse.textContent = 'Stop';
    function frame(now) {
      noise.value = Math.max(0, 100 - Math.round((now - start) / 36));
      surface();
      if (noise.valueAsNumber > 0) animation = requestAnimationFrame(frame);
      else stop();
    }
    animation = requestAnimationFrame(frame);
  };
  surface();

  // X = G + noise, Y = 0.65 X - 1.8 G + noise. Center within groups for adjusted OLS.
  const average = (rows, fn) => rows.reduce((s, r) => s + fn(r), 0) / rows.length;
  let observations;
  function scatter() {
    const adjusted = el('adjust').checked;
    const groups = adjusted ? [-1, 1].map(g => observations.filter(p => p.g === g)) : [observations];
    let xy = 0, xx = 0;
    const centers = groups.map(rows => {
      const mx = average(rows, p => p.x), my = average(rows, p => p.y);
      for (const p of rows) {
        xy += (p.x - mx) * (p.y - my);
        xx += (p.x - mx) ** 2;
      }
      return [mx, my];
    });
    const slope = xy / xx;
    const X = x => 274 + 213 * x / Math.max(3, ...observations.map(p => Math.abs(p.x)));
    const Y = y => 110 - 94 * y / Math.max(3, ...observations.map(p => Math.abs(p.y)));
    let svg = line(['46,6', '46,212', '512,212'], 'var(--line)') +
      label(275, 241, 'Exposure') + '<g transform="translate(23 110) rotate(-90)">' + label(0, 0, 'Outcome') + '</g>';
    for (const {x, y, g} of observations) {
      svg += g < 0
        ? '<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="3.6" fill="' + blue + '" opacity=".78"/>'
        : '<rect x="' + (X(x) - 3) + '" y="' + (Y(y) - 3) + '" width="6" height="6" fill="' + orange + '" opacity=".82"/>';
    }
    for (const [mx, my] of centers) {
      const reach = adjusted ? 1.38 : 2.55;
      const segment = [-reach, reach].map(dx => point(X(mx + dx), Y(my + slope * dx)));
      svg += line(segment, 'var(--paper)', 6) + line(segment, ink, 2.6);
    }
    el('scatter').innerHTML = svg;
    el('slope').value = 'Slope: ' + (slope > 0 ? '+' : '') + slope.toFixed(2);
  }
  el('adjust').onchange = scatter;
  el('resample').onclick = () => {
    observations = series(120, i => {
      const g = i % 2 ? 1 : -1;
      const x = g + .53 * normal();
      return {g, x, y: .65 * x - 1.8 * g + .36 * normal()};
    });
    scatter();
  };
  el('resample').onclick();

  // Fixed illustrative lower limit; the same observations are reused as lambda changes.
  let stream;
  function chart() {
    const weight = el('weight');
    const lambda = weight.value / 100;
    weight.nextElementSibling.value = weight.value + '%';
    const limit = .65;
    let last = .84;
    const smooth = stream.map(x => last = lambda * x + (1 - lambda) * last);
    const alarm = smooth.findIndex(x => x < limit);
    const X = i => 54 + i * 6.36;
    const Y = p => 210 - p * 196;
    const trace = values => values.map((v, i) => point(X(i), Y(v)));
    let svg = '';
    for (const level of [0, .5, 1]) {
      svg += line([point(X(0), Y(level)), point(X(71), Y(level))], 'var(--line)', 1)
        + label(44, Y(level) + 5, level.toFixed(1), 'end');
    }
    for (const i of [0, 17, 35, 53, 71]) svg += label(X(i), 238, i + 1);
    svg += line([point(X(36), 14), point(X(36), 210)], 'var(--muted)', 1, 'stroke-dasharray="3 4"')
      + label(X(36) + 7, 200, 'Shift', 'start')
      + line(trace(stream), blue, 1.7, 'opacity=".35"')
      + line([point(X(0), Y(limit)), point(X(71), Y(limit))], orange, 1.8, 'stroke-dasharray="6 4"')
      + label(44, Y(limit) + 5, '0.65', 'end')
      + line(trace(smooth), blue, 3);
    if (alarm >= 0) svg += '<circle cx="' + X(alarm) + '" cy="' + Y(smooth[alarm]) +
      '" r="6" fill="' + orange + '" stroke="var(--paper)" stroke-width="2"/>';
    el('chart').innerHTML = svg;
    el('alarm').value = alarm < 0 ? 'No alarm' : (alarm < 36 ? 'False alarm: ' : 'Alarm: ') + (alarm + 1);
  }
  el('weight').oninput = chart;
  el('redraw').onclick = () => {
    stream = series(72, i => Math.max(.02, Math.min(.99, (i < 36 ? .84 : .47) + .115 * normal())));
    chart();
  };
  el('redraw').onclick();
})();
