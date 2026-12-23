/*
  Home page behaviour. Everything here is extra: with no JavaScript the page
  is complete, readable HTML.

  - The section rail (right edge) and the top bar's scrolled state: always.
  - Smooth scrolling (Lenis) and reveal animations (GSAP): with the 3D world.
  - Phones and tablets get the "lite" page (home-lite.css): no 3D, no GSAP, no
    Lenis, just light reveals that need no library.
  - The 3D world (world.js): only when the inline script in <head> marked the
    page "has-world" (WebGL2, motion allowed, no Save-Data). If it fails to
    start, the painted backdrop simply stays.
*/

const root = document.documentElement;
const motionOK = root.classList.contains('motion');
const wantWorld = root.classList.contains('has-world');

/* ---------- top bar and section rail ---------- */

const bar = document.querySelector('.site-bar');
const railLinks = [...document.querySelectorAll('.rail a')];
const sections = railLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);

function onScroll() {
  bar?.classList.toggle('is-scrolled', window.scrollY > 40);
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

if ('IntersectionObserver' in window && sections.length) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const id = '#' + e.target.id;
      railLinks.forEach((a) => {
        const on = a.getAttribute('href') === id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-45% 0px -45% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ---------- local time in Oyo, in the top bar ---------- */

const clockEl = document.querySelector('.bar-status .local-time');
if (clockEl && window.Intl) {
  const fmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });
  const tickClock = () => { clockEl.textContent = fmt.format(new Date()); };
  tickClock();
  setInterval(tickClock, 20000);
}

/* ---------- scroll progress for the world ---------- */

// Each [data-stops] section holds one or more camera stops. A stop is the
// scroll position where its section sits best in the viewport.
let stops = [0];

function computeStops() {
  const vh = window.innerHeight;
  const max = Math.max(0, document.documentElement.scrollHeight - vh);
  const out = [];
  document.querySelectorAll('[data-stops]').forEach((sec) => {
    const n = Number(sec.dataset.stops) || 1;
    const top = sec.getBoundingClientRect().top + window.scrollY;
    const h = sec.offsetHeight;
    const steps = sec.querySelectorAll(':scope > .wrap > .step');
    if (steps.length === n && n > 1) {
      // One stop per step: where that step sits centred in the viewport.
      steps.forEach((st) => out.push(st.getBoundingClientRect().top + window.scrollY + (st.offsetHeight - vh) / 2));
    } else if (n === 1) out.push(top + (h - vh) / 2);
    else {
      const a = top + vh * 0.05, b = top + h - vh * 1.05;
      for (let i = 0; i < n; i++) out.push(a + ((b - a) * i) / (n - 1));
    }
  });
  let prev = 0;
  stops = out.map((s, i) => {
    const v = i === 0 ? 0 : Math.max(prev, Math.min(max, s));
    prev = v;
    return v;
  });
}

// Where the page's words end on wide screens, as a fraction of the width:
// the world centres itself in the room to the right of that.
let textEdge = 0.5;
function measureText() {
  const W = window.innerWidth;
  let right = 0;
  document.querySelectorAll('.hero-copy, .scene .panel').forEach((el) => {
    right = Math.max(right, el.getBoundingClientRect().right);
  });
  textEdge = right > 0 ? right / W : 0.5;
}

// 0 at the first stop, 1 at the second, and so on. The camera rests a moment
// at each stop, then eases to the next.
function progress(y = window.scrollY) {
  const s = stops;
  if (s.length < 2 || y <= s[0]) return 0;
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i], b = s[i + 1];
    if (y < b) {
      const span = b - a;
      if (span <= 1) return i + 1;
      const rest = Math.min(span * 0.16, window.innerHeight * 0.14);
      let f = (y - a - rest) / Math.max(1, span - 2 * rest);
      f = Math.min(1, Math.max(0, f));
      return i + f * f * (3 - 2 * f);
    }
  }
  return s.length - 1;
}

// The scroll position that puts the camera at progress p (progress only ever grows with y).
function scrollForProgress(p) {
  let lo = 0, hi = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  for (let k = 0; k < 30; k++) {
    const mid = (lo + hi) / 2;
    if (progress(mid) < p) lo = mid; else hi = mid;
  }
  return hi;
}

