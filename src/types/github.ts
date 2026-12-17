export interface GitHubProfileSummary {
  login: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  htmlUrl: string;
  publicRepos: number;
  followers: number;
  following: number;
  updatedAt: string | null;
}

export interface GitHubRepoItem {
  id: number;
  name: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stars: number;
  forks: number;
  updatedAt: string;
  pushedAt: string;
  homepage: string | null;
  topics: string[];
  isFork: boolean;
}

export interface GitHubEventItem {
  id: string;
  type: string;
  repoName: string;
  repoUrl: string;
  summary: string;
  createdAt: string;
}

export interface GitHubContributionDay {
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
  count: number | null;
}

export interface GitHubContributionsData {
  source: 'github-contributions' | 'public-events-fallback';
  totalLabel: string | null;
  days: GitHubContributionDay[];
  weeksCount: number;
}

export interface GitHubActivityPayload {
  status: 'live' | 'partial' | 'unavailable';
  username: string;
  profileUrl: string;
  fetchedAt: string;
  profile: GitHubProfileSummary | null;
  repositories: GitHubRepoItem[];
  recentActivity: GitHubEventItem[];
  contributions: GitHubContributionsData | null;
  note?: string;
}
