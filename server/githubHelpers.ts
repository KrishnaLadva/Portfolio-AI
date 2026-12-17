import type {
  GitHubActivityPayload,
  GitHubContributionDay,
  GitHubContributionsData,
  GitHubEventItem,
  GitHubProfileSummary,
  GitHubRepoItem,
} from '../src/types/github.ts';

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function clampContributionLevel(level: number): 0 | 1 | 2 | 3 | 4 {
  if (level <= 0) return 0;
  if (level === 1) return 1;
  if (level === 2) return 2;
  if (level === 3) return 3;
  return 4;
}

export function normalizeGitHubProfile(raw: unknown): GitHubProfileSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const login = asString(obj.login);
  const htmlUrl = asString(obj.html_url);
  if (!login || !htmlUrl) return null;

  return {
    login,
    name: asString(obj.name),
    bio: asString(obj.bio),
    avatarUrl: asString(obj.avatar_url),
    htmlUrl,
    publicRepos: asNumber(obj.public_repos),
    followers: asNumber(obj.followers),
    following: asNumber(obj.following),
    updatedAt: asString(obj.updated_at),
  };
}

export function normalizeGitHubRepositories(rawRepos: unknown, limit = 6): GitHubRepoItem[] {
  if (!Array.isArray(rawRepos)) return [];

  const parsed: GitHubRepoItem[] = [];
  for (const entry of rawRepos) {
    if (!entry || typeof entry !== 'object') continue;
    const repo = entry as Record<string, unknown>;
    const name = asString(repo.name);
    const htmlUrl = asString(repo.html_url);
    const id = asNumber(repo.id);
    if (!name || !htmlUrl || !id) continue;

    const topics = Array.isArray(repo.topics)
      ? repo.topics.filter((t): t is string => typeof t === 'string' && Boolean(t.trim())).slice(0, 4)
      : [];

    parsed.push({
      id,
      name,
      description: asString(repo.description),
      htmlUrl,
      language: asString(repo.language),
      stars: asNumber(repo.stargazers_count),
      forks: asNumber(repo.forks_count),
      updatedAt: asString(repo.updated_at) || new Date().toISOString(),
      pushedAt: asString(repo.pushed_at) || asString(repo.updated_at) || new Date().toISOString(),
      homepage: asString(repo.homepage),
      topics,
      isFork: Boolean(repo.fork),
    });
  }

  parsed.sort((a, b) => new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime());
  return parsed.slice(0, Math.max(1, limit));
}

