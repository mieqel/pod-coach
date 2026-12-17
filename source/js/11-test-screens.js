/*
 * The tests list and test page, with their drawings and set-up help.
 */

function art(t) {
  const id = 'a' + t.id.replace(/\W/g, ''),
    g = t.ground || 'gym',
    G = {
      track: ['#5a2420', '#b04c3f'],
      field: ['#16351a', '#3f7d38'],
      gym: ['#17191e', '#2b2f38'],
    }[g];
  let x = `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${G[0]}"/><stop offset="1" stop-color="${G[1]}"/></linearGradient><radialGradient id="${id}v" cx=".5" cy=".45" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient><linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".45" stop-color="#000" stop-opacity="0"/></linearGradient><marker id="${id}m" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3L0 6z" fill="#fff"/></marker></defs><rect width="160" height="100" fill="url(#${id})"/>`;
  if (g === 'track')
    for (let k = -3; k < 9; k++)
      x += `<line x1="${k * 26}" y1="100" x2="${40 + k * 12}" y2="0" stroke="#fff" stroke-opacity=".45" stroke-width=".7"/>`;
  if (g === 'field')
    for (let k = 0; k < 9; k++)
      x += `<polygon points="${k * 20 - 10},100 ${k * 20 + 10},100 ${50 + k * 9},0 ${41 + k * 9},0" fill="#fff" opacity="${k % 2 ? 0.05 : 0}"/>`;
  if (g === 'gym') {
    for (let k = 1; k < 7; k++)
      x += `<line x1="0" y1="${k * k * 2.6 + 8}" x2="160" y2="${k * k * 2.6 + 8}" stroke="#dfe5ee" stroke-opacity=".10"/>`;
    for (let k = -4; k < 13; k++)
      x += `<line x1="${k * 16}" y1="100" x2="${80 + (k - 4) * 5}" y2="0" stroke="#dfe5ee" stroke-opacity=".06"/>`;
  }
  const L = t.layout || [],
    st = (t.steps || []).map((a) => (Array.isArray(a) ? { p: a[0], c: a[1] } : a)),
    col = {};
  st.forEach((a) => {
    if (!col[a.p]) col[a.p] = a.c;
  });
  const GT = t.cap ? '<g transform="translate(8 -4) scale(.9)">' : '<g>';
  x += GT;
  for (let k = 0; k + 1 < st.length; k++) {
    const A = L[st[k].p],
      B = L[st[k + 1].p];
    if (!A || !B) continue;
    const dx = B[0] - A[0],
      dy = B[1] - A[1],
      d = Math.hypot(dx, dy) || 1,
      o = k % 2 ? 2.2 : -2.2,
      nx = (-dy / d) * o,
      ny = (dx / d) * o;
    x += `<line x1="${A[0] + (dx / d) * 9 + nx}" y1="${A[1] + (dy / d) * 5 + ny}" x2="${B[0] - (dx / d) * 10 + nx}" y2="${B[1] - (dy / d) * 6 + ny}" stroke="#fff" stroke-width=".9" stroke-dasharray="2 1.6" marker-end="url(#${id}m)" opacity=".85"/>`;
  }
  if (t.label) x += t.label;
  L.forEach(([px, py], i) => {
    const dim = (t.dim || []).includes(i),
      c = dim ? '#3a4257' : COLORS[(t.pc && t.pc[i]) || col[i] || (t.colors || ['Cyan'])[0]];
    x += `<ellipse cx="${px}" cy="${py + 1}" rx="15" ry="6" fill="${c}" opacity="${dim ? 0 : 0.28}"/><ellipse cx="${px}" cy="${py + 2.6}" rx="8.6" ry="3.2" fill="#000" opacity=".45"/><path d="M${px - 8} ${py}v1.6a8 3 0 0 0 16 0V${py}z" fill="#8f97a8"/><ellipse cx="${px}" cy="${py}" rx="8" ry="3" fill="#d8dde8"/><ellipse cx="${px}" cy="${py - 0.3}" rx="5.6" ry="2" fill="${c}"/><text x="${px}" y="${py + 9.5}" text-anchor="middle" font-size="5.5" font-weight="700" fill="#fff" stroke="#0b1430" stroke-width="1.6" paint-order="stroke" stroke-linejoin="round" font-family="Archivo,sans-serif">${i + 1}</text>`;
    const mk = t.mark && t.mark[i];
    if (mk) {
      const w = mk.length * 3.4 + 6;
      x += `<rect x="${px - w / 2}" y="${py - 16}" width="${w}" height="8" rx="4" fill="#000" opacity=".6"/><text x="${px}" y="${py - 10.2}" text-anchor="middle" font-size="5.4" font-weight="800" fill="#fff" font-family="Archivo,sans-serif">${mk}</text>`;
    }
  });
  (t.emo || []).forEach(([ex, ey, e, sz]) => {
    x += `<text x="${ex}" y="${ey}" text-anchor="middle" font-size="${sz || 11}" style="filter:drop-shadow(0 1px 1.5px #000)">${e}</text>`;
  });
  x +=
    '</g>' +
    `<rect width="160" height="100" fill="url(#${id}v)" pointer-events="none"/><rect width="160" height="100" fill="url(#${id}t)" pointer-events="none"/>`;
  if (t.tap) {
    x += GT;
    L.forEach(([px, py], i) => {
      x += `<ellipse data-spot="${i}" cx="${px}" cy="${py + 1}" rx="14" ry="9" fill="#fff" fill-opacity="0" style="cursor:pointer"><title>Light up spot ${i + 1}</title></ellipse>`;
    });
    x += '</g>';
  }
  if (t.cap)
    x += `<rect x="5" y="86.5" width="150" height="11" rx="5.5" fill="#000" opacity=".66" pointer-events="none"/><text x="80" y="94.2" text-anchor="middle" font-size="6.3" font-weight="800" fill="#fff" font-family="Archivo,sans-serif" pointer-events="none">${t.cap}</text>`;
  return x + '</svg>';
}
/* kid-simple captions and symbols */
const HAND = '\u{1F446}',
  RUN = '\u{1F3C3}',
  EYES = '\u{1F440}',
  HOME = '\u{1F3E0}',
  YES = '\u2705',
  NO = '\u274C',
  CLOCK = '\u23F1\uFE0F',
  MUSCLE = '\u{1F4AA}',
  BRAIN = '\u{1F9E0}';
