/**
 * Idle-deferred live fetchers for Discord invite counts & extra GitHub repos.
 * Uses safe DOM creation (zero innerHTML) and graceful fallback.
 */

import { SOCIAL_LINKS, FEATURED_PROJECT } from './data.js';
import { renderSkillsList } from './main.js';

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

  // Enrich Discord profile card avatar from invite inviter if available
  const avatarEl = document.getElementById('discord-user-avatar');
  if (avatarEl && data.inviter && data.inviter.id && data.inviter.avatar && !avatarEl.dataset.lanyard) {
    const ext = data.inviter.avatar.startsWith('a_') ? 'gif' : 'png';
    const url = `https://cdn.discordapp.com/avatars/${encodeURIComponent(data.inviter.id)}/${encodeURIComponent(data.inviter.avatar)}.${ext}?size=128`;
    if (isSafeHttps(url)) avatarEl.src = url;
  }
}

async function loadDiscordUser() {
  const dot = document.getElementById('discord-user-dot');
  const statusEl = document.getElementById('discord-user-status');
  const activityEl = document.getElementById('discord-user-activity');
  const avatarEl = document.getElementById('discord-user-avatar');
  const nameEl = document.getElementById('discord-user-name');
  if (!dot || !statusEl || !activityEl || !SOCIAL_LINKS.discordUserId) return;

  const res = await fetchJson(
    `https://api.lanyard.rest/v1/users/${encodeURIComponent(SOCIAL_LINKS.discordUserId)}`
  );
  if (!res || !res.success || !res.data) return;

  const d = res.data;
  const status = ['online', 'idle', 'dnd', 'offline'].includes(d.discord_status)
    ? d.discord_status
    : 'offline';
  const labels = { online: 'ONLINE', idle: 'IDLE', dnd: 'DND', offline: 'OFFLINE' };

  dot.setAttribute('data-status', status);
  statusEl.setAttribute('data-status', status);
  statusEl.textContent = labels[status];

  if (d.discord_user) {
    if (nameEl && (d.discord_user.global_name || d.discord_user.username)) {
      nameEl.textContent = String(d.discord_user.global_name || d.discord_user.username);
    }
    if (avatarEl && d.discord_user.id && d.discord_user.avatar) {
      const ext = d.discord_user.avatar.startsWith('a_') ? 'gif' : 'png';
      const url = `https://cdn.discordapp.com/avatars/${encodeURIComponent(d.discord_user.id)}/${encodeURIComponent(d.discord_user.avatar)}.${ext}?size=128`;
      if (isSafeHttps(url)) {
        avatarEl.src = url;
        avatarEl.dataset.lanyard = '1';
      }
    }
  }

  // Pick richest live activity: Spotify -> Playing -> Custom Status -> fallback
  const activities = Array.isArray(d.activities) ? d.activities : [];
  if (d.listening_to_spotify && d.spotify && d.spotify.song) {
    activityEl.textContent = `Listening to ${d.spotify.song} — ${d.spotify.artist || 'Spotify'}`;
  } else {
    const game = activities.find((a) => a && a.type === 0 && a.name);
    const custom = activities.find((a) => a && a.type === 4 && a.state);
    if (game) {
      activityEl.textContent = game.details ? `Playing ${game.name} · ${game.details}` : `Playing ${game.name}`;
    } else if (custom) {
      activityEl.textContent = String(custom.state);
    } else {
      activityEl.textContent = status === 'offline' ? 'Currently offline · Nocterra' : 'Active on Discord · Nocterra';
    }
  }
}

async function loadRepos() {
  const feed = document.getElementById('repo-feed');

  const repos = await fetchJson(
    `https://api.github.com/users/${encodeURIComponent(SOCIAL_LINKS.githubUser)}/repos?sort=pushed&per_page=10`
  );
  if (!Array.isArray(repos)) return;

  // Update Skills section from live GitHub languages + topics
  const ownRepos = repos.filter((r) => r && !r.fork && typeof r.name === 'string');
  if (ownRepos.length) {
    const langMaps = await Promise.all(
      ownRepos.slice(0, 5).map((r) => (isSafeHttps(r.languages_url) ? fetchJson(r.languages_url) : null))
    );
    const totals = new Map();
    langMaps.forEach((map) => {
      if (!map || typeof map !== 'object') return;
      Object.entries(map).forEach(([lang, bytes]) => {
        if (typeof bytes === 'number' && bytes > 0) {
          totals.set(lang, (totals.get(lang) || 0) + bytes);
        }
      });
    });

    const totalBytes = Array.from(totals.values()).reduce((sum, n) => sum + n, 0);
    if (totalBytes > 0) {
      const liveSkills = Array.from(totals.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([lang, bytes]) => {
          const pct = Math.max(1, Math.round((bytes / totalBytes) * 100));
          const kb = (bytes / 1024).toFixed(1);
          return {
            category: 'Language',
            name: lang,
            tag: `${pct}% · ${kb} KB`,
            pct,
          };
        });

      const topics = new Set();
      ownRepos.forEach((r) => {
        if (Array.isArray(r.topics)) r.topics.forEach((t) => topics.add(String(t)));
      });
      if (topics.size > 0) {
        liveSkills.push({
          category: 'Topics',
          name: Array.from(topics).slice(0, 4).join(' / '),
          tag: `${ownRepos.length} Repo${ownRepos.length > 1 ? 's' : ''}`,
          pct: 100,
        });
      } else {
        liveSkills.push({
          category: 'Platform',
          name: 'GitHub & Vercel',
          tag: `${ownRepos.length} Public Repo${ownRepos.length > 1 ? 's' : ''}`,
          pct: 100,
        });
      }

      renderSkillsList(liveSkills);
    }
  }

  if (!feed) return;
  const featured = FEATURED_PROJECT.name.toLowerCase();
  const extras = ownRepos.filter((r) => r.name.toLowerCase() !== featured);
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
  const REFRESH_MS = 5 * 60 * 1000; // polite 5-min occasional refresh
  const STATUS_MS = 30 * 1000; // 30s live Discord presence refresh
  let lastRun = 0;

  const run = () => {
    lastRun = Date.now();
    loadDiscord();
    loadDiscordUser();
    loadRepos();
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2200 });
  } else {
    window.setTimeout(run, 500);
  }

  window.setInterval(() => {
    if (!document.hidden) loadDiscordUser();
  }, STATUS_MS);

  window.setInterval(() => {
    if (!document.hidden && Date.now() - lastRun >= REFRESH_MS) {
      run();
    }
  }, REFRESH_MS);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      loadDiscordUser();
      if (Date.now() - lastRun >= REFRESH_MS) run();
    }
  });
}
