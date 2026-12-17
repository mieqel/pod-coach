/*
 * Clients, preferences, the installable app, and starting everything up.
 */

function renderPrefs() {
  $('pf').innerHTML = `<h3>Sound and voice</h3>
  <button class="tog" data-pf="sound" aria-pressed="${!!S.sound}"><span class="sw"></span>Beeps</button>
  <button class="tog" data-pf="voice" aria-pressed="${!!S.voice}"><span class="sw"></span>Voice coach (calls rounds, rests, colours and times)</button>
  <h3 style="margin-top:8px">Colorblind mode</h3>
  <button class="tog" data-pf="cb" aria-pressed="${!!S.cb}"><span class="sw"></span>Colorblind mode (all games)</button>
  <p class="muted">Green lights show as blue and red as orange, so red and green never appear together. Lights you must not tap blink; lights to tap stay steady. In Find the colour, the wrong pods only use colours that are easy to tell apart from the target.</p>
  <h3 style="margin-top:8px">Pods</h3>
  <p class="muted">Brightness and colour tuning are in Pod settings.</p><button class="btn small" data-go="pods">Open pod settings</button>
  <h3 style="margin-top:8px">Screen</h3><p class="muted">The screen stays on during training, where the phone allows it.</p>`;
}
$('pf').onclick = (e) => {
  const b = e.target.closest('[data-pf]');
  if (!b) return;
  S[b.dataset.pf] = !S[b.dataset.pf];
  save();
  renderPrefs();
  if (b.dataset.pf === 'voice' && S.voice) say('Voice coach on');
};

/* ---------- Clients ---------- */
function renderClients() {
  if (!client(S.sel.view)) S.sel.view = S.clients[0]?.id;
  $('c-list').innerHTML =
    S.clients
      .map((c) => {
        const n = S.history.filter((h) => h.client === c.id).length;
        return `<button class="item" data-id="${esc(c.id)}" aria-current="${c.id === S.sel.view}"><b>${esc(c.name)}</b><small>${n} session${n === 1 ? '' : 's'} logged</small></button>`;
      })
      .join('') || '<p class="muted">No clients yet.</p>';
  const c = client(S.sel.view);
  if (!c) {
    $('c-detail').innerHTML = '<p class="muted">Add a client to track their results.</p>';
    return;
  }
  const h = S.history.filter((x) => x.client === c.id).sort((a, b) => (a.date < b.date ? -1 : 1));
  const names = [...new Set(h.map((x) => x.session))];
  const val = (x) => (x.kind === 'time' || x.kind === 'level' ? x.score : x.avg),
    lab = (x) =>
      x.kind === 'time'
        ? (x.score / 1000).toFixed(2) + ' s'
        : x.kind === 'level'
          ? x.result.replace('Level ', 'L')
          : x.avg + ' ms';
  const trend = names
    .map((n) => {
      const rows = h.filter((x) => x.session === n && val(x));
      if (!rows.length) return '';
      const mx = Math.max(...rows.map(val)),
        up = rows[0].kind === 'level';
      const first = val(rows[0]),
        last = val(rows[rows.length - 1]),
        ch0 = rows.length > 1 ? Math.round(((last - first) / first) * 100) : null,
        ch = ch0 == null ? null : up ? -ch0 : ch0;
      return `<div><div class="row" style="justify-content:space-between;margin:10px 0 6px"><b>${esc(n)}</b>${ch == null ? '<span class="muted">one session so far</span>' : ch <= 0 ? (up ? `<span class="badge">Up ${-ch0 > 0 ? '' : ''}from ${esc(rows[0].result)}</span>` : `<span class="badge">${-ch}% faster</span>`) : up ? '<span class="muted">Lower than first</span>' : `<span class="muted">${ch}% slower</span>`}</div><div class="bars">${rows.map((r) => `<span class="muted">${esc(r.date.slice(5))}</span><div class="bar" style="width:${(val(r) / mx) * 100}%"></div><span class="num">${lab(r)}</span>`).join('')}</div></div>`;
    })
    .join('');
  const best = h.filter((x) => x.best).reduce((a, x) => Math.min(a, x.best), Infinity);
  $('c-detail').innerHTML =
    `<div class="row" style="justify-content:space-between"><h2>${esc(c.name)}</h2><span class="row"><button class="btn small go" data-act="train">Train now</button><button class="btn small ghost" data-act="del">Delete</button></span></div>
    <div class="facts"><div class="fact"><small>Sessions</small><b>${h.length}</b></div><div class="fact"><small>Fastest hit</small><b>${isFinite(best) ? best + ' ms' : '–'}</b></div><div class="fact"><small>Last trained</small><b>${h.length ? esc(h[h.length - 1].date.slice(5)) : '–'}</b></div></div>
    ${
      h.length
        ? `<div><h3>Progress</h3><p class="note">Reaction drills and timed tests: shorter bars are faster. Beep test: longer is better.</p>${trend}</div>
    <div class="hlist">${h
      .slice()
      .reverse()
      .map((r) => {
        const d = [
          r.avg != null ? 'avg ' + ms(r.avg) + ' ms' : '',
          r.best != null ? 'best ' + ms(r.best) + ' ms' : '',
          r.miss ? r.miss + ' missed' : '',
          r.err ? r.err + ' wrong' : '',
        ]
          .filter(Boolean)
          .join(' · ');
        return `<div class="hrow"><span class="hd">${esc(r.date.slice(5))}</span><span class="hn"><b>${esc(r.session)}</b>${d ? `<small>${d}</small>` : ''}</span><b class="hs">${esc(scoreText({ kind: 'hits', ...r }))}</b><button class="hx" data-rm="${S.history.indexOf(r)}" aria-label="Remove this result" title="Remove">✕</button></div>`;
      })
      .join('')}</div>`
        : '<p class="muted">No sessions logged yet. Pick this client before starting a drill.</p>'
    }`;
}
$('c-list').onclick = (e) => {
  const b = e.target.closest('.item');
  if (b) {
    S.sel.view = b.dataset.id;
    save();
    renderClients();
  }
};
$('c-form').onsubmit = (e) => {
  e.preventDefault();
  const n = $('c-name').value.trim();
  if (!n) return;
  const c = { id: uid(), name: n };
  S.clients.push(c);
  S.sel.view = c.id;
  $('c-name').value = '';
  save();
  renderClients();
  toast(`${n} added`);
};
$('c-detail').onclick = (e) => {
  const t = e.target.dataset,
    c = client(S.sel.view);
  if (t.act === 'train') {
    S.sel.client = c.id;
    save();
    show('home');
    toast(`Pick a drill for ${c.name}`);
  }
  if (t.act === 'del') {
    const idx = S.clients.indexOf(c),
      hist = S.history.filter((h) => h.client === c.id);
    S.clients.splice(idx, 1);
    S.history = S.history.filter((h) => h.client !== c.id);
    save();
    renderClients();
    toast(`Deleted ${c.name}`, () => {
      S.clients.splice(idx, 0, c);
      S.history.push(...hist);
      S.sel.view = c.id;
      save();
      renderClients();
    });
  }
  if (t.rm != null) {
    const i = +t.rm,
      r = S.history[i];
    S.history.splice(i, 1);
    save();
    renderClients();
    toast('Entry removed', () => {
      S.history.splice(i, 0, r);
      save();
      renderClients();
    });
  }
};
$('b-copy').onclick = async () => {
  const txt = JSON.stringify(S);
  try {
    await navigator.clipboard.writeText(txt);
    toast('Backup copied');
  } catch (e) {
    $('b-text').value = txt;
    $('b-text').select();
    toast('Copy blocked: the backup is in the box, copy it by hand');
  }
};
$('b-restore').onclick = () => {
  try {
    const d = JSON.parse($('b-text').value);
    if (!Array.isArray(d.sessions) || !Array.isArray(d.clients)) throw 0;
    const old = S;
    S = { ...SAMPLE, ...d, sel: { ...SAMPLE.sel, ...d.sel } };
    S.history = S.history || [];
    S.podOrder = old.podOrder;
    save();
    renderClients();
    toast('Data restored', () => {
      S = old;
      save();
      renderClients();
    });
  } catch (e) {
    toast("That text isn't a Pod Coach backup");
  }
};

