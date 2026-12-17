/*
 * Colours, drill types, the built-in drills and the fitness tests (plain data).
 */

const COLORS = {
  Red: '#ff3b3b',
  Green: '#2ee66b',
  Blue: '#2f8bff',
  Yellow: '#ffd23a',
  Cyan: '#26e0ff',
  Magenta: '#ff3fd2',
  Orange: '#ff8a1f',
  White: '#ffffff',
};
const MODES = {
  steps: 'Step sequence',
  beep: 'Beep test (levels)',
  random: 'Random reaction',
  sequence: 'Sequence',
  home: 'Home base',
  clearall: 'Clear all',
  gonogo: 'Go / No-go',
  find: 'Find the colour',
  memory: 'Memory pattern',
  multi: 'Players compete',
};
const CAT = {
  steps: 'Agility',
  beep: 'Stamina',
  random: 'Reaction',
  sequence: 'Footwork',
  home: 'Footwork',
  clearall: 'Speed',
  gonogo: 'Decision',
  find: 'Decision',
  memory: 'Memory',
  multi: 'Compete',
};
const MCOL = {
  steps: '#4f7dff',
  beep: '#ff5a6a',
  random: '#26e0ff',
  sequence: '#ffd23a',
  home: '#ff8a1f',
  clearall: '#ff3fd2',
  gonogo: '#2ee66b',
  find: '#7dff9e',
  memory: '#b38bff',
  multi: '#ff3b3b',
  duel: '#ff3b3b',
};
const PCOL = ['Red', 'Blue', 'Green', 'Yellow'];
const HELP = {
  steps:
    'Pods light in the exact order you set, each in its own colour. The clock runs until the last step is hit, with a time for every step.',
  beep: 'Shuttle runs between 2 pods. A pod lights at the start of each shuttle; hit it before the next lights. Each level is faster. Ends after a set number of misses in a row.',
  random: 'One pod lights at random. Hit it as fast as you can.',
  sequence: 'Pods light in order 1, 2, 3… Good for footwork patterns.',
  home: 'Alternates between pod 1 (home) and a random other pod. Great for shuttle runs.',
  clearall:
    'Every pod lights at once. Turn them all off as fast as possible; each full clear counts as one hit.',
  gonogo: 'Hit the target colour only. Leave the other colour alone; it goes off by itself.',
  find: 'Several pods light in different colours. Hit only the target colour; the rest are decoys.',
  memory:
    'Pods flash a pattern, then the client taps it back in order. The pattern grows by one each time.',
  multi:
    'Each player has a colour and their own pod lights at the same time. First to hit theirs scores.',
};
const $ = (id) => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fmt = (s) => {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const ms = (v) => (v == null || isNaN(v) ? '–' : Math.round(v) + '');
const secs = (v) => {
  v = +(v / 1000).toFixed(2);
  return v + ' s';
};
const DEF = {
  steps: null,
  random: 0,
  dist: 10,
  strike: 2,
  startLevel: 1,
  pods: 4,
  rounds: 3,
  work: 30,
  rest: 30,
  ready: 3,
  dmin: 500,
  dmax: 1500,
  timeout: 2000,
  color: 'Blue',
  dcolor: 'Red',
  dpct: 30,
  endHits: 0,
  players: 2,
  bplayers: 1,
  fplayers: 1,
  lit: 0,
  memStart: 3,
};
const litN = (s, n) => (s.lit > 0 ? Math.min(Math.max(2, s.lit), n) : n);
const EXTRA = [
  {
    id: 's5',
    name: 'Find the green',
    mode: 'find',
    pods: 4,
    lit: 0,
    rounds: 3,
    work: 30,
    rest: 30,
    dmin: 400,
    dmax: 1200,
    timeout: 2500,
    color: 'Green',
    dcolor: 'Red',
    dpct: 30,
    endHits: 0,
  },
  {
    id: 's6',
    name: 'Home base shuttle',
    mode: 'home',
    pods: 4,
    rounds: 4,
    work: 30,
    rest: 30,
    dmin: 0,
    dmax: 300,
    timeout: 0,
    color: 'Cyan',
    dcolor: 'Red',
    dpct: 30,
    endHits: 0,
  },
  {
    id: 's7',
    name: 'Two-player race',
    mode: 'multi',
    pods: 4,
    players: 2,
    rounds: 3,
    work: 30,
    rest: 30,
    dmin: 300,
    dmax: 900,
    timeout: 3000,
    color: 'Red',
    dcolor: 'Red',
    dpct: 30,
    endHits: 0,
  },
  {
    id: 's8',
    name: 'Memory pattern',
    mode: 'memory',
    pods: 3,
    memStart: 2,
    memAssist: true,
    memFail: 'same',
    rounds: 2,
    work: 90,
    rest: 60,
    ready: 5,
    colors: ['Red', 'Blue', 'Green', 'Yellow', 'Cyan', 'Magenta', 'Orange', 'White'],
    cmode: 'pod',
    dmin: 1400,
    dmax: 1400,
    timeout: 0,
    color: 'Yellow',
    dcolor: 'Red',
    dpct: 30,
    endHits: 0,
  },
];
const SAMPLE = {
  sessions: [
    {
      id: 's1',
      name: 'Reaction warm-up',
      mode: 'random',
      pods: 4,
      rounds: 3,
      work: 30,
      rest: 20,
      dmin: 300,
      dmax: 1200,
      timeout: 2000,
      color: 'Cyan',
      dcolor: 'Red',
      dpct: 30,
    },
    {
      id: 's2',
      name: 'Go / No-go decisions',
      mode: 'gonogo',
      pods: 6,
      rounds: 4,
      work: 40,
      rest: 30,
      dmin: 500,
      dmax: 1500,
      timeout: 1500,
      color: 'Green',
      dcolor: 'Red',
      dpct: 35,
    },
    {
      id: 's3',
      name: 'Footwork square',
      mode: 'sequence',
      pods: 4,
      rounds: 3,
      work: 45,
      rest: 30,
      dmin: 0,
      dmax: 0,
      timeout: 0,
      color: 'Yellow',
      dcolor: 'Red',
      dpct: 30,
    },
    {
      id: 's4',
      name: 'Clear-all sprints',
      mode: 'clearall',
      pods: 6,
      rounds: 5,
      work: 20,
      rest: 40,
      dmin: 800,
      dmax: 1500,
      timeout: 0,
      color: 'Magenta',
      dcolor: 'Red',
      dpct: 30,
    },
    ...EXTRA,
  ],
  clients: [
    { id: 'c1', name: 'Jordan (sample)' },
    { id: 'c2', name: 'Priya (sample)' },
  ],
  history: [
    {
      client: 'c1',
      session: 'Reaction warm-up',
      date: '2026-11-16',
      hits: 61,
      miss: 6,
      err: 0,
      avg: 742,
      best: 488,
    },
    {
      client: 'c1',
      session: 'Reaction warm-up',
      date: '2026-11-23',
      hits: 66,
      miss: 4,
      err: 0,
      avg: 701,
      best: 470,
    },
    {
      client: 'c1',
      session: 'Reaction warm-up',
      date: '2026-11-30',
      hits: 70,
      miss: 3,
      err: 0,
      avg: 668,
      best: 452,
    },
    {
      client: 'c1',
      session: 'Go / No-go decisions',
      date: '2026-11-30',
      hits: 58,
      miss: 5,
      err: 4,
      avg: 812,
      best: 560,
    },
    {
      client: 'c2',
      session: 'Footwork square',
      date: '2026-11-25',
      hits: 88,
      miss: 0,
      err: 0,
      avg: 910,
      best: 702,
    },
    {
      client: 'c2',
      session: 'Footwork square',
      date: '2026-12-02',
      hits: 95,
      miss: 0,
      err: 0,
      avg: 861,
      best: 676,
    },
  ],
  sel: { session: 's1', client: 'c1', view: 'c1' },
};
const TESTS = [
  {
    id: 't-agility',
    name: 'Agility T-test',
    kind: 'time',
    ground: 'field',
    pop: 1,
    mode: 'steps',
    pods: 4,
    ready: 3,
    layout: [
      [80, 86],
      [80, 50],
      [28, 50],
      [132, 50],
    ],
    steps: [
      [0, 'Blue'],
      [1, 'Red'],
      [2, 'Magenta'],
      [3, 'Yellow'],
      [1, 'Red'],
      [0, 'Green'],
    ],
    setup:
      'Place 4 pods in a T: pod 1 at the base, pod 2 straight ahead at the middle of the top bar, pods 3 and 4 to its left and right. Start beside pod 1.',
    dtext: 'Base to top: 10 yd (9.14 m). Middle to each side: 5 yd (4.57 m).',
    obj: 'Sprint forward, shuffle left, shuffle right across, shuffle back to the middle, then backpedal to the start. Measures acceleration, deceleration and change of direction, with a time for every leg.',
    goals: ['Agility', 'Power', 'Speed'],
  },
  {
    id: 't-beep',
    name: 'Beep test',
    kind: 'level',
    ground: 'track',
    mode: 'beep',
    pods: 2,
    dist: 10,
    strike: 2,
    startLevel: 1,
    ready: 5,
    colors: ['Cyan'],
    layout: [
      [24, 74],
      [136, 74],
    ],
    setup:
      'Place 2 pods 10 m apart on a flat surface. Start at pod 1. More players? Each player gets their own 2 pods, side by side in lanes.',
    dtext:
      '10 m between the pods. The pace is set for 10 m. (The official beep test uses 20 m, so the VO2 max is a rough guide.)',
    obj: 'Shuttle runs that get faster every level. At each beep the pod at the other end lights: run to it and hit it. It turns red: stay there. Blinking red means get ready; when the far pod lights, go. (Lights show every signal, so it works without hearing the beeps.) Two misses in a row ends the test. Gives your level and an estimated VO2 max.',
    goals: ['Stamina', 'VO2 max', 'Test'],
  },
  {
    id: 't-505',
    name: '5-10-5 pro agility',
    kind: 'time',
    ground: 'track',
    mode: 'steps',
    pods: 3,
    ready: 3,
    layout: [
      [28, 74],
      [80, 74],
      [132, 74],
    ],
    steps: [
      [1, 'Blue'],
      [0, 'Red'],
      [2, 'Magenta'],
      [1, 'Green'],
    ],
    setup: 'Place 3 pods in a straight line. Start at the middle pod (pod 2).',
    dtext: '5 yd (4.57 m) between each pod.',
    obj: 'Sprint 5 yd to one side, 10 yd across to the other, then 5 yd back through the middle. A standard test of lateral speed and change of direction.',
    goals: ['Agility', 'Speed'],
  },
  {
    id: 't-4x10',
    name: '4 × 10 m shuttle',
    kind: 'time',
    ground: 'track',
    mode: 'steps',
    pods: 2,
    ready: 3,
    layout: [
      [26, 74],
      [134, 74],
    ],
    steps: [
      [0, 'Blue'],
      [1, 'Red'],
      [0, 'Red'],
      [1, 'Red'],
      [0, 'Green'],
    ],
    setup: 'Place 2 pods 10 m apart. Start at pod 1.',
    dtext: '10 m between the pods; 4 runs, 40 m in total.',
    obj: 'Four fast runs with three turns. Measures speed and agility over short, repeated efforts.',
    goals: ['Speed', 'Agility'],
  },
  {
    id: 't-star',
    name: 'Star agility test',
    kind: 'time',
    ground: 'field',
    mode: 'steps',
    pods: 5,
    ready: 3,
    layout: [
      [80, 68],
      [80, 46],
      [132, 68],
      [80, 88],
      [28, 68],
    ],
    steps: [
      [0, 'Blue'],
      [1, 'Red'],
      [0, 'Cyan'],
      [2, 'Red'],
      [0, 'Cyan'],
      [3, 'Red'],
      [0, 'Cyan'],
      [4, 'Red'],
      [0, 'Green'],
    ],
    setup:
      'Place pod 1 in the middle and pods 2 to 5 around it like a plus sign. Start at the middle.',
    dtext: 'Middle to each outer pod: 5 m.',
    obj: 'Run out to each outer pod and back to the middle, in order. Tests multi-directional speed and turning.',
    goals: ['Agility', 'Footwork'],
  },
  {
    id: 't-box',
    name: 'Box reaction test',
    pair: 't-box2',
    kind: 'time',
    ground: 'gym',
    mode: 'steps',
    random: 20,
    pods: 4,
    ready: 3,
    colors: ['Cyan'],
    layout: [
      [56, 58],
      [104, 58],
      [56, 84],
      [104, 84],
    ],
    setup: "Place 4 pods in a square within arm's reach, on a table, the floor or a wall.",
    dtext: 'About 60–80 cm apart.',
    obj: '20 pods light one at a time in random order. Hit each as fast as you can; your score is the total time. Want to race someone? Pick 2 players below.',
    goals: ['Reaction', 'Hand speed'],
  },
  {
    id: 't-box2',
    name: 'Box reaction test · 2 players',
    pair: 't-box',
    hide: 1,
    kind: 'time',
    ground: 'gym',
    mode: 'duel',
    random: 20,
    pods: 6,
    players: 2,
    ready: 3,
    colors: ['Red'],
    pc: { 0: 'Red', 1: 'Red', 2: 'Red', 3: 'Blue', 4: 'Blue', 5: 'Blue' },
    layout: [
      [22, 60],
      [58, 60],
      [40, 86],
      [102, 60],
      [138, 60],
      [120, 86],
    ],
    setup:
      "Two players side by side. Each gets 3 pods in a triangle within arm's reach: pods 1–3 are player 1 (red), pods 4–6 are player 2 (blue).",
    dtext: "About 60–80 cm between a player's pods. Keep the 2 triangles at least a step apart.",
    obj: 'Both players race through the same 20 lights, in the same order, on their own 3 pods. Fastest total time wins.',
    goals: ['Reaction', 'Hand speed', 'Competition'],
  },
  {
    id: 't-react30',
    name: '30-second reaction test',
    kind: 'hits',
    ground: 'gym',
    mode: 'random',
    pods: 6,
    work: 30,
    rounds: 1,
    timeout: 0,
    dmin: 0,
    dmax: 0,
    ready: 3,
    colors: ['Cyan'],
    layout: [
      [28, 82],
      [44, 62],
      [66, 52],
      [94, 52],
      [116, 62],
      [132, 82],
    ],
    setup: 'Place 6 pods in a half circle around the athlete, 1 to 2 steps away.',
    dtext: '1–2 steps from the centre.',
    obj: 'Pods light at random, one at a time. Hit as many as you can in 30 seconds.',
    goals: ['Reaction', 'Footwork'],
  },
  {
    id: 't-plank',
    name: 'Plank and reach test',
    kind: 'hits',
    ground: 'gym',
    mode: 'sequence',
    pods: 2,
    work: 30,
    rounds: 1,
    timeout: 0,
    dmin: 0,
    dmax: 0,
    ready: 5,
    colors: ['Green'],
    layout: [
      [52, 78],
      [108, 78],
    ],
    setup: 'Hold a high plank. Place 2 pods just beyond reach, one in front of each hand.',
    dtext: 'About shoulder width plus 20 cm apart.',
    obj: 'For 30 seconds, tap the lit pod while holding a solid plank. Score is total hits.',
    goals: ['Core', 'Stability'],
  },
  {
    id: 't-decide',
    name: 'Decision test',
    kind: 'hits',
    ground: 'gym',
    mode: 'gonogo',
    pods: 4,
    work: 30,
    rounds: 1,
    timeout: 1500,
    dmin: 300,
    dmax: 900,
    dpct: 35,
    ready: 3,
    colors: ['Green'],
    dcolors: ['Red'],
    layout: [
      [56, 58],
      [104, 58],
      [56, 84],
      [104, 84],
    ],
    setup: 'Place 4 pods in a square, 1 to 2 steps apart.',
    dtext: '1–2 steps apart.',
    obj: 'Hit green, leave red alone. Score is green hits; wrong hits are counted.',
    goals: ['Decisions', 'Reaction'],
  },
];
const heal = (s) => {
  if (!s) return s;
  if (!Array.isArray(s.colors) || !s.colors.length) s.colors = [s.color || 'Blue'];
  if (!s.cmode) s.cmode = 'one';
  if (!Array.isArray(s.dcolors) || !s.dcolors.length)
    s.dcolors = [Object.keys(COLORS).find((c) => !s.colors.includes(c)) || 'Red'];
  if (!Array.isArray(s.pcolors)) s.pcolors = PCOL.slice();
  return s;
};
const normal = (t) => {
  const s = {
    ...DEF,
    rounds: 1,
    rest: 30,
    timeout: 0,
    dmin: 0,
    dmax: 0,
    cmode: 'one',
    dcolors: ['Red'],
    pcolors: PCOL.slice(),
    ...JSON.parse(JSON.stringify(t)),
  };
  if (Array.isArray(s.steps) && Array.isArray(s.steps[0]))
    s.steps = s.steps.map(([p, c]) => ({ p, c }));
  s.colors = s.colors || [s.steps?.[0]?.c || 'Cyan'];
  s.color = s.colors[0];
  return s;
};
/* test difficulty options */
const TOPT = { 't-plank': 1, 't-react30': 1, 't-decide': 1 };
const SPEEDS = {
  std: ['Standard'],
  hit: ['Until hit', 0, 0, 0],
  slow: ['Slow', 2000, 500, 800],
  med: ['Medium', 1200, 250, 400],
  fast: ['Fast', 700, 100, 150],
  random: ['Random', 1100, 100, 1500],
};
const TLV = {
  't-decide': {
    easy: ['Easy', 'slow · fewer reds', { timeout: 2500, dmin: 800, dmax: 1500, dpct: 20 }],
    medium: ['Medium', 'the standard test'],
    hard: [
      'Hard',
      'fast · 2 colours to avoid',
      { timeout: 900, dmin: 200, dmax: 500, dpct: 45, decoy2: 1 },
    ],
  },
  't-plank': {
    easy: ['Easy', 'a short pause between lights', { dmin: 1000, dmax: 1000 }],
    medium: ['Medium', 'the standard test'],
    hard: [
      'Hard',
      '1.2 s per light · avoid red',
      { timeout: 1200, dmin: 150, dmax: 300, gonogo: 25 },
    ],
  },
};
const MULTI = { 't-plank': 1 };
const laneLay = (n, m) =>
  Array.from({ length: n }, (_, k) => {
    const y = n > 1 ? 60 + (k - (n - 1) / 2) * 23 : 78;
    return Array.from({ length: m }, (_, j) => [
      m > 1 ? Math.round(m === 2 ? 52 + 56 * j : 28 + (104 * j) / (m - 1)) : 80,
      y,
    ]);
  }).flat();
const topDef = (t) => ({
  ...(TLV[t.id] ? { lvl: 'medium' } : {}),
  pods: t.pods,
  speed: 'std',
  order: t.mode === 'sequence' ? 'alt' : 'rand',
  rule: t.mode === 'gonogo' ? 'avoid' : 'all',
  hit: t.colors[0],
  avoid: (t.dcolors || ['Red'])[0],
  work: t.work,
});
function arcLay(n) {
  if (n < 2) return [[80, 70]];
  return Array.from({ length: n }, (_, k) => {
    const f = k / (n - 1);
    return [Math.round(22 + 116 * f), Math.round(84 - 34 * Math.sin(Math.PI * f))];
  });
}
function applyOpt(t) {
  const o = TOPT[t.id] && S && S.topt && S.topt[t.id];
  if (!o) return t;
  const d = topDef(t),
    x = { ...t, colors: [o.hit], work: o.work, pods: o.pods };
  if (o.pods !== t.pods) x.layout = arcLay(o.pods);
  if (o.rule === 'avoid') {
    x.mode = 'gonogo';
    x.dcolors = [o.avoid];
    x.dpct = t.dpct || 35;
  } else {
    x.mode = o.order === 'alt' ? 'sequence' : 'random';
    delete x.dcolors;
  }
  const L = TLV[t.id] && TLV[t.id][o.lvl] && TLV[t.id][o.lvl][2];
  if (L) {
    const { decoy2, gonogo, ...v } = L;
    Object.assign(x, v);
    if (gonogo && x.mode !== 'gonogo') {
      x.mode = 'gonogo';
      x.dcolors = [o.avoid];
      x.dpct = gonogo;
    }
    if (decoy2 && x.dcolors) {
      const e = ['Yellow', 'Cyan', 'Blue', 'Orange'].find((c) => c !== o.hit && c !== o.avoid);
      x.dcolors = [o.avoid, e];
    }
  }
  if (o.speed !== 'std') {
    const v = SPEEDS[o.speed];
    x.timeout = v[1];
    x.dmin = v[2];
    x.dmax = v[3];
  }
  const diff = [];
  if (L) diff.push(TLV[t.id][o.lvl][0]);
  if (o.pods !== d.pods) diff.push(o.pods + ' pods');
  if (o.speed !== 'std') diff.push(SPEEDS[o.speed][0]);
  if (o.rule !== d.rule || o.hit !== d.hit || o.avoid !== d.avoid)
    diff.push(o.rule === 'avoid' ? `${o.hit}, avoid ${o.avoid}` : `${o.hit} lights`);
  if (o.rule === 'all' && o.order !== d.order)
    diff.push(o.order === 'alt' ? 'in turn' : 'random order');
  if (o.work !== d.work) diff.push(o.work + ' s');
  x.vkey = diff.join(' · ');
  x.vlabel = x.vkey;
  return x;
}
const test = (id) => {
  let t = TESTS.find((t) => t.id === id);
  t = t && applyOpt(t);
  const n = t && t.mode === 'beep' ? Math.max(1, Math.min(3, (S.tbp || {})[id] | 0 || 1)) : 1;
  if (n > 1) {
    const pc = {};
    for (let i = 0; i < 2 * n; i++) pc[i] = BPCOL[i >> 1];
    t = { ...t, bplayers: n, pods: 2 * n, layout: beepLay(n), pc };
  }
  const ln = t && MULTI[id] ? Math.max(1, Math.min(3, (S.tbp || {})[id] | 0 || 1)) : 1;
  if (ln > 1) {
    const m = t.pods;
    t = { ...t, lanes: ln, lanePods: m, pods: m * ln, layout: laneLay(ln, m) };
  }
  if (t && S.cb) {
    t = cbFix(t);
    if (t.pc) {
      const M = { Red: 'Orange', Green: 'Blue' };
      t.pc = Object.fromEntries(Object.entries(t.pc).map(([k, v]) => [k, M[v] || v]));
    }
  }
  if (t && t.lanes > 1) t = { ...t, pc: lnPc(t, t.lanes, t.lanePods) };
  return t;
};
