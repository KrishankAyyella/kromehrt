/* ============================================================
   KROMEHRT v2 — interactions
   gate · heart + smoke · dive · LED walls · player · beat sync
   ============================================================ */
{
const C = window.KROME;
const I = window.ICONS || {};
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 3);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const pad = n => String(n).padStart(2, '0');
const icon = k => I[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>` : '';

const PLAT = {
  soundcloud: { name: 'SoundCloud', icon: 'soundcloud' },
  youtube: { name: 'YouTube', icon: 'youtube' },
  spotify: { name: 'Spotify', icon: 'spotify' },
  apple: { name: 'Apple Music', icon: 'applemusic' },
};
const trackLink = (t, k) => k === 'youtube' ? (t.youtube ? `https://youtu.be/${t.youtube}` : C.links.youtube) : (t[k] || C.links[k] || null);

/* ---------- build: hero letters, marquee ---------- */
$('.letters').innerHTML = [...C.artist].map((ch, i) => `<i style="--i:${i}">${esc(ch)}</i>`).join('');
$('#dive-lines').innerHTML = C.tracks.map((t, i) => `<p class="line" data-at="${(.14 + i * .2).toFixed(2)}">${esc(t.title)}</p>`).join('');
$('#trackcount').textContent = `${C.tracks.length} ${C.tracks.length === 1 ? 'song' : 'songs'}`;
$('#yr').textContent = new Date().getFullYear();

/* ---------- build: LED walls ---------- */
$('#chambers').innerHTML = C.tracks.map((t, i) => {
  const st = { block: 'a', spaced: 's', gothic: 'b' }[t.style] || 'a';
  const alt = st === 'b' ? 'a' : 'b';
  const rowWords = [t.title, C.artist, t.title, C.artist];
  const rows = rowWords.map((w, r) => {
    const txt = Array(5).fill(0).map((_, k) => `<em class="${k % 2 ? 'o' : ''}">${esc(w)}</em>`).join(' ');
    return `<div class="w-row" style="--d:${14 + r * 3}s;--side:${r % 2 ? -1 : 1}"><span class="${r % 2 ? alt : st}">${txt} ${txt} </span></div>`;
  }).join('');
  const chips = Object.keys(PLAT).map(k => {
    const url = trackLink(t, k), p = PLAT[k];
    return url ? `<a class="ic" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(t.title)} on ${p.name}" title="${p.name}">${icon(p.icon)}</a>`
      : `<button type="button" class="ic soon" data-soon="${p.name}" aria-label="${p.name}, coming soon" title="${p.name}, coming soon">${icon(p.icon)}</button>`;
  }).join('');
  const meta = [`Track ${pad(i + 1)}`, t.year].filter(Boolean).join(' · ');
  const w0 = (t.wall && t.wall[0]) || ['#000', t.color];
  return `<article class="wall st-${st}" id="track-${i + 1}" style="--c:${esc(t.color)};--bg:${esc(w0[0])};--fg:${esc(w0[1])}" aria-label="${esc(t.title)}">
    <div class="w-stick">
      <div class="w-rows" aria-hidden="true">${rows}</div>
      <div class="w-card">
        <div class="w-cover"><img src="${esc(t.cover)}" alt="${esc(t.title)} cover art by KROMEHRT" width="1000" height="1000" decoding="async"></div>
        <span class="w-meta">${meta}</span>
        <h3 class="w-title">${esc(t.title)}</h3>
        <div class="w-act"><button type="button" class="play" data-i="${i}">Play</button>${chips}</div>
      </div>
    </div>
  </article>`;
}).join('');

const walls = $$('.wall').map((el, i) => ({ el, i, t: C.tracks[i], stick: el.querySelector('.w-stick'), card: el.querySelector('.w-card'), k: -1, drop: 0, vis: false, s: '' }));
// reveal + pause offscreen animation with an observer instead of per-frame scroll maths
const wio = new IntersectionObserver(es => es.forEach(e => {
  const w = walls.find(x => x.el === e.target); if (!w) return;
  w.vis = e.isIntersecting;
  w.el.classList.toggle('live', e.isIntersecting);
  if (e.isIntersecting && e.intersectionRatio > .3) w.el.classList.add('seen');
}), { threshold: [0, .3] });
walls.forEach(w => wio.observe(w.el));

/* ---------- build: listen + socials ---------- */
$('#plats').innerHTML = Object.keys(PLAT).map(k => {
  const url = C.links[k], p = PLAT[k];
  return url
    ? `<li><a class="plat" href="${esc(url)}" target="_blank" rel="noopener">${icon(p.icon)}<b>${p.name}</b><span>Stream now ↗</span></a></li>`
    : `<li><button type="button" class="plat soon" data-soon="${p.name}" style="width:100%;background:none;border:0;text-align:left">${icon(p.icon)}<b>${p.name}</b><span>Out soon</span></button></li>`;
}).join('');
const SOC = { soundcloud: 'SoundCloud', youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok', spotify: 'Spotify', apple: 'Apple Music' };
$('#socials').innerHTML = Object.keys(SOC).filter(k => C.links[k]).map(k =>
  `<a class="chip" href="${esc(C.links[k])}" target="_blank" rel="noopener">${icon(k === 'apple' ? 'applemusic' : k)}${SOC[k]}</a>`).join('');

/* ---------- toast + share ---------- */
let toastT;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
document.addEventListener('click', e => { const s = e.target.closest('[data-soon]'); if (s) toast(`${s.dataset.soon} drop is coming. Stream on SoundCloud for now.`); });
$('#share').addEventListener('click', async () => {
  const data = { title: 'KROMEHRT', text: 'Step inside.', url: location.href.split('#')[0] };
  try { if (navigator.share) { await navigator.share(data); return; } await navigator.clipboard.writeText(data.url); toast('Link copied'); }
  catch (err) { if (err && err.name !== 'AbortError') toast(data.url); }
});

/* ---------- audio ---------- */
let actx;
function thump(when = 0, vol = 1, f0 = 90) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(36, t + .18);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9 * vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .35);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .4);
  } catch (_) {}
}

