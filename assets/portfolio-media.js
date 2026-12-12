(() => {
  const page = document.documentElement;
  // Equilateral triangle outline used for the background animation.
  function triangle(ctx, x, y, r, a) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const t = a + k * 2 * Math.PI / 3;
      if (k) ctx.lineTo(x + r * Math.cos(t), y + r * Math.sin(t)); else ctx.moveTo(x + r * Math.cos(t), y + r * Math.sin(t));
    }
    ctx.closePath();
  }
  const button = document.querySelector('.music-fab');
  const audio = document.querySelector('#bgAudio');
  const musicText = {
    en: ['Music', 'Pause music'],
    cs: ['Hudba', 'Pozastavit hudbu'],
    uk: ['Музика', 'Призупинити музику'],
    ru: ['Музыка', 'Приостановить музыку'],
    it: ['Musica', 'Metti in pausa la musica'],
  };

  function updateMusic() {
    const [off, on] = musicText[page.dataset.lang || page.lang] || musicText.en;
    const label = audio.paused ? off : on;
    button.querySelector('.music-lbl').textContent = label;
    button.setAttribute('aria-pressed', String(!audio.paused));
    button.dataset.on = String(!audio.paused);
  }

  function saveMusicPreference(value) {
    try { localStorage.setItem('tk_music', value); } catch { /* Playback is still available. */ }
  }

  if (button && audio) {
    audio.volume = .4;
    button.hidden = false;
    updateMusic();
    audio.addEventListener('play', updateMusic);
    audio.addEventListener('pause', updateMusic);
    audio.addEventListener('error', updateMusic);
    new MutationObserver(updateMusic).observe(page, {
      attributes: true,
      attributeFilter: ['lang', 'data-lang'],
    });

    button.addEventListener('click', async () => {
      if (audio.paused) {
        try {
          await audio.play();
          saveMusicPreference('on');
        } catch {
          updateMusic();
        }
      } else {
        audio.pause();
        saveMusicPreference('off');
      }
    });

    try {
      if (localStorage.getItem('tk_music') === 'on') audio.play().catch(updateMusic);
    } catch { /* Playback starts on click when storage is unavailable. */ }
  }

  // Staged text reveal on scroll, as on the main page; text stays visible without JS or with reduced motion.
  const sections = document.querySelectorAll('main .section');
  if (sections.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sections.forEach(section => {
      let i = 0;
      section.querySelectorAll('h2, .wrap > p, .card, .steps li, .actions, details').forEach(el => {
        el.classList.add('tx');
        el.style.setProperty('--i', Math.min(i++, 12));
      });
    });
    const revealer = new IntersectionObserver(entries => entries.forEach(({target, isIntersecting, boundingClientRect}) => {
      if (isIntersecting) target.classList.add('tx-in');
      else { target.classList.toggle('tx-up', boundingClientRect.top < 0); target.classList.remove('tx-in'); }
    }), {threshold: .08});
    sections.forEach(section => revealer.observe(section));
  }

  const background = document.querySelector('.hero-bg[data-video]');
  if (!background) return;

  const hero = background.closest('.hero');
  const base = background.querySelector('.hero-video-base');
  const reveal = background.querySelector('.hero-video-reveal');
  const canvas = background.querySelector('.hero-rings');
  document.body.prepend(canvas);
  canvas.classList.add('page-rings');
  const context = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const palette = [[168,148,255], [245,166,35], [56,214,201], [236,120,158]];
  let visible = false;
  let frame = 0;
  let width = 0;
  let height = 0;
  let rings = [];

  function makeRing() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 8 + Math.random() * 48,
      limit: 75 + Math.random() * 220,
      speed: .25 + Math.random() * .65,
      opacity: .14 + Math.random() * .23,
      color: palette[Math.floor(Math.random() * palette.length)],
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - .5) * .012,
    };
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width;
    canvas.height = height;
    rings = Array.from({length: 12}, makeRing);
  }

  function draw() {
    const musicPlaying = audio && !audio.paused;
    const light = page.dataset.theme === 'light';
    context.clearRect(0, 0, width, height);
    // No triangles over the hero video: clip it out of the drawing area.
    const box = hero.getBoundingClientRect();
    context.save();
    context.beginPath();
    context.rect(0, 0, width, height);
    if (box.bottom > 0) context.rect(box.left, box.top, box.width, box.height);
    context.clip('evenodd');

    for (const ring of rings) {
      ring.radius += ring.speed * (musicPlaying ? 1.8 : 1);
      if (ring.radius >= ring.limit) Object.assign(ring, makeRing());
      const alpha = Math.max(0, ring.opacity * (1 - ring.radius / ring.limit));
      const rgb = musicPlaying ? ring.color : light ? [55,50,68] : [239,239,239];
      context.strokeStyle = `rgba(${rgb.join(',')}, ${alpha * (musicPlaying ? 2 : 1)})`;
      context.lineWidth = musicPlaying ? 1.8 : 1;
      ring.angle += ring.spin * (musicPlaying ? 2 : 1);
      triangle(context, ring.x, ring.y, ring.radius, ring.angle);
      context.stroke();
    }

    context.restore();
    frame = requestAnimationFrame(draw);
  }

  function playVideo(video) {
    if (!video.hasAttribute('src')) video.src = background.dataset.video;
    video.play().catch(() => {});
  }

  function refreshMotion() {
    const animate = visible && !document.hidden && !reducedMotion.matches;
    if (animate && !navigator.connection?.saveData) {
      playVideo(base);
    } else {
      base.pause();
    }

    if (!animate) {
      reveal.pause();
      background.classList.remove('is-active');
    }
    // The triangles cover the whole page, so they keep moving after the hero scrolls away.
    if (document.hidden || reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (context && !frame) {
      resize();
      frame = requestAnimationFrame(draw);
    }
  }

  hero.addEventListener('pointermove', event => {
    if (!visible || reducedMotion.matches || !finePointer.matches || navigator.connection?.saveData) return;
    const rect = background.getBoundingClientRect();
    background.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    background.style.setProperty('--my', `${event.clientY - rect.top}px`);
    if (!background.classList.contains('is-active')) {
      if (base.currentTime > 0) {
        const syncTime = () => { reveal.currentTime = base.currentTime; };
        if (reveal.readyState) syncTime();
        else reveal.addEventListener('loadedmetadata', syncTime, {once: true});
      }
      playVideo(reveal);
      background.classList.add('is-active');
    }
  });

  hero.addEventListener('pointerleave', () => {
    background.classList.remove('is-active');
    reveal.pause();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refreshMotion();
    }).observe(hero);
  } else {
    visible = true;
    refreshMotion();
  }
  window.addEventListener('resize', () => { if (frame) resize(); });
  document.addEventListener('visibilitychange', refreshMotion);
  reducedMotion.addEventListener('change', refreshMotion);
})();
