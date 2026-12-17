import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFallbackContributionGridFromEvents,
  fetchGitHubActivityData,
  normalizeGitHubEvents,
  normalizeGitHubRepositories,
  parseGitHubContributionsHtml,
  parseGitHubRepositoriesHtml,
} from './githubHelpers.ts';

test('normalizeGitHubRepositories extracts fields and orders by pushedAt descending', () => {
  const repos = normalizeGitHubRepositories([
    {
      id: 1,
      name: 'older-repo',
      description: 'Older build',
      html_url: 'https://github.com/KrishnaLadva/older-repo',
      language: 'JavaScript',
      stargazers_count: 1,
      forks_count: 0,
      updated_at: '2026-01-01T00:00:00Z',
      pushed_at: '2026-01-05T00:00:00Z',
      homepage: '',
      topics: ['react'],
      fork: false,
    },
    {
      id: 2,
      name: 'Portfolio-AI',
      description: 'AI & cloud portfolio',
      html_url: 'https://github.com/KrishnaLadva/Portfolio-AI',
      language: 'TypeScript',
      stargazers_count: 3,
      forks_count: 1,
      updated_at: '2026-10-01T00:00:00Z',
      pushed_at: '2026-10-12T00:00:00Z',
      homepage: 'https://kl-studio.onrender.com',
      topics: ['ai', 'typescript', 'firebase'],
      fork: false,
    },
  ]);

  assert.equal(repos.length, 2);
  assert.equal(repos[0].name, 'Portfolio-AI');
  assert.equal(repos[0].stars, 3);
  assert.equal(repos[1].name, 'older-repo');
});

test('normalizeGitHubEvents formats PushEvent and CreateEvent concisely without inventing counts', () => {
  const events = normalizeGitHubEvents([
    {
      id: '101',
      type: 'PushEvent',
      created_at: '2026-12-10T10:00:00Z',
      repo: { name: 'KrishnaLadva/Portfolio-AI' },
      payload: { ref: 'refs/heads/main', size: 2 },
    },
    {
      id: '102',
      type: 'PushEvent',
      created_at: '2026-12-09T10:00:00Z',
      repo: { name: 'KrishnaLadva/pier-25' },
      payload: { ref: 'refs/heads/main' },
    },
    {
      id: '103',
      type: 'CreateEvent',
      created_at: '2026-12-08T10:00:00Z',
      repo: { name: 'KrishnaLadva/ClinicQueue' },
      payload: { ref_type: 'repository' },
    },
  ]);

  assert.equal(events.length, 3);
  assert.equal(events[0].summary, 'Pushed 2 commits to Portfolio-AI (main)');
  assert.equal(events[1].summary, 'Pushed code updates to pier-25 (main)');
  assert.equal(events[2].summary, 'Created new repository ClinicQueue');
});

test('parseGitHubContributionsHtml extracts real dates, levels, tooltip counts, and total label', () => {
  const sampleHtml = `
    <h2>42 contributions in the last year</h2>
    <table>
      <tr>
        <td id="cell-1" data-date="2026-12-01" data-level="2" class="ContributionCalendar-day"></td>
        <tool-tip for="cell-1">3 contributions on December 1.</tool-tip>
        <td id="cell-2" data-date="2026-12-02" data-level="0" class="ContributionCalendar-day"></td>
        <tool-tip for="cell-2">No contributions on December 2.</tool-tip>
      </tr>
    </table>
  `;
  const parsed = parseGitHubContributionsHtml(sampleHtml, 18);
  assert.ok(parsed);
  assert.equal(parsed.source, 'github-contributions');
  assert.equal(parsed.totalLabel, '42 contributions in the last year');
  assert.equal(parsed.days.length, 2);
  assert.deepEqual(parsed.days[0], { date: '2026-12-01', level: 2, count: 3 });
  assert.deepEqual(parsed.days[1], { date: '2026-12-02', level: 0, count: 0 });
});

test('parseGitHubRepositoriesHtml parses real repository cards cleanly when API rate limits', () => {
  const sampleHtml = `
    <span itemprop="name">Krishna Ladva</span>
    <a>Repositories <span class="Counter">6</span></a>
    <ul>
      <li class="col-12 d-flex public source">
        <a itemprop="name codeRepository">Portfolio-AI</a>
        <p itemprop="description">Personal portfolio &amp; AI platform</p>
        <span itemprop="programmingLanguage">TypeScript</span>
        <relative-time datetime="2026-12-17T09:12:33Z"></relative-time>
      </li>
    </ul>
  `;
  const parsed = parseGitHubRepositoriesHtml(sampleHtml, 'KrishnaLadva', 6);
  assert.equal(parsed.displayName, 'Krishna Ladva');
  assert.equal(parsed.publicReposCount, 6);
  assert.equal(parsed.repos.length, 1);
  assert.equal(parsed.repos[0].name, 'Portfolio-AI');
  assert.equal(parsed.repos[0].description, 'Personal portfolio & AI platform');
  assert.equal(parsed.repos[0].language, 'TypeScript');
});

test('buildFallbackContributionGridFromEvents counts only actual event dates', () => {
  const grid = buildFallbackContributionGridFromEvents(
    [
      { created_at: '2026-12-16T08:00:00Z' },
      { created_at: '2026-12-16T09:00:00Z' },
    ],
    2,
    new Date('2026-12-17T00:00:00Z'),
  );
  assert.ok(grid);
  assert.equal(grid.source, 'public-events-fallback');
  assert.equal(grid.days.length, 14);
  const dec16 = grid.days.find((d) => d.date === '2026-12-16');
  const dec17 = grid.days.find((d) => d.date === '2026-12-17');
  assert.equal(dec16?.count, 2);
  assert.equal(dec16?.level, 2);
  assert.equal(dec17?.count, 0);
  assert.equal(dec17?.level, 0);
});

test('fetchGitHubActivityData handles API failure gracefully without throwing or inventing data', async () => {
  const failingFetch = (async () => {
    throw new Error('Network unreachable');
  }) as unknown as typeof fetch;

  const result = await fetchGitHubActivityData({
    username: 'KrishnaLadva',
    fetchFn: failingFetch,
  });

  assert.equal(result.status, 'unavailable');
  assert.equal(result.username, 'KrishnaLadva');
  assert.deepEqual(result.repositories, []);
  assert.deepEqual(result.recentActivity, []);
  assert.equal(result.contributions, null);
});