let lenis = null;
function scrollToY(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.4 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

/* ---------- motion ---------- */

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.append(s);
  });
}

const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));

function pickTier() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  if (cores <= 4 || mem <= 2 || (small && mem <= 4)) return 'low';
  return 'high';
}

/* ---------- talking to the 3D world ---------- */

// Clicks and hovers reach the world only where the page has nothing of its own.
const CONTENT = 'a, button, input, textarea, select, label, .panel, .hero-copy, .contact, .site-bar, .rail, .site-foot, .ticker, .world-tip, dialog, .statement-card, .wish, .runaway';
const isFree = (el) => !(el instanceof Element) || !el.closest(CONTENT);

// A label that follows the pointer over things in the world.
const tip = document.createElement('div');
tip.className = 'world-tip';
tip.setAttribute('aria-hidden', 'true');
document.body.append(tip);
let tipLabel = null, sayTimer = 0;
// Beside the pointer, but never past the edge of the window.
let tipAt = { x: 0, y: 0 };
function placeTip(x = tipAt.x, y = tipAt.y) {
  tipAt = { x, y };
  const W = root.clientWidth, H = window.innerHeight, w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.setProperty('--x', `${Math.max(12, Math.min(x + 16, W - w - 16))}px`);
  tip.style.setProperty('--y', `${y + 18 + h > H - 12 ? Math.max(12, y - h - 12) : y + 18}px`);
}
window.addEventListener('pointermove', (e) => { if (wantWorld) placeTip(e.clientX, e.clientY); }, { passive: true });

function showLabel(label) {
  tipLabel = label;
  root.classList.toggle('world-hover', !!label);
  if (sayTimer) return; // a line the world just said stays up a moment
  tip.classList.remove('say');
  if (label) { tip.textContent = label; placeTip(); }
  tip.classList.toggle('on', !!label);
}

function sayLine(text, x, y) {
  tip.textContent = text;
  if (x != null) placeTip(x, y); else placeTip();
  tip.classList.add('on', 'say');
  clearTimeout(sayTimer);
  // Long lines stay up long enough to read.
  sayTimer = setTimeout(() => { sayTimer = 0; showLabel(tipLabel); }, Math.min(5200, 1100 + text.length * 55));
}

let lastClick = { x: null, y: null };
window.addEventListener('click', (e) => { lastClick = { x: e.clientX, y: e.clientY }; }, { capture: true });

const layerItems = [...document.querySelectorAll('.stack .layer')];
let litTimer = 0;
function lightLayer(i) {
  layerItems.forEach((li, j) => li.classList.toggle('is-lit', j === i));
  clearTimeout(litTimer);
  litTimer = setTimeout(() => lightLayer(-1), 4500);
}

function onPick(action, line) {
  if (line) sayLine(line, lastClick.x, lastClick.y);
  if (!action) return;
  if (action.href) {
    if (action.newTab) window.open(action.href, '_blank', 'noopener');
    else window.location.href = action.href;
  } else if (action.layer != null) {
    lightLayer(action.layer);
    // Each layer has its own stop, where its glass case opens.
    scrollToY(scrollForProgress(firstStop('stack') + action.layer));
  } else if (action.gallery) {
    setTimeout(openGallery, 650);
  } else if (action.wish) {
    showWish(lastClick.x, lastClick.y);
  } else if (action.runaway) {
    runAway();
  }
}

// Which camera stop a section's first stop is (sections before it each add theirs).
function firstStop(id) {
  let n = 0;
  for (const sec of document.querySelectorAll('[data-stops]')) {
    if (sec.id === id) return n;
    n += Number(sec.dataset.stops) || 1;
  }
  return 0;
}

/* ---------- the runaway boat: rowing off into the fog ---------- */

