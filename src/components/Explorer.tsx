import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Github,
  GitMerge,
  GitPullRequest,
  Search,
  X,
} from 'lucide-react';
import { artifacts } from '@/lib/artifacts';
import { data, formatBytes, formatShortDate } from '@/lib/stats';
import { installFor, projects, stories, summaryFor, titleFor } from '@/lib/projects';
import type { PublishedPackage, RepoItem } from '@/types/github';
import { sections } from '@/lib/sections';

const pages = {
  projects: 'All projects',
  activity: 'Public contributions',
  pulls: 'Upstream pull requests',
  packages: 'Published packages',
  languages: 'Languages',
  commands: 'Quick search',
};
type Page = keyof typeof pages;
export type View = { page: Page } | { page: 'story'; repo: RepoItem; from?: Page };
type Props = {
  view: View;
  setView: Dispatch<SetStateAction<View | null>>;
  toggleTheme: () => void;
};

function Install({ pkg }: { pkg: PublishedPackage }) {
  const [status, setStatus] = useState<'Copy' | 'Copied' | 'Select to copy'>('Copy');
  const command = installFor(pkg);
  const sample = useRef<HTMLElement>(null);
  useEffect(() => {
    if (status === 'Copy') return;
    const id = setTimeout(() => setStatus('Copy'), 2300);
    return () => clearTimeout(id);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setStatus('Copied');
    } catch {
      if (sample.current) window.getSelection()?.selectAllChildren(sample.current);
      setStatus('Select to copy');
    }
  }
  return (
    <div className="install">
      <div>
        <a href={pkg.url} target="_blank" rel="noreferrer">
          {pkg.name} <ArrowUpRight size={15} />
        </a>
        <span>
          {pkg.registry} · v{pkg.version}
        </span>
      </div>
      <button type="button" onClick={copy} aria-label={`Copy ${command}`}>
        <code ref={sample}>{command}</code>
        <span aria-live="polite">
          {status !== 'Copy' && status}
          {status === 'Copied' ? <Check size={16} /> : <Copy size={16} />}
        </span>
      </button>
    </div>
  );
}

