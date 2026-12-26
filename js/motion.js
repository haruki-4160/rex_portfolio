/**
 * Unique Scroll-Direction & Reveal Choreography (60fps compositor-only)
 * - Directional reveals: up / left / right / curtain / iris / line
 * - Scroll-direction reactive header (slides away on deep scroll down, returns on scroll up)
 * - Opposite-direction idle + scroll-controlled horizontal game rails
 * - Subtle starfield & portrait parallax
 * - Fixed desktop custom cursor (style.translate keeps ring dead-center on buttons!)
 * - Magnetic buttons & subtle 3D project tilt
 */

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

function initDirectionalReveals(reduced) {
  const nodes = document.querySelectorAll('[data-reveal]:not([data-reveal="iris"])');
  if (!nodes.length) return;

  if (reduced || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px -4% 0px' }
  );

  nodes.forEach((n) => io.observe(n));

  // Safety sweep: ensure anything already scrolled into/above viewport reveals
  const sweep = () => {
    const vh = window.innerHeight;
    nodes.forEach((n) => {
      if (n.classList.contains('is-visible')) return;
      const r = n.getBoundingClientRect();
      if (r.top < vh * 0.96) {
        n.classList.add('is-visible');
        io.unobserve(n);
      }
    });
  };
  window.addEventListener('scroll', sweep, { passive: true });
  window.requestAnimationFrame(sweep);
}

/**
 * Lenis Smooth Scroll (zero-jank desktop + touch inertia)
 * Syncs with drawer state, anchor links, and back-to-top button.
 */
function initLenisScroll(reduced) {
  if (reduced || typeof window.Lenis !== 'function') return null;

  const lenis = new window.Lenis({
    lerp: 0.09,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
  });

  const bodyObserver = new MutationObserver(() => {
    if (document.body.classList.contains('drawer-open')) lenis.stop();
    else lenis.start();
  });
  bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0 });
    });
  });

  const topBtn = document.getElementById('back-to-top');
  if (topBtn) {
    topBtn.addEventListener('click', (e) => {
      e.preventDefault();
      lenis.scrollTo(0);
    });
  }

  const raf = (time) => {
    lenis.raf(time);
    window.requestAnimationFrame(raf);
  };
  window.requestAnimationFrame(raf);

  return lenis;
}

function initScrollChoreography(reduced, lenis) {
  const header = document.getElementById('site-header');
  const progressBar = document.querySelector('.scroll-progress');
  const stars = document.querySelector('.cosmos__stars');
  const parallaxItems = Array.from(document.querySelectorAll('[data-parallax]')).map((el) => ({
    el,
    speed: parseFloat(el.getAttribute('data-parallax')) || 0.08,
    isHero: Boolean(el.closest('.hero')),
  }));

  let lastY = window.scrollY;
  let ticking = false;

  const update = (scrollYOverride) => {
    ticking = false;
    const y = typeof scrollYOverride === 'number' ? scrollYOverride : window.scrollY;
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxY > 0 ? clamp(y / maxY, 0, 1) : 0;

    // 1. Scroll progress hairline
    if (progressBar) {
      progressBar.style.setProperty('--progress', pct.toFixed(4));
    }

    // 2. Scrolled state for pinned floating header
    if (header) {
      header.classList.toggle('is-scrolled', y > 28);
    }

    if (reduced) return;

    // 3. Cosmic starfield slow vertical drift
    if (stars) {
      const driftY = clamp(-y * 0.04, -36, 0);
      stars.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0)`;
    }

    // 4. Portrait & banner parallax (read all rects first to avoid layout thrash)
    const vh = window.innerHeight;
    const offsets = parallaxItems.map((item) => {
      if (item.isHero) return clamp(y * item.speed, -36, 36);
      const rect = item.el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      return clamp((vh / 2 - center) * item.speed, -26, 26);
    });
    parallaxItems.forEach((item, idx) => {
      item.el.style.transform = `translate3d(0, ${offsets[idx].toFixed(2)}px, 0)`;
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(() => update());
    }
  };

  update();
  if (lenis) {
    lenis.on('scroll', ({ scroll }) => update(scroll));
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  window.addEventListener('resize', onScroll, { passive: true });
}

function initPointerFX() {
  // Magnetic CTAs
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      const dx = clamp(((e.clientX - r.left) / r.width - 0.5) * 10, -5, 5);
      const dy = clamp(((e.clientY - r.top) / r.height - 0.5) * 10, -5, 5);
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });

  // Subtle 3D tilt on featured project card
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      const nx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
      const ny = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
      card.style.transform = `perspective(950px) rotateX(${(-ny * 3).toFixed(2)}deg) rotateY(${(nx * 3).toFixed(2)}deg)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  // Fixed custom cursor (translate property keeps scale dead-center on buttons!)
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  if (!dot || !ring) return;

  // Pre-allocated particle pool (zero GC / DOM churn)
  const POOL_SIZE = 16;
  const particles = Array.from({ length: POOL_SIZE }, (_, i) => {
    const p = document.createElement('span');
    p.className = i % 3 === 0 ? 'cursor-particle is-gold' : 'cursor-particle';
    p.setAttribute('aria-hidden', 'true');
    document.body.appendChild(p);
    return p;
  });
  let poolIdx = 0;
  let lastSpawn = 0;
  let lastPx = -100;
  let lastPy = -100;

  const spawnParticle = (x, y) => {
    const now = performance.now();
    if (now - lastSpawn < 28) return;
    if (Math.hypot(x - lastPx, y - lastPy) < 4) return;
    lastSpawn = now;
    lastPx = x;
    lastPy = y;

    const p = particles[poolIdx];
    poolIdx = (poolIdx + 1) % POOL_SIZE;
    p.classList.remove('is-active');
    p.style.setProperty('--px', `${x.toFixed(1)}px`);
    p.style.setProperty('--py', `${y.toFixed(1)}px`);
    p.style.setProperty('--dx', `${(Math.random() * 18 - 9).toFixed(1)}px`);
    p.style.setProperty('--dy', `${(Math.random() * 18 - 6).toFixed(1)}px`);
    void p.offsetWidth;
    p.classList.add('is-active');
  };

  let active = false;
  let tx = -100;
  let ty = -100;
  let rx = -100;
  let ry = -100;
  let rafId = 0;

  const tick = () => {
    const dx = tx - rx;
    const dy = ty - ry;
    rx += dx * 0.24;
    ry += dy * 0.24;
    ring.style.translate = `${rx.toFixed(1)}px ${ry.toFixed(1)}px`;

    if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rx = tx;
      ry = ty;
      ring.style.translate = `${rx.toFixed(1)}px ${ry.toFixed(1)}px`;
      rafId = 0;
    }
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      tx = e.clientX;
      ty = e.clientY;
      dot.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
      if (!active) {
        active = true;
        rx = tx;
        ry = ty;
        ring.style.translate = `${rx.toFixed(1)}px ${ry.toFixed(1)}px`;
        document.documentElement.classList.add('has-custom-cursor');
      }
      spawnParticle(tx, ty);
      const target = e.target instanceof Element ? e.target : null;
      const isCopy = Boolean(target && target.closest('[data-copy]'));
      const isInteractive = Boolean(target && target.closest('a, button, [data-magnetic]'));
      ring.classList.toggle('is-copy', isCopy);
      ring.classList.toggle('is-hovering', isInteractive || isCopy);
      dot.classList.toggle('is-hovering', isInteractive || isCopy);
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    },
    { passive: true }
  );

  document.addEventListener('pointerdown', (e) => {
    if (!active || e.pointerType === 'touch') return;
    ring.classList.add('is-clicking');
    dot.classList.add('is-clicking');
  });

  document.addEventListener('pointerup', () => {
    ring.classList.remove('is-clicking');
    dot.classList.remove('is-clicking');
  });
}

