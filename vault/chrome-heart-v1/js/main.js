/* ============================================================
   KROMEHRT — interactions
   gate · scroll choreography · cover effects · player · beat sync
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
const icon = (k) => I[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>` : '';

const PLAT = {
  soundcloud: { name: 'SoundCloud', icon: 'soundcloud' },
  youtube: { name: 'YouTube', icon: 'youtube' },
  spotify: { name: 'Spotify', icon: 'spotify' },
  apple: { name: 'Apple Music', icon: 'applemusic' },
};
function trackLink(t, k) {
  if (k === 'youtube') return t.youtube ? `https://youtu.be/${t.youtube}` : C.links.youtube;
  return t[k] || C.links[k] || null;
}

/* ---------- build: hero letters, marquee ---------- */
$('.letters').innerHTML = [...C.artist].map((ch, i) => `<i style="--i:${i}">${esc(ch)}</i>`).join('');
const mqWords = [C.artist, ...C.tracks.map(t => t.title)];
const mqHalf = Array(3).fill(mqWords).flat().map(w => `<span>${esc(w)}</span><span>♥</span>`).join('');
$('#mq').innerHTML = mqHalf + mqHalf;
$('#trackcount').textContent = `${C.tracks.length} ${C.tracks.length === 1 ? 'song' : 'songs'}`;
$('#yr').textContent = new Date().getFullYear();

/* ---------- build: chambers ---------- */
const N = coarse ? 4 : 5;
const svgDefs = $('#melt').parentNode;
function coverMarkup(t, i) {
  const alt = `${esc(t.title)} cover art by KROMEHRT`;
  const src = esc(t.cover);
  if (t.effect === 'shatter') {
    let tiles = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      tiles += `<b style="background-image:url('${src}');background-position:${x / (N - 1) * 100}% ${y / (N - 1) * 100}%"></b>`;
    }
    return `<img class="sr" src="${src}" alt="${alt}"><div class="tiles" style="--n:${N}">${tiles}</div>`;
  }
  if (t.effect === 'split') {
    return `<div class="ch base"></div><div class="ch r"><img src="${src}" alt="${alt}"></div><div class="ch c"><img src="${src}" alt=""></div>`;
  }
  return `<img src="${src}" alt="${alt}" style="filter:url(#melt-${i})">`;
}
$('#chambers').innerHTML = C.tracks.map((t, i) => {
  const chips = Object.keys(PLAT).map(k => {
    const url = trackLink(t, k), p = PLAT[k];
    return url
      ? `<a class="chip" href="${esc(url)}" target="_blank" rel="noopener">${icon(p.icon)}${p.name}</a>`
      : `<button type="button" class="chip soon" data-soon="${p.name}">${icon(p.icon)}${p.name} <small>soon</small></button>`;
  }).join('');
  const meta = [`Track ${pad(i + 1)}`, t.year].filter(Boolean).join(' · ');
  return `<article class="chamber fx-${esc(t.effect)}" id="track-${i + 1}" style="--c:${esc(t.color)}" aria-label="${esc(t.title)}">
    <div class="ch-stick">
      <div class="ch-num" aria-hidden="true">${pad(i + 1)}</div>
      <div class="art"><div class="art-in">
        <div class="disc" aria-hidden="true"></div>
        <div class="cover-wrap"><div class="cover">${coverMarkup(t, i)}</div></div>
      </div></div>
      <div class="ch-info">
        <span class="ch-label">${meta}</span>
        <h3 class="ch-title" data-t="${esc(t.title)}">${esc(t.title)}</h3>
        <div class="ch-act"><button type="button" class="play" data-i="${i}">Play</button>${chips}</div>
      </div>
    </div>
  </article>`;
}).join('');

// one melt filter per melt chamber, so they animate independently
C.tracks.forEach((t, i) => {
  if (t.effect !== 'melt') return;
  const f = $('#melt').cloneNode(true);
  f.id = `melt-${i}`;
  f.querySelector('feTurbulence').id = `melt-turb-${i}`;
  f.querySelector('feDisplacementMap').id = `melt-disp-${i}`;
  svgDefs.appendChild(f);
});

