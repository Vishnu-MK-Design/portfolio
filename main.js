/* Vishnu MK portfolio — motion & interactions (multi-page)
   Lenis (lerp .1, wheel .95), expo easing, loader with weight-morphing
   letters, masked word and letter reveals, view-transition aware page
   entrances, stacking cards, sliding service highlight,
   filterable work grid / index, scroll-scrubbed case screens. */
(() => {
  window.__go = 1;                     // tells the head script that this file is running
  const doc = document.documentElement, body = document.body;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const hasG = !!(G && ST);
  // the scripts came so late that the page is already shown in full: leave it still
  const late = doc.classList.contains('show-all');
  const motion = hasG && !reduce && !late;
  const done = () => { window.__ldrDone && window.__ldrDone(); };
  const pad = n => String(n).padStart(2, '0');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // web fonts, but never wait longer than 2.5s for them
  const fontsIn = Promise.race([document.fonts ? document.fonts.ready : 0, wait(2500)]);
  const byHash = h => { try { return document.getElementById(decodeURIComponent(h.slice(1))); } catch (_) { return null; } };
  // send keyboard focus along with a jump, so the next Tab continues from there
  const focusOn = t => { if (!t.matches('a, button, input, textarea, select, [tabindex]')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); };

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
    const SKIP = '.ahw, .cs-hero, .pg, .ldr, .bento, .wk-grid, .wk-index, .wprev, .dock, .split, [data-chars], .pg-fade, .cs-mi, [data-scr] .scr-v, .cs-paint, .ab-tx, .prn-r, .cv-r, dialog, [data-ap-skip]';
    const PANEL = '.sv-cta, .cs-phones, .scr, .cl-card, .sv-p, .wkc, .cs-next, .ct-info > div, .cv-card, .nx-g > article, .prn-b, .cs-gal > figure.mc';
    const LINE = '.acc:not(.btn), .ai-flow';
    const UP = 'h2:not(.split), h3, h4, p, li, dt, dd, blockquote, .btn, .sec-side, .ix-r, .acc-i, .cs-lab, .chips, .mono, .u, .wkc-res b';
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

  /* Endless CSS animations (small drawings, pulsing dots) rest while their block is off screen. */
  const restLoops = () => {
    if (!document.getAnimations || !('IntersectionObserver' in window)) return;
    const watch = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('rest', !e.isIntersecting)), { rootMargin: '80px' });
    const seen = new Set();
    document.getAnimations().forEach(a => {
      const el = a.animationName && a.effect?.getComputedTiming().iterations === Infinity && a.effect.target;
      const box = el && (el.closest('.viz, .gen, .b2, .sv-shot, .sv-stack, .ab-facts') || el.parentElement);
      if (box && !seen.has(box) && !box.closest('.ldr')) { seen.add(box); watch.observe(box); }
    });
  };
  wait(2500).then(restLoops);

  /* page entrance: letters rise, side copy fades. After a view transition
     the new page is still sliding up, so wait for it to be mostly in. */
  const pageIn = () => {
    const go = () => doc.classList.add('pg-in');
    // ask inside the frame: the browser reports the transition just before the first one
    requestAnimationFrame(() => { if (window.__vt && !reduce) setTimeout(go, 380); else go(); });
  };

  /* ------------------------------------------------------------
     Shared behaviour (works with or without GSAP)
     ------------------------------------------------------------ */
  // A click while the new page is still sliding in lands on <html>: finish the slide at once and pass the click on.
  addEventListener('click', e => {
    const v = window.__vt;
    if (!v || e.target !== doc || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const { clientX: x, clientY: y } = e;
    v.skipTransition();
    v.finished.catch(() => {}).then(() => document.elementFromPoint(x, y)?.closest('a, button')?.click());
  });
  const ft = $('[data-ft]'), hd = $('#hd'), heroEl = $('[data-hero]');
  const onScrollUI = () => {
    hd && hd.classList.toggle('is-scr', scrollY > 24);
    if (heroEl) body.classList.toggle('ah-past', heroEl.getBoundingClientRect().bottom < 90);
    if (ft) {
      const t = ft.getBoundingClientRect().top;
      body.classList.toggle('over-ft', scrollY > 24 && (t < Math.min(96, innerHeight - ft.offsetHeight + 40) || t < innerHeight * .55));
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
  initVideos(); initFilms();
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
    doc.classList.remove('show-all');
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
    const t = id === '#top' ? 0 : byHash(id);
    if (t === null) return;
    e.preventDefault();
    const skip = a.classList.contains('skip');
    if (!skip) history.replaceState(null, '', id === '#top' ? location.pathname : id);
    scrollToEl(t, skip);
    if (t) focusOn(t);
  }));
  new ResizeObserver(() => { clearTimeout(window.__rz); window.__rz = setTimeout(() => ST.refresh(), 160); }).observe($('main'));

  /* ------------------------------------------------------------
     4. Loader (first visit only; the head script skips it for
        same-site navigations, which use the view transition)
     ------------------------------------------------------------ */
  const ldr = $('.ldr');
  const runLoader = after => {
    // about 2.2 seconds from the first letter to the page
    if (!doc.classList.contains('ld') || !ldr) { ldr?.remove(); done(); after(); return; }
    scrollTo(0, 0); lenis?.stop();
    const line = $('.ldr-line', ldr), word = $('.ldr-word', ldr), letters = $$('.ldr-word span:not(.ldr-sp)', ldr);
    const num = $('.ldr-n', ldr), rule = $('.ldr-rule i', ldr);
    const imgs = $$('main img').filter(i => i.loading !== 'lazy' && i.getBoundingClientRect().top < innerHeight * 1.2).slice(0, 8);
    const waits = [fontsIn, ...imgs.map(i => i.complete ? Promise.resolve() : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))];
    let got = 0, target = 0; const total = waits.length;
    waits.forEach(p => p.then(() => { got++; target = got / total; }));
    setTimeout(() => { target = 1; }, 1100);
    const fit = () => {
      line.style.fontSize = '100px';
      const w = word.getBoundingClientRect().width || 1;
      line.style.fontSize = Math.min(100 * line.clientWidth * .96 / w, innerHeight * .5) + 'px';
    };
    // the wordmark is built as the load passes each letter's share; a minimum of ~1s keeps it readable
    const MIN = .82, n = letters.length, reached = new Array(n).fill(0);
    let t0 = 0, p = 0, last = 0, exited = false;
    const tick = () => {
      const now = performance.now();
      const goal = Math.min(target, Math.min(1, (now - t0) / 1000 / MIN));
      const k = Math.min(30, (now - (last || now - 16.7)) / 16.7); last = now;
      p += (goal - p) * (1 - Math.pow(.86, k));
      if (goal === 1 && p > .985) p = 1;
      num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      rule.style.transform = `scaleX(${p})`;
      letters.forEach((el, j) => { if (!reached[j] && now - t0 > 80 && p >= (j / n) * .85) { reached[j] = now; el.classList.add('up'); } });
      if (p >= 1 && reached.every(Boolean) && now - Math.max(...reached) > 320) { G.ticker.remove(tick); exit(); }
    };
    Promise.race([document.fonts ? document.fonts.load('900 100px "Archivo"') : 0, wait(900)]).catch(() => {}).then(() => {
      fit(); line.classList.add('ok'); ldr.classList.add('is-on');
      t0 = performance.now(); G.ticker.add(tick);
    });
    addEventListener('resize', fit);
    document.fonts?.ready.then(() => { if (!exited) fit(); });
    // safety net: background tabs pause animation frames, so never leave the page locked
    setTimeout(() => { if (exited) return; G.ticker.remove(tick); if (!document.hidden) { exit(); return; } exited = true; doc.classList.remove('ld'); ldr.remove(); done(); after(); }, 6000);

    const exit = () => {
      if (exited) return; exited = true;
      removeEventListener('resize', fit);
      ldr.classList.add('is-out');
      letters.forEach(el => el.classList.add('out'));
      const main = $('#main');
      G.timeline({ onComplete: () => { G.set(main, { clearProps: 'transform' }); done(); after(); } })
        .fromTo(ldr, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: .85, ease: 'expo.inOut' }, .12)
        .fromTo(main, { y: () => innerHeight * .12 }, { y: 0, duration: .95, ease: 'expo.out' }, .28)
        .add(() => { done(); pageIn(); }, .32)
        .add(() => { doc.classList.remove('ld'); ldr.remove(); }, .98);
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
    document.fonts?.ready.then(fitName);
    Promise.all([fontsIn, Promise.race([window.__ldr, wait(7000)])]).then(() => {
      fitName();
      const show = () => ahw.classList.add('is-in');
      requestAnimationFrame(() => { window.__vt ? setTimeout(show, 380) : show(); });
    });
  }

  runLoader(() => {
    lenis?.start(); ST.refresh(); startReveals(); pageIn();
    const t = location.hash.length > 1 && byHash(location.hash);
    if (t) {
      const jump = () => { ST.refresh(); requestAnimationFrame(() => requestAnimationFrame(() => scrollToEl(t, true))); };
      const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
      Promise.all([loaded, fontsIn]).then(jump);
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
  // About: the portrait grows into place, holds there while the story scrolls past, and drifts slowly inside its card.
  // The text beside it comes in with the same scroll: it rises and grows while the portrait does.
  const abPh = $('[data-ab-ph]'), abTx = $('[data-ab-tx]');
  // place in the page without transforms, so a text that is still moving is measured where it will end up
  const pos = el => { let t = 0; for (; el; el = el.offsetParent) t += el.offsetTop; return t; };
  const abTop = () => pos(abPh.parentElement) - 96;
  const abIn = (el, from, at, len) => {
    const start = () => Math.max(innerWidth > 1000 ? abTop() * .75 : 0, pos(el) - innerHeight * at);
    G.fromTo(el, { opacity: 0, ...from }, { opacity: 1, y: 0, scale: 1, ease: 'power1.out',
      scrollTrigger: { start, end: () => start() + innerHeight * len, scrub: .6, invalidateOnRefresh: true } });
  };
  if (abPh) {
    const card = $('.ab-card', abPh), img = $('img', card), story = abPh.parentElement;
    G.matchMedia().add({ wide: '(min-width: 1001px)', narrow: '(max-width: 1000px)' }, ({ conditions }) => {
      if (conditions.narrow) {
        G.fromTo(img, { yPercent: 0, scale: 1.1 }, { yPercent: -7, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
        $$('.ab-facts > div, .ab-lab, .cs-paint, .ab-p p, .ab-bal', abTx).forEach(el => abIn(el, { y: 60, scale: .94, transformOrigin: '0 0' }, .98, .24));
        return;
      }
      const top = 96, y0 = () => story.getBoundingClientRect().top + scrollY - top;
      // the three fact cards fill the room beside the small photo, then the growing photo pushes them into their row
      const facts = $('[data-ab-facts]', abTx), S0 = .58, now = { k: 1, v: 1 };
      const put = () => { facts.classList.toggle('sm', now.v < .55); facts.style.setProperty('--k', now.k); facts.style.setProperty('--v', now.v); };
      const fit = () => {
        facts.classList.remove('big');
        const cards = $$(':scope > div', facts), w = facts.offsetWidth, h = facts.offsetHeight, dx = abPh.offsetWidth * (1 - S0);
        const tall = Math.max(h, Math.min(abPh.offsetHeight * S0, innerHeight - pos(facts) - 24)), pad = parseFloat(getComputedStyle(cards[0]).paddingLeft);
        const room = cards.map(c => {
          const r = document.createRange(); r.selectNodeContents($('dd', c));
          const k = c.offsetWidth / w, tw = r.getBoundingClientRect().width / (G.getProperty($('dd', c), 'scaleX') || 1);
          return Math.min(((w + dx) * k - pad * 2) * .96 / tw, tall / h, 2.1);
        });
        const same = Math.max(1, Math.min(room[0], room[1]));
        [same, same, Math.max(1, room[2])].forEach((s, i) => cards[i].style.setProperty('--s', s.toFixed(3)));
        [['--dx', dx], ['--fh', h], ['--dh', tall - h]].forEach(([n, v]) => facts.style.setProperty(n, v + 'px'));
        facts.classList.toggle('low', tall < 320);
        facts.classList.add('big');
      };
      fit(); put(); ST.addEventListener('refreshInit', fit); ST.addEventListener('refresh', put);
      G.timeline({ scrollTrigger: { start: 0, end: y0, scrub: .6, invalidateOnRefresh: true } })
        .fromTo(now, { k: 1 }, { k: 0, ease: 'none', onUpdate: put }, 0)
        .fromTo(now, { v: 1 }, { v: 0, ease: 'none', duration: .34, onUpdate: put }, 0)
        .fromTo(card, { scale: S0 }, { scale: 1, ease: 'none' }, 0)
        .fromTo(img, { scale: 1.3 }, { scale: 1.1, ease: 'none' }, 0)
        .fromTo($('.mono', card), { opacity: 0 }, { opacity: 1, ease: 'none', duration: .2 }, .25); // too small to read before that
      const tl = G.timeline({ defaults: { ease: 'power1.out' }, scrollTrigger: { start: 0, end: y0, scrub: .6, invalidateOnRefresh: true } });
      const grow = (el, y, at, duration) => tl.fromTo(el, { opacity: 0, y, scale: .78, transformOrigin: '0 0' }, { opacity: 1, y: 0, scale: 1, duration }, at);
      grow($('.ab-lab', abTx), 130, .5, .42);
      grow($('.cs-paint', abTx), 170, .54, .46);
      $$('.ab-p p, .ab-bal', abTx).forEach(el => abIn(el, { y: 90 }, .98, .3));
      $$('.ab-bal li', abTx).forEach((el, i) => abIn(el, { y: 50 + i * 26 }, .96 - i * .03, .3));
      G.fromTo(img, { yPercent: 0 }, { yPercent: -6, ease: 'none', scrollTrigger: { start: y0, end: () => y0() + Math.max(1, story.offsetHeight - abPh.offsetHeight), scrub: .6, invalidateOnRefresh: true } });
      return () => { ST.removeEventListener('refreshInit', fit); ST.removeEventListener('refresh', put); facts.classList.remove('big', 'low'); };
    });
  }

  // About: one principle panel is open. The scroll moves it on while the row holds still,
  // the mouse or a tap can open another one. A panel tidies its picture when it opens.
  const prn = $('[data-prn]');
  if (prn) {
    const rows = $$('.prn-r', prn), pin = prn.closest('.prn-pin'), len = $('.prn-len', pin);
    let at = 0, cur = -1, seen = false, hold = null;
    const open = i => { cur = i; rows.forEach((r, k) => { r.classList.toggle('open', k === i); r.classList.toggle('ok', seen && (k <= at || k === i)); }); };
    const read = () => {
      const box = prn.getBoundingClientRect(), left = (len.getBoundingClientRect().bottom - box.bottom) / (len.offsetHeight || 1);
      const i = Math.round(Math.max(0, Math.min(1, 1 - left)) * (rows.length - 1)), s = box.top < innerHeight * .7;
      hold = [];
      if (i !== at || s !== seen) { at = i; seen = s; open(i); }
    };
    pin.classList.add('prn-on'); open(0);
    ST.create({ trigger: pin, start: 'top bottom', end: 'bottom top', onUpdate: read, onRefresh: read });
    prn.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      // a hand resting on the mouse while scrolling must not steal the open panel
      if (hold) { if (!hold.length) hold = [e.clientX, e.clientY]; if (Math.hypot(e.clientX - hold[0], e.clientY - hold[1]) < 14) return; hold = null; }
      const i = rows.indexOf(e.target.closest('.prn-r')); if (i > -1 && i !== cur) open(i);
    });
    prn.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && cur !== at) open(at); });
    prn.addEventListener('click', e => { const i = rows.indexOf(e.target.closest('.prn-r')); if (i > -1 && i !== cur) open(i); });
  }
  // About: the career line fills down to the reading height and lights each stop as it passes
  const cvTl = $('[data-cv-tl]');
  if (cvTl) {
    const stops = $$('li', cvTl);
    cvTl.classList.add('live');
    G.fromTo('.cv-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: cvTl, start: 'top 68%', end: 'bottom 68%', scrub: .3,
      onUpdate: s => { const y = s.progress * cvTl.offsetHeight; stops.forEach(li => li.classList.toggle('on', pos(li) - pos(cvTl) + 8 <= y)); } } });
    $$('.cv-g, li:not(.cv-tools li), .cv-tools ul', cvTl.parentElement).forEach(el => abIn(el, { y: 70 }, .98, .24));
  }

  /* ------------------------------------------------------------
     11. Case study: hero media settles, screens scroll, words paint
     ------------------------------------------------------------ */
  const csm = $('[data-cs-media]');
  if (csm) G.fromTo($('.cs-mi', csm), { scale: .94 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: csm, start: 'top bottom', end: 'center center', scrub: true } });
  $$('[data-scr]').forEach(f => {
    const v = $('.scr-v', f), im = $('img', v), fr = $('.scr-f', f);
    const hold = () => {
      f.style.setProperty('--hold', '0px');
      const run = im.offsetHeight - v.clientHeight, way = f.offsetHeight + innerHeight * .4;
      const h = innerWidth > 1000 && fr.offsetHeight < innerHeight - 120 ? Math.min(innerHeight * 1.6, Math.max(0, run / 3 - way)) : 0;
      f.style.setProperty('--hold', Math.round(h) + 'px');
      f.style.setProperty('--top', Math.round((innerHeight + 64 - fr.offsetHeight) / 2) + 'px');
    };
    hold(); ST.addEventListener('refreshInit', hold);
    G.to(im, { y: () => -Math.max(0, im.offsetHeight - v.clientHeight), ease: 'none', scrollTrigger: { trigger: f, start: 'top 70%', end: 'bottom 30%', scrub: .6, invalidateOnRefresh: true } });
  });
  $$('[data-paint]').forEach(p => {
    const ws = $$('.pw', p), n = ws.length, ab = p.closest('[data-ab-tx]');
    // on About the words fill only once the text is coming in
    const from = () => Math.max(innerWidth > 1000 ? abTop() * .6 : 0, pos(p) - innerHeight * .82);
    ST.create({ trigger: p, start: ab ? from : 'top 82%', end: ab ? () => Math.max(from() + 240, pos(p) + p.offsetHeight - innerHeight * .48) : 'bottom 48%', scrub: true,
      onUpdate: s => { const k = Math.round(s.progress * n); ws.forEach((w, j) => w.classList.toggle('on', j < k)); } });
  });

  /* ------------------------------------------------------------
     12. Footer: reveal from under, letters rise, weight wave
     ------------------------------------------------------------ */
  if (ft) {
    // the text never moves up by more than the footer's own top padding, so its top edge cannot cut a line
    G.fromTo('.ft-in', { y: () => -parseFloat(getComputedStyle(ft).paddingTop) * .6 }, { y: 0, ease: 'none', scrollTrigger: { trigger: ft, start: 'top bottom', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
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
    const pims = $$('img', pv); let px = 0, py = 0, sx = 0, sy = 0, off = 40;
    // the pictures load when the list is first pointed at, not with the page
    const load = () => pims.forEach(im => { if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } });
    list.addEventListener('pointerenter', load, { once: true });
    rows.forEach(r => r.addEventListener('pointerenter', () => { const n = +r.dataset.i; pims.forEach((im, j) => im.classList.toggle('on', j === n)); }));
    list.addEventListener('pointerenter', e => { sx = px = e.clientX; sy = py = e.clientY; pv.classList.add('on'); });
    list.addEventListener('pointerleave', () => pv.classList.remove('on'));
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; });
    G.ticker.add(() => {
      if (!pv.classList.contains('on') && getComputedStyle(pv).opacity === '0') return;
      const dx = px - sx; sx += dx * .14; sy += (py - sy) * .14;
      // near the right edge the picture moves over to the left of the pointer
      off += ((px + 56 + pv.offsetWidth > innerWidth ? -40 - pv.offsetWidth : 40) - off) * .16;
      pv.style.transform = `translate3d(${sx + off}px,${sy - pv.offsetHeight / 2}px,0) rotate(${G.utils.clamp(-8, 8, dx * .05)}deg)`;
    });
  }

  /* Work page: filters, grid / index toggle, hover reels */
  function initWork() {
    const grid = $('[data-grid]'), index = $('[data-index]'); if (!grid || !index) return;
    const cards = $$('.wg', grid), rows = $$('.wi', index), chips = $$('.chip[data-f]'), views = $$('.vt button');
    const all = [...cards, ...rows], count = $('[data-wk-n]');
    let f = 'all', run = 0;              // run: only the latest click may finish
    const still = () => { G.killTweensOf(all); all.forEach(x => { x.style.transition = 'none'; }); };
    const free = me => { if (me === run) all.forEach(x => { x.style.transition = ''; }); };
    const match = el => f === 'all' || el.dataset.tags.split(' ').includes(f);
    const apply = () => {
      cards.forEach(c => { c.hidden = !match(c); });
      rows.forEach(r => { r.hidden = !match(r); });
      if (count) { const n = cards.filter(match).length; count.textContent = `${n} project${n === 1 ? '' : 's'} shown`; }
      window.ScrollTrigger?.refresh();
    };
    chips.forEach(ch => ch.addEventListener('click', () => {
      if (ch.dataset.f === f) return;
      f = ch.dataset.f;
      chips.forEach(c => { c.classList.toggle('on', c === ch); c.setAttribute('aria-pressed', String(c === ch)); });
      if (!motion) { apply(); return; }
      const me = ++run;
      still();
      const shown = (grid.hidden ? rows : cards).filter(x => !x.hidden);
      G.to(shown, { opacity: 0, y: 24, duration: .3, ease: 'power2.in', stagger: .02, onComplete: () => {
        apply();
        G.set(all, { clearProps: 'transform,opacity' });
        const next = (grid.hidden ? rows : cards).filter(x => !x.hidden);
        next.forEach(x => x.classList.add('in'));
        G.fromTo(next, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .9, ease: 'expo.out', stagger: .05, clearProps: 'transform,opacity', onComplete: () => free(me) });
      } });
    }));
    views.forEach(v => v.addEventListener('click', () => {
      const idx = v.dataset.v === 'index';
      views.forEach(b => { b.classList.toggle('on', b === v); b.setAttribute('aria-pressed', String(b === v)); });
      const me = ++run;
      if (motion) { still(); G.set(all, { clearProps: 'transform,opacity' }); apply(); }
      grid.hidden = idx; index.hidden = !idx;
      window.ScrollTrigger?.refresh();
      cards.forEach(c => c.classList.add('in'));
      if (motion) {
        const items = (idx ? rows : cards).filter(x => !x.hidden);
        G.fromTo(items, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out', stagger: .035, clearProps: 'transform,opacity', onComplete: () => free(me) });
      }
    }));
    // preview reels play on hover (not for people who asked for less motion)
    if (fine && !reduce) cards.forEach(c => {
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

  /* Reels on case pages: play only while on screen, with a pause button.
     Nothing plays by itself for people who asked for less motion.
     A clip on a picture card lies over its still, and rests while the card's popup is open (fx.js). */
  function initVideos() {
    $$('video[data-auto]').forEach(v => {
      const card = v.closest('[data-mc]');
      const b = card ? $('.vbtn', card) : v.nextElementSibling; if (!b || !b.matches('.vbtn')) return;
      const lab = $('.sr-only', b);
      let want = !reduce, seen = false, held = false;
      v.removeAttribute('controls'); b.hidden = false;
      const play = () => { const p = v.play(); p && p.catch(() => {}); };
      const show = () => { b.classList.toggle('is-on', !v.paused); lab.textContent = v.paused ? 'Play video' : 'Pause video'; };
      v.addEventListener('play', show); v.addEventListener('pause', show);
      b.addEventListener('click', () => { want = v.paused; want ? play() : v.pause(); });
      new IntersectionObserver(es => {
        seen = es[es.length - 1].isIntersecting;
        if (!seen) v.pause(); else if (want && !held) play();
      }, { threshold: .15 }).observe(v);
      show();
      if (!card) return;
      v.addEventListener('playing', () => v.classList.add('on'));   // until then the still shows
      // no source works: it is a plain picture card again
      v.addEventListener('error', e => { if (e.target === v || e.target === v.lastElementChild) { want = false; v.remove(); b.remove(); } }, true);
      if (!reduce) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); v.preload = 'auto'; } }, { rootMargin: '300px' }).observe(v);
      card.addEventListener('mc-open', e => { held = true; if (!want) e.detail.play = false; v.pause(); });
      card.addEventListener('mc-close', () => { held = false; if (want && seen) play(); });
    });
  }

  /* Logo animations: play once when on screen and rest on the finished logo; click to play again.
     With reduced motion, or if the video cannot start, the still logo stays and the button plays it. */
  function initFilms() {
    $$('[data-film]').forEach(f => {
      const v = $('video', f), b = $('button', f); let ended = false, asked = !reduce;
      if (reduce) f.classList.add('still');
      b.hidden = false; v.muted = true;
      const load = () => { if (!v.getAttribute('src')) v.src = v.dataset.src; };
      const play = () => {
        load(); const p = v.play();
        p && p.then(() => f.classList.remove('still')).catch(e => { if (e.name !== 'AbortError') { asked = false; f.classList.add('still'); } });
      };
      v.addEventListener('playing', () => f.classList.add('playing'));
      v.addEventListener('pause', () => f.classList.remove('playing'));
      v.addEventListener('ended', () => { ended = true; f.classList.remove('playing'); });
      v.addEventListener('error', () => f.classList.add('still'));
      f.addEventListener('click', () => { load(); asked = true; ended = false; v.currentTime = 0; play(); });
      if (!reduce) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); load(); v.preload = 'auto'; } }, { rootMargin: '700px' }).observe(f);
      Promise.resolve(window.__ldr).then(() => wait(750)).then(() => new IntersectionObserver(es => {
        if (!es[es.length - 1].isIntersecting) v.pause(); else if (asked && !ended) play();
      }, { threshold: .4 }).observe(f));
    });
  }

  // Contact: copy the email address
  function initCopy() {
    // the current time where Vishnu is, so a visitor knows when a message lands
    $$('[data-clock]').forEach(t => {
      try {
        const f = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: t.dataset.clock });
        const set = () => { t.textContent = f.format(new Date()); };
        set(); setInterval(set, 10000);
      } catch { t.remove(); }
    });
    $$('[data-copy]').forEach(b => {
      const lab = $('[data-copy-l]', b), say = $('[data-copy-s]'); let t;
      b.addEventListener('click', async () => {
        let ok = false;
        try { await navigator.clipboard.writeText(b.dataset.copy); ok = true; }
        catch (_) {
          const ta = document.createElement('textarea'); ta.value = b.dataset.copy; ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (_) {} ta.remove();
        }
        if (!lab) return;
        lab.textContent = ok ? 'Copied' : 'Press Ctrl+C';
        if (say) say.textContent = ok ? 'Email address copied' : 'Could not copy. Select the address and copy it.';
        b.classList.toggle('is-done', ok);
        clearTimeout(t); t = setTimeout(() => { lab.textContent = 'Copy address'; if (say) say.textContent = ''; b.classList.remove('is-done'); }, 2200);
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