let worldRef = null;
const RUN_LINES = [
  "It's very quiet out here.",
  'Just you, the sea and the fog.',
  'Victor would have shipped your app by now.',
  'Somewhere back there, a developer is available for work.',
  'Still rowing. Arms are fine. Probably.',
  'Nobody has ever reached the end. There isn\u2019t one.',
  'The fog says hi.',
  'You could turn back. Just saying.',
];
const runBox = document.createElement('div');
runBox.className = 'runaway';
runBox.setAttribute('role', 'dialog');
runBox.setAttribute('aria-label', 'Running away from Victor');
runBox.innerHTML = `
  <p class="runaway-title">You ran away from Victor.</p>
  <p class="runaway-dist" aria-live="off"></p>
  <p class="runaway-line" aria-live="polite"></p>
  <div class="runaway-actions">
    <button type="button" class="btn" data-run="hire">Row back and hire Victor <span aria-hidden="true">&rarr;</span></button>
    <button type="button" class="runaway-quiet" data-run="back">Just take me back</button>
  </div>`;
document.body.append(runBox);
const runDist = runBox.querySelector('.runaway-dist'), runLine = runBox.querySelector('.runaway-line');
let running = null;

// The sea and the wind, made in the browser: no sound files to download.
// Waves are low rumbling noise that swells and falls; wind is airy noise
// whose pitch and loudness rise in gusts.
let sea = null;
function startSea() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    const ctx = sea?.ctx || new AC();
    ctx.resume?.();
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } // brown noise
    const white = ctx.createBuffer(1, len, ctx.sampleRate), wd = white.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    const loop = (b) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 3);
    master.connect(ctx.destination);
    // waves: lowpassed brown noise, a slow swell every ~7 seconds
    const waveLP = ctx.createBiquadFilter(); waveLP.type = 'lowpass'; waveLP.frequency.value = 520;
    const waveG = ctx.createGain(); waveG.gain.value = 0.55;
    const swell = ctx.createOscillator(); swell.frequency.value = 0.14;
    const swellAmt = ctx.createGain(); swellAmt.gain.value = 0.4;
    swell.connect(swellAmt).connect(waveG.gain); swell.start();
    loop(buf).connect(waveLP).connect(waveG).connect(master);
    // wind: bandpassed white noise, pitch and volume wandering in gusts
    const windBP = ctx.createBiquadFilter(); windBP.type = 'bandpass'; windBP.frequency.value = 700; windBP.Q.value = 0.9;
    const windG = ctx.createGain(); windG.gain.value = 0.07;
    loop(white).connect(windBP).connect(windG).connect(master);
    const gust = () => {
      if (!sea) return;
      const now = ctx.currentTime, dur = 2 + Math.random() * 4;
      windBP.frequency.linearRampToValueAtTime(450 + Math.random() * 900, now + dur);
      windG.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.12, now + dur);
      sea.gust = setTimeout(gust, dur * 1000);
    };
    sea = { ctx, master, gust: 0 };
    gust();
  } catch (e) { sea = null; }
}
function stopSea() {
  if (!sea) return;
  const { ctx, master } = sea;
  clearTimeout(sea.gust);
  sea = null;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
  setTimeout(() => ctx.close?.(), 1700);
}
function runAway() {
  if (!worldRef || running) return;
  running = { y: window.scrollY, line: 0, timers: [] };
  worldRef.runAway();
  startSea();
  lenis?.stop();
  root.classList.add('is-running');
  runLine.textContent = '';
  runLine.classList.remove('in');
  runBox.querySelectorAll('.runaway > *').forEach((el) => el.classList.remove('in'));
  // The card arrives a piece at a time once the boat is under way.
  [...runBox.children].forEach((el, i) => running.timers.push(setTimeout(() => el.classList.add('in'), 1600 + i * 700)));
  const tickDist = () => {
    const m = Math.round(worldRef.distance * 9);
    runDist.textContent = m < 1000 ? `${m} m from Victor, and counting` : `${(m / 1000).toFixed(2)} km from Victor, and counting`;
  };
  tickDist();
  running.timers.push(setInterval(tickDist, 250));
  const nextLine = () => {
    runLine.classList.remove('in');
    running.timers.push(setTimeout(() => {
      runLine.textContent = RUN_LINES[running.line++ % RUN_LINES.length];
      runLine.classList.add('in');
    }, 450));
  };
  running.timers.push(setTimeout(() => { nextLine(); running.timers.push(setInterval(nextLine, 7000)); }, 5200));
}
function comeBack(hire) {
  if (!running) return;
  running.timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
  const { y } = running;
  running = null;
  worldRef.comeBack();
  stopSea();
  root.classList.remove('is-running');
  runBox.querySelectorAll('.runaway > *').forEach((el) => el.classList.remove('in'));
  lenis?.start();
  if (hire) {
    scrollToY(document.documentElement.scrollHeight);
    const mail = document.querySelector('#contact .actions .btn');
    setTimeout(() => {
      mail?.classList.add('is-wished');
      setTimeout(() => mail?.classList.remove('is-wished'), 5000);
    }, 1500);
  } else window.scrollTo(0, y);
}
runBox.addEventListener('click', (e) => {
  const b = e.target.closest('[data-run]');
  if (b) comeBack(b.dataset.run === 'hire');
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && running) comeBack(false); });

