/*
 * Moving pictures: the drawing at the top of every drill and test page plays the game in a
 * short, calm loop. Pods light up the way they do in the real game (same colours, same
 * rules, colorblind mode included) and a hand or a runner shows what to do.
 * People who turn off motion on their phone keep the still drawing.
 */

const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
let filmRun = 0;

const stepList = (steps, L) =>
  (Array.isArray(steps) ? steps : [])
    .map((a) => (Array.isArray(a) ? { p: a[0], c: a[1] } : a))
    .filter((a) => a && L[a.p]);

/* Everything the film needs to know about a drill or a test. */
function filmPlan(x, isTest) {
  if (!isTest) x = cbFix(x);
  const L = isTest ? x.layout || [] : drillPT(x).layout,
    n = L.length,
    C = x.colors && x.colors.length ? x.colors : ['Green'],
    plan = {
      mode: x.mode,
      L,
      C,
      target: C[0],
      decoy: (x.dcolors || [x.dcolor || 'Red'])[0],
      perPod: x.cmode === 'pod' || x.mode === 'clearall',
      steps: stepList(x.steps, L),
      random: x.random > 0,
      timed: isTest ? x.kind === 'time' : x.mode === 'steps',
      memStart: Math.max(2, Math.min(n, x.memStart || 3)),
      lit: x.mode === 'find' ? litN(x, n) : 1,
      groups: [],
      colours: [],
    };
  const group = (P, per) => {
    for (let p = 0; p < P; p++)
      plan.groups.push(Array.from({ length: per }, (_, j) => p * per + j).filter((i) => i < n));
  };
  if (x.mode === 'beep') {
    const P = isTest ? x.bplayers || 1 : bpN(x);
    group(P, 2);
    plan.colours = plan.groups.map((g, p) =>
      P > 1 ? (isTest ? (x.pc && x.pc[g[0]]) || PCOL[p] : pcol(x, p)) : C[0],
    );
  } else if (x.mode === 'duel') {
    const by = {};
    L.forEach((_, i) => {
      const c = (x.pc && x.pc[i]) || 'Red';
      (by[c] = by[c] || []).push(i);
    });
    plan.colours = Object.keys(by);
    plan.groups = Object.values(by);
  } else if (x.mode === 'multi') {
    const P = Math.max(2, x.players || 2);
    for (let p = 0; p < P; p++) plan.groups.push(L.map((_, i) => i).filter((i) => i % P === p));
    plan.colours = plan.groups.map((_, p) => pcol(x, p));
  } else if (isTest && x.lanes > 1) {
    group(x.lanes, x.lanePods);
    plan.colours = lnCols(x).slice(0, x.lanes);
  } else if (!isTest && x.mode === 'find' && fpN(x) > 1) {
    const P = fpN(x);
    group(P, Math.floor(n / P));
    plan.lit = litN(x, Math.floor(n / P));
    plan.colours = lnCols(x).slice(0, P);
  } else group(1, n);
  return plan;
}

/* The still drawing with every pod dark, plus the layer the film moves. */
function filmPicture(spec, plan) {
  const L = plan.L,
    still = art({ ...spec, layout: L, dim: L.map((_, i) => i), mark: {}, emo: [], pc: {} });
  const fit = spec.cap ? ' transform="translate(8 -4) scale(.9)"' : '';
  let layer = `<g class="film" pointer-events="none"${fit}>`;
  L.forEach(([x, y]) => {
    layer +=
      `<ellipse class="fglow" cx="${x}" cy="${y + 1}" rx="15" ry="6" opacity="0"/>` +
      `<ellipse class="ftop" cx="${x}" cy="${y - 0.3}" rx="5.6" ry="2" opacity="0"/>`;
  });
  for (let k = 0; k < 3; k++)
    layer += '<ellipse class="fring" rx="5" ry="2" fill="none" stroke="#fff" stroke-width=".9"/>';
  for (let k = 0; k < 3; k++)
    layer +=
      '<text class="factor" font-size="13" text-anchor="middle" style="transform:translate(80px,160px)"></text>';
  layer +=
    '</g><text class="fscore" x="152" y="11" text-anchor="end" font-size="7" font-weight="800" fill="#fff" font-family="Archivo,sans-serif"></text>';
  return still.replace(/<\/svg>$/, layer + '</svg>');
}

