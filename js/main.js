import { PROFILE, SKILLS_DATA } from './data.js';
import { initMotion } from './motion.js';
import { initLiveData } from './live.js';

const PRELOADER_STORAGE_KEY = 'rex_booted';
const PRELOADER_AUTO_MS = 850;
const HEADER_SCROLL_THRESHOLD = 36;
const COPY_RESET_MS = 1600;
const TOAST_HIDE_MS = 2200;

function readBootFlag() {
  try {
    return window.sessionStorage.getItem(PRELOADER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeBootFlag() {
  try {
    window.sessionStorage.setItem(PRELOADER_STORAGE_KEY, '1');
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
}

function initPreloader() {
  const root = document.documentElement;
  const preloader = document.querySelector('.preloader, #preloader');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shouldSkip =
    root.classList.contains('preloader-skip') || reducedMotion || readBootFlag();

  let dismissed = false;
  let timerId = 0;

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      dismiss();
    }
  };

  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;

    if (timerId) {
      window.clearTimeout(timerId);
      timerId = 0;
    }

    if (preloader) {
      preloader.classList.add('is-hidden');
      preloader.setAttribute('aria-hidden', 'true');
      preloader.removeEventListener('click', dismiss);
    }

    document.removeEventListener('keydown', onKeyDown);
    writeBootFlag();
    root.classList.add('is-ready');
  };

  if (!preloader || shouldSkip) {
    dismiss();
    return;
  }

  preloader.addEventListener('click', dismiss);
  document.addEventListener('keydown', onKeyDown);
  timerId = window.setTimeout(dismiss, PRELOADER_AUTO_MS);
}

function initStickyHeader() {
  const header = document.querySelector('.site-header') || document.querySelector('header');
  if (!header) return;

  let ticking = false;

  const syncHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > HEADER_SCROLL_THRESHOLD);
    ticking = false;
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(syncHeader);
    }
  };

  syncHeader();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function initMobileDrawer() {
  const toggle = document.querySelector('.menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (!toggle || !drawer) return;

  const backdrop = document.querySelector('[data-drawer-backdrop], .drawer-backdrop');
  const desktopMq = window.matchMedia('(min-width: 900px)');
  let isOpen = false;

  const setOpen = (nextOpen, restoreFocus = false) => {
    if (isOpen === nextOpen) return;
    isOpen = nextOpen;

    toggle.setAttribute('aria-expanded', String(isOpen));
    drawer.classList.toggle('is-open', isOpen);
    drawer.setAttribute('aria-hidden', String(!isOpen));

    if (backdrop) {
      backdrop.classList.toggle('is-open', isOpen);
    }

    document.body.classList.toggle('drawer-open', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';

    if (!isOpen && restoreFocus) {
      toggle.focus();
    }
  };

  // Ensure consistent initial ARIA state.
  toggle.setAttribute('aria-expanded', 'false');
  drawer.setAttribute('aria-hidden', 'true');

  toggle.addEventListener('click', () => {
    setOpen(!isOpen);
  });

  drawer.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    if (target === drawer || target.closest('a[href]')) {
      setOpen(false);
    }
  });

  if (backdrop) {
    backdrop.addEventListener('click', () => {
      setOpen(false);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      setOpen(false, true);
    }
  });

  const handleResizeChange = (event) => {
    if (event.matches && isOpen) {
      setOpen(false);
    }
  };

  if (typeof desktopMq.addEventListener === 'function') {
    desktopMq.addEventListener('change', handleResizeChange);
  } else {
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 900 && isOpen) {
        setOpen(false);
      }
    }, { passive: true });
  }
}

