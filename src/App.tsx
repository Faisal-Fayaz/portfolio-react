import favicon from '@/assets/cat.svg?inline';
import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookMarked,
  Check,
  Copy,
  Github,
  GitMerge,
  Linkedin,
  Package,
} from 'lucide-react';
import { Header } from './components/Header';
import { sections } from './lib/sections';
import { Hand, PixelIcon, Sparkle } from './components/Pixel';
import { Sky } from './components/Sky';
import { OpenSource } from './components/OpenSource';
import { Explorer, type View } from './components/Explorer';
import { featured, projects, stories } from './lib/projects';
import { data } from './lib/stats';

function CopyHandle() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = window.setTimeout(() => setStatus('idle'), 2200);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(data.owner);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return status === 'manual' ? (
    <code aria-live="polite">@{data.owner}</code>
  ) : (
    <button type="button" className="btn" onClick={copy} aria-live="polite">
      {status === 'copied' ? <Check size={17} /> : <Copy size={17} />}
      {status === 'copied' ? 'Copied' : 'Copy'} @{data.owner}
    </button>
  );
}

export function App() {
  const [light, setLight] = useState(document.documentElement.dataset.theme === 'light');
  const [view, setView] = useState<View | null>(null);
  const toggleTheme = () => setLight((old) => !old);

  // A shared section link can be opened before React has mounted the target.
  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  function projectLink(name: string, label: string) {
    const repo = projects.find((project) => project.name === name);
    return repo ? (
      <button className="inline-project" onClick={() => setView({ page: 'story', repo })}>
        {label}
      </button>
    ) : (
      label
    );
  }

  useEffect(() => {
    const theme = light ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#eef6ff' : '#090a13');
    try {
      localStorage.setItem('ff-theme', theme);
    } catch {
      /* storage may be disabled */
    }
  }, [light]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if (event.altKey || event.repeat) return;
      if ((event.ctrlKey || event.metaKey) && key === 'k') {
        event.preventDefault();
        setView((current) => (current?.page === 'commands' ? null : { page: 'commands' }));
        return;
      }
      if (view || event.ctrlKey || event.metaKey) return;
      if (key === '/') {
        event.preventDefault();
        setView({ page: 'projects' });
      }
      if (key === 't') toggleTheme();
      if (/^[1-4]$/.test(key)) document.getElementById(sections[+key - 1][0])?.scrollIntoView();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [view]);

  return (
    <>
      <link rel="icon" type="image/svg+xml" href={favicon} />
      <a href="#projects" className="skip">
        Skip to projects
      </a>
      <Header light={light} toggleTheme={toggleTheme} />
      <main>
        <section className="hero" id="home" aria-labelledby="name">
          <Sky light={light} />
          <div className="wrap intro">
            <p className="hello">
              <Hand /> Hey, I’m
            </p>
            <h1 id="name">
              {data.profile.name}
              <span className="name-sparks">
                <Sparkle />
                <Sparkle />
              </span>
            </h1>
            <p className="job">
              Full-stack &amp; AI Engineer
              <span aria-hidden />
            </p>
            <p className="bio">
              I build open-source tools to run AI locally, debug agents, and shrink language models.
            </p>
            <div className="actions">
              <a className="btn primary" href="#projects">
                View projects <ArrowDown size={18} />
              </a>
              <a className="btn" href={data.profile.profileUrl} target="_blank" rel="noreferrer">
                <Github size={19} /> GitHub <ArrowUpRight className="external" size={16} />
              </a>
            </div>
            <div className="highlights">
              <a href={data.profile.profileUrl + '?tab=repositories'} target="_blank" rel="noreferrer">
                <BookMarked />
                <strong>{data.repoStats.publicTotal}</strong> repos
              </a>
              <button
                onClick={() => setView({ page: 'pulls' })}
                title="Merged pull requests in other people's repositories"
              >
                <GitMerge />
                <strong>{data.oss.mergedUpstreamCount}</strong> merged PRs
              </button>
              <button onClick={() => setView({ page: 'packages' })}>
                <Package />
                <strong>{data.packages.length}</strong> packages
              </button>
            </div>
          </div>
        </section>

        <section id="projects" aria-labelledby="featured" className="wrap band first">
          <div className="section-head">
            <h2 id="featured">
              <PixelIcon name="folder" />
              Featured projects
            </h2>
            <button type="button" className="more" onClick={() => setView({ page: 'projects' })}>
              View all<span className="wide-only">&nbsp;projects</span> <ArrowRight size={18} />
            </button>
          </div>
          <div className="featured-grid">
            {featured.map((repo) => {
              const story = stories[repo.name];
              return (
                <article className="project" key={repo.name}>
                  <div className="cover">
                    <div className={`illustration ${story.art}`} />
                  </div>
                  <div className="project-copy">
                    <h3>
                      <button type="button" onClick={() => setView({ page: 'story', repo })}>
                        {story.title} <ArrowUpRight size={21} />
                      </button>
                    </h3>
                    <p>{story.summary}</p>
                    <ul className="tags">
                      {story.stack.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <OpenSource open={setView} />
        <section id="about" aria-labelledby="about-me" className="wrap band about">
          <div className="about-copy">
            <h2 id="about-me">
              <PixelIcon name="heart" />
              About me
            </h2>
            <p>
              I like seeing how much I can get out of the hardware at hand. I tested{' '}
              {projectLink('quantprobe', 'QuantProbe')} on a GPU with 4 GB of memory and built{' '}
              {projectLink('Leaf-Scan', 'LeafScan')} to identify crop diseases on a phone, even offline.
            </p>
            <p>
              When I’m away from Python and PyTorch, I use TypeScript and Three.js to{' '}
              {projectLink('system-design-simulator', 'simulate distributed systems')} and build games like{' '}
              {projectLink('wild-roads', 'Wild Roads')}.
            </p>
            <p className="available">
              <span />
              Open to remote full-stack and AI/ML roles
            </p>
            <div className="actions" id="contact">
              <a
                className="btn primary"
                href="https://www.linkedin.com/in/faisal-fayaz/"
                target="_blank"
                rel="noreferrer"
              >
                <Linkedin size={17} /> Connect on LinkedIn <ArrowUpRight size={17} />
              </a>
              <CopyHandle />
            </div>
          </div>
          <div
            className="desk illustration"
            role="img"
            aria-label="Pixel art of a desk overlooking the mountains, with a cat asleep by the keyboard."
          />
        </section>
      </main>
      <footer className="wrap">
        <span>
          © {data.syncedAt.slice(0, 4)} {data.profile.name}
        </span>
        <button type="button" onClick={() => setView({ page: 'commands' })}>
          Quick search <kbd>⌘ K</kbd>
        </button>
        <a href="#home">
          Back to top <ArrowUp size={16} />
        </a>
      </footer>
      {view && <Explorer view={view} setView={setView} toggleTheme={toggleTheme} />}
    </>
  );
}