/* ---------- the comet's wish, told one line at a time ---------- */

const wishBox = document.createElement('div');
wishBox.className = 'wish';
wishBox.setAttribute('role', 'status');
document.body.append(wishBox);
let wishTimers = [];
function hideWish() {
  wishTimers.forEach(clearTimeout);
  wishTimers = [];
  wishBox.classList.remove('on');
}
function showWish(x, y) {
  hideWish();
  wishBox.replaceChildren();
  const W = window.innerWidth, H = window.innerHeight;
  wishBox.style.setProperty('--x', `${Math.min(Math.max(16, (x ?? W / 2) + 18), W - 340)}px`);
  wishBox.style.setProperty('--y', `${Math.min(Math.max(80, (y ?? H / 3) + 14), H - 200)}px`);
  wishBox.classList.add('on');
  const steps = [
    () => { const p = document.createElement('p'); p.textContent = 'You wished to work with Victor.'; return p; },
    () => { const p = document.createElement('p'); p.textContent = 'Wish granted!'; return p; },
    () => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = 'Contact him now <span aria-hidden="true">&rarr;</span>';
      b.addEventListener('click', () => {
        hideWish();
        scrollToY(document.documentElement.scrollHeight);
        const mail = document.querySelector('#contact .actions .btn');
        setTimeout(() => {
          mail?.classList.add('is-wished');
          setTimeout(() => mail?.classList.remove('is-wished'), 5000);
        }, 1300);
      });
      return b;
    },
  ];
  steps.forEach((make, i) => wishTimers.push(setTimeout(() => {
    const el = make();
    wishBox.append(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  }, 200 + i * 1000)));
  wishTimers.push(setTimeout(hideWish, 200 + steps.length * 1000 + 8000));
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideWish(); });

/* ---------- the cottage: a photo gallery ---------- */

const gallery = document.querySelector('dialog.gallery');
function openGallery() {
  if (!gallery || gallery.open) return;
  gallery.showModal();
  gallery.querySelector('.gallery-strip')?.focus({ preventScroll: true });
}
if (gallery) {
  const strip = gallery.querySelector('.gallery-strip');
  gallery.querySelector('.gallery-close')?.addEventListener('click', () => gallery.close());
  gallery.addEventListener('click', (e) => { if (e.target === gallery) gallery.close(); }); // the dim backdrop
  gallery.querySelectorAll('.gallery-nav button').forEach((b) => b.addEventListener('click', () => {
    strip.scrollBy({ left: Number(b.dataset.dir) * strip.clientWidth * 0.8, behavior: 'smooth' });
  }));
  // A mouse wheel scrolls the strip sideways.
  strip.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strip.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  // While it's open the page underneath stays put.
  gallery.addEventListener('close', () => { lenis?.start(); root.classList.remove('gallery-open'); });
  new MutationObserver(() => { if (gallery.open) { lenis?.stop(); root.classList.add('gallery-open'); } })
    .observe(gallery, { attributes: true, attributeFilter: ['open'] });
}
document.querySelectorAll('[data-gallery]').forEach((b) => b.addEventListener('click', openGallery));

