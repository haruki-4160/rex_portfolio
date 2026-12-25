/**
 * Idle-deferred live fetchers for Discord invite counts & extra GitHub repos.
 * Uses safe DOM creation (zero innerHTML) and graceful fallback.
 */

import { SOCIAL_LINKS, FEATURED_PROJECT } from './data.js';

function isSafeHttps(url) {
  try {
    return typeof url === 'string' && new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

async function fetchJson(url, timeoutMs = 4000) {
  const ctrl = new AbortController();
  const id = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(id);
  }
}

async function loadDiscord() {
  const membersEl = document.getElementById('discord-members');
  const onlineEl = document.getElementById('discord-online');
  const badge = document.getElementById('discord-status-badge');
  const text = document.getElementById('discord-status-text');
  if (!membersEl || !onlineEl) return;

  const data = await fetchJson(
    `https://discord.com/api/v9/invites/${encodeURIComponent(SOCIAL_LINKS.discordInviteCode)}?with_counts=true`
  );
  if (!data) return;

  if (typeof data.approximate_member_count === 'number') {
    membersEl.textContent = String(data.approximate_member_count);
  }
  if (typeof data.approximate_presence_count === 'number') {
    onlineEl.textContent = String(data.approximate_presence_count);
  }
  if (badge) badge.classList.add('is-live');
  if (text) text.textContent = 'Live Online';
}

async function loadRepos() {
  const feed = document.getElementById('repo-feed');
  if (!feed) return;

  const repos = await fetchJson(
    `https://api.github.com/users/${encodeURIComponent(SOCIAL_LINKS.githubUser)}/repos?sort=pushed&per_page=6`
  );
  if (!Array.isArray(repos)) return;

  const featured = FEATURED_PROJECT.name.toLowerCase();
  const extras = repos.filter(
    (r) => r && !r.fork && typeof r.name === 'string' && r.name.toLowerCase() !== featured
  );
  if (!extras.length) return;

  const frag = document.createDocumentFragment();
  extras.forEach((repo) => {
    const card = document.createElement('article');
    card.className = 'repo-card';

    const title = document.createElement('h3');
    title.className = 'repo-card__title';
    title.textContent = repo.name;
    card.appendChild(title);

    if (repo.description) {
      const p = document.createElement('p');
      p.className = 'repo-card__desc';
      p.textContent = repo.description;
      card.appendChild(p);
    }

    if (isSafeHttps(repo.html_url)) {
      const a = document.createElement('a');
      a.className = 'action-link action-link--gold';
      a.href = repo.html_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'View Repository';
      card.appendChild(a);
    }

    frag.appendChild(card);
  });

  feed.replaceChildren(frag);
}

export function initLiveData() {
  const run = () => {
    loadDiscord();
    loadRepos();
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2200 });
  } else {
    window.setTimeout(run, 500);
  }
}