$('dl').onclick = async () => {
  const m = $('dl-msg');
  m.textContent = 'Preparing…';
  try {
    const dl = await window.claude?.use?.('downloads');
    if (!dl) {
      $('dl').hidden = true;
      m.textContent = 'You already have the file version open.';
      return;
    }
    let html;
    try {
      const r = await fetch('index.html');
      if (!r.ok) throw 0;
      html = await r.text();
    } catch (e) {
      html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    }
    await dl.save({ filename: 'pod-coach.html', data: html });
    m.textContent = 'Saved as pod-coach.html. Open it from your Downloads in Chrome.';
  } catch (e) {
    m.textContent = 'Download was cancelled or blocked.';
  }
};
if (!window.claude) $('dl-box').hidden = true;
/* installable web app: newest version on every open, works offline */
if (
  !window.claude &&
  (location.protocol === 'https:' || location.hostname === 'localhost') &&
  'serviceWorker' in navigator
)
  navigator.serviceWorker.register('sw.js').catch(() => {});
let instEv = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  instEv = e;
  $('install-b').hidden = false;
});
$('install-b').onclick = async () => {
  if (!instEv) return;
  instEv.prompt();
  const r = await instEv.userChoice;
  instEv = null;
  $('install-b').hidden = true;
  if (r.outcome === 'accepted') toast('Installed! Open Pod Coach from your home screen.');
};
addEventListener('appinstalled', () => {
  $('install-b').hidden = true;
});
renderPill();
show('home', false);
if (!window.claude && navigator.bluetooth?.getDevices) setTimeout(() => connectAll(true), 500);
