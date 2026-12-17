/*
 * The drills list, the drill page and the settings.
 */

function mini(s, big) {
  const n = Math.min(s.pods, big ? 12 : 6),
    cs = s.colors || [s.color],
    many = cs.length > 1 && s.cmode !== 'one',
    col = (j) => COLORS[cs[many ? j % cs.length : 0]],
    c = col(0),
    d = COLORS[(s.dcolors || [s.dcolor])[0]] || COLORS.Red,
    L = {};
  const set = (i, col, cls, t) => {
    if (i < n) L[i] = { col, cls, t };
  };
  switch (s.mode) {
    case 'random':
      set(Math.min(2, n - 1), c);
      if (many) set(0, col(1), 'dim');
      break;
    case 'sequence':
      set(0, c, '', 1);
      set(1, col(1), 'dim', 2);
      break;
    case 'home':
      set(0, c, '', 'H');
      set(n - 1, c, 'dim');
      break;
    case 'clearall':
      for (let i = 0; i < n; i++) set(i, col(i));
      break;
    case 'gonogo':
      set(0, c);
      set(Math.min(2, n - 1), d);
      break;
    case 'find':
      set(0, c);
      set(1, COLORS.Orange);
      set(3, COLORS.Blue);
      break;
    case 'memory':
      set(2, c, '', 1);
      set(0, col(1), '', 2);
      set(1, col(2), '', 3);
      break;
    case 'steps':
      (s.steps || []).slice(0, 4).forEach((x, k) => {
        if (!L[x.p]) set(x.p, COLORS[x.c || cs[0]], '', k + 1);
      });
      if (s.random) (set(0, c), set(2, col(1), 'dim'));
      break;
    case 'beep':
      set(0, c, 'dim');
      set(Math.min(1, n - 1), c);
      break;
    case 'multi':
      for (let p = 0; p < (s.players || 2); p++) set((p * 2) % n, COLORS[pcol(s, p)]);
      break;
  }
  return `<div class="mini${big ? ' big' : ''}">${Array.from({ length: n }, (_, i) => {
    const x = L[i];
    return `<i class="${x ? 'on ' + (x.cls || '') : ''}"${x ? ` style="--c:${x.col}"` : ''}>${x && x.t != null ? x.t : ''}</i>`;
  }).join('')}</div>`;
}
const total = (s) => (s.ready ?? 3) + s.rounds * s.work + (s.rounds - 1) * s.rest;
let cat = 'All';
function renderHome() {
  const cats = ['All', ...new Set(Object.values(CAT))].filter(
    (c) => c === 'All' || S.sessions.some((s) => CAT[s.mode] === c),
  );
  if (!cats.includes(cat)) cat = 'All';
  $('cats').innerHTML = cats
    .map((c) => `<button class="chip" data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`)
    .join('');
  const list = favFirst(
    'd',
    S.sessions.filter((s) => cat === 'All' || CAT[s.mode] === cat),
  );
  $('d-grid').innerHTML =
    list
      .map(
        (s) =>
          `<button class="tcard dcard${isFav('d', s.id) ? ' faved' : ''}" data-id="${esc(s.id)}" style="--m:${MCOL[s.mode]}">${cardArt(s)}<span class="fav" role="button" data-fav="${esc(s.id)}" aria-label="${isFav('d', s.id) ? 'Remove from' : 'Add to'} favourites" aria-pressed="${isFav('d', s.id)}">${HEART}</span><span class="tx"><span class="tag">${CAT[s.mode]}</span><h3>${esc(s.name)}</h3><span class="kind">${MODES[s.mode]} · ${s.mode === 'steps' || s.mode === 'beep' ? s.pods + ' pods' : `${s.pods} pods · ${s.rounds} × ${s.work} s`}</span></span></button>`,
      )
      .join('') || '<p class="muted">No drills here yet.</p>';
  watchCards($('d-grid'));
}
$('cats').onclick = (e) => {
  const b = e.target.closest('[data-cat]');
  if (b) {
    cat = b.dataset.cat;
    renderHome();
  }
};
$('d-grid').onclick = (e) => {
  const f = e.target.closest('[data-fav]');
  if (f) {
    e.stopPropagation();
    if (toggleFav('d', f.dataset.fav)) scrollTo({ top: 0, behavior: 'smooth' });
    renderHome();
    return;
  }
  const b = e.target.closest('[data-id]');
  if (b) {
    S.sel.session = b.dataset.id;
    save();
    show('drill');
  }
};
$('d-new').onclick = () => {
  edPick = true;
  const s = heal({ id: uid(), name: 'New drill', mode: 'random', ...DEF });
  S.sessions.push(s);
  S.sel.session = s.id;
  save();
  show('edit');
};

