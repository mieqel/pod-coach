/*
 * Running a drill: picking lights, timing, players, memory, beep test and more.
 */

let R = null,
  tickT = null;
const rnd = (n) => Math.floor(Math.random() * n);
/* fair shuffle (sorting with a random compare is lopsided in Chrome: with 4 pods, pod 1 was the green 36% of the time and pod 2 only 14%) */
function shuf(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/* Fair random: the next pod (or colour) is random, but none falls behind the others (every pod gets its turns).
   With 3+ to pick from, never the same one twice in a row; with 2, at most twice in a row (norep: never). st=fst() per game, player or lane. */
function fairPod(pods, st, norep) {
  const c = (i) => st.n[i] || 0,
    min = Math.min(...pods.map(c)),
    ok = (i) => i !== st.last || (!norep && pods.length < 3 && !(st.run > 1));
  let cand = pods.filter((i) => c(i) <= min + 1 && ok(i));
  if (!cand.length) cand = pods.filter(ok);
  if (!cand.length) cand = pods;
  const i = cand[rnd(cand.length)];
  st.n[i] = c(i) + 1;
  st.run = i === st.last ? st.run + 1 : 1;
  st.last = i;
  return i;
}
const fst = () => ({ n: {}, last: -1 }),
  ixs = (n) => [...Array(n).keys()];
function findPick(pods, k, st) {
  const g = fairPod(pods, st);
  return [g, ...shuf(pods.filter((i) => i !== g)).slice(0, k - 1)];
}
let lastRun = null;
function start(src, opt = {}) {
  src = src || sess(S.sel.session);
  if (!src) return;
  idleOff();
  TP = null;
  S.podOrder.forEach((_, j) => {
    const d = podDev(j);
    if (d) btWrite(d, colorBytes(null));
  });
  if (!opt.testId && !opt.map && S.podOrder.length && src.id && sess(src.id))
    opt = { ...opt, map: placeMap(drillPT(src)) };
  const s = cbFix(normal(src));
  if (s.mode === 'find' && fpN(s) > 1) {
    s.lanes = fpN(s);
    s.lanePods = Math.floor(s.pods / s.lanes);
    s.pods = s.lanes * s.lanePods;
    s.layout = laneLay(s.lanes, s.lanePods);
  }
  lastRun = { src, opt };
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume?.();
  } catch (e) {}
  $('v-run').hidden = false;
  $('tabbar').hidden = true;
  $('top').hidden = true;
  document.querySelector('main').hidden = true;
  try {
    history.pushState({ v: 'run' }, '');
  } catch (e) {}
  keepAwake(true);
  R = null;
  renderArena(s.pods, s.layout, (s.lanes | 0) > 1);
  if ((s.lanes | 0) > 1) {
    const n = s.lanes,
      m = s.lanePods || Math.floor(s.pods / n);
    for (let k = 0; k < n; k++) {
      const el = podEls[k * m];
      if (!el) continue;
      const lab = document.createElement('span');
      lab.className = 'lanelab';
      lab.innerHTML = `<i style="background:${COLORS[lnCols(s)[k]]}"></i>P${k + 1}`;
      lab.style.top = el.style.top;
      $('grid').appendChild(lab);
    }
  }
  const np =
    s.mode === 'duel' ? 2 : s.mode === 'multi' ? Math.min(4, Math.max(2, s.players || 2)) : 0;
  const onHit = !!opt.onHit && s.mode === 'steps';
  const ready = onHit ? 0 : Math.max(0, s.ready ?? 3);
  R = {
    s,
    round: 1,
    phase: 'ready',
    end: performance.now() + ready * 1000,
    hits: 0,
    miss: 0,
    err: 0,
    rts: [],
    rh: Array(s.rounds).fill(0),
    seq: -1,
    last: -1,
    lit: new Map(),
    tm: {},
    ptm: {},
    fx: [],
    roundHits: 0,
    lastSec: null,
    ph: Array.from({ length: np }, () => ({ hits: 0, miss: 0, rts: [] })),
    memLen: Math.max(2, s.memStart || 3),
    mem: null,
    client: opt.client !== undefined ? opt.client : S.sel.client,
    onHit,
    times: [],
    splits: [],
    testId: opt.testId,
    variant: opt.variant || '',
    map: opt.map || null,
  };
  for (let i = 0; i < s.pods; i++) setPod(i, null);
  if (s.mode === 'duel') {
    const per = Math.max(1, Math.floor(s.pods / 2)),
      n = s.random || 20,
      base = [],
      fs = fst();
    for (let k = 0; k < n; k++) base.push(fairPod(ixs(per), fs, 1));
    R.dp = [0, 1].map((p) => ({
      steps: base.map((q) => p * per + q),
      si: 0,
      prevT: 0,
      splits: [],
      done: null,
      err: 0,
    }));
    R.clients = [R.client, opt.client2 || ''];
    const nm = R.clients.map((id, p) => client(id)?.name || pcol(s, p));
    if (nm[0] === nm[1])
      nm.forEach((x, p) => {
        if (x !== pcol(s, p)) nm[p] = x + ' (' + pcol(s, p).toLowerCase() + ')';
      });
    R.dpNames = nm;
  }
  if ((s.lanes | 0) > 1) {
    const n = s.lanes,
      m = s.lanePods || Math.floor(s.pods / n);
    R.lanes = Array.from({ length: n }, (_, k) => ({
      k,
      pods: Array.from({ length: m }, (_, j) => k * m + j),
      last: -1,
      seq: -1,
      hits: 0,
      miss: 0,
      err: 0,
      rts: [],
    }));
    R.clients = [
      R.client,
      opt.client2 !== undefined ? opt.client2 : S.sel.client2,
      opt.client3 !== undefined ? opt.client3 : S.sel.client3,
    ]
      .slice(0, n)
      .map((x) => x || '');
    const nm = R.clients.map((id, k) => client(id)?.name || 'Player ' + (k + 1));
    R.lnNames = nm.map((x, k) =>
      nm.filter((y) => y === x).length > 1 ? x + ' (P' + (k + 1) + ')' : x,
    );
  }
  if (s.mode === 'beep' && bpN(s) > 1) {
    const n = bpN(s);
    R.bpl = Array.from({ length: n }, () => ({
      miss2: 0,
      shHit: true,
      done: null,
      hits: 0,
      out: false,
      outAt: null,
    }));
    R.clients = [
      R.client,
      ...(opt.clients || [
        opt.client2 !== undefined ? opt.client2 : S.sel.client2,
        opt.client3 !== undefined ? opt.client3 : S.sel.client3,
      ]),
    ]
      .slice(0, n)
      .map((x) => x || '');
    R.bpNames = plNames(s, R.clients);
  }
  if (s.mode === 'beep') {
    R.bw = new Map();
    const n = bpN(s);
    for (let k = 0; k < n; k++)
      bWait(n > 1 ? 2 * k : 0, n > 1 ? COLORS[pcol(s, k)] : COLORS[s.colors[0]]);
  }
  if (R.lanes) R.lcols = lnCols(s);
  if (R.lanes && ready > 0) {
    const C = lnCols(s);
    R.lc = R.lanes.map((l) => COLORS[C[l.k]]);
    R.lanes.forEach((l) => l.pods.forEach((i) => setPod(i, R.lc[l.k])));
    $('grid').classList.add('lnrdy');
  }
  if (s.mode === 'steps') {
    if (s.random > 0 || !s.steps?.length) {
      const n = s.random || 10,
        st = [],
        fs = fst();
      for (let k = 0; k < n; k++) st.push({ p: fairPod(ixs(s.pods), fs, 1), c: null });
      R.steps = st;
    } else R.steps = s.steps.filter((x) => x.p < s.pods);
  }
  $('run-name').textContent = s.name;
  $('run-who').textContent =
    s.mode === 'duel'
      ? R.dpNames.join(' vs ')
      : R.bpl
        ? R.bpNames.join(' · ')
        : R.lanes
          ? R.lnNames.join(' · ')
          : client(R.client)?.name || 'No client';
  $('st-hits-l').textContent =
    s.mode === 'memory'
      ? 'Patterns'
      : s.mode === 'steps'
        ? 'Step'
        : s.mode === 'duel'
          ? 'Lights hit'
          : s.mode === 'beep'
            ? 'Shuttles'
            : 'Hits';
  $('st-avg').parentElement.querySelector('small').textContent =
    s.mode === 'steps' ? 'Last split' : 'Avg ms';
  R.tcol = null;
  showTarget(null);
  if (s.mode === 'gonogo')
    showTarget(
      s.colors.length > 1 ? s.colors.join(' / ') : s.colors[0],
      s.dcolors.filter((c) => !s.colors.includes(c)),
    );
  if (s.mode === 'gonogo' && s.colors.length > 1)
    $('target').querySelector('i').style.background =
      `linear-gradient(90deg,${s.colors.map((c) => COLORS[c]).join(',')})`;
  if (s.mode === 'find' && s.colors.length === 1) showTarget(s.colors[0]);
  if (onHit) {
    R.phase = 'arm';
    R.end = Infinity;
    lightStep();
    banner('Hit to start', spotName(R.steps[0].p));
    say('Hit the first pod to start');
  } else say(ready ? 'Get ready' : 'Go');
  stats();
  tickT = setInterval(tick, 100);
  tick();
}
/* countdown of a multi-player game: each player's pods glow their colour, so a pod on the wrong side shows up before Go */
function laneBanner(sec) {
  $('banner').className = 'banner';
  $('banner').innerHTML =
    `<div><b>${sec > 0 ? sec : 'Go'}</b><small>Get ready</small><small class="lnhint">Each player's pods glow their colour</small></div>`;
}
function light(i, col, t, p) {
  R.lit.set(i, { t, p, col, at: performance.now() });
  setPod(i, col);
  if (S.cb && t === 'no' && R.s.mode !== 'find') {
    let on = true;
    clearInterval(R.bk?.[i]);
    (R.bk = R.bk || {})[i] = setInterval(() => {
      const e = R && R.lit.get(i);
      if (!e || e.t !== 'no') {
        clearInterval(R?.bk?.[i]);
        return;
      }
      on = !on;
      setPod(i, on ? col : null);
    }, 220);
  }
}
function unlight(i) {
  R.lit.delete(i);
  R.offT = performance.now();
  clearTimeout(R.tm[i]);
  if (R.bk && R.bk[i]) {
    clearInterval(R.bk[i]);
    delete R.bk[i];
  }
  setPod(i, null);
}
function clearLights() {
  clearTimeout(R.lt);
  if (R.bk) {
    for (const k in R.bk) clearInterval(R.bk[k]);
    R.bk = {};
  }
  for (const k in R.tm) clearTimeout(R.tm[k]);
  for (const k in R.ptm) clearTimeout(R.ptm[k]);
  R.fx.forEach(clearTimeout);
  R.tm = {};
  R.ptm = {};
  R.fx = [];
  R.lit.clear();
  R.mem = null;
  podEls.forEach((e) => e.classList.remove('ready'));
  for (let i = 0; i < R.s.pods; i++) setPod(i, null);
}
function later(fn, ms) {
  const t = setTimeout(fn, ms);
  R.fx.push(t);
  return t;
}
const working = () => R && R.phase === 'work' && performance.now() < R.end;
function tick() {
  const now = performance.now(),
    left = (R.end - now) / 1000,
    s = R.s,
    sec = Math.ceil(left);
  const up =
    (s.mode === 'steps' || s.mode === 'beep' || s.mode === 'duel') &&
    (R.phase === 'work' || R.phase === 'arm');
  $('st-time').textContent = !up
    ? fmt(left)
    : R.phase === 'arm'
      ? '0.00'
      : s.mode === 'steps' || s.mode === 'duel'
        ? ((now - R.t0) / 1000).toFixed(2)
        : fmt((now - R.t0) / 1000);
  $('st-round').textContent =
    s.mode === 'beep'
      ? R.lv
        ? `${R.lv}.${R.sh + 1}`
        : `${s.startLevel || 1}.1`
      : `${R.round}/${s.rounds}`;
  $('st-round').previousElementSibling.textContent = s.mode === 'beep' ? 'Level' : 'Round';
  $('st-phase').textContent =
    R.phase === 'arm'
      ? 'Hit to start'
      : R.phase === 'work'
        ? 'Go!'
        : R.phase === 'rest'
          ? 'Rest'
          : 'Get ready';
  $('st-phase').style.color =
    R.phase === 'work' ? 'var(--act)' : R.phase === 'rest' ? '#26e0ff' : '#ffd23a';
  if (R.phase === 'ready') {
    if (R.lc) laneBanner(sec);
    else banner(sec > 0 ? sec : 'Go', 'Get ready');
  } else if (R.phase === 'rest')
    banner(fmt(left), `Rest · round ${R.round + 1} of ${s.rounds} next`);
  if (R.phase !== 'work' && sec !== R.lastSec && sec > 0 && sec <= 3) {
    R.lastSec = sec;
    beep(660, 0.08);
  }
  if (R.phase === 'rest' && sec === 10 && R.said !== R.round) {
    R.said = R.round;
    say('Ten seconds');
  }
  if (left > 0) return;
  if (R.phase === 'ready' || R.phase === 'rest') {
    if (R.phase === 'rest') R.round++;
    R.roundHits = 0;
    R.lastSec = null;
    banner('');
    if (R.lc) {
      R.lc = null;
      $('grid').classList.remove('lnrdy');
      for (let i = 0; i < s.pods; i++) if (!R.lit.has(i)) setPod(i, null);
    }
    if (s.mode === 'steps') {
      R.si = 0;
      R.splits = [];
      if (R.onHit) {
        R.phase = 'arm';
        R.end = Infinity;
        lightStep();
        banner('Hit to start', spotName(R.steps[0].p));
        return;
      }
      R.phase = 'work';
      R.end = Infinity;
      R.t0 = R.prevT = now;
      beep(1200, 0.25);
      say('Go');
      lightStep();
      return;
    }
    if (s.mode === 'duel') {
      R.phase = 'work';
      R.end = Infinity;
      R.t0 = now;
      beep(1200, 0.25);
      say('Go');
      R.dp.forEach((d, p) => {
        d.prevT = now;
        duelLight(p);
      });
      stats();
      return;
    }
    if (s.mode === 'beep') {
      R.phase = 'work';
      R.end = Infinity;
      beep(1200, 0.25);
      say('Level ' + (s.startLevel || 1));
      beepStart();
      return;
    }
    R.phase = 'work';
    R.end = now + s.work * 1000;
    beep(1200, 0.25);
    say(s.rounds > 1 ? (R.round === s.rounds ? 'Last round. Go' : `Round ${R.round}. Go`) : 'Go');
    if (R.lanes) R.lanes.forEach(laneNext);
    else if (s.mode === 'multi') R.ph.forEach((_, p) => lightPlayer(p));
    else if (s.mode === 'memory') later(showPattern, 600);
    else next();
  } else if (R.phase === 'work') {
    clearLights();
    beep(440, 0.4);
    if (R.round >= s.rounds) finish(true);
    else {
      R.phase = 'rest';
      R.lastSec = null;
      R.end = now + s.rest * 1000;
      say('Rest');
    }
  }
}
function counted(rt) {
  R.hits++;
  R.roundHits++;
  R.rh[R.round - 1]++;
  if (rt != null) R.rts.push(rt);
  if (R.s.endHits > 0 && R.roundHits >= R.s.endHits) {
    R.end = performance.now();
    clearLights();
    return true;
  }
  return false;
}
const delay = (s) => s.dmin + Math.random() * Math.max(0, s.dmax - s.dmin);
function laneNext(l) {
  clearTimeout(R.tm['N' + l.k]);
  if (!working()) return;
  R.tm['N' + l.k] = setTimeout(() => laneFire(l), Math.max(250, delay(R.s)));
}
function laneOff(l) {
  for (const i of l.pods) if (R.lit.has(i)) unlight(i);
}
function laneTarget() {
  const s = R.s;
  if (s.colors.length < 2) return;
  const el = $('target');
  el.hidden = false;
  el.innerHTML = R.lanes
    .map(
      (l) =>
        `<span>P${l.k + 1}</span><i style="background:${COLORS[l.tc] || '#333'}"></i><b>${l.tc || ''}</b>`,
    )
    .join('<span style="margin:0 6px">·</span>');
}
function laneFind(l) {
  const s = R.s,
    m = l.pods.length,
    k = litN(s, m),
    pick = findPick(l.pods, k, l.fp || (l.fp = fst()));
  const tc = pickCol(pick[0], l.cs || (l.cs = fst())),
    dec = shuf(Object.keys(COLORS).filter((c) => decoyOk(c, tc)));
  l.tc = tc;
  laneTarget();
  pick.forEach((i, j) =>
    j === 0
      ? light(i, COLORS[tc], 'go', l.k)
      : light(i, COLORS[dec[(j - 1) % dec.length]], 'no', l.k),
  );
  if (s.timeout > 0)
    R.tm['L' + l.k] = setTimeout(() => {
      if (!working()) return;
      const left = l.pods.some((i) => R.lit.get(i)?.t === 'go');
      laneOff(l);
      if (left) {
        l.miss++;
        R.miss++;
        stats();
      }
      laneNext(l);
    }, s.timeout);
}
function laneFire(l) {
  if (!working()) return;
  const s = R.s,
    m = l.pods.length;
  let j;
  if (s.mode === 'find') return laneFind(l);
  if (s.mode === 'sequence') j = l.seq = (l.seq + 1) % m;
  else j = l.pods.indexOf(fairPod(l.pods, l.fp || (l.fp = fst())));
  l.last = j;
  const i = l.pods[j];
  const go = !(s.mode === 'gonogo' && Math.random() * 100 < s.dpct);
  if (go) light(i, COLORS[pickCol(i, l.cs || (l.cs = fst()))], 'go', l.k);
  else {
    const dc = s.dcolors.filter((c) => !s.colors.includes(c));
    light(i, COLORS[dc.length ? dc[rnd(dc.length)] : 'Red'], 'no', l.k);
  }
  const t = s.timeout > 0 ? s.timeout : go ? 0 : 1500;
  if (t)
    R.tm['L' + l.k] = setTimeout(() => {
      if (!working()) return;
      if (R.lit.has(i)) {
        unlight(i);
        if (go) {
          l.miss++;
          R.miss++;
          stats();
        }
      }
      laneNext(l);
    }, t);
}
function laneHit(i, now, podMs) {
  const e = R.lit.get(i);
  if (!e || e.p == null) return;
  const l = R.lanes[e.p];
  if (R.s.mode === 'find') {
    if (e.t === 'go') {
      clearTimeout(R.tm['L' + l.k]);
      laneOff(l);
      const rt = podMs > 0 && podMs < 60000 ? podMs : now - e.at;
      l.hits++;
      l.rts.push(rt);
      counted(rt);
      laneNext(l);
    } else {
      unlight(i);
      l.err++;
      R.err++;
      beep(200, 0.2);
    }
    return;
  }
  clearTimeout(R.tm['L' + l.k]);
  unlight(i);
  if (e.t === 'go') {
    const rt = podMs > 0 && podMs < 60000 ? podMs : now - e.at;
    l.hits++;
    l.rts.push(rt);
    counted(rt);
  } else {
    l.err++;
    R.err++;
    beep(200, 0.2);
  }
  laneNext(l);
}
function next() {
  clearTimeout(R.lt);
  if (!working()) return;
  R.lt = setTimeout(fire, delay(R.s));
}
function pickCol(i, cs) {
  const s = R.s,
    c = s.colors.length ? s.colors : [s.color];
  if (c.length === 1 || s.cmode === 'one') return c[0];
  if (s.cmode === 'cycle') {
    const o = cs || R;
    return c[(o.ci = (o.ci ?? -1) + 1) % c.length];
  }
  if (s.cmode === 'pod') return c[i % c.length];
  if (s.cmode === 'round') return c[(R.round - 1) % c.length];
  return fairPod(c, cs || R.cs || (R.cs = fst()));
}
function showTarget(name, avoid) {
  const el = $('target');
  if (!name) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = `<span>Hit</span><i style="background:${COLORS[name]}"></i><b>${name}</b>${avoid ? `<span style="margin-left:10px">Avoid</span>${avoid.map((a) => `<i style="background:${COLORS[a]}"></i>`).join('')}${S.cb ? '<span style="margin-left:6px">(they blink)</span>' : ''}` : ''}`;
}
function fire(pre) {
  if (!working()) return;
  const s = R.s,
    n = s.pods;
  if (pre == null && !['clearall', 'sequence', 'home'].includes(s.mode)) {
    pre =
      s.mode === 'find'
        ? findPick(ixs(n), litN(s, n), R.fp || (R.fp = fst()))
        : fairPod(ixs(n), R.fp || (R.fp = fst()));
    /* the same pod again: it stays dark for a moment first, so it is clearly a new light (not a missed tap) */
    const w = (pre[0] ?? pre) === R.last ? 260 - (performance.now() - (R.offT || 0)) : 0;
    if (w > 0) {
      const q = pre;
      R.lt = setTimeout(() => fire(q), w);
      return;
    }
  }
  R.litAt = performance.now();
  beep();
  if (s.mode === 'clearall') {
    for (let i = 0; i < n; i++) light(i, COLORS[pickCol(i)], 'go');
  } else if (s.mode === 'find') {
    const pick = pre;
    R.last = pick[0];
    const tc = pickCol(pick[0]),
      decoys = shuf(Object.keys(COLORS).filter((c) => decoyOk(c, tc)));
    if (s.colors.length > 1 && tc !== R.tcol) {
      R.tcol = tc;
      showTarget(tc);
      say(tc);
    }
    pick.forEach((i, j) =>
      j === 0
        ? light(i, COLORS[tc], 'go')
        : light(i, COLORS[decoys[(j - 1) % decoys.length]], 'no'),
    );
  } else {
    let i;
    if (s.mode === 'sequence') i = R.seq = (R.seq + 1) % n;
    else if (s.mode === 'home')
      i =
        R.last === 0 || n < 2 ? (n < 2 ? 0 : fairPod(ixs(n).slice(1), R.fp || (R.fp = fst()))) : 0;
    else i = pre;
    R.last = i;
    const target = !(s.mode === 'gonogo' && Math.random() * 100 < s.dpct);
    if (target) light(i, COLORS[pickCol(i)], 'go');
    else {
      const dc = s.dcolors.filter((c) => !s.colors.includes(c));
      light(
        i,
        COLORS[dc.length ? dc[rnd(dc.length)] : s.colors.includes('Red') ? 'Blue' : 'Red'],
        'no',
      );
      if (!(s.timeout > 0))
        R.tm[-1] = setTimeout(() => {
          if (!working()) return;
          for (const [j] of [...R.lit]) unlight(j);
          next();
        }, 1500);
    }
  }
  if (s.timeout > 0)
    R.tm[-1] = setTimeout(() => {
      if (!working()) return;
      let anyGo = false;
      const gone = [];
      for (const [i, e] of [...R.lit]) {
        if (e.t === 'go') {
          anyGo = true;
          gone.push(i);
        }
        unlight(i);
      }
      if (anyGo) {
        R.miss++;
        R.late = { ids: gone, t: performance.now() };
      }
      stats();
      next();
    }, s.timeout);
}
function lightPlayer(p) {
  clearTimeout(R.ptm[p]);
  if (!working()) return;
  const s = R.s;
  const d = delay(s);
  R.ptm[p] = setTimeout(() => {
    if (!working()) return;
    const free = [...Array(s.pods).keys()].filter((i) => !R.lit.has(i));
    if (!free.length) {
      R.ptm[p] = setTimeout(() => lightPlayer(p), 150);
      return;
    }
    const i = fairPod(free, (R.pfp || (R.pfp = []))[p] || (R.pfp[p] = fst()), d < 260);
    beep(700 + p * 150, 0.08);
    light(i, COLORS[pcol(s, p)], 'p', p);
    if (s.timeout > 0)
      R.tm[i] = setTimeout(() => {
        if (!working() || R.lit.get(i)?.p !== p) return;
        unlight(i);
        R.ph[p].miss++;
        R.miss++;
        R.late = { ids: [i], t: performance.now(), p };
        stats();
        lightPlayer(p);
      }, s.timeout);
  }, d);
}
/* memory: Watch -> pattern -> YOUR TURN (pods glow softly = tap these) */
const DIM = '#2a2a2a';
function memBanner(big, small, cls) {
  banner(big, small, 'btop' + (cls ? ' ' + cls : ''));
}
function memReady(on) {
  if (!R) return;
  const s = R.s;
  for (let k = 0; k < s.pods; k++) {
    const el = podEls[k];
    if (el) el.classList.toggle('ready', !!on);
    if (!R.lit.has(k)) {
      const d = podDev(R.map ? R.map[k] : k);
      if (d) btWrite(d, colorBytes(on ? DIM : null));
    }
  }
}
function memSet1(i, col) {
  setPod(i, col);
  const el = podEls[i];
  if (el && col) el.classList.remove('ready');
}
function memRest(i) {
  if (!R) return;
  if (R.mem && !R.mem.show && R.s.memAssist) {
    const el = podEls[i];
    setPod(i, null);
    if (el) el.classList.add('ready');
    const d = podDev(R.map ? R.map[i] : i);
    if (d) btWrite(d, colorBytes(DIM));
  } else setPod(i, null);
}
function memHint(m) {
  clearTimeout(R.tm.mh);
  if (!R.s.memAssist) return;
  R.tm.mh = setTimeout(() => {
    if (!R || R.mem !== m || m.show || !working()) return;
    const i = m.pat[m.pos];
    memSet1(i, COLORS[pickCol(i)]);
    later(() => {
      if (R && R.mem === m) memRest(i);
    }, 700);
    memBanner('Psst…', `Pod ${i + 1} is next`, 'turn');
    memHint(m);
  }, 5000);
}
function showPattern(replay) {
  if (!working()) return;
  const s = R.s,
    n = s.pods,
    len = R.memLen,
    easy = !!s.memAssist;
  let pat = replay && R.lastPat && R.lastPat.length === len ? R.lastPat : [];
  if (pat !== R.lastPat) {
    const fs = R.mfp || (R.mfp = fst());
    fs.last = -1;
    for (let k = 0; k < len; k++) pat.push(fairPod(ixs(n), fs, 1));
  }
  R.lastPat = pat;
  R.mem = { pat, pos: 0, show: true };
  memReady(false);
  stats();
  const gap = Math.max(350, s.dmin || 600),
    lead = easy ? 1600 : 900;
  memBanner('👀 Watch', `${replay ? 'Same pattern again · ' : ''}${len} lights`);
  say(replay ? 'Watch again' : 'Watch');
  beep(600, 0.12);
  pat.forEach((i, k) => {
    later(
      () => {
        if (working()) setPod(i, COLORS[pickCol(i)]);
      },
      lead + k * gap,
    );
    later(() => setPod(i, null), lead + k * gap + gap * 0.65);
  });
  later(
    () => {
      if (!R || !R.mem) return;
      const m = R.mem;
      m.show = false;
      m.at = performance.now();
      memBanner('👆 Your turn', `Tap the ${len} lights in the same order`, 'turn');
      say('Your turn');
      beep(800, 0.1);
      later(() => beep(1000, 0.1), 130);
      later(() => beep(1300, 0.18), 260);
      if (easy) memReady(true);
      memHint(m);
      stats();
    },
    lead + len * gap + 150,
  );
}
function memTap(i) {
  const m = R.mem;
  if (!m || m.show) return;
  const s = R.s,
    easy = !!s.memAssist;
  clearTimeout(R.tm.mh);
  if (m.pat[m.pos] === i) {
    memSet1(i, COLORS.Green);
    later(() => {
      if (R && R.mem === m) memRest(i);
    }, 250);
    m.pos++;
    memBanner('👆 Your turn', `${m.pos} of ${m.pat.length} ✓`, 'turn');
    memHint(m);
    if (m.pos === m.pat.length) {
      R.mem = null;
      memReady(false);
      beep(1400, 0.15);
      const ended = counted(performance.now() - m.at);
      if (!ended) {
        R.memLen = Math.min(12, R.memLen + 1);
        memBanner('✅ Well done!', 'Next one is a bit longer', 'good');
        say('Well done');
        later(() => {
          for (let k = 0; k < s.pods; k++) setPod(k, COLORS.Green);
        }, 200);
        later(() => {
          for (let k = 0; k < s.pods; k++) setPod(k, null);
        }, 800);
        later(showPattern, easy ? 2200 : 1500);
      }
    }
  } else {
    R.err++;
    R.mem = null;
    memReady(false);
    beep(200, 0.3);
    const right = m.pat[m.pos];
    if (s.memFail === 'short') R.memLen = Math.max(2, R.memLen - 1);
    if (easy) {
      memBanner('Oops!', `It was pod ${right + 1}. Let's watch again`, 'bad');
      say('Oops, watch again');
      setPod(i, COLORS.Red);
      later(() => {
        setPod(i, null);
        setPod(right, COLORS[pickCol(right)]);
      }, 500);
      later(() => setPod(right, null), 1500);
      later(() => showPattern(s.memFail !== 'short'), 2600);
    } else {
      memBanner('✗ Wrong', 'New pattern coming', 'bad');
      setPod(i, COLORS.Red);
      for (let k = 0; k < s.pods; k++) setPod(k, COLORS.Red);
      later(() => {
        for (let k = 0; k < s.pods; k++) setPod(k, null);
      }, 600);
      later(showPattern, 1400);
    }
  }
}
const spotName = (i) =>
  R && R.map && R.map[i] >= 0 ? `Spot ${i + 1} · your pod ${R.map[i] + 1}` : `Pod ${i + 1}`;