const handAt = (L, i) => (L[i] ? [L[i][0] + 9, L[i][1] + 13, HAND, 11] : null);
function testDecor(t) {
  const L = t.layout || [],
    st = (t.steps || []).map((a) => (Array.isArray(a) ? { p: a[0], c: a[1] } : a)),
    e = [],
    c0 = (t.colors || ['Green'])[0];
  let cap = '';
  if (t.mode === 'duel') cap = `${HAND} Race! Red vs blue, tap your own lights ${CLOCK}`;
  else if (t.mode === 'gonogo')
    cap = `${YES} Tap ${c0.toLowerCase()}   ${NO} Don't tap ${(t.dcolors || ['Red'])[0].toLowerCase()}`;
  else if (t.id === 't-plank')
    cap =
      t.lanes > 1
        ? `${MUSCLE} ${t.lanes} players: each taps their own pods ${HAND}`
        : `${MUSCLE} Hold a plank and tap the light ${HAND}`;
  else if (t.mode === 'beep')
    cap =
      t.bplayers > 1
        ? `${RUN} ${t.bplayers} players: run to your colour on the beep!`
        : `${RUN} Run to the light before the next beep!`;
  else if (t.kind === 'time' && !t.random)
    cap = `${RUN} Follow the arrows, tap every light ${CLOCK}`;
  else if (t.random) cap = `${HAND} Tap each light as fast as you can ${CLOCK}`;
  else cap = `${HAND} Tap as many lights as you can!`;
  const x = { ...t, cap, emo: e, mark: {}, pc: {}, dim: [] },
    n = L.length;
  if (t.mode === 'duel') {
    x.pc = { ...t.pc };
    x.mark[1] = 'PLAYER 1';
    x.mark[4] = 'PLAYER 2';
    [1, 4].forEach((i) => {
      const h = handAt(L, i);
      if (h) e.push(h);
    });
  } else if (t.lanes > 1) {
  } else if (t.mode === 'beep' && t.bplayers > 1) {
    x.pc = { ...t.pc };
    for (let k = 0; k < t.bplayers; k++) x.dim.push(2 * k);
  } else if (t.kind === 'time' || t.mode === 'beep') {
    const s0 = st[0] ? st[0].p : 0;
    if (L[s0]) e.push([L[s0][0] - 15, L[s0][1] + 4, RUN, 12]);
  } else if (t.mode === 'gonogo') {
    const a = 0,
      b = n - 1;
    x.pc[b] = (t.dcolors || ['Red'])[0];
    x.mark[a] = YES + ' TAP';
    x.mark[b] = NO + ' NO';
    x.dim = L.map((_, i) => i).filter((i) => i !== a && i !== b);
    const h = handAt(L, a);
    if (h) e.push(h);
  } else {
    const on = Math.min(1, n - 1);
    x.dim = L.map((_, i) => i).filter((i) => i !== on);
    x.mark[on] = 'TAP ME';
    const h = handAt(L, on);
    if (h) e.push(h);
  }
  return x;
}
function drillDecor(t, s) {
  const L = t.layout,
    e = [],
    m = s.mode,
    C = (s.colors || ['Blue'])[0].toLowerCase(),
    mk = t.mark || {};
  const lit = Object.keys(mk).map(Number);
  let cap = '';
  const hand = (i) => {
    const h = handAt(L, i);
    if (h) e.push(h);
  };
  if (m === 'random') {
    cap = `${HAND} Tap the pod that lights up!`;
    hand(lit[0]);
    for (const k in mk) mk[k] = 'TAP ME';
  } else if (m === 'sequence') {
    cap = `${HAND} Tap them in order: 1, 2, 3...`;
    hand(0);
  } else if (m === 'home') {
    cap = `${HOME} Tap a light, then run back home!`;
    mk[0] = HOME + ' HOME';
    e.push([L[0][0] - 17, L[0][1] + 4, RUN, 12]);
  } else if (m === 'clearall') {
    cap = `${HAND} Turn ALL the lights off, fast!`;
    for (const k in mk) delete mk[k];
    hand(0);
    if (L.length > 2) hand(L.length - 1);
  } else if (m === 'gonogo') {
    const dc = (s.dcolors || ['Red'])[0].toLowerCase();
    cap = `${YES} Tap ${C}   ${NO} Don't tap ${dc}`;
    for (const k in mk) {
      if (mk[k] === 'HIT') {
        mk[k] = YES + ' TAP';
        hand(+k);
      } else mk[k] = NO + ' NO';
    }
  } else if (m === 'find' && fpN(s) > 1) {
    cap = `${EYES} ${fpN(s)} players: find YOUR ${C} one!`;
  } else if (m === 'find') {
    cap = `${EYES} Find the ${C} one and tap it!`;
    for (const k in mk) {
      mk[k] = YES + ' ' + C.toUpperCase();
      hand(+k);
    }
  } else if (m === 'memory') {
    cap = `${EYES} Watch the lights, then copy them! ${BRAIN}`;
  } else if (m === 'multi') {
    cap = `${RUN} Race! Tap YOUR colour first`;
    for (const k in mk) mk[k] = mk[k].replace('P', 'PLAYER ');
  } else if (m === 'steps') {
    cap =
      s.random > 0
        ? `${HAND} Tap each light as fast as you can ${CLOCK}`
        : `${RUN} Follow the arrows, fast as you can ${CLOCK}`;
    const f = (s.steps || [])[0];
    if (f && !s.random) e.push([L[f.p][0] - 13, L[f.p][1] + 4, RUN, 12]);
  } else if (m === 'beep') {
    cap =
      bpN(s) > 1
        ? `${RUN} ${bpN(s)} players: run to your colour on the beep!`
        : `${RUN} Run to the light before the beep!`;
    e.push([80, 80, RUN, 13]);
  }
  t.cap = cap;
  t.emo = e;
  return t;
}
function podsLay(n) {
  if (n <= 6) return arcLay(n);
  const a = Math.ceil(n / 2),
    b = n - a,
    row = (k, m, x0, x1, y) => [Math.round(x0 + (x1 - x0) * (m > 1 ? k / (m - 1) : 0.5)), y];
  return [
    ...Array.from({ length: a }, (_, k) => row(k, a, 18, 142, 86)),
    ...Array.from({ length: b }, (_, k) => row(k, b, 30, 130, 56)),
  ];
}
const cardArt = (s) =>
  drillArt(s, true)
    .replace('viewBox="0 0 160 100"', 'viewBox="0 -36 160 136"')
    .replace(/<rect width="160" height="100"/g, '<rect y="-36" width="160" height="136"');
