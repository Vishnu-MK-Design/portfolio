/* Ember Hex Sphere for the closing card (raw WebGL2, no library).
   Adapted from the Originkit component "Ember Hex Sphere", white preset.
   Loaded by fx.js only when the card is near the screen. */
const NOISE = `
vec3 mod289(vec3 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m*m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}`

const SHELL_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aCenter;
layout(location=1) in vec3 aDir;
layout(location=2) in vec3 aNormal;
layout(location=3) in vec2 aInfo;
uniform mat3 uRot;
uniform float uShellR; uniform float uDepthR; uniform float uAmp; uniform float uPush; uniform float uSink;
uniform float uTime; uniform float uFreq; uniform float uEvolve; uniform float uDrift; uniform float uBands; uniform float uBandMix; uniform float uSeed;
uniform float uFocal; uniform float uDist; uniform float uAspect; uniform vec2 uOffset;
uniform vec2 uPointer; uniform float uPointerAmt; uniform float uPointerSigma;
uniform vec3 uLight; uniform float uSpecPow; uniform float uSpecAmt;
out vec3 vN; out vec3 vP; out float vKind; out float vInfo; out float vDisp; out float vSpec;
${NOISE}
float field(vec3 c){
  float a = uTime * uDrift; float ca = cos(a), sa = sin(a);
  vec3 r = vec3(ca*c.x - sa*c.z, c.y, sa*c.x + ca*c.z);
  vec3 q = r * uFreq + vec3(uSeed, uSeed * 1.7, uTime * uEvolve);
  float n = snoise(q) * 0.75 + snoise(q * 2.1 + 17.0) * 0.25;
  float lon = atan(c.z, c.x);
  float b = sin(lon * uBands + uTime * 0.5 + uSeed);
  b = sign(b) * sqrt(abs(b));
  return mix(n * 1.4, b, uBandMix);
}
void main(){
  vec3 wc = uRot * aCenter;
  float f = clamp(field(aCenter), -1.0, 1.0);
  // Patchy: about half the tiles sink deep into pits, the rest sit flush or rise a little.
  float sinkT = smoothstep(-0.05, 0.3, -f);
  float pushT = smoothstep(0.25, 0.85, f);
  float d = pushT * uAmp * uPush - sinkT * uAmp * uSink;
  vec3 cp = wc * uShellR;
  float w0 = uDist - cp.z;
  vec2 sc = vec2(uFocal * cp.x / w0 * uAspect, uFocal * cp.y / w0) + uOffset;
  vec2 dv = sc - uPointer; dv.x /= max(uAspect, 1e-4);
  float g = exp(-dot(dv, dv) / max(uPointerSigma * uPointerSigma, 1e-5)) * smoothstep(0.0, 0.35, wc.z);
  d += g * uPointerAmt;
  float side = step(0.5, aInfo.x);
  float r = uShellR * (1.0 + d - side * (1.0 - aInfo.y) * uDepthR);
  vec3 pos = uRot * (aDir * r);
  float w = uDist - pos.z;
  gl_Position = vec4(uFocal * pos.x * uAspect + uOffset.x * w, uFocal * pos.y + uOffset.y * w, (w - uDist) * 0.3 * w, w);
  vN = side > 0.5 ? uRot * aNormal : wc;
  vP = pos;
  vKind = side;
  vInfo = aInfo.y;
  vDisp = clamp(abs(d) / max(uAmp * 0.5, 1e-4), 0.0, 1.0);
  vec3 tc = wc * uShellR * (1.0 + d);
  vec3 V = normalize(vec3(0.0, 0.0, uDist) - tc);
  vec3 Hh = normalize(uLight + V);
  vSpec = pow(max(dot(wc, Hh), 0.0), uSpecPow) * uSpecAmt * (1.0 - 0.8 * sinkT);
}`

const SHELL_FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vP; in float vKind; in float vInfo; in float vDisp; in float vSpec;
uniform vec3 uTile; uniform vec3 uGlow; uniform vec3 uWallShadow; uniform vec3 uRim; uniform vec3 uHigh; uniform vec3 uHot; uniform vec3 uLight;
uniform float uEdgeW; uniform float uInner; uniform float uDist; uniform float uCapK; uniform float uRimK; uniform float uWallK;
out vec4 o;
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(vec3(0.0, 0.0, uDist) - vP);
  float facing = dot(N, V);
  float k = max(0.06 + 0.94 * vDisp, 0.75 * uInner);
  vec3 col;
  if (vKind > 0.5) {
    float lit = clamp(0.3 + 0.7 * abs(facing), 0.0, 1.0);
    col = mix(uWallShadow, uGlow, lit) * (0.12 + 1.05 * k) * uWallK;
    col = mix(col, uHot, smoothstep(0.8, 1.0, vInfo) * 0.55 * vDisp);
  } else if (facing > 0.0) {
    float diff = max(dot(N, uLight), 0.0);
    float dim = mix(1.0, 0.35, uInner);
    col = uTile * (0.75 + 1.7 * diff) * dim * uCapK;
    float fres = pow(1.0 - facing, 2.5);
    col += uRim * fres * uRimK * dim;
    col += uGlow * 0.05 * vDisp;
    col += uHigh * vSpec;
    float ew = uEdgeW * mix(1.0, 1.8, uInner);
    float re = smoothstep(1.0 - ew, 1.0 - ew * 0.35, vInfo);
    float ri = mix(vDisp, 0.85, uInner);
    col = mix(col, uGlow * (0.75 + 0.4 * vDisp) * uWallK, re * ri);
  } else {
    col = mix(uGlow * 0.12, uGlow * 0.8, smoothstep(0.55, 0.95, vInfo)) * uWallK;
  }
  o = vec4(col, 1.0);
}`