export function summarizeGitHubEvent(rawEvent: unknown): GitHubEventItem | null {
  if (!rawEvent || typeof rawEvent !== 'object') return null;
  const ev = rawEvent as Record<string, unknown>;
  const id = asString(ev.id) || String(ev.id ?? '');
  const type = asString(ev.type);
  const createdAt = asString(ev.created_at);
  const repoObj = ev.repo && typeof ev.repo === 'object' ? (ev.repo as Record<string, unknown>) : null;
  const repoName = repoObj ? asString(repoObj.name) : null;

  if (!id || !type || !createdAt || !repoName) return null;

  const shortRepo = repoName.includes('/') ? repoName.split('/').slice(1).join('/') : repoName;
  const repoUrl = `https://github.com/${repoName}`;
  const payload =
    ev.payload && typeof ev.payload === 'object' ? (ev.payload as Record<string, unknown>) : {};

  let summary = `${type.replace(/Event$/, '')} on ${shortRepo}`;

  if (type === 'PushEvent') {
    const commitSize = typeof payload.size === 'number' && payload.size > 0 ? payload.size : null;
    const rawRef = asString(payload.ref);
    const branch = rawRef ? rawRef.replace(/^refs\/heads\//, '') : null;
    if (commitSize) {
      summary = `Pushed ${commitSize} commit${commitSize === 1 ? '' : 's'} to ${shortRepo}${branch ? ` (${branch})` : ''}`;
    } else {
      summary = `Pushed code updates to ${shortRepo}${branch ? ` (${branch})` : ''}`;
    }
  } else if (type === 'CreateEvent') {
    const refType = asString(payload.ref_type) || 'repository';
    const refName = asString(payload.ref);
    summary = refName
      ? `Created ${refType} "${refName}" in ${shortRepo}`
      : `Created new ${refType} ${shortRepo}`;
  } else if (type === 'PullRequestEvent') {
    const action = asString(payload.action) || 'updated';
    summary = `${action[0].toUpperCase()}${action.slice(1)} pull request in ${shortRepo}`;
  } else if (type === 'IssuesEvent') {
    const action = asString(payload.action) || 'updated';
    summary = `${action[0].toUpperCase()}${action.slice(1)} issue in ${shortRepo}`;
  } else if (type === 'WatchEvent') {
    summary = `Starred ${repoName}`;
  } else if (type === 'ForkEvent') {
    summary = `Forked ${repoName}`;
  } else if (type === 'ReleaseEvent') {
    const action = asString(payload.action) || 'published';
    summary = `${action[0].toUpperCase()}${action.slice(1)} release in ${shortRepo}`;
  }

  return {
    id,
    type,
    repoName,
    repoUrl,
    summary,
    createdAt,
  };
}

export function normalizeGitHubEvents(rawEvents: unknown, limit = 6): GitHubEventItem[] {
  if (!Array.isArray(rawEvents)) return [];
  const items: GitHubEventItem[] = [];
  for (const ev of rawEvents) {
    const item = summarizeGitHubEvent(ev);
    if (item) items.push(item);
    if (items.length >= limit) break;
  }
  return items;
}

export function parseGitHubContributionsHtml(
  html: string,
  maxWeeks = 18,
): GitHubContributionsData | null {
  if (!html || typeof html !== 'string') return null;

  // Map tool-tip ids like for="contribution-day-component-0-12" -> parsed integer count
  const tooltipCounts = new Map<string, number>();
  const tooltipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi;
  let tooltipMatch: RegExpExecArray | null;
  while ((tooltipMatch = tooltipRegex.exec(html)) !== null) {
    const forId = tooltipMatch[1];
    const bodyText = tooltipMatch[2].replace(/<[^>]+>/g, ' ').trim();
    if (/^No contributions/i.test(bodyText)) {
      tooltipCounts.set(forId, 0);
    } else {
      const countMatch = bodyText.match(/(\d+)\s+contribution/i);
      if (countMatch) {
        tooltipCounts.set(forId, Number(countMatch[1]));
      }
    }
  }

  const daysByDate = new Map<string, GitHubContributionDay>();
  const cellRegex = /<td\b([^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*)>/gi;
  let cellMatch: RegExpExecArray | null;
  while ((cellMatch = cellRegex.exec(html)) !== null) {
    const attrs = cellMatch[1];
    const date = cellMatch[2];
    const levelMatch = attrs.match(/\bdata-level="(\d+)"/i);
    if (!levelMatch) continue;
    const idMatch = attrs.match(/\bid="([^"]+)"/i);
    const level = clampContributionLevel(Number(levelMatch[1]));
    const tooltipCount = idMatch && tooltipCounts.has(idMatch[1]) ? tooltipCounts.get(idMatch[1])! : null;

    daysByDate.set(date, {
      date,
      level,
      count: tooltipCount,
    });
  }

  if (daysByDate.size === 0) {
    return null;
  }

  const sortedDays = Array.from(daysByDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const maxDays = Math.max(7, maxWeeks * 7);
  const slicedDays = sortedDays.length > maxDays ? sortedDays.slice(-maxDays) : sortedDays;

  const headingMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+(?:the\s+last\s+year|\d{4})/i);
  const totalLabel = headingMatch ? headingMatch[0].replace(/\s+/g, ' ').trim() : null;

  return {
    source: 'github-contributions',
    totalLabel,
    days: slicedDays,
    weeksCount: Math.ceil(slicedDays.length / 7),
  };
}

export function buildFallbackContributionGridFromEvents(
  rawEvents: unknown,
  weeks = 16,
  anchorDate: Date = new Date(),
): GitHubContributionsData | null {
  if (!Array.isArray(rawEvents)) return null;

  const countsByDate = new Map<string, number>();
  for (const ev of rawEvents) {
    if (!ev || typeof ev !== 'object') continue;
    const createdAt = asString((ev as Record<string, unknown>).created_at);
    if (!createdAt) continue;
    const dateKey = createdAt.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    countsByDate.set(dateKey, (countsByDate.get(dateKey) ?? 0) + 1);
  }

  const totalDays = Math.max(7, weeks * 7);
  const endUtc = new Date(
    Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), anchorDate.getUTCDate()),
  );
  const startUtc = new Date(endUtc);
  startUtc.setUTCDate(endUtc.getUTCDate() - (totalDays - 1));

  const days: GitHubContributionDay[] = [];
  for (let i = 0; i < totalDays; i++) {
    const cur = new Date(startUtc);
    cur.setUTCDate(startUtc.getUTCDate() + i);
    const isoDate = cur.toISOString().slice(0, 10);
    const count = countsByDate.get(isoDate) ?? 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
    days.push({ date: isoDate, level, count });
  }

  const totalEventsCount = Array.from(countsByDate.values()).reduce((sum, n) => sum + n, 0);
  return {
    source: 'public-events-fallback',
    totalLabel: `${totalEventsCount} recent public GitHub API event${totalEventsCount === 1 ? '' : 's'}`,
    days,
    weeksCount: weeks,
  };
}

