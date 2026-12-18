/* ============================================================
   KROMEHRT v2 — chrome anatomical heart inside red smoke
   One fullscreen WebGL fragment shader. No libraries.
   ============================================================ */
(function () {
  const canvas = document.getElementById('gl');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { document.documentElement.classList.add('no-gl'); window.HEART = null; return; }

  const fs = `
precision highp float;
uniform vec2 uRes, uTilt, uPtr;
uniform float uTime, uZoom, uBeat, uHeart, uPush, uFog;
uniform vec3 uTint;

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdEll(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}

// Anatomical heart: ventricles, atria, aortic arch + branches, pulmonary trunk, vena cava
float map(vec3 p){
  p.xz*=rot(sin(uTime*.35)*.7+uTilt.x*1.3);
  p.yz*=rot(-uTilt.y*.6);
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
}
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1)*.0015;return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}
vec3 env(vec3 r){
  vec3 c=mix(vec3(.015),vec3(.11),smoothstep(-.3,.6,r.y));
  float a=atan(r.x,r.z);
  c+=vec3(1.25)*smoothstep(.62,.7,r.y)*smoothstep(.98,.8,r.y);
  c+=vec3(1.1)*smoothstep(.06,0.,abs(a-1.1))*smoothstep(-.4,.2,r.y);
  c+=vec3(.6)*smoothstep(.04,0.,abs(a+2.))*smoothstep(-.2,.4,r.y);
  c+=uTint*.7*smoothstep(-.1,-.75,r.y);
  c+=vec3(.55)*smoothstep(.05,0.,abs(r.y+.38));
  c+=uTint*1.1*smoothstep(.035,0.,abs(r.y+.02));
  return c;
}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);

  // ---- red smoke ----
  vec2 m=uPtr; float dm=length(uv-m);
  vec2 sp=uv*(2.2-uZoom*1.2);
  float t=uTime*(1.+uZoom*2.);
  vec2 qq=vec2(fbm(sp+t*.07),fbm(sp+vec2(5.2,1.3)-t*.05));
  qq+=(uv-m)/(dm*dm*10.+.35)*(.2+uPush);
  float f=fbm(sp+2.4*qq+vec2(0.,-t*.12));
  float dens=.55+uFog*.8+uBeat*.25;
  vec3 col=mix(vec3(.01,0.,0.),uTint*.55,smoothstep(.25,.75,f))*dens;
  col+=uTint*pow(f,4.)*1.6*dens+vec3(1.)*pow(f,9.)*.7;
  col*=1.+.8*exp(-dm*3.5);

  // ---- heart ----
  if(uHeart>.01){
    float camZ=mix(4.6,1.25,uZoom);
    vec3 ro=vec3(0.,0.,camZ),rd=normalize(vec3(uv,-1.6));
    float tt=0.,d;bool hit=false;
    for(int i=0;i<64;i++){d=map(ro+rd*tt);if(d<.002){hit=true;break;}tt+=d;if(tt>7.)break;}
    if(hit){
      vec3 p=ro+rd*tt;vec3 n=nrm(p);vec3 r=reflect(rd,n);
      float fr=pow(1.-max(dot(n,-rd),0.),3.);
      vec3 hc=env(r)*mix(.55,1.15,fr);
      hc+=uTint*fr*.8*(.6+uBeat);
      col=mix(col,hc,uHeart);
    } else {
      col*=mix(1.,.55,uHeart*(1.-uFog));   // darker smoke around the heart so it pops
      col+=uTint*.18*exp(-length(uv)*2.2)*(1.+uBeat*1.5)*uHeart;
    }
  }

  // tiny glitch shear on strong beats
  col*=1.-.5*dot(uv,uv);
  col=col/(1.+col*.3);
  gl_FragColor=vec4(pow(col,vec3(.92)),1.);
}`;

  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const prog = gl.createProgram();
  const v = sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) { document.documentElement.classList.add('no-gl'); window.HEART = null; return; }
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['uRes', 'uTime', 'uZoom', 'uBeat', 'uHeart', 'uPush', 'uFog', 'uTilt', 'uPtr', 'uTint'].forEach(n => U[n] = gl.getUniformLocation(prog, n));

  // Public state, written by main.js
  const S = { zoom: 0, heart: 1, fog: 0, beat: 0, push: 0, tilt: [0, 0], ptr: [0, 0], tint: [1, .1, .16], hidden: false };
  const cur = { zoom: 0, heart: 1, fog: 0, tilt: [0, 0], ptr: [0, 0], tint: [1, .1, .16] };

  const mobile = matchMedia('(pointer:coarse)').matches;
  let scale = mobile ? .5 : .7;
  const minScale = .3, maxScale = mobile ? .65 : .9;
  let W = 0, H = 0;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(2, Math.round(innerWidth * dpr * scale)); H = Math.max(2, Math.round(innerHeight * dpr * scale));
    canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H);
  }
  resize(); addEventListener('resize', resize);

  let last = performance.now(), acc = 0, frames = 0, running = true; const t0 = last;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(loop); } });
  const lerp = (a, b, k) => a + (b - a) * k;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!S.hidden) {   // skip drawing while an opaque LED wall covers the screen
      acc += dt; frames++;
      if (acc > 1) { const fps = frames / acc; if (fps < 52 && scale > minScale) { scale = Math.max(minScale, scale * .85); resize(); } else if (fps > 58 && scale < maxScale) { scale = Math.min(maxScale, scale * 1.06); resize(); } acc = 0; frames = 0; }
      const k = 1 - Math.pow(.0015, dt);
      cur.zoom = lerp(cur.zoom, S.zoom, k); cur.heart = lerp(cur.heart, S.heart, k); cur.fog = lerp(cur.fog, S.fog, k);
      for (let i = 0; i < 2; i++) { cur.tilt[i] = lerp(cur.tilt[i], S.tilt[i], k * .6); cur.ptr[i] = lerp(cur.ptr[i], S.ptr[i], k * .5); }
      for (let i = 0; i < 3; i++) cur.tint[i] = lerp(cur.tint[i], S.tint[i], k * .5);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform1f(U.uTime, (now - t0) / 1000);
      gl.uniform1f(U.uZoom, cur.zoom); gl.uniform1f(U.uHeart, cur.heart); gl.uniform1f(U.uFog, cur.fog);
      gl.uniform1f(U.uBeat, S.beat); gl.uniform1f(U.uPush, S.push);
      gl.uniform2f(U.uTilt, cur.tilt[0], cur.tilt[1]); gl.uniform2f(U.uPtr, cur.ptr[0], cur.ptr[1]);
      gl.uniform3f(U.uTint, cur.tint[0], cur.tint[1], cur.tint[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.HEART = S;
})();
