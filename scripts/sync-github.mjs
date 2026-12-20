#!/usr/bin/env node
/**
 * Builds src/data/github.generated.json strictly from public data sources:
 *  - GitHub GraphQL & REST APIs (filtered strictly to privacy: PUBLIC)
 *  - GitHub unauthenticated public contribution calendar HTML
 *  - PyPI JSON API & npm Registry + downloads API
 *
 * Honesty & privacy rules:
 *  1. Public-only data: private repos and restricted contribution counts are excluded.
 *  2. No location, timezone, phone, or private email is collected.
 *  3. Upstream PRs are separated from PRs merged into the owner's own repositories.
 *  4. Fail soft: if a source fails or rate-limits, the previous good snapshot is kept.
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'data', 'github.generated.json');

const OWNER = process.env.GH_OWNER || 'Faisal-Fayaz';
const PYPI_PACKAGES = [
  { name: 'sidekick-agent', repo: 'sidekick' },
  { name: 'quantprobe-llm', repo: 'quantprobe' },
];
const NPM_PACKAGES = [
  { name: 'tooldrift', repo: 'tooldrift' },
  { name: 'blackbox-agent', repo: 'blackbox' },
  { name: 'gatewall', repo: 'toolwall' },
  { name: 'repropack-cli', repo: 'repropack-cli' },
];
const OWNED_LOGINS = new Set([OWNER.toLowerCase(), 'faisal01011']);

function verifyRepoUrl(url, expectedRepo) {
  if (!url) return true; // allow missing metadata only after manual verification
  const m = String(url).match(/github\.com[:/]([^/]+)\/([^/.]+)/i);
  if (!m) return false;
  return OWNED_LOGINS.has(m[1].toLowerCase()) && (!expectedRepo || m[2].toLowerCase() === expectedRepo.toLowerCase());
}
const CI_REPOS = ['sidekick', 'blackbox', 'toolwall', 'tooldrift', 'canary', 'quantprobe'];

const API = 'https://api.github.com';

function resolveToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  try {
    const t = execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return t || '';
  } catch {
    return '';
  }
}

const TOKEN = resolveToken();

function authHeaders(extra = {}) {
  return {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'faisal-github-portfolio-sync',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    ...extra,
  };
}

async function gh(path) {
  const res = await fetch(`${API}${path}`, { headers: authHeaders() });
  if (!res.ok) {
    throw new Error(`GitHub REST ${res.status} on ${path}`);
  }
  return res.json();
}

async function ghGraphQL(query, variables = {}) {
  if (!TOKEN) throw new Error('GraphQL requires a GitHub token');
  const res = await fetch(`${API}/graphql`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`GitHub GraphQL ${res.status}`);
  }
  const body = await res.json();
  if (body.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${body.errors[0].message}`);
  }
  return body.data;
}

async function ghSearchAll(query, perPage = 100) {
  const out = [];
  for (let page = 1; out.length < 1000; page += 1) {
    const batch = await gh(
      `/search/issues?q=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}&sort=created&order=desc`,
    );
    out.push(...(batch.items || []));
    if (page * perPage >= Math.min(batch.total_count || 0, 1000)) break;
  }
  return out;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i;
      i += 1;
      results[idx] = await fn(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return results;
}

const repoPath = (pr) => pr.repository_url.split('/').slice(-2).join('/');
const isOwnRepo = (full) => full.toLowerCase().startsWith(`${OWNER.toLowerCase()}/`);

async function loadPrevious() {
  if (!existsSync(OUT)) return {};
  try {
    return JSON.parse(await readFile(OUT, 'utf8'));
  } catch {
    return {};
  }
}

async function fetchPublicCalendar(login) {
  const res = await fetch(`https://github.com/users/${encodeURIComponent(login)}/contributions`, {
    headers: { 'User-Agent': 'faisal-github-portfolio-sync' },
  });
  if (!res.ok) throw new Error(`Contributions HTML ${res.status}`);
  const html = await res.text();

  const tooltipMap = new Map();
  const tipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let m;
  while ((m = tipRegex.exec(html)) !== null) {
    const id = m[1];
    const text = m[2].trim();
    const countMatch = text.match(/^([\d,]+)\s+contributions?/i);
    tooltipMap.set(id, countMatch ? Number(countMatch[1].replace(/,/g, '')) : 0);
  }

  const days = [];
  const tdRegex = /data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*data-level="(\d+)"/g;
  while ((m = tdRegex.exec(html)) !== null) {
    const date = m[1];
    const id = m[2];
    const level = Number(m[3]);
    const count = tooltipMap.get(id) ?? 0;
    days.push({ date, count, level });
  }

  if (!days.length) throw new Error('No contribution day cells parsed');
  days.sort((a, b) => a.date.localeCompare(b.date));
  return {
    totalContributions: days.reduce((s, d) => s + d.count, 0),
    days,
  };
}

function sumPublicContribs(list) {
  return (list || [])
    .filter((entry) => entry?.repository && !entry.repository.isPrivate)
    .reduce((sum, entry) => sum + (entry.contributions?.totalCount || 0), 0);
}

async function fetchPublicYearlyStats(login, createdYear, currentYear) {
  const years = [];
  for (let y = Math.max(2020, createdYear); y <= currentYear; y += 1) {
    years.push(y);
  }
  const fields = years
    .map(
      (y) => `
    y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") {
      restrictedContributionsCount
      totalRepositoryContributions
      commitContributionsByRepository(maxRepositories: 100) {
        repository { isPrivate }
        contributions { totalCount }
      }
      pullRequestContributionsByRepository(maxRepositories: 100) {
        repository { isPrivate }
        contributions { totalCount }
      }
      issueContributionsByRepository(maxRepositories: 100) {
        repository { isPrivate }
        contributions { totalCount }
      }
      pullRequestReviewContributionsByRepository(maxRepositories: 100) {
        repository { isPrivate }
        contributions { totalCount }
      }
    }`,
    )
    .join('\n');

  const data = await ghGraphQL(`query($login: String!) { user(login: $login) { ${fields} } }`, {
    login,
  });

  return years.map((y) => {
    const c = data.user[`y${y}`];
    const commits = sumPublicContribs(c.commitContributionsByRepository);
    const prs = sumPublicContribs(c.pullRequestContributionsByRepository);
    const issues = sumPublicContribs(c.issueContributionsByRepository);
    const reviews = sumPublicContribs(c.pullRequestReviewContributionsByRepository);
    // Only attribute repo creations when there were no restricted contributions or
    // we rely strictly on the 4 repo-scoped public counters + verified repo creations.
    const createdPublic = c.restrictedContributionsCount === 0 ? c.totalRepositoryContributions : 0;
    return {
      year: y,
      commits,
      prs,
      issues,
      reviews,
      createdRepos: createdPublic,
      total: commits + prs + issues + reviews + createdPublic,
    };
  });
}

async function main() {
  const prev = await loadPrevious();
  const warnings = [];
  const now = new Date();
  const out = {
    owner: OWNER,
    syncedAt: now.toISOString().slice(0, 10),
    syncedAtIso: now.toISOString(),
    dataPolicy: 'public-only',
  };

  // ---- 1. GraphQL: profile, public repos, languages, pinned, external ----
  try {
    const data = await ghGraphQL(
      `query($login: String!) {
        user(login: $login) {
          login
          name
          bio
          websiteUrl
          avatarUrl
          createdAt
          followers { totalCount }
          following { totalCount }
          repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: {field: PUSHED_AT, direction: DESC}) {
            totalCount
            nodes {
              name
              description
              url
              homepageUrl
              isFork
              isArchived
              stargazerCount
              forkCount
              pushedAt
              createdAt
              diskUsage
              primaryLanguage { name color }
              languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
                edges { size node { name color } }
              }
              repositoryTopics(first: 10) {
                nodes { topic { name } }
              }
              licenseInfo { spdxId }
              defaultBranchRef {
                target {
                  ... on Commit {
                    history { totalCount }
                  }
                }
              }
            }
          }
          pinnedItems(first: 6, types: REPOSITORY) {
            nodes {
              ... on Repository {
                name
                owner { login }
                url
              }
            }
          }
          repositoriesContributedTo(first: 50, privacy: PUBLIC, contributionTypes: [COMMIT, PULL_REQUEST, ISSUE, PULL_REQUEST_REVIEW], orderBy: {field: STARGAZERS, direction: DESC}) {
            totalCount
            nodes {
              nameWithOwner
              url
              description
              stargazerCount
              forkCount
              primaryLanguage { name color }
            }
          }
          contributionsCollection {
            contributionYears
            totalRepositoryContributions
            restrictedContributionsCount
            commitContributionsByRepository(maxRepositories: 100) {
              repository { nameWithOwner isPrivate primaryLanguage { name color } stargazerCount }
              contributions { totalCount }
            }
            pullRequestContributionsByRepository(maxRepositories: 100) {
              repository { nameWithOwner isPrivate }
              contributions { totalCount }
            }
            issueContributionsByRepository(maxRepositories: 100) {
              repository { nameWithOwner isPrivate }
              contributions { totalCount }
            }
            pullRequestReviewContributionsByRepository(maxRepositories: 100) {
              repository { nameWithOwner isPrivate }
              contributions { totalCount }
            }
          }
        }
      }`,
      { login: OWNER },
    );

    const u = data.user;
    out.profile = {
      login: u.login,
      name: u.name || OWNER,
      bio: u.bio || '',
      websiteUrl: u.websiteUrl || '',
      avatarUrl: u.avatarUrl,
      createdAt: u.createdAt.slice(0, 10),
      followers: u.followers.totalCount,
      following: u.following.totalCount,
      profileUrl: `https://github.com/${u.login}`,
      // Intentionally omitting location, email, company, and timezone.
    };

    const allNodes = u.repositories.nodes || [];
    const owned = allNodes
      .filter((r) => !r.isFork && !r.isArchived)
      .map((r) => ({
        name: r.name,
        url: r.url,
        homepageUrl: r.homepageUrl || null,
        description: r.description || '',
        stars: r.stargazerCount,
        forks: r.forkCount,
        commits: r.defaultBranchRef?.target?.history?.totalCount ?? 0,
        diskUsageKb: r.diskUsage || 0,
        createdAt: r.createdAt.slice(0, 10),
        pushedAt: r.pushedAt.slice(0, 10),
        primaryLanguage: r.primaryLanguage
          ? { name: r.primaryLanguage.name, color: r.primaryLanguage.color }
          : null,
        languages: (r.languages?.edges || []).map((e) => ({
          name: e.node.name,
          color: e.node.color,
          bytes: e.size,
        })),
        topics: (r.repositoryTopics?.nodes || []).map((n) => n.topic.name),
        license: r.licenseInfo?.spdxId && r.licenseInfo.spdxId !== 'NOASSERTION' ? r.licenseInfo.spdxId : null,
      }));

    // Exclude the special GitHub profile README repo from byte/code metrics? Keep in list, flag it.
    const langMap = new Map();
    for (const r of owned) {
      for (const l of r.languages) {
        const cur = langMap.get(l.name) || { name: l.name, color: l.color, bytes: 0, repos: 0, commits: 0 };
        cur.bytes += l.bytes;
        if (!cur.color && l.color) cur.color = l.color;
        langMap.set(l.name, cur);
      }
      if (r.primaryLanguage?.name) {
        const cur = langMap.get(r.primaryLanguage.name) || {
          name: r.primaryLanguage.name,
          color: r.primaryLanguage.color,
          bytes: 0,
          repos: 0,
          commits: 0,
        };
        cur.repos += 1;
        cur.commits += r.commits;
        langMap.set(r.primaryLanguage.name, cur);
      }
    }
    const totalLangBytes = [...langMap.values()].reduce((s, l) => s + l.bytes, 0);
    const languages = [...langMap.values()]
      .map((l) => ({
        ...l,
        share: totalLangBytes > 0 ? l.bytes / totalLangBytes : 0,
      }))
      .sort((a, b) => b.bytes - a.bytes);

    out.repos = owned;
    out.repoStats = {
      publicTotal: u.repositories.totalCount,
      ownedCount: owned.length,
      forkCount: allNodes.filter((r) => r.isFork).length,
      archivedCount: allNodes.filter((r) => r.isArchived).length,
      totalStars: owned.reduce((s, r) => s + r.stars, 0),
      totalForks: owned.reduce((s, r) => s + r.forks, 0),
      totalCommitsOnDefaultBranches: owned.reduce((s, r) => s + r.commits, 0),
      totalCodeBytes: totalLangBytes,
      languages,
      pinnedNames: (u.pinnedItems?.nodes || []).map((n) => `${n.owner.login}/${n.name}`),
    };

    const cc = u.contributionsCollection;
    const publicCommits = sumPublicContribs(cc.commitContributionsByRepository);
    const publicPrs = sumPublicContribs(cc.pullRequestContributionsByRepository);
    const publicIssues = sumPublicContribs(cc.issueContributionsByRepository);
    const publicReviews = sumPublicContribs(cc.pullRequestReviewContributionsByRepository);
    // Count only non-private repos for repo-level commit leaders
    const commitLeaders = (cc.commitContributionsByRepository || [])
      .filter((x) => !x.repository.isPrivate)
      .map((x) => ({
        repo: x.repository.nameWithOwner,
        commits: x.contributions.totalCount,
        isUpstream: !isOwnRepo(x.repository.nameWithOwner),
        language: x.repository.primaryLanguage?.name || null,
        languageColor: x.repository.primaryLanguage?.color || null,
        stars: x.repository.stargazerCount,
      }))
      .sort((a, b) => b.commits - a.commits);

    // Public repo creations from the REST count of public repos created in the last 365 days
    // avoids leaking whether restrictedContributionsCount contains private repo creations.
    const cutoffIso = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const publicCreatedInYear = allNodes.filter((r) => r.createdAt.slice(0, 10) >= cutoffIso).length;

    out.activityBreakdown = {
      commits: publicCommits,
      pullRequests: publicPrs,
      issues: publicIssues,
      reviews: publicReviews,
      createdRepos: publicCreatedInYear,
      totalPublicScoped: publicCommits + publicPrs + publicIssues + publicReviews + publicCreatedInYear,
      contributionYears: cc.contributionYears || [],
      commitLeaders,
    };

    out.externalContributed = (u.repositoriesContributedTo?.nodes || []).map((r) => ({
      repo: r.nameWithOwner,
      url: r.url,
      description: r.description || '',
      stars: r.stargazerCount,
      forks: r.forkCount,
      language: r.primaryLanguage?.name || null,
      languageColor: r.primaryLanguage?.color || null,
    }));

    // Multi-year public history
    try {
      const createdYear = Number(u.createdAt.slice(0, 4));
      out.yearlyActivity = await fetchPublicYearlyStats(OWNER, createdYear, now.getUTCFullYear());
    } catch (e) {
      warnings.push(`yearlyActivity: ${e.message}`);
      out.yearlyActivity = prev.yearlyActivity || [];
    }
  } catch (e) {
    warnings.push(`graphql: ${e.message}`);
    out.profile = prev.profile;
    out.repos = prev.repos || [];
    out.repoStats = prev.repoStats;
    out.activityBreakdown = prev.activityBreakdown;
    out.externalContributed = prev.externalContributed || [];
    out.yearlyActivity = prev.yearlyActivity || [];
  }

  // ---- 2. Unauthenticated public contribution calendar (zero private leakage) ----
  try {
    out.calendar = await fetchPublicCalendar(OWNER);
  } catch (e) {
    warnings.push(`calendar: ${e.message}`);
    out.calendar = prev.calendar || { totalContributions: 0, days: [] };
  }

  // ---- 3. Public PR search: honest upstream vs self-merged split ----
  try {
    const [mergedAll, openAll] = await Promise.all([
      ghSearchAll(`author:${OWNER} type:pr is:public is:merged`),
      ghSearchAll(`author:${OWNER} type:pr is:public is:open`),
    ]);

    const split = (list) => ({
      selfCount: list.filter((pr) => isOwnRepo(repoPath(pr))).length,
      upstream: list.filter((pr) => !isOwnRepo(repoPath(pr))),
    });
    const mSplit = split(mergedAll);
    const oSplit = split(openAll);

    const enrich = async (pr) => {
      const repo = repoPath(pr);
      try {
        const full = await gh(`/repos/${repo}/pulls/${pr.number}`);
        return {
          repo,
          repoUrl: `https://github.com/${repo}`,
          number: pr.number,
          title: pr.title,
          url: pr.html_url,
          createdAt: pr.created_at.slice(0, 10),
          mergedAt: (full.merged_at ?? pr.closed_at ?? '').slice(0, 10) || null,
          additions: full.additions ?? null,
          deletions: full.deletions ?? null,
          changedFiles: full.changed_files ?? null,
        };
      } catch {
        return {
          repo,
          repoUrl: `https://github.com/${repo}`,
          number: pr.number,
          title: pr.title,
          url: pr.html_url,
          createdAt: pr.created_at.slice(0, 10),
          mergedAt: (pr.closed_at ?? '').slice(0, 10) || null,
          additions: null,
          deletions: null,
          changedFiles: null,
        };
      }
    };

    const [upstreamMerged, upstreamOpen] = await Promise.all([
      mapLimit(mSplit.upstream, 6, enrich),
      mapLimit(oSplit.upstream, 6, enrich),
    ]);

    upstreamMerged.sort((a, b) => (b.mergedAt || '').localeCompare(a.mergedAt || ''));
    upstreamOpen.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const uniqueRepos = [...new Set([...upstreamMerged, ...upstreamOpen].map((p) => p.repo))];
    const repoMetaList = await mapLimit(uniqueRepos, 6, async (full) => {
      try {
        const r = await gh(`/repos/${full}`);
        return {
          repo: full,
          url: r.html_url,
          stars: r.stargazers_count,
          forks: r.forks_count,
          language: r.language || null,
          description: r.description || '',
          mergedCount: upstreamMerged.filter((p) => p.repo === full).length,
          openCount: upstreamOpen.filter((p) => p.repo === full).length,
        };
      } catch {
        return {
          repo: full,
          url: `https://github.com/${full}`,
          stars: 0,
          forks: 0,
          language: null,
          description: '',
          mergedCount: upstreamMerged.filter((p) => p.repo === full).length,
          openCount: upstreamOpen.filter((p) => p.repo === full).length,
        };
      }
    });

    repoMetaList.sort((a, b) => b.mergedCount - a.mergedCount || b.openCount - a.openCount || b.stars - a.stars);

    const totalAdditions = upstreamMerged.reduce((s, p) => s + (p.additions || 0), 0);
    const totalDeletions = upstreamMerged.reduce((s, p) => s + (p.deletions || 0), 0);
    const totalFiles = upstreamMerged.reduce((s, p) => s + (p.changedFiles || 0), 0);

    out.oss = {
      mergedUpstreamCount: upstreamMerged.length,
      openUpstreamCount: upstreamOpen.length,
      selfMergedExcludedCount: mSplit.selfCount,
      selfOpenExcludedCount: oSplit.selfCount,
      mergedAdditions: totalAdditions,
      mergedDeletions: totalDeletions,
      mergedFilesChanged: totalFiles,
      repos: repoMetaList,
      merged: upstreamMerged,
      inReview: upstreamOpen,
    };
  } catch (e) {
    warnings.push(`oss: ${e.message}`);
    out.oss = prev.oss;
  }

  // ---- 4. PyPI & npm packages ----
  const packages = [];
  for (const pkg of PYPI_PACKAGES) {
    try {
      const res = await fetch(`https://pypi.org/pypi/${pkg.name}/json`, {
        headers: { 'User-Agent': 'faisal-github-portfolio-sync' },
      });
      if (!res.ok) throw new Error(`PyPI ${res.status}`);
      const d = await res.json();
      const releases = Object.entries(d.releases || {})
        .filter(([, files]) => Array.isArray(files) && files.length > 0)
        .map(([ver, files]) => ({ ver, date: files[0].upload_time_iso_8601?.slice(0, 10) || '' }))
        .sort((a, b) => b.date.localeCompare(a.date));
      packages.push({
        registry: 'PyPI',
        name: pkg.name,
        repo: pkg.repo,
        version: d.info.version,
        summary: d.info.summary || '',
        url: d.info.package_url || `https://pypi.org/project/${pkg.name}/`,
        latestReleaseDate: releases[0]?.date || null,
        releaseCount: releases.length,
        downloadsLastMonth: null,
      });
    } catch (e) {
      warnings.push(`pypi ${pkg.name}: ${e.message}`);
      const old = prev.packages?.find((p) => p.registry === 'PyPI' && p.name === pkg.name);
      if (old) packages.push(old);
    }
  }

  for (const pkg of NPM_PACKAGES) {
    try {
      const [metaRes, dlRes] = await Promise.all([
        fetch(`https://registry.npmjs.org/${pkg.name}`, {
          headers: { 'User-Agent': 'faisal-github-portfolio-sync' },
        }),
        fetch(`https://api.npmjs.org/downloads/point/last-month/${pkg.name}`, {
          headers: { 'User-Agent': 'faisal-github-portfolio-sync' },
        }).catch(() => null),
      ]);
      if (!metaRes.ok) throw new Error(`npm ${metaRes.status}`);
      const d = await metaRes.json();
      const latest = d['dist-tags']?.latest;
      const latestMeta = latest ? d.versions?.[latest] : null;
      const repoUrl = latestMeta?.repository?.url || d.repository?.url || '';
      if (!verifyRepoUrl(repoUrl, pkg.repo)) {
        warnings.push(`npm ${pkg.name}: repository mismatch (${repoUrl}), skipping`);
        continue;
      }
      const times = d.time || {};
      const releaseCount = Object.keys(d.versions || {}).length;
      const dl = dlRes && dlRes.ok ? await dlRes.json() : null;
      packages.push({
        registry: 'npm',
        name: pkg.name,
        repo: pkg.repo,
        version: latest || '0.0.0',
        summary: latestMeta?.description || d.description || '',
        url: `https://www.npmjs.com/package/${pkg.name}`,
        latestReleaseDate: latest && times[latest] ? times[latest].slice(0, 10) : null,
        releaseCount,
        downloadsLastMonth: typeof dl?.downloads === 'number' ? dl.downloads : null,
      });
    } catch (e) {
      warnings.push(`npm ${pkg.name}: ${e.message}`);
      const old = prev.packages?.find((p) => p.registry === 'npm' && p.name === pkg.name);
      if (old) packages.push(old);
    }
  }
  out.packages = packages;

  // ---- 5. CI status across key public repos ----
  const ci = [];
  for (const repoName of CI_REPOS) {
    try {
      let runs = null;
      try {
        runs = await gh(`/repos/${OWNER}/${repoName}/actions/workflows/ci.yml/runs?per_page=10`);
      } catch {
        runs = await gh(`/repos/${OWNER}/${repoName}/actions/runs?per_page=20`);
      }
      const completed = (runs.workflow_runs || []).filter((r) => r.status === 'completed');
      const latest =
        completed.find(
          (r) =>
            r.event !== 'dynamic' &&
            !/dependabot|watchdog/i.test(r.name || ''),
        ) || completed[0];
      if (!latest) continue;
      const entry = {
        repo: repoName,
        workflow: latest.name,
        conclusion: latest.conclusion,
        updatedAt: latest.updated_at.slice(0, 10),
        runUrl: latest.html_url,
        tests: null,
      };
      if (repoName === 'sidekick' && TOKEN) {
        try {
          const jobs = await gh(`/repos/${OWNER}/${repoName}/actions/runs/${latest.id}/jobs?per_page=100`);
          const counter = (jobs.jobs || []).find((j) => j.name.toLowerCase().includes('test-count'));
          if (counter) {
            const logRes = await fetch(
              `${API}/repos/${OWNER}/${repoName}/actions/jobs/${counter.id}/logs`,
              { headers: authHeaders() },
            );
            if (logRes.ok) {
              const text = await logRes.text();
              const matches = [...text.matchAll(/tests\/[\w.-]+\.py:\s*(\d+)/g)];
              if (matches.length) {
                entry.tests = matches.reduce((s, m) => s + Number(m[1]), 0);
              }
            }
          }
        } catch {
          // soft fail
        }
      }
      ci.push(entry);
    } catch (e) {
      warnings.push(`ci ${repoName}: ${e.message}`);
      const old = prev.ci?.find((c) => c.repo === repoName);
      if (old) ci.push(old);
    }
  }
  out.ci = ci;

  // ---- 6. Write snapshot ----
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(out, null, 2)}\n`, 'utf8');

  console.log(`Synced ${OWNER} (${out.syncedAt}, policy=${out.dataPolicy})`);
  console.log(
    `  repos=${out.repoStats?.publicTotal} (owned=${out.repoStats?.ownedCount})  ` +
      `stars=${out.repoStats?.totalStars}  calendar=${out.calendar?.totalContributions}  ` +
      `upstreamMerged=${out.oss?.mergedUpstreamCount}  inReview=${out.oss?.openUpstreamCount}  ` +
      `packages=${out.packages?.length}  ci=${out.ci?.length}`,
  );
  if (out.oss?.selfMergedExcludedCount != null) {
    console.log(`  (${out.oss.selfMergedExcludedCount} self-merged PRs excluded from headline)`);
  }
  for (const w of warnings) console.warn(`  warn: ${w}`);
}

main().catch((err) => {
  console.error(`sync-github failed: ${err.message}`);
  process.exit(0);
});
