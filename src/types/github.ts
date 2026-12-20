export interface GitHubProfile {
  login: string;
  name: string;
  bio: string;
  websiteUrl: string;
  avatarUrl: string;
  createdAt: string;
  followers: number;
  following: number;
  profileUrl: string;
}

export interface LanguageEntry {
  name: string;
  color: string | null;
  bytes: number;
}

export interface LanguageAggregate {
  name: string;
  color: string | null;
  bytes: number;
  repos: number;
  commits: number;
  share: number;
}

export interface RepoItem {
  name: string;
  url: string;
  homepageUrl: string | null;
  description: string;
  stars: number;
  forks: number;
  commits: number;
  diskUsageKb: number;
  createdAt: string;
  pushedAt: string;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: LanguageEntry[];
  topics: string[];
  license: string | null;
}

export interface RepoStats {
  publicTotal: number;
  ownedCount: number;
  forkCount: number;
  archivedCount: number;
  totalStars: number;
  totalForks: number;
  totalCommitsOnDefaultBranches: number;
  totalCodeBytes: number;
  languages: LanguageAggregate[];
  pinnedNames: string[];
}

export interface CommitLeader {
  repo: string;
  commits: number;
  isUpstream: boolean;
  language: string | null;
  languageColor: string | null;
  stars: number;
}

export interface ActivityBreakdown {
  commits: number;
  pullRequests: number;
  issues: number;
  reviews: number;
  createdRepos: number;
  totalPublicScoped: number;
  contributionYears: number[];
  commitLeaders: CommitLeader[];
}

export interface ExternalRepo {
  repo: string;
  url: string;
  description: string;
  stars: number;
  forks: number;
  language: string | null;
  languageColor: string | null;
}

export interface YearlyActivity {
  year: number;
  commits: number;
  prs: number;
  issues: number;
  reviews: number;
  createdRepos: number;
  total: number;
}

export interface CalendarDay {
  date: string;
  count: number;
  level: number;
}

export interface CalendarData {
  totalContributions: number;
  days: CalendarDay[];
}

export interface UpstreamPR {
  repo: string;
  repoUrl: string;
  number: number;
  title: string;
  url: string;
  createdAt: string;
  mergedAt: string | null;
  additions: number | null;
  deletions: number | null;
  changedFiles: number | null;
}

export interface UpstreamRepoMeta {
  repo: string;
  url: string;
  stars: number;
  forks: number;
  language: string | null;
  description: string;
  mergedCount: number;
  openCount: number;
}

export interface OssData {
  mergedUpstreamCount: number;
  openUpstreamCount: number;
  selfMergedExcludedCount: number;
  selfOpenExcludedCount: number;
  mergedAdditions: number;
  mergedDeletions: number;
  mergedFilesChanged: number;
  repos: UpstreamRepoMeta[];
  merged: UpstreamPR[];
  inReview: UpstreamPR[];
}

export interface PublishedPackage {
  registry: 'PyPI' | 'npm';
  name: string;
  repo: string;
  version: string;
  summary: string;
  url: string;
  latestReleaseDate: string | null;
  releaseCount: number;
  downloadsLastMonth: number | null;
}

export interface CiStatus {
  repo: string;
  workflow: string;
  conclusion: string | null;
  updatedAt: string;
  runUrl: string;
  tests: number | null;
}

export interface GitHubSnapshot {
  owner: string;
  syncedAt: string;
  syncedAtIso: string;
  dataPolicy: string;
  profile: GitHubProfile;
  repos: RepoItem[];
  repoStats: RepoStats;
  activityBreakdown: ActivityBreakdown;
  externalContributed: ExternalRepo[];
  yearlyActivity: YearlyActivity[];
  calendar: CalendarData;
  oss: OssData;
  packages: PublishedPackage[];
  ci: CiStatus[];
}
