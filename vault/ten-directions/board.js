/* KROMEHRT — 10 directions. Each concept is a live demo; only the one on screen animates. */
{
const $ = i => document.getElementById(i);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const coarse = matchMedia('(pointer:coarse)').matches;
const SONGS = [
  { t: 'TrapDoor', c: 'covers/track-1.svg', bpm: 150 },
  { t: 'LOOKIN4U', c: 'covers/track-2.svg', bpm: 140 },
  { t: 'PRIV!LEGED R!CH', c: 'covers/track-3.svg', bpm: 160 },
];

/* ================= sound ================= */
let AC = null, soundOn = true;
const ac = () => { if (!soundOn) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (_) { AC = null; } return AC; };
function thump(vol = .8, f0 = 90) {
  const a = ac(); if (!a) return; const t = a.currentTime;
  const o = a.createOscillator(), g = a.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(36, t + .18);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .32);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + .35);
}
function noise(dur = .25, vol = .4, freq = 3000) {
  const a = ac(); if (!a) return; const t = a.currentTime;
  const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
$('snd').addEventListener('click', e => { soundOn = !soundOn; e.currentTarget.textContent = soundOn ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', soundOn); if (!soundOn && engineSnd) { engineSnd.g.gain.value = 0; } });

/* ================= WebGL helper ================= */
const HEAD = `precision highp float;
uniform vec2 uRes; uniform float uTime, uBeat, uVal, uPhase, uSel; uniform vec2 uPtr; uniform vec4 uRip[8]; uniform sampler2D uTex;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdEll(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 env(vec3 r,vec3 T){
  vec3 c=mix(vec3(.015),vec3(.11),smoothstep(-.3,.6,r.y));
  float a=atan(r.x,r.z);
  c+=vec3(1.25)*smoothstep(.62,.7,r.y)*smoothstep(.98,.8,r.y);
  c+=vec3(1.1)*smoothstep(.06,0.,abs(a-1.1))*smoothstep(-.4,.2,r.y);
  c+=vec3(.6)*smoothstep(.04,0.,abs(a+2.))*smoothstep(-.2,.4,r.y);
  c+=T*.7*smoothstep(-.1,-.75,r.y);
  c+=vec3(.55)*smoothstep(.05,0.,abs(r.y+.38));
  c+=T*1.1*smoothstep(.035,0.,abs(r.y+.02));
  return c;
}
`;
const RM = (map, o = {}) => HEAD + map + `
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1)*.0015;return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);
  vec3 ro=vec3(0,0,${o.cam || '3.2'}),rd=normalize(vec3(uv,-1.6));
  float t=0.,d;bool hit=false;
  for(int i=0;i<${o.steps || 80};i++){d=map(ro+rd*t);if(d<.001){hit=true;break;}t+=d;if(t>8.)break;}
  vec3 T=${o.tint || 'vec3(1.,.1,.15)'};
  vec3 col=T*.15*exp(-length(uv)*2.)*(1.+uBeat*1.4)+vec3(.006);
  if(hit){vec3 p=ro+rd*t;vec3 n=nrm(p);vec3 r=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),3.);
    col=env(r,T)*mix(.55,1.15,fr);col+=T*fr*.7*(.6+uBeat);${o.post || ''}}
  col*=1.-.5*dot(uv,uv);col=col/(1.+col*.35);col=pow(col,vec3(.92));
  gl_FragColor=vec4(col,1.);
}`;

let Q = coarse ? .6 : .75;  // render scale, adapts to frame rate
function makeGL(stage, frag) {
  const cv = document.createElement('canvas'); stage.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) { stage.insertAdjacentHTML('beforeend', '<p class="hint">WebGL is off on this device</p>'); return null; }
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const L = {}; const u = n => (n in L) ? L[n] : (L[n] = gl.getUniformLocation(pr, n));
  let q = 0;
  const g = {
    gl, cv, u,
    size() { const d = Math.min(devicePixelRatio || 1, 2) * Q; const w = Math.round(stage.clientWidth * d), h = Math.round(stage.clientHeight * d); if (cv.width !== w || cv.height !== h || q !== Q) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); q = Q; } },
    draw(now, U) {
      g.size();
      gl.uniform2f(u('uRes'), cv.width, cv.height);
      gl.uniform1f(u('uTime'), now / 1000);
      for (const k in U) { const v = U[k]; if (Array.isArray(v)) gl.uniform2f(u(k), v[0], v[1]); else if (v instanceof Float32Array) gl.uniform4fv(u(k + '[0]'), v); else gl.uniform1f(u(k), v); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  return g;
}

/* ================= pointer per stage ================= */
function track(stage) {
  const P = { x: 0, y: 0, sx: 0, sy: 0, down: false, last: -1e9, vx: 0, px: 0, py: 0, moved: 0 };
  const pos = e => { const r = stage.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1), e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('pointerdown', e => { stage.setPointerCapture?.(e.pointerId); const [x, y, px, py] = pos(e); Object.assign(P, { x, y, px, py, down: true, last: performance.now(), moved: 0 }); stage.querySelector('.hint')?.classList.add('off'); ac(); });
  stage.addEventListener('pointermove', e => { if (!P.down && e.pointerType !== 'mouse') return; const [x, y, px, py] = pos(e); P.vx = x - P.x; P.moved += Math.abs(px - P.px) + Math.abs(py - P.py); Object.assign(P, { x, y, px, py, last: performance.now() }); });
  const up = () => { P.down = false; };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  P.ease = (now, idle = true) => {
    let tx = P.x, ty = P.y;
    if (idle && now - P.last > 2500) { const k = now / 1000; tx = Math.sin(k * .5) * .6; ty = Math.sin(k * .37) * .4; }
    P.sx += (tx - P.sx) * .08; P.sy += (ty - P.sy) * .08;
    return [P.sx, P.sy];
  };
  return P;
}

/* ================= heartbeat helper ================= */
const lubdub = (now, bpm, amp = .35) => { const ph = ((now / 1000) * bpm / 60) % 1; return amp * (Math.exp(-ph * 16) + (ph > .2 ? .65 * Math.exp(-(ph - .2) * 16) : 0)); };

/* ================= CONCEPTS ================= */
let engineSnd = null;
const CONCEPTS = [
/* 1 ---------------------------------------------------------- */
{
  name: 'Anatomy', pitch: "It's the Chrome Heart you liked, rebuilt as a real human heart, with the aorta, arteries and veins. Dark, heavy and a little gross, with nothing cute or valentine about it. It becomes the logo.",
  play: 'Tap it and it beats faster, with your pulse going up. Drag to turn it.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<div class="hud"><div><span class="big" id="a-bpm">064</span><small>BPM</small></div></div><p class="wm chrome" style="inset:auto 0 6%">KROMEHRT</p><p class="hint">Tap it. Drag to turn.</p>`);
    this.g = makeGL(st, RM(`
float map(vec3 p){
  p.xz*=rot(uPtr.x*2.2+uTime*.15); p.yz*=rot(-uPtr.y*.7);
  p.y+=.22;
  float b=uBeat;
  vec3 q=p; q.xy*=rot(-.55);
  float d=sdEll(q-vec3(0.,-.12,0.),vec3(.6,.7,.52)*(1.+.07*b));
  d=smin(d,length(p-vec3(.24,-.02,.22))-.36*(1.+.06*b),.2);
  d=smin(d,length(p-vec3(-.3,.34,-.06))-.3,.16);
  d=smin(d,length(p-vec3(.3,.38,-.1))-.22,.14);
  d=smin(d,sdCap(p,vec3(-.02,.4,0),vec3(.02,.78,0),.14),.1);
  d=smin(d,sdCap(p,vec3(.02,.78,0),vec3(-.2,.92,0),.13),.06);
  d=smin(d,sdCap(p,vec3(-.2,.92,0),vec3(-.4,.78,-.04),.12),.06);
  d=smin(d,sdCap(p,vec3(-.4,.78,-.04),vec3(-.44,.5,-.06),.11),.06);
  d=smin(d,sdCap(p,vec3(-.04,.9,0),vec3(-.02,1.1,.02),.05),.04);
  d=smin(d,sdCap(p,vec3(-.18,.97,0),vec3(-.2,1.16,0),.05),.04);
  d=smin(d,sdCap(p,vec3(-.32,.9,0),vec3(-.38,1.08,0),.045),.04);
  d=smin(d,sdCap(p,vec3(.16,.4,.26),vec3(.3,.72,.28),.12),.1);
  d=smin(d,sdCap(p,vec3(.3,.72,.28),vec3(.52,.76,.14),.08),.05);
  d=smin(d,sdCap(p,vec3(-.46,.3,-.2),vec3(-.5,.82,-.22),.09),.07);
  d+=.012*sin(p.x*24.+p.y*11.)*sin(p.z*19.-p.y*7.);
  return d*.75;
}`, { cam: '4.6', tint: 'vec3(1.,.06,.1)' }));
    this.P = track(st); this.bpm = 64; this.kick = 0; this.el = $('a-bpm'); this.shown = 0;
    st.addEventListener('pointerdown', () => { this.bpm = Math.min(190, this.bpm + 14); this.kick = 1; thump(.9); });
  },
  frame(now, dt) {
    if (!this.g) return;
    this.bpm += (64 - this.bpm) * dt * .12;
    this.kick *= Math.pow(.02, dt);
    const b = Math.max(lubdub(now, this.bpm, .4), this.kick);
    const r = Math.round(this.bpm); if (r !== this.shown) { this.el.textContent = String(r).padStart(3, '0'); this.shown = r; }
    this.g.draw(now, { uPtr: this.P.ease(now), uBeat: b });
  },
},
/* 2 ---------------------------------------------------------- */
{
  name: 'Redline', pitch: "The heart is an engine: a chrome V4 whose pistons pump to your BPM. It's Don Toliver car energy, but it's yours. Each song is a gear.",
  play: 'Hold to rev. Hit the redline and it shifts gear to the next song.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<div class="hud"><div><small>Gear</small><span class="big" id="e-gear">1</span></div><div style="text-align:right"><small>Now playing</small><span class="big" id="e-song" style="font-size:clamp(20px,5vw,32px)">TrapDoor</span></div></div>
      <div class="gauge"><svg viewBox="0 0 200 120"><path d="M20 110 A80 80 0 0 1 180 110" fill="none" stroke="#333" stroke-width="10"/><path d="M152 46 A80 80 0 0 1 180 110" fill="none" stroke="#ff1a2d" stroke-width="10"/>
      <line id="e-needle" x1="100" y1="110" x2="100" y2="40" stroke="#fff" stroke-width="4" stroke-linecap="round" style="transform-origin:100px 110px"/><text x="100" y="104" text-anchor="middle" fill="#999" font-size="13" font-weight="800" font-family="Archivo">RPM x1000</text></svg></div>
      <p class="hint">Hold to rev</p>`);
    this.g = makeGL(st, RM(`
float map(vec3 p){
  p.xz*=rot(.55+uPtr.x*.6); p.yz*=rot(.3-uPtr.y*.3);
  p.y+=.15;
  float d=1e9;
  for(int i=0;i<4;i++){
    float fi=float(i); float side=mod(fi,2.)*2.-1.;
    float ph=uPhase+fi*1.5708;
    vec3 q=p-vec3((fi-1.5)*.52,-.35,0.); q.xy*=rot(side*.42);
    float y=.26*sin(ph)+.55;
    d=min(d,sdCyl(q-vec3(0.,y,0.),.2,.13));
    d=min(d,sdCyl(q-vec3(0.,y+.07,0.),.212,.012));
    d=min(d,sdCyl(q-vec3(0.,y-.04,0.),.212,.012));
    d=min(d,sdCap(q,vec3(0.,y,0.),vec3(.1*cos(ph),.05*sin(ph),0.),.045));
  }
  d=min(d,sdCap(p,vec3(-1.15,-.35,0.),vec3(1.15,-.35,0.),.07));
  for(int i=0;i<4;i++){float fi=float(i);d=min(d,sdCyl((p-vec3((fi-1.5)*.52,-.35,0.)).yxz,.16,.03));}
  return d*.9;
}`, { cam: '4.4', tint: 'vec3(1.,.28,.06)', steps: 70 }));
    this.P = track(st); this.rpm = .05; this.phase = 0; this.gear = 0;
    this.needle = $('e-needle'); this.gEl = $('e-gear'); this.sEl = $('e-song');
  },
  frame(now, dt) {
    if (!this.g) return;
    const hold = this.P.down;
    this.rpm = clamp(this.rpm + (hold ? .55 : -.7) * dt, .05, 1);
    if (this.rpm >= 1) { this.rpm = .5; this.gear = (this.gear + 1) % 3; this.gEl.textContent = this.gear + 1; this.sEl.textContent = SONGS[this.gear].t; noise(.12, .25, 1200); }
    this.phase += dt * (4 + this.rpm * 46);
    this.needle.style.transform = `rotate(${-90 + this.rpm * 180}deg)`;
    // engine sound
    if (hold && soundOn && !engineSnd) { const a = ac(); if (a) { const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f).connect(g).connect(a.destination); o.start(); engineSnd = { o, f, g, a }; } }
    if (engineSnd) { const t = engineSnd.a.currentTime; engineSnd.o.frequency.setTargetAtTime(38 + this.rpm * 150, t, .05); engineSnd.f.frequency.setTargetAtTime(250 + this.rpm * 1800, t, .05); engineSnd.g.gain.setTargetAtTime(soundOn && this.rpm > .07 ? .07 + this.rpm * .06 : 0, t, .08); }
    this.g.draw(now, { uPtr: this.P.ease(now), uPhase: this.phase, uBeat: this.rpm * .6 + .15 * Math.max(0, Math.sin(this.phase * 2)) });
  },
  stop() { if (engineSnd) engineSnd.g.gain.setTargetAtTime(0, engineSnd.a.currentTime, .05); },
},
/* 3 ---------------------------------------------------------- */
{
  name: 'Mercury', pitch: "Your name is cast in liquid metal, and the whole site is a pool of chrome. It's simple, expensive-looking, and anyone who sees it gets it right away.",
  play: 'Touch the metal and it ripples out from your finger.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<p class="hint">Touch the metal</p>`);
    const frag = HEAD + `
float Ht(vec2 uv){return texture2D(uTex,vec2(uv.x,1.-uv.y)).r;}
float H(vec2 uv){
  float asp=uRes.x/uRes.y; vec2 p=vec2(uv.x*asp,uv.y);
  float h=Ht(uv)*.32;
  h+=.012*sin(p.x*7.+uTime*.9)*sin(p.y*6.-uTime*.7)+.01*sin(p.x*13.-uTime*1.3+p.y*4.);
  for(int i=0;i<8;i++){vec4 r=uRip[i];if(r.w>0.){float age=uTime-r.z;vec2 c=vec2(r.x*asp,r.y);float d=length(p-c);float fr=age*.55;
    h+=r.w*.05*sin(d*48.-age*15.)*exp(-d*2.2)*exp(-age*.9)*smoothstep(fr+.03,fr-.2,d);}}
  return h;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y;
  float ex=1.5/uRes.x, ey=1.5/uRes.y;
  float h=H(uv);
  float dx=(H(uv+vec2(ex,0.))-h)/(ex*asp), dy=(H(uv+vec2(0.,ey))-h)/ey;
  vec3 n=normalize(vec3(-dx*.55,-dy*.55,1.));
  vec3 rd=normalize(vec3((uv-.5)*vec2(asp,1.)*.5+uPtr*.12,-1.));
  vec3 r=reflect(rd,n);
  vec3 T=vec3(1.,.12,.16);
  vec3 col=env(vec3(r.x,r.y+.22,r.z),T)*vec3(.95,.97,1.02);
  col+=vec3(.9)*pow(max(dot(r,normalize(vec3(.4,.5,1.))),0.),60.);
  vec2 c=(uv-.5)*vec2(asp,1.); col*=1.-.35*dot(c,c);
  col=col/(1.+col*.3);
  gl_FragColor=vec4(pow(col,vec3(.92)),1.);
}`;
    this.g = makeGL(st, frag); if (!this.g) return;
    this.P = track(st); this.rip = new Float32Array(32); this.ri = 0; this.lastRip = 0; this.st = st;
    const add = (x, y, s = 1) => { const i = this.ri++ % 8; this.rip.set([x, y, performance.now() / 1000, s], i * 4); };
    this.add = add;
    st.addEventListener('pointerdown', () => { add((this.P.x + 1) / 2, (this.P.y + 1) / 2, 1.2); noise(.18, .08, 600); });
    // name texture
    const gl = this.g.gl, tex = gl.createTexture();
    const paint = () => {
      const w = 1024, h = Math.round(1024 * st.clientHeight / Math.max(1, st.clientWidth));
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      const fs = Math.min(w / 7, h / 2.6);
      x.font = `700 ${fs}px UnifrakturCook, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
      x.filter = 'blur(18px)'; x.fillText('KROMEHRT', w / 2, h * .5);
      x.filter = 'blur(7px)'; x.globalAlpha = .55; x.fillText('KROMEHRT', w / 2, h * .5);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    (document.fonts ? document.fonts.load('700 100px UnifrakturCook') : Promise.resolve()).then(paint, paint);
    new ResizeObserver(paint).observe(st);
  },
  frame(now) {
    if (!this.g) return;
    const t = now / 1000;
    if (this.P.down && now - this.lastRip > 90) { this.add((this.P.x + 1) / 2, (this.P.y + 1) / 2, .7); this.lastRip = now; }
    if (now - this.P.last > 2500 && t - (this.idleT || 0) > 1.7) { this.idleT = t; this.add(.2 + Math.random() * .6, .2 + Math.random() * .6, .8); }
    this.g.draw(now, { uPtr: this.P.ease(now), uRip: this.rip });
  },
},
/* 4 ---------------------------------------------------------- */
{
  name: 'The Piece', pitch: "Your brand is a chain: an iced-out blackletter K pendant. Every rapper's fan understands a piece, and it can become real merch.",
  play: 'Grab the pendant and swing it around.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<p class="hint">Grab the pendant and swing it</p>`);
    const cv = document.createElement('canvas'); st.prepend(cv); this.cv = cv; this.x = cv.getContext('2d'); this.st = st;
    this.P = track(st); this.pts = null; this.spark = Array.from({ length: 26 }, () => [Math.random() - .5, Math.random() - .5, Math.random() * 6]);
  },
  build(w, h) {
    this.N = 16; this.L = h * .026;
    this.pts = Array.from({ length: this.N + 1 }, (_, i) => ({ x: w / 2, y: -4 + i * this.L, ox: w / 2, oy: -4 + i * this.L }));
    this.w = w; this.h = h;
  },
  frame(now, dt) {
    const d = Math.min(devicePixelRatio || 1, 2), st = this.st, W = st.clientWidth * d, H = st.clientHeight * d;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.build(W, H); }
    const x = this.x, p = this.pts, N = this.N, L = this.L;
    const end = p[N];
    const grab = this.P.down && (this.grabbing || Math.hypot(this.P.px * d - end.x, this.P.py * d - end.y) < H * .22);
    this.grabbing = grab;
    const g = H * 2.2 * dt * dt, sway = Math.sin(now / 900) * W * .00004;
    for (let i = 1; i <= N; i++) { const q = p[i]; const vx = (q.x - q.ox) * .992, vy = (q.y - q.oy) * .992; q.ox = q.x; q.oy = q.y; q.x += vx + (i === N && now - this.P.last > 2500 ? sway * W : 0); q.y += vy + g * (i === N ? 3 : 1); }
    if (grab) { end.x = this.P.px * d; end.y = this.P.py * d; }
    for (let k = 0; k < 12; k++) {
      p[0].x = W / 2; p[0].y = -4;
      for (let i = 0; i < N; i++) { const a = p[i], b = p[i + 1]; const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy) || 1, df = (dd - L) / dd; const wa = i === 0 ? 0 : .5, wb = i === 0 ? 1 : .5; a.x += dx * df * wa; a.y += dy * df * wa; if (!(grab && i + 1 === N)) { b.x -= dx * df * wb; b.y -= dy * df * wb; } }
    }
    // draw
    const bg = x.createRadialGradient(end.x, end.y, 0, end.x, end.y, H * .7); bg.addColorStop(0, '#2b0a0e'); bg.addColorStop(1, '#030303');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const chrome = (y0, y1) => { const gr = x.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fff'); gr.addColorStop(.3, '#bfc4cc'); gr.addColorStop(.5, '#4d5158'); gr.addColorStop(.62, '#f2f4f7'); gr.addColorStop(1, '#2a2c30'); return gr; };
    for (let i = 0; i < N; i++) {
      const a = p[i], b = p[i + 1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x);
      x.save(); x.translate(mx, my); x.rotate(ang);
      x.strokeStyle = chrome(-L * .4, L * .4); x.lineWidth = L * .2;
      x.beginPath(); if (i % 2) x.ellipse(0, 0, L * .62, L * .3, 0, 0, Math.PI * 2); else x.ellipse(0, 0, L * .62, L * .08, 0, 0, Math.PI * 2); x.stroke();
      x.restore();
    }
    const a = p[N - 1], ang = Math.atan2(end.y - a.y, end.x - a.x) - Math.PI / 2, fs = Math.min(H * .42, W * .62);
    x.save(); x.translate(end.x, end.y); x.rotate(ang * .9);
    x.strokeStyle = chrome(-L, L); x.lineWidth = L * .22; x.beginPath(); x.ellipse(0, L * .4, L * .45, L * .55, 0, 0, Math.PI * 2); x.stroke();
    x.font = `700 ${fs}px UnifrakturCook, serif`; x.textAlign = 'center'; x.textBaseline = 'top';
    x.shadowColor = 'rgba(255,26,45,.55)'; x.shadowBlur = 40 * d;
    x.fillStyle = chrome(fs * .1, fs * 1.05); x.fillText('K', 0, L * .6);
    x.shadowBlur = 0; x.lineWidth = 2 * d; x.strokeStyle = '#111'; x.strokeText('K', 0, L * .6);
    x.globalCompositeOperation = 'source-atop';
    for (const s of this.spark) { const tw = (Math.sin(now / 300 + s[2]) + 1) / 2; const sx = s[0] * fs * .7, sy = L * .6 + (s[1] + .5) * fs * .95; x.fillStyle = `rgba(255,255,255,${.25 + tw * .75})`; x.beginPath(); x.arc(sx, sy, (1.5 + tw * 3) * d, 0, Math.PI * 2); x.fill(); }
    x.globalCompositeOperation = 'source-over';
    for (const s of this.spark.slice(0, 8)) { const tw = Math.max(0, Math.sin(now / 260 + s[2] * 3)); if (tw < .85) continue; const sx = s[0] * fs * .7, sy = L * .6 + (s[1] + .5) * fs * .95, r = 14 * d * tw; x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.5 * d; x.beginPath(); x.moveTo(sx - r, sy); x.lineTo(sx + r, sy); x.moveTo(sx, sy - r); x.lineTo(sx, sy + r); x.stroke(); }
    x.restore();
  },
},
/* 5 ---------------------------------------------------------- */
{
  name: 'Barbed Halo', pitch: "A chrome barbed-wire halo is the logo. It's holy and dangerous at once, very Opium, and the ring works as a profile picture, on a cover and on a shirt.",
  play: 'Flick it to spin it. It keeps spinning.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<p class="wm chrome" style="inset:auto 0 44%;font-size:clamp(40px,10vw,110px)">KROMEHRT</p><p class="hint">Flick it</p>`);
    this.g = makeGL(st, RM(`
float map(vec3 p){
  p.yz*=rot(1.15-uPtr.y*.4); p.xy*=rot(.18); p.xz*=rot(uVal);
  float R=1.0;
  float a=atan(p.z,p.x);
  vec2 q=vec2(length(p.xz)-R,p.y);
  q*=rot(a*16.);
  float d=min(length(q-vec2(.042,0.))-.022,length(q+vec2(.042,0.))-.022);
  float sec=6.28318/22.;
  float aa=mod(a+sec*.5,sec)-sec*.5;
  vec3 lp=vec3(length(p.xz)-R,p.y,aa*R);
  d=min(d,sdCap(lp,vec3(-.13,-.1,-.03),vec3(.13,.1,.03),.013));
  d=min(d,sdCap(lp,vec3(-.13,.1,.03),vec3(.13,-.1,-.03),.013));
  d=min(d,length(lp)-.052);
  return d*.6;
}`, { cam: '3.3', steps: 100, tint: 'vec3(1.,.08,.12)' }));
    this.P = track(st); this.ang = 0; this.vel = .25;
  },
  frame(now, dt) {
    if (!this.g) return;
    if (this.P.down) this.vel = this.P.vx * 60; else this.vel += (.25 * Math.sign(this.vel || 1) - this.vel) * dt * .6;
    this.P.vx *= .8;
    this.ang += this.vel * dt;
    this.g.draw(now, { uPtr: this.P.ease(now), uVal: this.ang, uBeat: lubdub(now, 70, .2) });
  },
},
/* 6 ---------------------------------------------------------- */
{
  name: 'Break In', pitch: "The site opens behind black glass and you have to break in to hear the music. People remember the moment they smashed into your site.",
  play: 'Tap to crack the glass. Four hits and it shatters.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<div class="poster"><span class="p1">KROMEHRT</span><span class="p2">TrapDoor · out now</span><button type="button" id="b-reset">Rebuild the glass</button></div><p class="hint">Tap the glass</p>`);
    this.st = st; this.P = track(st);
    $('b-reset').addEventListener('click', e => { e.stopPropagation(); this.reset(); });
    this.reset();
    st.addEventListener('pointerdown', e => { if (e.target.closest('button') || this.broken) return; this.hit(this.P.px, this.P.py); });
  },
  reset() {
    this.st.querySelectorAll('.shard,canvas').forEach(n => n.remove());
    const cv = document.createElement('canvas'); this.st.insertBefore(cv, this.st.querySelector('.hint')); cv.style.zIndex = 2;
    const d = Math.min(devicePixelRatio || 1, 2); cv.width = this.st.clientWidth * d; cv.height = this.st.clientHeight * d;
    const x = cv.getContext('2d'); this.cv = cv; this.x = x; this.d = d; this.hits = 0; this.broken = false; this.shards = [];
    x.fillStyle = '#050505'; x.fillRect(0, 0, cv.width, cv.height);
    const g = x.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(.45, 'rgba(255,255,255,.07)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(.62, 'rgba(255,255,255,.04)'); g.addColorStop(.66, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
    x.font = `700 ${Math.min(cv.width / 6, cv.height / 4)}px UnifrakturCook, serif`; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.05)'; x.fillText('KROMEHRT', cv.width / 2, cv.height * .55);
  },
  hit(px, py) {
    const x = this.x, d = this.d, cx = px * d, cy = py * d, W = this.cv.width, H = this.cv.height, R = Math.max(W, H);
    this.hits++; noise(.3, .5, 2500); thump(.5, 70);
    this.st.classList.remove('shake'); void this.st.offsetWidth; this.st.classList.add('shake');
    const n = 10 + (Math.random() * 6 | 0), rays = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * .4, len = R * (.25 + Math.random() * .5), pts = [[cx, cy]];
      for (let s = 1; s <= 7; s++) { const r = len * s / 7; pts.push([cx + Math.cos(a + (Math.random() - .5) * .12) * r, cy + Math.sin(a + (Math.random() - .5) * .12) * r]); }
      rays.push(pts);
    }
    x.lineWidth = 1.2 * d; x.strokeStyle = 'rgba(255,255,255,.75)'; x.shadowColor = 'rgba(255,255,255,.5)'; x.shadowBlur = 4 * d;
    for (const r of rays) { x.beginPath(); x.moveTo(r[0][0], r[0][1]); r.forEach(p => x.lineTo(p[0], p[1])); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.45)';
    for (const k of [2, 4]) { x.beginPath(); rays.forEach((r, i) => { const p = r[k]; i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); x.stroke(); }
    x.shadowBlur = 0;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, 30 * d); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 30 * d, 0, 7); x.fill();
    if (this.hits >= 4) this.shatter();
  },
  shatter() {
    this.broken = true; noise(.9, .6, 1500); thump(1, 60);
    const url = this.cv.toDataURL(), W = this.st.clientWidth, H = this.st.clientHeight, cols = 6, rows = 9;
    this.cv.remove();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const el = document.createElement('div'); el.className = 'shard';
      const w = W / cols, h = H / rows;
      Object.assign(el.style, { left: c * w + 'px', top: r * h + 'px', width: w + 1 + 'px', height: h + 1 + 'px', backgroundImage: `url(${url})`, backgroundSize: `${W}px ${H}px`, backgroundPosition: `${-c * w}px ${-r * h}px` });
      this.st.appendChild(el);
      this.shards.push({ el, x: 0, y: 0, vx: (c - cols / 2 + Math.random() - .5) * 90, vy: -Math.random() * 250 - 40, r: 0, vr: (Math.random() - .5) * 500 });
    }
  },
  frame(now, dt) {
    if (!this.shards.length) return;
    for (const s of this.shards) { s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; s.el.style.transform = `translate(${s.x}px,${s.y}px) rotate(${s.r}deg)`; }
    if (this.shards[0].y > this.st.clientHeight * 2) { this.shards.forEach(s => s.el.remove()); this.shards = []; }
  },
},
/* 7 ---------------------------------------------------------- */
{
  name: 'Heart Rate', pitch: "It's a tiny rhythm game. Hitting the beat raises your heart rate, and each song is a level at its own tempo. People play it, then send their score to a friend.",
  play: 'Tap when the ring hits the circle. Switch songs at the top.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<div class="chips" id="r-chips">${SONGS.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${s.t}</button>`).join('')}</div>
      <div class="hud" style="top:108px"><div><span class="big" id="r-score">0</span><small>Combo</small></div><div style="text-align:right"><span class="big" id="r-best">0</span><small>Best</small></div></div><p class="hint">Tap to start</p>`);
    const cv = document.createElement('canvas'); st.prepend(cv); this.cv = cv; this.x = cv.getContext('2d'); this.st = st;
    this.song = 0; this.start = 0; this.judged = new Set(); this.combo = 0; this.best = 0; this.fx = []; this.pulse = 0;
    $('r-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.song = +b.dataset.i; [...$('r-chips').children].forEach(c => c.setAttribute('aria-pressed', c === b)); this.start = 0; this.combo = 0; this.upd(); });
    st.addEventListener('pointerdown', e => { if (e.target.closest('.chips')) return; this.tap(); });
  },
  upd() { $('r-score').textContent = this.combo; $('r-best').textContent = this.best; },
  beat() { return 60000 / SONGS[this.song].bpm; },
  tap() {
    const now = performance.now(), B = this.beat();
    if (!this.start) { this.start = now + B * 2; this.judged = new Set(); ac(); return; }
    const k = Math.round((now - this.start) / B), err = Math.abs(now - (this.start + k * B));
    if (k < 0 || this.judged.has(k)) return;
    if (err < 70) { this.judged.add(k); this.combo++; this.fx.push(['PERFECT', now]); thump(.8); this.pulse = 1; }
    else if (err < 140) { this.judged.add(k); this.combo++; this.fx.push(['GOOD', now]); thump(.5); this.pulse = .6; }
    else { this.combo = 0; this.fx.push(['OFF', now]); }
    this.best = Math.max(this.best, this.combo); this.upd();
  },
  frame(now, dt) {
    const d = Math.min(devicePixelRatio || 1, 2), W = this.st.clientWidth * d, H = this.st.clientHeight * d;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const x = this.x, cx = W / 2, cy = H * .56, R = Math.min(W, H) * .17, MAXR = Math.min(W, H) * .62, B = this.beat(), AP = B * 2.2;
    this.pulse *= Math.pow(.01, dt);
    x.fillStyle = '#050505'; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, MAXR); g.addColorStop(0, `rgba(255,26,45,${.12 + this.pulse * .35})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const st = this.start || (now + B * 2);
    if (this.start) {
      const kNow = Math.floor((now - st) / B);
      if (kNow - 1 >= 0 && !this.judged.has(kNow - 1) && now - (st + (kNow - 1) * B) > 140) { this.judged.add(kNow - 1); if (this.combo) this.fx.push(['MISS', now]); this.combo = 0; this.upd(); }
    }
    const k0 = Math.max(0, Math.floor((now - st) / B)), demo = !this.start;
    for (let k = k0; k < k0 + 4; k++) {
      const tHit = (demo ? Math.ceil(now / B) * B + (k - k0) * B : st + k * B), left = tHit - now;
      if (left < -100 || left > AP || (!demo && this.judged.has(k))) continue;
      const r = R + (MAXR - R) * clamp(left / AP, 0, 1);
      x.strokeStyle = `rgba(255,255,255,${.25 + .75 * (1 - left / AP)})`; x.lineWidth = 3 * d; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
    }
    const gr = x.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, '#fff'); gr.addColorStop(.45, '#5d6168'); gr.addColorStop(.55, '#f1f3f6'); gr.addColorStop(1, '#1e2024');
    x.strokeStyle = gr; x.lineWidth = 10 * d * (1 + this.pulse * .5); x.beginPath(); x.arc(cx, cy, R * (1 + this.pulse * .08), 0, 7); x.stroke();
    x.fillStyle = '#ff1a2d'; x.font = `900 ${R * .5}px Archivo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(SONGS[this.song].bpm, cx, cy - R * .08); x.font = `700 ${R * .18}px Archivo, sans-serif`; x.fillStyle = '#aaa'; x.fillText('BPM', cx, cy + R * .32);
    this.fx = this.fx.filter(f => now - f[1] < 600);
    for (const f of this.fx) { const a = 1 - (now - f[1]) / 600; x.globalAlpha = a; x.fillStyle = f[0] === 'PERFECT' ? '#fff' : f[0] === 'GOOD' ? '#ff8a95' : '#666'; x.font = `900 ${R * .38}px Archivo, sans-serif`; x.fillText(f[0], cx, cy - R * 1.6 - (1 - a) * 30 * d); }
    x.globalAlpha = 1;
  },
},
/* 8 ---------------------------------------------------------- */
{
  name: 'LED Wall', pitch: "It looks like the LED wall at a rage show: nothing but giant type flashing red, black and white on the beat. It's stark and loud, closest to Carti and Kanye, and it uses no 3D at all.",
  play: 'Tap to drop the beat and the wall goes off.',
  init(st) {
    st.classList.add('led');
    const words = ['KROMEHRT', ...SONGS.map(s => s.t)];
    st.insertAdjacentHTML('beforeend', Array.from({ length: 5 }, (_, i) => {
      const w = words[i % words.length], cls = i % 2 ? 'b' : 'a', txt = Array(6).fill(w).join(' \u2020 ');
      return `<div class="lr ${i % 2 ? 'rev' : ''}" style="--d:${7 + i * 2.3}s"><span class="${cls}">${txt} \u2020 ${txt}</span></div>`;
    }).join('') + `<p class="hint">Tap to drop</p>`);
    this.st = st; this.k = -1; this.drop = 0;
    this.sch = [['#000', '#ff1a2d'], ['#ff1a2d', '#000'], ['#000', '#fff'], ['#fff', '#000']];
    st.addEventListener('pointerdown', () => { this.drop = performance.now(); st.classList.add('drop'); thump(1, 120); noise(.4, .3, 800); ac(); });
  },
  frame(now) {
    const dropping = now - this.drop < 1400;
    if (!dropping) this.st.classList.remove('drop');
    const sub = dropping ? 4 : 1, k = Math.floor(now / (60000 / 150 / sub));
    if (k !== this.k) { this.k = k; const s = this.sch[dropping ? k % 4 : (k % 8 < 6 ? 0 : 1)]; this.st.style.setProperty('--bg', s[0]); this.st.style.setProperty('--fg', s[1]); if (dropping) thump(.35, 100); }
  },
},
/* 9 ---------------------------------------------------------- */
{
  name: 'Red Smoke', pitch: "Thick red smoke fills the site, with your name in it. It's moody and cinematic, and it works behind anything: covers, your photo, the player.",
  play: 'Move through the smoke and it parts around you.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<p class="wm" style="inset:auto 0 42%;color:#fff;opacity:.9;text-shadow:0 0 30px rgba(255,26,45,.9);font-size:clamp(54px,15vw,170px)">KROMEHRT</p><p class="hint">Move through it</p>`);
    this.g = makeGL(st, HEAD + `
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);
  vec2 m=uPtr; float dm=length(uv-m);
  vec2 p=uv*2.2;
  vec2 q=vec2(fbm(p+uTime*.07),fbm(p+vec2(5.2,1.3)-uTime*.05));
  q+=(uv-m)/(dm*dm*10.+.35)*(.25+uVal);
  float f=fbm(p+2.4*q+vec2(0.,-uTime*.12));
  vec3 col=mix(vec3(.01,0.,0.),vec3(.55,.01,.04),smoothstep(.25,.75,f));
  col+=vec3(1.,.12,.15)*pow(f,4.)*1.6+vec3(1.)*pow(f,9.)*.8;
  col*=1.+1.2*exp(-dm*3.5);
  col*=1.-.45*dot(uv,uv);
  gl_FragColor=vec4(col/(1.+col*.25),1.);
}`);
    this.P = track(st); this.push = 0; this.lx = 0; this.ly = 0;
  },
  frame(now, dt) {
    if (!this.g) return;
    const [sx, sy] = this.P.ease(now);
    const st = this.g.cv, mn = Math.min(st.width, st.height);
    const px = sx * .5 * st.width / mn, py = sy * .5 * st.height / mn;
    const sp = Math.hypot(px - this.lx, py - this.ly) / Math.max(dt, .001); this.lx = px; this.ly = py;
    this.push += (clamp(sp * .15, 0, 1) - this.push) * .1;
    this.g.draw(now, { uPtr: [px, py], uVal: this.push });
  },
},
/* 10 --------------------------------------------------------- */
{
  name: 'Orbit', pitch: "KROMEHRT is a chrome planet and every song is a moon. Each new drop adds a moon, so the system grows with your discography. It's a world in the Travis Scott sense.",
  play: 'Drag to spin the system. Tap to change the song.',
  init(st) {
    st.insertAdjacentHTML('beforeend', `<div class="hud"><div><small>Moon</small><span class="big" id="o-song" style="font-size:clamp(22px,6vw,40px)">TrapDoor</span></div></div><p class="hint">Drag to spin. Tap to change song.</p>`);
    this.g = makeGL(st, RM(`
vec3 mp(float i){float r=1.05+i*.36;float a=uTime*(.45-i*.1)+uVal+i*2.1;return vec3(cos(a)*r,sin(a)*r*.1,sin(a)*r);}
float map(vec3 p){
  p.yz*=rot(.38-uPtr.y*.3); p.xz*=rot(uPtr.x*.3);
  float d=length(p)-.55;
  d=min(d,max(abs(p.y)-.008,abs(length(p.xz)-.82)-.1));
  for(int i=0;i<3;i++){d=min(d,length(p-mp(float(i)))-.11);}
  return d;
}`, { cam: '5.0', tint: 'vec3(.75,.8,1.)', post: `
  vec3 pp=p; pp.yz*=rot(.38-uPtr.y*.3); pp.xz*=rot(uPtr.x*.3);
  if(length(pp-mp(uSel))<.14) col+=vec3(1.,.1,.15)*(.8+.6*uBeat);` }));
    this.P = track(st); this.off = 0; this.sel = 0;
    st.addEventListener('pointerup', () => { if (this.P.moved < 10) { this.sel = (this.sel + 1) % 3; $('o-song').textContent = SONGS[this.sel].t; thump(.6, 110); } });
  },
  frame(now) {
    if (!this.g) return;
    if (this.P.down) this.off += this.P.vx * 3; this.P.vx *= .85;
    this.g.draw(now, { uPtr: this.P.ease(now, false), uVal: this.off, uSel: this.sel, uBeat: lubdub(now, SONGS[this.sel].bpm, .5) });
  },
},
];

