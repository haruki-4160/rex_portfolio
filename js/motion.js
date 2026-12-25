/**
 * Unique Scroll-Direction & Reveal Choreography (60fps compositor-only)
 * - Directional reveals: up / left / right / curtain / iris / line
 * - Scroll-direction reactive header (slides away on deep scroll down, returns on scroll up)
 * - Opposite-direction scroll-scrubbed horizontal game rails
 * - Subtle starfield & portrait parallax
 * - Fixed desktop custom cursor (style.translate keeps ring dead-center on buttons!)
 * - Magnetic buttons & subtle 3D project tilt
 */

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

function initDirectionalReveals(reduced) {
  const nodes = document.querySelectorAll('[data-reveal]');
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
    { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }
  );

  nodes.forEach((n) => io.observe(n));
}

function initScrollChoreography(reduced) {
  const header = document.getElementById('site-header');
  const progressBar = document.querySelector('.scroll-progress');
  const stars = document.querySelector('.cosmos__stars');
  const rails = Array.from(document.querySelectorAll('[data-scroll-rail]'));
  const parallaxItems = Array.from(document.querySelectorAll('[data-parallax]')).map((el) => ({
    el,
    speed: parseFloat(el.getAttribute('data-parallax')) || 0.08,
    isHero: Boolean(el.closest('.hero')),
  }));

  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxY > 0 ? clamp(y / maxY, 0, 1) : 0;

    // 1. Scroll progress hairline
    if (progressBar) {
      progressBar.style.setProperty('--progress', pct.toFixed(4));
    }

    // 2. Scroll-direction reactive header
    if (header) {
      header.classList.toggle('is-scrolled', y > 28);
      const delta = y - lastY;
      if (!document.body.classList.contains('drawer-open')) {
        if (y > 160 && delta > 6) {
          header.classList.add('is-hidden-dir');
        } else if (delta < -4 || y <= 160) {
          header.classList.remove('is-hidden-dir');
        }
      }
    }
    lastY = y;

    if (reduced) return;

    // 3. Cosmic starfield slow vertical drift
    if (stars) {
      const driftY = clamp(-y * 0.04, -36, 0);
      stars.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0)`;
    }

    // 4. Portrait & banner parallax
    const vh = window.innerHeight;
    parallaxItems.forEach((item) => {
      let offset = 0;
      if (item.isHero) {
        offset = clamp(y * item.speed, -36, 36);
      } else {
        const rect = item.el.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        offset = clamp((vh / 2 - center) * item.speed, -26, 26);
      }
      item.el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
    });

    // 5. Opposite-direction scroll-scrubbed horizontal game rails
    rails.forEach((rail) => {
      const dir = parseFloat(rail.getAttribute('data-scroll-rail')) || 1;
      const rect = rail.parentElement.getBoundingClientRect();
      const progress = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
      const shift = dir < 0 ? -progress * 260 : -260 + progress * 260;
      rail.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  };

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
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

  let active = false;
  let tx = -100;
  let ty = -100;
  let rx = -100;
  let ry = -100;
  let rafId = 0;

  const tick = () => {
    const dx = tx - rx;
    const dy = ty - ry;
    rx += dx * 0.2;
    ry += dy * 0.2;
    dot.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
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
      if (!active) {
        active = true;
        rx = tx;
        ry = ty;
        document.documentElement.classList.add('has-custom-cursor');
      }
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

export function initMotion() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  initDirectionalReveals(reduced);
  initScrollChoreography(reduced);
  if (finePointer && !reduced) {
    initPointerFX();
  }
}
