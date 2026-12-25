const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function getCapabilities() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const lowPower =
    (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) ||
    (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4);

  return { reducedMotion, finePointer, isMobile, lowPower };
}

function initEmberCanvas({ reducedMotion, isMobile, lowPower }) {
  const canvas = document.getElementById('ember-canvas');
  if (!canvas || reducedMotion) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const particleCap = lowPower ? 8 : isMobile ? 14 : 28;
  const colors = [
    { rgb: '224, 75, 88', minA: 0.2, maxA: 0.52 },
    { rgb: '255, 107, 119', minA: 0.18, maxA: 0.46 },
    { rgb: '242, 218, 218', minA: 0.1, maxA: 0.28 },
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let resizeTimer = 0;
  let lastTime = 0;
  let running = false;

  const createParticle = (startY) => {
    const color = colors[Math.floor(Math.random() * colors.length)];
    return {
      x: Math.random() * width,
      y: typeof startY === 'number' ? startY : Math.random() * height,
      radius: 0.8 + Math.random() * 1.6,
      vy: 12 + Math.random() * 20,
      swayAmp: 8 + Math.random() * 18,
      swayFreq: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      alphaBase: color.minA + Math.random() * (color.maxA - color.minA),
      twinkleFreq: 0.6 + Math.random() * 1.2,
      rgb: color.rgb,
      age: Math.random() * 10,
    };
  };

  let particles = [];

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (particles.length === 0) {
      particles = Array.from({ length: particleCap }, () => createParticle());
    } else {
      for (const p of particles) {
        if (p.x > width) p.x = Math.random() * width;
        if (p.y > height) p.y = Math.random() * height;
      }
    }
  };

  const renderFrame = (timestamp) => {
    if (!running) return;

    const dt = lastTime ? Math.min((timestamp - lastTime) / 1000, 0.05) : 0.016;
    lastTime = timestamp;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.age += dt;
      p.y -= p.vy * dt;

      if (p.y < -12) {
        particles[i] = createParticle(height + 10 + Math.random() * 20);
        continue;
      }

      const driftX = p.x + Math.sin(p.age * p.swayFreq + p.phase) * p.swayAmp;
      const twinkle = 0.65 + 0.35 * Math.sin(p.age * p.twinkleFreq + p.phase);
      const alpha = p.alphaBase * twinkle;

      ctx.beginPath();
      ctx.arc(driftX, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(renderFrame);
  };

  const start = () => {
    if (running || document.hidden) return;
    running = true;
    lastTime = 0;
    rafId = window.requestAnimationFrame(renderFrame);
  };

  const stop = () => {
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  };

  const onResize = () => {
    if (resizeTimer) {
      window.clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(resize, 150);
  };

  resize();
  start();

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('resize', onResize, { passive: true });
}

function initScrollEffects({ reducedMotion, isMobile }) {
  const progressBars = document.querySelectorAll('.scroll-progress');
  const backToTop = document.getElementById('back-to-top');
  const parallaxNodes = reducedMotion ? [] : Array.from(document.querySelectorAll('[data-parallax]'));

  let ringCircle = null;
  let ringCircumference = 0;

  if (backToTop) {
    ringCircle =
      backToTop.querySelector(
        '[data-progress-ring], .progress-ring__bar, .progress-ring-bar, .scroll-ring__progress, .back-to-top__progress'
      ) ||
      Array.from(backToTop.querySelectorAll('circle')).find((c) => {
        const dash = c.getAttribute('stroke-dasharray') || window.getComputedStyle(c).strokeDasharray;
        return dash && dash !== 'none';
      }) ||
      null;

    if (ringCircle) {
      const r = Number(ringCircle.getAttribute('r')) || 0;
      if (r > 0) {
        ringCircumference = 2 * Math.PI * r;
        ringCircle.style.strokeDasharray = `${ringCircumference}`;
        ringCircle.style.strokeDashoffset = `${ringCircumference}`;
      }
    }
  }

  const parallaxConfig = parallaxNodes.map((el) => {
    const attr = (el.getAttribute('data-parallax') || '').trim().toLowerCase();
    const numericAttr = Number(el.getAttribute('data-parallax-speed') || attr);
    const isBanner = attr === 'banner' || Boolean(el.closest('#nocterra'));
    const isHero = attr === 'hero' || Boolean(el.closest('#top'));

    let speed = 0.1;
    let maxOffset = 40;

    if (Number.isFinite(numericAttr) && numericAttr !== 0 && attr !== '') {
      speed = numericAttr;
      maxOffset = Math.abs(speed) >= 0.1 ? 48 : 32;
    } else if (isBanner) {
      speed = 0.08;
      maxOffset = 32;
    } else if (isHero) {
      speed = 0.12;
      maxOffset = 48;
    }

    if (isMobile) {
      maxOffset *= 0.5;
      speed *= 0.5;
    }

    return { el, speed, maxOffset, isHero };
  });

  if (
    progressBars.length === 0 &&
    !backToTop &&
    parallaxConfig.length === 0
  ) {
    return;
  }

  let ticking = false;

  const update = () => {
    ticking = false;
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? clamp(scrollY / docHeight, 0, 1) : 0;
    const pctStr = pct.toFixed(4);

    for (const bar of progressBars) {
      bar.style.setProperty('--progress', pctStr);
    }

    if (backToTop) {
      backToTop.style.setProperty('--scroll-pct', pctStr);
      backToTop.classList.toggle('is-visible', scrollY > 280);
      if (ringCircle && ringCircumference > 0) {
        ringCircle.style.strokeDashoffset = `${(ringCircumference * (1 - pct)).toFixed(2)}`;
      }
    }

    if (parallaxConfig.length > 0) {
      const vh = window.innerHeight;
      for (const item of parallaxConfig) {
        let offset = 0;
        if (item.isHero) {
          offset = scrollY * item.speed;
        } else {
          const rect = item.el.getBoundingClientRect();
          const elementCenter = rect.top + rect.height / 2;
          const deltaFromCenter = vh / 2 - elementCenter;
          offset = deltaFromCenter * item.speed;
        }

        const clamped = clamp(offset, -item.maxOffset, item.maxOffset);
        item.el.style.transform = `translate3d(0, ${clamped.toFixed(2)}px, 0)`;
      }
    }
  };

  const onScrollOrResize = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  };

  update();
  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
}

function initScrollReveals({ reducedMotion }) {
  const revealNodes = document.querySelectorAll('.reveal');
  if (revealNodes.length === 0) return;

  if (reducedMotion || !('IntersectionObserver' in window)) {
    for (const node of revealNodes) {
      node.classList.add('is-visible');
    }
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    {
      threshold: 0.12,
      rootMargin: '0px 0px -6% 0px',
    }
  );

  for (const node of revealNodes) {
    observer.observe(node);
  }
}

function initPointerEffects() {
  const spotlightNodes = document.querySelectorAll('[data-spotlight], [data-tilt]');

  for (const card of spotlightNodes) {
    const hasTilt = card.hasAttribute('data-tilt');
    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const applyMove = () => {
      rafId = 0;
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const relX = pointerX - rect.left;
      const relY = pointerY - rect.top;
      card.style.setProperty('--mx', `${relX.toFixed(1)}px`);
      card.style.setProperty('--my', `${relY.toFixed(1)}px`);

      if (hasTilt) {
        const nx = clamp(relX / rect.width - 0.5, -0.5, 0.5) * 2;
        const ny = clamp(relY / rect.height - 0.5, -0.5, 0.5) * 2;
        const rotateY = nx * 4;
        const rotateX = -ny * 4;
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      }
    };

    card.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyMove);
      }
    });

    card.addEventListener('pointerleave', () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (hasTilt) {
        card.style.transform = '';
      }
    });
  }

  const magneticNodes = document.querySelectorAll('[data-magnetic]');
  for (const el of magneticNodes) {
    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const applyMagnetic = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const offsetX = ((pointerX - rect.left) / rect.width - 0.5) * 2 * 5;
      const offsetY = ((pointerY - rect.top) / rect.height - 0.5) * 2 * 5;
      el.style.transform = `translate3d(${clamp(offsetX, -5, 5).toFixed(2)}px, ${clamp(offsetY, -5, 5).toFixed(2)}px, 0)`;
    };

    el.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyMagnetic);
      }
    });

    el.addEventListener('pointerleave', () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      el.style.transform = '';
    });
  }
}