/* The page shows the film when motion is OK, otherwise the usual still drawing. */
function drillFilm(s, id = 'f', tap = true) {
  const plan = filmPlan(s),
    spec = drillDecor({ layout: plan.L }, cbFix(s));
  spec.id = id + s.id;
  spec.ground = 'gym';
  spec.tap = tap;
  if (s.mode === 'steps' && !plan.random) spec.steps = plan.steps;
  return filmPicture(spec, plan);
}
function drillPicture(s) {
  return motionOK() ? drillFilm(s) : drillArt(s);
}
function testPicture(t) {
  return motionOK()
    ? filmPicture({ ...testDecor(t), tap: 1 }, filmPlan(t, true))
    : art({ ...testDecor(t), tap: 1 });
}

function playFilm(box, plan) {
  const run = ++filmRun,
    svg = box.querySelector('.film')?.ownerSVGElement;
  if (!svg || !motionOK()) return;
  const view = cur,
    L = plan.L,
    n = L.length,
    STOP = {};
  const playing = () => run === filmRun && svg.isConnected && cur === view;
  const wait = (ms) =>
    new Promise((ok, stop) => setTimeout(() => (playing() ? ok() : stop(STOP)), ms));
  const glow = [...svg.querySelectorAll('.fglow')],
    top = [...svg.querySelectorAll('.ftop')],
    rings = [...svg.querySelectorAll('.fring')],
    actors = [...svg.querySelectorAll('.factor')],
    score = svg.querySelector('.fscore'),
    cap = [...svg.querySelectorAll(':scope > text')].find((t) => !t.classList.contains('fscore')),
    capText = cap ? cap.textContent : '';

  const light = (i, colour, soft) => {
    const c = colour ? COLORS[colour] : 'none';
    glow[i].setAttribute('fill', c);
    glow[i].setAttribute('opacity', colour ? (soft ? 0.14 : 0.35) : 0);
    top[i].setAttribute('fill', c);
    top[i].setAttribute('opacity', colour ? (soft ? 0.45 : 1) : 0);
    top[i].classList.remove('blink');
  };
  const off = (i) => light(i, '');
  const allOff = () => L.forEach((_, i) => off(i));
  const say = (text) => cap && (cap.textContent = text || capText);
  const show = (text) => (score.textContent = text);
  /* one score per player, each next to a dot in that player's colour */
  const showPlayers = (counts) =>
    (score.innerHTML = counts
      .map((c, k) => `<tspan fill="${COLORS[plan.colours[k]] || '#fff'}">●</tspan> ${c}`)
      .join('   '));
  const colourOf = (i) => (plan.perPod ? plan.C[i % plan.C.length] : plan.target);
  const pick = (from, not) => {
    const ok = from.filter((i) => i !== not);
    return ok.length ? ok[rnd(ok.length)] : from[0];
  };

  /* a hand that taps pods, or a runner that runs to them */
  const actor = (k, glyph = HAND) => {
    const el = actors[k];
    el.textContent = glyph;
    const runner = glyph === RUN;
    const place = (x, y, ms) => {
      el.style.transitionDuration = ms + 'ms';
      el.style.transform = `translate(${x}px,${y}px)`;
    };
    return {
      to: (i, ms = 600) => {
        const [x, y] = L[i];
        place(runner ? x - 11 : x + 1, runner ? y + 4 : y + 12, ms);
        return wait(ms);
      },
      lift: (i) => {
        if (!runner) place(L[i][0] + 1, L[i][1] + 16, 200);
      },
      away: () => place(80, 160, 500),
      tap: (i) => {
        const ring = rings[k];
        ring.setAttribute('cx', L[i][0]);
        ring.setAttribute('cy', L[i][1] - 0.3);
        ring.classList.remove('go');
        void ring.getBBox();
        ring.classList.add('go');
        light(i, 'White');
      },
    };
  };

  /* one player taps the light in their own pods, again and again */
  async function tapLoop(k, pods, colour, beat, onHit) {
    const A = actor(k);
    let last = -1;
    for (;;) {
      await wait(beat);
      const i = pick(pods, last);
      last = i;
      light(i, colour || colourOf(i));
      await wait(200);
      await A.to(i, 550 + rnd(200));
      A.tap(i);
      onHit();
      await wait(150);
      off(i);
      A.lift(i);
    }
  }

  const scripts = {
    async random() {
      if (plan.groups.length > 1) return scripts.lanes();
      let hits = 0;
      await tapLoop(0, plan.groups[0], plan.target, 450, () => show(`${++hits} ✓`));
    },
    async lanes() {
      const hits = plan.groups.map(() => 0);
      await Promise.all(
        plan.groups.map((pods, k) =>
          tapLoop(k, pods, plan.target, 450 + k * 170, () => {
            hits[k]++;
            showPlayers(hits);
          }),
        ),
      );
    },
    async sequence() {
      if (plan.groups.length > 1) return scripts.lanes();
      const A = actor(0);
      let hits = 0;
      for (let k = 0; ; k = (k + 1) % n) {
        await wait(350);
        light(k, colourOf(k));
        await wait(200);
        await A.to(k, 550);
        A.tap(k);
        show(`${++hits} ✓`);
        await wait(150);
        off(k);
        A.lift(k);
      }
    },
    async home() {
      const A = actor(0, RUN);
      let hits = 0;
      for (let k = 0; ; k++) {
        const i = k % 2 ? pick(L.map((_, j) => j).slice(1)) : 0;
        await wait(300);
        light(i, colourOf(i));
        await A.to(i, 800);
        A.tap(i);
        show(`${++hits} ✓`);
        await wait(150);
        off(i);
      }
    },
    async clearall() {
      const A = actor(0);
      let clears = 0;
      for (;;) {
        await wait(500);
        L.forEach((_, i) => light(i, colourOf(i)));
        await wait(350);
        const order = L.map((_, i) => i).sort((a, b) => L[a][0] - L[b][0]);
        if (clears % 2) order.reverse();
        for (const i of order) {
          await A.to(i, 380);
          A.tap(i);
          await wait(120);
          off(i);
        }
        show(`${++clears} clear${clears > 1 ? 's' : ''} ✓`);
        A.away();
        await wait(500);
      }
    },
    async gonogo() {
      const A = actor(0);
      let right = 0,
        last = -1,
        lastNo = false;
      for (;;) {
        await wait(500);
        const no = !lastNo && Math.random() < 0.4,
          i = pick(L.map((_, j) => j), last);
        last = i;
        lastNo = no;
        if (no) {
          light(i, plan.decoy);
          if (S.cb) top[i].classList.add('blink');
          A.away();
          say(`✋ ${plan.decoy}: don't tap, it goes off by itself`);
          await wait(1500);
          off(i);
          show(`${++right} ✓`);
          await wait(300);
          say();
        } else {
          light(i, plan.target);
          await wait(200);
          await A.to(i, 550);
          A.tap(i);
          show(`${++right} ✓`);
          await wait(150);
          off(i);
          A.lift(i);
        }
      }
    },
    async find() {
      const decoys = Object.keys(COLORS).filter((c) => decoyOk(c, plan.target)),
        hits = plan.groups.map(() => 0);
      await Promise.all(
        plan.groups.map(async (pods, k) => {
          const A = actor(k);
          let last = -1;
          await wait(k * 260);
          for (;;) {
            await wait(500);
            const i = pick(pods, last);
            last = i;
            light(i, plan.target);
            shuf(pods.filter((j) => j !== i))
              .slice(0, plan.lit - 1)
              .forEach((j) => light(j, decoys[rnd(decoys.length)]));
            await wait(250);
            await A.to(i, 750 + rnd(150));
            A.tap(i);
            hits[k]++;
            plan.groups.length > 1 ? showPlayers(hits) : show(`${hits[0]} ✓`);
            await wait(160);
            pods.forEach(off);
            A.lift(i);
          }
        }),
      );
    },
    async memory() {
      const A = actor(0),
        pods = L.map((_, i) => i);
      for (let len = plan.memStart; ; len = len >= Math.min(n + 1, plan.memStart + 2) ? plan.memStart : len + 1) {
        const seq = [];
        while (seq.length < len) seq.push(pick(pods, seq[seq.length - 1]));
        A.away();
        say(`${EYES} Watch the lights…`);
        show(`${len} lights`);
        await wait(700);
        for (const i of seq) {
          light(i, colourOf(i));
          await wait(650);
          off(i);
          await wait(250);
        }
        say(`${HAND} Your turn: tap them in the same order`);
        pods.forEach((i) => light(i, colourOf(i), true));
        await wait(500);
        for (const i of seq) {
          await A.to(i, 600);
          A.tap(i);
          await wait(220);
          light(i, colourOf(i), true);
        }
        say(`✓ All ${len} right!`);
        await wait(1300);
        allOff();
        say();
      }
    },
    async multi() {
      const P = plan.groups.length,
        A = plan.groups.map((_, k) => actor(k)),
        wins = plan.groups.map(() => 0);
      for (;;) {
        await wait(600);
        const lit = plan.groups.map((pods) => pick(pods)),
          first = rnd(P);
        lit.forEach((i, k) => light(i, plan.colours[k]));
        await wait(200);
        await Promise.all(lit.map((i, k) => A[k].to(i, k === first ? 600 : 800)));
        A[first].tap(lit[first]);
        wins[first]++;
        showPlayers(wins);
        await wait(200);
        allOff();
        A.forEach((a, k) => a.lift(lit[k]));
      }
    },
    async duel() {
      const hits = plan.groups.map(() => 0);
      await Promise.all(
        plan.groups.map((pods, k) =>
          tapLoop(k, pods, plan.colours[k], 350 + k * 120, () => {
            hits[k]++;
            showPlayers(hits);
          }),
        ),
      );
    },
    async steps() {
      if (plan.random || !plan.steps.length) {
        const A = actor(0);
        let hits = 0;
        for (let last = -1; ; ) {
          await wait(300);
          const i = pick(L.map((_, j) => j), last);
          last = i;
          light(i, plan.target);
          await A.to(i, 500);
          A.tap(i);
          show(`${++hits} ✓`);
          await wait(150);
          off(i);
          A.lift(i);
        }
      }
      const R = actor(0, RUN),
        first = plan.steps[0].p;
      for (;;) {
        say();
        show('⏱ 0.0 s');
        await R.to(first, 500);
        await wait(700);
        const t0 = Date.now(),
          clock = setInterval(() => {
            if (!playing()) return clearInterval(clock);
            show(`⏱ ${((Date.now() - t0) / 1000).toFixed(1)} s`);
          }, 100);
        let at = first;
        try {
          for (const { p, c } of plan.steps) {
            light(p, c || plan.target);
            const d = Math.hypot(L[p][0] - L[at][0], L[p][1] - L[at][1]);
            await R.to(p, Math.max(300, Math.min(1100, d * 12)));
            R.tap(p);
            at = p;
            await wait(150);
            off(p);
          }
        } finally {
          clearInterval(clock);
        }
        say(`✓ Done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
        await wait(2000);
      }
    },
    async beep() {
      const runners = plan.groups.map((_, k) => actor(k, RUN));
      for (;;) {
        await Promise.all(runners.map((r, k) => r.to(plan.groups[k][0], 400)));
        for (let level = 1; level <= 3; level++) {
          show(`Level ${level}`);
          const pace = 1300 - level * 220;
          for (let shuttle = 1; shuttle <= 3; shuttle++) {
            const end = shuttle % 2;
            await wait(250);
            const lit = plan.groups.map((g) => g[end] ?? g[0]);
            lit.forEach((i, k) => light(i, plan.colours[k] || plan.target));
            await Promise.all(runners.map((r, k) => r.to(lit[k], pace)));
            lit.forEach((i, k) => runners[k].tap(i));
            await wait(150);
            lit.forEach(off);
          }
        }
        say(`${RUN} Each level is a bit faster`);
        await wait(1600);
        say();
      }
    },
  };

  const script = scripts[plan.mode] || scripts.random;
  (async () => {
    await wait(300);
    await script();
  })().catch((e) => {
    if (e !== STOP) console.warn('film', e);
  });
}

/*
 * Films in the drill and test lists: on a computer, the card under the mouse plays; on a
 * phone, the card in the middle of the screen plays while you scroll. One card at a time.
 */
const canHover = () => matchMedia('(hover: hover)').matches;
const tallArt = (svg) =>
  svg
    .replace('viewBox="0 0 160 100"', 'viewBox="0 -36 160 136"')
    .replace(/<rect width="160" height="100"/g, '<rect y="-36" width="160" height="136"');
let playingCard = null;

function playCard(card) {
  if (!motionOK() || (playingCard && playingCard.card === card)) return;
  const still = card.querySelector('svg');
  if (!still) return;
  let film, plan;
  if (card.dataset.id) {
    const s = sess(card.dataset.id);
    if (!s) return;
    plan = filmPlan(s);
    film = tallArt(drillFilm(s, 'h', false));
  } else if (card.dataset.t) {
    const t = test(card.dataset.t);
    if (!t) return;
    plan = filmPlan(t, true);
    film = filmPicture({ ...testDecor(t), id: 'h' + t.id }, plan);
  } else return;
  stopCard();
  playingCard = { card, still: still.outerHTML };
  still.outerHTML = film;
  playFilm(card, plan);
}
function stopCard() {
  if (!playingCard) return;
  const { card, still } = playingCard;
  playingCard = null;
  filmRun++;
  const svg = card.querySelector('svg');
  if (svg && card.isConnected) svg.outerHTML = still;
}

document.addEventListener(
  'mouseenter',
  (e) => {
    if (e.target instanceof Element && e.target.matches('.tcard') && canHover()) playCard(e.target);
  },
  true,
);
document.addEventListener(
  'mouseleave',
  (e) => {
    if (playingCard && e.target === playingCard.card && canHover()) stopCard();
  },
  true,
);

/* phones: watch which cards cross the middle of the screen */
const midCards = new Set();
const cardWatch =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          for (const e of entries) e.isIntersecting ? midCards.add(e.target) : midCards.delete(e.target);
          if (canHover()) return;
          const mid = innerHeight / 2,
            dist = (c) => {
              const r = c.getBoundingClientRect();
              return Math.abs(r.top + r.height / 2 - mid);
            },
            best = [...midCards].filter((c) => c.isConnected).sort((a, b) => dist(a) - dist(b))[0];
          if (best) playCard(best);
          else stopCard();
        },
        { rootMargin: '-35% 0px -35% 0px' },
      )
    : null;
function watchCards(grid) {
  if (!cardWatch) return;
  cardWatch.disconnect();
  midCards.clear();
  if (playingCard && !playingCard.card.isConnected) playingCard = null;
  grid.querySelectorAll('.tcard').forEach((c) => cardWatch.observe(c));
}
