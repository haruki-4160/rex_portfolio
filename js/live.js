import { FEATURED_PROJECT, SOCIAL_LINKS } from './data.js';

const REQUEST_TIMEOUT_MS = 4000;

async function fetchJsonWithTimeout(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error('Request failed');
    }

    return await response.json();
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function updateCountNode(el, value) {
  if (!el || typeof value !== 'number' || !Number.isFinite(value)) return;
  const formatted = value.toLocaleString('en-US');
  const current = el.textContent || '';

  if (/^\s*\d[\d,]*\s*$/.test(current)) {
    el.textContent = formatted;
  } else if (/\d[\d,]*/.test(current)) {
    el.textContent = current.replace(/\d[\d,]*/, formatted);
  } else {
    el.textContent = formatted;
  }
}

function formatMonthYear(isoString) {
  if (typeof isoString !== 'string') return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function isSafeHttpsUrl(url) {
  return typeof url === 'string' && url.startsWith('https://');
}

async function refreshDiscordCounts() {
  const membersEl = document.getElementById('discord-members');
  const onlineEl = document.getElementById('discord-online');
  const badgeEl = document.getElementById('discord-status-badge');

  if (!membersEl && !onlineEl) return;
  if (!SOCIAL_LINKS.discordInviteCode) return;

  try {
    const code = encodeURIComponent(SOCIAL_LINKS.discordInviteCode);
    const data = await fetchJsonWithTimeout(
      `https://discord.com/api/v9/invites/${code}?with_counts=true`
    );

    const hasMembers =
      typeof data?.approximate_member_count === 'number' &&
      Number.isFinite(data.approximate_member_count);
    const hasOnline =
      typeof data?.approximate_presence_count === 'number' &&
      Number.isFinite(data.approximate_presence_count);

    if (hasMembers && hasOnline) {
      updateCountNode(membersEl, data.approximate_member_count);
      updateCountNode(onlineEl, data.approximate_presence_count);

      if (badgeEl) {
        badgeEl.classList.add('is-live');
      }
    }
  } catch {
    // Keep verified snapshot defaults silently on timeout/CORS/network errors.
  }
}

function buildRepoCard(repo) {
  const card = document.createElement('a');
  card.className = 'repo-mini-card';
  card.href = repo.html_url;
  card.target = '_blank';
  card.rel = 'noopener noreferrer';
  card.setAttribute('data-spotlight', '');

  const top = document.createElement('div');
  top.className = 'repo-mini-card__top';

  const name = document.createElement('span');
  name.className = 'repo-mini-card__name';
  name.textContent = repo.name;
  top.appendChild(name);

  if (typeof repo.language === 'string' && repo.language.trim()) {
    const lang = document.createElement('span');
    lang.className = 'repo-mini-card__lang';
    lang.textContent = repo.language.trim();
    top.appendChild(lang);
  }

  card.appendChild(top);

  if (typeof repo.description === 'string' && repo.description.trim()) {
    const desc = document.createElement('p');
    desc.className = 'repo-mini-card__desc';
    desc.textContent = repo.description.trim();
    card.appendChild(desc);
  }

  const updatedLabel = formatMonthYear(repo.pushed_at);
  if (updatedLabel) {
    const meta = document.createElement('span');
    meta.className = 'repo-mini-card__meta';
    meta.textContent = `Updated ${updatedLabel}`;
    card.appendChild(meta);
  }

  return card;
}

async function refreshGithubRepos() {
  const feed = document.getElementById('repo-feed');
  if (!feed || feed.dataset.liveLoaded === 'true') return;
  if (!SOCIAL_LINKS.githubUser) return;

  try {
    const user = encodeURIComponent(SOCIAL_LINKS.githubUser);
    const repos = await fetchJsonWithTimeout(
      `https://api.github.com/users/${user}/repos?sort=pushed&per_page=6`
    );

    if (!Array.isArray(repos)) return;

    const featuredLower = (FEATURED_PROJECT.name || '').toLowerCase();
    const extras = repos.filter((repo) => {
      if (!repo || typeof repo !== 'object') return false;
      if (repo.fork === true) return false;
      if (typeof repo.name !== 'string' || !repo.name.trim()) return false;
      if (repo.name.toLowerCase() === featuredLower) return false;
      if (!isSafeHttpsUrl(repo.html_url)) return false;
      return true;
    });

    if (extras.length === 0) return;

    const fragment = document.createDocumentFragment();
    for (const repo of extras) {
      fragment.appendChild(buildRepoCard(repo));
    }

    const standby = feed.querySelector('.archive-standby');
    if (standby) {
      feed.insertBefore(fragment, standby);
    } else {
      feed.appendChild(fragment);
    }

    feed.dataset.liveLoaded = 'true';
  } catch {
    // Keep standby card untouched silently on rate-limit/timeout/network errors.
  }
}

export function initLiveData() {
  const run = () => {
    refreshDiscordCounts();
    refreshGithubRepos();
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    window.setTimeout(run, 900);
  }
}