function initCustomCursor() {
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  if (!dot || !ring) return;

  let active = false;
  let targetX = -100;
  let targetY = -100;
  let ringX = -100;
  let ringY = -100;
  let rafId = 0;
  let clickTimer = 0;

  const tick = () => {
    const dx = targetX - ringX;
    const dy = targetY - ringY;
    ringX += dx * 0.18;
    ringY += dy * 0.18;

    dot.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;

    if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      ringX = targetX;
      ringY = targetY;
      ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
      rafId = 0;
    }
  };

  const scheduleTick = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const updateInteractiveState = (target) => {
    if (!(target instanceof Element)) {
      ring.classList.remove('is-hovering', 'is-copy');
      dot.classList.remove('is-hovering', 'is-copy');
      return;
    }

    const isCopy = Boolean(target.closest('[data-copy]'));
    const isInteractive = Boolean(target.closest('a, button, [data-magnetic]'));

    ring.classList.toggle('is-copy', isCopy);
    dot.classList.toggle('is-copy', isCopy);
    ring.classList.toggle('is-hovering', isInteractive || isCopy);
    dot.classList.toggle('is-hovering', isInteractive || isCopy);
  };

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;

      targetX = event.clientX;
      targetY = event.clientY;

      if (!active) {
        active = true;
        ringX = targetX;
        ringY = targetY;
        document.documentElement.classList.add('has-custom-cursor');
      }

      updateInteractiveState(event.target);
      scheduleTick();
    },
    { passive: true }
  );

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!active || event.pointerType === 'touch') return;
      ring.classList.add('is-clicking');
      dot.classList.add('is-clicking');

      if (clickTimer) {
        window.clearTimeout(clickTimer);
      }

      clickTimer = window.setTimeout(() => {
        ring.classList.remove('is-clicking');
        dot.classList.remove('is-clicking');
        clickTimer = 0;
      }, 180);
    },
    { passive: true }
  );

  document.addEventListener('pointerup', () => {
    ring.classList.remove('is-clicking');
    dot.classList.remove('is-clicking');
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', () => {
    ring.classList.remove('is-hovering', 'is-copy', 'is-clicking');
    dot.classList.remove('is-hovering', 'is-copy', 'is-clicking');
  });
}

export function initMotion() {
  const caps = getCapabilities();

  initEmberCanvas(caps);
  initScrollEffects(caps);
  initScrollReveals(caps);

  if (caps.finePointer && !caps.reducedMotion) {
    initPointerEffects();
    initCustomCursor();
  }
}