function lightStep() {
  const st = R.steps[R.si || 0];
  light(st.p, COLORS[st.c || pickCol(st.p)], 'go');
  beep();
}
function stepHit(i, now) {
  const e = R.lit.get(i);
  if (!e) return;
  unlight(i);
  if (R.phase === 'arm') {
    R.phase = 'work';
    R.t0 = R.prevT = now;
    R.si = 1;
    R.splits = [];
    banner('');
    say('Go');
    R.hits++;
    R.rh[R.round - 1]++;
  } else {
    const sp = now - R.prevT;
    R.splits.push(sp);
    R.prevT = now;
    R.si++;
    R.hits++;
    R.rh[R.round - 1]++;
    R.rts.push(sp);
  }
  if (R.si >= R.steps.length) {
    const t = now - R.t0;
    R.times.push(t);
    R.allSplits = R.allSplits || [];
    R.allSplits.push(R.splits.slice());
    clearLights();
    beep(1400, 0.3);
    $('st-time').textContent = (t / 1000).toFixed(2);
    say((t / 1000).toFixed(2) + ' seconds');
    if (R.round >= R.s.rounds) return later(() => finish(true), 900);
    R.phase = 'rest';
    R.lastSec = null;
    R.end = now + R.s.rest * 1000;
    return;
  }
  lightStep();
}
function duelLight(p) {
  const d = R.dp[p];
  light(d.steps[d.si], COLORS[pcol(R.s, p)], 'p', p);
  beep(900 + p * 250, 0.06);
}
function duelHit(i, now) {
  const e = R.lit.get(i);
  if (!e || e.t !== 'p') return;
  const d = R.dp[e.p];
  unlight(i);
  d.splits.push(now - d.prevT);
  d.prevT = now;
  d.si++;
  R.hits++;
  R.rts.push(d.splits[d.splits.length - 1]);
  if (d.si >= d.steps.length) {
    d.done = now - R.t0;
    beep(1400, 0.3);
    say(R.dpNames[e.p] + ' done, ' + (d.done / 1000).toFixed(2));
    if (R.dp.every((x) => x.done != null)) later(() => finish(true), 1200);
    return;
  }
  duelLight(e.p);
}
const SPL = [7, 8, 8, 9, 9, 10, 10, 11, 11, 11, 12, 12, 13, 13, 13, 14, 14, 15, 15, 16, 16],
  kmh = (l) => 8 + 0.5 * l;
