// Reveal each card once. Content remains visible even without JS.
// Project cards are redrawn on language change, so index.html calls this again.
(window.initWebCards = () => {
  const cards = document.querySelectorAll('.web-card:not([data-ready])');
  if (!cards.length) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('in-view', entry.isIntersecting);
        if (entry.isIntersecting) entry.target.classList.add('web-enter');
      }
    });
    cards.forEach(card => observer.observe(card));
  }

  for (const card of cards) {
    card.dataset.ready = '';
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const key of ['--wx', '--wy', '--rx', '--ry']) card.style.removeProperty(key);
    };
    card.addEventListener('pointermove', event => {
      if (frame || !motion.matches || !pointer.matches || event.pointerType === 'touch') return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = card.getBoundingClientRect();
        const unit = n => Math.min(1, Math.max(0, n));
        const x = unit((event.clientX - rect.left) / rect.width);
        const y = unit((event.clientY - rect.top) / rect.height);
        card.style.setProperty('--wx', (100 * x).toFixed(1) + '%');
        card.style.setProperty('--wy', (100 * y).toFixed(1) + '%');
        card.style.setProperty('--rx', ((.5 - y) * 5).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((x - .5) * 6).toFixed(2) + 'deg');
      });
    }, {passive: true});
    card.addEventListener('pointerleave', reset);
    card.addEventListener('pointercancel', reset);
    motion.addEventListener?.('change', reset);
  }
})();
