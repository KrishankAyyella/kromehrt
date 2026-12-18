/* ============================================================
   THE CHROME HEART — raymarched liquid-chrome heart + red tunnel
   One fullscreen WebGL fragment shader. No libraries.
   ============================================================ */
(function () {
  const canvas = document.getElementById('gl');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { document.documentElement.classList.add('no-gl'); window.HEART = null; return; }

  const vs = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const fs = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uZoom, uMix, uBeat, uCrack;
uniform vec2 uTilt;
uniform vec3 uTint;

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}

// Heart (after iq's classic 3D heart), unit-ish scale
float sdHeart(vec3 p){
  p *= 15.0;
  p.y += 2.5;
  float x = abs(p.x);
  float y = 4.0 + p.y*1.2 - x*sqrt(max((20.0-x)/15.0,0.0));
  float z = p.z * (2.0 - y/15.0);
  float d = length(vec3(x,y,z)) - 15.0;
  return d/45.0;
}

float map(vec3 p){
  float b = uBeat;
  p.xz *= rot(sin(uTime*0.45)*0.75 + uTilt.x*1.1);
  p.yz *= rot(uTilt.y*0.8);
  p /= 1.0 + 0.07*b;
  // liquid wobble
  float w = 0.035 + 0.05*b;
  p += w*sin(p.yzx*5.0 + uTime*1.7);
  p += 0.015*sin(p.zxy*11.0 - uTime*2.3);
  float d = sdHeart(p);
  // cracks: thin grooves that open with uCrack
  float cr = abs(sin(p.x*9.0+sin(p.y*7.0)*1.5)*sin(p.y*8.0+p.z*6.0));
  d += uCrack*0.03*smoothstep(0.08,0.0,cr);
  return d*(1.0+0.07*b);
}

vec3 normal(vec3 p){
  const vec2 k = vec2(1,-1)*0.0015;
  return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));
}

// Procedural studio environment for chrome reflections
vec3 env(vec3 r){
  vec3 c = mix(vec3(0.015), vec3(0.11), smoothstep(-0.3,0.6,r.y));
  float ang = atan(r.x, r.z);
  // overhead softbox
  c += vec3(1.25)*smoothstep(0.62,0.7,r.y)*smoothstep(0.98,0.8,r.y);
  // vertical strip lights
  c += vec3(1.1)*smoothstep(0.06,0.0,abs(ang-1.1))*smoothstep(-0.4,0.2,r.y);
  c += vec3(0.6)*smoothstep(0.04,0.0,abs(ang+2.0))*smoothstep(-0.2,0.4,r.y);
  // tinted floor glow + horizon line
  c += uTint*0.7*smoothstep(-0.1,-0.75,r.y);
  c += vec3(0.55)*smoothstep(0.05,0.0,abs(r.y+0.38));
  c += uTint*1.1*smoothstep(0.035,0.0,abs(r.y+0.02));
  return c;
}

vec3 heartScene(vec2 uv){
  float camZ = mix(uRes.x<uRes.y ? 3.6 : 3.9, 0.55, uZoom);
  vec3 ro = vec3(0.0, 0.0, camZ);
  vec3 rd = normalize(vec3(uv, -1.6));
  float t = 0.0, d;
  bool hit = false;
  for(int i=0;i<72;i++){
    d = map(ro+rd*t);
    if(d<0.0012){hit=true;break;}
    t += d;
    if(t>7.0) break;
  }
  // background: dark, tinted halo
  float rr = length(uv);
  vec3 col = uTint*0.16*exp(-rr*2.2)*(1.0+uBeat*1.5) + vec3(0.008);
  if(hit){
    vec3 p = ro+rd*t;
    vec3 n = normal(p);
    vec3 r = reflect(rd,n);
    float fre = pow(1.0-max(dot(n,-rd),0.0),3.0);
    col = env(r)*mix(0.55,1.15,fre);
    col *= vec3(0.94,0.95,1.0);
    col += uTint*fre*0.8*(0.6+uBeat);
    // crack glow
    float cr = abs(sin(p.x*9.0+sin(p.y*7.0)*1.5)*sin(p.y*8.0+p.z*6.0));
    col += uTint*3.0*uCrack*smoothstep(0.05,0.0,cr);
  }
  return col;
}