/* ---------- GitHub contributions, one square a day ---------- */

async function drawCommits() {
  const fig = document.querySelector('.commits');
  if (!fig) return;
  try {
    const d = await (await fetch(fig.dataset.src)).json();
    const grid = fig.querySelector('.commits-grid');
    const start = new Date(d.start + 'T00:00:00Z');
    const fmt = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const frag = document.createDocumentFragment();
    // The calendar starts on a Sunday, so day i sits in week i / 7, row i % 7.
    d.counts.forEach((c, i) => {
      const sq = document.createElement('i');
      sq.dataset.l = d.levels[i];
      sq.style.setProperty('--w', Math.floor(i / 7));
      const day = fmt.format(new Date(start.getTime() + i * 864e5));
      sq.title = `${c ? c : 'No'} contribution${c === 1 ? '' : 's'} on ${day}`;
      frag.append(sq);
    });
    grid.append(frag);
    grid.style.gridTemplateColumns = `repeat(${Math.ceil(d.counts.length / 7)}, minmax(7px, 1fr))`;
    fig.querySelector('.commits-total').textContent = d.total.toLocaleString('en');
    grid.scrollLeft = grid.scrollWidth; // on narrow screens, start at the newest week
    new IntersectionObserver((es, io) => {
      if (es.some((e) => e.isIntersecting)) { grid.classList.add('is-in'); io.disconnect(); }
    }, { threshold: 0.3 }).observe(grid);
  } catch { /* the total in the HTML still stands */ }
}
drawCommits();

// Pointing at a list item lights up its twin in the world, and the other way round.
function linkLists(world) {
  const hook = (els, kind) => els.forEach((el, i) => {
    el.addEventListener('mouseenter', () => world.focus(kind, i));
    el.addEventListener('mouseleave', () => world.focus(null));
    el.addEventListener('focusin', () => world.focus(kind, i));
    el.addEventListener('focusout', () => world.focus(null));
  });
  hook([...document.querySelectorAll('#apps .item')], 'app');
  hook([...document.querySelectorAll('#websites .item')], 'site');
  hook(layerItems, 'layer');
}

async function startWorld() {
  const canvas = document.querySelector('.world-canvas');
  if (!canvas) return;
  const relayout = () => { computeStops(); measureText(); };
  relayout();
  new ResizeObserver(relayout).observe(document.body);
  window.addEventListener('resize', relayout);
  try {
    const { createWorld } = await import('./world.js');
    const world = await createWorld(canvas, {
      tier: pickTier(),
      getProgress: progress,
      getTextEdge: () => textEdge,
      isFree,
      onHover: showLabel,
      onPick,
      onReady: () => root.classList.add('world-ready'),
    });
    linkLists(world);
    worldRef = world;
  } catch (err) {
    console.warn('3D world unavailable, keeping the painted backdrop.', err);
    root.classList.remove('has-world');
    root.classList.add('lite');
    window.ScrollTrigger?.refresh();
  }
}

// The page without the world: sections ease in, and the statement's words light
// up as they cross the screen.
function startLite() {
  root.classList.remove('motion-pending');
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '99999px 0px -8% 0px' });
  document.querySelectorAll('.scene-journey .step .panel, #apps .sec-head, #apps .item, #websites .sec-head, #websites .item, .scene-stack .sec-head, .scene-stack .stack, .panel-how, .contact').forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen: leave it be
    el.classList.add('lv');
    io.observe(el);
  });
  const text = document.querySelector('.statement-text');
  if (!text) return;
  const light = lightWords(text, 0.45);
  let queued = false;
  const draw = () => {
    queued = false;
    const r = text.getBoundingClientRect(), vh = window.innerHeight;
    if (r.bottom < -vh || r.top > vh * 2) return;
    light(Math.min(1, Math.max(0, (vh * 0.86 - r.top) / (r.height + vh * 0.32))));
  };
  window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
  draw();
}