function initGameRails(reduced, lenis) {
  const viewport = document.querySelector('.rail-viewport');
  const tracks = Array.from(document.querySelectorAll('[data-scroll-rail]'));
  if (!viewport || !tracks.length || reduced) return;

  const IDLE_SPEED = 32; // px/sec gentle continuous drift
  const SCROLL_FACTOR = 0.42; // px rail travel per px scrolled

  const state = tracks.map((el) => {
    const halfCount = Math.floor(el.children.length / 2);
    // Ensure enough width for ultrawide screens (4K+)
    if (halfCount > 0 && el.scrollWidth < window.innerWidth * 2.5) {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < halfCount; i += 1) {
        frag.appendChild(el.children[i].cloneNode(true));
      }
      el.appendChild(frag);
    }
    return {
      el,
      dir: parseFloat(el.getAttribute('data-scroll-rail')) || 1,
      halfCount,
      loopWidth: 0,
      idleOffset: 0,
    };
  });

  const measure = () => {
    state.forEach((item) => {
      const { el, halfCount } = item;
      if (halfCount > 0 && el.children[halfCount]) {
        item.loopWidth = el.children[halfCount].offsetLeft - el.children[0].offsetLeft;
      } else {
        item.loopWidth = el.scrollWidth / 2;
      }
    });
  };

  measure();
  window.addEventListener('resize', measure, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure);
  }

  const getScrollY = () => (lenis ? lenis.scroll : window.scrollY);
  let scrollCurrent = getScrollY() * SCROLL_FACTOR;
  let lastTime = performance.now();
  let rafId = 0;
  let isVisible = true;

  const renderFrame = (now) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    const scrollTarget = getScrollY() * SCROLL_FACTOR;
    scrollCurrent += (scrollTarget - scrollCurrent) * (1 - Math.exp(-10 * dt));

    state.forEach((item) => {
      if (!item.loopWidth) return;
      item.idleOffset = (item.idleOffset + item.dir * IDLE_SPEED * dt) % item.loopWidth;
      const rawX = item.idleOffset + item.dir * scrollCurrent;
      const x = ((rawX % item.loopWidth) - item.loopWidth) % item.loopWidth;
      item.el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    });

    if (isVisible && !document.hidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  };

  const start = () => {
    if (rafId || !isVisible || document.hidden) return;
    lastTime = performance.now();
    rafId = window.requestAnimationFrame(renderFrame);
  };

  const stop = () => {
    if (!rafId) return;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible) start();
        else stop();
      },
      { rootMargin: '200px 0px' }
    );
    io.observe(viewport);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  start();
}

export function initMotion() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const lenis = initLenisScroll(reduced);
  initDirectionalReveals(reduced);
  initScrollChoreography(reduced, lenis);
  initGameRails(reduced, lenis);
  if (finePointer && !reduced) {
    initPointerFX();
  }
}