vec3 tunnel(vec2 uv){
  float a = atan(uv.y, uv.x);
  float r = length(uv)+0.001;
  float z = 0.35/r + uTime*(0.55+uBeat*0.6) + uZoom*3.0;
  float seg = a*6.0/3.14159;
  float rings = pow(abs(sin(z*5.0)), 18.0);
  float ribs = pow(abs(sin(seg*3.14159 + z*0.7)), 30.0);
  float n = hash(floor(vec2(seg*2.0, z*4.0)));
  vec3 col = uTint*(rings*1.4 + ribs*0.6) * smoothstep(0.0,0.6,r);
  col += vec3(0.9)*rings*ribs*2.0*smoothstep(0.1,0.7,r);
  col += uTint*0.25*step(0.93,n)*smoothstep(0.05,0.5,r);
  col *= 0.75 + uBeat*0.9;
  col += uTint*0.5*exp(-r*7.0)*(0.4+uBeat);   // light at the end
  return col;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/min(uRes.x,uRes.y);
  // tiny glitch shear on strong beats
  float g = step(0.985, hash(vec2(floor(uTime*20.0), floor(uv.y*30.0))))*uBeat;
  uv.x += g*0.04;
  vec3 col;
  if(uMix < 0.999) col = heartScene(uv);
  if(uMix > 0.001) col = mix(col, tunnel(uv), uMix);
  // vignette + tone
  col *= 1.0 - 0.55*dot(uv,uv);
  col = col/(1.0+col*0.35);
  col = pow(col, vec3(0.92));
  gl_FragColor = vec4(col,1.0);
}`;

  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const prog = gl.createProgram();
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) { document.documentElement.classList.add('no-gl'); window.HEART = null; return; }
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog); gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  ['uRes', 'uTime', 'uZoom', 'uMix', 'uBeat', 'uCrack', 'uTilt', 'uTint'].forEach(n => U[n] = gl.getUniformLocation(prog, n));

  // Public state, written by main.js
  const S = { zoom: 0, mix: 0, beat: 0, crack: 0, tilt: [0, 0], tint: [1, 0.1, 0.18] };
  const cur = { zoom: 0, mix: 0, crack: 0, tilt: [0, 0], tint: [1, 0.1, 0.18] };

  const mobile = matchMedia('(pointer:coarse)').matches;
  let scale = mobile ? 0.7 : 0.8;          // render resolution, adapts to frame rate
  const minScale = 0.4, maxScale = mobile ? 0.8 : 1;
  let W = 0, H = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(2, Math.round(innerWidth * dpr * scale));
    H = Math.max(2, Math.round(innerHeight * dpr * scale));
    canvas.width = W; canvas.height = H;
    gl.viewport(0, 0, W, H);
  }
  resize();
  addEventListener('resize', resize);

  let last = performance.now(), acc = 0, frames = 0, running = true, t0 = last;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(loop); } });

  const lerp = (a, b, k) => a + (b - a) * k;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    // adaptive resolution
    acc += dt; frames++;
    if (acc > 1) {
      const fps = frames / acc;
      if (fps < 45 && scale > minScale) { scale = Math.max(minScale, scale * 0.85); resize(); }
      else if (fps > 58 && scale < maxScale) { scale = Math.min(maxScale, scale * 1.06); resize(); }
      acc = 0; frames = 0;
    }
    const k = 1 - Math.pow(0.0015, dt);
    cur.zoom = lerp(cur.zoom, S.zoom, k);
    cur.mix = lerp(cur.mix, S.mix, k);
    cur.crack = lerp(cur.crack, S.crack, k);
    cur.tilt[0] = lerp(cur.tilt[0], S.tilt[0], k * 0.6);
    cur.tilt[1] = lerp(cur.tilt[1], S.tilt[1], k * 0.6);
    for (let i = 0; i < 3; i++) cur.tint[i] = lerp(cur.tint[i], S.tint[i], k * 0.5);

    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uTime, (now - t0) / 1000);
    gl.uniform1f(U.uZoom, cur.zoom);
    gl.uniform1f(U.uMix, cur.mix);
    gl.uniform1f(U.uBeat, S.beat);
    gl.uniform1f(U.uCrack, cur.crack);
    gl.uniform2f(U.uTilt, cur.tilt[0], cur.tilt[1]);
    gl.uniform3f(U.uTint, cur.tint[0], cur.tint[1], cur.tint[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.HEART = S;
})();
