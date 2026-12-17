/*
 * Loading and saving everything (drills, clients, results) in this browser,
 * colorblind helpers, favourites and the little pop-up messages.
 */

let S;
try {
  S = JSON.parse(localStorage.getItem('podcoach') || 'null');
} catch (e) {
  S = null;
}
if (!S)
  S = window.claude?.hot?.data?.sessions
    ? window.claude.hot.data
    : JSON.parse(JSON.stringify(SAMPLE));
if (typeof S !== 'object' || Array.isArray(S)) S = {};
for (const [k, v] of Object.entries(SAMPLE))
  if (S[k] == null || Array.isArray(v) !== Array.isArray(S[k]) || typeof v !== typeof S[k])
    S[k] = JSON.parse(JSON.stringify(v));
if (S.sel) for (const k in SAMPLE.sel) if (S.sel[k] === undefined) S.sel[k] = SAMPLE.sel[k];
S.sessions = S.sessions.filter((s) => s && typeof s === 'object' && s.id);
if (!S.v2) {
  S.v2 = 1;
  for (const x of EXTRA)
    if (!S.sessions.some((y) => y.id === x.id)) S.sessions.push(JSON.parse(JSON.stringify(x)));
}
if (!Array.isArray(S.podOrder)) S.podOrder = [];
if (!S.v3) {
  S.v3 = 1;
  S.sound = true;
  S.voice = false;
}
S.sessions.forEach(heal);
S.v6 = 1;
if (S.cb == null) S.cb = false;
if (!S.v8) {
  S.v8 = 1;
  for (const x of S.sessions)
    if (x.mode === 'beep' && (x.dist == null || x.dist === 20)) x.dist = 10;
}
if (!S.v7) {
  S.v7 = 1;
  S.fav = S.fav || { d: [], t: [] };
  const e9 = S.sessions.find((y) => y.id === 's9'),
    i8 = S.sessions.findIndex((y) => y.id === 's8'),
    d8 = EXTRA.find((e) => e.id === 's8');
  if (i8 >= 0) {
    const o = S.sessions[i8];
    S.sessions[i8] = {
      ...o,
      ...JSON.parse(JSON.stringify(d8)),
      ...(e9
        ? {
            pods: e9.pods,
            memStart: e9.memStart,
            memAssist: e9.memAssist,
            memFail: e9.memFail || 'same',
            dmin: e9.dmin,
            dmax: e9.dmax,
            cmode: e9.cmode,
            colors: e9.colors,
            rounds: e9.rounds,
            work: e9.work,
            rest: e9.rest,
            ready: e9.ready,
          }
        : {}),
      id: 's8',
      name: o.name,
    };
  } else if (e9) {
    Object.assign(e9, { id: 's8', name: 'Memory pattern' });
  }
  S.sessions = S.sessions.filter((y) => y.id !== 's9');
  if (S.sel.session === 's9') S.sel.session = 's8';
  for (const h of S.history || [])
    if (h.session === 'Memory · easy (seniors)') {
      h.session = 'Memory pattern';
      h.level = h.level || 'easy';
    }
}
if (!S.v5) {
  S.v5 = 1;
  for (const h of S.history || [])
    if (h.session === 'Box reaction · 2 players') h.session = 'Box reaction test · 2 players';
  if (S.sel.test === 't-box2') {
    S.pairSel = { ...(S.pairSel || {}), 't-box': 't-box2' };
  }
}
if (!S.v4) {
  S.v4 = 1;
  const f = S.sessions.find((x) => x.id === 's5');
  if (f && f.lit === 3) f.lit = 0;
}
for (const s of S.sessions) for (const k in DEF) if (s[k] == null) s[k] = DEF[k];
for (const s of S.sessions) {
  if (!Array.isArray(s.colors) || !s.colors.length) s.colors = [s.color];
  if (!s.cmode) s.cmode = 'one';
  if (!Array.isArray(s.dcolors) || !s.dcolors.length) s.dcolors = [s.dcolor];
  if (!Array.isArray(s.pcolors)) s.pcolors = PCOL.slice();
  s.color = s.colors[0];
}
const CMODES = {
  random: 'Random',
  cycle: 'In order',
  pod: 'One per pod',
  round: 'Change each round',
};
const PRESETS = {
  'All colours': Object.keys(COLORS),
  Warm: ['Red', 'Orange', 'Yellow', 'Magenta'],
  Cool: ['Blue', 'Cyan', 'Green'],
  'Traffic light': ['Green', 'Yellow', 'Red'],
};
const beepLay = (n) =>
  n <= 1
    ? [
        [24, 74],
        [136, 74],
      ]
    : Array.from({ length: n }, (_, k) => {
        const y = 60 + (k - (n - 1) / 2) * 23;
        return [
          [24, y],
          [136, y],
        ];
      }).flat();
