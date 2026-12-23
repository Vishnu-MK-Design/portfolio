/* Vishnu MK portfolio — extra effects
   1. Arrow reveal buttons: the round badge grows to fill the pill on hover
   2. Modal cards: case gallery images open in a dialog that morphs out of the card
   3. Home hero: chroma waves (WebGL fragment shader, screen-blended over the hero)
   4. Ember hex sphere for the Deliver and Contact cards (loaded only when near)
   5. Ember hex sphere for the closing card (ember.js, loaded only when near)
   Everything here is progressive: without JS, WebGL or motion the page still works. */
(() => {
  const SELF = document.currentScript.src;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = matchMedia('(max-width: 900px)').matches;

  initArrowReveal();
  initModalCards();
  initWaves();
  initHex();
  initEmber();

  /* ------------------------------------------------------------
     5. Ember hex sphere (closing card)
     ------------------------------------------------------------ */
  function initEmber() {
    const box = $('[data-ember]'), cv = box && $('.cl-em', box);
    if (!cv) return;
    const off = () => box.classList.add('em-off');
    // a big ball that rises from the bottom edge of the card
    const place = (w, h) => {
      const r = Math.min(h * .89, w * .455);
      return { r, x: w * .5, y: h * .08 + r };
    };
    const near = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      near.disconnect();
      import(SELF.replace('fx.js', 'ember.js')).then(m => {
        const ok = m.default(cv, { place, fine, still: reduce, detail: small ? 9 : 13, maxDpr: small ? 1.75 : 2 });
        if (!ok) return off();
        cv.addEventListener('ember:off', off);
        requestAnimationFrame(() => cv.classList.add('on'));
      }).catch(off);
    }, { rootMargin: '500px' });
    near.observe(box);
  }

  /* ------------------------------------------------------------
     1. Arrow reveal buttons
     ------------------------------------------------------------ */
  function initArrowReveal() {
    const all = [];
    $$('.btn, .ah-cta, .ah-cv-btn').forEach(b => {
      const badge = $(':scope > .ic, :scope > .ah-arw', b);
      if (!badge || b.classList.contains('arv')) return;
      // the label must be an element so it can sit under the growing disc and slide
      [...b.childNodes].forEach(n => {
        if (n.nodeType === 3 && n.textContent.trim()) {
          const s = document.createElement('span'); s.className = 'arv-t'; s.textContent = n.textContent.trim(); n.replaceWith(s);
        }
      });
      const d = document.createElement('span'); d.className = 'arv-d'; d.setAttribute('aria-hidden', 'true');
      b.insertBefore(d, badge);
      b.classList.add('arv');
      const measure = () => {
        const w = b.offsetWidth, h = b.offsetHeight, bs = badge.offsetWidth;
        if (!w || !bs) return;
        const cx = badge.offsetLeft + bs / 2, cy = badge.offsetTop + badge.offsetHeight / 2;
        const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
        const st = b.style;
        st.setProperty('--arv-cx', cx + 'px'); st.setProperty('--arv-cy', cy + 'px'); st.setProperty('--arv-b', bs + 'px');
        st.setProperty('--arv-s', (2 * far * 1.04 / bs).toFixed(3));
        st.setProperty('--arv-x', (w / 2 - cx).toFixed(1) + 'px');
        st.setProperty('--arv-c', getComputedStyle(badge).backgroundColor);
      };
      measure();
      (b.closest('.ah-cv-card') || b).addEventListener('pointerenter', measure);
      b.addEventListener('focus', measure);
      all.push(measure);
    });
    const again = () => all.forEach(m => m());
    document.fonts?.ready.then(again);
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(again, 150); });
  }

  /* ------------------------------------------------------------
     2. Modal cards
     ------------------------------------------------------------ */
  function initModalCards() {
    const cards = $$('[data-mc]');
    if (!cards.length) return;
    const dlg = document.createElement('dialog');
    if (typeof dlg.showModal !== 'function') return;
    dlg.className = 'mcm'; dlg.setAttribute('aria-labelledby', 'mcm-h');
    dlg.setAttribute('data-lenis-prevent', '');   // the page scroll is stopped, the popup itself still scrolls
    dlg.innerHTML = '<div class="mcm-p"><button class="mcm-x" type="button" aria-label="Close"></button>' +
      '<div class="mcm-im"><img alt=""></div><div class="mcm-tx"><h3 id="mcm-h"></h3><p></p></div></div>';
    document.body.appendChild(dlg);
    const panel = $('.mcm-p', dlg), box = $('.mcm-im', dlg), img = $('img', dlg), title = $('h3', dlg), text = $('p', dlg);
    const EASE = 'cubic-bezier(.22, 1, .36, 1)';
    const root = document.documentElement;
    let cur = null, anim = null, closing = false;
    let film = null, plays = false;   // the clip in the popup, and whether it started by itself

    // FLIP: the panel starts exactly over the card (uniform scale, bottom clipped) and settles
    const fromCard = card => {
      const c = $('.mc-o', card).getBoundingClientRect(), r = panel.getBoundingClientRect();
      const s = c.width / r.width;
      const cut = Math.max(0, r.height - c.height / s);
      return { transform: `translate(${c.left - r.left}px, ${c.top - r.top}px) scale(${s})`, clipPath: `inset(0px 0px ${cut}px 0px round ${18 / s}px)` };
    };
    const settled = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 18px)' };

    // a card with a clip: the popup plays the same file, from the moment the card had reached
    const showFilm = (card, clip) => {
      const ask = { play: !reduce };
      card.dispatchEvent(new CustomEvent('mc-open', { detail: ask }));   // main.js pauses the card, and says no if the visitor had paused it
      const v = document.createElement('video'), at = clip.currentTime;
      const fits = $$('source', clip).find(s => !s.media || matchMedia(s.media).matches);
      v.muted = v.loop = v.playsInline = v.controls = true; v.preload = 'auto'; v.poster = img.src;
      v.setAttribute('aria-label', title.textContent + ', silent video');
      if (at) v.addEventListener('loadedmetadata', () => { v.currentTime = at; }, { once: true });
      v.addEventListener('error', () => { if (film === v) v.replaceWith(img); });
      v.src = clip.currentSrc || fits.src;
      film = v; plays = ask.play;
      box.replaceChildren(v);
    };
    const dropFilm = () => {
      if (!film) return;
      const v = film; film = null;
      v.pause(); v.removeAttribute('src'); v.load();
      box.replaceChildren(img);
    };

    const open = card => {
      if (dlg.open) return;
      cur = card;
      const im = $('img', card), w = +im.getAttribute('width') || 1600, h = +im.getAttribute('height') || 1000;
      panel.style.setProperty('--ar', (w / h).toFixed(4)); panel.style.setProperty('--nw', w);
      panel.style.setProperty('--cw', Math.round($('.mc-o', card).offsetWidth) + 'px');   // never smaller than the picture that was clicked
      img.width = w; img.height = h;
      img.src = im.currentSrc || im.src; img.alt = im.alt;
      title.textContent = $('.mc-bar b', card).textContent;
      text.textContent = $('.mc-d', card).textContent;
      const clip = $('.im video', card);
      if (clip) showFilm(card, clip);
      dlg.showModal();
      if (film && plays) film.play().catch(() => {});
      panel.scrollTop = 0;
      root.classList.add('mc-open'); window.lenis?.stop();
      requestAnimationFrame(() => dlg.classList.add('on'));
      $('.mcm-x', dlg).focus({ preventScroll: true });
      if (reduce) return;
      anim = panel.animate([fromCard(card), settled], { duration: 620, easing: EASE });
      card.style.visibility = 'hidden';
      anim.onfinish = () => { anim = null; };
    };
    // the clean-up hangs on the dialog's own "close" event, so it also runs when the
    // browser closes the dialog itself (a second Escape does that without asking)
    dlg.addEventListener('close', () => {
      const card = cur; cur = null; closing = false;
      anim?.cancel(); anim = null;
      dlg.classList.remove('on');
      root.classList.remove('mc-open'); window.lenis?.start();
      dropFilm();
      if (card) { card.style.visibility = ''; $('.mc-o', card).focus({ preventScroll: true }); card.dispatchEvent(new CustomEvent('mc-close')); }
    });
    const close = () => {
      if (!dlg.open || closing) return;
      dlg.classList.remove('on');
      if (film) {
        film.pause();
        const clip = $('.im video', cur);   // the card goes on from the picture the popup ends on
        if (clip && plays && film.readyState) clip.currentTime = film.currentTime;
      }
      if (reduce || !cur) { dlg.close(); return; }
      closing = true;
      panel.scrollTop = 0;
      // still opening: turn round from wherever the panel is now
      let from = settled;
      if (anim) { const cs = getComputedStyle(panel); from = { transform: cs.transform, clipPath: cs.clipPath }; anim.onfinish = null; anim.cancel(); }
      anim = panel.animate([from, fromCard(cur)], { duration: 480, easing: 'cubic-bezier(.5, 0, .25, 1)', fill: 'forwards' });
      anim.onfinish = () => dlg.close();
    };

    cards.forEach(card => $('.mc-o', card).addEventListener('click', () => open(card)));
    $('.mcm-x', dlg).addEventListener('click', close);
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  }

  /* ------------------------------------------------------------
     3. Home hero: chroma waves
     ------------------------------------------------------------ */
  function initWaves() {
    const cv = $('[data-waves]'); if (!cv) return;
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return;
    const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    // phones often run mediump at 16 bit, which is too coarse for the noise below
    const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uTime; uniform vec3 uMouse; uniform float uRad; uniform float uDen; uniform float uThin;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h(i), h(i + vec2(1., 0.)), u.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ return n(p) * .66 + n(p * 2.01 + vec2(1.7, 9.2)) * .34; }