/* ---------- beat engine ---------- */
let playing = -1, playStart = 0, kick = 0, restBpm = 64, heartBpm = 64;
function beatAt(now) {
  if (playing >= 0) { const ph = (((now - playStart) / 1000) * (C.tracks[playing].bpm || 140) / 60) % 1; return Math.exp(-ph * 7); }
  const ph = ((now / 1000) * heartBpm / 60) % 1;
  return .38 * (Math.exp(-ph * 16) + (ph > .2 ? .65 * Math.exp(-(ph - .2) * 16) : 0));
}

/* ---------- tilt + pointer (mouse, touch drag, gyro) ---------- */
const tilt = [0, 0], ptr = [0, 0]; let ptrSpeed = 0, lastMove = -1e9;
function setPtr(cx, cy) {
  const mn = Math.min(innerWidth, innerHeight);
  const x = (cx - innerWidth / 2) / mn, y = -(cy - innerHeight / 2) / mn;
  ptrSpeed = Math.min(1, ptrSpeed + Math.hypot(x - ptr[0], y - ptr[1]) * 4);
  ptr[0] = x; ptr[1] = y; lastMove = performance.now();
}
addEventListener('pointermove', e => {
  setPtr(e.clientX, e.clientY);
  if (e.pointerType === 'mouse') { tilt[0] = (e.clientX / innerWidth - .5) * 1.2; tilt[1] = (e.clientY / innerHeight - .5); }
}, { passive: true });
addEventListener('touchmove', e => { const t = e.touches[0]; if (t) setPtr(t.clientX, t.clientY); }, { passive: true });
function onOrient(e) { if (e.gamma == null) return; tilt[0] = clamp(e.gamma / 40, -1, 1); tilt[1] = clamp((e.beta - 50) / 40, -1, 1); }
function enableGyro() {
  try {
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().then(s => { if (s === 'granted') addEventListener('deviceorientation', onOrient); }).catch(() => {});
    else if (D) addEventListener('deviceorientation', onOrient);
  } catch (_) {}
}

/* ---------- start: no gate, the hero comes straight in ---------- */
document.body.classList.add('entered');
requestAnimationFrame(() => setTimeout(() => $('.hero').classList.add('in'), 120));
// motion sensors need a tap on iPhone: ask on the first touch anywhere
addEventListener('pointerdown', () => enableGyro(), { once: true });

/* ---------- hero: tap the heart ---------- */
$('.hero').addEventListener('pointerdown', e => {
  if (e.target.closest('a,button')) return;
  heartBpm = Math.min(150, heartBpm + 16); kick = 1;
});

/* ---------- hero glitch ---------- */
const nameEl = $('.name');
function glitch() { nameEl.classList.remove('glitch'); void nameEl.offsetWidth; nameEl.classList.add('glitch'); setTimeout(() => nameEl.classList.remove('glitch'), 300); }
if (!reduce) (function loopG() { setTimeout(() => { glitch(); loopG(); }, 6000 + Math.random() * 6000); })();

