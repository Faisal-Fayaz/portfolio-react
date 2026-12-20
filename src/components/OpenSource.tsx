import { useRef, useState } from 'react';
import { ArrowUpRight, Activity, GitMerge, Package, Braces } from 'lucide-react';
import { calendarSummary, data, formatShortDate } from '@/lib/stats';
import type { View } from './Explorer';
import { PixelIcon } from './Pixel';

const { weeks, monthLabels, longestStreak, activeDays } = calendarSummary;
const { days } = data.calendar;
const stats = [
  {
    icon: Activity,
    value: data.activityBreakdown.totalPublicScoped,
    label: 'Public contributions',
    page: 'activity',
  },
  { icon: GitMerge, value: data.oss.mergedUpstreamCount, label: 'Upstream PRs merged', page: 'pulls' },
  { icon: Package, value: data.packages.length, label: 'Published packages', page: 'packages' },
  { icon: Braces, value: data.repoStats.languages.length, label: 'Languages', page: 'languages' },
] as const;

function Calendar() {
  const [cursor, setCursor] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const active = preview ?? cursor;
  const day = active == null ? null : days[active];
  const grid = useRef<HTMLDivElement>(null);
  if (!days.length) return null;
  return (
    <div className="calendar">
      <div className="calendar-line">
        <h3>GitHub profile calendar</h3>
        <span>
          {formatShortDate(days[0].date)} – {formatShortDate(days[days.length - 1].date)}
        </span>
      </div>
      <div
        className="heatmap"
        role="group"
        ref={grid}
        tabIndex={0}
        aria-label="GitHub profile calendar. Use the arrow keys to explore dates."
        onFocus={() => setCursor(days.length - 1)}
        onBlur={() => {
          setCursor(null);
          setPreview(null);
        }}
        onPointerLeave={() => setPreview(null)}
        onKeyDown={(e) => {
          const moves: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
          if (e.key in moves) {
            e.preventDefault();
            setPreview(null);
            setCursor((i) => Math.min(days.length - 1, Math.max(0, (i ?? 0) + moves[e.key])));
          }
        }}
      >
        {weeks.map((week, index) => {
          const month = monthLabels.find((m) => m.weekIndex === index);
          return (
            <div key={index} className="week">
              {month && index < weeks.length - 1 && <span>{month.label}</span>}
              {week.map((d, row) => {
                if (!d) return <i key={row} />;
                const num = index * 7 + row - weeks[0].findIndex(Boolean);
                return (
                  <i
                    key={row}
                    className={`cell lvl${d.level}`}
                    data-active={active === num}
                    onPointerEnter={() => setPreview(num)}
                    onClick={() => {
                      grid.current?.focus();
                      setCursor(num);
                    }}
                    title={`${formatShortDate(d.date)} · ${d.count} contributions`}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="calendar-line bottom">
        <span aria-live="polite">
          {day
            ? `${formatShortDate(day.date)} · ${day.count} contribution${day.count === 1 ? '' : 's'}`
            : `${activeDays} active days · ${longestStreak}-day best streak`}
        </span>
        <span className="legend">
          Less{' '}
          {[0, 1, 2, 3, 4].map((level) => (
            <i key={level} className={`cell lvl${level}`} />
          ))}{' '}
          More
        </span>
      </div>
    </div>
  );
}

export function OpenSource({ open }: { open: (view: View) => void }) {
  return (
    <section id="open-source" className="wrap band" aria-labelledby="oss">
      <div className="section-head">
        <h2 id="oss">
          <PixelIcon name="branch" />
          Open source
        </h2>
        <a className="more" href={data.profile.profileUrl} target="_blank" rel="noreferrer">
          <span className="wide-only">@{data.owner}</span>
          <span className="small-only">GitHub</span>
          <ArrowUpRight size={18} />
        </a>
      </div>
      <div className="stats" id="skills">
        {stats.map((stat) => (
          <button key={stat.label} type="button" onClick={() => open({ page: stat.page })}>
            <stat.icon size={22} />
            <strong>{stat.value.toLocaleString('en-US')}</strong>
            <span>{stat.label}</span>
            <ArrowUpRight className="corner" size={16} />
          </button>
        ))}
      </div>
      <Calendar />
    </section>
  );
}