// Splits a paragraph into words; the returned function lights them from first
// to last as k goes from 0 to 1, the newest few glowing amber. `dim` is how
// visible a word is before its turn.
function lightWords(text, dim = 0.16) {
  const words = text.textContent.trim().split(/\s+/);
  text.textContent = '';
  // Screen readers get the sentence whole; the word-by-word spans are for the eyes only.
  const said = document.createElement('span');
  said.textContent = words.join(' ');
  said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  text.append(said);
  const spans = words.map((w, i) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = w;
    text.append(s, i < words.length - 1 ? ' ' : '');
    return s;
  });
  const shown = new Array(spans.length).fill(-1);
  return (at) => {
    const lit = at * (spans.length + 2);
    spans.forEach((s, i) => {
      const k = Math.min(1, Math.max(0, lit - i));
      const q = Math.round(k * 20);
      if (q === shown[i]) return;
      shown[i] = q;
      s.style.opacity = (dim + (1 - dim) * k).toFixed(2);
      s.classList.toggle('hot', k > 0 && lit - i < 2.2 && lit < spans.length + 1.5);
    });
  };
}

// "What I do": the card unfolds towards you, its words light up one by one as
// you scroll, then it folds away upwards. All driven by scroll position.
function foldStatement(ScrollTrigger) {
  const sec = document.querySelector('.statement');
  const card = sec?.querySelector('.statement-card');
  const text = sec?.querySelector('.statement-text');
  if (!card || !text) return;
  const light = lightWords(text);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const render = (p) => {
    const inK = sm(0.06, 0.3, p), outK = sm(0.76, 0.97, p);
    if (outK > 0) {
      card.style.transformOrigin = '50% 0%';
      card.style.transform = `translateY(${-outK * 8}vh) rotateX(${outK * 78}deg) scale(${1 - outK * 0.06})`;
      card.style.opacity = String(1 - sm(0.6, 1, outK));
      card.style.setProperty('--shade', (outK * 0.75).toFixed(3));
      card.style.setProperty('--shade-dir', '0deg');
    } else {
      card.style.transformOrigin = '50% 100%';
      card.style.transform = `translateY(${(1 - inK) * 10}vh) rotateX(${-(1 - inK) * 82}deg) scale(${0.9 + inK * 0.1})`;
      card.style.opacity = String(sm(0, 0.35, inK));
      card.style.setProperty('--shade', ((1 - inK) * 0.75).toFixed(3));
      card.style.setProperty('--shade-dir', '180deg');
    }
    light(sm(0.28, 0.72, p));
  };
  render(0);
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate: (st) => render(st.progress), onRefresh: (st) => render(st.progress) });
}

async function startMotion() {
  try {
    await Promise.all([loadScript('/assets/lib/gsap.min.js'), loadScript('/assets/lib/lenis.min.js')]);
    await loadScript('/assets/lib/ScrollTrigger.min.js');
  } catch {
    root.classList.remove('motion-pending');
    return false;
  }
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);

  lenis = new Lenis({ lerp: 0.09, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Hero: the opening lines rise in.
  const intro = gsap.utils.toArray('.reveal-load');
  gsap.set(intro, { autoAlpha: 0, y: 28 });
  root.classList.remove('motion-pending');
  gsap.to(intro, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, delay: 0.1 });

  // Panels further down rise in as they arrive.
  gsap.utils.toArray('.reveal').forEach((el) => {
    gsap.from(el, {
      autoAlpha: 0, y: 48, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
  foldStatement(ScrollTrigger);
  gsap.utils.toArray('.reveal-list').forEach((list) => {
    gsap.from(list.children, {
      autoAlpha: 0, y: 22, duration: 0.8, ease: 'power2.out', stagger: 0.06,
      scrollTrigger: { trigger: list, start: 'top 85%', once: true },
    });
  });
  return true;
}

if (motionOK && !wantWorld) startLite();
if (motionOK && wantWorld) {
  startMotion().then(() => {
    // Build the 3D world only once the page itself has loaded, so the words show first.
    if (document.readyState === 'complete') idle(startWorld);
    else window.addEventListener('load', () => idle(startWorld), { once: true });
  });
}