const QUAD_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`

const CORE_FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec2 uCenter; uniform float uRad; uniform float uAspect; uniform vec3 uCore; uniform vec3 uHot;
out vec4 o;
void main(){
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec2 p = ndc - uCenter; p.x /= max(uAspect, 1e-4);
  float rr = length(p) / max(uRad, 1e-4);
  if (rr > 1.0) discard;
  vec2 hp = p / max(uRad, 1e-4) - vec2(0.12, 0.12);
  float hot = exp(-dot(hp, hp) * 18.0);
  vec3 col = uCore * (1.0 - 0.5 * rr) + uHot * hot * 0.9;
  o = vec4(col, 1.0);
}`

const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uDir; uniform float uThresh; uniform vec2 uRes;
out vec4 o;
vec3 tap(vec2 uv){
  vec3 c = texture(uTex, uv).rgb;
  float m = max(c.r, max(c.g, c.b));
  return mix(c, c * smoothstep(0.45, 0.85, m), uThresh);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 s = tap(uv) * 0.227027;
  s += (tap(uv + uDir) + tap(uv - uDir)) * 0.1945946;
  s += (tap(uv + uDir * 2.0) + tap(uv - uDir * 2.0)) * 0.1216216;
  s += (tap(uv + uDir * 3.0) + tap(uv - uDir * 3.0)) * 0.054054;
  s += (tap(uv + uDir * 4.0) + tap(uv - uDir * 4.0)) * 0.016216;
  o = vec4(s, 1.0);
}`

/* Composite: premultiplied, so the card shows through and the glow adds light on top of it */
const COMP_FS = `#version 300 es
precision highp float;
uniform sampler2D uScene; uniform sampler2D uBloom; uniform float uGlowAmt; uniform vec2 uRes;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 s = texture(uScene, uv);
  o = vec4(min(s.rgb + texture(uBloom, uv).rgb * uGlowAmt, 1.0), s.a);
}`;

/* The white preset, slowed so it turns like the Deliver ball in fx.js: speed * spin = .22 rad/s */
const SPIN = 33 * Math.PI / 180;
const P = {
  speed: .22 / SPIN, spin: SPIN, tilt: 12 * Math.PI / 180, hover: 2,
  bandEvery: 4.5, bandPhase: 3.1, bandBoost: .7, bands: 6,
  seam: .07, amp: .18, pushOut: .25, sinkIn: 1, noise: 1, evolve: .31, drift: 25 * Math.PI / 180,
  spec: .7, gloss: 36, fresnel: .85, studio: 1, wall: 1.5, edge: .16,
  halo: .38, haloSize: .026, camDist: 4.5, inner: .7, core: .66, pointer: .24,
  glowColor: rgb('#FF3900'), tileColor: rgb('#DADADA'), coreColor: rgb('#681915'), wallShadow: rgb('#77100D'),
  hotColor: rgb('#EA7674'), rimColor: rgb('#795450'), highlight: rgb('#F0F0F0')
};
const LIGHT = (() => { const a = 37 * Math.PI / 180, z = .15; return nz([Math.cos(a) * (1 - z), Math.sin(a) * (1 - z), z]); })();

function rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function nz(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* Goldberg sphere (dual of a geodesic icosphere) as hex prisms, 11 floats per vertex */
function buildSphere(n, gap) {
  const t = (1 + Math.sqrt(5)) / 2;
  const base = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nz);
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const verts = [], map = new Map(), tris = [];
  const vid = p => {
    const v = nz(p), k = v.map(x => Math.round(x * 1e4)).join();
    let i = map.get(k);
    if (i === undefined) { i = verts.length; verts.push(v); map.set(k, i); }
    return i;
  };
  for (const [a, b, c] of faces) {
    const A = base[a], B = base[b], C = base[c], g = [];
    for (let i = 0; i <= n; i++) {
      g[i] = [];
      for (let j = 0; j <= n - i; j++) g[i][j] = vid([0, 1, 2].map(k => A[k] + (B[k] - A[k]) * i / n + (C[k] - A[k]) * j / n));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      tris.push([g[i][j], g[i + 1][j], g[i][j + 1]]);
      if (i + j < n - 1) tris.push([g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]]);
    }
  }
  const corners = verts.map(() => []);
  for (const tr of tris) {
    const [a, b, c] = tr.map(i => verts[i]);
    const cen = nz([a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]]);
    for (const i of tr) corners[i].push(cen);
  }
  const out = [], shrink = 1 - gap;
  verts.forEach((c, vi) => {
    const u = nz(cross(c, Math.abs(c[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), w = cross(c, u);
    const s = corners[vi].map(k => ({ k, a: Math.atan2(dot(k, w), dot(k, u)) })).sort((p, q) => p.a - q.a)
      .map(({ k }) => nz([0, 1, 2].map(i => c[i] + (k[i] - c[i]) * shrink)));
    const push = (d, m, kind, info) => out.push(c[0], c[1], c[2], d[0], d[1], d[2], m[0], m[1], m[2], kind, info);
    s.forEach((a, m) => {
      const b = s[(m + 1) % s.length];
      push(c, c, 0, 0); push(a, c, 0, 1); push(b, c, 0, 1);
      const mid = [0, 1, 2].map(i => (a[i] + b[i]) / 2), dm = dot(mid, c), sn = nz(mid.map((x, i) => x - c[i] * dm));
      push(a, sn, 1, 1); push(b, sn, 1, 1); push(a, sn, 1, 0);
      push(b, sn, 1, 1); push(b, sn, 1, 0); push(a, sn, 1, 0);
    });
  });
  return { data: new Float32Array(out), count: out.length / 11 };
}

/* place(w, h) returns the sphere's centre and radius in CSS px inside the canvas */
export default function mount(canvas, { place, detail = 13, maxDpr = 2, still = false, fine = true }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return false;

  const program = (vs, fs, names) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
      gl.attachShader(p, sh); gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    const u = { p };
    names.split(' ').forEach(n => { u[n] = gl.getUniformLocation(p, n); });
    return u;
  };
  const S = program(SHELL_VS, SHELL_FS, 'uRot uShellR uDepthR uAmp uPush uSink uTime uFreq uEvolve uDrift uBands uBandMix uSeed uFocal uDist uAspect uOffset uPointer uPointerAmt uPointerSigma uLight uSpecPow uSpecAmt uTile uGlow uWallShadow uRim uHigh uHot uEdgeW uInner uCapK uRimK uWallK');
  const C = program(QUAD_VS, CORE_FS, 'uRes uCenter uRad uAspect uCore uHot');
  const B = program(QUAD_VS, BLUR_FS, 'uTex uDir uThresh uRes');
  const F = program(QUAD_VS, COMP_FS, 'uScene uBloom uGlowAmt uRes');

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const geo = buildSphere(detail, P.seam), shell = gl.createVertexArray();
  gl.bindVertexArray(shell);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, geo.data, gl.STATIC_DRAW);
  [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, off); });
  gl.bindVertexArray(null);

  // render targets, rebuilt when the size changes
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
  let T = null;
  const target = (w, h) => {
    const tex = gl.createTexture(), fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo };
  };
  const alloc = (w, h) => {
    if (T) {
      [T.scene, T.a, T.b].forEach(x => { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fbo); });
      gl.deleteFramebuffer(T.ms); T.rbs.forEach(r => gl.deleteRenderbuffer(r));
    }
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    T = { w, h, hw, hh, scene: target(w, h), a: target(hw, hh), b: target(hw, hh), ms: gl.createFramebuffer(), rbs: [] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    for (const [fmt, at] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
      const r = gl.createRenderbuffer(); T.rbs.push(r);
      gl.bindRenderbuffer(gl.RENDERBUFFER, r);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r);
    }
  };

  let cw = 1, ch = 1, quality = 1, pos = { x: 0, y: 0, r: 1 };
  const size = () => {
    cw = Math.max(1, canvas.clientWidth); ch = Math.max(1, canvas.clientHeight);
    const d = Math.min(devicePixelRatio || 1, maxDpr) * quality;
    canvas.width = Math.max(1, Math.round(cw * d)); canvas.height = Math.max(1, Math.round(ch * d));
    pos = place(cw, ch);
  };

  // pointer: tiles lift under the cursor, sink on press, a sideways drag spins the ball
  const ptr = { x: 0, y: 0, over: false, down: false, dx: 0, last: 0 };
  if (!still) {
    canvas.addEventListener('pointermove', e => {
      ptr.x = e.offsetX; ptr.y = e.offsetY; ptr.over = fine;
      if (ptr.down) { ptr.dx += e.clientX - ptr.last; ptr.last = e.clientX; }
    });
    canvas.addEventListener('pointerdown', e => { ptr.down = true; ptr.over = true; ptr.x = e.offsetX; ptr.y = e.offsetY; ptr.last = e.clientX; });
    canvas.addEventListener('pointerleave', () => { ptr.over = false; });
    ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { ptr.down = false; if (!fine) ptr.over = false; }));
  }

  const rot = (yaw, tilt) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tilt), sx = Math.sin(tilt);
    return new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
  };

  let clock = 0, t = 5.3, yaw = 5.3 * P.spin, vel = 0, over = 0, down = 0;
  const draw = dt => {
    const w = canvas.width, h = canvas.height, asp = h / w;
    if (!T || T.w !== w || T.h !== h) alloc(w, h);
    clock += dt; t += dt * P.speed;
    const tilt = P.tilt + Math.sin(clock * .2) * .08; // same slow sway as the Deliver ball
    vel = (vel + ptr.dx / cw * 8 * P.hover) * Math.exp(-dt * 2); ptr.dx = 0;
    yaw += dt * P.speed * P.spin + vel * dt;
    over += ((ptr.over ? 1 : 0) - over) * (1 - Math.exp(-dt * 6));
    down += ((ptr.down ? 1 : 0) - down) * (1 - Math.exp(-dt * 8));

    const rad = pos.r / (ch / 2) * .94, ox = pos.x / cw * 2 - 1, oy = 1 - pos.y / ch * 2;
    const band = Math.pow(.5 + .5 * Math.cos(2 * Math.PI * (t - P.bandPhase) / P.bandEvery), 6) * P.bandBoost;

    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(C.p);
    gl.uniform2f(C.uRes, w, h); gl.uniform2f(C.uCenter, ox, oy); gl.uniform1f(C.uRad, rad * P.core); gl.uniform1f(C.uAspect, asp);
    gl.uniform3fv(C.uCore, P.coreColor); gl.uniform3fv(C.uHot, P.hotColor);
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.useProgram(S.p); gl.bindVertexArray(shell);
    const f1 = {
      uDepthR: 1.107 / detail, uAmp: P.amp, uPush: P.pushOut, uSink: P.sinkIn, uTime: t, uFreq: P.noise, uEvolve: P.evolve, uDrift: P.drift,
      uBands: P.bands, uBandMix: band, uFocal: rad * Math.sqrt(P.camDist * P.camDist - 1), uDist: P.camDist, uAspect: asp,
      uPointerAmt: P.hover * P.amp * (over * .2 - down * .6), uPointerSigma: P.pointer * rad / .47, uSpecPow: P.gloss,
      uEdgeW: P.edge, uCapK: P.studio, uRimK: P.fresnel, uWallK: P.wall
    };
    for (const k in f1) gl.uniform1f(S[k], f1[k]);
    const f3 = { uLight: LIGHT, uTile: P.tileColor, uGlow: P.glowColor, uWallShadow: P.wallShadow, uRim: P.rimColor, uHigh: P.highlight, uHot: P.hotColor };
    for (const k in f3) gl.uniform3fv(S[k], f3[k]);
    gl.uniform2f(S.uOffset, ox, oy);
    gl.uniform2f(S.uPointer, ptr.x / cw * 2 - 1, 1 - ptr.y / ch * 2);
    [[1, 3, P.spec, 0, 1], [P.inner, 22, .1, 1, .8], [P.inner * P.inner, 40, .05, 1, .65]].forEach(([r, seed, spec, inner, k]) => {
      gl.uniformMatrix3fv(S.uRot, false, rot(yaw * k, tilt));
      gl.uniform1f(S.uShellR, r); gl.uniform1f(S.uSeed, seed); gl.uniform1f(S.uSpecAmt, spec); gl.uniform1f(S.uInner, inner);
      gl.drawArrays(gl.TRIANGLES, 0, geo.count);
    });
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.fbo);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);

    // glow: bright parts, blurred at half size
    const step = Math.max(.5, P.haloSize * h / 8);
    gl.useProgram(B.p); gl.bindVertexArray(quad); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(B.uTex, 0); gl.uniform2f(B.uRes, T.hw, T.hh); gl.viewport(0, 0, T.hw, T.hh);
    [[T.a, T.scene, step / T.hw, 0, 1], [T.b, T.a, 0, step / T.hh, 0]].forEach(([to, from, dx, dy, th]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform2f(B.uDir, dx, dy); gl.uniform1f(B.uThresh, th); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.useProgram(F.p);
    gl.bindTexture(gl.TEXTURE_2D, T.scene.tex); gl.uniform1i(F.uScene, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.b.tex); gl.uniform1i(F.uBloom, 1);
    gl.uniform1f(F.uGlowAmt, P.halo); gl.uniform2f(F.uRes, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  };

  size(); draw(0);
  new ResizeObserver(() => { size(); draw(0); }).observe(canvas);
  if (still) return true;

  // runs only while on screen; drops resolution if the device can't keep up
  let raf = 0, last = 0, vis = false, lost = false, sum = 0, n = 0;
  const loop = now => {
    raf = 0;
    if (!vis || lost || document.hidden) return;
    const gap = last ? now - last : 16; last = now;
    draw(Math.min(gap / 1000, .05));
    if (gap < 200) { sum += gap; n++; }
    if (n >= 45) { if (sum / n > 26 && quality > .5) { quality *= .8; size(); } sum = n = 0; }
    raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf && vis && !lost && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; go(); }).observe(canvas);
  document.addEventListener('visibilitychange', go);
  canvas.addEventListener('webglcontextlost', () => { lost = true; canvas.dispatchEvent(new CustomEvent('ember:off')); });
  return true;
}
