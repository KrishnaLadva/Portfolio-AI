import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  GitBranch,
  GitCommitHorizontal,
  Github,
  RefreshCw,
  Star,
} from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import type {
  GitHubActivityPayload,
  GitHubContributionDay,
} from '../types/github';

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getContributionCellStyle(level: GitHubContributionDay['level']): string {
  switch (level) {
    case 4:
      return 'bg-[#7e2853] border-[#29212b]';
    case 3:
      return 'bg-[#c45b8f] border-[#29212b]/80';
    case 2:
      return 'bg-[#f6b7cb] border-[#29212b]/60';
    case 1:
      return 'bg-[#fff19e] border-[#29212b]/50';
    default:
      return 'bg-[#fffaf0] border-[#29212b]/20';
  }
}

function getLanguageDotClass(language: string | null): string {
  switch ((language || '').toLowerCase()) {
    case 'typescript':
      return 'bg-[#2563eb]';
    case 'javascript':
      return 'bg-[#eab308]';
    case 'python':
      return 'bg-[#16a34a]';
    case 'html':
      return 'bg-[#ea580c]';
    case 'css':
      return 'bg-[#7e2853]';
    default:
      return 'bg-[#524656]';
  }
}

export default function GitHubActivitySection() {
  const [data, setData] = useState<GitHubActivityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hoveredDay, setHoveredDay] = useState<GitHubContributionDay | null>(null);

  const loadActivity = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await fetch(
        forceRefresh ? '/api/github/activity?refresh=1' : '/api/github/activity',
      );
      if (!response.ok) {
        throw new Error('Unable to load live GitHub activity right now.');
      }
      const payload = (await response.json()) as GitHubActivityPayload;
      setData(payload);
    } catch {
      setData({
        status: 'unavailable',
        username: 'KrishnaLadva',
        profileUrl: 'https://github.com/KrishnaLadva',
        fetchedAt: new Date().toISOString(),
        profile: null,
        repositories: [],
        recentActivity: [],
        contributions: null,
        note: 'Could not load live GitHub API data in this session. Open GitHub directly to browse repositories.',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadActivity(false);
  }, [loadActivity]);

  // Group chronological days into Sunday-Saturday columns for the compact heatmap grid
  const contributionWeeks = useMemo(() => {
    const days = data?.contributions?.days ?? [];
    if (days.length === 0) return [];
    const weeks: (GitHubContributionDay | null)[][] = [];
    let currentWeek: (GitHubContributionDay | null)[] = [];

    const firstWeekday = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
    for (let i = 0; i < firstWeekday; i++) {
      currentWeek.push(null);
    }

    for (const day of days) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null);
      }
      weeks.push(currentWeek);
    }
    return weeks;
  }, [data?.contributions]);

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="github-activity"
        className="paper-grid-bg scroll-mt-24 border-b border-[#29212b] py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          {/* Header Row */}
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="font-handwritten text-2xl font-semibold text-[#7e2853]">
                open source &amp; code commits
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#29212b] sm:text-4xl">
                Live GitHub Activity
              </h2>
              <p className="mt-3 text-base text-[#524656]">
                Connected directly to my public{' '}
                <a
                  href="https://github.com/KrishnaLadva"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#7e2853] underline decoration-[#7e2853]/40 underline-offset-4 hover:text-[#29212b]"
                >
                  @KrishnaLadva
                </a>{' '}
                GitHub profile—displaying genuine repositories, commit activity, and contribution
                cadence.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void loadActivity(true)}
                disabled={loading || refreshing}
                className="paper-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{refreshing ? 'Syncing...' : 'Refresh GitHub'}</span>
              </button>

              <a
                href={data?.profileUrl || 'https://github.com/KrishnaLadva'}
                target="_blank"
                rel="noopener noreferrer"
                className="paper-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View GitHub Profile</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {loading ? (
            <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-12" aria-busy="true">
              <div className="paper-card h-56 animate-pulse bg-[#fffaf0] p-6 lg:col-span-7" />
              <div className="paper-card h-56 animate-pulse bg-[#fffaf0] p-6 lg:col-span-5" />
            </div>
          ) : data?.status === 'unavailable' ? (
            <div className="paper-card mt-9 bg-[#fffaf0] p-6 sm:p-8">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7e2853]">
                    GitHub API Unavailable
                  </p>
                  <p className="mt-1.5 text-sm text-[#524656]">
                    {data.note ||
                      'Live GitHub activity could not be retrieved right now. You can inspect repositories directly on GitHub.'}
                  </p>
                </div>
                <a
                  href={data.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="paper-btn-primary inline-flex shrink-0 items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open github.com/KrishnaLadva</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <div className="mt-9 space-y-6">
              {/* Top Row: Contribution Heatmap + Recent Public Activity Feed */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Contribution Graph Card */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.3 }}
                  className="paper-card relative flex flex-col justify-between bg-[#fffaf0] p-5 sm:p-6 lg:col-span-7"
                >
                  <span
                    aria-hidden="true"
                    className="washi-strip pointer-events-none absolute -top-2.5 left-8 h-5 w-24 -rotate-2 rounded-xs"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#29212b] bg-[#fff19e]">
                        <Github className="h-5 w-5 text-[#29212b]" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-mono text-xs font-bold text-[#29212b]">
                          @{data?.profile?.login || data?.username || 'KrishnaLadva'}
                        </p>
                        <p className="text-xs text-[#524656]">
                          {data?.contributions?.totalLabel ||
                            'Recent public contribution activity'}
                        </p>
                      </div>
                    </div>

                    {data?.profile && (
                      <div className="flex items-center gap-3 font-mono text-xs text-[#29212b]">
                        <span className="rounded-md border border-[#29212b] bg-white px-2.5 py-1 font-semibold tabular-nums">
                          {data.profile.publicRepos} public repos
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Contribution Squares Grid */}
                  {contributionWeeks.length > 0 ? (
                    <div className="mt-5">
                      <div className="overflow-x-auto pb-2">
                        <div
                          className="inline-grid grid-flow-col gap-1.5"
                          role="img"
                          aria-label={`GitHub contribution activity grid for ${data?.username}`}
                        >
                          {contributionWeeks.map((week, weekIdx) => (
                            <div key={weekIdx} className="grid grid-rows-7 gap-1.5">
                              {week.map((day, dayIdx) =>
                                day ? (
                                  <button
                                    key={day.date}
                                    type="button"
                                    onMouseEnter={() => setHoveredDay(day)}
                                    onFocus={() => setHoveredDay(day)}
                                    onMouseLeave={() => setHoveredDay(null)}
                                    title={`${formatShortDate(day.date)}${
                                      day.count !== null ? ` · ${day.count} contributions` : ''
                                    }`}
                                    aria-label={`${formatShortDate(day.date)}${
                                      day.count !== null ? `: ${day.count} contributions` : ''
                                    }`}
                                    className={`h-3.5 w-3.5 rounded-[3px] border transition-transform hover:scale-125 focus:scale-125 focus:outline-none sm:h-4 sm:w-4 ${getContributionCellStyle(day.level)}`}
                                  />
                                ) : (
                                  <span key={`pad-${weekIdx}-${dayIdx}`} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                ),
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#29212b]/15 pt-3 text-[11px] text-[#524656]">
                        <span className="font-mono">
                          {hoveredDay
                            ? `${formatShortDate(hoveredDay.date)}${
                                hoveredDay.count !== null
                                  ? ` · ${hoveredDay.count} contribution${hoveredDay.count === 1 ? '' : 's'}`
                                  : ` · activity level ${hoveredDay.level}`
                              }`
                            : data?.contributions?.source === 'github-contributions'
                              ? `Last ${data.contributions.weeksCount} weeks from GitHub`
                              : 'Derived from recent public GitHub API events'}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span>Less</span>
                          {([0, 1, 2, 3, 4] as const).map((lvl) => (
                            <span
                              key={lvl}
                              aria-hidden="true"
                              className={`h-3 w-3 rounded-[2px] border ${getContributionCellStyle(lvl)}`}
                            />
                          ))}
                          <span>More</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-xl border border-[#29212b]/20 bg-white p-4 text-xs text-[#524656]">
                      Contribution grid data was not returned by GitHub right now—browse live
                      repositories and commit events alongside.
                    </div>
                  )}
                </motion.div>

                {/* Genuine Public Development Activity Feed */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.3, delay: 0.05 }}
                  className="paper-card flex flex-col justify-between bg-[#fffaf0] p-5 sm:p-6 lg:col-span-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-[#29212b]/15 pb-3">
                      <div className="inline-flex items-center gap-2">
                        <Activity className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                        <h3 className="font-editorial text-lg font-semibold text-[#29212b]">
                          Recent Public Activity
                        </h3>
                      </div>
                      <span className="font-mono text-[11px] text-[#524656]">GitHub Events</span>
                    </div>

                    {data && data.recentActivity.length > 0 ? (
                      <ul className="mt-4 space-y-3">
                        {data.recentActivity.slice(0, 4).map((ev) => (
                          <li
                            key={ev.id}
                            className="flex items-start justify-between gap-3 rounded-lg border border-[#29212b]/20 bg-white p-3"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <GitCommitHorizontal
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#7e2853]"
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <a
                                  href={ev.repoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block text-xs font-semibold text-[#29212b] hover:text-[#7e2853]"
                                >
                                  {ev.summary}
                                </a>
                                <p className="mt-0.5 font-mono text-[10px] text-[#524656]">
                                  {formatShortDate(ev.createdAt)}
                                </p>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-4 rounded-lg border border-[#29212b]/20 bg-white p-4 text-xs leading-relaxed text-[#524656]">
                        GitHub only exposes public events from the last 90 days. Check the updated
                        repositories below for full code history.
                      </p>
                    )}
                  </div>

                  {data?.fetchedAt && (
                    <p className="mt-4 font-mono text-[10px] text-[#524656]">
                      Synced from github.com/KrishnaLadva · {formatShortDate(data.fetchedAt)}
                    </p>
                  )}
                </motion.div>
              </div>

              {/* Recent Public Repositories Strip */}
              {data && data.repositories.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="inline-flex items-center gap-2 font-editorial text-xl font-semibold text-[#29212b]">
                      <GitBranch className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
                      <span>Recent Public Repositories</span>
                    </h3>
                    <span className="font-mono text-xs text-[#524656]">
                      Sorted by latest push
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {data.repositories.map((repo, idx) => (
                      <motion.a
                        key={repo.id}
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        whileHover={{ y: -3 }}
                        viewport={{ once: true, amount: 0.08 }}
                        transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.16) }}
                        className="paper-card group flex flex-col justify-between bg-white p-4 text-left"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-editorial text-base font-semibold text-[#29212b] group-hover:text-[#7e2853] break-words">
                              {repo.name}
                            </span>
                            <ArrowUpRight
                              className="h-4 w-4 shrink-0 text-[#524656] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#7e2853]"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#524656]">
                            {repo.description || 'Public software repository on GitHub.'}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#29212b]/15 pt-2.5 text-[11px] text-[#524656]">
                          <div className="flex items-center gap-3">
                            {repo.language && (
                              <span className="inline-flex items-center gap-1.5 font-medium text-[#29212b]">
                                <span
                                  aria-hidden="true"
                                  className={`h-2.5 w-2.5 rounded-full border border-[#29212b]/40 ${getLanguageDotClass(repo.language)}`}
                                />
                                <span>{repo.language}</span>
                              </span>
                            )}
                            {repo.stars > 0 && (
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Star className="h-3 w-3 text-[#7e2853]" aria-hidden="true" />
                                <span>{repo.stars}</span>
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[10px]">
                            Updated {formatShortDate(repo.pushedAt)}
                          </span>
                        </div>
                      </motion.a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
