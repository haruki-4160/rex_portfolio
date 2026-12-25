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

function initCopy() {
  const btns = document.querySelectorAll('[data-copy]');
  const toast = document.getElementById('copy-toast');
  let toastTimer = 0;

  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2200);
  };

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

function renderSkills() {
  if (!Array.isArray(SKILLS_DATA) || SKILLS_DATA.length === 0) return;
  const host = document.getElementById('skills-container');
  if (!host) return;

  const grid = document.createElement('div');
  grid.className = 'skills-grid';
  SKILLS_DATA.forEach((item) => {
    if (!item || !item.name) return;
    const card = document.createElement('div');
    card.className = 'skill-card';
    if (item.category) {
      const cat = document.createElement('span');
      cat.className = 'mono-label accent-gold';
      cat.textContent = String(item.category);
      card.appendChild(cat);
    }
    const name = document.createElement('h3');
    name.className = 'skill-card__name';
    name.textContent = String(item.name);
    card.appendChild(name);
    if (item.tag || item.level) {
      const meta = document.createElement('span');
      meta.className = 'mono-label';
      meta.textContent = String(item.tag || item.level);
      card.appendChild(meta);
    }
    grid.appendChild(card);
  });
  if (grid.children.length > 0) host.replaceChildren(grid);
}

initIntro();
initMobileDrawer();
initActiveNav();
initCopy();
initBackToTop();
renderSkills();
initMotion();
initLiveData();
