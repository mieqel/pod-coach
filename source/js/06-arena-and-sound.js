/*
 * The training screen (arena), beeps, voice and keeping the screen awake.
 */

let podEls = [];
function renderArena(n, lay, lanes) {
  n = n || sess(S.sel.session)?.pods || 4;
  $('grid').className = lay ? 'grid lay' : 'grid';
  if (lay) {
    const xs = lay.map((p) => p[0]),
      ys = lay.map((p) => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      sx = (v) => (x1 > x0 ? (lanes ? 26 : 12) + ((v - x0) / (x1 - x0)) * (lanes ? 62 : 76) : 50),
      sy = (v) => (y1 > y0 ? 14 + ((v - y0) / (y1 - y0)) * 72 : 50);
    $('grid').style.gridTemplateColumns = '';
    $('grid').innerHTML = lay
      .slice(0, n)
      .map(
        ([x, y], i) =>
          `<button class="pod" data-i="${i}" aria-label="Spot ${i + 1}" style="left:${sx(x)}%;top:${sy(y)}%">${podDev(R && R.map ? R.map[i] : i) ? '<i class="bt"></i>' : ''}<span>${i + 1}</span></button>`,
      )
      .join('');
    podEls = [...$('grid').children];
    return;
  }
  const cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4;
  $('grid').style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
  $('grid').innerHTML = Array.from(
    { length: n },
    (_, i) =>
      `<button class="pod" data-i="${i}" aria-label="Pod ${i + 1}">${podDev(i) ? '<i class="bt"></i>' : ''}<span>${i + 1}</span></button>`,
  ).join('');
  podEls = [...$('grid').children];
}
function setPod(i, col) {
  const el = podEls[i];
  if (el) {
    el.classList.toggle('on', !!col);
    if (col) el.style.setProperty('--c', col);
  }
  const d = podDev(R && R.map ? R.map[i] : i);
  if (d) btWrite(d, colorBytes(col));
}
$('grid').addEventListener('pointerdown', (e) => {
  const p = e.target.closest('.pod');
  if (!p) return;
  e.preventDefault();
  if (R && (R.phase === 'work' || R.phase === 'arm')) hit(+p.dataset.i);
});
function banner(big, small, cls) {
  $('banner').className = 'banner' + (cls ? ' ' + cls : '');
  $('banner').innerHTML = big
    ? `<div><b>${esc(big)}</b>${small ? `<small>${esc(small)}</small>` : ''}</div>`
    : '';
}

/* ---------- Sound, voice, screen ---------- */
let ac = null,
  wake = null;
function beep(f = 880, d = 0.08) {
  if (!ac || !S.sound) return;
  try {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.value = f;
    g.gain.value = 0.15;
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + d);
  } catch (e) {}
}
function say(t) {
  if (!S.voice || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.rate = 1.1;
    speechSynthesis.speak(u);
  } catch (e) {}
}
async function keepAwake(on) {
  try {
    if (on && navigator.wakeLock) wake = await navigator.wakeLock.request('screen');
    else if (!on && wake) {
      await wake.release();
      wake = null;
    }
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (R && document.visibilityState === 'visible') keepAwake(true);
});
