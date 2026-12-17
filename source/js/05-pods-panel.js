/*
 * The Pods page, the pod panel on each drill, and "Find my pods".
 */

function flashCard(i) {
  for (const el of [$('pc-' + i), $('ps-' + i)])
    if (el) {
      el.classList.remove('tap');
      void el.offsetWidth;
      el.classList.add('tap');
      setTimeout(() => el.classList.remove('tap'), 600);
    }
}
$('bt-connect').onclick = () => btConnect();
$('bt-anydev').onclick = () => btConnect(true);
$('bt-all').onclick = () => connectAll(false);
$('bt-alloff').onclick = () => S.podOrder.forEach((_, i) => podOff(i));
$('bt-ident').onclick = () => {
  const on = S.podOrder.map((_, i) => i).filter((i) => podDev(i));
  if (!on.length) return toast('No pods are connected yet.');
  on.forEach((i, k) =>
    setTimeout(() => {
      const d = podDev(i);
      if (d) {
        btWrite(d, colorBytes(COLORS.Cyan));
        flashCard(i);
        btStatus(`This is pod ${i + 1}`, true);
        setTimeout(() => btWrite(d, colorBytes(null)), 1100);
      }
      if (k === on.length - 1) setTimeout(() => btStatus(''), 1300);
    }, k * 1400),
  );
};
$('bt-forget').onclick = () => {
  for (const d of DEVS.values()) {
    d.userDis = true;
    try {
      d.device.gatt.disconnect();
    } catch (e) {}
  }
  S.podOrder = [];
  save();
  refreshPods();
  blog('pod list cleared');
  toast('Pod list cleared. Add your pods again.');
};
function refreshPods() {
  renderPodsList();
  renderPodStrip();
  renderPill();
  if (cur === 'test' && !R && !drag) renderPlace();
}
function renderPodsList(askMfr) {
  if ($('v-pods').hidden && !askMfr && !pendingDev) {
    return;
  }
  const n = S.podOrder.length,
    on = podCount();
  $('pods-sum').textContent = n ? `${on} of ${n} connected` : '';
  let h = S.podOrder
    .map((id, i) => {
      const d = DEVS.get(id),
        c = !!podDev(i),
        b = busy.has(id);
      return `<div class="podcard" id="pc-${i}"><div class="podnum ${b ? 'busy' : c ? 'on' : ''}">${i + 1}</div>
      <div class="row" style="justify-content:space-between"><div><b>Pod ${i + 1}</b><div class="muted">${b ? 'Connecting…' : c ? 'Connected' + (d.bat != null ? ` · battery ${d.bat}%` : '') : 'Off'}</div>${c ? `<div class="muted" id="tn-${i}" style="color:var(--act)">${d.tapN ? d.tapN + (d.tapN === 1 ? ' tap' : ' taps') + ' received' : ''}</div>` : ''}${c && d.bat != null ? `<div class="batt"><i style="width:${d.bat}%;${d.bat < 20 ? 'background:var(--bad)' : ''}"></i></div>` : ''}</div>
      ${b ? '' : c ? `<button class="btn small" data-dis="${i}">Turn off</button>` : `<button class="btn small go" data-con="${i}">Connect</button>`}</div>
      <div class="row" style="grid-column:2;gap:6px">${c ? `<button class="btn small" data-test="${i}">Flash</button>` : ''}${i > 0 ? `<button class="btn small ghost" data-up="${i}">Move up</button>` : ''}${!c && !b ? `<button class="btn small ghost" data-forget="${i}">Remove</button>` : ''}</div></div>`;
    })
    .join('');
  if (pendingDev || askMfr)
    h += `<div class="panel stack"><b>One more step for this pod</b><span class="muted">Chrome couldn't read the pod's broadcast. Reason: ${esc(mfrWhy || 'unknown')}. Make sure the pod is on and not connected to another app, then try again. Or paste its manufacturer data from nRF Connect, copied fresh:</span><input type="text" id="mfr-in" placeholder="e.g. 0x5A01DEADBEEF"><button class="btn go small" id="mfr-go">Connect with this</button></div>`;
  if (on)
    h =
      `<div class="panel muted" style="font-size:15px"><b style="color:var(--ink)">Tap test:</b> tap any connected pod. If the app gets the tap, the pod flashes green and its count below goes up. No flash = the tap didn't reach the phone.</div>` +
      h;
  $('bt-list').innerHTML =
    h ||
    '<div class="panel muted">No pods yet. Switch one on and press + Add a pod. After that, Connect all brings them all back in one go.</div>';
}
$('bt-list').onclick = (e) => {
  const t = e.target.dataset;
  if (t.test != null) {
    const d = podDev(+t.test);
    if (d) flashDev(d, COLORS.Green, 2);
  }
  if (t.dis != null) podOff(+t.dis);
  if (t.con != null) podOn(+t.con);
  if (t.forget != null) {
    const i = +t.forget,
      id = S.podOrder[i];
    S.podOrder.splice(i, 1);
    save();
    refreshPods();
    toast(`Pod ${i + 1} removed`, () => {
      S.podOrder.splice(i, 0, id);
      save();
      refreshPods();
    });
  }
  if (t.up != null) {
    const i = +t.up;
    [S.podOrder[i - 1], S.podOrder[i]] = [S.podOrder[i], S.podOrder[i - 1]];
    save();
    refreshPods();
    flashCard(i - 1);
  }
  if (e.target.id === 'mfr-go' && pendingDev) {
    const b = fromHex($('mfr-in').value);
    if (b.length < 5) return btStatus('That needs at least 5 bytes of hex.');
    const d = pendingDev;
    d._once = b;
    pendingDev = null;
    renderPodsList();
    enqueue(() => btSetup(d));
  }
};
function renderPods() {
  btCheck();
  renderPodsList();
  renderTune();
}
let tuneT;
function lightAll(name, ms = 1500) {
  const on = S.podOrder.map((_, i) => podDev(i)).filter(Boolean);
  if (!on.length) {
    toast('Connect a pod to see the colour on it.');
    return;
  }
  clearTimeout(tuneT);
  on.forEach((d) => btWrite(d, colorBytes(COLORS[name])));
  tuneT = setTimeout(() => on.forEach((d) => btWrite(d, colorBytes(null))), ms);
}
const hex2 = (v) => v.toString(16).padStart(2, '0');
function renderTune() {
  const b = $('tune-body');
  b.innerHTML =
    `<p class="muted">Light your pods in each colour to check them. If one looks off, drag its red, green and blue sliders; the connected pods show the change as you drag.</p>
  <div class="field"><div><b>Pod brightness</b><small>Lower saves battery</small></div>${stepper('bright', S.bright ?? 100, 10, 100, 10, '%')}</div>
  <div class="row"><button class="btn small" id="tune-all">Show all colours</button><button class="btn small ghost" id="tune-reset">Reset to default</button></div>` +
    Object.keys(LED)
      .map((n) => {
        const [r, g, bb] = ledRGB(n);
        return `<div class="tune"><span class="sw" style="background:#${hex2(r)}${hex2(g)}${hex2(bb)}"></span><div class="sl"><b>${n}${S.led?.[n] ? ' <span class="muted">(adjusted)</span>' : ''}</b>${['Red', 'Green', 'Blue'].map((c, k) => `<input type="range" min="0" max="255" value="${[r, g, bb][k]}" data-n="${n}" data-c="${k}" aria-label="${n} ${c.toLowerCase()} amount" style="accent-color:${['#ff3b3b', '#2ee66b', '#2f8bff'][k]}">`).join('')}</div><button class="btn small" data-show="${n}">Show</button></div>`;
      })
      .join('');
}
$('tune-body').addEventListener('input', (e) => {
  const t = e.target;
  if (t.type !== 'range') return;
  const n = t.dataset.n;
  S.led = S.led || {};
  const v = ledRGB(n).slice();
  v[+t.dataset.c] = +t.value;
  S.led[n] = v;
  save();
  t.closest('.tune').querySelector('.sw').style.background = '#' + v.map(hex2).join('');
  lightAll(n, 2000);
});
$('tune-body').addEventListener('change', (e) => {
  if (e.target.type === 'range') renderTune();
});
$('tune-body').addEventListener('click', (e) => {
  const t = e.target;
  if (t.dataset.show) lightAll(t.dataset.show);
  if (t.id === 'tune-reset') {
    const old = S.led,
      ob = S.bright;
    S.led = {};
    S.bright = 100;
    save();
    renderTune();
    toast('Colours reset', () => {
      S.led = old;
      S.bright = ob;
      save();
      renderTune();
    });
  }
  if (t.id === 'tune-all')
    Object.keys(LED).forEach((n, k) =>
      setTimeout(() => {
        lightAll(n, 1000);
        btStatus('Showing ' + n, true);
        if (k === 7) setTimeout(() => btStatus(''), 1100);
      }, k * 1100),
    );
  const b = t.closest('[data-d]');
  if (b) {
    const st = b.closest('.step');
    setBright((S.bright ?? 100) + +b.dataset.d * 10);
  }
});
$('tune-body').addEventListener('change', (e) => {
  const st = e.target.closest('.step');
  if (st && e.target.tagName === 'INPUT' && e.target.type !== 'range')
    setBright(parseFloat(e.target.value) || 100);
});
function setBright(v) {
  S.bright = Math.max(10, Math.min(100, Math.round(v / 10) * 10));
  save();
  renderTune();
  lightAll('White', 1200);
}
const stripSess = () => (cur === 'test' ? test(S.sel.test) : sess(S.sel.session));
function needSet() {
  const s = stripSess();
  if (!s) return [];
  const m = S.podOrder.length;
  if (cur === 'test' && s.layout) return placeMap(s).filter((j) => j >= 0 && j < m);
  if (cur === 'drill' && m) return placeMap(drillPT(s)).filter((j) => j >= 0 && j < m);
  return Array.from({ length: Math.min(s.pods, m) }, (_, i) => i);
}
const setReady = (set) => set.length > 0 && set.every((i) => podDev(i));
function matchSet(set, quiet) {
  if (R) return opQ;
  const m = S.podOrder.length;
  for (let i = 0; i < m; i++) if (!set.includes(i)) podOff(i);
  for (const i of set) podOn(i);
  return enqueue(() => {
    const n = set.filter((i) => podDev(i)).length;
    if (!quiet)
      toast(
        n === set.length
          ? `✓ ${n} pod${n === 1 ? '' : 's'} ready for this training.`
          : `${n} of ${set.length} pods connected. Check the others are switched on.`,
      );
  });
}
const canBT = () => !window.claude && !!navigator.bluetooth?.getDevices;
function quickThen(fn) {
  const set = needSet();
  if (!canBT() || !set.length || setReady(set)) return fn();
  const s = stripSess(),
    t = s && (cur === 'test' ? s : drillPT(s));
  if (t && !plCount(t)) {
    toast('Finding your pods…');
    findMine().then(() => {
      if (!R) fn();
    });
    return;
  }
  toast(`Quick connecting ${set.length} pod${set.length === 1 ? '' : 's'}…`);
  matchSet(set, true).then(() => {
    if (!R) fn();
  });
}
/* Find my pods: the saved pods that are switched on answer with a signal; the strongest signal is the closest pod */
async function scanNear(ms = 2500, min = 1200) {
  const list = await navigator.bluetooth.getDevices(),
    heard = {},
    stop = [];
  let want = 0;
  for (const d of list) {
    const i = S.podOrder.indexOf(d.id);
    if (i < 0 || podDev(i) || busy.has(d.id) || !d.watchAdvertisements) continue;
    const ac = new AbortController(),
      on = (e) => {
        const r = e.rssi ?? -100;
        if (!(heard[i] >= r)) heard[i] = r;
      };
    d.addEventListener('advertisementreceived', on);
    stop.push(() => {
      d.removeEventListener('advertisementreceived', on);
      try {
        ac.abort();
      } catch (x) {}
    });
    want++;
    try {
      await d.watchAdvertisements({ signal: ac.signal });
    } catch (e) {}
  }
  /* stop early once every pod has answered */
  const t0 = Date.now();
  await new Promise((r) => {
    const iv = setInterval(() => {
      const dt = Date.now() - t0;
      if (dt >= ms || (dt >= min && Object.keys(heard).length >= want)) {
        clearInterval(iv);
        r();
      }
    }, 100);
  });
  stop.forEach((f) => f());
  blog(
    'find: heard ' +
      Object.entries(heard)
        .map(([i, r]) => 'pod ' + (+i + 1) + ' ' + r + ' dBm')
        .join(', '),
  );
  return Object.keys(heard)
    .map(Number)
    .sort((a, b) => heard[b] - heard[a]);
}
let finding = false;
async function findMine() {
  const s = stripSess();
  if (!s || finding || R) return false;
  const t = cur === 'test' ? s : drillPT(s);
  if (plCount(t)) return false;
  const need = t.layout.length,
    what = cur === 'test' ? 'test' : 'drill';
  finding = true;
  renderPodStrip();
  try {
    const conn = S.podOrder.map((_, i) => i).filter((i) => podDev(i)),
      near = await scanNear(),
      found = [...conn, ...near];
    if (!found.length) {
      toast('No pods found. Switch on the pods you want to use, then try again.');
      return false;
    }
    const pick = found.slice(0, need).sort((a, b) => a - b);
    S.place = S.place || {};
    S.place[pkey(t)] = Array.from({ length: need }, (_, k) => (k < pick.length ? pick[k] : -1));
    save();
    finding = false;
    await matchSet(pick, true);
    const n = pick.filter((i) => podDev(i)).length;
    toast(
      n >= need
        ? `Using pod${n > 1 ? 's' : ''} ${podList(pick)}${found.length > need ? ': the closest ones switched on' : ': the ones switched on'}.`
        : `Found ${n} pod${n === 1 ? '' : 's'} switched on. This ${what} uses ${need}; the rest show on the screen.`,
    );
    return true;
  } finally {
    finding = false;
    refreshPods();
    if (!R && (cur === 'drill' || cur === 'test')) renderPlace();
  }
}
const podList = (set) =>
  set.length <= 1
    ? String((set[0] ?? 0) + 1)
    : set.length > 2 && set.every((v, k) => !k || v === set[k - 1] + 1)
      ? `${set[0] + 1}–${set[set.length - 1] + 1}`
      : set.map((i) => i + 1).join(', ');
