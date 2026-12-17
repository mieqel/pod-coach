/*
 * What happens on a tap, the stats and the result screens.
 */

function hit(i, podMs) {
  if (!R || i < 0 || i >= R.s.pods) return;
  const now = performance.now(),
    s = R.s;
  const lt = R.lastTap;
  if (lt && lt.i === i && now - lt.t < (s.mode === 'memory' ? 400 : 120)) return;
  R.lastTap = { i, t: now };
  if (s.mode === 'steps') {
    if (R.phase === 'work' || R.phase === 'arm') {
      stepHit(i, now);
      stats();
    }
    return;
  }
  if (R.phase !== 'work') return;
  if (s.mode === 'duel') {
    duelHit(i, now);
    return stats();
  }
  if (R.lanes) {
    laneHit(i, now, podMs);
    return stats();
  }
  if (s.mode === 'beep' && R.bpl) {
    const e = R.lit.get(i);
    if (!e || e.t !== 'p') return;
    const p = R.bpl[e.p];
    unlight(i);
    bWait(i, e.col);
    p.shHit = true;
    p.miss2 = 0;
    p.done = [R.lv, R.sh + 1];
    p.hits++;
    counted(podMs > 0 && podMs < 60000 ? podMs : now - e.at);
    stats();
    return;
  }
  if (s.mode === 'beep') {
    const e = R.lit.get(i);
    if (!e) return;
    unlight(i);
    bWait(i, e.col);
    R.shHit = true;
    R.miss2 = 0;
    R.done = [R.lv, R.sh + 1];
    counted(podMs > 0 && podMs < 60000 ? podMs : now - e.at);
    stats();
    return;
  }
  if (s.mode === 'memory') {
    memTap(i);
    return stats();
  }
  const e = R.lit.get(i);
  if (!e) {
    const L = R.late; // a tap that arrives just after the light timed out still counts
    if (L && L.ids.includes(i) && now - L.t < 300) {
      L.ids = L.ids.filter((x) => x !== i);
      R.miss = Math.max(0, R.miss - 1);
      R.lateSaved = (R.lateSaved || 0) + 1;
      if (L.p != null) {
        const pl = R.ph[L.p];
        pl.miss = Math.max(0, pl.miss - 1);
        pl.hits++;
        pl.rts.push(s.timeout);
      }
      counted(s.timeout);
      stats();
    }
    return;
  }
  const rt = podMs > 0 && podMs < 60000 ? podMs : now - e.at;
  if (e.t === 'p') {
    unlight(i);
    const pl = R.ph[e.p];
    pl.hits++;
    pl.rts.push(rt);
    if (!counted(rt)) lightPlayer(e.p);
  } else if (s.mode === 'clearall') {
    unlight(i);
    if (!R.lit.size) {
      clearTimeout(R.tm[-1]);
      if (!counted(now - R.litAt)) next();
    }
  } else if (e.t === 'go') {
    clearTimeout(R.tm[-1]);
    for (const k of [...R.lit.keys()]) unlight(k);
    if (!counted(rt)) next();
  } else {
    R.err++;
    beep(200, 0.2);
    unlight(i);
    if (s.mode !== 'find') {
      clearTimeout(R.tm[-1]);
      next();
    }
  }
  stats();
}
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
function stats() {
  const r = R.rts,
    s = R.s;
  if (s.mode === 'steps') {
    $('st-hits').textContent = `${Math.min(R.si || 0, R.steps.length)}/${R.steps.length}`;
    $('st-avg').textContent = r.length ? (r[r.length - 1] / 1000).toFixed(2) : '–';
    $('st-best').textContent = R.times.length ? (Math.min(...R.times) / 1000).toFixed(2) : '–';
    $('st-best').previousElementSibling.textContent = 'Best time';
    $('st-miss').textContent = `${R.round}/${s.rounds}`;
    $('st-miss').previousElementSibling.textContent = 'Run';
    $('st-players').innerHTML = '';
    return;
  }
  if (s.mode === 'duel') {
    const n = R.dp[0].steps.length;
    $('st-hits').textContent = R.hits;
    $('st-avg').textContent = r.length ? ms(avg(r)) : '–';
    $('st-best').textContent = r.length ? ms(Math.min(...r)) : '–';
    $('st-best').previousElementSibling.textContent = 'Best ms';
    $('st-miss').textContent = R.dp.filter((d) => d.done != null).length + '/2';
    $('st-miss').previousElementSibling.textContent = 'Finished';
    $('st-players').innerHTML = R.dp
      .map(
        (d, p) =>
          `<div><b><span class="dot" style="background:${COLORS[pcol(s, p)]}"></span>${esc(R.dpNames[p])}</b><span>${d.done != null ? 'Done · ' + (d.done / 1000).toFixed(2) + ' s' : d.si + ' of ' + n}</span></div>`,
      )
      .join('');
    return;
  }
  $('st-best').previousElementSibling.textContent = 'Best ms';
  $('st-miss').previousElementSibling.textContent = 'Miss/wrong';
  $('st-hits').textContent = R.hits;
  $('st-avg').textContent = r.length ? ms(avg(r)) : '–';
  $('st-best').textContent = r.length ? ms(Math.min(...r)) : '–';
  $('st-miss').textContent = `${R.miss}/${R.err}`;
  $('st-players').innerHTML =
    (R.lanes
      ? R.lanes
          .map(
            (l) =>
              `<div><b>${R.lcols ? `<span class="dot" style="background:${COLORS[R.lcols[l.k]]}"></span>` : ''}${esc(R.lnNames[l.k])}</b><span>${l.hits} ${s.mode === 'find' ? 'found' : 'hits'}${l.err ? ' · ' + l.err + ' wrong' : ''}${l.miss ? ' · ' + l.miss + ' missed' : ''}</span></div>`,
          )
          .join('')
      : '') +
    R.ph
      .map(
        (p, k) =>
          `<div><b><span class="dot" style="background:${COLORS[pcol(s, k)]}"></span>${pcol(s, k)}</b><span>${p.hits} hits · ${p.rts.length ? ms(avg(p.rts)) + ' ms' : '–'}</span></div>`,
      )
      .join('') +
    (s.mode === 'memory'
      ? `<div><b>Pattern length</b><span>${R.memLen}</span></div><div><b>${!R.mem ? 'Next pattern coming' : R.mem.show ? 'Watch the pods…' : 'Your turn'}</b><span>${R.mem && !R.mem.show ? `${R.mem.pos} of ${R.mem.pat.length} tapped` : ''}</span></div>`
      : '') +
    (R.bpl
      ? R.bpl
          .map(
            (p, k) =>
              `<div><b><span class="dot" style="background:${COLORS[pcol(s, k)]}"></span>${esc(R.bpNames[k])}</b><span>${p.out ? 'Out · level ' + (p.done ? p.done.join('.') : '–') : p.miss2 ? 'Missed ' + p.miss2 + ' in a row' : p.done ? 'Level ' + p.done.join('.') : 'Ready'}</span></div>`,
          )
          .join('')
      : '') +
    (s.mode === 'beep' && R.lv
      ? `<div><b>Level ${R.lv}, shuttle ${R.sh + 1} of ${SPL[R.lv - 1]}</b><span>${kmh(R.lv).toFixed(1)} km/h</span></div>`
      : '');
}
const better = (kind, a, b) => (kind === 'time' ? a < b : a > b);
function scoreText(h) {
  return h.kind === 'time'
    ? (h.score / 1000).toFixed(2) + ' s'
    : h.kind === 'level'
      ? h.result
      : h.hits + ' hits';
}
function finish(done) {
  clearInterval(tickT);
  clearLights();
  keepAwake(false);
  const r = R.rts,
    s = R.s;
  if (s.mode === 'duel') return duelFinish(done);
  if (R.bpl) return beepFinish(done);
  if (R.lanes) return laneFinish(done);
  const kind = s.mode === 'steps' ? 'time' : s.mode === 'beep' ? 'level' : 'hits';
  const rec = {
    client: R.client,
    session: s.name,
    date: today(),
    kind,
    hits: R.hits,
    miss: R.miss,
    err: R.err,
    avg: kind === 'hits' && r.length ? Math.round(avg(r)) : null,
    best: kind === 'hits' && r.length ? Math.round(Math.min(...r)) : null,
    rounds: R.rh.slice(0, R.round),
  };
  if (R.testId) {
    rec.test = R.testId;
    if (R.variant) rec.variant = R.variant;
  }
  if (s.mode === 'memory' && typeof memLevel === 'function') {
    const lv = memLevel(s);
    if (lv) rec.level = lv;
  }
  let bi = -1;
  if (kind === 'time' && R.times.length) {
    bi = R.times.indexOf(Math.min(...R.times));
    rec.score = Math.round(R.times[bi]);
    rec.splits = R.allSplits[bi].map(Math.round);
    rec.result = (rec.score / 1000).toFixed(2) + ' s';
  }
  if (kind === 'level' && R.done) {
    rec.score = R.done[0] * 100 + R.done[1];
    rec.result = `Level ${R.done[0]}.${R.done[1]}`;
    rec.dist = R.hits * (s.dist || 10);
    rec.vo2 = Math.round((5.857 * kmh(R.done[0]) - 19.458) * 10) / 10;
  }
  const has = kind === 'hits' ? R.hits > 0 : rec.score != null;
  const c = client(R.client),
    prev = c
      ? S.history.filter(
          (h) => h.client === c.id && h.session === s.name && (h.kind || 'hits') === kind,
        )
      : [];
  const saveIt = c && has;
  if (saveIt) {
    S.history.push(rec);
    save();
  }
  let big,
    unit,
    badges = [],
    facts = [],
    extra = '';
  if (kind === 'time') {
    big = has ? (rec.score / 1000).toFixed(2) : '–';
    unit = has ? 'seconds' : 'not finished';
    if (has && prev.length && prev.every((h) => h.score == null || rec.score < h.score))
      badges.push('New personal best');
    const last = prev.filter((h) => h.score != null).slice(-1)[0];
    facts = [
      ['Steps', R.steps.length],
      ['Runs done', `${R.times.length} of ${s.rounds}`],
      [
        'Vs last time',
        has && last
          ? ((rec.score - last.score) / 1000 > 0 ? '+' : '') +
            ((rec.score - last.score) / 1000).toFixed(2) +
            ' s'
          : '–',
      ],
    ];
    if (has) {
      const sp = rec.splits,
        mx = Math.max(...sp),
        st = R.steps,
        off = st.length - sp.length,
        worst = sp.length > 1 ? sp.indexOf(mx) : -1;
      extra = `<div class="panel stack"><h3>Time for each step</h3><div class="bars">${sp.map((v, k) => `<span class="muted">${k + off - 1 < 0 ? 'Start' : 'Pod ' + (st[k + off - 1].p + 1)} → ${st[k + off].p + 1}</span><div class="bar" style="width:${(v / mx) * 100}%;${k === worst ? 'background:var(--bad)' : ''}"></div><span class="num">${(v / 1000).toFixed(2)}</span>`).join('')}</div><p class="note">The red bar is the slowest leg: the one to work on.</p></div>`;
      if (R.times.length > 1)
        extra += `<div class="panel"><b>All runs</b><p class="muted">${R.times.map((t, k) => `Run ${k + 1}: ${(t / 1000).toFixed(2)} s${k === bi ? ' (best)' : ''}`).join(' · ')}</p></div>`;
    }
  } else if (kind === 'level') {
    big = has ? `${R.done[0]}.${R.done[1]}` : '–';
    unit = 'level reached';
    if (has && prev.length && prev.every((h) => h.score == null || rec.score > h.score))
      badges.push('New personal best');
    facts = [
      ['Shuttles', rec.hits],
      ['Distance', (rec.dist || 0) + ' m'],
      ['VO2 max, about', has ? rec.vo2 : '–'],
    ];
  } else {
    big = rec.hits;
    unit = s.mode === 'memory' ? 'patterns' : 'hits';
    if (prev.length && rec.avg != null && prev.every((h) => h.avg == null || rec.avg < h.avg))
      badges.push('New best average');
    if (prev.length && prev.every((h) => rec.hits > h.hits)) badges.push(`Most ${unit} yet`);
    facts = [
      ['Average', ms(rec.avg) + ' ms'],
      ['Best', ms(rec.best) + ' ms'],
      ['Missed / wrong', `${rec.miss} / ${rec.err}`],
    ];
    if (R.ph.length) {
      const order = R.ph
        .map((p, k) => ({ k, ...p, a: avg(p.rts) ?? 1e9 }))
        .sort((a, b) => b.hits - a.hits || a.a - b.a);
      const tie = order.length > 1 && order[0].hits === order[1].hits && order[0].a === order[1].a;
      extra = `<div class="panel stack"><h3>${tie ? 'It’s a tie!' : `${pcol(s, order[0].k)} wins`}</h3><div class="players">${order.map((p) => `<div><b><span class="dot" style="background:${COLORS[pcol(s, p.k)]}"></span>${pcol(s, p.k)}</b><span>${p.hits} hits${p.rts.length ? ' · ' + ms(p.a) + ' ms avg' : ''}</span></div>`).join('')}</div></div>`;
    }
    if (s.mode === 'memory')
      extra = `<div class="panel"><b>Longest pattern reached: ${R.memLen}</b></div>`;
    const mx = Math.max(1, ...rec.rounds);
    if (rec.rounds.length > 1)
      extra += `<div class="panel stack"><h3>${unit[0].toUpperCase() + unit.slice(1)} per round</h3><div class="bars">${rec.rounds.map((h, k) => `<span class="muted">Round ${k + 1}</span><div class="bar" style="width:${(h / mx) * 100}%"></div><span class="num">${h}</span>`).join('')}</div></div>`;
  }
  $('res-main').innerHTML =
    `<div class="hero" style="--m:${MCOL[s.mode]}"><span class="muted">${esc(s.name)}${c ? ' · ' + esc(c.name) : ''}</span><h2>${done ? 'Nice work!' : 'Stopped early'}</h2>
    <div><div class="big">${big}</div><b>${unit}</b></div>${badges.length ? `<div class="row">${badges.map((b) => `<span class="badge">${b}</span>`).join('')}</div>` : ''}</div>
    <div class="facts" style="grid-template-columns:repeat(3,minmax(0,1fr))">${facts.map(([a, b]) => `<div class="fact"><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
  $('res-side').innerHTML = `${extra}
    <p class="note">${saveIt ? 'Saved to ' + esc(c.name) + "'s results." : c ? 'Nothing saved (no result).' : "No client picked, so this wasn't saved."}</p>
    <button class="btn go huge" id="again">Go again</button><div class="row"><button class="btn" data-go="${R.testId ? 'test' : 'drill'}">Back to ${R.testId ? 'test' : 'drill'}</button>${c ? `<button class="btn ghost" id="see-client">See ${esc(c.name)}'s progress</button>` : ''}</div>`;
  R = null;
  $('v-run').hidden = true;
  $('tabbar').hidden = false;
  $('top').hidden = false;
  document.querySelector('main').hidden = false;
  say(done ? 'Done. Nice work' : '');
  show('result', false);
  try {
    history.replaceState({ v: 'result' }, '');
  } catch (e) {}
}
function duelFinish(done) {
  const s = R.s,
    n = R.dp[0].steps.length,
    saved = [];
  const pl = R.dp.map((d, p) => ({
    p,
    col: pcol(s, p),
    name: R.dpNames[p],
    c: client(R.clients[p]),
    t: d.done,
    si: d.si,
    sp: d.splits,
  }));
  for (const x of pl)
    if (x.c && x.t != null) {
      const prev = S.history.filter(
        (h) => h.client === x.c.id && h.test === R.testId && h.score != null,
      );
      x.pb = !prev.length || prev.every((h) => x.t < h.score);
      S.history.push({
        client: x.c.id,
        session: s.name,
        date: today(),
        kind: 'time',
        hits: x.si,
        miss: 0,
        err: 0,
        avg: null,
        best: null,
        rounds: [x.si],
        score: Math.round(x.t),
        splits: x.sp.map(Math.round),
        result: (x.t / 1000).toFixed(2) + ' s',
        test: R.testId,
      });
      if (!saved.includes(x.c.name)) saved.push(x.c.name);
    }
  if (saved.length) save();
  const order = pl.slice().sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9) || b.si - a.si),
    w = order[0],
    l = order[1];
  const tie = w.t != null && l.t != null && Math.round(w.t / 10) === Math.round(l.t / 10);
  const head =
    w.t == null && w.si === l.si ? 'Nobody finished' : tie ? 'It’s a tie!' : esc(w.name) + ' wins!';
  const big = w.t != null ? (w.t / 1000).toFixed(2) : '–',
    unit = w.t != null ? 'seconds, winning time' : 'nobody finished';
  const badges = pl.filter((x) => x.pb && R.dp.length).map((x) => 'New best for ' + esc(x.name));
  const facts = [
    ...pl.map((x) => [
      `<span class="dot" style="background:${COLORS[x.col]}"></span> ${esc(x.name)}`,
      x.t != null ? (x.t / 1000).toFixed(2) + ' s' : x.si + ' of ' + n,
    ]),
    ['Gap', w.t != null && l.t != null ? ((l.t - w.t) / 1000).toFixed(2) + ' s' : '–'],
  ];
  const extra = `<div class="panel stack"><h3>Speed per light</h3><div class="players">${order.map((x) => `<div><b><span class="dot" style="background:${COLORS[x.col]}"></span>${esc(x.name)}</b><span>${x.t != null ? (x.t / 1000).toFixed(2) + ' s' : x.si + ' of ' + n + ' lights'}${x.sp.length ? ' · ' + ms(avg(x.sp)) + ' ms per light' : ''}</span></div>`).join('')}</div></div>`;
  const first = pl.find((x) => x.c);
  $('res-main').innerHTML =
    `<div class="hero" style="--m:${MCOL.duel}"><span class="muted">${esc(s.name)}</span><h2>${done ? head : 'Stopped early'}</h2>
    <div><div class="big">${big}</div><b>${unit}</b></div>${badges.length ? `<div class="row">${badges.map((b) => `<span class="badge">${b}</span>`).join('')}</div>` : ''}</div>
    <div class="facts" style="grid-template-columns:repeat(3,minmax(0,1fr))">${facts.map(([a, b]) => `<div class="fact"><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
  $('res-side').innerHTML =
    `${extra}<p class="note">${saved.length ? 'Saved to ' + saved.map(esc).join(' and ') + "'s results." : "No clients picked, so this wasn't saved."}</p>
    <button class="btn go huge" id="again">Go again</button><div class="row"><button class="btn" data-go="test">Back to test</button>${first ? `<button class="btn ghost" id="see-client">See ${esc(first.c.name)}'s progress</button>` : ''}</div>`;
  if (first) S.sel.client = first.c.id;
  R = null;
  $('v-run').hidden = true;
  $('tabbar').hidden = false;
  $('top').hidden = false;
  document.querySelector('main').hidden = false;
  say(done ? (tie ? 'It is a tie' : w.name + ' wins') : '');
  show('result', false);
  try {
    history.replaceState({ v: 'result' }, '');
  } catch (e) {}
}
function laneFinish(done) {
  const s = R.s,
    saved = [];
  const pl = R.lanes.map((l) => ({
    ...l,
    name: R.lnNames[l.k],
    c: client(R.clients[l.k]),
    a: avg(l.rts),
  }));
  for (const x of pl) {
    if (!x.c || !x.hits) continue;
    const prev = S.history.filter(
      (h) =>
        h.client === x.c.id &&
        (R.testId
          ? h.test === R.testId && (h.variant || '') === (R.variant || '')
          : !h.test && h.session === s.name && (h.kind || 'hits') === 'hits'),
    );
    x.pb = prev.length && prev.every((h) => x.hits > h.hits);
    const rec = {
      client: x.c.id,
      session: s.name,
      date: today(),
      kind: 'hits',
      hits: x.hits,
      miss: x.miss,
      err: x.err,
      avg: x.rts.length ? Math.round(x.a) : null,
      best: x.rts.length ? Math.round(Math.min(...x.rts)) : null,
      rounds: [x.hits],
      players: pl.length,
    };
    if (R.testId) {
      rec.test = R.testId;
      if (R.variant) rec.variant = R.variant;
    }
    S.history.push(rec);
    if (!saved.includes(x.c.name)) saved.push(x.c.name);
  }
  if (saved.length) save();
  const sc = (x) => x.hits - x.err,
    order = pl.slice().sort((a, b) => sc(b) - sc(a) || (a.a ?? 1e9) - (b.a ?? 1e9)),
    w = order[0];
  const tie = order[1] && sc(order[1]) === sc(w) && order[1].hits === w.hits,
    head = !w.hits ? 'No hits' : tie ? 'It’s a tie!' : esc(w.name) + ' wins!';
  const badges = pl.filter((x) => x.pb).map((x) => 'New best for ' + esc(x.name));
  const facts = pl.map((x) => [esc(x.name), x.hits + (s.mode === 'find' ? ' found' : ' hits')]);
  if (facts.length < 3) facts.push(['Wrong taps', pl.map((x) => x.err).join(' / ')]);
  const extra = `<div class="panel stack"><h3>Results</h3><div class="players">${order.map((x) => `<div><b>${esc(x.name)}</b><span>${x.hits} ${s.mode === 'find' ? 'found' : 'hits'}${x.rts.length ? ' · ' + ms(x.a) + ' ms avg' : ''}${x.err ? ' · ' + x.err + ' wrong' : ''}${x.miss ? ' · ' + x.miss + ' missed' : ''}</span></div>`).join('')}</div>${pl.some((x) => x.err) ? '<p class="note">Ranking: hits minus wrong taps.</p>' : ''}</div>`;
  const first = pl.find((x) => x.c);
  $('res-main').innerHTML =
    `<div class="hero" style="--m:${MCOL[s.mode]}"><span class="muted">${esc(s.name)}</span><h2>${done ? head : 'Stopped early'}</h2>
    <div><div class="big">${w.hits}</div><b>${s.mode === 'find' ? 'found, best player' : 'hits, best player'}</b></div>${badges.length ? `<div class="row">${badges.map((b) => `<span class="badge">${b}</span>`).join('')}</div>` : ''}</div>
    <div class="facts" style="grid-template-columns:repeat(3,minmax(0,1fr))">${facts.map(([a, b]) => `<div class="fact"><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
  $('res-side').innerHTML =
    `${extra}<p class="note">${saved.length ? 'Saved to ' + saved.map(esc).join(', ') + "'s results." : 'No clients picked (or no hits), so nothing was saved.'}</p>
    <button class="btn go huge" id="again">Go again</button><div class="row"><button class="btn" data-go="${R.testId ? 'test' : 'drill'}">Back to ${R.testId ? 'test' : 'drill'}</button>${first ? `<button class="btn ghost" id="see-client">See ${esc(first.c.name)}'s progress</button>` : ''}</div>`;
  if (first) S.sel.client = first.c.id;
  R = null;
  $('v-run').hidden = true;
  $('tabbar').hidden = false;
  $('top').hidden = false;
  document.querySelector('main').hidden = false;
  say(done ? (tie ? 'It is a tie' : w.hits ? w.name + ' wins' : '') : '');
  show('result', false);
  try {
    history.replaceState({ v: 'result' }, '');
  } catch (e) {}
}
function beepFinish(done) {
  const s = R.s,
    saved = [];
  const pl = R.bpl.map((p, k) => ({
    k,
    col: pcol(s, k),
    name: R.bpNames[k],
    c: client(R.clients[k]),
    lv: p.done,
    score: p.done ? p.done[0] * 100 + p.done[1] : null,
    hits: p.hits,
    out: p.out,
  }));
  for (const x of pl) {
    if (!x.c || x.score == null) continue;
    const prev = S.history.filter(
      (h) => h.client === x.c.id && h.session === s.name && h.kind === 'level' && h.score != null,
    );
    x.pb = prev.length && prev.every((h) => x.score > h.score);
    const rec = {
      client: x.c.id,
      session: s.name,
      date: today(),
      kind: 'level',
      hits: x.hits,
      miss: 0,
      err: 0,
      avg: null,
      best: null,
      rounds: [x.hits],
      score: x.score,
      result: `Level ${x.lv[0]}.${x.lv[1]}`,
      dist: x.hits * (s.dist || 10),
      vo2: Math.round((5.857 * kmh(x.lv[0]) - 19.458) * 10) / 10,
      players: pl.length,
    };
    if (R.testId) rec.test = R.testId;
    S.history.push(rec);
    if (!saved.includes(x.c.name)) saved.push(x.c.name);
  }
  if (saved.length) save();
  const order = pl.slice().sort((a, b) => (b.score ?? -1) - (a.score ?? -1)),
    w = order[0];
  const tie = w.score != null && order[1].score === w.score,
    head = w.score == null ? 'Nobody scored' : tie ? 'It’s a tie!' : esc(w.name) + ' wins!';
  const badges = pl.filter((x) => x.pb).map((x) => 'New best for ' + esc(x.name));
  const facts = pl.map((x) => [
    `<span class="dot" style="background:${COLORS[x.col]}"></span> ${esc(x.name)}`,
    x.lv ? 'Level ' + x.lv.join('.') : '–',
  ]);
  if (facts.length < 3) facts.push(['Distance', w.hits * (s.dist || 10) + ' m']);
  const extra = `<div class="panel stack"><h3>Results</h3><div class="players">${order.map((x) => `<div><b><span class="dot" style="background:${COLORS[x.col]}"></span>${esc(x.name)}</b><span>${x.lv ? 'Level ' + x.lv.join('.') + ' · ' + x.hits + ' shuttles · ' + x.hits * (s.dist || 10) + ' m' : 'no shuttles'}</span></div>`).join('')}</div></div>`;
  const first = pl.find((x) => x.c);
  $('res-main').innerHTML =
    `<div class="hero" style="--m:${MCOL.beep}"><span class="muted">${esc(s.name)}</span><h2>${done ? head : 'Stopped early'}</h2>
    <div><div class="big">${w.lv ? w.lv.join('.') : '–'}</div><b>${w.lv ? 'best level reached' : 'no result'}</b></div>${badges.length ? `<div class="row">${badges.map((b) => `<span class="badge">${b}</span>`).join('')}</div>` : ''}</div>
    <div class="facts" style="grid-template-columns:repeat(3,minmax(0,1fr))">${facts.map(([a, b]) => `<div class="fact"><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
  $('res-side').innerHTML =
    `${extra}<p class="note">${saved.length ? 'Saved to ' + saved.map(esc).join(', ') + "'s results." : "No clients picked, so this wasn't saved."}</p>
    <button class="btn go huge" id="again">Go again</button><div class="row"><button class="btn" data-go="${R.testId ? 'test' : 'drill'}">Back to ${R.testId ? 'test' : 'drill'}</button>${first ? `<button class="btn ghost" id="see-client">See ${esc(first.c.name)}'s progress</button>` : ''}</div>`;
  if (first) S.sel.client = first.c.id;
  R = null;
  $('v-run').hidden = true;
  $('tabbar').hidden = false;
  $('top').hidden = false;
  document.querySelector('main').hidden = false;
  say(done ? (tie ? 'It is a tie' : w.score != null ? w.name + ' wins' : '') : '');
  show('result', false);
  try {
    history.replaceState({ v: 'result' }, '');
  } catch (e) {}
}
let stopT;
$('stop').onclick = () => {
  if (!R) return;
  const b = $('stop');
  if (b.dataset.arm) {
    clearTimeout(stopT);
    delete b.dataset.arm;
    b.textContent = 'Stop';
    finish(false);
  } else {
    b.dataset.arm = 1;
    b.textContent = 'Tap again to stop';
    stopT = setTimeout(() => {
      delete b.dataset.arm;
      b.textContent = 'Stop';
    }, 2500);
  }
};
$('go').onclick = () => quickThen(() => start());
$('res-side').onclick = (e) => {
  if (e.target.id === 'again' && lastRun) start(lastRun.src, lastRun.opt);
  if (e.target.id === 'see-client') {
    S.sel.view = S.sel.client;
    save();
    show('clients');
  }
};
