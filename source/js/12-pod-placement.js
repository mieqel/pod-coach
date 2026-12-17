/*
 * Which pod goes on which spot: the map, "Tap to place" and drag and drop.
 */

/* pod placement on the test map */
let selReal = null;
/* where each spot's pod is saved: per drill or test, and per number of players (2 players use their pods differently from 3) */
const pkey = (t) => t.id + (t.lanes > 1 ? ':p' + t.lanes : t.bplayers > 1 ? ':p' + t.bplayers : '');
const placeDel = (id) => {
  for (const k in S.place || {}) if (k === id || k.startsWith(id + ':p')) delete S.place[k];
};
const tsig = (t) => pkey(t) + '|' + t.layout.length;
function placeMap(t) {
  S.place = S.place || {};
  const key = pkey(t);
  let m = S.place[key];
  const n = t.layout.length;
  if (
    !Array.isArray(m) &&
    key !== t.id &&
    Array.isArray(S.place[t.id]) &&
    S.place[t.id].length === n
  )
    m = S.place[t.id].slice();
  if (!Array.isArray(m) || m.length !== n)
    m = Array.from({ length: n }, (_, i) => (i < S.podOrder.length ? i : -1));
  m = m.map((j) => (j < S.podOrder.length ? j : -1));
  S.place[pkey(t)] = m;
  return m;
}
const spotCol = (t, i) => {
  if (t.pc && t.pc[i]) return t.pc[i];
  const st = (t.steps || [])
    .map((a) => (Array.isArray(a) ? a : [a.p, a.c]))
    .find((a) => a[0] === i);
  return st ? st[1] : (t.colors || ['Cyan'])[0];
};
/* players who each get their own pods (multi-player find / plank lanes, multi-player beep) */
const plCount = (t) => (t.lanes > 1 ? t.lanes : t.bplayers > 1 ? t.bplayers : 0);
const plOf = (t, i) => (t.lanes > 1 ? Math.floor(i / t.lanePods) : i >> 1);
const plFirst = (t, k) => (t.lanes > 1 ? k * t.lanePods : 2 * k);
const plName = (k) =>
  client(S.sel[['client', 'client2', 'client3'][k]])?.name || 'Player ' + (k + 1);