/* ================= build panels ================= */
const SLOTS = ['Opening', 'Songs', 'Toy', 'Logo'];
let picks = {}; try { picks = JSON.parse(localStorage.getItem('krome-board-v1') || '{}'); } catch (_) {}
const save = () => { try { localStorage.setItem('krome-board-v1', JSON.stringify(picks)); } catch (_) {} };
$('panels').innerHTML = CONCEPTS.map((c, i) => `<section class="pan" id="p${i + 1}" data-i="${i}">
  <div class="stage" id="st${i}"></div>
  <div class="info">
    <div class="row"><span class="no">${String(i + 1).padStart(2, '0')}</span><h2>${c.name}</h2></div>
    <p class="pitch">${c.pitch}</p>
    <p class="play"><b>You play:</b> ${c.play}</p>
    <div class="tags">${[...SLOTS, 'Nah'].map(s => `<button type="button" class="${s === 'Nah' ? 'nah' : ''}" data-c="${i}" data-s="${s}" aria-pressed="${!!(picks[i] || []).includes(s)}">${s}</button>`).join('')}</div>
  </div></section>`).join('');

document.addEventListener('click', e => {
  const b = e.target.closest('.tags button'); if (!b) return;
  const i = b.dataset.c, s = b.dataset.s; let cur = picks[i] || [];
  if (s === 'Nah') cur = cur.includes('Nah') ? [] : ['Nah'];
  else { cur = cur.filter(x => x !== 'Nah'); cur = cur.includes(s) ? cur.filter(x => x !== s) : [...cur, s]; }
  picks[i] = cur; save();
  b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', cur.includes(x.dataset.s)));
  renderMix();
});
function mixText() {
  const lines = [...SLOTS, 'Nah'].map(s => { const names = CONCEPTS.filter((c, i) => (picks[i] || []).includes(s)).map(c => c.name); return [s, names]; });
  return lines;
}
function renderMix() {
  $('mixout').innerHTML = mixText().map(([s, n]) => `<div class="slot"><b>${s}</b><span class="${n.length ? '' : 'none'}">${n.length ? n.join(', ') : 'Nothing yet'}</span></div>`).join('');
}
renderMix();
let tt; const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
$('copy').addEventListener('click', async () => {
  const txt = 'KROMEHRT picks\n' + mixText().map(([s, n]) => `${s}: ${n.length ? n.join(', ') : '-'}`).join('\n');
  try { await navigator.clipboard.writeText(txt); toast('Copied, now paste it in chat'); } catch (_) { toast('Copy blocked: select the list and copy it'); }
});
$('reset').addEventListener('click', () => { picks = {}; save(); document.querySelectorAll('.tags button').forEach(b => b.setAttribute('aria-pressed', 'false')); renderMix(); });

/* ================= run only what's on screen ================= */
const live = new Set();
const io = new IntersectionObserver(es => es.forEach(e => {
  const i = +e.target.dataset.i, c = CONCEPTS[i];
  if (e.isIntersecting) { if (!c.ready) { c.ready = true; c.init($('st' + i)); } live.add(i); }
  else { live.delete(i); c.stop && c.stop(); }
}), { threshold: .15 });
document.querySelectorAll('.pan').forEach(p => io.observe(p));

let last = performance.now(), acc = 0, fr = 0;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  acc += dt; fr++;
  if (acc > 1.2) { const fps = fr / acc; if (fps < 45 && Q > .35) Q = Math.max(.35, Q * .85); else if (fps > 58 && Q < (coarse ? .75 : 1)) Q = Math.min(coarse ? .75 : 1, Q * 1.05); acc = 0; fr = 0; }
  live.forEach(i => { try { CONCEPTS[i].frame(now, dt); } catch (err) { console.error(err); } });
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
}