function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseGitHubRepositoriesHtml(
  html: string,
  username: string,
  limit = 6,
): { repos: GitHubRepoItem[]; publicReposCount: number | null; displayName: string | null } {
  if (!html || typeof html !== 'string') {
    return { repos: [], publicReposCount: null, displayName: null };
  }

  const displayNameMatch = html.match(/itemprop="name"[^>]*>\s*([^<\n]+)/i);
  const displayName = displayNameMatch ? decodeBasicHtmlEntities(displayNameMatch[1]) : null;

  const repoCounterMatch = html.match(/Repositories\s*<span[^>]*class="Counter[^"]*"[^>]*>\s*(\d+)/i);
  const publicReposCount = repoCounterMatch ? Number(repoCounterMatch[1]) : null;

  const blocks = html.split(/<li[^>]*class="[^"]*col-12[^"]*source[^"]*"/i).slice(1);
  const fallbackBlocks =
    blocks.length > 0 ? blocks : html.split(/<li[^>]*class="col-12/i).slice(1);

  const repos: GitHubRepoItem[] = [];
  for (let i = 0; i < fallbackBlocks.length; i++) {
    const block = fallbackBlocks[i];
    const nameMatch = block.match(/itemprop="name codeRepository"[^>]*>\s*([^<\s]+)/i);
    if (!nameMatch) continue;
    const name = decodeBasicHtmlEntities(nameMatch[1]);
    if (!name) continue;

    const descMatch = block.match(/itemprop="description"[^>]*>([\s\S]*?)<\/p>/i);
    const langMatch = block.match(/itemprop="programmingLanguage"[^>]*>([^<]+)</i);
    const timeMatch = block.match(/<relative-time[^>]*datetime="([^"]+)"/i);
    const starsMatch = block.match(/href="[^"]+\/stargazers"[^>]*>[\s\S]*?(\d+)\s*<\/a>/i);
    const isFork = /Forked from/i.test(block);
    const pushedAt = timeMatch ? timeMatch[1] : new Date().toISOString();

    repos.push({
      id: i + 1,
      name,
      description: descMatch ? decodeBasicHtmlEntities(descMatch[1]) : null,
      htmlUrl: `https://github.com/${encodeURIComponent(username)}/${encodeURIComponent(name)}`,
      language: langMatch ? decodeBasicHtmlEntities(langMatch[1]) : null,
      stars: starsMatch ? Number(starsMatch[1]) : 0,
      forks: 0,
      updatedAt: pushedAt,
      pushedAt,
      homepage: null,
      topics: [],
      isFork,
    });
  }

  repos.sort((a, b) => new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime());
  return {
    repos: repos.slice(0, Math.max(1, limit)),
    publicReposCount,
    displayName,
  };
}

export function buildRepoUpdateActivity(repos: GitHubRepoItem[], limit = 4): GitHubEventItem[] {
  return repos.slice(0, limit).map((repo) => ({
    id: `repo-push-${repo.name}`,
    type: 'RepositoryUpdate',
    repoName: repo.name,
    repoUrl: repo.htmlUrl,
    summary: `Updated ${repo.name}${repo.language ? ` (${repo.language})` : ''}`,
    createdAt: repo.pushedAt,
  }));
}

