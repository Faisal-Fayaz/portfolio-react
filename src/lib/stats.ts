import rawData from '@/data/github.generated.json';
import type { CalendarDay, GitHubSnapshot, RepoItem } from '@/types/github';

export const data = rawData as GitHubSnapshot;
export const isCodeRepo = (repo: RepoItem) => repo.name.toLowerCase() !== data.owner.toLowerCase();

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });

export function formatShortDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(2)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(0)} KB`;
  return `${bytes} B`;
}

function calendar(days: CalendarDay[]) {
  const weeks: Array<Array<CalendarDay | null>> = [];
  const monthLabels: Array<{ label: string; weekIndex: number }> = [];
  let activeDays = 0;
  let streak = 0;
  let longestStreak = 0;

  for (const day of days) {
    if (day.count) activeDays++;
    streak = day.count ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
    const date = new Date(day.date);
    const weekday = date.getUTCDay();
    if (!weeks.length || weekday === 0) {
      const label = monthFormat.format(date);
      const prior = monthLabels.at(-1);
      if (!prior || prior.label !== label) monthLabels.push({ label, weekIndex: weeks.length });
      weeks.push(Array(7).fill(null));
    }
    weeks[weeks.length - 1][weekday] = day;
  }
  // Only label months with room for the entire abbreviation.
  if (monthLabels[1]?.weekIndex < 3) monthLabels.shift();
  return { activeDays, longestStreak, weeks, monthLabels };
}

export const calendarSummary = calendar(data.calendar.days);