const chambers = $$('.chamber').map((el, i) => {
  const t = C.tracks[i];
  const tiles = [...el.querySelectorAll('.tiles b')].map(() => ({
    x: (Math.random() - .5) * 2.4, y: (Math.random() - .5) * 2.4 - .4, z: Math.random() * 600 + 200,
    r: (Math.random() - .5) * 140, rx: (Math.random() - .5) * 180,
  }));
  return {
    el, t, i, tiles, tileEls: [...el.querySelectorAll('.tiles b')],
    info: el.querySelector('.ch-info'), artIn: el.querySelector('.art-in'), cover: el.querySelector('.cover'),
    r: el.querySelector('.ch.r'), c: el.querySelector('.ch.c'),
    disp: document.getElementById(`melt-disp-${i}`), turb: document.getElementById(`melt-turb-${i}`),
    title: el.querySelector('.ch-title'), scrambled: false, e: -1,
  };
});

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

/* ---------- toast ---------- */
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
}
document.addEventListener('click', e => {
  const s = e.target.closest('[data-soon]');
  if (s) toast(`${s.dataset.soon} drop is coming. Stream on SoundCloud for now.`);
});

/* ---------- share ---------- */
$('#share').addEventListener('click', async () => {
  const data = { title: 'KROMEHRT', text: 'Step inside the Chrome Heart.', url: location.href.split('#')[0] };
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText(data.url); toast('Link copied');
  } catch (err) { if (err && err.name !== 'AbortError') toast(data.url); }
});

/* ---------- audio: synthesized heartbeat on enter ---------- */
let actx;
function thump(when = 0, vol = 1) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + .18);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * vol, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + .35);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .4);
  } catch (_) {}
}

/* ---------- beat engine ---------- */
let playing = -1, playStart = 0, kick = 0;
function beatAt(now) {
  if (playing >= 0) {
    const bpm = C.tracks[playing].bpm || 140;
    const ph = (((now - playStart) / 1000) * bpm / 60) % 1;
    return Math.exp(-ph * 7);
  }
  const ph = ((now / 1000) * 66 / 60) % 1;   // resting heart rate
  return 0.32 * (Math.exp(-ph * 16) + (ph > 0.2 ? 0.65 * Math.exp(-(ph - 0.2) * 16) : 0));
}

/* ---------- tilt: mouse + gyro ---------- */
const tilt = [0, 0];
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  tilt[0] = (e.clientX / innerWidth - .5) * 1.2; tilt[1] = (e.clientY / innerHeight - .5) * 1.0;
}, { passive: true });
function onOrient(e) {
  if (e.gamma == null) return;
  tilt[0] = clamp(e.gamma / 40, -1, 1); tilt[1] = clamp((e.beta - 50) / 40, -1, 1);
}
function enableGyro() {
  try {
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') {
      D.requestPermission().then(s => { if (s === 'granted') addEventListener('deviceorientation', onOrient); }).catch(() => {});
    } else if (D) addEventListener('deviceorientation', onOrient);
  } catch (_) {}
}

/* ---------- gate ---------- */
const fill = $('#gate-fill'), enter = $('#enter');
let loaded = 0;
const bump = v => { loaded = Math.max(loaded, v); fill.style.width = loaded + '%'; if (loaded >= 100) enter.classList.add('ready'); };
bump(25);
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => bump(70));
Promise.all(C.tracks.map(t => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = t.cover; })))
  .then(() => bump(100));
setTimeout(() => bump(100), 3500);  // never trap anyone behind the gate

function doEnter() {
  if (document.body.classList.contains('entered')) return;
  thump(0, 1); thump(.22, .7);
  kick = 1;
  enableGyro();
  $('#gate').classList.add('gone');
  document.body.classList.remove('locked'); document.body.classList.add('entered');
  setTimeout(() => $('.hero').classList.add('in'), 250);
  setTimeout(() => $('#gate').remove(), 1400);
}
enter.addEventListener('click', doEnter);
if (reduce) { bump(100); }

/* ---------- hero glitch ---------- */
const nameEl = $('.name');
function glitch() {
  nameEl.classList.remove('glitch'); void nameEl.offsetWidth; nameEl.classList.add('glitch');
  setTimeout(() => nameEl.classList.remove('glitch'), 300);
}
if (!reduce) (function loopG() { setTimeout(() => { glitch(); loopG(); }, 2200 + Math.random() * 3200); })();