const plKey = (t) => {
  const n = plCount(t);
  return n
    ? `<div class="plkey">${Array.from({ length: n }, (_, k) => `<span><i style="background:${COLORS[spotCol(t, plFirst(t, k))]}"></i>${esc(plName(k))}</span>`).join('')}</div>`
    : '';
};
/* Tap to place: the connected pods glow white; tap them in spot order (player 1's pods first) and each takes the next spot */
let TP = null;
function tpPrompt(t, i) {
  if (t.lanes > 1) {
    const m = t.lanePods,
      k = Math.floor(i / m),
      left = m - (i % m);
    return left === m
      ? `${plName(k)}: tap your ${m} pod${m > 1 ? 's' : ''}`
      : `${plName(k)}: ${left} more pod${left > 1 ? 's' : ''}`;
  }
  if (t.bplayers > 1) return `${plName(i >> 1)}: tap your ${i % 2 ? 'far' : 'start'} pod`;
  return `Tap the pod for spot ${i + 1}`;
}
function tpStart() {
  const t = placeT();
  if (!t || R) return;
  const live = S.podOrder.map((_, j) => j).filter((j) => podDev(j));
  if (!live.length) return toast('Connect your pods first.');
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume?.();
  } catch (e) {}
  idleOff();
  TP = { id: tsig(t), view: cur, n: Math.min(t.layout.length, live.length), order: [] };
  live.forEach((j) => {
    const d = podDev(j);
    d.lastK = null;
    btWrite(d, colorBytes(COLORS.White));
  });
  renderPlace();
  placeEl().scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function tpTap(j) {
  const t = placeT();
  if (!TP) return false;
  if (!t || tsig(t) !== TP.id || cur !== TP.view || R) {
    tpStop();
    return false;
  }
  const d = podDev(j);
  if (!d) return true;
  const at = TP.order.indexOf(j);
  if (at >= 0) {
    btWrite(d, colorBytes(COLORS[spotCol(t, at)]));
    toast(
      `That pod is already placed (${t.lanes > 1 || t.bplayers > 1 ? plName(plOf(t, at)) : 'spot ' + (at + 1)}). Tap a white one.`,
    );
    return true;
  }
  const i = TP.order.length;
  TP.order.push(j);
  btWrite(d, colorBytes(COLORS[spotCol(t, i)]));
  beep(990, 0.06);
  if (TP.order.length >= TP.n) {
    const map = Array.from({ length: t.layout.length }, (_, k) =>
        k < TP.order.length ? TP.order[k] : -1,
      ),
      done = TP.order.slice();
    S.place[pkey(t)] = map;
    save();
    TP = null;
    S.podOrder.forEach((_, q) => {
      const x = podDev(q);
      if (x && !done.includes(q)) btWrite(x, colorBytes(null));
    });
    idleT(
      () =>
        done.forEach((q) => {
          const x = podDev(q);
          if (x) btWrite(x, colorBytes(null));
        }),
      4000,
    );
    toast(
      plCount(t)
        ? "All set: each player's pods are saved. They glow their colour in the countdown."
        : 'All set: every pod is on its spot.',
    );
  }
  renderPlace();
  renderPodStrip();
  return true;
}
function tpStop() {
  if (!TP) return;
  TP = null;
  S.podOrder.forEach((_, j) => {
    const d = podDev(j);
    if (d) btWrite(d, colorBytes(null));
  });
  renderPlace();
}
function renderPlace() {
  const t = placeT(),
    el = placeEl();
  if (!t || !el) return;
  el.hidden = !S.podOrder.length;
  if (el.hidden) return;
  if (TP && (TP.id !== tsig(t) || TP.view !== cur)) {
    TP = null;
    S.podOrder.forEach((_, j) => {
      const d = podDev(j);
      if (d) btWrite(d, colorBytes(null));
    });
  }
  if (cur === 'test' && t.mode === 'duel') duelWarn(t);
  const what = cur === 'test' ? 'test' : 'drill';
  const m = S.podOrder.length,
    P = plCount(t),
    N = t.layout.length;
  const map = TP
    ? Array.from({ length: N }, (_, k) => (k < TP.order.length ? TP.order[k] : -1))
    : placeMap(t);
  const order = !P
    ? ''
    : t.bplayers > 1
      ? `tap each player's start pod and then their far pod, ${esc(plName(0))} first`
      : `tap ${esc(plName(0))}'s pods, then ${esc(plName(1))}'s${P > 2 ? `, then ${esc(plName(2))}'s` : ''}`;
  const help = !m
    ? 'Add your real pods in the Pods tab, then come back to place them. The map shows where each spot is.'
    : P
      ? `Each player needs their own pods. Press <b>Choose each player's pods</b>, then ${order}. Each pod lights up in its player's colour.`
      : "Press <b>Tap to place</b> and tap your real pods in the order of the spots (1, 2, 3…). Or drag each pod onto its spot. <b>Light them up</b> lights each pod in its spot's colour.";
  el.innerHTML = `<h3>Place your pods</h3>
  ${TP ? `<div class="tpbox" role="status"><b>${esc(tpPrompt(t, TP.order.length))}</b><small>${TP.order.length} of ${TP.n} placed · tap the white pods</small><button class="btn small" id="pl-tpx">Cancel</button></div>` : `<p class="muted">${help}</p>${m ? `<div class="row" style="gap:8px"><button class="btn small" id="pl-tap">${P ? "Choose each player's pods" : 'Tap to place'}</button><button class="btn small" id="pl-light">Light them up</button></div>` : ''}`}
  ${plKey(t)}
  <div class="pmap${TP ? ' tping' : ''}" id="pmap">${art(t)}${t.layout.map(([x, y], i) => `<button class="slot" data-slot="${i}" style="left:${x / 1.6}%;top:${y}%" aria-label="Spot ${i + 1}">${map[i] >= 0 ? `<span class="chipp" data-real="${map[i]}" style="--c:${COLORS[spotCol(t, i)]};--d:${podDev(map[i]) ? '#2ee66b' : '#666'}"><i></i>Pod ${map[i] + 1}</span>` : TP ? (i === TP.order.length ? '<span class="empty next">Tap a pod</span>' : '') : `<span class="empty">${m ? 'Drop a pod' : 'Spot ' + (i + 1)}</span>`}</button>`).join('')}</div>
  ${m ? `<div><b>Your pods</b> <span class="muted">· green dot = connected</span></div><div class="tray">${S.podOrder.map((_, j) => `<span class="chipp${map.includes(j) ? ' used' : ''}${selReal === j ? ' sel' : ''}" data-real="${j}" style="--d:${podDev(j) ? '#2ee66b' : '#666'}"><i></i>Pod ${j + 1}</span>`).join('')}</div><p class="note">The numbers under the pods on the map are the spots in the ${what}. Tap a spot to flash the pod you placed there.</p>` : ''}`;
  requestAnimationFrame(fitChips);
}