/* ---------- LED wall: tap to drop ---------- */
walls.forEach(w => w.stick.addEventListener('pointerdown', e => {
  if (e.target.closest('.w-card')) return;
  w.drop = performance.now(); w.el.classList.add('drop'); kick = 1; thump(0, 1, 120);
}));

/* ---------- player ---------- */
const P = { el: $('#player'), frame: $('#pl-frame'), idx: -1, src: null, widget: null };
let scApi;
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
function setPlaying(i) {
  playing = i; playStart = performance.now();
  walls.forEach(w => w.el.classList.toggle('playing', w.i === i));
  $$('.play').forEach(b => b.textContent = (+b.dataset.i === i) ? 'Pause' : 'Play');
}
function mount(src) {
  const t = C.tracks[P.idx]; P.src = src; P.widget = null;
  $('#tab-sc').setAttribute('aria-selected', src === 'soundcloud');
  $('#tab-yt').setAttribute('aria-selected', src === 'youtube');
  const note = $('#pl-note');
  if (src === 'soundcloud') {
    const col = (t.color || '#ff1a2d').replace('#', '');
    P.frame.innerHTML = `<iframe title="${esc(t.title)} on SoundCloud" allow="autoplay; encrypted-media" height="166"
      src="https://w.soundcloud.com/player/?url=${encodeURIComponent(t.soundcloud)}&color=%23${col}&auto_play=true&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false&visual=false"></iframe>`;
    note.innerHTML = `Not starting? Tap play in the player, or <a href="${esc(t.soundcloud)}" target="_blank" rel="noopener">open SoundCloud ↗</a>`;
    const ifr = P.frame.querySelector('iframe');
    (scApi = scApi || loadScript('https://w.soundcloud.com/player/api.js')).then(() => {
      if (!window.SC || P.frame.querySelector('iframe') !== ifr) return;
      const w = window.SC.Widget(ifr); P.widget = w; const E = window.SC.Widget.Events;
      w.bind(E.PLAY, () => setPlaying(P.idx)); w.bind(E.PAUSE, () => setPlaying(-1)); w.bind(E.FINISH, () => setPlaying(-1));
    }).catch(() => {});
  } else {
    P.frame.innerHTML = `<iframe class="yt" title="${esc(t.title)} on YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen
      src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(t.youtube)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"></iframe>`;
    note.innerHTML = `<a href="https://youtu.be/${esc(t.youtube)}" target="_blank" rel="noopener">Watch on YouTube ↗</a>`;
    const ifr = P.frame.querySelector('iframe');
    ifr.addEventListener('load', () => { try { ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch (_) {} });
  }
  setPlaying(P.idx);
}
addEventListener('message', e => {
  if (!/youtube/.test(e.origin)) return;
  try { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; const st = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState; if (st === 1) setPlaying(P.idx); else if (st === 2 || st === 0) setPlaying(-1); } catch (_) {}
});
function openPlayer(i) {
  const t = C.tracks[i];
  if (P.idx === i && P.el.classList.contains('open')) { if (P.widget) { P.widget.toggle(); return; } if (playing === i) { closePlayer(); return; } }
  P.idx = i;
  $('#pl-title').textContent = t.title; $('#pl-cover').src = t.cover;
  $('#tab-sc').disabled = !t.soundcloud; $('#tab-yt').disabled = !t.youtube;
  P.el.style.setProperty('--tint', t.color);
  P.el.classList.add('open'); P.el.classList.remove('mini'); P.el.setAttribute('aria-hidden', 'false');
  mount(t.soundcloud ? 'soundcloud' : 'youtube');
}
function closePlayer() { P.el.classList.remove('open'); P.el.setAttribute('aria-hidden', 'true'); P.frame.innerHTML = ''; P.idx = -1; P.widget = null; setPlaying(-1); }
document.addEventListener('click', e => { const b = e.target.closest('.play'); if (b) openPlayer(+b.dataset.i); });
$('#pl-close').addEventListener('click', closePlayer);
$('#pl-min').addEventListener('click', () => P.el.classList.toggle('mini'));
$$('.pl-tabs button').forEach(b => b.addEventListener('click', () => { if (!b.disabled && P.src !== b.dataset.src) mount(b.dataset.src); }));
addEventListener('keydown', e => { if (e.key === 'Escape' && P.el.classList.contains('open')) closePlayer(); });

/* ---------- custom cursor (desktop) ---------- */
let cur = null; const cpos = [innerWidth / 2, innerHeight / 2], ctar = [...cpos];
if (!coarse && !reduce) {
  cur = document.createElement('div'); cur.className = 'cur'; document.body.appendChild(cur);
  addEventListener('pointermove', e => { ctar[0] = e.clientX; ctar[1] = e.clientY; }, { passive: true });
  document.addEventListener('pointerover', e => cur.classList.toggle('big', !!e.target.closest('a,button,.hero')));
}

/* ---------- main loop ---------- */
const dive = $('.dive'), lines = $$('.line'), listen = $('#listen');
const RED = hex('#ff1a2d');
// colour schemes for the LED walls: [background, text], from config
const schemes = t => t.wall || [['#000', t.color], [t.color, '#000'], ['#000', '#fff'], ['#fff', '#000']];
let rootTint = '';
let lastBpm = -1, lastHb = -1, last = performance.now();
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const H = window.HEART, vh = innerHeight;
  heartBpm += (restBpm - heartBpm) * dt * .12;
  const b = Math.max(beatAt(now), kick); kick *= Math.pow(.03, dt);

  // dive
  const dr = dive.getBoundingClientRect();
  const dp = clamp(-dr.top / (dr.height - vh));
  lines.forEach(l => l.classList.toggle('on', dp > +l.dataset.at && dp < .97));

  // walls
  let tint = RED, active = null, covered = false;
  walls.forEach(w => {
    if (!w.vis) return;
    const r = w.el.getBoundingClientRect();
    if (r.top < vh * .5 && r.bottom > vh * .5) active = w;
    if (r.top <= vh * .15 && r.bottom >= vh * .85) covered = true;
    // strobe only while the song plays or the wall is dropped; hard cuts, under 3 per second
    const isPlay = playing === w.i, dropping = now - w.drop < 1600;
    if (!dropping && w.el.classList.contains('drop')) w.el.classList.remove('drop');
    const S = schemes(w.t);
    let s = S[0];
    if ((isPlay || dropping) && !reduce) {
      const bpm = isPlay ? (w.t.bpm || 140) : 128;
      const k = Math.floor(((isPlay ? now - playStart : now) / 1000) * bpm / 60);
      s = S[k % S.length];
    }
    const key = s[0] + s[1];
    if (key !== w.s) { w.s = key; w.el.style.setProperty('--bg', s[0]); w.el.style.setProperty('--fg', s[1]); }
    if (w === active || isPlay) {
      w.card.style.transform = `scale(${(1 + (isPlay ? b : 0) * .025).toFixed(3)})`;
      const cv = w.card.firstElementChild;
      cv.style.transform = `perspective(900px) rotateY(${(tilt[0] * 12).toFixed(1)}deg) rotateX(${(-tilt[1] * 10).toFixed(1)}deg)`;
    }
  });
  if (active) tint = hex(active.t.color); else if (playing >= 0) tint = hex(C.tracks[playing].color);
  const rt = active ? active.t.color : '#ff1a2d';
  if (rt !== rootTint) { rootTint = rt; document.documentElement.style.setProperty('--tint', rt); }

  // after the walls: heart comes back for the outro
  const lr = listen.getBoundingClientRect();
  const outro = clamp((vh - lr.top) / vh);

  if (H) {
    H.hidden = covered;
    H.zoom = dp * (1 - outro);
    H.heart = Math.max(1 - sstep(.45, .8, dp), outro * .9);
    H.fog = sstep(.35, .9, dp) * (1 - outro);
    H.beat = b;
    H.push += (ptrSpeed - H.push) * .08; ptrSpeed *= Math.pow(.05, dt);
    if (now - lastMove > 3000) { const k = now / 1000; H.ptr[0] = Math.sin(k * .4) * .5; H.ptr[1] = Math.sin(k * .3) * .3; } else { H.ptr[0] = ptr[0]; H.ptr[1] = ptr[1]; }
    H.tilt[0] = tilt[0]; H.tilt[1] = tilt[1];
    H.tint[0] = tint[0]; H.tint[1] = tint[1]; H.tint[2] = tint[2];
  }
  if (cur) { cpos[0] += (ctar[0] - cpos[0]) * .2; cpos[1] += (ctar[1] - cpos[1]) * .2; cur.style.transform = `translate(${cpos[0]}px,${cpos[1]}px) scale(${1 + b * .25})`; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
