/* Start the visible hero reel muted and keep its media in step with the portfolio theme. */
(() => {
  const reel = document.querySelector('.case-hero-reel');
  const video = reel?.querySelector('[data-project-showreel]');
  const source = video?.querySelector('source');
  if (!source) return;

  const download = reel.querySelector('[data-showreel-download]');
  const choices = reel.querySelectorAll('[data-reel-theme]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const portfolioTheme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  let restorePosition = 0;

  const setMedia = (theme) => {
    for (const button of choices) {
      button.setAttribute('aria-pressed', String(button.dataset.reelTheme === theme));
    }

    const isDark = theme === 'dark';
    const src = isDark ? video.dataset.showreelDark : video.dataset.showreelLight;
    if (!src || source.getAttribute('src') === src) return;

    const wasPlaying = !video.paused && !video.ended;
    restorePosition = restorePosition || video.currentTime;
    video.poster = isDark ? video.dataset.posterDark : video.dataset.posterLight;
    source.src = src;
    download.href = src;
    video.preload = wasPlaying || restorePosition > 0 ? 'metadata' : 'none';
    video.load();
    if (wasPlaying) video.play().catch(() => {});
  };

  video.addEventListener('loadedmetadata', () => {
    if (restorePosition > 0) {
      video.currentTime = Math.min(restorePosition, video.duration);
      restorePosition = 0;
    }
  });
  setMedia(portfolioTheme());
  if (video.hasAttribute('data-showreel-dark')) {
    new MutationObserver(() => setMedia(portfolioTheme())).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }

  for (const button of choices) {
    button.addEventListener('click', () => setMedia(button.dataset.reelTheme));
  }
  const reelSwitch = reel.querySelector('.reel-switch');
  if (reelSwitch) reelSwitch.hidden = false;

  video.muted = true;
  if (!motion.matches) video.play().catch(() => {});
  motion.addEventListener('change', () => { if (motion.matches) video.pause(); });
})();