function drillPT(s) {
  s = cbFix(s);
  const n = Math.max(1, Math.min(12, s.pods | 0)),
    C = s.colors && s.colors.length ? s.colors : ['Blue'],
    t = { id: 'd:' + s.id, ground: 'gym', layout: podsLay(n), colors: [C[0]], pc: {} };
  if (s.mode === 'home')
    t.layout = [[80, 88], ...(n > 1 ? arcLay(n - 1).map(([x, y]) => [x, y - 26]) : [])];
  if (s.mode === 'beep') {
    const P = bpN(s);
    t.layout =
      P > 1
        ? beepLay(P)
        : [
            [24, 74],
            [136, 74],
          ].slice(0, Math.max(2, n));
    if (P > 1) {
      t.bplayers = P;
      for (let i = 0; i < 2 * P; i++) t.pc[i] = pcol(s, i >> 1);
    }
  }
  if (s.mode === 'find' && fpN(s) > 1) {
    const P = fpN(s),
      m = Math.floor(n / P);
    t.layout = laneLay(P, m);
    t.pc = lnPc(s, P, m);
    t.lanes = P;
    t.lanePods = m;
  }
  if (s.mode === 'steps' && Array.isArray(s.steps) && !s.random) t.steps = s.steps;
  if (!t.lanes)
    for (let i = 0; i < n; i++) {
      if (s.mode === 'multi') t.pc[i] = pcol(s, i % (s.players || 2));
      else if (s.cmode === 'pod' || s.mode === 'clearall') t.pc[i] = C[i % C.length];
    }
  return t;
}
const placeT = () =>
  cur === 'test'
    ? test(S.sel.test)
    : cur === 'drill' && sess(S.sel.session)
      ? drillPT(sess(S.sel.session))
      : null;