/* thick soft ribbons: contour lines of a slowly warping field */
float field(vec2 p, float t){
  p *= 1.25;
  vec2 w = vec2(fbm(p * .65 + vec2(0., t * .45)), fbm(p * .65 + vec2(5.2, -t * .38)));
  p += 1.45 * 1.1 * (w - .5);
  return fbm(p + vec2(t * .12, -t * .08));
}
float ribbon(vec2 p, float t){
  float f = field(p, t);
  float d = abs(fract(f * uDen + .15) - .5) * 2.;
  // a soft gaussian falloff, no hard core: the ribbons read as blurred light
  return exp(-d * d * uThin) * .92 + exp(-d * d * uThin * .2) * .05;
}
void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 p = (fc - .5 * uRes) / uRes.y;
  vec2 m = (uMouse.xy - .5 * uRes) / uRes.y; vec2 d = p - m;
  p += normalize(d + 1e-4) * uMouse.z * .5 * uRad * exp(-dot(d, d) / (uRad * uRad));
  float t = uTime * .28;
  vec2 c = vec2(.0032, .0014);
  vec3 col = vec3(ribbon(p + c, t), ribbon(p, t), ribbon(p - c, t));
  col *= vec3(1., .97, .93);
  col += (h(fc + fract(uTime) * 91.) - .5) * .06;
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    let uRes, uTime, uMouse, uRad, uDen, uThin;
    const setup = () => {
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    uRes = U('uRes'); uTime = U('uTime'); uMouse = U('uMouse'); uRad = U('uRad'); uDen = U('uDen'); uThin = U('uThin');
    return true;
    };
    if (!setup()) return;
    let lost = false;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    // ribbon count and thinness: tuned so about 20% of the hero is lit, 80% stays black
    const look = { den: 2.3, thin: 9 };

    // the waves are soft, so they render below CSS resolution; slow devices drop further
    let scale = Math.min(devicePixelRatio || 1, 1.5) * (small ? .4 : .55), slow = 0;
    const size = () => {
      const r = cv.getBoundingClientRect();
      cv.width = Math.max(2, Math.round(r.width * scale)); cv.height = Math.max(2, Math.round(r.height * scale));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    size();
    new ResizeObserver(size).observe(cv);

    const mouse = { x: -1e4, y: -1e4, k: 0, goal: 0 };
    const hero = cv.closest('.ah-hero') || cv.parentElement;
    if (fine && !reduce) {
      hero.addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect();
        mouse.x = (e.clientX - r.left) * scale; mouse.y = (r.bottom - e.clientY) * scale; mouse.goal = 1;
      });
      hero.addEventListener('pointerleave', () => { mouse.goal = 0; });
    }
    const draw = t => {
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform1f(uTime, t);
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.k);
      gl.uniform1f(uRad, 170 * scale / cv.height);
      gl.uniform1f(uDen, look.den); gl.uniform1f(uThin, look.thin);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const back = again => cv.addEventListener('webglcontextrestored', () => { lost = false; if (setup()) { size(); again(); } });
    if (reduce) { draw(14); cv.classList.add('on'); back(() => draw(14)); return; }

    let vis = true, raf = 0, last = 0, t = 8, frames = 0;
    const loop = now => {
      raf = 0;
      if (!vis || lost || document.hidden) return;
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
      if (last && now - last > 26 && ++slow > 40 && scale > .3) { scale *= .75; slow = 0; size(); }
      last = now; t += dt;
      mouse.k += (mouse.goal - mouse.k) * .06;
      draw(t);
      if (++frames === 2) cv.classList.add('on');
      raf = requestAnimationFrame(loop);
    };
    const go = () => { if (!raf && vis && !lost && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; go(); }).observe(cv);
    document.addEventListener('visibilitychange', go);
    back(go);
    go();
  }

  /* ------------------------------------------------------------
     4. Ember hex sphere
     ------------------------------------------------------------ */
  function initHex() {
    const cv = $('[data-hex]'); if (!cv) return;
    const card = cv.closest('[data-hex-card]') || cv.parentElement;
    const contact = cv.classList.contains('ct-hex');
    const off = () => { card.classList.add('hex-off'); cv.remove(); };
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) { off(); return; }
    const near = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      near.disconnect();
      import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js').then(build, off);
    }, { rootMargin: '500px 0px' });
    near.observe(card);

    function build(THREE) {
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' }); }
      catch (e) { off(); return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, .1, 50); camera.position.set(0, 0, 7.2);
      const group = new THREE.Group(); scene.add(group);
      const GLOW = new THREE.Color('#ff6200');
      const R = 1.5, N = small ? 540 : 860;

      // tiles: hexagonal prisms on a Fibonacci sphere, the gaps between them show the core
      const dirs = [], ga = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) {
        const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = ga * i;
        dirs.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
      }
      const hexR = Math.sqrt(4 * Math.PI / N) * R * .57;
      const geo = new THREE.CylinderGeometry(hexR, hexR * .9, .16, 6, 1);
      geo.rotateX(Math.PI / 2);
      const heat = new Float32Array(N);
      const heatAttr = new THREE.InstancedBufferAttribute(heat, 1); heatAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aHeat', heatAttr);
      const FIELD = `
        float field(vec3 p, float t){
          float s = sin(2.3*p.x + .9*t) * sin(2.9*p.y - .7*t) + .6*sin(3.7*p.z + 1.3*p.x + 1.1*t) + .4*sin(4.1*p.y + 2.2*p.z - .5*t);
          return smoothstep(.55, .85, s * .25 + .5);
        }`;
      const tileMat = new THREE.ShaderMaterial({
        uniforms: { uGlow: { value: GLOW } },
        vertexShader: `
          attribute float aHeat; varying float vHeat; varying vec3 vN; varying vec3 vV; varying vec2 vLoc;
          void main(){
            vHeat = aHeat; vLoc = position.xy / ${hexR.toFixed(5)};
            vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.);
            vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
            vV = cameraPosition - wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,
        fragmentShader: `
          uniform vec3 uGlow; varying float vHeat; varying vec3 vN; varying vec3 vV; varying vec2 vLoc;
          void main(){
            vec3 N = normalize(vN), V = normalize(vV), L = normalize(vec3(-.45, .65, .6));
            float dif = max(dot(N, L), 0.);
            float spec = pow(max(dot(N, normalize(L + V)), 0.), 42.);
            float fres = pow(1. - max(dot(N, V), 0.), 3.);
            vec3 cold = vec3(.05) + vec3(.17) * dif + vec3(.85) * spec * .6 + uGlow * fres * .3;
            float rim = smoothstep(.6, .98, length(vLoc));
            vec3 hot = uGlow * (.22 + 1.7 * rim) + vec3(1., .82, .55) * rim * rim * .45;
            gl_FragColor = vec4(mix(cold, hot, vHeat), 1.);
          }`
      });
      const tiles = new THREE.InstancedMesh(geo, tileMat, N);
      tiles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      group.add(tiles);

      // molten core, brightest where the heat field is, so the gaps glow in patches
      const coreMat = new THREE.ShaderMaterial({
        uniforms: { uGlow: { value: GLOW }, uT: { value: 0 }, uHov: { value: new THREE.Vector4(0, 0, 1, 0) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform vec3 uGlow; uniform float uT; uniform vec4 uHov; varying vec3 vP; ${FIELD}
          void main(){
            float h = field(vP, uT) + uHov.w * exp(-dot(vP - uHov.xyz, vP - uHov.xyz) / .08);
            gl_FragColor = vec4(uGlow * (.12 + 1.35 * clamp(h, 0., 1.)), 1.);
          }`
      });
      group.add(new THREE.Mesh(new THREE.SphereGeometry(R * .955, 48, 32), coreMat));

      // soft halo behind the sphere
      const hc = document.createElement('canvas'); hc.width = hc.height = 128;
      const hx = hc.getContext('2d'), gr = hx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,98,0,.55)'); gr.addColorStop(.45, 'rgba(255,98,0,.18)'); gr.addColorStop(1, 'rgba(255,98,0,0)');
      hx.fillStyle = gr; hx.fillRect(0, 0, 128, 128);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      halo.scale.setScalar(R * 3.6); halo.renderOrder = -1;
      group.add(halo);

      // same field on the CPU, for the tiles
      const field = (p, t) => {
        const s = Math.sin(2.3 * p.x + .9 * t) * Math.sin(2.9 * p.y - .7 * t) + .6 * Math.sin(3.7 * p.z + 1.3 * p.x + 1.1 * t) + .4 * Math.sin(4.1 * p.y + 2.2 * p.z - .5 * t);
        const v = Math.min(1, Math.max(0, (s * .25 + .5 - .55) / .3));
        return v * v * (3 - 2 * v);
      };
      const Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), m = new THREE.Matrix4(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
      const quats = dirs.map(d => new THREE.Quaternion().setFromUnitVectors(Z, d));
      const hov = { p: new THREE.Vector3(0, 0, 1), k: 0, goal: 0 };

      const layout = () => {
        const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        const hh = Math.tan(THREE.MathUtils.degToRad(16)) * 7.2, hw = hh * camera.aspect;
        const s = Math.min(1, hh * (contact ? .71 : .5) / R, hw * (contact ? .76 : .62) / R);
        group.scale.setScalar(s);
        if (contact) group.position.set(0, 0, 0);
        else group.position.set(w > h * .9 ? hw * .22 : hw * .1, hh * .16, 0);
      };
      layout();
      new ResizeObserver(layout).observe(cv);

      if (fine && !reduce) {
        const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sph = new THREE.Sphere(), hit = new THREE.Vector3();
        card.addEventListener('pointermove', e => {
          const r = cv.getBoundingClientRect();
          ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
          ray.setFromCamera(ndc, camera);
          sph.set(group.position, R * group.scale.x);
          if (ray.ray.intersectSphere(sph, hit)) { hov.p.copy(group.worldToLocal(hit.clone())).normalize(); hov.goal = 1; } else hov.goal = 0;
        });
        card.addEventListener('pointerleave', () => { hov.goal = 0; });
      }

      const frame = (t, dt) => {
        group.rotation.y += dt * .22;
        group.rotation.x = .32 + Math.sin(t * .2) * .08;
        hov.k += (hov.goal - hov.k) * Math.min(1, dt * 5);
        for (let i = 0; i < N; i++) {
          const d = dirs[i];
          let h = field(d, t);
          if (hov.k > .01) { const dd = d.distanceToSquared(hov.p); h += hov.k * Math.exp(-dd / .06); }
          h = Math.min(1, h); heat[i] = h;
          pos.copy(d).multiplyScalar(R + h * .1);
          sc.set(1 - h * .12, 1 - h * .12, 1 + h * .6);
          m.compose(pos, quats[i], sc); tiles.setMatrixAt(i, m);
        }
        tiles.instanceMatrix.needsUpdate = true; heatAttr.needsUpdate = true;
        coreMat.uniforms.uT.value = t;
        coreMat.uniforms.uHov.value.set(hov.p.x, hov.p.y, hov.p.z, hov.k);
        renderer.render(scene, camera);
      };
      if (reduce) { frame(4, 0); return; }

      let vis = false, raf = 0, last = 0, t = 2;
      const loop = now => {
        raf = 0;
        if (!vis || document.hidden) return;
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt;
        frame(t, dt);
        raf = requestAnimationFrame(loop);
      };
      const go = () => { if (!raf && vis && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
      frame(t, 0);
      new IntersectionObserver(es => { vis = es[0].isIntersecting; go(); }).observe(card);
      document.addEventListener('visibilitychange', go);
    }
  }
})();
