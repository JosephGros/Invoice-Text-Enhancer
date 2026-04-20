import { TimeItem } from './types';

export function normalizeLine(line: string): string {
  return line.replace(/\s+/g, ' ').replace(/[–—]/g, '-').trim().toLowerCase();
}

export function cleanRawText(rawText: string): string {
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function dedupeLines(rawText: string): string[] {
  const lines = rawText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];

  for (const line of lines) {
    const normalized = normalizeLine(line);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      unique.push(line);
    }
  }

  return unique;
}

export function parseExplicitDurationMinutes(line: string): number | null {
  const patterns = [
    /\[(\d+(?:[.,]\d+)?)\s*h\]/i,
    /\((\d+(?:[.,]\d+)?)\s*h\)/i,
    /(^|\s)(\d+(?:[.,]\d+)?)\s*h(\s|$)/i,
    /\[(\d+)\s*m\]/i,
    /\((\d+)\s*m\)/i,
    /(^|\s)(\d+)\s*m(in)?(\s|$)/i,
  ];

  for (const pattern of patterns) {
    const match = line.match(pattern);
    if (match) {
      const raw = match[1] || match[2];
      const value = Number(String(raw).replace(',', '.'));
      if (pattern.source.includes('h')) {
        return Math.round(value * 60);
      }
      return Math.round(value);
    }
  }

  return null;
}

export function stripExplicitDuration(line: string): string {
  return line
    .replace(/\[\d+(?:[.,]\d+)?\s*h\]/gi, '')
    .replace(/\(\d+(?:[.,]\d+)?\s*h\)/gi, '')
    .replace(/(^|\s)\d+(?:[.,]\d+)?\s*h(\s|$)/gi, ' ')
    .replace(/\[\d+\s*m\]/gi, '')
    .replace(/\(\d+\s*m\)/gi, '')
    .replace(/(^|\s)\d+\s*m(in)?(\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-•*]\s*/, '');
}

export function heuristicMinutes(line: string): number {
  const lower = line.toLowerCase();

  if (
    lower.includes('möte') ||
    lower.includes('meeting') ||
    lower.includes('diskussion') ||
    lower.includes('discussion')
  ) {
    return 60;
  }

  if (lower.includes('hela dagen') || lower.includes('whole day')) {
    return 360;
  }

  if (
    lower.includes('fortsatt') ||
    lower.includes('continued') ||
    lower.includes('mappning') ||
    lower.includes('mapping')
  ) {
    return 180;
  }

  if (
    lower.includes('fixat') ||
    lower.includes('lagt till') ||
    lower.includes('implemented') ||
    lower.includes('improved') ||
    lower.includes('updated') ||
    lower.includes('jobbat med')
  ) {
    return 120;
  }

  return 90;
}

export function minutesToHoursString(
  minutes: number,
  language: 'en' | 'sv' = 'en',
): string {
  const hours = minutes / 60;
  const rounded = Math.round(hours * 10) / 10;

  if (language === 'sv') {
    return `${String(rounded).replace('.', ',')} h`;
  }

  return `${rounded} h`;
}

export function estimateTaskTimes(
  lines: string[],
  totalHours: number | null = null,
): TimeItem[] {
  interface TaskItem {
    original: string;
    cleaned: string;
    explicitMinutes: number | null;
    estimatedMinutes: number;
  }

  const items: TaskItem[] = lines.map((line) => {
    const explicit = parseExplicitDurationMinutes(line);
    const cleaned = stripExplicitDuration(line);

    return {
      original: line,
      cleaned,
      explicitMinutes: explicit,
      estimatedMinutes: explicit ?? heuristicMinutes(cleaned),
    };
  });

  if (totalHours !== null) {
    const totalTargetMinutes = Math.round(totalHours * 60);
    const fixedMinutes = items
      .filter((x) => x.explicitMinutes !== null)
      .reduce((sum, x) => sum + x.explicitMinutes!, 0);

    const flexItems = items.filter((x) => x.explicitMinutes === null);
    const flexCurrentMinutes = flexItems.reduce(
      (sum, x) => sum + x.estimatedMinutes,
      0,
    );
    const remainingMinutes = Math.max(totalTargetMinutes - fixedMinutes, 0);

    if (flexItems.length > 0) {
      for (const item of flexItems) {
        if (flexCurrentMinutes > 0) {
          item.estimatedMinutes = Math.max(
            15,
            Math.round(
              (item.estimatedMinutes / flexCurrentMinutes) * remainingMinutes,
            ),
          );
        } else {
          item.estimatedMinutes = Math.max(
            15,
            Math.round(remainingMinutes / flexItems.length),
          );
        }
      }
    }
  }

  return items.map((item) => ({
    task: item.cleaned,
    minutes: item.estimatedMinutes,
  }));
}

export function tryParseJson(text: string): Record<string, any> | null {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function renderTimeSummary(
  timeItems: TimeItem[],
  language: 'en' | 'sv',
): string {
  const heading = language === 'sv' ? 'Tidsfördelning' : 'Time allocation';

  const rows = timeItems.map((item) => {
    return `- ${item.task}: ${minutesToHoursString(item.minutes, language)}`;
  });

  return `${heading}:\n${rows.join('\n')}`;
}
