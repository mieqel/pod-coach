/*
 * Creating and editing drills.
 */

function stepper(k, val, min, max, st, unit = '', scale = 1) {
  const dec = String(st).split('.')[1]?.length || 0;
  return `<div class="step" data-k="${k}" data-min="${min}" data-max="${max}" data-st="${st}" data-scale="${scale}"><button type="button" data-d="-1" aria-label="Less">−</button><input inputmode="decimal" aria-label="${k}" value="${(val / scale).toFixed(dec)}">${unit ? `<span>${unit}</span>` : ''}<button type="button" data-d="1" aria-label="More">+</button></div>`;
}
const field = (label, hint, ctl) =>
  `<div class="field"><div><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</div>${ctl}</div>`;
const seg = (k, opts, curv) =>
  `<div class="seg">${opts.map(([v, l]) => `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${String(curv) === String(v)}">${l}</button>`).join('')}</div>`;
const swatch = (k, curv, skip) =>
  `<div class="swatch">${Object.keys(COLORS)
    .filter((c) => c !== skip)
    .map(
      (c) =>
        `<button type="button" data-set="${k}" data-v="${c}" aria-pressed="${c === curv}" aria-label="${c}" style="--c:${COLORS[c]}"></button>`,
    )
    .join('')}</div>`;
const mswatch = (k, sel, skip = [], p) =>
  `<div class="swatch">${Object.keys(COLORS)
    .filter((c) => !skip.includes(c))
    .map(
      (c) =>
        `<button type="button" data-set="${k}" data-v="${c}"${p != null ? ` data-p="${p}"` : ''} aria-pressed="${sel.includes(c)}" aria-label="${c}" title="${c}" style="--c:${COLORS[c]}"></button>`,
    )
    .join('')}</div>`;
let edPick = false;
function typeSec(s) {
  const m = s.mode;
  if (!edPick)
    return `<div class="sec"><h3>Drill type</h3><div class="typecard" style="--m:${MCOL[m]}"><span class="mini"><i class="on" style="--c:${MCOL[m]}"></i></span><div><b>${MODES[m]}</b><p class="muted">${HELP[m]}</p></div><button type="button" class="btn small ghost" id="ed-chtype">Change type</button></div></div>`;
  return `<div class="sec"><div class="row" style="justify-content:space-between"><h3>Pick a drill type</h3>${s.name !== 'New drill' || S.sessions.length ? '<button type="button" class="btn small ghost" id="ed-keeptype">Keep ' + esc(MODES[m]) + '</button>' : ''}</div><p class="muted">Tap the type you want. You can change it again later.</p><div class="modes">${Object.keys(
    MODES,
  )
    .map(
      (k) =>
        `<button type="button" class="mode" data-set="mode" data-v="${k}" aria-pressed="${k === m}" style="--m:${MCOL[k]}"><span class="mini"><i class="on" style="--c:${MCOL[k]}"></i></span><b>${MODES[k]}</b></button>`,
    )
    .join('')}</div><p class="muted" style="margin-top:6px">${HELP[m]}</p></div>`;
}
const PACE = [
  [0, 'Until hit', 'no rush'],
  [3000, '3 s', 'slow'],
  [2000, '2 s', 'normal'],
  [1500, '1.5 s', 'quick'],
  [1000, '1 s', 'fast'],
];
const CPACE = [
  [0, 'No limit', 'until cleared'],
  [5000, '5 s', 'relaxed'],
  [3000, '3 s', 'normal'],
  [2000, '2 s', 'fast'],
];
let edMore = false;
const moreBox = (sum, inner) =>
  `<details class="more" id="ed-more"${edMore ? ' open' : ''}><summary><span>More options<small>${sum}</small></span></summary><div class="stack">${inner}</div></details>`;
const edEnd = () =>
  `<div class="links edend"><button type="button" class="btn small" data-act="dup">Duplicate drill</button><button type="button" class="btn small ghost" data-act="del">Delete drill</button></div>`;
const edName = (s) =>
  `<label class="lab" for="ed-name">Drill name<input type="text" id="ed-name" value="${esc(s.name)}"></label>`;