const placeEl = () => $(cur === 'test' ? 'ts-place' : 'dr-place');
function fpPanel(s, podsHave) {
  const n = fpN(s),
    opts = $('run-client').innerHTML,
    per = Math.floor(s.pods / n);
  return `<b>Players</b><div class="seg lv3">${[1, 2, 3]
    .map((k) => {
      const pp =
        k === 1
          ? n === 1
            ? s.pods
            : Math.max(2, s.pods)
          : Math.max(k === 2 ? 3 : 2, Math.floor(Math.max(6, s.pods) / k));
      return `<button type="button" data-fpl="${k}" aria-pressed="${n === k}">${k} player${k > 1 ? 's' : ''}<small>${k > 1 ? pp + ' pods each' : s.pods + ' pods'}</small></button>`;
    })
    .join('')}</div>
  <p class="note">${n > 1 ? `Each player gets their own ${per} pods and hunts for their own ${cbFix(s).colors[0].toLowerCase()} at the same time. Most found wins.${podsHave && podsHave < s.pods ? ` <b>You have ${podsHave} pods connected; this needs ${s.pods}.</b>` : ''}` : 'Play against each other: each player gets their own pods (6 pods = 2 players with 3 each).'}</p>
  ${n > 1 && podsHave ? `<div class="tpgo"><button type="button" class="btn small" data-tpgo="1">Choose each player's pods</button><small>Tap ${esc(plName(0))}'s real pods, then ${esc(plName(1))}'s${n > 2 ? `, then ${esc(plName(2))}'s` : ''}, so the app knows whose pods are whose.</small></div>` : ''}
  ${[0, 1, 2]
    .filter((k) => k < n && n > 1)
    .map(
      (k) =>
        `<label class="lab">Player ${k + 1} (${lnCols(cbFix(s))[k].toLowerCase()} pods): who's playing?<select data-bpc="${k}">${opts}</select></label>`,
    )
    .join('')}`;
}
const setFp = (s, k) => {
  s.fplayers = k;
  if (k > 1 && s.pods < 6) s.pods = 6;
  fpFix(s);
  save();
};
function bpPanel(s, podsHave) {
  const n = bpN(s),
    opts = $('run-client').innerHTML;
  return `<b>Players</b><div class="seg lv3">${[1, 2, 3].map((k) => `<button type="button" data-bpl="${k}" aria-pressed="${n === k}">${k} player${k > 1 ? 's' : ''}<small>${k * 2} pods</small></button>`).join('')}</div>
  <p class="note">${n > 1 ? `Everyone runs to the same beeps, each in their own lane with their own colour.${podsHave && podsHave < n * 2 ? ` <b>You have ${podsHave} pods connected; ${n} players need ${n * 2}.</b>` : ''}` : 'Up to 3 players with 6 pods: each player gets 2 pods.'}</p>
  ${n > 1 && podsHave ? `<div class="tpgo"><button type="button" class="btn small" data-tpgo="1">Choose each player's pods</button><small>Tap each player's start pod, then their far pod, so the app knows whose pods are whose.</small></div>` : ''}
  ${[0, 1, 2]
    .filter((k) => k < n && n > 1)
    .map(
      (k) =>
        `<label class="lab">Player ${k + 1} (${pcol(s, k).toLowerCase()}): who's running?<select data-bpc="${k}">${opts}</select></label>`,
    )
    .join('')}`;
}
function drillArt(s, noTap) {
  s = cbFix(s);
  const n = Math.max(1, Math.min(12, s.pods | 0)),
    m = s.mode,
    C = s.colors && s.colors.length ? s.colors : ['Blue'],
    all = [...Array(n).keys()];
  const t = {
    id: 'd' + s.id,
    ground: 'gym',
    layout: drillPT(s).layout,
    colors: [C[0]],
    dim: [],
    mark: {},
    pc: {},
  };
  const only = (on) => {
    t.dim = all.filter((i) => !on.includes(i));
  };
  if (m === 'random') {
    const on = n > 2 ? Math.floor(n / 2) : 0;
    only([on]);
    t.mark[on] = 'HIT';
  } else if (m === 'sequence') {
    t.steps = all.map((i) => ({ p: i, c: C[i % C.length] }));
    t.mark[0] = 'START';
  } else if (m === 'home') {
    t.layout = [[80, 88], ...(n > 1 ? arcLay(n - 1).map(([x, y]) => [x, y - 26]) : [])];
    t.steps =
      n > 2
        ? [
            { p: 0, c: C[0] },
            { p: 1, c: C[0] },
            { p: 0, c: C[0] },
            { p: n - 1, c: C[0] },
          ]
        : n > 1
          ? [
              { p: 0, c: C[0] },
              { p: 1, c: C[0] },
            ]
          : [];
    t.mark[0] = 'HOME';
  } else if (m === 'clearall') {
    all.forEach((i) => (t.pc[i] = C[i % C.length]));
    t.mark[0] = 'HIT ALL';
  } else if (m === 'gonogo') {
    const a = Math.min(1, n - 1),
      b = n > 2 ? n - 1 : -1,
      dc = (s.dcolors || ['Red'])[0];
    only([a, b].filter((i) => i >= 0));
    t.pc[a] = C[0];
    t.mark[a] = 'HIT';
    if (b >= 0) {
      t.pc[b] = dc;
      t.mark[b] = 'AVOID';
    }
  } else if (m === 'find' && fpN(s) > 1) {
    const P = fpN(s),
      q = Math.floor(n / P),
      k = litN(s, q);
    t.layout = laneLay(P, q);
    const dec = Object.keys(COLORS).filter((c) => decoyOk(c, C[0]));
    const on = [];
    for (let p = 0; p < P; p++)
      for (let j = 0; j < k; j++) {
        const i = p * q + j;
        on.push(i);
        t.pc[i] = j === (p + 1) % k ? C[0] : dec[(p * k + j) % dec.length];
      }
    only(on);
  } else if (m === 'find') {
    const k = litN(s, n),
      on = all.slice(0, k).map((i) => Math.round((i * (n - 1)) / Math.max(1, k - 1)));
    const dec = Object.keys(COLORS).filter((c) => decoyOk(c, C[0]));
    only(on);
    on.forEach((i, j) => {
      t.pc[i] = j === 1 || k < 2 ? C[0] : dec[j % dec.length];
    });
    t.mark[on[k < 2 ? 0 : 1]] = 'FIND ' + C[0].toUpperCase();
  } else if (m === 'memory') {
    const len = Math.min(n, Math.max(2, s.memStart || 3)),
      seq = [];
    for (let k = 0; seq.length < len; k++) {
      const i = (k * 2 + 1) % n;
      if (!seq.includes(i)) seq.push(i);
      else seq.push(all.find((j) => !seq.includes(j)));
    }
    only(seq);
    t.steps = seq.map((i) => ({ p: i, c: s.cmode === 'pod' ? C[i % C.length] : C[0] }));
    seq.forEach((i, k) => (t.mark[i] = String(k + 1)));
  } else if (m === 'multi') {
    const P = s.players || 2,
      on = all.filter((i) => i % Math.max(1, Math.floor(n / P)) === 0).slice(0, P);
    only(on);
    on.forEach((i, p) => {
      t.pc[i] = pcol(s, p);
      t.mark[i] = 'P' + (p + 1);
    });
  } else if (m === 'steps') {
    const st = (Array.isArray(s.steps) ? s.steps : []).slice(0, 8);
    if (s.random > 0) {
      only([]);
      t.mark[Math.floor(n / 2)] = 'RANDOM';
    } else {
      t.steps = st;
      if (st[0]) t.mark[st[0].p] = 'START';
    }
  } else if (m === 'beep' && bpN(s) > 1) {
    const P = bpN(s);
    t.layout = beepLay(P);
    only([...Array(P).keys()].map((k) => 2 * k + 1));
    for (let k = 0; k < P; k++) t.pc[2 * k + 1] = pcol(s, k);
    t.label = `<text x="80" y="${60 - (P - 1) * 11.5 - 12}" text-anchor="middle" font-size="7" font-weight="800" fill="#fff" font-family="Archivo,sans-serif">${s.dist || 10} m</text>`;
  } else if (m === 'beep') {
    t.layout = [
      [24, 74],
      [136, 74],
    ];
    t.steps = [
      { p: 0, c: C[0] },
      { p: 1, c: C[0] },
      { p: 0, c: C[0] },
    ];
    t.label = `<text x="80" y="62" text-anchor="middle" font-size="7" font-weight="800" fill="#fff" font-family="Archivo,sans-serif">${s.dist || 10} m</text>`;
  }
  t.tap = !noTap;
  if (noTap) t.id = 'c' + s.id;
  return art(drillDecor(t, s));
}
function howTo(s) {
  const n = s.pods,
    w = `${s.rounds} round${s.rounds > 1 ? 's' : ''} of ${s.work} s`,
    lt =
      s.timeout > 0
        ? `If it isn't hit within ${secs(s.timeout)}, it moves on and counts as a miss.`
        : 'It stays on until it is hit.';
  const C = (s.colors || ['Blue']).join(', ').toLowerCase(),
    D = (s.dcolors || ['Red']).join(', ').toLowerCase();
  return (
    {
      random: [
        `Place ${n} pods around the client, each within a step or two.`,
        `One pod lights at a time, in a random spot. ${lt}`,
        'Hit it as fast as you can; the next one lights after a short gap.',
        `Score: total hits and average reaction time over ${w}.`,
      ],
      sequence: [
        `Place ${n} pods in a line or circle, numbered 1 to ${n}.`,
        `Pods light in order: 1, 2, 3… then back to 1. ${lt}`,
        'Move to each one and hit it; work on smooth, quick footwork.',
        `Score: total hits over ${w}.`,
      ],
      home: [
        'Put pod 1 in the middle: that is home.',
        `Place the other ${n - 1} pods around it.`,
        'The lights go home, random pod, home, random pod… Hit each one and come back.',
        `Score: total hits over ${w}.`,
      ],
      clearall: [
        `Place ${n} pods around the client.`,
        'All pods light up at once.',
        'Turn them all off as fast as possible; each full clear is one point.',
        `Score: clears and average time per clear over ${w}.`,
      ],
      gonogo: [
        `Place ${n} pods around the client.`,
        `Hit only ${C}. Leave ${D} alone: it goes off by itself.`,
        'Hitting the wrong colour counts as an error.',
        `Score: hits, misses and errors over ${w}.`,
      ],
      find:
        fpN(s) > 1
          ? (() => {
              const P = fpN(s),
                q = Math.floor(n / P);
              const L = lnCols(cbFix(s)).map((c) => c.toLowerCase());
              return [
                `Each player gets their own ${q} pods in front of them. Before you start, press "Choose each player's pods" and tap them: player 1's pods light up ${L[0]}, player 2's ${L[1]}${P > 2 ? `, player 3's ${L[2]}` : ''}.`,
                `In the countdown each player's pods glow their colour again, so you can check every pod is on the right side.`,
                `Then your pods light up, each in a different colour. Find YOUR ${C} one and hit it.`,
                `Then your pods light up again with a new mix. ${P > 2 ? 'All' : 'Both'} players play at the same time.`,
                `Wrong colour: that pod goes off and counts as a wrong tap. Most found wins (found minus wrong taps), over ${w}.`,
              ];
            })()
          : [
              `Place ${n} pods around the client.`,
              litN(s, n) >= n
                ? `All ${n} pods light up at once, each in a different colour.`
                : `${litN(s, n)} pods light up at once, each in a different colour.`,
              `Find and hit the ${C} one; the others are decoys.`,
              `Score: hits and reaction time over ${w}.`,
            ],
      memory: [
        `Place ${n} pods in a row or circle where the client can see them all.`,
        `Watch: the pods flash a pattern of ${s.memStart || 3}${s.cmode === 'pod' ? ', each pod in its own colour' : ''}.`,
        `Wait for "YOUR TURN" and 3 rising beeps${s.memAssist ? ', and all pods glow softly' : ''}. Then tap the same pods in the same order; each right tap flashes green.`,
        s.memAssist
          ? 'Stuck? After 5 s the next pod blinks as a hint. Wrong: it shows the right pod, then the same pattern again.'
          : 'Right: all green and the next pattern is one longer. Wrong: all red, then a new pattern.',
        `Score: patterns completed and the longest pattern, over ${w}.`,
      ],
      multi: [
        `Place ${n} pods between ${s.players || 2} players.`,
        'Each player has their own colour; their pods light at the same time.',
        'Race to hit your colour; the next one lights straight away.',
        `Score: hits per player over ${w}.`,
      ],
      steps: [
        `Place ${n} pods as shown on the map.`,
        s.random > 0
          ? `${s.random} pods light in a random order, one after another.`
          : `Pods light in the order shown (${(s.steps || []).length} steps).`,
        'Hit each one as fast as you can; the clock stops on the last hit.',
        'Score: total time, with a time for every step.',
      ],
      beep: [
        bpN(s) > 1
          ? `Each player gets 2 pods, ${s.dist || 10} m apart, in their own lane (${bpN(s) * 2} pods in total).`
          : `Place 2 pods ${s.dist || 10} m apart.`,
        `At the beep the pod at the other end lights${bpN(s) > 1 ? ' in your colour' : ''}. Run to it and hit it.`,
        'Then wait: the pod you just hit turns red. Red means stay. When it starts blinking, get ready.',
        'Red goes off and the far pod lights: GO, run back.',
        'Each level the beeps come faster.',
        bpN(s) > 1
          ? `A player is out after ${s.strike || 2} misses in a row. The last one running wins. Score: level reached and estimated VO2 max.`
          : `The test ends after ${s.strike || 2} misses in a row. Score: level reached and estimated VO2 max.`,
      ],
    }[s.mode] || [HELP[s.mode]]
  );
}
const KIND = { time: 'Timed test', level: 'Level test', hits: 'Score test' };
const clockIco =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#27d3f0" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4"/></svg>';
function testBest(t) {
  const h = S.history.filter(
    (x) => (x.test === t.id && x.score != null) || (x.test === t.id && t.kind === 'hits'),
  );
  if (!h.length) return null;
  return h.reduce(
    (a, b) =>
      !a
        ? b
        : t.kind === 'time'
          ? b.score < a.score
            ? b
            : a
          : t.kind === 'level'
            ? b.score > a.score
              ? b
              : a
            : b.hits > a.hits
              ? b
              : a,
    null,
  );
}
function renderTests() {
  const q = ($('t-search').value || '').toLowerCase();
  $('t-grid').innerHTML =
    favFirst(
      't',
      TESTS.filter((t) => !t.hide),
    )
      .filter(
        (t) =>
          !q ||
          (t.name + ' ' + t.goals.join(' ') + (t.pair ? ' 2 players duo race' : ''))
            .toLowerCase()
            .includes(q),
      )
      .map((t) => {
        const b = testBest(t);
        return `<button class="tcard${isFav('t', t.id) ? ' faved' : ''}" data-t="${t.id}">${art(testDecor(t))}<span class="fav" role="button" data-fav="${t.id}" aria-label="${isFav('t', t.id) ? 'Remove from' : 'Add to'} favourites" aria-pressed="${isFav('t', t.id)}">${HEART}</span><span class="tx"><h3>${t.name}</h3><span class="kind">${clockIco}${KIND[t.kind]}${t.pair ? ' · 1–2 players' : ''}${b ? ` · <b class="best">Best ${esc(scoreText(b))}</b>` : ''}${t.pop ? '<span class="pop">POPULAR</span>' : ''}</span></span></button>`;
      })
      .join('') || '<p class="muted">No tests match.</p>';
}
$('t-search').oninput = renderTests;
$('t-grid').onclick = (e) => {
  const f = e.target.closest('[data-fav]');
  if (f) {
    e.stopPropagation();
    if (toggleFav('t', f.dataset.fav)) scrollTo({ top: 0, behavior: 'smooth' });
    renderTests();
    return;
  }
  const b = e.target.closest('[data-t]');
  if (b) {
    const id = b.dataset.t;
    S.sel.test = S.pairSel?.[id] || id;
    save();
    show('test');
  }
};
const ICO = {
  pods: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="8.5" ry="4.5"/><path d="M3.5 14v-2.5c0-2.5 3.8-4.5 8.5-4.5s8.5 2 8.5 4.5V14"/></svg>',
  hits: '<svg viewBox="0 0 24 24"><path d="M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V4a1.5 1.5 0 0 1 3 0v6M15 10V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-3 0-4.5-1.5-6.5-5L4 12a1.5 1.5 0 0 1 2.5-1.5L9 13"/></svg>',
  levels: '<svg viewBox="0 0 24 24"><path d="M3 19h5v-5h5V9h5V4h3"/></svg>',
  time: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/></svg>',
};
function renderTest() {
  const t = test(S.sel.test);
  if (!t) return show('tests');
  const s = normal(t);
  $('ts-art').innerHTML =
    art({ ...testDecor(t), tap: 1 }) +
    '<button class="back" data-go="tests"><span class="ar">←</span>Tests</button>';
  const info = [[ICO.pods, `${t.pods} pods`, '']];
  if (t.mode === 'steps')
    info.push(
      [
        ICO.hits,
        t.random ? `${t.random} hits` : `${t.steps.length} hits`,
        t.random ? 'random order' : '',
      ],
      [ICO.time, 'Timed', 'fastest wins'],
    );
  else if (t.mode === 'duel')
    info.push(
      [ICO.hits, `${t.random} lights each`, 'same random order'],
      [ICO.time, 'Timed', 'fastest wins'],
    );
  else if (t.mode === 'beep')
    info.push(
      [ICO.levels, '21 levels', 'change in pace'],
      [ICO.time, 'Hit or timeout', ''],
      [ICO.out, 'Strikeout', `${t.strike || 2} misses in a row`],
    );
  else info.push([ICO.time, `${t.work} seconds`, ''], [ICO.hits, 'Most hits', 'wins']);
  const st =
    s.steps && !t.random
      ? `<div><h4>Steps (${s.steps.length})</h4><div class="steps">${s.steps.map((x, k) => `${k ? '<span class="a">›</span>' : ''}<span class="s"><i style="background:${COLORS[x.c]}"></i>${x.p + 1}</span>`).join('')}</div></div>`
      : '';
  $('ts-body').innerHTML =
    `<div class="thead"><h2>${t.name}</h2><p class="obj">${esc(t.obj)}</p><div class="ichips">${info.map(([i, a, b]) => `<span>${i}${a}${b ? ` <small>${b}</small>` : ''}</span>`).join('')}</div>${S.podOrder.length ? '<p class="muted taphint">Tap a pod in the picture to light up the real pod on that spot.</p>' : ''}</div>`;
  $('ts-how').innerHTML =
    `<div><h4>Set-up</h4><p>${esc(t.setup)}</p>${t.lanes > 1 ? `<p style="margin-top:6px"><b>${t.lanes} players:</b> each player sets up their own ${t.lanePods} pods, one row each, as on the map (player 1 = pods 1–${t.lanePods}, player 2 = pods ${t.lanePods + 1}–${2 * t.lanePods}${t.lanes > 2 ? `, player 3 = pods ${2 * t.lanePods + 1}–${3 * t.lanePods}` : ''}).</p>` : t.vkey && t.pods !== TESTS.find((x) => x.id === t.id).pods ? `<p style="margin-top:6px"><b>Your version uses ${t.pods} pods:</b> spread them in an arc within reach, as on the map.</p>` : ''}<p style="margin-top:6px"><b>Distances:</b> ${esc(t.dtext)}</p></div>${st}
    <div><h4>Good for</h4><div class="row" style="gap:8px">${t.goals.map((g) => `<span class="goal">${g}</span>`).join('')}</div></div>`;
  $('ts-client').innerHTML =
    '<option value="">No client (don\'t save)</option>' +
    S.clients.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  $('ts-client').value = client(S.sel.client) ? S.sel.client : '';
  const pr = t.pair && TESTS.find((x) => x.id === t.pair),
    bn = t.mode === 'beep' ? t.bplayers || 1 : MULTI[t.id] ? t.lanes || 1 : 0,
    per = t.mode === 'beep' ? 2 : t.lanePods || t.pods;
  $('ts-players').hidden = !pr && !bn;
  if (bn)
    $('ts-players').innerHTML =
      `<b>Players</b><div class="seg lv3">${[1, 2, 3].map((k) => `<button type="button" data-bpt="${k}" aria-pressed="${bn === k}">${k} player${k > 1 ? 's' : ''}<small>${k * per} pods</small></button>`).join('')}</div><p class="note">${bn > 1 ? (t.mode === 'beep' ? 'Each player gets their own 2 pods in a lane. Same beeps for everyone; the last one running wins.' : `Each player gets their own ${per} pods and plays their own game at the same time. Most hits wins.`) : `Up to 3 players: each player gets their own ${per} pods.`}${bn > 1 && S.podOrder.length && S.podOrder.length < bn * per ? ` <b>You have ${S.podOrder.length} pods connected; ${bn} players need ${bn * per}.</b>` : ''}</p>${bn > 1 && podCount() ? `<div class="tpgo"><button type="button" class="btn small" data-tpgo="1">Choose each player's pods</button><small>${t.mode === 'beep' ? "Tap each player's start pod, then their far pod" : "Tap player 1's real pods, then player 2's" + (bn > 2 ? ", then player 3's" : '')}, so the app knows whose pods are whose.</small></div>` : ''}`;
  if (pr) {
    const two = t.mode === 'duel',
      solo = two ? pr : t;
    $('ts-players').innerHTML =
      `<b>Players</b><div class="seg seg2"><button type="button" data-pl="${solo.id}" aria-pressed="${!two}">1 player</button><button type="button" data-pl="${two ? t.id : pr.id}" aria-pressed="${two}">2 players</button></div><p class="note">${two ? '6 pods: 3 each. Same 20 lights for both, fastest wins.' : '4 pods in a square. Pick 2 players to race someone.'}</p>`;
  }
  const plLab = (k) =>
    t.mode === 'beep' || t.mode === 'duel'
      ? `Player ${k + 1} (${pcol(t, k).toLowerCase()}): who's testing?`
      : t.lanes > 1 && t.pc && t.pc[k * per]
        ? `Player ${k + 1} (${t.pc[k * per].toLowerCase()} pods): who's testing?`
        : `Player ${k + 1} (pods ${k * per + 1}–${k * per + per}): who's testing?`;
  const duel = t.mode === 'duel',
    many = duel || bn > 1;
  $('ts-client-l').textContent = many ? plLab(0) : "Who's testing?";
  $('ts-client2w').querySelector('span').textContent = plLab(1);
  $('ts-client3w').querySelector('span').textContent = plLab(2);
  $('ts-client2w').hidden = !many;
  $('ts-copy').hidden = many;
  $('ts-client3w').hidden = bn < 3;
  $('ts-duel-warn').hidden = true;
  if (many) {
    $('ts-client2').innerHTML = $('ts-client').innerHTML;
    $('ts-client2').value = client(S.sel.client2) ? S.sel.client2 : '';
    if (duel) duelWarn(t);
  }
  if (bn > 2) {
    $('ts-client3').innerHTML = $('ts-client').innerHTML;
    $('ts-client3').value = client(S.sel.client3) ? S.sel.client3 : '';
  }
  $('ts-hit').hidden = t.mode !== 'steps';
  $('ts-hit').nextElementSibling.hidden = t.mode !== 'steps';
  $('ts-now').textContent = t.mode === 'steps' ? 'Start now' : 'Start';
  const rows = S.history.filter(
    (x) =>
      x.test === t.id &&
      (x.variant || '') === (t.vkey || '') &&
      (x.score != null || t.kind === 'hits'),
  );
  const best = {};
  for (const r of rows) {
    const k = r.client,
      b = best[k];
    const v = t.kind === 'hits' ? r.hits : r.score;
    if (!b || (t.kind === 'time' ? v < b.v : v > b.v)) best[k] = { v, r };
  }
  const lb = Object.values(best).sort((a, b) => (t.kind === 'time' ? a.v - b.v : b.v - a.v));
  $('ts-board').innerHTML =
    `<h3>Leaderboard${t.vkey ? ' <small class="muted">· your version</small>' : ''}</h3>${
      lb.length
        ? `<div class="lb">${lb
            .slice(0, 10)
            .map(
              (x, k) =>
                `<span class="r">${k + 1}</span><span>${esc(client(x.r.client)?.name || 'Removed client')}<br><small class="muted">${esc(x.r.date)}</small></span><b>${esc(scoreText(x.r))}</b>`,
            )
            .join('')}</div>`
        : '<p class="muted">No results yet. Pick a client and run the test; each client\'s best shows here.</p>'
    }`;
  cbNote('ts-cbnote');
  renderTopt(t);
  renderPodStrip();
  renderPlace();
}
function duelWarn(t) {
  const el = $('ts-duel-warn');
  if (!el) return;
  const m = S.podOrder.length ? placeMap(t) : [],
    per = t.pods / 2,
    real = [0, 1].map((p) => m.slice(p * per, p * per + per).filter((j) => j >= 0).length);
  if (!S.podOrder.length || real.every((r) => r === per)) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = `⚠️ Not a fair race yet: player 1 has ${real[0]} of ${per} real pods, player 2 has ${real[1]} of ${per}. The rest only show on the phone screen. Add all ${t.pods} pods in the Pods tab and place them on the map below.`;
}
function renderTopt(t) {
  const el = $('ts-opt'),
    lv = $('ts-lv');
  if (!TOPT[t.id]) {
    el.hidden = lv.hidden = true;
    return;
  }
  el.hidden = false;
  const o = { ...topDef(TESTS.find((x) => x.id === t.id)), ...(S.topt?.[t.id] || {}) },
    sg = (k, opts) =>
      `<div class="seg seg2">${opts.map(([v, l]) => `<button type="button" data-o="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${l}</button>`).join('')}</div>`;
  const sw = (k, skip) =>
    `<div class="swatch">${Object.keys(COLORS)
      .filter((c) => c !== skip)
      .map(
        (c) =>
          `<button type="button" data-o="${k}" data-v="${c}" aria-pressed="${o[k] === c}" aria-label="${c}" title="${c}" style="--c:${COLORS[c]}"></button>`,
      )
      .join('')}</div>`;
  lv.hidden = !o.lvl;
  if (o.lvl)
    lv.innerHTML = `<b>Level</b><div class="seg lv3">${Object.entries(TLV[t.id])
      .map(
        ([v, [l, sm]]) =>
          `<button type="button" data-o="lvl" data-v="${v}" aria-pressed="${o.lvl === v}">${l}<small>${sm}</small></button>`,
      )
      .join('')}</div><p class="note">Each level has its own leaderboard.</p>`;
  $('ts-optsum').textContent = t.vkey
    ? 'Your version: ' + t.vkey
    : 'Standard test · pods, speed, colours, length';
  $('ts-optb').innerHTML =
    `${t.vkey ? `<div class="row" style="justify-content:space-between"><p class="muted" style="flex:1 1 200px">The leaderboard only compares results with these same settings.</p><button class="btn small" data-o="reset">Back to standard</button></div>` : '<p class="muted">Change anything to make your own version. It\'s remembered for next time.</p>'}
  <div class="field"><div><b>Number of pods${t.lanes > 1 ? ' per player' : ''}</b><small>The map updates</small></div><div class="step"><button type="button" data-o="pods" data-v="${o.pods - 1}" aria-label="Fewer pods"${o.pods <= 2 ? ' disabled' : ''}>−</button><input value="${o.pods}" readonly aria-label="Pods"><button type="button" data-o="pods" data-v="${o.pods + 1}" aria-label="More pods"${o.pods >= (t.lanes > 1 ? 4 : 8) ? ' disabled' : ''}>+</button></div></div>
  <div class="stack"><div><b>Speed</b><small class="muted"> · how long each light stays on</small></div>${sg(
    'speed',
    [
      ['std', 'Standard'],
      ['hit', 'Until hit'],
      ['slow', 'Slow (2 s)'],
      ['med', 'Medium (1.2 s)'],
      ['fast', 'Fast (0.7 s)'],
      ['random', 'Random gaps'],
    ],
  )}</div>
  <div class="stack"><b>What to hit</b>${sg('rule', [
    ['all', 'Every light'],
    ['avoid', 'One colour, avoid another'],
  ])}</div>
  ${
    o.rule === 'all'
      ? `<div class="stack"><b>Order</b>${sg('order', [
          ['alt', 'Take turns'],
          ['rand', 'Random pod'],
        ])}</div><div class="stack"><b>Light colour</b>${sw('hit')}</div>`
      : `<div class="stack"><b>Hit this colour</b>${sw('hit')}</div><div class="stack"><b>Don't hit this colour</b>${sw('avoid')}</div>`
  }
  <div class="stack"><b>Length</b>${sg('work', [
    [20, '20 s'],
    [30, '30 s'],
    [45, '45 s'],
    [60, '60 s'],
  ])}</div>`;
}
$('ts-opt').onclick = $('ts-lv').onclick = (e) => {
  const b = e.target.closest('[data-o]');
  if (!b || b.disabled) return;
  const id = S.sel.test,
    base = TESTS.find((x) => x.id === id);
  S.topt = S.topt || {};
  if (b.dataset.o === 'reset') {
    delete S.topt[id];
    placeDel(id);
    save();
    renderTest();
    return toast('Back to the standard test');
  }
  const o = { ...topDef(base), ...(S.topt[id] || {}) },
    k = b.dataset.o;
  let v = b.dataset.v;
  if (k === 'pods' || k === 'work') v = +v;
  if (k === 'pods') {
    v = Math.max(2, Math.min(8, v));
    placeDel(id);
  }
  if (k === 'hit' && v === o.avoid) o.avoid = o.hit;
  if (k === 'avoid' && v === o.hit) o.hit = o.avoid;
  if (k === 'lvl') o.speed = 'std';
  o[k] = v;
  if (o.hit === o.avoid) o.avoid = o.hit === 'Red' ? 'Blue' : 'Red';
  const d = topDef(base);
  if (Object.keys(d).every((q) => d[q] === o[q])) delete S.topt[id];
  else S.topt[id] = o;
  save();
  renderTest();
};

/*
 * "Find the colour" as a short film at the top of its drill page: the target colour lights up
 * among decoys, a hand taps it, it goes dark, and the next one lights somewhere else.
 * Same pods and colours as the real game (colorblind mode included). People who turn off
 * motion on their phone get the first frame as a still picture.
 */
const FILM_TAPS = 5;
let filmRun = 0;

const filmFits = (s) => s.mode === 'find' && fpN(s) <= 1;

function findFilm(s) {
  s = cbFix(s);
  const layout = drillPT(s).layout,
    n = layout.length,
    target = (s.colors || ['Green'])[0],
    decoys = Object.keys(COLORS).filter((c) => decoyOk(c, target)),
    first = Math.min(1, n - 1),
    lit = litN(s, n);
  const caption = `Tap only ${target.toUpperCase()}. Leave the others.`;
  const picture = art({
    id: 'f' + s.id,
    ground: 'gym',
    layout,
    dim: [...Array(n).keys()],
    tap: true,
    cap: caption,
  });

  let pods = '';
  layout.forEach(([x, y], i) => {
    const on = i === first ? target : i < lit ? decoys[i % decoys.length] : '';
    const c = on ? COLORS[on] : 'none';
    pods +=
      `<ellipse class="fglow" cx="${x}" cy="${y + 1}" rx="15" ry="6" fill="${c}" opacity="${on ? 0.35 : 0}"/>` +
      `<ellipse class="ftop" cx="${x}" cy="${y - 0.3}" rx="5.6" ry="2" fill="${c}" opacity="${on ? 1 : 0}"/>`;
  });
  const [hx, hy] = layout[first];
  const film =
    `<g class="film" pointer-events="none" transform="translate(8 -4) scale(.9)">${pods}` +
    '<ellipse class="fring" rx="5" ry="2" fill="none" stroke="#fff" stroke-width=".9"/>' +
    `<text class="fhand" font-size="13" text-anchor="middle" style="transform:translate(${hx + 1}px,${hy + 12}px)">${HAND}</text>` +
    '</g><text class="fscore" x="152" y="11" text-anchor="end" font-size="7" font-weight="800" fill="#fff" font-family="Archivo,sans-serif"></text>';
  return picture.replace(/<\/svg>$/, film + '</svg>');
}

function playFindFilm(s) {
  const run = ++filmRun,
    svg = $('dr-hero').querySelector('.film')?.ownerSVGElement;
  if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  s = cbFix(s);
  const layout = drillPT(s).layout,
    n = layout.length,
    target = (s.colors || ['Green'])[0],
    decoys = Object.keys(COLORS).filter((c) => decoyOk(c, target)),
    lit = litN(s, n);
  const glow = [...svg.querySelectorAll('.fglow')],
    top = [...svg.querySelectorAll('.ftop')],
    hand = svg.querySelector('.fhand'),
    ring = svg.querySelector('.fring'),
    cap = [...svg.querySelectorAll(':scope > text')].find((t) => !t.classList.contains('fscore')),
    score = svg.querySelector('.fscore'),
    capText = cap.textContent;

  const playing = () => run === filmRun && svg.isConnected && cur === 'drill';
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const light = (i, colour) => {
    const c = colour ? COLORS[colour] : 'none';
    glow[i].setAttribute('fill', c);
    glow[i].setAttribute('opacity', colour ? 0.35 : 0);
    top[i].setAttribute('fill', c);
    top[i].setAttribute('opacity', colour ? 1 : 0);
  };
  const allOff = () => glow.forEach((_, i) => light(i, ''));
  const handTo = (x, y) => (hand.style.transform = `translate(${x}px,${y}px)`);
  const tap = (i) => {
    const [x, y] = layout[i];
    ring.setAttribute('cx', x);
    ring.setAttribute('cy', y - 0.3);
    ring.classList.remove('go');
    void ring.getBBox();
    ring.classList.add('go');
    light(i, 'White');
  };

  (async () => {
    let last = -1,
      taps = 0;
    await wait(900);
    allOff();
    handTo(80, 140);
    while (playing()) {
      await wait(500);
      if (!playing()) break;
      let pod = rnd(n);
      if (n > 1) while (pod === last) pod = rnd(n);
      last = pod;
      light(pod, target);
      shuf([...Array(n).keys()].filter((i) => i !== pod))
        .slice(0, lit - 1)
        .forEach((i) => light(i, decoys[rnd(decoys.length)]));
      await wait(250);
      const [x, y] = layout[pod];
      handTo(x + 1, y + 12);
      await wait(800);
      if (!playing()) break;
      tap(pod);
      score.textContent = `${++taps} ✓`;
      await wait(160);
      allOff();
      handTo(x + 1, y + 22);
      if (taps >= FILM_TAPS) {
        cap.textContent = `${taps} in a row, nice! Only the ${target.toLowerCase()} ones.`;
        handTo(80, 140);
        await wait(2000);
        taps = 0;
        score.textContent = '';
        cap.textContent = capText;
      }
    }
  })();
}