/* ---------- Drill setup ---------- */
const sumChips = (s) =>
  s.mode === 'steps'
    ? [
        `${s.pods} pods`,
        `${s.random > 0 ? s.random : (s.steps || []).length} steps`,
        `${s.rounds} run${s.rounds > 1 ? 's' : ''}`,
      ]
    : s.mode === 'beep'
      ? [
          `${bpN(s) > 1 ? bpN(s) + ' players' : s.pods + ' pods'}`,
          `${s.dist || 10} m shuttles`,
          `from level ${s.startLevel || 1}`,
        ]
      : [`${s.pods} pods`, `${s.rounds} × ${s.work} s`, `${fmt(total(s))} total`];
function lightText(s) {
  return s.mode === 'memory' ? 'shows pattern' : s.timeout > 0 ? secs(s.timeout) : 'until hit';
}
function renderDrill() {
  const s = sess(S.sel.session);
  if (!s) return show('home');
  $('dr-hero').style.setProperty('--m', MCOL[s.mode]);
  $('dr-hero').innerHTML =
    `<div class="dart">${drillPicture(s)}</div><div class="dtx"><span class="tag">${CAT[s.mode]} · ${MODES[s.mode]}</span><h2>${esc(s.name)}</h2><p>${HELP[s.mode]}</p><div class="sumrow">${sumChips(
      s,
    )
      .map((x) => `<span>${x}</span>`)
      .join(
        '',
      )}</div>${S.podOrder.length ? '<p class="muted taphint">Tap a pod in the picture to light up that real pod.</p>' : ''}</div>`;
  playFilm($('dr-hero'), filmPlan(s));
  $('dr-how').innerHTML = `<ol>${howTo(s)
    .map((x) => `<li>${esc(x)}</li>`)
    .join(
      '',
    )}</ol><div class="row muted" style="gap:6px;margin-top:10px">Colours: ${(s.mode === 'multi' ? s.pcolors.slice(0, s.players || 2) : s.colors).map((c) => `<span class="dot" style="background:${COLORS[c]};margin:0" title="${c}"></span>`).join('')}${s.mode !== 'multi' && s.colors.length > 1 ? ' · ' + CMODES[s.cmode === 'one' ? 'random' : s.cmode].toLowerCase() : ''}${
    s.mode === 'gonogo'
      ? ` · avoid ${s.dcolors
          .filter((c) => !s.colors.includes(c))
          .map(
            (c) =>
              `<span class="dot" style="background:${COLORS[c]};margin:0" title="${c}"></span>`,
          )
          .join('')}`
      : ''
  }</div>`;
  const f = [
    ['Pods', s.pods],
    ['Rounds', `${s.rounds} × ${s.work} s`],
    ['Rest', s.rest + ' s'],
    [s.mode === 'clearall' ? 'Time to clear' : 'Light stays on', lightText(s)],
    [
      'Gap between lights',
      s.dmax
        ? s.dmin === s.dmax
          ? secs(s.dmin)
          : `${+(s.dmin / 1000).toFixed(1)}–${secs(s.dmax)}`
        : 'none',
    ],
    ['Total time', fmt(total(s))],
  ];
  if (s.mode === 'multi') f[3] = ['Players', s.players];
  if (s.mode === 'steps')
    f.splice(
      0,
      6,
      ['Pods', s.pods],
      ['Steps', s.random > 0 ? s.random + ' random' : (s.steps || []).length],
      ['Runs', s.rounds],
      ['Rest', s.rest + ' s'],
      ['Countdown', (s.ready ?? 3) + ' s'],
      ['Score', 'total time'],
    );
  if (s.mode === 'beep')
    f.splice(
      0,
      6,
      ['Pods', s.pods],
      ['Distance', (s.dist || 10) + ' m'],
      ['Start level', s.startLevel || 1],
      ['Ends after', (s.strike || 2) + ' misses'],
      ['Levels', '21'],
      ['Score', 'level'],
    );
  if (s.endHits > 0) f[5] = ['Round ends at', s.endHits + ' hits'];
  $('dr-facts').innerHTML = f
    .map(([a, b]) => `<div class="fact"><small>${a}</small><b>${b}</b></div>`)
    .join('');
  $('run-client').innerHTML =
    '<option value="">No client (don\'t save)</option>' +
    S.clients.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  $('run-client').value = client(S.sel.client) ? S.sel.client : '';
  cbNote('dr-cbnote');
  $('go-hit').hidden = s.mode !== 'steps';
  const lv = $('dr-level');
  lv.hidden = !['memory', 'beep', 'find'].includes(s.mode);
  $('run-client-l').textContent =
    bpN(s) > 1
      ? `Player 1 (${pcol(s, 0).toLowerCase()}): who's running?`
      : fpN(s) > 1
        ? `Player 1 (${lnCols(cbFix(s))[0].toLowerCase()} pods): who's playing?`
        : "Who's training?";
  if (s.mode === 'find') {
    lv.innerHTML = fpPanel(s, S.podOrder.length);
    lv.querySelectorAll('[data-bpc]').forEach((x) => {
      const v = S.sel[['client', 'client2', 'client3'][+x.dataset.bpc]];
      x.value = client(v) ? v : '';
    });
  }
  if (s.mode === 'beep') {
    lv.innerHTML = bpPanel(s, S.podOrder.length);
    lv.querySelectorAll('[data-bpc]').forEach((x) => {
      const v = S.sel[['client', 'client2', 'client3'][+x.dataset.bpc]];
      x.value = client(v) ? v : '';
    });
  }
  if (s.mode === 'memory') {
    const cur = memLevel(s);
    lv.innerHTML = `<b>Level</b><div class="seg lv3">${['easy', 'medium', 'hard'].map((k) => `<button type="button" data-lv="${k}" aria-pressed="${cur === k}">${MPRE[k][0]}<small>${MSUB[k]}</small></button>`).join('')}</div><p class="note">${cur ? (cur === 'expert' ? 'Expert level (set in Edit drill).' : 'Changing the level changes this drill for next time too.') : 'Custom settings. Pick a level to reset them.'}</p>`;
  }
  $('run-client').closest('.panel').hidden = bpN(s) > 1 || fpN(s) > 1;
  $('dr-fav').innerHTML = HEART + (isFav('d', s.id) ? 'Favourite' : 'Add to favourites');
  $('dr-fav').setAttribute('aria-pressed', isFav('d', s.id));
  $('dr-fav').setAttribute(
    'aria-label',
    isFav('d', s.id) ? 'Remove from favourites' : 'Add to favourites',
  );
  renderPodStrip();
  renderPlace();
}
const setBp = (s, k) => {
  s.bplayers = k;
  if (k > 1) s.pods = 2 * k;
  else if (s.pods > 2) s.pods = 2;
  save();
};
$('dr-level').onchange = (e) => {
  const k = e.target.dataset.bpc;
  if (k == null) return;
  S.sel[['client', 'client2', 'client3'][+k]] = e.target.value;
  save();
  renderPlace();
};
$('dr-level').onclick = (e) => {
  if (e.target.closest('[data-tpgo]')) return tpStart();
  const f = e.target.closest('[data-fpl]');
  if (f) {
    const s = sess(S.sel.session);
    setFp(s, +f.dataset.fpl);
    renderDrill();
    return;
  }
  const p = e.target.closest('[data-bpl]');
  if (p) {
    const s = sess(S.sel.session);
    setBp(s, +p.dataset.bpl);
    renderDrill();
    return;
  }
  const b = e.target.closest('[data-lv]');
  if (!b) return;
  const s = sess(S.sel.session);
  memSet(s, 'mpreset', b.dataset.lv);
  save();
  renderDrill();
  toast(`Level: ${MPRE[b.dataset.lv][0]}`);
};
$('go-hit').onclick = () => quickThen(() => start(null, { onHit: true }));
$('run-client').onchange = (e) => {
  S.sel.client = e.target.value;
  save();
};
const CBTXT =
  'Colorblind mode is on: green shows as blue and red as orange. Lights you must not tap blink. Change it in Settings.';
