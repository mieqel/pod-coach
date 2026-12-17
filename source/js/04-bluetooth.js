/*
 * Talking to the BlazePods over Bluetooth: connecting, colours, taps, battery.
 */

const DEVS = new Map();
function podDev(i) {
  const d = DEVS.get(S.podOrder[i]);
  return d && d.ready && d.device.gatt.connected ? d : null;
}
function podCount() {
  let n = 0;
  for (let i = 0; i < S.podOrder.length; i++) if (podDev(i)) n++;
  return n;
}
const U = {
  uart: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
  rx: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
  csvc: '50c97bfa-4cb8-4c84-b745-0e58a0280cd6',
  col: '50c912a2-4cb8-4c84-b745-0e58a0280cd6',
  tsvc: '50c928bd-4cb8-4c84-b745-0e58a0280cd6',
  tap: '50c9727e-4cb8-4c84-b745-0e58a0280cd6',
};
const toHex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (h) =>
  new Uint8Array(
    (
      h
        .replace(/0x/gi, '')
        .replace(/[^0-9a-f]/gi, '')
        .match(/../g) || []
    ).map((x) => parseInt(x, 16)),
  );
function authCode(mfr) {
  const t = mfr.slice(-5),
    poly = (0xedb88321 + (t[0] % 50)) >>> 0;
  let c = 0xffffffff;
  for (const x of t.slice(1)) {
    c = (c ^ x) >>> 0;
    for (let k = 0; k < 8; k++) c = c & 1 ? ((c >>> 1) ^ poly) >>> 0 : c >>> 1;
  }
  c = (c ^ 0xffffffff) >>> 0;
  c = (c + ((c << 3) >>> 0)) >>> 0;
  c = (c ^ (c >>> 11)) >>> 0;
  c = (c + ((c << 15) >>> 0)) >>> 0;
  return new Uint8Array([
    0x73,
    0x65,
    0x61,
    c & 255,
    (c >>> 8) & 255,
    (c >>> 16) & 255,
    (c >>> 24) & 255,
  ]);
}
/* Pod LEDs need pure, full-strength values; screen hex colours look washed out or shifted on them */
const LED = {
  Red: [255, 0, 0],
  Green: [0, 255, 0],
  Blue: [0, 0, 255],
  Yellow: [255, 170, 0],
  Cyan: [0, 255, 255],
  Magenta: [255, 0, 170],
  Orange: [255, 45, 0],
  White: [255, 255, 255],
};
const HEXN = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [v, k]));
const ledRGB = (n) => (S.led && S.led[n]) || LED[n];
function colorBytes(col) {
  if (!col) return new Uint8Array([0, 0, 0]);
  const n = HEXN[col];
  const rgb = n ? ledRGB(n) : [1, 3, 5].map((k) => parseInt(col.slice(k, k + 2), 16));
  const f = Math.max(0.1, Math.min(1, (S.bright ?? 100) / 100));
  const [r, g, b] = rgb.map((v) => Math.round(v * f));
  return new Uint8Array([g, b, r, 1]);
}
function btWrite(dev, bytes) {
  if (!dev.cc) return;
  const k = bytes.join(',');
  dev.want = k;
  if (dev.pend) {
    dev.pend = bytes;
    return;
  }
  if (!dev.busy && dev.lastK === k) return;
  dev.pend = bytes;
  dev.q = dev.q.then(async () => {
    const b = dev.pend;
    dev.pend = null;
    if (!b || !dev.cc) return;
    const kk = b.join(',');
    if (kk === dev.lastK) return;
    dev.busy = true;
    /* a lost colour write leaves the old colour on the pod (e.g. last round's green), so try again; a newer colour always wins */
    try {
      for (let a = 0; ; a++) {
        const c = dev.cc;
        if (!c) break;
        try {
          const w = (a % 2 && c.writeValue) || c.writeValueWithoutResponse || c.writeValue;
          await w.call(c, b);
          dev.lastK = kk;
          if (a) blog('colour write ok on try ' + (a + 1));
          break;
        } catch (e) {
          dev.lastK = null;
          if (a >= 3 || dev.pend || !dev.cc) {
            blog('colour write failed: ' + e.message);
            /* still the colour we want after 4 tries: keep trying now and then, until it lands or a newer colour comes */
            if (!dev.pend && dev.cc && (dev.rs = (dev.rs || 0) + 1) <= 8)
              setTimeout(() => {
                if (dev.want === kk && dev.lastK !== kk && !dev.pend) btWrite(dev, b);
              }, 250);
            break;
          }
          await new Promise((r) => setTimeout(r, 60 + a * 90));
        }
      }
    } finally {
      dev.busy = false;
      if (dev.lastK === kk) dev.rs = 0;
    }
  });
}
/* lights shown while no game runs (Light them up, Tap to place...) switch off on a timer; a game start cancels those timers */
const IDLE = new Set();
function idleT(fn, ms) {
  const t = setTimeout(() => {
    IDLE.delete(t);
    if (!R) fn();
  }, ms);
  IDLE.add(t);
  return t;
}
function idleOff() {
  IDLE.forEach(clearTimeout);
  IDLE.clear();
}
function flashDev(d, col = COLORS.Green, times = 1) {
  for (let k = 0; k < times; k++) {
    idleT(() => btWrite(d, colorBytes(col)), k * 500);
    idleT(() => btWrite(d, colorBytes(null)), k * 500 + 300);
  }
}
function btStatus(msg, good) {
  const el = $('bt-status');
  el.hidden = !msg;
  el.className = good ? 'okbox' : 'warn';
  el.textContent = msg || '';
}
function btCheck() {
  const el = $('bt-check');
  el.hidden = false;
  if (window.claude) {
    el.textContent =
      'Bluetooth is blocked inside claude.ai. Use the download button, then open the file in Chrome.';
    return;
  }
  if (!navigator.bluetooth) {
    el.textContent = window.isSecureContext
      ? 'This browser has no Bluetooth support. Use Chrome on Android, Windows or Mac.'
      : "Chrome won't allow Bluetooth for a file opened this way.";
    return;
  }
  el.hidden = true;
}
let mfrWhy = '';
const T0 = performance.now();
function blog(m) {
  const el = $('bt-log');
  if (!el) return;
  el.textContent += ((performance.now() - T0) / 1000).toFixed(1) + 's  ' + m + '\n';
  el.scrollTop = 1e9;
}
function readMfr(device) {
  return new Promise(async (res) => {
    if (device._once) {
      const o = device._once;
      device._once = null;
      blog('using pasted broadcast data ' + toHex(o));
      return res(o);
    }
    if (!device.watchAdvertisements) {
      mfrWhy = 'Chrome has no watchAdvertisements (flag not active)';
      return res(null);
    }
    let done = false,
      seen = 0;
    const on = (ev) => {
      seen++;
      let best = null;
      ev.manufacturerData?.forEach((dv) => {
        const u = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
        if (u.length >= 5 && (!best || u.length > best.length)) best = u;
      });
      if (best && !done) {
        blog('read broadcast data ' + toHex(best));
        done = true;
        device.removeEventListener('advertisementreceived', on);
        res(best);
      }
    };
    device.addEventListener('advertisementreceived', on);
    try {
      await device.watchAdvertisements();
    } catch (e) {
      mfrWhy = 'watchAdvertisements error: ' + e.name + ' ' + e.message;
      return res(null);
    }
    setTimeout(() => {
      if (!done) {
        done = true;
        mfrWhy = seen
          ? 'broadcasts heard but no manufacturer data'
          : 'no broadcasts heard in 8 s (is the pod switched on and not connected to another app or tab?)';
        device.removeEventListener('advertisementreceived', on);
        res(null);
      }
    }, 8000);
  });
}
const REQ = {
  filters: [{ namePrefix: 'BlazePod' }],
  optionalServices: [U.uart, U.csvc, U.tsvc, 'battery_service'],
  optionalManufacturerData: [0x09d7],
};
async function btConnect(all) {
  if (!navigator.bluetooth) {
    btCheck();
    return btStatus($('bt-check').textContent);
  }
  let device;
  try {
    device = await navigator.bluetooth.requestDevice(
      all === true
        ? {
            acceptAllDevices: true,
            optionalServices: REQ.optionalServices,
            optionalManufacturerData: REQ.optionalManufacturerData,
          }
        : REQ,
    );
    blog('picked ' + (device.name || '(no name)'));
  } catch (err) {
    return btStatus(
      err.name === 'NotFoundError'
        ? 'No pod picked. Press + Add a pod to try again.'
        : err.name === 'SecurityError'
          ? 'Bluetooth is blocked on this page. Open the downloaded file in Chrome.'
          : 'Could not open the pod list: ' + err.message,
    );
  }
  const idx = S.podOrder.indexOf(device.id);
  if (idx >= 0 && podDev(idx)) {
    blog('picked pod ' + (idx + 1) + ' again');
    flashDev(podDev(idx), COLORS.White, 3);
    flashCard(idx);
    return btStatus(
      `That one is Pod ${idx + 1}, which is already connected (it's flashing white). Press + Add a pod again and pick a different BlazePod in the list.`,
    );
  }
  if (idx >= 0) btStatus(`That's Pod ${idx + 1}. Reconnecting it…`, true);
  else btStatus('Connecting the new pod…', true);
  const ok = await enqueue(() => btSetup(device));
  if (ok && idx < 0)
    btStatus(
      `Added as Pod ${S.podOrder.indexOf(device.id) + 1}. Switch on the next one and press + Add a pod.`,
      true,
    );
  else if (ok) btStatus('');
}
let connecting = false;
const busy = new Set();
let opQ = Promise.resolve();
const enqueue = (fn) =>
  (opQ = opQ.then(fn).catch((e) => {
    blog('ERROR ' + e.message);
  }));