const fpN = (s) => (s && s.mode === 'find' ? Math.max(1, Math.min(3, s.fplayers | 0 || 1)) : 1);
const fpFix = (s) => {
  const n = fpN(s);
  if (n > 1) {
    s.pods = Math.min(12, Math.max(2 * n, s.pods - (s.pods % n)));
    if (s.lit >= s.pods / n) s.lit = 0;
  }
  return s;
};
const bpN = (s) => (s.mode === 'beep' ? Math.max(1, Math.min(3, s.bplayers | 0 || 1)) : 1);
const plNames = (s, ids) => {
  const nm = ids.map((id, p) => client(id)?.name || pcol(s, p));
  const o = nm.slice();
  return o.map((x, p) =>
    o.filter((y) => y === x).length > 1 && x !== pcol(s, p)
      ? x + ' (' + pcol(s, p).toLowerCase() + ')'
      : x,
  );
};
const BPCOL = ['Blue', 'Green', 'Yellow'];
/* colorblind mode: no red+green together, and a second cue (blinking) for don't-tap lights */
const CONF = [
  ['Red', 'Green'],
  ['Red', 'Orange'],
  ['Green', 'Orange'],
  ['Green', 'Yellow'],
  ['Orange', 'Yellow'],
  ['Blue', 'Magenta'],
  ['Cyan', 'White'],
  ['Red', 'Magenta'],
];
const confus = (a, b) =>
  a === b || CONF.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
/* colours that look alike on the real pods (cyan reads as green to many older eyes): never a decoy for each other in Find */
const LOOK = [
  ['Green', 'Cyan'],
  ['Blue', 'Cyan'],
  ['Red', 'Orange'],
  ['Orange', 'Yellow'],
  ['White', 'Cyan'],
];
const decoyOk = (c, tc) =>
  c !== tc &&
  c !== 'White' &&
  !LOOK.some(([x, y]) => (x === c && y === tc) || (x === tc && y === c)) &&
  !(S.cb && confus(c, tc));
function cbFix(s) {
  if (!S.cb || !s || s.cbx) return s;
  const used = new Set(
    [
      ...(s.colors || []),
      ...(s.dcolors || []),
      ...(Array.isArray(s.steps) ? s.steps.map((x) => (Array.isArray(x) ? x[1] : x && x.c)) : []),
    ].filter(Boolean),
  );
  const M = { Green: 'Blue', Red: 'Orange' };
  if (used.has('Green') && used.has('Blue')) M.Blue = 'Cyan';
  if (used.has('Red') && used.has('Orange')) M.Orange = 'Yellow';
  if (M.Orange === 'Yellow' && used.has('Yellow')) M.Yellow = 'White';
  const f = (c) => M[c] || c,
    x = { ...s };
  if (x.colors) x.colors = [...new Set(x.colors.map(f))];
  if (x.dcolors) x.dcolors = x.dcolors.map(f);
  if (x.color) x.color = f(x.color);
  if (x.dcolor) x.dcolor = f(x.dcolor);
  if (Array.isArray(x.steps))
    x.steps = x.steps.map((t) =>
      Array.isArray(t) ? [t[0], f(t[1])] : t && { ...t, c: t.c && f(t.c) },
    );
  x.pcolors = ['Blue', 'Orange', 'White', 'Yellow'];
  x.cbx = 1;
  return x;
}
const pcol = (s, p) =>
  s && s.mode === 'beep'
    ? (S && S.cb ? ['Blue', 'Orange', 'White'] : BPCOL)[p] || PCOL[p]
    : (s.pcolors || PCOL)[p] || PCOL[p];
/* each player's own colour in multi-player lanes (find, plank): shown while you place the pods and during the countdown, never the colour to hit */
const lnCols = (s) => {
  const T = (s && s.colors) || [],
    out = [];
  for (const c of S.cb
    ? ['Yellow', 'White', 'Magenta', 'Blue', 'Cyan', 'Orange']
    : ['Blue', 'Yellow', 'White', 'Magenta', 'Cyan', 'Orange', 'Red']) {
    if (T.includes(c) || out.some((a) => confus(a, c))) continue;
    out.push(c);
  }
  return out;
};
const lnPc = (s, n, m) => {
  const C = lnCols(s),
    pc = {};
  for (let i = 0; i < n * m; i++) pc[i] = C[Math.floor(i / m)];
  return pc;
};
S.sel = S.sel || {};
let saveT = 0;
const saveNow = () => {
  clearTimeout(saveT);
  saveT = 0;
  try {
    localStorage.setItem('podcoach', JSON.stringify(S));
  } catch (e) {}
};
const save = () => {
  clearTimeout(saveT);
  saveT = setTimeout(saveNow, 300);
};
addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveNow();
});
window.claude?.hot?.snapshot?.(() => S);
const sess = (id) => S.sessions.find((s) => s.id === id);
const isFav = (k, id) => !!(S.fav && S.fav[k] && S.fav[k].includes(id));
function toggleFav(k, id) {
  S.fav = S.fav || { d: [], t: [] };
  S.fav[k] = S.fav[k] || [];
  const on = !S.fav[k].includes(id);
  S.fav[k] = on ? [...S.fav[k], id] : S.fav[k].filter((x) => x !== id);
  save();
  toast(on ? "Added to favourites: it's at the top now" : 'Removed from favourites');
  return on;
}
const favFirst = (k, list, id = (x) => x.id) => [
  ...list.filter((x) => isFav(k, id(x))),
  ...list.filter((x) => !isFav(k, id(x))),
];
const client = (id) => S.clients.find((c) => c.id === id);

/* toast with undo */
let undoFn = null,
  toastT;
function toast(msg, undo) {
  $('toast-t').textContent = msg;
  undoFn = undo;
  $('toast-b').hidden = !undo;
  $('toast').hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => ($('toast').hidden = true), undo ? 6000 : 4500);
}
$('toast-b').onclick = () => {
  undoFn && undoFn();
  $('toast').hidden = true;
};
