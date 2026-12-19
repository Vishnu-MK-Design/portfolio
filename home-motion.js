/* Subtle pointer motion for the hero portrait and project covers. */
(() => {
  const hero = document.querySelector('.home-page .hero');
  if (!hero) return;
  const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 781px) and (prefers-reduced-motion: no-preference)');
  const followPointer = (element, draw, reset) => {
    let frame;
    let position;
    element.addEventListener('pointermove', event => {
      if (!pointerMotion.matches || event.pointerType !== 'mouse') return;
      position = {x:event.clientX, y:event.clientY};
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = element.getBoundingClientRect();
        draw(Math.max(0,Math.min(1,(position.x-rect.left)/rect.width)), Math.max(0,Math.min(1,(position.y-rect.top)/rect.height)));
      });
    }, {passive:true});
    const clear = () => { cancelAnimationFrame(frame); frame = 0; reset(); };
    element.addEventListener('pointerleave', clear);
    pointerMotion.addEventListener('change', clear);
    window.addEventListener('blur', clear);
  };
  const resetPortrait = () => {
    hero.style.setProperty('--portrait-pointer-x', '0px');
    hero.style.setProperty('--portrait-pointer-y', '0px');
  };
  followPointer(hero, (x,y) => {
    hero.style.setProperty('--portrait-pointer-x', ((x-.5)*14).toFixed(2)+'px');
    hero.style.setProperty('--portrait-pointer-y', ((y-.5)*10).toFixed(2)+'px');
  }, resetPortrait);
  document.querySelectorAll('.home-work-card').forEach(card => {
    followPointer(card, (x,y) => {
      card.style.setProperty('--card-rotate-x', ((.5-y)*5).toFixed(2)+'deg');
      card.style.setProperty('--card-rotate-y', ((x-.5)*5).toFixed(2)+'deg');
    }, () => {
      card.style.setProperty('--card-rotate-x', '0deg');
      card.style.setProperty('--card-rotate-y', '0deg');
    });
  });
})();
