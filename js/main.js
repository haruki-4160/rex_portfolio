/**
 * App bootstrap: intro curtain, drawer, active nav, clipboard, skills, motion & live data.
 */

import { SKILLS_DATA } from './data.js';
import { initMotion } from './motion.js';
import { initLiveData } from './live.js';

function markReady() {
  document.documentElement.classList.add('is-ready');
}

function initIntro() {
  const intro = document.getElementById('intro');
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!intro || reduced || root.classList.contains('intro-skip')) {
    if (intro) intro.classList.add('is-hidden');
    markReady();
    return;
  }

  let done = false;
  const dismiss = () => {
    if (done) return;
    done = true;
    intro.classList.add('is-hidden');
    try {
      sessionStorage.setItem('rex_revamp_booted', '1');
    } catch {}
    markReady();
  };

  const timer = window.setTimeout(dismiss, 680);
  intro.addEventListener('click', () => {
    window.clearTimeout(timer);
    dismiss();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.clearTimeout(timer);
      dismiss();
    }
  });
}

function initMobileDrawer() {
  const toggle = document.querySelector('.menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (!toggle || !drawer) return;

  const mq = window.matchMedia('(min-width: 768px)');
  let open = false;

  const setOpen = (next) => {
    open = next;
    drawer.classList.toggle('is-open', next);
    drawer.setAttribute('aria-hidden', String(!next));
    toggle.setAttribute('aria-expanded', String(next));
    toggle.setAttribute('aria-label', next ? 'Close navigation menu' : 'Open navigation menu');
    document.body.classList.toggle('drawer-open', next);
  };

  toggle.addEventListener('click', () => setOpen(!open));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      setOpen(false);
      toggle.focus();
    }
  });
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', (e) => {
      if (e.matches && open) setOpen(false);
    });
  }
}

function initActiveNav() {
  const links = Array.from(document.querySelectorAll('.site-nav__link[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;

  const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
  const io = new IntersectionObserver(
    (entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!top) return;
      const hash = `#${top.target.id}`;
      links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === hash));
    },
    { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
  );
  sections.forEach((s) => io.observe(s));
}

async function copyString(val) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(val);
      return true;
    } catch {}
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = val;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

let toastTimer = 0;

function showToast(msg) {
  const toast = document.getElementById('copy-toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

function initCopy() {
  const btns = document.querySelectorAll('[data-copy]');

  btns.forEach((btn) => {
    let resetTimer = 0;
    btn.addEventListener('click', async () => {
      const val = btn.getAttribute('data-copy') || '';
      if (!val) return;
      const ok = await copyString(val);
      if (!ok) {
        showToast(val);
        return;
      }
      btn.classList.add('is-copied');
      const lbl = btn.querySelector('.copy-label');
      if (lbl) lbl.textContent = 'COPIED';
      showToast(`Copied ${val}`);
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
        if (lbl) lbl.textContent = 'COPY';
      }, 1600);
    });
  });
}

function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });
}

export function renderSkillsList(items) {
  if (!Array.isArray(items) || items.length === 0) return;
  const host = document.getElementById('skills-container');
  if (!host) return;

  const grid = document.createElement('div');
  grid.className = 'skills-grid';
  items.forEach((item) => {
    if (!item || !item.name) return;
    const card = document.createElement('div');
    card.className = 'skill-card';

    const head = document.createElement('div');
    head.className = 'skill-card__head';
    if (item.category) {
      const cat = document.createElement('span');
      cat.className = 'mono-label accent-gold';
      cat.textContent = String(item.category);
      head.appendChild(cat);
    }
    if (item.tag || item.level) {
      const meta = document.createElement('span');
      meta.className = 'mono-label muted';
      meta.textContent = String(item.tag || item.level);
      head.appendChild(meta);
    }
    if (head.children.length > 0) card.appendChild(head);

    const name = document.createElement('h3');
    name.className = 'skill-card__name';
    name.textContent = String(item.name);
    card.appendChild(name);

    if (typeof item.pct === 'number' && item.pct > 0) {
      const bar = document.createElement('div');
      bar.className = 'skill-card__bar';
      const fill = document.createElement('span');
      fill.className = 'skill-card__fill';
      fill.style.setProperty('--pct', `${Math.min(100, Math.max(4, item.pct))}%`);
      bar.appendChild(fill);
      card.appendChild(bar);
    }

    grid.appendChild(card);
  });
  if (grid.children.length > 0) host.replaceChildren(grid);
}

function renderSkills() {
  renderSkillsList(SKILLS_DATA);
}

function initInspectGuard() {
  const popup = document.getElementById('inspect-popup');
  const quips = [
    'Nice try — Nocterra eyes are watching.',
    'Inspect mode? Rex says not today.',
    'Nothing to steal here, just good vibes.',
    'Curiosity is cool, but this realm is locked.',
    'Hands off the source — join Nocterra instead.',
  ];
  let idx = 0;
  let hideTimer = 0;
  let lastX = window.innerWidth / 2;
  let lastY = 92;

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      lastX = e.clientX;
      lastY = e.clientY;
    },
    { passive: true }
  );

  const warn = (x, y) => {
    const msg = quips[idx % quips.length];
    idx += 1;
    if (!popup) {
      showToast(msg);
      return;
    }
    popup.textContent = msg;
    const rect = popup.getBoundingClientRect();
    const w = rect.width || 240;
    const h = rect.height || 34;
    const px = Math.max(12, Math.min(x + 16, window.innerWidth - w - 12));
    const py = Math.max(12, Math.min(y + 16, window.innerHeight - h - 12));
    popup.style.setProperty('--ix', `${px.toFixed(0)}px`);
    popup.style.setProperty('--iy', `${py.toFixed(0)}px`);
    popup.classList.add('is-visible');
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => popup.classList.remove('is-visible'), 2000);
  };

  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    warn(e.clientX, e.clientY);
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toUpperCase();
    const mod = e.ctrlKey || e.metaKey;
    const isDevTools =
      e.key === 'F12' ||
      (mod && e.shiftKey && ['I', 'J', 'C', 'K'].includes(key)) ||
      (mod && e.altKey && ['I', 'J', 'C', 'U'].includes(key)) ||
      (mod && key === 'U');
    if (isDevTools) {
      e.preventDefault();
      warn(lastX, lastY);
    }
  });

  // Playful Easter egg if DevTools is opened via browser menu
  try {
    console.log(
      '%c NOCTERRA // ACCESS LOGGED %c Looking under the hood? Say hi to @rexn0ir.',
      'background:#e04b58;color:#fff;font-weight:700;padding:4px 8px;border-radius:4px 0 0 4px;',
      'background:#120c0e;color:#dcc7a5;padding:4px 8px;border-radius:0 4px 4px 0;'
    );
  } catch {}
}

function initPfpLightbox() {
  const trigger = document.getElementById('pfp-trigger');
  const lightbox = document.getElementById('pfp-lightbox');
  if (!trigger || !lightbox) return;

  const closeBtn = lightbox.querySelector('.pfp-lightbox__close');
  let isOpen = false;

  const setOpen = (next) => {
    isOpen = next;
    lightbox.classList.toggle('is-open', next);
    lightbox.setAttribute('aria-hidden', String(!next));
    if (!next) trigger.focus();
  };

  trigger.addEventListener('click', () => setOpen(true));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.closest('.pfp-lightbox__stage img')) {
      setOpen(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) setOpen(false);
  });
}

initIntro();
initMobileDrawer();
initActiveNav();
initCopy();
initBackToTop();
renderSkills();
initPfpLightbox();
initInspectGuard();
initMotion();
initLiveData();