function initActiveNav() {
  if (!('IntersectionObserver' in window)) return;

  const navLinks = Array.from(
    document.querySelectorAll('header nav a[href^="#"], #mobile-drawer nav a[href^="#"], .nav-link[href^="#"]')
  ).filter((link) => {
    const href = link.getAttribute('href');
    return href && href.length > 1;
  });

  if (navLinks.length === 0) return;

  const sectionMap = new Map();
  for (const link of navLinks) {
    const id = link.getAttribute('href').slice(1);
    const section = document.getElementById(id);
    if (!section) continue;

    if (!sectionMap.has(section)) {
      sectionMap.set(section, []);
    }
    sectionMap.get(section).push(link);
  }

  if (sectionMap.size === 0) return;

  const visibleSections = new Set();

  const setActiveSection = (activeSection) => {
    for (const [section, links] of sectionMap.entries()) {
      const isActive = section === activeSection;
      for (const link of links) {
        link.classList.toggle('is-active', isActive);
        if (isActive) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleSections.add(entry.target);
        } else {
          visibleSections.delete(entry.target);
        }
      }

      if (visibleSections.size === 0) return;

      // Highlight the topmost intersecting section in document order.
      let topSection = null;
      let bestTop = Infinity;
      for (const section of visibleSections) {
        const rect = section.getBoundingClientRect();
        const distance = Math.abs(rect.top);
        if (distance < bestTop) {
          bestTop = distance;
          topSection = section;
        }
      }

      if (topSection) {
        setActiveSection(topSection);
      }
    },
    {
      rootMargin: '-25% 0px -60% 0px',
      threshold: 0,
    }
  );

  for (const section of sectionMap.keys()) {
    observer.observe(section);
  }
}

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback.
    }
  }

  let textarea = null;
  try {
    textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (textarea && textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}

function initCopyButtons() {
  const copyNodes = document.querySelectorAll('[data-copy]');
  if (copyNodes.length === 0) return;

  const toast = document.getElementById('copy-toast');
  const buttonTimers = new WeakMap();
  let toastTimer = 0;

  const showToast = (value) => {
    if (!toast) return;

    toast.textContent = `Copied ${value}`;
    toast.classList.add('is-visible');

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }

    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      toastTimer = 0;
    }, TOAST_HIDE_MS);
  };

  for (const node of copyNodes) {
    node.addEventListener('click', async (event) => {
      if (node.tagName === 'A') {
        event.preventDefault();
      }

      const rawValue = node.getAttribute('data-copy');
      const value = rawValue && rawValue.trim() ? rawValue.trim() : PROFILE.handle;
      const ok = await copyText(value);
      if (!ok) return;

      node.classList.add('is-copied');

      const existingTimer = buttonTimers.get(node);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
      }

      const timer = window.setTimeout(() => {
        node.classList.remove('is-copied');
        buttonTimers.delete(node);
      }, COPY_RESET_MS);

      buttonTimers.set(node, timer);
      showToast(value);
    });
  }
}

function initBackToTop() {
  const button = document.getElementById('back-to-top');
  if (!button) return;

  button.addEventListener('click', () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'instant' : 'smooth',
    });
  });
}

function renderSkills() {
  const container = document.getElementById('loadout-container');
  if (!container || !Array.isArray(SKILLS_DATA) || SKILLS_DATA.length === 0) {
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'skills-grid';

  SKILLS_DATA.forEach((skill, index) => {
    if (!skill || typeof skill !== 'object') return;

    const name = typeof skill.name === 'string' ? skill.name.trim() : '';
    if (!name) return;

    const category = typeof skill.category === 'string' ? skill.category.trim() : '';
    const tag = typeof skill.tag === 'string' ? skill.tag.trim() : '';
    const level =
      typeof skill.level === 'string' || typeof skill.level === 'number'
        ? String(skill.level).trim()
        : '';

    const card = document.createElement('article');
    card.className = 'skill-card reveal';
    card.style.setProperty('--i', String(index));
    card.setAttribute('data-spotlight', '');

    if (category || tag) {
      const meta = document.createElement('div');
      meta.className = 'skill-card__meta';

      if (category) {
        const catEl = document.createElement('span');
        catEl.className = 'skill-card__category';
        catEl.textContent = category;
        meta.appendChild(catEl);
      }

      if (tag) {
        const tagEl = document.createElement('span');
        tagEl.className = 'skill-card__tag';
        tagEl.textContent = tag;
        meta.appendChild(tagEl);
      }

      card.appendChild(meta);
    }

    const titleEl = document.createElement('h3');
    titleEl.className = 'skill-card__name';
    titleEl.textContent = name;
    card.appendChild(titleEl);

    if (level) {
      const footer = document.createElement('div');
      footer.className = 'skill-card__footer';

      const levelEl = document.createElement('span');
      levelEl.className = 'skill-card__level';
      levelEl.textContent = level;
      footer.appendChild(levelEl);

      const percentMatch = /^(\d{1,3})\s*%?$/.exec(level);
      if (percentMatch) {
        const pct = Math.max(0, Math.min(100, Number(percentMatch[1])));
        const bar = document.createElement('div');
        bar.className = 'skill-card__bar';
        bar.setAttribute('aria-hidden', 'true');

        const fill = document.createElement('span');
        fill.className = 'skill-card__bar-fill';
        fill.style.transform = `scaleX(${pct / 100})`;
        bar.appendChild(fill);
        footer.appendChild(bar);
      }

      card.appendChild(footer);
    }

    grid.appendChild(card);
  });

  if (grid.childElementCount > 0) {
    container.replaceChildren(grid);
  }
}

function bootstrap() {
  initPreloader();
  initStickyHeader();
  initMobileDrawer();
  initActiveNav();
  initCopyButtons();
  initBackToTop();
  renderSkills();
  initMotion();
  initLiveData();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