function cbNote(id) {
  const el = $(id);
  if (!el) return;
  el.hidden = !S.cb;
  el.textContent = CBTXT;
}
const cbToggle = () => {
  S.cb = !S.cb;
  save();
  toast(S.cb ? 'Colorblind mode on (for all games)' : 'Colorblind mode off');
  if (cur === 'test') renderTest();
  else renderDrill();
};
function drillAct(a) {
  const s = sess(S.sel.session);
  if (!s) return;
  if (a === 'fav') {
    toggleFav('d', s.id);
    renderDrill();
    return;
  }
  if (a === 'edit') {
    edMore = false;
    show('edit');
  }
  if (a === 'dup') {
    const n = $('ed-name');
    if (n && cur === 'edit') s.name = n.value.trim() || s.name;
    edPick = false;
    const c = { ...JSON.parse(JSON.stringify(s)), id: uid(), name: s.name + ' copy' };
    S.sessions.push(c);
    S.sel.session = c.id;
    save();
    show('edit');
    toast('Copy made. Change what you like.');
  }
  if (a === 'del') {
    const n = $('ed-name');
    if (n && cur === 'edit') s.name = n.value.trim() || s.name;
    edPick = false;
    const idx = S.sessions.indexOf(s);
    S.sessions.splice(idx, 1);
    save();
    show('home');
    toast(`Deleted "${s.name}"`, () => {
      S.sessions.splice(idx, 0, s);
      save();
      renderHome();
    });
  }
}
['v-drill', 'v-edit'].forEach((id) =>
  $(id).addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b) drillAct(b.dataset.act);
  }),
);
/* Settings: training sounds and colorblind mode, for every drill and test */
function renderSettings() {
  $('set-tg')
    .querySelectorAll('[data-pf]')
    .forEach((b) => b.setAttribute('aria-pressed', !!S[b.dataset.pf]));
}
$('set-tg').onclick = (e) => {
  const b = e.target.closest('[data-pf]');
  if (!b) return;
  const k = b.dataset.pf;
  S[k] = !S[k];
  save();
  renderSettings();
  if (k === 'voice' && S.voice) say('Voice coach on');
  if (k === 'cb') toast(S.cb ? 'Colorblind mode on (for all games)' : 'Colorblind mode off');
};
