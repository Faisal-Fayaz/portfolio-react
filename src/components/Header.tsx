import { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Cat } from './Pixel';
import { sections } from '@/lib/sections';
import { startMusic, stopMusic } from '@/lib/sound';

export function Header({ light, toggleTheme }: { light: boolean; toggleTheme: () => void }) {
  const [menu, setMenu] = useState(false);
  const [current, setCurrent] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    function track() {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const id = sections
        .filter(
          ([id]) =>
            (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <
            window.innerHeight * 0.32,
        )
        .at(-1);
      setCurrent(atBottom ? 'about' : (id?.[0] ?? 'home'));
      setScrolled(window.scrollY > 24);
    }
    track();
    window.addEventListener('scroll', track, { passive: true });
    window.addEventListener('resize', track);
    return () => {
      stopMusic();
      window.removeEventListener('scroll', track);
      window.removeEventListener('resize', track);
    };
  }, []);

  async function toggleSound() {
    if (playing) {
      stopMusic();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    try {
      await startMusic();
    } catch {
      stopMusic();
      setPlaying(false);
      setAudioError(true);
    }
  }

  return (
    <header
      className={`header ${scrolled || menu ? 'solid' : ''}`}
      onKeyDown={(e) => {
        if (menu && e.key === 'Tab' && !e.shiftKey && e.target === document.getElementById('menu-button')) {
          e.preventDefault();
          e.currentTarget.querySelector<HTMLAnchorElement>('nav a')?.focus();
        }
        if (e.key === 'Escape' && menu) {
          setMenu(false);
          document.getElementById('menu-button')?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
      }}
    >
      <div className="wrap bar">
        <a href="#home" onClick={() => setMenu(false)} aria-label="Faisal Fayaz, home" className="brand">
          <Cat />
          <span>
            faisal<span className="accent">.</span>
          </span>
        </a>
        <nav aria-label="Main" id="navigation" className={menu ? 'expanded' : ''}>
          {sections.map(([id, label]) => (
            <a
              key={id}
              href={'#' + id}
              aria-current={current === id ? 'location' : undefined}
              onClick={() => setMenu(false)}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="controls">
          <button
            className="sound"
            type="button"
            onClick={toggleSound}
            aria-pressed={playing}
            disabled={audioError}
          >
            <span className="equalizer" aria-hidden>
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            {audioError ? 'No audio' : playing ? 'Sound on' : 'Sound off'}
          </button>
          <button
            className="icon-button theme"
            aria-label={light ? 'Switch to night' : 'Switch to day'}
            type="button"
            onClick={toggleTheme}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <button
            className="icon-button hamburger"
            id="menu-button"
            aria-label={menu ? 'Close navigation' : 'Open navigation'}
            type="button"
            aria-controls="navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {menu && <div className="menu-shade" onClick={() => setMenu(false)} />}
    </header>
  );
}