function renderPodStrip() {
  const el = cur === 'test' ? $('ts-pods') : $('dr-pods');
  if (!el || el.closest('section').hidden) return;
  const s = stripSess(),
    need = s ? s.pods : 0,
    m = S.podOrder.length,
    what = cur === 'test' ? 'test' : 'drill';
  if (!m) {
    el.innerHTML = `<div class="phead"><b>Pods</b><span class="pstat none"><i></i>Not connected</span></div>
    <div class="ptiles">${Array.from({ length: Math.min(need || 4, 8) }, (_, i) => `<span class="pt ghost"><i></i><b>${i + 1}</b><small>on screen</small></span>`).join('')}</div>
    <p class="note">No pods added yet, so this ${what} uses pods on the screen that you tap.</p><button class="btn line" data-go="pods">Connect my pods</button>`;
    return;
  }
  const on = (i) => !!podDev(i),
    set = needSet(),
    ok = setReady(set),
    busyN = S.podOrder.filter((id) => busy.has(id)).length,
    nOn = set.filter(on).length,
    extra = S.podOrder.some((_, i) => on(i) && !set.includes(i));
  const findOK = () => {
    const t = s && (cur === 'test' ? s : drillPT(s));
    return canBT() && t && !plCount(t);
  };
  const canAll =
    cur === 'drill' &&
    s &&
    sess(s.id) &&
    need < m &&
    s.mode !== 'beep' &&
    !(s.mode === 'steps' && !(s.random > 0));
  const st = finding
    ? ['busy', 'Looking for pods…']
    : busyN
      ? ['busy', 'Connecting…']
      : ok
        ? ['ok', `All ${set.length} connected`]
        : nOn
          ? ['warn', `${nOn} of ${set.length} connected`]
          : ['none', 'Not connected'];
  const tile = (id, i) => {
    const d = podDev(i),
      b = busy.has(id),
      use = set.includes(i);
    return `<button class="pt ${b ? 'busy' : d ? 'on' : 'off'}${use ? '' : ' unused'}" id="ps-${i}" data-pod="${i}" aria-pressed="${!!d}" aria-label="Pod ${i + 1}: ${b ? 'connecting' : d ? 'connected, tap to turn off' : 'off, tap to connect'}"><i></i><b>${i + 1}</b><small>${b ? '…' : d ? (d.bat != null ? d.bat + '%' : 'on') : use ? 'off' : 'not used'}</small></button>`;
  };
  el.innerHTML = `<div class="phead"><b>Pods</b><span class="pstat ${st[0]}"><i></i>${st[1]}</span></div>
   <div class="ptiles">${S.podOrder.map(tile).join('')}</div>
   <p class="note">${ok ? 'Tap a real pod and it flashes here. ' : ''}Tap a pod here to switch it on or off.${m < need ? ` ${need - m} more show on the screen only.` : ''}</p>
   ${ok ? (extra ? '<button class="btn small" id="t-match">Turn off the pods not used</button>' : '') : findOK() ? `<button class="btn go" id="t-find"${finding ? ' disabled' : ''}>${finding ? 'Looking…' : 'Find my pods'}</button><p class="note">Switch on the pods you want. The app uses the ones that are on, closest first. Start does this for you too.</p><button class="btn small ghost" id="t-match">Or connect pods ${podList(set)} by number</button>` : `<button class="btn go" id="t-match">Connect ${set.length > 1 ? 'pods ' + podList(set) : 'pod ' + podList(set)}</button>`}${canAll ? `<button class="btn small ghost" id="t-useall">Use all ${Math.min(m, 12)} pods in this drill</button>` : ''}`;
}
$('dr-pods').onclick = $('ts-pods').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 't-useall') {
    const s = sess(S.sel.session);
    if (!s) return;
    s.pods = Math.min(12, S.podOrder.length);
    if (s.mode === 'find' && s.lit >= s.pods) s.lit = 0;
    fpFix(s);
    save();
    renderDrill();
    toast(`This drill now uses all ${s.pods} pods`);
  } else if (b.id === 't-match') matchSet(needSet());
  else if (b.id === 't-find') findMine();
  else if (b.dataset.pod != null) {
    const i = +b.dataset.pod;
    podDev(i) ? podOff(i) : podOn(i);
  }
};