/* ---------- text scramble ---------- */
function scramble(el) {
  const final = el.dataset.t, glyphs = '†✝♱KROMEHRT#%&¥$@!?/\\<>';
  let f = 0; const total = 22;
  el.classList.add('scr');
  (function step() {
    el.textContent = [...final].map((ch, i) => ch === ' ' ? ' ' : (f / total > i / final.length ? ch : glyphs[Math.random() * glyphs.length | 0])).join('');
    if (++f <= total) requestAnimationFrame(step); else { el.textContent = final; el.classList.remove('scr'); }
  })();
}

/* ---------- player ---------- */
const P = { el: $('#player'), frame: $('#pl-frame'), idx: -1, src: null, widget: null };
let scApi;
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
function setPlaying(i) {
  playing = i; playStart = performance.now();
  chambers.forEach(c => c.el.classList.toggle('playing', c.i === i));
  $$('.play').forEach(b => b.textContent = (+b.dataset.i === i) ? 'Pause' : 'Play');
}
function mount(src) {
  const t = C.tracks[P.idx]; P.src = src; P.widget = null;
  $('#tab-sc').setAttribute('aria-selected', src === 'soundcloud');
  $('#tab-yt').setAttribute('aria-selected', src === 'youtube');
  const note = $('#pl-note');
  if (src === 'soundcloud') {
    const isProfile = /soundcloud\.com\/[^/]+\/?$/.test(t.soundcloud);
    const col = (t.color || '#ff1a2d').replace('#', '');
    P.frame.innerHTML = `<iframe title="${esc(t.title)} on SoundCloud" allow="autoplay; encrypted-media" height="${isProfile ? 300 : 166}"
      src="https://w.soundcloud.com/player/?url=${encodeURIComponent(t.soundcloud)}&color=%23${col}&auto_play=true&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false&visual=false"></iframe>`;
    note.innerHTML = `Not starting? Tap play in the player, or <a href="${esc(t.soundcloud)}" target="_blank" rel="noopener">open SoundCloud ↗</a>`;
    const ifr = P.frame.querySelector('iframe');
    (scApi = scApi || loadScript('https://w.soundcloud.com/player/api.js')).then(() => {
      if (!window.SC || P.frame.querySelector('iframe') !== ifr) return;
      const w = window.SC.Widget(ifr); P.widget = w;
      const E = window.SC.Widget.Events;
      w.bind(E.PLAY, () => setPlaying(P.idx));
      w.bind(E.PAUSE, () => setPlaying(-1));
      w.bind(E.FINISH, () => setPlaying(-1));
    }).catch(() => {});
  } else {
    P.frame.innerHTML = `<iframe class="yt" title="${esc(t.title)} on YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen
      src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(t.youtube)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"></iframe>`;
    note.innerHTML = `<a href="https://youtu.be/${esc(t.youtube)}" target="_blank" rel="noopener">Watch on YouTube ↗</a>`;
    const ifr = P.frame.querySelector('iframe');
    ifr.addEventListener('load', () => { try { ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch (_) {} });
  }
  setPlaying(P.idx);  // optimistic; widget events correct it
}
addEventListener('message', e => {
  if (!/youtube/.test(e.origin)) return;
  try {
    const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
    const st = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState;
    if (st === 1) setPlaying(P.idx); else if (st === 2 || st === 0) setPlaying(-1);
  } catch (_) {}
});
function openPlayer(i) {
  const t = C.tracks[i];
  if (P.idx === i && P.el.classList.contains('open')) {
    if (P.widget) { P.widget.toggle(); return; }
    if (playing === i) { closePlayer(); return; }
  }
  P.idx = i;
  $('#pl-title').textContent = t.title;
  $('#pl-cover').src = t.cover;
  $('#tab-sc').disabled = !t.soundcloud;
  $('#tab-yt').disabled = !t.youtube;
  P.el.style.setProperty('--tint', t.color);
  P.el.classList.add('open'); P.el.classList.remove('mini'); P.el.setAttribute('aria-hidden', 'false');
  if (!t.soundcloud && !t.youtube) { window.open(C.links.soundcloud, '_blank'); return; }
  mount(t.soundcloud ? 'soundcloud' : 'youtube');
}
function closePlayer() {
  P.el.classList.remove('open'); P.el.setAttribute('aria-hidden', 'true');
  P.frame.innerHTML = ''; P.idx = -1; P.widget = null; setPlaying(-1);
}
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
  document.addEventListener('pointerover', e => cur.classList.toggle('big', !!e.target.closest('a,button,.art')));
}

