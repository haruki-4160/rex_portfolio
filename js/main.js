/**
 * Entry point: navigation drawer, active section tracking, copy-to-clipboard,
 * back-to-top, optional SKILLS_DATA renderer, scroll progress, and live data.
 */

import { SKILLS_DATA } from './data.js';
import { initMotion } from './motion.js';
import { initLiveData } from './live.js';

function initMobileDrawer() {
  const toggle = document.querySelector('.menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (!toggle || !drawer) return;

  const desktopMq = window.matchMedia('(min-width: 768px)');
  let isOpen = false;

  const setOpen = (next) => {
    isOpen = next;
    drawer.classList.toggle('is-open', next);
    drawer.setAttribute('aria-hidden', String(!next));
    toggle.setAttribute('aria-expanded', String(next));
    toggle.setAttribute(
      'aria-label',
      next ? 'Close navigation menu' : 'Open navigation menu'
    );
    document.body.classList.toggle('drawer-open', next);
  };

  toggle.addEventListener('click', () => setOpen(!isOpen));

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      setOpen(false);
      toggle.focus();
    }
  });

  const handleDesktop = (e) => {
    if (e.matches && isOpen) setOpen(false);
  };
  if (typeof desktopMq.addEventListener === 'function') {
    desktopMq.addEventListener('change', handleDesktop);
  }
}

function initActiveNav() {
  const navLinks = Array.from(document.querySelectorAll('.site-nav__link[href^="#"]'));
  if (navLinks.length === 0 || !('IntersectionObserver' in window)) return;

  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible.length === 0) return;

      const id = `#${visible[0].target.id}`;
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === id);
      });
    },
    { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
  );

  sections.forEach((section) => observer.observe(section));
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

function initCopyButtons() {
  const buttons = document.querySelectorAll('[data-copy]');
  const toast = document.getElementById('copy-toast');
  if (buttons.length === 0) return;

  let toastTimer = 0;

  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      toastTimer = 0;
    }, 2200);
  };

  buttons.forEach((button) => {
    let resetTimer = 0;

    button.addEventListener('click', async () => {
      const value = button.getAttribute('data-copy') || '';
      if (!value) return;

      const ok = await copyText(value);
      if (!ok) {
        showToast(`Handle: ${value}`);
        return;
      }

      button.classList.add('is-copied');
      const label = button.querySelector('.copy-label');
      if (label) label.textContent = 'Copied';
      showToast(`Copied ${value}`);

      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        button.classList.remove('is-copied');
        if (label) label.textContent = 'Copy';
        resetTimer = 0;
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

function renderSkillsIfProvided() {
  if (!Array.isArray(SKILLS_DATA) || SKILLS_DATA.length === 0) return;

  const container = document.getElementById('loadout-container');
  if (!container) return;

  const grid = document.createElement('div');
  grid.className = 'skills-grid';

  SKILLS_DATA.forEach((item) => {
    if (!item || !item.name) return;

    const card = document.createElement('div');
    card.className = 'skill-row';

    if (item.category) {
      const cat = document.createElement('span');
      cat.className = 'skill-row__category mono';
      cat.textContent = String(item.category);
      card.appendChild(cat);
    }

    const name = document.createElement('h3');
    name.className = 'skill-row__name';
    name.textContent = String(item.name);
    card.appendChild(name);

    const detailText = item.detail || item.level || item.tag;
    if (detailText) {
      const detail = document.createElement('p');
      detail.className = 'skill-row__meta mono';
      detail.textContent = String(detailText);
      card.appendChild(detail);
    }

    grid.appendChild(card);
  });

  if (grid.children.length > 0) {
    container.replaceChildren(grid);
  }
}

initMobileDrawer();
initActiveNav();
initCopyButtons();
initBackToTop();
renderSkillsIfProvided();
initMotion();
initLiveData();
