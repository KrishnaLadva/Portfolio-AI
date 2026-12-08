import type { MoodboardPin } from '../data/portfolioData';
import type { PortfolioProject } from '../types/portfolio';

export type MoodboardGroup =
  | 'All Pins'
  | 'Workspace & Notes'
  | 'Photography'
  | 'Visual Culture'
  | 'Typography & Color';

export const MOODBOARD_GROUPS: MoodboardGroup[] = [
  'All Pins',
  'Workspace & Notes',
  'Photography',
  'Visual Culture',
  'Typography & Color',
];

export function getMoodboardGroup(tag: string): Exclude<MoodboardGroup, 'All Pins'> {
  const lower = tag.toLowerCase();
  if (
    lower.includes('behind') ||
    lower.includes('workspace') ||
    lower.includes('paper') ||
    lower.includes('collage') ||
    lower.includes('theme banner')
  ) {
    return 'Workspace & Notes';
  }
  if (lower.includes('candid') || lower.includes('lifestyle') || lower.includes('daily')) {
    return 'Photography';
  }
  if (
    lower.includes('typography') ||
    lower.includes('color') ||
    lower.includes('personal vibe')
  ) {
    return 'Typography & Color';
  }
  return 'Visual Culture';
}

export function filterMoodboardPins(
  pins: MoodboardPin[],
  group: MoodboardGroup,
  savedIds: string[] = [],
  savedOnly = false
): MoodboardPin[] {
  return pins.filter((pin) => {
    if (savedOnly && !savedIds.includes(pin.id)) {
      return false;
    }
    if (group === 'All Pins') return true;
    return getMoodboardGroup(pin.tag) === group;
  });
}

export function toggleSavedPinId(savedIds: string[], pinId: string): string[] {
  if (savedIds.includes(pinId)) {
    return savedIds.filter((id) => id !== pinId);
  }
  return [pinId, ...savedIds];
}

export function shufflePinsDeterministically<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  if (seed === 0 || copy.length <= 1) return copy;

  let s = Math.abs(seed) + 1;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function formatSavedBoardExport(
  projects: PortfolioProject[],
  moodPins: MoodboardPin[],
  boardNote: string
): string {
  const lines: string[] = ['KRISHNA LADVA — CURATED PORTFOLIO & MOODBOARD'];
  if (boardNote.trim()) {
    lines.push(`Board Note: ${boardNote.trim()}`);
  }
  lines.push('');

  if (projects.length > 0) {
    lines.push(`Selected Portfolio Boards (${projects.length}):`);
    projects.forEach((p, idx) => {
      lines.push(`${idx + 1}. ${p.title} (${p.category} · ${p.nature})`);
    });
    lines.push('');
  }

  if (moodPins.length > 0) {
    lines.push(`Visual Diary Pins (${moodPins.length}):`);
    moodPins.forEach((m, idx) => {
      lines.push(`${idx + 1}. ${m.caption} — ${m.tag}`);
    });
  }

  if (projects.length === 0 && moodPins.length === 0) {
    lines.push('No pins saved yet. Save portfolio works or moodboard inspirations to build a brief.');
  }

  return lines.join('\n').trim();
}
