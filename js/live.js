/**
 * Progressive live data fetchers with strict timeouts and safe DOM updates.
 * Falls back silently to the verified static HTML snapshot on failure.
 */

import { SOCIAL_LINKS, FEATURED_PROJECT } from './data.js';

function isSafeHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function fetchJson(url, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function refreshDiscordCounts() {
  const membersEl = document.getElementById('discord-members');
  const onlineEl = document.getElementById('discord-online');
  const noteEl = document.getElementById('discord-status-note');
  if (!membersEl || !onlineEl) return;

  const url = `https://discord.com/api/v9/invites/${encodeURIComponent(
    SOCIAL_LINKS.discordInviteCode
  )}?with_counts=true`;

  const data = await fetchJson(url);
  if (!data) return;

  const members = data.approximate_member_count;
  const online = data.approximate_presence_count;
  if (typeof members === 'number' && Number.isFinite(members)) {
    membersEl.textContent = String(members);
  }
  if (typeof online === 'number' && Number.isFinite(online)) {
    onlineEl.textContent = String(online);
  }
  if (
    noteEl &&
    typeof members === 'number' &&
    typeof online === 'number'
  ) {
    noteEl.textContent = 'Live';
    noteEl.classList.add('is-live');
  }
}

function formatMonthYear(iso) {
  if (typeof iso !== 'string') return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function createRepoRow(repo, indexNum) {
  const row = document.createElement('article');
  row.className = 'project-row';

  const index = document.createElement('div');
  index.className = 'project-row__index mono';
  index.textContent = String(indexNum).padStart(2, '0');

  const main = document.createElement('div');
  main.className = 'project-row__main';

  const title = document.createElement('h3');
  title.className = 'project-row__title';
  title.textContent = repo.name;
  main.appendChild(title);

  if (repo.description) {
    const desc = document.createElement('p');
    desc.className = 'project-row__desc';
    desc.textContent = repo.description;
    main.appendChild(desc);
  }

  const links = document.createElement('div');
  links.className = 'project-row__links';

  if (isSafeHttpsUrl(repo.homepage)) {
    const live = document.createElement('a');
    live.className = 'text-link';
    live.href = repo.homepage;
    live.target = '_blank';
    live.rel = 'noopener noreferrer';
    live.textContent = 'Live site';
    links.appendChild(live);
  }

  if (isSafeHttpsUrl(repo.html_url)) {
    const src = document.createElement('a');
    src.className = 'text-link';
    src.href = repo.html_url;
    src.target = '_blank';
    src.rel = 'noopener noreferrer';
    src.textContent = 'Source code';
    links.appendChild(src);
  }

  main.appendChild(links);

  const meta = document.createElement('div');
  meta.className = 'project-row__meta mono';

  if (repo.language) {
    const lang = document.createElement('span');
    lang.textContent = repo.language;
    meta.appendChild(lang);
  }

  const updated = formatMonthYear(repo.pushed_at);
  if (updated) {
    const dateEl = document.createElement('span');
    dateEl.textContent = `Updated ${updated}`;
    meta.appendChild(dateEl);
  }

  row.append(index, main, meta);
  return row;
}

async function refreshGitHubRepos() {
  const feed = document.getElementById('repo-feed');
  if (!feed) return;

  const url = `https://api.github.com/users/${encodeURIComponent(
    SOCIAL_LINKS.githubUser
  )}/repos?sort=pushed&per_page=6`;

  const repos = await fetchJson(url);
  if (!Array.isArray(repos)) return;

  const featuredName = FEATURED_PROJECT.name.toLowerCase();
  const extras = repos.filter(
    (repo) =>
      repo &&
      !repo.fork &&
      typeof repo.name === 'string' &&
      repo.name.toLowerCase() !== featuredName
  );

  if (extras.length === 0) return;

  const fragment = document.createDocumentFragment();
  extras.forEach((repo, i) => {
    fragment.appendChild(createRepoRow(repo, i + 2));
  });

  feed.replaceChildren(fragment);
}

export function initLiveData() {
  const run = () => {
    refreshDiscordCounts();
    refreshGitHubRepos();
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    window.setTimeout(run, 600);
  }
}