/* ---------- main loop: scroll choreography ---------- */
const dive = $('.dive'), lines = $$('.line'), bpmEl = $('#bpm');
const red = hex('#ff1a2d');
let lastBpm = -1;
function frame(now) {
  const H = window.HEART;
  const vh = innerHeight;
  const b = Math.max(beatAt(now), kick); kick *= 0.92;

  // dive progress
  const dr = dive.getBoundingClientRect();
  const dp = clamp(-dr.top / (dr.height - vh));
  lines.forEach(l => l.classList.toggle('on', dp > +l.dataset.at && dp < 0.97));
  const bpmShow = Math.round(72 + sstep(0.05, 0.9, dp) * 78);
  if (bpmShow !== lastBpm) { bpmEl.textContent = String(bpmShow).padStart(3, '0'); lastBpm = bpmShow; }

  // chambers
  let tint = red, active = null;
  chambers.forEach(c => {
    const r = c.el.getBoundingClientRect();
    const e = reduce ? 1 : ease(clamp((vh - r.top) / (vh * 1.05)));
    if (r.top < vh * .5 && r.bottom > vh * .5) active = c;
    if (r.bottom < -vh || r.top > vh * 1.5) return;   // off-screen: skip work
    const pulse = playing === c.i ? b : 0;
    if (Math.abs(e - c.e) > 0.0005 || pulse) {
      c.e = e;
      const inv = 1 - e;
      if (c.tileEls.length) {
        const vw = innerWidth;
        c.tileEls.forEach((el, k) => {
          const d = c.tiles[k];
          el.style.transform = inv < 0.001 ? 'none'
            : `translate3d(${d.x * inv * vw * .5}px,${d.y * inv * vh * .5}px,${d.z * inv}px) rotate(${d.r * inv}deg) rotateX(${d.rx * inv}deg)`;
          el.style.opacity = clamp(e * 1.4 - 0.1);
        });
      }
      if (c.disp) {
        c.disp.setAttribute('scale', (inv * 220 + pulse * 18).toFixed(1));
        c.cover.style.clipPath = `inset(0 0 ${(inv * 100).toFixed(2)}% 0 round 6px)`;
      }
      if (c.r) {
        const off = inv * 90 + pulse * 10;
        c.r.style.transform = `translate(${-off}px,${inv * 12}px)`;
        c.c.style.transform = `translate(${off}px,${-inv * 12}px)`;
        c.cover.style.opacity = clamp(e * 1.5);
      }
      c.info.style.setProperty('--o', clamp((e - .55) * 2.4).toFixed(3));
      if (e > .85 && !c.scrambled) { c.scrambled = true; if (!reduce) scramble(c.title); }
    }
    if (c.turb && e < 1 && !reduce) c.turb.setAttribute('baseFrequency', `0.012 ${(0.05 + Math.sin(now / 600) * 0.01).toFixed(4)}`);
    // 3D tilt + beat pulse
    const s = 1 + pulse * 0.035;
    c.artIn.style.transform = `rotateY(${tilt[0] * 14}deg) rotateX(${-tilt[1] * 12}deg) scale(${s})`;
  });
  if (active) tint = hex(active.t.color);
  else if (playing >= 0) tint = hex(C.tracks[playing].color);
  document.documentElement.style.setProperty('--tint', active ? active.t.color : '#ff1a2d');

  // past the chambers: calm the tunnel, pull the heart back
  const lr = $('#listen').getBoundingClientRect();
  const outro = clamp((vh - lr.top) / vh);

  if (H) {
    H.zoom = Math.max(dp, 0) * (1 - outro);
    H.crack = sstep(0.25, 0.7, dp) * (1 - outro);
    H.mix = sstep(0.62, 0.98, dp) * (1 - outro);
    H.beat = b;
    H.tilt[0] = tilt[0]; H.tilt[1] = tilt[1];
    H.tint[0] = tint[0]; H.tint[1] = tint[1]; H.tint[2] = tint[2];
  }

  if (cur) {
    cpos[0] += (ctar[0] - cpos[0]) * .2; cpos[1] += (ctar[1] - cpos[1]) * .2;
    cur.style.transform = `translate(${cpos[0]}px,${cpos[1]}px) scale(${1 + b * .25})`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
