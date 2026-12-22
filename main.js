/* Vishnu MK portfolio — motion & interactions (multi-page)
   Lenis (lerp .1, wheel .95), expo easing, loader with weight-morphing
   letters, masked word and letter reveals, view-transition aware page
   entrances, stacking cards, sliding service highlight,
   filterable work grid / index, scroll-scrubbed case screens. */
(() => {
  const doc = document.documentElement, body = document.body;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const hasG = !!(G && ST);
  const motion = hasG && !reduce;
  const done = () => { window.__ldrDone && window.__ldrDone(); };
  const pad = n => String(n).padStart(2, '0');

  /* ------------------------------------------------------------
     1. Split headings into masked words (.wm > .wd, --d = index)
     ------------------------------------------------------------ */
  $$('.split').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const m = document.createElement('span'); m.className = 'wm';
            const w = document.createElement('span'); w.className = 'wd'; w.style.setProperty('--d', i++); w.textContent = part;
            m.appendChild(w); frag.appendChild(m);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'SUP') walk(n);
      });
    };
    walk(el);
  });

  /* ------------------------------------------------------------
     2. Reveal on view (.rv fade-up, .split word rise)
     ------------------------------------------------------------ */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  const startReveals = () => { initAppear(); $$('.rv, .split').forEach(el => io.observe(el)); };

  /* Every section gets an entrance: panels rise and settle, media wipes up, text and
     lists fade up out of a blur, ruled blocks draw across. Hidden states exist only
     while html.ap-on is set and an element still has data-ap, and each element drops
     its data-ap once its own transition has run, so nothing can stay half-shown. */
  function initAppear() {
    const main = $('main'); if (!main || !motion || initAppear.done) return;
    initAppear.done = true;
    const SKIP = '.ahw, .cs-hero, .pg, .ldr, .bento, .wk-grid, .wk-index, .wprev, .dock, .split, [data-chars], .pg-fade, .cs-mi, [data-scr] .scr-v, .cs-paint, dialog, [data-ap-skip]';
    const PANEL = '.sv-cta, .cs-phones, .scr, .cl-card, .sv-m, .wkc, .cs-next, .ct-info > div, .cv-card, .nx-g > article, .prn-g > article, .cs-gal > figure.mc';
    const LINE = '.cv-rows, .acc:not(.btn), .ai-flow';
    const UP = 'h2:not(.split), h3, h4, p, li, dt, dd, blockquote, .btn, .sec-side, .ix-r, .acc-i, .cs-lab, .chips, .mono, .u';
    const MEDIA = 'figure, img, video, .viz';
    const ok = el => !el.closest(SKIP) && !el.closest('[data-ap="media"]');
    const mark = (el, k) => { el.dataset.ap = k; };
    $$(PANEL, main).filter(ok).forEach(el => mark(el, 'panel'));
    $$(LINE, main).filter(el => ok(el) && !el.dataset.ap).forEach(el => mark(el, 'line'));
    $$(UP, main).forEach(el => {
      if (el.dataset.ap || !ok(el) || el.parentElement.closest('[data-ap="up"]')) return;
      mark(el, 'up');
    });
    $$(MEDIA, main).forEach(el => {
      if (el.dataset.ap || !ok(el) || el.parentElement.closest('[data-ap]:not([data-ap="line"])')) return;
      if (el.tagName === 'IMG' && (el.width && el.width < 48)) return;
      mark(el, 'media');
    });
    // a .rv block whose parts now animate on their own stops fading as one piece
    $$('.rv', main).forEach(el => { if (el.dataset.ap || $('[data-ap]', el)) { el.classList.remove('rv'); } });
    const items = $$('[data-ap]', main);
    if (!items.length) return;
    doc.classList.add('ap-on');
    const finish = el => { el.removeAttribute('data-ap'); el.classList.remove('ap-in'); el.style.removeProperty('--apd'); };
    // checked on every scroll, so a jump (hash link, End key) that skips past a section
    // still shows it: anything at or above the viewport line is revealed
    let pending = items, ticking = false;
    const check = () => {
      ticking = false;
      const line = innerHeight * .94, now = [];
      pending = pending.filter(el => {
        const r = el.getBoundingClientRect();
        if (r.top < line && (r.height || r.width || r.bottom < 0)) { now.push([el, r.bottom < 0]); return false; }
        return true;
      });
      let i = 0;
      now.forEach(([el, past]) => {
        let d = past ? 0 : Math.min(i++, 8) * .07;
        if (!past && el.dataset.ap !== 'panel' && el.parentElement.closest('[data-ap="panel"]')) d += .22;
        el.style.setProperty('--apd', d.toFixed(2) + 's');
        el.classList.add('ap-in');
        setTimeout(() => finish(el), (d + 1.45) * 1000);
      });
      // the older .rv / .split reveals get the same safety net
      $$('.rv:not(.in), .split:not(.in)').forEach(el => { if (el.getBoundingClientRect().top < line) { el.classList.add('in'); io.unobserve(el); } });
      if (!pending.length && !$('.rv:not(.in), .split:not(.in)')) { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); }
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    setTimeout(check, 60);
  }

  /* page entrance: letters rise, side copy fades. After a view transition
     the new page is still sliding up, so wait for it to be mostly in. */
  const pageIn = () => {
    const go = () => requestAnimationFrame(() => doc.classList.add('pg-in'));
    if (window.__vt && !reduce) setTimeout(go, 380); else go();
  };

  /* ------------------------------------------------------------
     Shared behaviour (works with or without GSAP)
     ------------------------------------------------------------ */
  const ft = $('[data-ft]'), hd = $('#hd'), heroEl = $('[data-hero]');
  const onScrollUI = () => {
    hd && hd.classList.toggle('is-scr', scrollY > 24);
    if (heroEl) body.classList.toggle('ah-past', heroEl.getBoundingClientRect().bottom < 90);
    if (ft) {
      const t = ft.getBoundingClientRect().top;
      body.classList.toggle('over-ft', t < Math.min(96, innerHeight - ft.offsetHeight + 40) || t < innerHeight * .55);
    }
    body.classList.toggle('gb-on', scrollY > 24 && !body.classList.contains('over-ft') &&
      (!body.classList.contains('is-home') || body.classList.contains('ah-past')));
    markTabs();
  };

  // services page: highlight the tab of the service in view
  const tabs = $$('[data-tab]');
  const svs = tabs.map(t => $('#' + t.dataset.tab)).filter(Boolean);
  function markTabs() {
    if (!svs.length) return;
    const y = innerHeight * .45; let cur = null;
    svs.forEach(s => { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = s.id; });
    tabs.forEach(t => t.classList.toggle('on', t.dataset.tab === cur));
  }

  initMenu();
  initAccordion();
  initFooterWord();
  initWork();
  initCopy();
  $('[data-top]')?.addEventListener('click', () => {
    if (window.lenis) window.lenis.scrollTo(0, { duration: 1.6 });
    else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
  addEventListener('scroll', onScrollUI, { passive: true });
  onScrollUI();

  /* ------------------------------------------------------------
     No GSAP (CDN blocked) or reduced motion: show everything
     ------------------------------------------------------------ */
  if (!motion) {
    doc.classList.remove('ld'); done();
    $('[data-ahw]')?.classList.add('is-in');
    $$('.rv, .split').forEach(el => el.classList.add('in'));
    $$('.cs-paint .pw').forEach(w => w.classList.add('on'));
    doc.classList.add('pg-in');
    initIndex();
    staticHero();
    return;
  }

  G.registerPlugin(ST);

  /* ------------------------------------------------------------
     3. Smooth scroll
     ------------------------------------------------------------ */
  const lenis = typeof window.Lenis !== 'undefined' ? new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 }) : null;
  if (lenis) {
    lenis.on('scroll', ST.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
    window.lenis = lenis;
  }
  const scrollToEl = (t, immediate) => {
    const off = t === 0 ? 0 : -(hd ? hd.offsetHeight + 8 : 20);
    lenis ? lenis.scrollTo(t, { duration: 1.4, offset: off, immediate: !!immediate })
      : (t === 0 ? scrollTo({ top: 0, behavior: 'smooth' }) : t.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' }));
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = id === '#top' ? 0 : $(id);
    if (t === null) return;
    e.preventDefault();
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
    scrollToEl(t);
  }));
  new ResizeObserver(() => { clearTimeout(window.__rz); window.__rz = setTimeout(() => ST.refresh(), 160); }).observe($('main'));

  /* ------------------------------------------------------------
     4. Loader (first visit only; the head script skips it for
        same-site navigations, which use the view transition)
     ------------------------------------------------------------ */
  const ldr = $('.ldr');
  const runLoader = after => {
    if (!doc.classList.contains('ld') || !ldr) { ldr?.remove(); done(); after(); return; }
    scrollTo(0, 0); lenis?.stop();
    const line = $('.ldr-line', ldr), word = $('.ldr-word', ldr), letters = $$('.ldr-word span:not(.ldr-sp)', ldr);
    const num = $('.ldr-n', ldr), rule = $('.ldr-rule i', ldr);
    const imgs = $$('main img').filter(i => i.loading !== 'lazy' && i.getBoundingClientRect().top < innerHeight * 1.2).slice(0, 8);
    const waits = [document.fonts ? document.fonts.ready : Promise.resolve(), ...imgs.map(i => i.complete ? Promise.resolve() : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))];
    let got = 0, target = 0; const total = waits.length;
    waits.forEach(p => p.then(() => { got++; target = got / total; }));
    setTimeout(() => { target = 1; }, 1400);
    const fit = () => {
      line.style.fontSize = '100px';
      const w = word.getBoundingClientRect().width || 1;
      line.style.fontSize = Math.min(100 * line.clientWidth * .96 / w, innerHeight * .5) + 'px';
    };
    // the wordmark is built as the load passes each letter's share; a minimum of ~2s keeps it readable
    const MIN = 2, n = letters.length, reached = new Array(n).fill(0);
    let t0 = 0, p = 0, last = 0, exited = false;
    const tick = () => {
      const now = performance.now();
      const goal = Math.min(target, Math.min(1, (now - t0) / 1000 / MIN));
      const k = Math.min(30, (now - (last || now - 16.7)) / 16.7); last = now;
      p += (goal - p) * (1 - Math.pow(.86, k));
      if (goal === 1 && p > .995) p = 1;
      num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      rule.style.transform = `scaleX(${p})`;
      letters.forEach((el, j) => { if (!reached[j] && now - t0 > 150 && p >= (j / n) * .9) { reached[j] = now; el.classList.add('up'); } });
      if (p >= 1 && reached.every(Boolean) && now - Math.max(...reached) > 700) { G.ticker.remove(tick); exit(); }
    };
    Promise.race([document.fonts ? document.fonts.load('900 100px "Archivo"') : 0, new Promise(r => setTimeout(r, 600))]).then(() => {
      fit(); line.classList.add('ok'); ldr.classList.add('is-on');
      t0 = performance.now(); G.ticker.add(tick);
    });
    addEventListener('resize', fit);
    // safety net: background tabs pause animation frames, so never leave the page locked
    setTimeout(() => { if (exited) return; G.ticker.remove(tick); exited = true; doc.classList.remove('ld'); ldr.remove(); done(); after(); }, 8000);

    const exit = () => {
      if (exited) return; exited = true;
      removeEventListener('resize', fit);
      ldr.classList.add('is-out');
      letters.forEach(el => el.classList.add('out'));
      const main = $('#main');
      G.timeline({ onComplete: () => { G.set(main, { clearProps: 'transform' }); done(); after(); } })
        .fromTo(ldr, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: .95, ease: 'expo.inOut' }, .38)
        .fromTo(main, { y: () => innerHeight * .12 }, { y: 0, duration: .95, ease: 'expo.out' }, .55)
        .add(() => { done(); pageIn(); }, .6)
        .add(() => { doc.classList.remove('ld'); ldr.remove(); }, 1.4);
    };
  };

  /* ------------------------------------------------------------
     5. Home hero: fit name, place </h1> tags, pointer drift
     ------------------------------------------------------------ */
  const ahw = $('[data-ahw]');
  if (ahw) {
    const hero = heroEl, box = $('[data-box]'), panel = $('[data-panel]');
    const nameEl = $('[data-name]'), cut = $('[data-cut]'), logo = $('.ah-logo');
    const wide = () => matchMedia('(min-width: 1001px)').matches;
    const fitName = () => {
      const left = parseFloat(getComputedStyle(logo).left) || 24;
      const gap = parseFloat(getComputedStyle(panel).right) || 12;
      const avail = wide() ? hero.clientWidth - panel.offsetWidth - gap * 2 - left * .6 : box.clientWidth;
      nameEl.style.fontSize = '100px';
      const r = nameEl.getBoundingClientRect();
      const top = wide() ? left + 46 : 92;
      const maxH = wide() ? Math.min(hero.clientHeight * .5, hero.clientHeight - (top + 24) - 230) : box.clientHeight * .26;
      nameEl.style.fontSize = Math.min(100 * (avail - 2 * left) / r.width, 100 * maxH / r.height) + 'px';
      nameEl.style.left = left + 'px'; nameEl.style.top = top + 'px';
    };
    addEventListener('resize', fitName);
    let mx = 0, hx = 0;
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; });
    if (fine) G.ticker.add(() => { hx += (mx - hx) * .06; if (cut) cut.style.transform = wide() ? `translateX(${hx * 14}px)` : ''; });
    Promise.all([document.fonts ? document.fonts.ready : 0, Promise.race([window.__ldr, new Promise(r => setTimeout(r, 7000))])]).then(() => {
      fitName();
      const show = () => requestAnimationFrame(() => ahw.classList.add('is-in'));
      window.__vt ? setTimeout(show, 380) : show();
    });
  }

  runLoader(() => {
    lenis?.start(); ST.refresh(); startReveals(); pageIn();
    const t = location.hash.length > 1 && $(location.hash);
    if (t) {
      const jump = () => { ST.refresh(); requestAnimationFrame(() => requestAnimationFrame(() => scrollToEl(t, true))); };
      const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
      Promise.all([loaded, document.fonts ? document.fonts.ready : 0]).then(jump);
    }
  });

  /* ------------------------------------------------------------
     6. Custom cursor (grey invert dot, orange on links, labels)
     ------------------------------------------------------------ */
  const cur = $('.cur');
  if (cur && fine) {
    doc.classList.add('has-cur');
    const lab = $('span', cur);
    let tx = innerWidth / 2, ty = innerHeight / 2, cx = tx, cy = ty;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; cur.classList.add('on'); });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
    document.addEventListener('pointerover', e => {
      const t = e.target, l = t.closest('[data-cur]');
      if (l) { lab.textContent = l.dataset.cur; cur.classList.add('lab'); cur.classList.remove('link'); }
      else { cur.classList.remove('lab'); cur.classList.toggle('link', !!t.closest('a,button,label')); }
    });
    G.ticker.add(() => { cx += (tx - cx) * .28; cy += (ty - cy) * .28; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; });
  }

  /* ------------------------------------------------------------
     8. Home work: stacking cards (scale .93, no dimming)
     ------------------------------------------------------------ */
  G.matchMedia().add('(min-width: 1001px)', () => {
    const cards = G.utils.toArray('.wkc');
    cards.forEach((c, k) => {
      const next = cards[k + 1]; if (!next) return;
      const trig = { trigger: next, start: 'top bottom', end: 'top 96px', scrub: true };
      G.to($('.wkc-in', c), { scale: .93, ease: 'none', scrollTrigger: trig });
    });
  });

  /* ------------------------------------------------------------
     9. Services rows (home): sliding highlight, dock, preview
     ------------------------------------------------------------ */
  initIndex();

  /* ------------------------------------------------------------
     10. Bento / AI cards fade up in sequence; photo parallax
     ------------------------------------------------------------ */
  const b2s = $$('.b2');
  if (b2s.length) {
    G.set(b2s, { opacity: 0, y: 40 });
    ST.batch(b2s, { start: 'top 88%', once: true, onEnter: b => G.to(b, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: .08 }) });
  }
  if ($('.me-ph img')) G.fromTo('.me-ph img', { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.me-ph', start: 'top bottom', end: 'bottom top', scrub: true } });
  // About: the portrait expands as it scrolls over the facts column.
  const abPh = $('[data-ab-ph]');
  if (abPh) {
    const facts = $('[data-ab-facts]');
    G.from($('img', abPh), { opacity: 0, scale: 1.16, duration: 2, ease: 'power3.out' });
    G.matchMedia().add({ desktop: '(min-width: 1001px)', widescreen: '(min-width: 1201px)' }, ({ conditions }) => {
      if (!conditions.desktop) return;
      const host = abPh.parentElement;
      const crossAt = gapPx => { const w = host.clientWidth, fw = facts ? facts.offsetWidth : 0; return Math.min(1, Math.max(0, ((w * .36 - fw) - gapPx) / (w * .36))); };
      const tl = G.timeline({ scrollTrigger: { trigger: abPh, start: () => 0, end: () => abPh.getBoundingClientRect().top + scrollY - 90, scrub: .6, invalidateOnRefresh: true } });
      tl.fromTo(abPh, { width: '64%' }, { width: '100%', ease: 'none', duration: 1 }, 0);
      if (conditions.widescreen) {
        tl.fromTo(abPh, { '--portrait-expansion': 0 }, { '--portrait-expansion': 1, ease: 'none', duration: 1 }, 0);
      }
      if (facts) { const a = crossAt(56), b = crossAt(8); tl.fromTo(facts, { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, duration: Math.max(.01, b - a) }, a); }
      return () => { G.set([abPh, facts].filter(Boolean), { clearProps: 'width,opacity,--portrait-expansion' }); };
    });
  }

  /* ------------------------------------------------------------
     11. Case study: hero media settles, screens scroll, words paint
     ------------------------------------------------------------ */
  const csm = $('[data-cs-media]');
  if (csm) G.fromTo($('.cs-mi', csm), { scale: .94 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: csm, start: 'top bottom', end: 'center center', scrub: true } });
  $$('[data-scr]').forEach(f => {
    const v = $('.scr-v', f), im = $('img', v);
    G.to(im, { y: () => -Math.max(0, im.offsetHeight - v.clientHeight), ease: 'none', scrollTrigger: { trigger: f, start: 'top 70%', end: 'bottom 30%', scrub: .6, invalidateOnRefresh: true } });
  });
  $$('[data-paint]').forEach(p => {
    const ws = $$('.pw', p), n = ws.length;
    ST.create({ trigger: p, start: 'top 82%', end: 'bottom 48%', scrub: true,
      onUpdate: s => { const k = Math.round(s.progress * n); ws.forEach((w, j) => w.classList.toggle('on', j < k)); } });
  });
  $$('[data-count]').forEach(b => {
    const n = +b.dataset.count, o = { v: 0 };
    b.textContent = '0';
    ST.create({ trigger: b, start: 'top 85%', once: true, onEnter: () => G.to(o, { v: n, duration: 1.4, ease: 'expo.out', onUpdate: () => { b.textContent = Math.round(o.v); } }) });
  });

  /* ------------------------------------------------------------
     12. Footer: reveal from under, letters rise, weight wave
     ------------------------------------------------------------ */
  if (ft) {
    G.fromTo('.ft-in', { yPercent: -28 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: ft, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* ============================================================
     helpers
     ============================================================ */
  function initMenu() {
    const b = $('.mb'), m = $('#mnav'); if (!b || !m) return;
    const links = $$('a', m);
    const controls = [b, ...links];
    const background = $$('main, footer, .skip');
    const set = v => {
      doc.classList.toggle('m-open', v); b.setAttribute('aria-expanded', String(v));
      $('b', b).textContent = v ? 'Close' : 'Menu';
      m.inert = !v;
      background.forEach(el => { el.inert = v; });
      v ? window.lenis?.stop() : window.lenis?.start();
    };
    b.addEventListener('click', () => set(!doc.classList.contains('m-open')));
    links.forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => {
      if (!doc.classList.contains('m-open')) return;
      if (e.key === 'Escape') { set(false); b.focus(); }
      if (e.key !== 'Tab') return;
      const current = controls.indexOf(document.activeElement);
      if (current === -1 || (e.shiftKey ? current === 0 : current === controls.length - 1)) {
        e.preventDefault();
        (e.shiftKey ? controls.at(-1) : b).focus();
      }
    });
    const desktop = matchMedia('(min-width: 1001px)');
    desktop.addEventListener('change', e => { if (e.matches && doc.classList.contains('m-open')) set(false); });
  }

  function initIndex() {
    const ix = $('[data-ix]'); if (!ix) return;
    const hl = $('.ix-hl', ix), rows = $$('.ix-r', ix);
    const dock = $('.dock'), layers = dock ? [...dock.children].filter(n => !n.classList.contains('mono')) : [];
    const dn = dock && $('[data-dock-n]', dock);
    let cur = 0, live = false;
    if (layers.length && !layers.some(l => l.classList.contains('on'))) layers[0].classList.add('was');
    const setDock = k => {
      if (!layers.length || layers[k].classList.contains('on')) return;
      layers.forEach(l => l.classList.remove('was'));
      layers.forEach(l => { if (l.classList.contains('on')) { l.classList.remove('on'); l.classList.add('was'); } });
      layers[k].classList.add('on');
      if (dn) dn.textContent = `${pad(k + 1)} / ${pad(layers.length)}`;
      if (layers[k].dataset.tone) dock.dataset.tone = layers[k].dataset.tone;
    };
    const go = k => {
      const r = rows[k]; cur = k;
      rows.forEach((x, j) => x.classList.toggle('act', j === k));
      if (motion) {
        G.to(hl, { y: r.offsetTop, height: r.offsetHeight, opacity: 1, duration: live ? .55 : .01, ease: 'expo.out', overwrite: true });
        if (!live) G.fromTo(hl, { opacity: 0 }, { opacity: 1, duration: .35, ease: 'power2.out' });
      } else { hl.style.transform = `translateY(${r.offsetTop}px)`; hl.style.height = r.offsetHeight + 'px'; hl.style.opacity = 1; }
      live = true; setDock(k);
    };
    rows.forEach((r, k) => { r.addEventListener('pointerenter', () => innerWidth > 900 && go(k)); r.addEventListener('focus', () => go(k)); });
    ix.addEventListener('pointerleave', () => {
      live = false; rows.forEach(r => r.classList.remove('act'));
      motion ? G.to(hl, { opacity: 0, duration: .4, ease: 'power2.out', overwrite: true }) : (hl.style.opacity = 0);
    });
    addEventListener('resize', () => { if (live && motion) G.set(hl, { y: rows[cur].offsetTop, height: rows[cur].offsetHeight }); });
    followPreview(ix, rows, $('.prev'));
  }

  // floating, tilted image that trails the pointer over a list
  function followPreview(list, rows, pv) {
    if (!pv || !fine || !motion) return;
    const pims = $$('img', pv); let px = 0, py = 0, sx = 0, sy = 0;
    rows.forEach(r => r.addEventListener('pointerenter', () => { const n = +r.dataset.i; pims.forEach((im, j) => im.classList.toggle('on', j === n)); }));
    list.addEventListener('pointerenter', e => { sx = px = e.clientX; sy = py = e.clientY; pv.classList.add('on'); });
    list.addEventListener('pointerleave', () => pv.classList.remove('on'));
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; });
    G.ticker.add(() => {
      if (!pv.classList.contains('on') && getComputedStyle(pv).opacity === '0') return;
      const dx = px - sx; sx += dx * .14; sy += (py - sy) * .14;
      pv.style.transform = `translate3d(${sx + 40}px,${sy - pv.offsetHeight / 2}px,0) rotate(${G.utils.clamp(-8, 8, dx * .05)}deg)`;
    });
  }

  /* Work page: filters, grid / index toggle, hover reels */
  function initWork() {
    const grid = $('[data-grid]'), index = $('[data-index]'); if (!grid || !index) return;
    const cards = $$('.wg', grid), rows = $$('.wi', index), chips = $$('.chip[data-f]'), views = $$('.vt button');
    let f = 'all', busy = false;
    const match = el => f === 'all' || el.dataset.tags.split(' ').includes(f);
    const apply = () => {
      cards.forEach(c => { c.hidden = !match(c); });
      rows.forEach(r => { r.hidden = !match(r); });
      window.ScrollTrigger?.refresh();
    };
    chips.forEach(ch => ch.addEventListener('click', () => {
      if (busy || ch.dataset.f === f) return;
      f = ch.dataset.f;
      chips.forEach(c => { c.classList.toggle('on', c === ch); c.setAttribute('aria-pressed', String(c === ch)); });
      if (!motion) { apply(); return; }
      busy = true;
      [...cards, ...rows].forEach(x => { x.style.transition = 'none'; });
      const shown = (grid.hidden ? rows : cards).filter(x => !x.hidden);
      G.to(shown, { opacity: 0, y: 24, duration: .3, ease: 'power2.in', stagger: .02, onComplete: () => {
        apply();
        const next = (grid.hidden ? rows : cards).filter(x => !x.hidden);
        next.forEach(x => x.classList.add('in'));
        G.fromTo(next, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .9, ease: 'expo.out', stagger: .05, clearProps: 'transform,opacity', onComplete: () => { busy = false; [...cards, ...rows].forEach(x => { x.style.transition = ''; }); } });
      } });
    }));
    views.forEach(v => v.addEventListener('click', () => {
      const idx = v.dataset.v === 'index';
      views.forEach(b => { b.classList.toggle('on', b === v); b.setAttribute('aria-pressed', String(b === v)); });
      grid.hidden = idx; index.hidden = !idx;
      window.ScrollTrigger?.refresh();
      cards.forEach(c => c.classList.add('in'));
      if (motion) {
        const items = (idx ? rows : cards).filter(x => !x.hidden);
        items.forEach(x => { x.style.transition = 'none'; });
        G.fromTo(items, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out', stagger: .035, clearProps: 'transform,opacity', onComplete: () => items.forEach(x => { x.style.transition = ''; }) });
      }
    }));
    // preview reels play on hover
    if (fine) cards.forEach(c => {
      const v = $('video', c); if (!v) return;
      c.addEventListener('pointerenter', () => {
        if (!v.src) v.src = v.dataset.src;
        const p = v.play(); p && p.then(() => c.classList.add('play')).catch(() => {});
      });
      c.addEventListener('pointerleave', () => { c.classList.remove('play'); v.pause(); });
    });
    // index rows: dim others, show the floating preview
    if (fine) {
      rows.forEach(r => {
        r.addEventListener('pointerenter', () => { index.classList.add('hov'); rows.forEach(x => x.classList.toggle('act', x === r)); });
      });
      index.addEventListener('pointerleave', () => { index.classList.remove('hov'); rows.forEach(x => x.classList.remove('act')); });
      if (hasG) followPreview(index, rows, $('.wprev'));
    }
  }

  /* Contact form: 4 steps, then opens an email draft (nothing is sent elsewhere) */
  // Contact: copy the email address
  function initCopy() {
    $$('[data-copy]').forEach(b => {
      const lab = $('[data-copy-l]', b); let t;
      b.addEventListener('click', async () => {
        let ok = false;
        try { await navigator.clipboard.writeText(b.dataset.copy); ok = true; }
        catch (_) {
          const ta = document.createElement('textarea'); ta.value = b.dataset.copy; ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (_) {} ta.remove();
        }
        if (!lab) return;
        lab.textContent = ok ? 'Copied' : 'Press Ctrl+C'; b.classList.toggle('is-done', ok);
        clearTimeout(t); t = setTimeout(() => { lab.textContent = 'Copy address'; b.classList.remove('is-done'); }, 2200);
      });
    });
  }

  function initAccordion() {
    const items = $$('[data-acc] .acc-i');
    items.forEach((it, k) => {
      const b = $('button', it);
      b.addEventListener('click', () => {
        const open = !it.classList.contains('open');
        items.forEach(o => { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); });
        it.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
      });
      if (k === 0) b.click();
    });
  }

  function initFooterWord() {
    const word = $('.ft-word'); if (!word) return;
    // appear: letters fade in from a soft blur, one after another. Plain CSS transitions,
    // so they always run to the end; without motion (or without JS) the name is simply shown
    if (motion && 'IntersectionObserver' in window) {
      $$('.fwc:not(.fwc--sp) > span', word).forEach((s, i) => s.style.setProperty('--i', i));
      word.classList.add('ft-pre');
      const seen = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        seen.disconnect();
        requestAnimationFrame(() => word.classList.remove('ft-pre'));
      }, { rootMargin: '0px 0px -8% 0px' });
      seen.observe(word);
    }
    let ht = null;
    const fit = () => {
      word.style.setProperty('--fw', '100px');
      const host = word.parentElement, w = host.clientWidth - parseFloat(getComputedStyle(host).paddingLeft) * 2;
      const kids = [...word.children].filter(k => k.tagName !== 'CANVAS'), first = kids[0].getBoundingClientRect(), last = kids[kids.length - 1].getBoundingClientRect();
      word.style.setProperty('--fw', (100 * w / (last.right - first.left) * .985) + 'px');
      if (ht) ht.reset();
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    addEventListener('resize', () => { clearTimeout(word.__t); word.__t = setTimeout(fit, 150); });
    if (motion) ht = halftone(word);
  }

  /* Footer wordmark: the pointer burns the letters into square cells
     (orange, burnt orange, pale peach sparks, erased holes) that cool
     through shrinking halftone dots back into clean type. A canvas-2D port
     of the idea behind Originkit's "halftone-type". At rest the canvas is
     empty and the crisp DOM text shows. */
  function halftone(word) {
    const cv = document.createElement('canvas'); cv.className = 'ft-ht'; cv.setAttribute('aria-hidden', 'true');
    // inline so an old cached stylesheet can never put the canvas in the letter row
    cv.style.cssText = 'position:absolute;left:-.15em;top:-.35em;width:calc(100% + .3em);height:calc(100% + .5em);pointer-events:none';
    word.appendChild(cv);
    const ctx = cv.getContext('2d');
    const letters = $$('.fwc > span', word);
    const PAL = { ink: '#ff5b1f', shade: '#a8360c', spark: '#ffe8da', text: '#ffffff' };
    const TRAIL = 1.6, SOLID = .55, FLOOR = .05;
    let dpr = 1, W = 0, H = 0, pitch = 8, cols = 0, rows = 0, reach = 40;
    let heat = null, lag = null, roll = null, covr = null, near = null, text = null, ready = false;
    let running = false, last = 0, tickAcc = 0, lastPt = null;
    const rnd = i => { let t = (Math.imul(i, 2654435761) + 0x6d2b79f5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    function build() {
      const r = cv.getBoundingClientRect(); if (!r.width) return false;
      dpr = Math.min(2, devicePixelRatio || 1);
      W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
      cv.width = W; cv.height = H;
      const cs = getComputedStyle(letters[0]), fontPx = parseFloat(cs.fontSize);
      pitch = Math.max(4, Math.round(fontPx * .027 * dpr));
      reach = fontPx * .42 * dpr;
      cols = Math.ceil(W / pitch); rows = Math.ceil(H / pitch);
      const n = cols * rows;
      heat = new Float32Array(n); lag = new Float32Array(n); roll = new Uint16Array(n);
      for (let i = 0; i < n; i++) lag[i] = rnd(i) * .32;
      // the type, rasterised at device resolution from the DOM letters' own positions
      text = document.createElement('canvas'); text.width = W; text.height = H;
      const tc = text.getContext('2d', { willReadFrequently: true });
      tc.font = `${cs.fontWeight} ${fontPx * dpr}px ${cs.fontFamily}`;
      tc.fillStyle = PAL.text; tc.textBaseline = 'alphabetic';
      const m = tc.measureText('V'), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent;
      letters.forEach(l => {
        const b = l.getBoundingClientRect(), lh = b.height * dpr;
        tc.fillText(l.textContent, (b.left - r.left) * dpr, (b.top - r.top) * dpr + (lh - (A + D)) / 2 + A);
      });
      // coverage per cell, plus a one-cell dilation for blocks that spill past the letter edge
      const px = tc.getImageData(0, 0, W, H).data;
      covr = new Float32Array(n); near = new Uint8Array(n);
      for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
        let s = 0, k = 0;
        for (let y = cy * pitch + 1; y < Math.min(H, cy * pitch + pitch); y += 2) for (let x = cx * pitch + 1; x < Math.min(W, cx * pitch + pitch); x += 2) { s += px[(y * W + x) * 4 + 3]; k++; }
        covr[cy * cols + cx] = k ? s / k / 255 : 0;
      }
      for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
        let v = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < cols && y < rows && covr[y * cols + x] > .2) v = 1; }
        near[cy * cols + cx] = v;
      }
      ready = true; return true;
    }

    function stamp(x, y) {
      const r0 = Math.ceil(reach * 1.6 / pitch), gx = x / pitch, gy = y / pitch;
      for (let cy = Math.max(0, (gy | 0) - r0); cy <= Math.min(rows - 1, (gy | 0) + r0); cy++)
        for (let cx = Math.max(0, (gx | 0) - r0); cx <= Math.min(cols - 1, (gx | 0) + r0); cx++) {
          const i = cy * cols + cx, d = Math.hypot(cx + .5 - gx, cy + .5 - gy) * pitch / reach;
          const edge = .78 + rnd(i * 3 + 1) * .38;                       // ragged rim
          const h = d < edge ? 1.05 - .25 * (d / edge) : d < 1.6 ? .3 * (1 - (d - edge) / (1.6 - edge)) : 0;
          if (h > heat[i]) heat[i] = h;
        }
    }
    function brush(px, py) {
      if (!ready && !build()) return;
      const r = cv.getBoundingClientRect(), x = (px - r.left) * dpr, y = (py - r.top) * dpr;
      if (x < -reach || y < -reach || x > W + reach || y > H + reach) { lastPt = null; return; }
      if (lastPt) {                                                     // walk the segment in sub-cell steps
        const dx = x - lastPt[0], dy = y - lastPt[1], n = Math.min(40, Math.ceil(Math.hypot(dx, dy) / (pitch * 1.5)));
        for (let k = 1; k <= n; k++) stamp(lastPt[0] + dx * k / n, lastPt[1] + dy * k / n);
      } else stamp(x, y);
      lastPt = [x, y];
      if (!running) { running = true; word.classList.add('is-burn'); last = performance.now(); requestAnimationFrame(frame); }
    }

    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      tickAcc += dt;
      const tick = tickAcc > 1 / 12; if (tick) tickAcc = 0;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(text, 0, 0);
      let live = false;
      const cool = dt / TRAIL;
      for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
        const i = cy * cols + cx;
        if (heat[i] <= 0) continue;
        heat[i] = Math.max(0, heat[i] - cool); live = true;
        const lv = heat[i] - lag[i] * (1 - heat[i]);
        if (lv <= FLOOR) continue;
        const c = covr[i], x = cx * pitch, y = cy * pitch;
        if (tick && rnd(i * 13 + roll[i] * 7 + (now | 0)) < .05) roll[i]++;
        // clumps: 2x2 neighbours share one colour roll
        const q = rnd(((cy >> 1) * 977 + (cx >> 1)) * 31 + roll[((cy >> 1) << 1) * cols + ((cx >> 1) << 1)] * 101);
        if (lv > SOLID) {
          if (c < .2 && (!near[i] || lv < .8 || rnd(i * 5 + roll[i]) > .3)) continue;   // occasional spill
          ctx.clearRect(x, y, pitch, pitch);
          if (q < .16 && c > .2) continue;                                               // erased hole
          ctx.fillStyle = q < .24 ? PAL.spark : q < .48 ? PAL.shade : PAL.ink;
          ctx.fillRect(x, y, pitch, pitch);
          if (q > .86) { ctx.fillStyle = PAL.shade; const s = pitch * .45; ctx.fillRect(x + (pitch - s) / 2, y + (pitch - s) / 2, s, s); }
        } else if (c > .25) {
          // halftone: the letter shows round a shrinking burnt dot
          const k = (lv - FLOOR) / (SOLID - FLOOR), rad = pitch * .62 * Math.sqrt(k);
          ctx.fillStyle = k > .5 ? PAL.ink : PAL.shade;
          ctx.beginPath(); ctx.arc(x + pitch / 2, y + pitch / 2, rad, 0, 6.2832); ctx.fill();
        }
      }
      if (live) requestAnimationFrame(frame);
      else { running = false; ctx.clearRect(0, 0, W, H); word.classList.remove('is-burn'); }
    }

    const host = word.closest('.ft') || word;
    host.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (evs.length ? evs : [e]).forEach(p => brush(p.clientX, p.clientY));
    });
    host.addEventListener('pointerleave', () => { lastPt = null; });
    word.addEventListener('touchstart', () => { lastPt = null; }, { passive: true });
    word.addEventListener('touchmove', e => { const t0 = e.touches[0]; if (t0) brush(t0.clientX, t0.clientY); }, { passive: true });
    word.addEventListener('touchend', () => { lastPt = null; }, { passive: true });
    return { reset() { ready = false; lastPt = null; } };
  }
  function staticHero() {
    const hero = heroEl; if (!hero) return;
    const nameEl = $('[data-name]'), panel = $('[data-panel]');
    const fit = () => {
      const wideNow = matchMedia('(min-width: 1001px)').matches;
      const avail = wideNow ? hero.clientWidth - panel.offsetWidth - 40 : $('[data-box]').clientWidth;
      nameEl.style.fontSize = '100px';
      const r = nameEl.getBoundingClientRect();
      nameEl.style.fontSize = Math.min(100 * (avail - 48) / r.width, 100 * (hero.clientHeight * .4) / r.height) + 'px';
      nameEl.style.top = (wideNow ? 94 : 78) + 'px';
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    addEventListener('resize', fit);
  }
})();