function Detail({ repo }: { repo: RepoItem }) {
  const story = stories[repo.name];
  const art = artifacts[repo.name];
  const [demo, setDemo] = useState(false);
  const ci = data.ci.find((item) => item.repo === repo.name);
  const pkg = data.packages.find((item) => item.repo === repo.name);
  const screenshot = demo ? art?.demo : art?.image;
  return (
    <div className="detail">
      <p className="detail-summary">{summaryFor(repo)}</p>
      <ul className="tags">
        {(story?.stack ?? repo.languages.slice(0, 4).map((l) => l.name)).map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <div className="actions">
        <a className="btn primary" target="_blank" rel="noreferrer" href={repo.url}>
          <Github size={17} /> Source code <ArrowUpRight size={16} />
        </a>
        {repo.homepageUrl?.startsWith('https://') && !repo.homepageUrl.includes('npmjs.com') && (
          <a className="btn" href={repo.homepageUrl} target="_blank" rel="noreferrer">
            Visit site <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      <div className="facts">
        <span>{repo.commits.toLocaleString('en-US')} commits</span>
        {ci?.runUrl && (
          <a href={ci.runUrl} target="_blank" rel="noreferrer">
            {ci.tests ? ci.tests.toLocaleString('en-US') + ' tests' : 'CI'} · {ci.conclusion || 'pending'}{' '}
            <ArrowUpRight size={14} />
          </a>
        )}
        {pkg?.downloadsLastMonth != null && (
          <span>{pkg.downloadsLastMonth.toLocaleString('en-US')} downloads in 30 days</span>
        )}
        {!ci && <span>Updated {formatShortDate(repo.pushedAt)}</span>}
      </div>
      {story && (
        <>
          <p>{story.detail}</p>
          <p>{story.result}</p>
        </>
      )}
      {pkg && <Install pkg={pkg} />}
      {art && (
        <figure>
          {art.demo && (
            <button className="more" type="button" onClick={() => setDemo(!demo)}>
              {demo ? 'Close demo' : 'Play terminal demo'}
            </button>
          )}
          {screenshot && <img src={screenshot} alt={demo ? `${titleFor(repo)} terminal demo` : art.alt} />}
        </figure>
      )}
    </div>
  );
}

function Pulls() {
  const [merged, setMerged] = useState(true);
  const [repo, setRepo] = useState('');
  const rows = merged ? data.oss.merged : data.oss.inReview;
  const kernel = data.oss.merged.find((pr) => pr.repo === 'MakazhanAlpamys/Soup' && pr.number === 3455);
  return (
    <>
      {merged && kernel && (
        <p className="note">
          One highlight from Soup, an LLM training library, is my{' '}
          <a className="inline-project" href={kernel.url} target="_blank" rel="noreferrer">
            fused NF4 kernel and benchmark harness
          </a>
          .
        </p>
      )}
      <div className="filters">
        <div className="switch">
          <button
            aria-pressed={merged}
            onClick={() => {
              setMerged(true);
              setRepo('');
            }}
          >
            Merged {data.oss.mergedUpstreamCount}
          </button>
          <button
            aria-pressed={!merged}
            onClick={() => {
              setMerged(false);
              setRepo('');
            }}
          >
            Open {data.oss.openUpstreamCount}
          </button>
        </div>
        <select
          aria-label="Filter pull requests by repository"
          value={repo}
          onChange={(event) => setRepo(event.target.value)}
        >
          <option value="">All repositories</option>
          {Array.from(new Set(rows.map((pr) => pr.repo))).map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      {rows
        .filter((pr) => !repo || pr.repo === repo)
        .map((pr) => (
          <a href={pr.url} key={pr.url} className="row" target="_blank" rel="noreferrer">
            {merged ? <GitMerge size={20} /> : <GitPullRequest size={20} />}
            <span>
              <strong>{pr.title}</strong>
              <small>
                {pr.repo} #{pr.number} · {formatShortDate(pr.mergedAt || pr.createdAt)}
              </small>
            </span>
            <ArrowUpRight size={18} />
          </a>
        ))}
    </>
  );
}

function Activity() {
  const { commits, pullRequests, issues, reviews, createdRepos } = data.activityBreakdown;
  const entries = {
    Commits: commits,
    'Pull requests': pullRequests,
    Issues: issues,
    Reviews: reviews,
    'Repositories created': createdRepos,
  };
  return (
    <>
      <p className="note">
        Activity in public repositories over the 12 months ending {formatShortDate(data.syncedAt)}. The
        profile calendar follows GitHub’s visibility settings, so its daily counts can add up to a different
        total.
      </p>
      {Object.entries(entries).map(([name, value]) => (
        <div className="language" key={name}>
          <span>{name}</span>
          <strong>{value.toLocaleString('en-US')}</strong>
          <i>
            <i style={{ width: (value / Math.max(...Object.values(entries), 1)) * 100 + '%' }} />
          </i>
        </div>
      ))}
    </>
  );
}

function Languages() {
  return (
    <>
      <p className="note">Share of code by file size across my own public repositories.</p>
      {data.repoStats.languages.map((language) => (
        <div key={language.name} className="language">
          <span>{language.name}</span>
          <span>
            {formatBytes(language.bytes)} ·{' '}
            {language.share < 0.001 ? '<0.1' : (language.share * 100).toFixed(1)}%
          </span>
          <i>
            <i style={{ width: language.share * 100 + '%' }} />
          </i>
        </div>
      ))}
    </>
  );
}

export function Explorer({ view, setView, toggleTheme }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState('');
  const [language, setLanguage] = useState('');
  const [selected, setSelected] = useState(0);
  const [returnTo, setReturnTo] = useState(0);
  const query = term.trim().toLowerCase();
  const { page } = view;
  const close = () => setView(null);

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (body.current) body.current.scrollTop = page === 'projects' || page === 'commands' ? returnTo : 0;
    (search.current ?? dialog.current?.querySelector('button'))?.focus({ preventScroll: true });
  }, [page, returnTo]);

  const commands =
    page === 'commands'
      ? [
          ...sections.map(([id, label]) => ({
            label: 'Go to ' + label,
            run: () => {
              close();
              requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
            },
          })),
          {
            label: 'Switch day / night',
            run: () => {
              toggleTheme();
              close();
            },
          },
          ...(['activity', 'pulls', 'packages', 'languages'] as const).map((key) => ({
            label: pages[key],
            run: () => setView({ page: key }),
          })),
        ].filter((item) => item.label.toLowerCase().includes(query))
      : [];

  const results = projects
    .filter((repo) => {
      const text = [
        repo.name,
        titleFor(repo),
        summaryFor(repo),
        repo.primaryLanguage?.name,
        ...repo.topics,
        ...(stories[repo.name]?.stack ?? []),
        data.packages.find((p) => p.repo === repo.name)?.name,
      ].join(' ');
      return (!language || language === repo.primaryLanguage?.name) && text.toLowerCase().includes(query);
    })
    .map((repo) => ({
      label: titleFor(repo),
      repo,
      run: () => {
        setReturnTo(body.current?.scrollTop ?? 0);
        setView({ page: 'story', repo, from: page === 'commands' ? 'commands' : 'projects' });
      },
    }));
  const items: { label: string; repo?: RepoItem; run: () => void }[] = [...commands, ...results];
  const from = view.page === 'story' && view.from;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          {from && (
            <button
              className="icon-button"
              type="button"
              aria-label="Back to results"
              onClick={() => setView({ page: from })}
            >
              <ArrowLeft />
            </button>
          )}
          <h2 id="dialog-title">{view.page === 'story' ? titleFor(view.repo) : pages[view.page]}</h2>
          <button type="button" onClick={close} aria-label="Close" className="icon-button">
            <X />
          </button>
        </div>
        {(page === 'commands' || page === 'projects') && (
          <div className="filters search">
            <label>
              <Search size={18} />
              <input
                type="search"
                ref={search}
                value={term}
                placeholder={page === 'projects' ? 'Search projects…' : 'Search projects and commands…'}
                aria-label="Search"
                onChange={(e) => {
                  setTerm(e.target.value);
                  setSelected(0);
                  if (body.current) body.current.scrollTop = 0;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    close();
                  }
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    items[selected]?.run();
                  }
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const next = Math.max(
                      0,
                      Math.min(items.length - 1, selected + (e.key === 'ArrowDown' ? 1 : -1)),
                    );
                    setSelected(next);
                    body.current?.querySelectorAll('button')[next]?.scrollIntoView({ block: 'nearest' });
                  }
                }}
              />
            </label>
            {page === 'projects' && (
              <select
                aria-label="Filter by language"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setSelected(0);
                  if (body.current) body.current.scrollTop = 0;
                }}
              >
                <option value="">All languages</option>
                {data.repoStats.languages
                  .filter((l) => l.repos)
                  .map((l) => (
                    <option key={l.name}>{l.name}</option>
                  ))}
              </select>
            )}
          </div>
        )}
        <div className="dialog-body" ref={body}>
          {(page === 'projects' || page === 'commands') && (
            <>
              {items.map((item, i) => (
                <button
                  key={item.label}
                  type="button"
                  className="row"
                  data-current={selected === i}
                  onClick={item.run}
                  onPointerMove={() => setSelected(i)}
                >
                  <span>
                    <strong>{item.label}</strong>
                    {item.repo && (
                      <small>
                        {page === 'projects' ? summaryFor(item.repo) : item.repo.primaryLanguage?.name}
                      </small>
                    )}
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))}
              {!items.length && (
                <div className="empty">
                  <p>No matches found.</p>
                  <button
                    type="button"
                    className="more"
                    onClick={() => {
                      setLanguage('');
                      setTerm('');
                      search.current?.focus();
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </>
          )}
          {view.page === 'story' && <Detail repo={view.repo} />}
          {page === 'activity' && <Activity />}
          {page === 'pulls' && <Pulls />}
          {page === 'languages' && <Languages />}
          {page === 'packages' && data.packages.map((pkg) => <Install key={pkg.name} pkg={pkg} />)}
        </div>
      </div>
    </dialog>
  );
}