function paceSeg(s) {
  const P = s.mode === 'clearall' ? CPACE : PACE,
    hit = P.some((p) => p[0] === s.timeout);
  return `<div class="seg pace">${P.map(([v, l, sm]) => `<button type="button" data-set="pace" data-v="${v}" aria-pressed="${s.timeout === v}">${l}<small>${sm}</small></button>`).join('')}${hit ? '' : `<button type="button" data-set="pace" data-v="${s.timeout}" aria-pressed="true">${secs(s.timeout)}<small>custom</small></button>`}</div>`;
}
function renderEdit() {
  const s = heal(sess(S.sel.session));
  if (!s) return show('home');
  const m = s.mode;
  if (m === 'steps' || m === 'beep') return renderEdit2(s);
  if (m === 'memory') return renderMem(s);
  const cl = m === 'clearall';
  let b = field(
    'Number of pods',
    '',
    stepper('pods', s.pods, m === 'multi' ? s.players || 2 : 1, 12, 1),
  );
  if (m === 'multi')
    b += field(
      'Players',
      'Each player has their own colour',
      stepper('players', s.players || 2, 2, 4, 1),
    );
  if (m === 'find')
    b += field(
      'Players',
      'Each player gets their own pods and plays at the same time',
      seg(
        'fplayers',
        [
          [1, '1'],
          [2, '2'],
          [3, '3'],
        ],
        fpN(s),
      ),
    );
  b += `<div class="field col"><div><b>${cl ? 'Time to clear all pods' : 'How long each light stays on'}</b><small>${cl ? 'Not cleared in time counts as a miss' : 'Shorter is harder. Not hit in time counts as a miss.'}</small></div>${paceSeg(s)}</div>`;
  if (m !== 'multi')
    b += `<div class="field col"><div><b>${m === 'gonogo' ? 'Colours to hit' : m === 'find' ? 'Target colours' : 'Light colours'}</b><small>Tap to pick one or more</small></div>${mswatch('colors', s.colors)}</div>`;
  if (m === 'gonogo')
    b += `<div class="field col"><div><b>Don't-hit colours</b><small>The distractors, one or more</small></div>${mswatch('dcolors', s.dcolors, s.colors)}</div>`;
  b +=
    field('Rounds', '', stepper('rounds', s.rounds, 1, 20, 1)) +
    field('Round length', '', stepper('work', s.work, 5, 600, 5, 's')) +
    field('Rest between rounds', '', stepper('rest', s.rest, 0, 600, 5, 's'));
  let x = '';
  if (s.timeout > 0)
    x += field(
      cl ? 'Exact time to clear' : 'Exact time a light stays on',
      'Any time from 0.25 s',
      stepper('timeout', s.timeout, 0.25, 15, 0.25, 's', 1000),
    );
  x +=
    field('Gap before the next light', 'Shortest', stepper('dmin', s.dmin, 0, 10, 0.1, 's', 1000)) +
    field(
      '',
      'Longest (the gap is random between the two)',
      stepper('dmax', s.dmax, 0, 10, 0.1, 's', 1000),
    );
  if (m === 'multi')
    for (let p = 0; p < (s.players || 2); p++)
      x += `<div class="field col"><div><b>Player ${p + 1} colour</b></div>${mswatch('pcol', [pcol(s, p)], [], p)}</div>`;
  else {
    x += `<div class="field col"><div><b>Colour sets</b><small>Pick a ready-made set of colours</small></div><div class="row" style="gap:6px">${Object.keys(
      PRESETS,
    )
      .map(
        (k) => `<button type="button" class="chip" data-set="preset" data-v="${k}">${k}</button>`,
      )
      .join('')}</div></div>`;
    if (s.colors.length > 1) {
      const opts = Object.entries(CMODES).filter(([k]) => (m === 'find' ? k !== 'pod' : true));
      x += field(
        'How the colours are used',
        m === 'find'
          ? 'The target colour changes; it shows at the top of the screen, and Voice coach says it out loud'
          : m === 'clearall'
            ? 'One per pod turns the pods into a rainbow'
            : 'One per pod: each pod keeps the same colour all drill',
        seg('cmode', opts, s.cmode === 'one' ? 'random' : s.cmode).replace(
          'class="seg"',
          'class="seg seg2"',
        ),
      );
    }
  }
  if (m === 'gonogo')
    x += field('How often a distractor shows', '', stepper('dpct', s.dpct, 5, 90, 5, '%'));
  if (m === 'find')
    x += `<div class="field col"><div><b>${fpN(s) > 1 ? 'Pods lit at once (per player)' : 'Pods lit at once'}</b><small>All = every pod lights up, one is the right colour</small></div>${seg('lit', [[0, 'All'], ...[2, 3, 4, 5].filter((q) => q < s.pods / fpN(s)).map((q) => [q, String(q)])], s.lit > 0 && s.lit < s.pods / fpN(s) ? s.lit : 0)}</div>`;
  x += field(
    'Get-ready countdown',
    'Time to get in position before round 1',
    stepper('ready', s.ready ?? 3, 0, 30, 1, 's'),
  );
  x += field(
    'Round ends',
    '',
    seg(
      'emode',
      [
        ['time', 'When time is up'],
        ['hits', 'After a number of hits'],
      ],
      s.endHits > 0 ? 'hits' : 'time',
    ),
  );
  if (s.endHits > 0)
    x += field(
      'Hits to finish a round',
      'The round also stops if time runs out first',
      stepper('endHits', s.endHits, 1, 500, 1),
    );
  $('ed').innerHTML =
    `${edName(s)}${typeSec(s)}<div class="panel sec">${b}<p class="muted" style="padding-top:12px">${MODES[m]} · ${s.pods} pods · ${s.rounds} × ${s.work} s with ${s.rest} s rest · light ${lightText(s)} · total ${fmt(total(s))}</p></div>${moreBox('Exact timing, colour rules, countdown, round ends', x)}${edEnd()}`;
}
const MPRE = {
  easy: ['Easy', 3, 2, 1400, 'pod', 1, [2, 90, 60, 5]],
  medium: ['Medium', 4, 3, 1000, 'pod', 1, [2, 75, 45, 4]],
  hard: ['Hard', 5, 4, 700, 'pod', 0, [2, 60, 30, 3]],
  expert: ['Expert', 6, 5, 450, 'one', 0, [3, 60, 30, 3]],
};
const MSUB = {
  easy: '3 pods · slow · extra help',
  medium: '4 pods · steady · extra help',
  hard: '5 pods · quicker · no help',
  expert: '6 pods · fast · one colour',
};
const memLevel = (s) => {
  const spd = s.dmin || 700,
    own = s.cmode === 'pod';
  return Object.keys(MPRE).find((k) => {
    const p = MPRE[k];
    return (
      s.pods === p[1] &&
      (s.memStart || 3) === p[2] &&
      spd === p[3] &&
      (p[4] === 'pod') === own &&
      !!p[5] === !!s.memAssist
    );
  });
};
const ALLC = ['Red', 'Blue', 'Green', 'Yellow', 'Cyan', 'Magenta', 'Orange', 'White'];
function renderMem(s) {
  const spd = s.dmin || 700,
    own = s.cmode === 'pod',
    pre = memLevel(s);
  const btn = (k, v, l, on, sub) =>
    `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${on}">${l}${sub ? `<small style="display:block;font-weight:400;opacity:.75">${sub}</small>` : ''}</button>`;
  const more = `${field('Number of pods', 'More pods = harder to remember', stepper('pods', s.pods, 2, 12, 1))}
    ${field('Starting pattern length', 'How many flashes in the first pattern', stepper('memStart', s.memStart || 3, 2, 10, 1))}
    <div class="field col"><div><b>Flash speed</b><small>How long each pod lights while showing the pattern</small></div>
      <div class="seg seg2">${[
        [1400, 'Very slow', '1.4 s'],
        [1000, 'Slow', '1 s'],
        [700, 'Medium', '0.7 s'],
        [500, 'Fast', '0.5 s'],
        [350, 'Very fast', '0.35 s'],
      ]
        .map(([v, l, sub]) => btn('memspd', v, l, spd === v, sub))
        .join('')}</div></div>
    <div class="field col"><div><b>Colours</b></div><div class="seg seg2">${btn('memcol', 'pod', 'Each pod its own colour', own, 'Easier: colours help you remember')}${btn('memcol', 'one', 'All the same colour', !own, 'Harder: remember positions only')}</div></div>
    ${own ? '' : `<div class="field col"><div><b>Colour</b></div><div class="swatch">${ALLC.map((c) => `<button type="button" data-set="memone" data-v="${c}" aria-pressed="${s.colors[0] === c}" aria-label="${c}" title="${c}" style="--c:${COLORS[c]}"></button>`).join('')}</div></div>`}
    <div class="field col"><div><b>Extra help</b><small>Good for seniors and beginners</small></div>
      <div class="seg seg2">${btn('memAssist', '1', 'On', !!s.memAssist, "Pods glow when it's your turn, a hint after 5 s, a mistake replays the pattern")}${btn('memAssist', '0', 'Off', !s.memAssist, 'Pods stay dark, a mistake gives a new pattern')}</div></div>
    <div class="field col"><div><b>After a mistake</b><small>${s.memAssist ? 'Shows the right pod, then the pattern again' : 'All pods flash red, then a new pattern'}</small></div>
      <div class="seg seg2">${btn('memFail', 'same', 'Same length again', s.memFail !== 'short')}${btn('memFail', 'short', 'One shorter', s.memFail === 'short')}</div></div>
    ${field('Get-ready countdown', '', stepper('ready', s.ready ?? 3, 0, 30, 1, 's'))}`;
  $('ed').innerHTML = `${edName(s)}${typeSec(s)}
  <div class="panel sec"><div class="field col" style="border:0;padding-top:4px"><div><b>Level</b><small>Sets pods, pattern length, flash speed and help in one go</small></div>
    <div class="seg seg2">${Object.entries(MPRE)
      .map(([k, p]) => btn('mpreset', k, p[0], pre === k, MSUB[k]))
      .join('')}</div>
    ${pre ? '' : '<p class="muted">Custom settings: pick a level to reset them.</p>'}</div>
    ${field('Rounds', '', stepper('rounds', s.rounds, 1, 20, 1))}
    ${field('Round length', '', stepper('work', s.work, 15, 600, 5, 's'))}
    ${field('Rest between rounds', '', stepper('rest', s.rest, 0, 600, 5, 's'))}
    <p class="muted" style="padding-top:12px">${s.pods} pods flash a pattern of ${s.memStart || 3}, ${spd / 1000} s per flash, ${own ? 'each pod in its own colour' : 'all ' + s.colors[0].toLowerCase()}. Right = one longer, wrong = ${s.memFail === 'short' ? 'one shorter' : 'same length again'}.${s.memAssist ? ' Extra help is on.' : ''} ${s.rounds} × ${s.work} s · total ${fmt(total(s))}.</p></div>
  ${moreBox('Pods, pattern, flash speed, colours, extra help', more)}${edEnd()}`;
}
function memSet(s, k, v) {
  if (k === 'mpreset') {
    const p = MPRE[v];
    s.pods = p[1];
    s.memStart = p[2];
    s.dmin = s.dmax = p[3];
    s.memAssist = !!p[5];
    [s.rounds, s.work, s.rest, s.ready] = p[6];
    s.memFail = 'same';
    memSet(s, 'memcol', p[4]);
    return;
  }
  if (k === 'memAssist') {
    s.memAssist = v === '1';
    return;
  }
  if (k === 'memspd') {
    s.dmin = s.dmax = +v;
    return;
  }
  if (k === 'memcol') {
    if (v === 'pod') {
      s.colors = ALLC.slice();
      s.cmode = 'pod';
    } else {
      s.colors = [s.colors.find((c) => c !== 'White') || 'Blue'];
      s.cmode = 'one';
    }
    return;
  }
  if (k === 'memone') {
    s.colors = [v];
    s.cmode = 'one';
    return;
  }
  if (k === 'memFail') s.memFail = v;
}
function afterCols(s) {
  s.color = s.colors[0];
  if (s.colors.length > 1 && s.cmode === 'one') s.cmode = 'random';
  s.dcolors = s.dcolors.filter((c) => !s.colors.includes(c));
  if (!s.dcolors.length)
    s.dcolors = [Object.keys(COLORS).find((c) => !s.colors.includes(c)) || 'Red'];
}
function renderEdit2(s) {
  const m = s.mode;
  if (m === 'steps' && !Array.isArray(s.steps))
    s.steps = [
      { p: 0, c: 'Blue' },
      { p: 1, c: 'Red' },
      { p: 0, c: 'Green' },
    ];
  let h = `${edName(s)}${typeSec(s)}`;
  if (m === 'steps') {
    h += `<div class="panel sec"><h3>Steps</h3>${field(
      'Order',
      '',
      seg(
        'sorder',
        [
          ['set', 'My own order'],
          ['rand', 'Random'],
        ],
        s.random > 0 ? 'rand' : 'set',
      ),
    )}`;
    if (s.random > 0)
      h += field(
        'Number of random steps',
        'Each run uses a new random order',
        stepper('random', s.random, 3, 100, 1),
      );
    else {
      h += s.steps
        .map(
          (x, k) =>
            `<div class="stepedit"><span class="n">${k + 1}</span><label class="row" style="gap:6px">Pod<select data-sp="${k}" aria-label="Step ${k + 1} pod">${Array.from({ length: s.pods }, (_, i) => `<option value="${i}"${i === x.p ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><span class="swatch" style="gap:4px">${Object.keys(
              COLORS,
            )
              .map(
                (c) =>
                  `<button type="button" data-sc="${k}" data-v="${c}" aria-pressed="${c === x.c}" aria-label="Step ${k + 1} ${c}" style="--c:${COLORS[c]};width:30px;height:30px;border-width:2px"></button>`,
              )
              .join(
                '',
              )}</span>${s.steps.length > 2 ? `<button type="button" class="btn small ghost" data-sdel="${k}" aria-label="Remove step ${k + 1}">✕</button>` : ''}</div>`,
        )
        .join('');
      h += `<div class="row" style="padding-top:10px"><button type="button" class="btn small" data-sadd="1">+ Add step</button><span class="muted">The clock stops when the last step is hit.</span></div>`;
    }
    h += `${field('Number of pods', '', stepper('pods', s.pods, 1, 12, 1))}${field('Runs', 'Repeat the whole sequence; the best run is your score', stepper('rounds', s.rounds, 1, 10, 1))}</div>`;
    h += moreBox(
      'Rest, countdown' + (s.random > 0 ? ', colours' : ''),
      `${field('Rest between runs', '', stepper('rest', s.rest, 0, 600, 5, 's'))}${field('Get-ready countdown', 'For Start. Start on hit has no countdown.', stepper('ready', s.ready ?? 3, 0, 30, 1, 's'))}${s.random > 0 ? `<div class="field col"><div><b>Light colours</b><small>Tap one or more</small></div>${mswatch('colors', s.colors)}</div>` : ''}`,
    );
  } else {
    h += `<div class="panel sec">${field('Distance between pods', 'The pace is worked out from this', stepper('dist', s.dist || 10, 5, 30, 1, 'm'))}${field('Start at level', '', stepper('startLevel', s.startLevel || 1, 1, 21, 1))}${field('Players', 'Each player gets their own 2 pods', stepper('bplayers', bpN(s), 1, 3, 1))}</div>`;
    h += moreBox(
      'Misses to end, pods, countdown, colours',
      `${field('Misses in a row to end', '', stepper('strike', s.strike || 2, 1, 5, 1))}${bpN(s) > 1 ? '' : field('Number of pods', '2 for shuttles; 1 if you run out and back to the same pod', stepper('pods', s.pods, 1, 2, 1))}${field('Get-ready countdown', '', stepper('ready', s.ready ?? 5, 0, 30, 1, 's'))}<div class="field col"><div><b>Light colours</b><small>Tap one or more</small></div>${mswatch('colors', s.colors)}</div>${s.colors.length > 1 ? field('How the colours are used', '', seg('cmode', Object.entries(CMODES), s.cmode === 'one' ? 'random' : s.cmode).replace('class="seg"', 'class="seg seg2"')) : ''}`,
    );
  }
  $('ed').innerHTML = h + edEnd();
}
$('ed').addEventListener('change', (e) => {
  const s = sess(S.sel.session),
    t = e.target;
  if (t.dataset.sp != null) {
    s.steps[+t.dataset.sp].p = +t.value;
    save();
    renderEdit();
  }
});
$('ed').addEventListener('click', (e) => {
  const s = sess(S.sel.session),
    t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (d.sc != null) {
    s.steps[+d.sc].c = d.v;
    save();
    renderEdit();
  }
  if (d.sdel != null) {
    s.steps.splice(+d.sdel, 1);
    save();
    renderEdit();
  }
  if (d.sadd) {
    const l = s.steps[s.steps.length - 1];
    s.steps.push({ p: (l.p + 1) % s.pods, c: 'Red' });
    save();
    renderEdit();
  }
  if (d.set === 'sorder') {
    s.random = d.v === 'rand' ? s.random || 20 : 0;
    save();
    renderEdit();
  }
});
function fix(s) {
  if (s.mode === 'steps' && Array.isArray(s.steps))
    s.steps.forEach((x) => {
      if (x.p >= s.pods) x.p = s.pods - 1;
    });
  if (s.dmax < s.dmin) s.dmax = s.dmin;
  if (s.mode === 'multi' && s.pods < (s.players || 2)) s.pods = s.players || 2;
  if (s.mode === 'find' && s.lit >= s.pods) s.lit = 0;
  fpFix(s);
  if (s.mode === 'beep') {
    if (bpN(s) > 1) s.pods = 2 * bpN(s);
    else if (s.pods > 2) s.pods = 2;
  }
  save();
  renderEdit();
}
function setStep(el, v) {
  const s = sess(S.sel.session),
    d = el.dataset,
    sc = +d.scale,
    st = +d.st;
  v = Math.round(v / st) * st;
  v = Math.min(+d.max, Math.max(+d.min, v));
  v = +(v * sc).toFixed(3);
  s[d.k] = v;
  if (d.k === 'dmin' && s.mode === 'memory') s.dmax = v;
  if (d.k === 'dmax' && s.dmax < s.dmin) s.dmin = s.dmax;
  fix(s);
}
$('ed').addEventListener('click', (e) => {
  const s = sess(S.sel.session);
  const b = e.target.closest('[data-d]');
  if (b) {
    const el = b.closest('.step');
    setStep(el, s[el.dataset.k] / +el.dataset.scale + +b.dataset.d * +el.dataset.st);
    return;
  }
  const t = e.target.closest('[data-set]');
  if (!t) return;
  const k = t.dataset.set,
    v = t.dataset.v;
  if (['mpreset', 'memspd', 'memcol', 'memone', 'memFail', 'memAssist'].includes(k)) {
    memSet(s, k, v);
    save();
    return renderEdit();
  }
  if (k === 'pace') s.timeout = +v;
  else if (k === 'tmode') s.timeout = v === 'hit' ? 0 : s.timeout || 2000;
  else if (k === 'emode') s.endHits = v === 'hits' ? s.endHits || 20 : 0;
  else if (k === 'mode') {
    edPick = false;
    const was = s.mode;
    s.mode = v;
    if (v === 'memory' && was !== 'memory') {
      s.timeout = 0;
      s.endHits = 0;
      memSet(s, 'mpreset', 'medium');
    }
    if (v === 'beep') {
      s.pods = 2;
      s.rounds = 1;
    }
    if (v === 'steps') s.rounds = Math.min(s.rounds, 3);
  } else if (k === 'sorder') return;
  else if (k === 'colors') {
    const has = s.colors.includes(v);
    if (has && s.colors.length === 1) return toast('Keep at least one colour');
    s.colors = has ? s.colors.filter((c) => c !== v) : [...s.colors, v];
    afterCols(s);
  } else if (k === 'preset') {
    let c = PRESETS[v].slice();
    if (s.mode === 'gonogo') {
      c = c.filter((x) => !s.dcolors.includes(x));
      if (!c.length) return toast("Those are all don't-hit colours");
    }
    s.colors = c;
    if (s.cmode === 'one') s.cmode = 'random';
    afterCols(s);
  } else if (k === 'dcolors') {
    const has = s.dcolors.includes(v);
    if (has && s.dcolors.length === 1) return toast("Keep at least one don't-hit colour");
    s.dcolors = has ? s.dcolors.filter((c) => c !== v) : [...s.dcolors, v];
  } else if (k === 'fplayers') {
    s.fplayers = +v;
    if (+v > 1 && s.pods < 6) s.pods = 6;
    fpFix(s);
  } else if (k === 'lit') s.lit = +v;
  else if (k === 'pcol') {
    const p = +t.dataset.p,
      o = s.pcolors.indexOf(v);
    if (o >= 0 && o !== p) s.pcolors[o] = s.pcolors[p];
    s.pcolors[p] = v;
  } else s[k] = v;
  fix(s);
});
$('ed').addEventListener('change', (e) => {
  const s = sess(S.sel.session);
  if (e.target.id === 'ed-name') {
    s.name = e.target.value.trim() || 'Untitled drill';
    save();
    return;
  }
  const el = e.target.closest('.step');
  if (el) {
    const v = parseFloat(String(e.target.value).replace(',', '.'));
    if (isNaN(v)) return renderEdit();
    setStep(el, v);
  }
});
$('ed').addEventListener(
  'toggle',
  (e) => {
    if (e.target.id === 'ed-more') edMore = e.target.open;
  },
  true,
);
$('ed').addEventListener('click', (e) => {
  if (e.target.id === 'ed-chtype') {
    edPick = true;
    renderEdit();
  } else if (e.target.id === 'ed-keeptype') {
    edPick = false;
    renderEdit();
  }
});
$('ed-back').onclick =
  $('ed-done').onclick =
  $('ed-done2').onclick =
    () => {
      edPick = false;
      const n = $('ed-name');
      if (n) {
        const s = sess(S.sel.session);
        s.name = n.value.trim() || 'Untitled drill';
        save();
      }
      show('drill');
    };