const bStay = (c) =>
  S.cb
    ? c === COLORS.White
      ? COLORS.Magenta
      : COLORS.White
    : c === COLORS.Red
      ? COLORS.White
      : COLORS.Red;
function bWait(i, col) {
  R.bw.set(i, bStay(col));
  setPod(i, R.bw.get(i));
}
function bWaitOff() {
  for (const i of R.bw.keys()) setPod(i, null);
  R.bw.clear();
}
function bBlink(d) {
  const from = Math.max(0, d - 1200);
  for (let t = from, on = false; t < d - 120; t += 300, on = !on) {
    const o = on;
    later(() => {
      if (!R || !R.bw) return;
      for (const [i, c] of R.bw) setPod(i, o ? c : null);
    }, t);
  }
}
function beepStart() {
  const s = R.s;
  R.lv = Math.max(1, Math.min(21, s.startLevel || 1));
  R.sh = 0;
  R.miss2 = 0;
  R.bp = 1;
  R.t0 = performance.now();
  R.done = null;
  beepShuttle();
}
function beepShuttle() {
  if (!R || R.phase !== 'work') return;
  const s = R.s,
    d = ((s.dist || 10) / (kmh(R.lv) / 3.6)) * 1000,
    i = R.bp;
  bWaitOff();
  if (R.bpl) {
    R.bp = 1 - R.bp;
    R.bpl.forEach((p, k) => {
      if (p.out) return;
      p.shHit = false;
      light(2 * k + i, COLORS[pcol(s, k)], 'p', k);
    });
    beep(1000, 0.12);
    stats();
    bBlink(d);
    R.tm.b = setTimeout(() => {
      if (!R || R.phase !== 'work') return;
      let miss = false;
      R.bpl.forEach((p, k) => {
        if (p.out || p.shHit) return;
        unlight(2 * k + i);
        miss = true;
        R.miss++;
        p.miss2++;
        if (p.miss2 >= (s.strike || 2)) {
          p.out = true;
          p.outAt = [R.lv, R.sh + 1];
          if (R.bpl.some((q) => !q.out)) say(R.bpNames[k] + ' is out');
        }
      });
      if (miss) beep(200, 0.3);
      stats();
      if (R.bpl.every((p) => p.out)) {
        say('Test over');
        return finish(true);
      }
      R.sh++;
      if (R.sh >= SPL[R.lv - 1]) {
        R.lv++;
        R.sh = 0;
        if (R.lv > 21) return finish(true);
        beep(1200, 0.1);
        later(() => beep(1200, 0.1), 180);
        later(() => beep(1200, 0.1), 360);
        say('Level ' + R.lv);
      }
      beepShuttle();
    }, d);
    return;
  }
  R.bp = s.pods > 1 ? 1 - R.bp : 0;
  light(i, COLORS[pickCol(i)], 'go');
  beep(1000, 0.12);
  R.shHit = false;
  bBlink(d);
  R.tm.b = setTimeout(() => {
    if (!R || R.phase !== 'work') return;
    if (!R.shHit) {
      unlight(i);
      R.miss++;
      R.miss2++;
      beep(200, 0.3);
      stats();
      if (R.miss2 >= (s.strike || 2)) {
        say('Test over');
        return finish(true);
      }
    }
    R.sh++;
    if (R.sh >= SPL[R.lv - 1]) {
      R.lv++;
      R.sh = 0;
      if (R.lv > 21) return finish(true);
      beep(1200, 0.1);
      later(() => beep(1200, 0.1), 180);
      later(() => beep(1200, 0.1), 360);
      say('Level ' + R.lv);
    }
    beepShuttle();
  }, d);
}