function fitChips() {
  const pe = placeEl(),
    pm = pe && pe.querySelector('.pmap');
  if (!pm || !pm.offsetWidth) return;
  const cs = [...pm.querySelectorAll('.slot .chipp')];
  const ov = () =>
    cs.some((a, i) => {
      const r = a.getBoundingClientRect();
      return cs.some((b, j) => {
        if (j <= i) return false;
        const q = b.getBoundingClientRect();
        return (
          r.left < q.right - 1 &&
          q.left < r.right - 1 &&
          r.top < q.bottom - 1 &&
          q.top < r.bottom - 1
        );
      });
    });
  if (!ov()) return;
  pm.classList.add('tight');
  cs.forEach((c) => {
    c.lastChild.textContent = 'P' + (+c.dataset.real + 1);
  });
  const n = pm.parentElement.querySelector('.note');
  if (n && !n.dataset.tight) {
    n.dataset.tight = 1;
    n.insertAdjacentHTML('afterbegin', '<b>P3</b> on the map = your Pod 3. ');
  }
}
function assign(j, i) {
  const t = placeT(),
    map = placeMap(t);
  const from = map.indexOf(j);
  if (i == null) {
    if (from >= 0) map[from] = -1;
  } else {
    const prev = map[i];
    map[i] = j;
    if (from >= 0 && from !== i) map[from] = prev;
  }
  S.place[pkey(t)] = map;
  save();
  selReal = null;
  renderPlace();
  renderPodStrip();
  if (i != null) {
    const d = podDev(j);
    if (d) flashDev(d, COLORS[spotCol(t, i)], 2);
  }
}
function flashSlot(j) {
  const t = (cur === 'test' || cur === 'drill') && placeT();
  if (!t) return;
  const i = placeMap(t).indexOf(j);
  const el = document.querySelector(`.slot[data-slot="${i}"]`);
  if (el) {
    el.classList.add('hl');
    setTimeout(() => el.classList.remove('hl'), 500);
  }
}
let drag = null;
['ts-place', 'dr-place'].forEach((id) =>
  $(id).addEventListener('pointerdown', (e) => {
    const c = e.target.closest('.chipp');
    if (!c || TP) return;
    e.preventDefault();
    drag = {
      j: +c.dataset.real,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      src: c,
      fromSlot: !!c.closest('.slot'),
    };
    c.setPointerCapture?.(e.pointerId);
  }),
);
['ts-place', 'dr-place'].forEach((id) =>
  $(id).addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      drag.g = drag.src.cloneNode(true);
      drag.g.classList.add('dragghost');
      document.body.appendChild(drag.g);
    }
    if (drag.g) {
      drag.g.style.left = e.clientX + 'px';
      drag.g.style.top = e.clientY + 'px';
      document.querySelectorAll('.slot.hl').forEach((s) => s.classList.remove('hl'));
      const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot');
      if (s) s.classList.add('hl');
    }
  }),
);
const endDrag = (e) => {
  if (!drag) return;
  const d = drag;
  drag = null;
  d.g?.remove();
  if (!d.moved) {
    if (d.fromSlot) {
      const i = +d.src.closest('.slot').dataset.slot;
      const dv = podDev(d.j);
      if (dv) flashDev(dv, COLORS[spotCol(placeT(), i)], 2);
      toast(`Pod ${d.j + 1} goes on spot ${i + 1}`);
    } else {
      selReal = selReal === d.j ? null : d.j;
      renderPlace();
      if (selReal != null) toast(`Now tap the spot for pod ${d.j + 1}`);
    }
    return;
  }
  const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot');
  if (s) assign(d.j, +s.dataset.slot);
  else if (d.fromSlot) assign(d.j, null);
  else renderPlace();
};
['ts-place', 'dr-place'].forEach((id) => {
  $(id).addEventListener('pointerup', endDrag);
  $(id).addEventListener('pointercancel', () => {
    drag?.g?.remove();
    drag = null;
  });
});
['ts-place', 'dr-place'].forEach((id) =>
  $(id).addEventListener('click', (e) => {
    const s = e.target.closest('.slot');
    if (e.target.id === 'pl-tap') return tpStart();
    if (e.target.id === 'pl-tpx') {
      tpStop();
      return toast('Cancelled. Nothing changed.');
    }
    if (TP) return;
    if (e.target.id === 'pl-light') {
      const t = placeT(),
        map = placeMap(t);
      let n = 0;
      idleOff();
      map.forEach((j, i) => {
        const d = podDev(j);
        if (d) {
          n++;
          btWrite(d, colorBytes(COLORS[spotCol(t, i)]));
          idleT(() => btWrite(d, colorBytes(null)), 8000);
        }
      });
      toast(
        n
          ? 'Each pod shows its spot colour for 8 seconds. Match it to the map.'
          : 'Connect your pods first.',
      );
      return;
    }
    if (s && selReal != null && !e.target.closest('.chipp')) {
      assign(selReal, +s.dataset.slot);
      return;
    }
    if (s && selReal != null) {
      assign(selReal, +s.dataset.slot);
    }
  }),
);
$('ts-client').onchange = (e) => {
  S.sel.client = e.target.value;
  save();
  renderPlace();
};
$('ts-players').onclick = (e) => {
  if (e.target.closest('[data-tpgo]')) return tpStart();
  const p = e.target.closest('[data-bpt]');
  if (p) {
    S.tbp = { ...(S.tbp || {}), [S.sel.test]: +p.dataset.bpt };
    save();
    renderTest();
    return;
  }
  const b = e.target.closest('[data-pl]');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  const id = b.dataset.pl,
    base = TESTS.find((x) => x.id === id);
  S.sel.test = id;
  S.pairSel = S.pairSel || {};
  const root = base.hide ? base.pair : id;
  S.pairSel[root] = id;
  save();
  renderTest();
  scrollTo(0, 0);
};
$('ts-client2').onchange = (e) => {
  S.sel.client2 = e.target.value;
  save();
  renderPlace();
};
$('ts-client3').onchange = (e) => {
  S.sel.client3 = e.target.value;
  save();
  renderPlace();
};
const runTest = (onHit) => {
  const t = test(S.sel.test);
  start(
    { ...t, name: t.name + (t.vkey ? ` (${t.vkey})` : '') },
    {
      onHit,
      client2: S.sel.client2 || '',
      client3: S.sel.client3 || '',
      testId: t.id,
      variant: t.vkey || '',
      map: S.podOrder.length ? placeMap(t) : null,
    },
  );
};
$('ts-now').onclick = () => quickThen(() => runTest(false));
$('ts-hit').onclick = () => quickThen(() => runTest(true));
function lightFor(d, col, ms = 2000) {
  btWrite(d, colorBytes(col));
  clearTimeout(d.lfT);
  d.lfT = setTimeout(() => {
    if (!R) btWrite(d, colorBytes(null));
  }, ms);
}
function pingSpot(el) {
  el.classList.add('ping');
  setTimeout(() => el.classList.remove('ping'), 900);
}
$('ts-art').addEventListener('click', (e) => {
  const el = e.target.closest('[data-spot]');
  if (!el || R || TP) return;
  const i = +el.dataset.spot,
    t = test(S.sel.test);
  pingSpot(el);
  if (!S.podOrder.length) return toast('Add your pods in the Pods tab first.');
  const j = placeMap(t)[i];
  if (j == null || j < 0)
    return toast(`No pod is placed on spot ${i + 1} yet. Drag one onto it in "Place your pods".`);
  const d = podDev(j);
  if (!d) return toast(`Spot ${i + 1} is your Pod ${j + 1}, but it isn't connected.`);
  lightFor(d, COLORS[spotCol(t, i)]);
  flashSlot(j);
  toast(`Spot ${i + 1}: your Pod ${j + 1} is lit`);
});
$('dr-hero').addEventListener('click', (e) => {
  const el = e.target.closest('[data-spot]');
  if (!el || R || TP) return;
  const i = +el.dataset.spot,
    s = sess(S.sel.session);
  pingSpot(el);
  const pt = drillPT(s),
    pm = placeMap(pt);
  if (!S.podOrder.length) return toast('Add your pods in the Pods tab first.');
  const j = pm[i];
  if (j == null || j < 0)
    return toast(`No pod is placed on spot ${i + 1} yet. Drag one onto it in "Place your pods".`);
  const d = podDev(j);
  if (!d) return toast(`Spot ${i + 1} is your Pod ${j + 1}, but it isn't connected.`);
  lightFor(d, COLORS[spotCol(pt, i)]);
  flashSlot(j);
  toast(j === i ? `Pod ${j + 1} is lit` : `Spot ${i + 1}: your Pod ${j + 1} is lit`);
});
$('ts-copy').onclick = () => {
  const t = normal(test(S.sel.test));
  delete t.layout;
  delete t.setup;
  delete t.obj;
  delete t.goals;
  delete t.pop;
  delete t.ground;
  const c = { ...t, id: uid(), name: t.name + ' (my version)' };
  S.sessions.push(c);
  S.sel.session = c.id;
  save();
  show('edit');
  toast('Saved to your drills. Change anything you like.');
};