async function findDevice(id) {
  const d = DEVS.get(id);
  if (d) return d.device;
  try {
    return (await navigator.bluetooth.getDevices()).find((x) => x.id === id);
  } catch (e) {
    return null;
  }
}
function podOn(i) {
  const id = S.podOrder[i];
  if (!id || busy.has(id) || podDev(i)) return opQ;
  busy.add(id);
  refreshPods();
  return enqueue(async () => {
    try {
      const d = await findDevice(id);
      if (!d) {
        toast(`Chrome doesn't remember pod ${i + 1}. Use + Add a pod for it again.`);
        return;
      }
      if (!(await btSetup(d, true))) toast(`Pod ${i + 1} didn't connect. Is it switched on?`);
    } finally {
      busy.delete(id);
      refreshPods();
    }
  });
}
function podOff(i) {
  const d = DEVS.get(S.podOrder[i]);
  if (!d || !podDev(i)) return;
  d.userDis = true;
  btWrite(d, colorBytes(null));
  d.q.then(() => {
    try {
      d.device.gatt.disconnect();
    } catch (e) {}
  });
}
function matchSession(need) {
  if (R) return;
  const m = S.podOrder.length;
  for (let i = need; i < m; i++) podOff(i);
  for (let i = 0; i < Math.min(need, m); i++) podOn(i);
  enqueue(() => {
    const n = podCount();
    toast(
      m < need
        ? `${n} real pods on. This drill uses ${need}; the rest are on-screen only.`
        : `${n} of ${need} pods ready.`,
    );
  });
}
async function pruneStale() {
  if (!navigator.bluetooth?.getDevices || R) return 0;
  const ids = new Set((await navigator.bluetooth.getDevices()).map((d) => d.id));
  if (!S.podOrder.some((id) => ids.has(id))) return 0;
  const keep = S.podOrder.filter((id) => ids.has(id) || DEVS.get(id)?.ready),
    gone = S.podOrder.length - keep.length;
  if (!gone) return 0;
  const remap = S.podOrder.map((id) => keep.indexOf(id));
  for (const k in S.place || {})
    S.place[k] = S.place[k].map((j) => (j >= 0 && remap[j] != null ? remap[j] : -1));
  if (S.mfr) for (const id in S.mfr) if (!keep.includes(id)) delete S.mfr[id];
  S.podOrder = keep;
  save();
  blog('removed ' + gone + ' old pod entr' + (gone > 1 ? 'ies' : 'y') + ' Chrome no longer knows');
  refreshPods();
  return gone;
}
function connectAll(silent) {
  return enqueue(() => connectAllNow(silent));
}
async function connectAllNow(silent) {
  if (!navigator.bluetooth?.getDevices) {
    if (!silent) btStatus("This Chrome doesn't remember pods. Use + Add a pod for each one.");
    return;
  }
  if (connecting) return;
  connecting = true;
  try {
    const pr = await pruneStale();
    if (pr && !silent)
      toast(`Cleaned up ${pr} old pod${pr > 1 ? 's' : ''} that couldn't connect any more`);
    const list = await navigator.bluetooth.getDevices();
    const known = list.filter(
      (d) => (d.name || '').startsWith('BlazePod') && S.podOrder.includes(d.id),
    );
    known.sort((a, b) => S.podOrder.indexOf(a.id) - S.podOrder.indexOf(b.id));
    let todo = known.filter((d) => !(DEVS.get(d.id)?.ready && d.gatt.connected));
    /* listen first: only pods that are switched on answer, so pods left off don't each cost a long wait */
    if (todo.length && todo.some((d) => d.watchAdvertisements)) {
      btStatus('Looking for pods that are switched on…', true);
      const heard = new Set(await scanNear(2500, 300));
      const off = todo.filter((d) => !heard.has(S.podOrder.indexOf(d.id)));
      todo = todo.filter((d) => heard.has(S.podOrder.indexOf(d.id)));
      if (off.length)
        blog('not heard (off?): pods ' + off.map((d) => S.podOrder.indexOf(d.id) + 1).join(', '));
      if (!todo.length) {
        if (!silent) btStatus('No pods answered. Switch your pods on, then press Connect all.');
        return;
      }
    }
    if (!todo.length) {
      if (!silent)
        btStatus(
          known.length
            ? 'All your pods are already connected.'
            : 'No pods remembered yet. Use + Add a pod once for each pod.',
          !!known.length,
        );
      return;
    }
    blog('connecting ' + todo.length + ' remembered pod(s)');
    let ok = 0;
    for (let k = 0; k < todo.length; k++) {
      btStatus(
        `Connecting pod ${S.podOrder.indexOf(todo[k].id) + 1}… (${k + 1} of ${todo.length})`,
        true,
      );
      if (await btSetup(todo[k], true)) ok++;
    }
    btStatus(
      `${ok} of ${todo.length} pod${todo.length === 1 ? '' : 's'} connected.` +
        (ok < todo.length ? ' Switch the others on and press Connect all again.' : ''),
      ok === todo.length,
    );
    setTimeout(() => btStatus(''), 6000);
  } catch (e) {
    blog('connect all failed: ' + e.message);
    if (!silent) btStatus('Could not reconnect: ' + e.message);
  } finally {
    connecting = false;
    refreshPods();
  }
}
let pendingDev = null;
async function btSetup(device, quiet) {
  busy.add(device.id);
  refreshPods();
  try {
    const mfr = await readMfr(device);
    if (!mfr) {
      blog('no broadcast data: ' + mfrWhy);
      if (!quiet) {
        pendingDev = device;
        btStatus('');
        renderPodsList(true);
      }
      return false;
    }
    const gatt = await device.gatt.connect();
    const rx = await (await gatt.getPrimaryService(U.uart)).getCharacteristic(U.rx);
    await rx.writeValue(authCode(mfr));
    blog('hello sent');
    let dev = DEVS.get(device.id);
    if (!dev) {
      dev = { device, q: Promise.resolve(), tries: 0 };
      DEVS.set(device.id, dev);
      device.addEventListener('gattserverdisconnected', () => {
        dev.ready = false;
        const n = S.podOrder.indexOf(device.id) + 1;
        blog('pod ' + n + ' disconnected');
        refreshPods();
        if (!dev.userDis && dev.tries < 3) {
          dev.tries++;
          toast('Pod ' + n + ' dropped, reconnecting…');
          setTimeout(() => enqueue(() => btSetup(device, true)), 1500);
        } else if (!dev.userDis) toast('Pod ' + n + ' disconnected');
      });
    }
    dev.userDis = false;
    dev.q = Promise.resolve();
    dev.lastK = null;
    dev.pend = null;
    dev.busy = false;
    dev.cc = await (await gatt.getPrimaryService(U.csvc)).getCharacteristic(U.col);
    const tc = await (await gatt.getPrimaryService(U.tsvc)).getCharacteristic(U.tap);
    if (!dev.onTap)
      dev.onTap = (e) => {
        const v = new Uint8Array(e.target.value.buffer);
        dev.lastK = null;
        dev.last = toHex(v);
        const j = S.podOrder.indexOf(device.id),
          i = R && R.map ? R.map.indexOf(j) : j;
        if (!R && TP && tpTap(j)) return;
        if (!R) flashSlot(j);
        if (!R && cur === 'pods') {
          dev.tapN = (dev.tapN || 0) + 1;
          const el = $('tn-' + j);
          if (el) el.textContent = dev.tapN + (dev.tapN === 1 ? ' tap' : ' taps') + ' received';
          blog('tap pod ' + (j + 1) + ' code ' + toHex(v));
          btWrite(dev, colorBytes(COLORS.Green));
          clearTimeout(dev.ttT);
          dev.ttT = setTimeout(() => btWrite(dev, colorBytes(null)), 250);
        }
        const msv = (v[1] | (v[2] << 8) | (v[3] << 16) | (v[4] << 24)) >>> 0;
        if (R && (R.phase === 'work' || R.phase === 'arm'))
          hit(i, v[0] === 0x21 || v[0] === 0x25 ? msv : 0);
        else if (!R) flashCard(i);
      };
    if (dev.tc && dev.tc !== tc)
      dev.tc.removeEventListener('characteristicvaluechanged', dev.onTap);
    dev.tc = tc;
    tc.addEventListener('characteristicvaluechanged', dev.onTap);
    await tc.startNotifications();
    try {
      const bc = await (
        await gatt.getPrimaryService('battery_service')
      ).getCharacteristic('battery_level');
      dev.bat = (await bc.readValue()).getUint8(0);
    } catch (e) {
      dev.bat = null;
    }
    if (!S.podOrder.includes(device.id)) {
      const hx = toHex(mfr);
      S.mfr = S.mfr || {};
      const live = new Set(
        await navigator.bluetooth
          .getDevices()
          .then((l) => l.map((d) => d.id))
          .catch(() => S.podOrder),
      );
      const old = S.podOrder.findIndex(
        (id) => S.mfr[id] === hx && !live.has(id) && !DEVS.get(id)?.ready,
      );
      if (old >= 0) {
        blog('same pod as old Pod ' + (old + 1) + ', keeping its number');
        delete S.mfr[S.podOrder[old]];
        S.podOrder[old] = device.id;
      } else S.podOrder.push(device.id);
      S.mfr[device.id] = hx;
      save();
    } else {
      S.mfr = S.mfr || {};
      if (S.mfr[device.id] !== toHex(mfr)) {
        S.mfr[device.id] = toHex(mfr);
        save();
      }
    }
    dev.ready = true;
    dev.tries = 0;
    pendingDev = null;
    const n = S.podOrder.indexOf(device.id) + 1;
    blog('pod ' + n + ' ready' + (dev.bat != null ? ' · battery ' + dev.bat + '%' : ''));
    if (R && R.phase === 'work' && R.lit.has(n - 1)) btWrite(dev, colorBytes(R.lit.get(n - 1).col));
    else {
      btWrite(dev, colorBytes(COLORS.Green));
      setTimeout(() => {
        if (!(R && R.lit.has(n - 1))) btWrite(dev, colorBytes(null));
      }, 600);
    }
    return true;
  } catch (err) {
    try {
      device.gatt.disconnect();
    } catch (e) {}
    blog('ERROR ' + err.name + ': ' + err.message + ' (pods connected: ' + podCount() + ')');
    if (!quiet) {
      const lim = podCount() >= 4 && /Network|connect|GATT/i.test(err.name + err.message);
      btStatus(
        lim
          ? `Couldn't connect: ${err.message}. Your phone may have hit its limit of Bluetooth connections (${podCount()} pods are on now). Turn off other Bluetooth devices like earbuds or a watch, or toggle phone Bluetooth off and on, then press Connect all.`
          : `Couldn't connect: ${err.message}. Make sure the pod is on and the BlazePod app is closed, then try again.`,
      );
    }
    return false;
  } finally {
    busy.delete(device.id);
    refreshPods();
  }
}