export async function fetchGitHubActivityData(options: {
  username: string;
  token?: string;
  fetchFn?: typeof fetch;
}): Promise<GitHubActivityPayload> {
  const { username, token, fetchFn = fetch } = options;
  const profileUrl = `https://github.com/${encodeURIComponent(username)}`;
  const fetchedAt = new Date().toISOString();

  const apiHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'KrishnaLadva-PortfolioAI/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token && token.trim()) {
    apiHeaders.Authorization = `Bearer ${token.trim()}`;
  }

  const htmlHeaders: Record<string, string> = {
    Accept: 'text/html',
    'User-Agent': 'Mozilla/5.0 (compatible; PortfolioAI/1.0)',
  };

  try {
    const [profileRes, reposRes, eventsRes, contribRes, reposHtmlRes] = await Promise.allSettled([
      fetchFn(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: apiHeaders,
        signal: AbortSignal.timeout(6500),
      }),
      fetchFn(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=10`,
        {
          headers: apiHeaders,
          signal: AbortSignal.timeout(6500),
        },
      ),
      fetchFn(
        `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=30`,
        {
          headers: apiHeaders,
          signal: AbortSignal.timeout(6500),
        },
      ),
      fetchFn(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
        headers: htmlHeaders,
        signal: AbortSignal.timeout(6500),
      }),
      fetchFn(`https://github.com/${encodeURIComponent(username)}?tab=repositories`, {
        headers: htmlHeaders,
        signal: AbortSignal.timeout(6500),
      }),
    ]);

    let profile: GitHubProfileSummary | null = null;
    if (profileRes.status === 'fulfilled' && profileRes.value.ok) {
      profile = normalizeGitHubProfile(await profileRes.value.json());
    }

    let repositories: GitHubRepoItem[] = [];
    if (reposRes.status === 'fulfilled' && reposRes.value.ok) {
      repositories = normalizeGitHubRepositories(await reposRes.value.json(), 6);
    }

    let rawEvents: unknown = [];
    if (eventsRes.status === 'fulfilled' && eventsRes.value.ok) {
      rawEvents = await eventsRes.value.json();
    }
    let recentActivity = normalizeGitHubEvents(rawEvents, 6);

    let contributions: GitHubContributionsData | null = null;
    if (contribRes.status === 'fulfilled' && contribRes.value.ok) {
      const html = await contribRes.value.text();
      contributions = parseGitHubContributionsHtml(html, 18);
    }

    // Fallback to live GitHub web HTML when REST API hits shared-IP unauthenticated rate limits
    if (
      (repositories.length === 0 || !profile) &&
      reposHtmlRes.status === 'fulfilled' &&
      reposHtmlRes.value.ok
    ) {
      const reposHtml = await reposHtmlRes.value.text();
      const parsedHtml = parseGitHubRepositoriesHtml(reposHtml, username, 6);
      if (repositories.length === 0 && parsedHtml.repos.length > 0) {
        repositories = parsedHtml.repos;
      }
      if (!profile && (parsedHtml.repos.length > 0 || parsedHtml.publicReposCount !== null)) {
        profile = {
          login: username,
          name: parsedHtml.displayName,
          bio: null,
          avatarUrl: null,
          htmlUrl: profileUrl,
          publicRepos: parsedHtml.publicReposCount ?? parsedHtml.repos.length,
          followers: 0,
          following: 0,
          updatedAt: parsedHtml.repos[0]?.pushedAt ?? null,
        };
      }
    }

    if (recentActivity.length === 0 && repositories.length > 0) {
      recentActivity = buildRepoUpdateActivity(repositories, 4);
    }

    if (!contributions && Array.isArray(rawEvents) && rawEvents.length > 0) {
      contributions = buildFallbackContributionGridFromEvents(rawEvents, 16);
    }

    if (!profile && repositories.length === 0 && recentActivity.length === 0 && !contributions) {
      const rateLimited =
        (profileRes.status === 'fulfilled' && profileRes.value.status === 403) ||
        (reposRes.status === 'fulfilled' && reposRes.value.status === 403);
      return {
        status: 'unavailable',
        username,
        profileUrl,
        fetchedAt,
        profile: null,
        repositories: [],
        recentActivity: [],
        contributions: null,
        note: rateLimited
          ? 'GitHub API public rate limit was temporarily reached. Visit GitHub directly to view live repositories and commits.'
          : 'Live GitHub API data could not be loaded right now. Visit GitHub directly to explore repositories.',
      };
    }

    return {
      status: contributions?.source === 'github-contributions' ? 'live' : 'partial',
      username,
      profileUrl,
      fetchedAt,
      profile,
      repositories,
      recentActivity,
      contributions,
    };
  } catch {
    return {
      status: 'unavailable',
      username,
      profileUrl,
      fetchedAt,
      profile: null,
      repositories: [],
      recentActivity: [],
      contributions: null,
      note: 'Unable to reach GitHub API right now. Open github.com/KrishnaLadva directly.',
    };
  }
}
